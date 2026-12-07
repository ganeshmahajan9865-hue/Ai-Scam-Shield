"""Evaluate the full risk engine on 100 unseen held-out real scam and genuine messages."""

import csv
import json
import random
from pathlib import Path

from sklearn.model_selection import train_test_split

from backend.risk_engine import combine_risk_scores

ROOT_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = ROOT_DIR / "data" / "processed" / "scamshield_dataset.csv"
REPORT_PATH = ROOT_DIR / "data" / "processed" / "eval_100_report.json"


def load_held_out_100() -> list[dict]:
    rows: list[dict] = []
    with DATASET_PATH.open("r", encoding="utf-8", newline="") as fh:
        for row in csv.DictReader(fh):
            if row["channel"] == "message":
                rows.append(row)

    labels = [int(r["label_id"]) for r in rows]
    _, test_rows = train_test_split(
        rows,
        test_size=0.2,
        stratify=labels,
        random_state=42,
    )

    scams = [r for r in test_rows if int(r["label_id"]) == 1]
    genuine = [r for r in test_rows if int(r["label_id"]) == 0]

    rng = random.Random(42)
    sample_scams = rng.sample(scams, 50)
    sample_genuine = rng.sample(genuine, 50)
    combined = sample_scams + sample_genuine
    rng.shuffle(combined)
    return combined


def main() -> None:
    sample = load_held_out_100()

    tp = fp = tn = fn = 0
    wrongly_flagged: list[dict] = []
    missed_scams: list[dict] = []

    for row in sample:
        expected_scam = int(row["label_id"]) == 1
        res = combine_risk_scores(
            row["text"],
            "message",
            enable_network_lookups=False,
            use_gemini=False,
        )
        # Flagged if score >= 30 (warning / potentially suspicious or danger)
        predicted_scam = res.score >= 30

        sig_summary = {s.key: s.score for s in res.signals}
        item_info = {
            "id": row["id"],
            "source": row["source"],
            "category": row["category"],
            "score": res.score,
            "level": res.level,
            "signals": sig_summary,
            "reasons": [r.tag for r in res.reasons],
            "text": row["text"][:220],
        }

        if expected_scam and predicted_scam:
            tp += 1
        elif not expected_scam and predicted_scam:
            fp += 1
            wrongly_flagged.append(item_info)
        elif expected_scam and not predicted_scam:
            fn += 1
            missed_scams.append(item_info)
        else:
            tn += 1

    precision = round(tp / (tp + fp), 4) if (tp + fp) else 0.0
    recall = round(tp / (tp + fn), 4) if (tp + fn) else 0.0
    f1 = round((2 * precision * recall) / (precision + recall), 4) if (precision + recall) else 0.0
    accuracy = round((tp + tn) / len(sample), 4)

    report = {
        "total_tested": len(sample),
        "scam_count": sum(1 for r in sample if int(r["label_id"]) == 1),
        "genuine_count": sum(1 for r in sample if int(r["label_id"]) == 0),
        "threshold_flagged": 30,
        "metrics": {
            "accuracy": accuracy,
            "precision": precision,
            "recall": recall,
            "f1": f1,
            "confusion_matrix": [[tn, fp], [fn, tp]],
        },
        "wrongly_flagged_genuine_count": len(wrongly_flagged),
        "missed_scam_count": len(missed_scams),
        "wrongly_flagged_genuine": wrongly_flagged,
        "missed_scams": missed_scams,
    }

    REPORT_PATH.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
