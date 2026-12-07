"""Download SMS Spam Collection, SpamAssassin corpus, PhishTank URLs, merge Indian examples, deduplicate, and label."""

import csv
import email
import email.policy
import io
import json
import re
import tarfile
import zipfile
from collections import Counter
from pathlib import Path

import requests

from backend.indian_examples import INDIAN_EXAMPLES

ROOT_DIR = Path(__file__).resolve().parent.parent
RAW_DIR = ROOT_DIR / "data" / "raw"
PROCESSED_DIR = ROOT_DIR / "data" / "processed"

HEADERS = {"User-Agent": "ScamShield-Dataset-Collector/1.0"}

SOURCES = {
    "sms_zip": "https://archive.ics.uci.edu/static/public/228/sms+spam+collection.zip",
    "sa_easy_ham": "https://spamassassin.apache.org/old/publiccorpus/20030228_easy_ham.tar.bz2",
    "sa_hard_ham": "https://spamassassin.apache.org/old/publiccorpus/20030228_hard_ham.tar.bz2",
    "sa_spam": "https://spamassassin.apache.org/old/publiccorpus/20030228_spam.tar.bz2",
    "sa_spam_2": "https://spamassassin.apache.org/old/publiccorpus/20050311_spam_2.tar.bz2",
    "phishtank_csv": "https://data.phishtank.com/data/online-valid.csv",
}

MAX_TEXT_LEN = 4000


def _normalize_whitespace(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def _strip_html(html: str) -> str:
    cleaned = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", html, flags=re.IGNORECASE | re.DOTALL)
    cleaned = re.sub(r"<[^>]+>", " ", cleaned)
    return _normalize_whitespace(cleaned)


def _download_if_missing(url: str, dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 0:
        print(f"Using cached {dest.name} ({dest.stat().st_size:,} bytes)")
        return dest

    print(f"Downloading {url} -> {dest.name} ...")
    with requests.get(url, headers=HEADERS, stream=True, timeout=60) as resp:
        resp.raise_for_status()
        with dest.open("wb") as fh:
            for chunk in resp.iter_content(chunk_size=65536):
                if chunk:
                    fh.write(chunk)
    print(f"Saved {dest.name} ({dest.stat().st_size:,} bytes)")
    return dest


def load_sms_spam_collection(zip_path: Path) -> list[dict]:
    records = []
    with zipfile.ZipFile(zip_path, "r") as zf:
        raw_bytes = zf.read("SMSSpamCollection")
    text_data = raw_bytes.decode("utf-8", errors="replace")
    for line in text_data.splitlines():
        if "\t" not in line:
            continue
        raw_label, msg = line.split("\t", 1)
        raw_label = raw_label.strip().lower()
        msg = _normalize_whitespace(msg)
        if not msg or raw_label not in {"ham", "spam"}:
            continue
        is_scam = raw_label == "spam"
        records.append(
            {
                "text": msg[:MAX_TEXT_LEN],
                "channel": "message",
                "label": "scam" if is_scam else "safe",
                "label_id": 1 if is_scam else 0,
                "category": "spam_sms" if is_scam else "ham_sms",
                "source": "sms_spam_collection",
            }
        )
    return records


def _extract_email_text(raw_email: bytes) -> str:
    msg = email.message_from_bytes(raw_email, policy=email.policy.default)
    subject = str(msg.get("Subject") or "").strip()
    sender = str(msg.get("From") or "").strip()

    body_parts: list[str] = []
    html_parts: list[str] = []

    if msg.is_multipart():
        for part in msg.walk():
            ctype = part.get_content_type()
            disp = str(part.get_content_disposition() or "")
            if disp == "attachment":
                continue
            try:
                payload = part.get_content()
            except Exception:
                raw_part = part.get_payload(decode=True) or b""
                payload = raw_part.decode("utf-8", errors="replace")
            if not isinstance(payload, str):
                continue
            if ctype == "text/plain":
                body_parts.append(payload)
            elif ctype == "text/html":
                html_parts.append(payload)
    else:
        try:
            payload = msg.get_content()
        except Exception:
            raw_part = msg.get_payload(decode=True) or b""
            payload = raw_part.decode("utf-8", errors="replace")
        if isinstance(payload, str):
            if msg.get_content_type() == "text/html":
                html_parts.append(payload)
            else:
                body_parts.append(payload)

    body = _normalize_whitespace(" ".join(body_parts))
    if not body and html_parts:
        body = _strip_html(" ".join(html_parts))

    header_bits = []
    if subject:
        header_bits.append(f"Subject: {_normalize_whitespace(subject)}")
    if sender:
        header_bits.append(f"From: {_normalize_whitespace(sender)}")

    combined = "\n".join(header_bits + ([body] if body else []))
    return combined.strip()[:MAX_TEXT_LEN]


def load_spamassassin_archive(tar_path: Path, is_scam: bool) -> list[dict]:
    records = []
    with tarfile.open(tar_path, "r:bz2") as tf:
        for member in tf.getmembers():
            if not member.isfile():
                continue
            name = Path(member.name).name
            if name == "cmds" or name.startswith("."):
                continue
            extracted = tf.extractfile(member)
            if extracted is None:
                continue
            text = _extract_email_text(extracted.read())
            if not text:
                continue
            records.append(
                {
                    "text": text,
                    "channel": "email",
                    "label": "scam" if is_scam else "safe",
                    "label_id": 1 if is_scam else 0,
                    "category": "spam_email" if is_scam else "ham_email",
                    "source": "spamassassin",
                }
            )
    return records


def load_phishtank_csv(csv_path: Path) -> list[dict]:
    records = []
    with csv_path.open("r", encoding="utf-8", errors="replace", newline="") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            url = (row.get("url") or "").strip()
            if not url:
                continue
            records.append(
                {
                    "text": url[:MAX_TEXT_LEN],
                    "channel": "website",
                    "label": "scam",
                    "label_id": 1,
                    "category": "phishing_url",
                    "source": "phishtank",
                }
            )
    return records


def load_indian_examples() -> list[dict]:
    records = []
    for item in INDIAN_EXAMPLES:
        is_scam = item["label"] == "scam"
        records.append(
            {
                "text": item["text"].strip(),
                "channel": item["channel"],
                "label": item["label"],
                "label_id": 1 if is_scam else 0,
                "category": item["category"],
                "source": "indian_curated",
            }
        )
    return records


def deduplicate_records(records: list[dict]) -> tuple[list[dict], int]:
    """Deduplicate by (channel, normalized lowercased text), keeping first occurrence."""
    seen: set[tuple[str, str]] = set()
    unique: list[dict] = []
    duplicates_removed = 0

    for rec in records:
        norm = _normalize_whitespace(rec["text"]).lower()
        key = (rec["channel"], norm)
        if not norm or key in seen:
            duplicates_removed += 1
            continue
        seen.add(key)
        unique.append(rec)

    for idx, rec in enumerate(unique, start=1):
        rec["id"] = idx

    return unique, duplicates_removed


def main() -> None:
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

    sms_zip = _download_if_missing(SOURCES["sms_zip"], RAW_DIR / "sms_spam_collection.zip")
    sa_easy_ham = _download_if_missing(SOURCES["sa_easy_ham"], RAW_DIR / "20030228_easy_ham.tar.bz2")
    sa_hard_ham = _download_if_missing(SOURCES["sa_hard_ham"], RAW_DIR / "20030228_hard_ham.tar.bz2")
    sa_spam = _download_if_missing(SOURCES["sa_spam"], RAW_DIR / "20030228_spam.tar.bz2")
    sa_spam_2 = _download_if_missing(SOURCES["sa_spam_2"], RAW_DIR / "20050311_spam_2.tar.bz2")
    phishtank_csv = _download_if_missing(SOURCES["phishtank_csv"], RAW_DIR / "phishtank_online_valid.csv")

    all_records: list[dict] = []
    raw_counts: dict[str, int] = {}

    sms_records = load_sms_spam_collection(sms_zip)
    raw_counts["sms_spam_collection"] = len(sms_records)
    all_records.extend(sms_records)

    sa_records = (
        load_spamassassin_archive(sa_easy_ham, is_scam=False)
        + load_spamassassin_archive(sa_hard_ham, is_scam=False)
        + load_spamassassin_archive(sa_spam, is_scam=True)
        + load_spamassassin_archive(sa_spam_2, is_scam=True)
    )
    raw_counts["spamassassin"] = len(sa_records)
    all_records.extend(sa_records)

    pt_records = load_phishtank_csv(phishtank_csv)
    raw_counts["phishtank"] = len(pt_records)
    all_records.extend(pt_records)

    indian_records = load_indian_examples()
    raw_counts["indian_curated"] = len(indian_records)
    all_records.extend(indian_records)

    deduped, duplicates_removed = deduplicate_records(all_records)

    csv_out = PROCESSED_DIR / "scamshield_dataset.csv"
    jsonl_out = PROCESSED_DIR / "scamshield_dataset.jsonl"
    stats_out = PROCESSED_DIR / "dataset_stats.json"

    fieldnames = ["id", "text", "channel", "label", "label_id", "category", "source"]
    with csv_out.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(deduped)

    with jsonl_out.open("w", encoding="utf-8") as fh:
        for rec in deduped:
            fh.write(json.dumps(rec, ensure_ascii=False) + "\n")

    stats = {
        "raw_total": len(all_records),
        "duplicates_removed": duplicates_removed,
        "final_total": len(deduped),
        "raw_by_source": raw_counts,
        "final_by_source": dict(Counter(r["source"] for r in deduped)),
        "final_by_channel": dict(Counter(r["channel"] for r in deduped)),
        "final_by_label": dict(Counter(r["label"] for r in deduped)),
        "final_by_category": dict(Counter(r["category"] for r in deduped)),
    }
    stats_out.write_text(json.dumps(stats, indent=2), encoding="utf-8")
    print(json.dumps(stats, indent=2))


if __name__ == "__main__":
    main()
