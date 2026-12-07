"""Train and evaluate TF-IDF + Logistic Regression vs Random Forest on the message dataset."""

import csv
import json
from pathlib import Path

import joblib
from sklearn.ensemble import RandomForestClassifier
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

ROOT_DIR = Path(__file__).resolve().parent.parent
DATASET_PATH = ROOT_DIR / "data" / "processed" / "scamshield_dataset.csv"
MODELS_DIR = Path(__file__).resolve().parent / "models"
MODEL_PATH = MODELS_DIR / "message_model.joblib"
METRICS_PATH = MODELS_DIR / "message_metrics.json"


def load_message_dataset(csv_path: Path) -> tuple[list[str], list[int]]:
    texts: list[str] = []
    labels: list[int] = []
    with csv_path.open("r", encoding="utf-8", newline="") as fh:
        for row in csv.DictReader(fh):
            if row["channel"] != "message":
                continue
            texts.append(row["text"])
            labels.append(int(row["label_id"]))
    return texts, labels


def build_pipeline(classifier) -> Pipeline:
    return Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    ngram_range=(1, 2),
                    sublinear_tf=True,
                    min_df=2,
                    max_features=30000,
                ),
            ),
            ("clf", classifier),
        ]
    )


def evaluate_model(name: str, pipeline: Pipeline, x_test: list[str], y_test: list[int]) -> dict:
    y_pred = pipeline.predict(x_test)
    cm = confusion_matrix(y_test, y_pred, labels=[0, 1])
    tn, fp, fn, tp = (int(v) for v in cm.ravel())

    metrics = {
        "model": name,
        "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "precision": round(float(precision_score(y_test, y_pred, pos_label=1, zero_division=0)), 4),
        "recall": round(float(recall_score(y_test, y_pred, pos_label=1, zero_division=0)), 4),
        "f1": round(float(f1_score(y_test, y_pred, pos_label=1, zero_division=0)), 4),
        "confusion_matrix": [[tn, fp], [fn, tp]],
        "confusion_matrix_labels": {"rows": ["safe (0)", "scam (1)"], "cols": ["pred_safe (0)", "pred_scam (1)"]},
    }
    return metrics


def main() -> None:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    texts, labels = load_message_dataset(DATASET_PATH)

    x_train, x_test, y_train, y_test = train_test_split(
        texts,
        labels,
        test_size=0.2,
        stratify=labels,
        random_state=42,
    )

    candidates = [
        (
            "logistic_regression",
            build_pipeline(
                LogisticRegression(
                    max_iter=1000,
                    class_weight="balanced",
                    random_state=42,
                )
            ),
        ),
        (
            "random_forest",
            build_pipeline(
                RandomForestClassifier(
                    n_estimators=200,
                    class_weight="balanced",
                    random_state=42,
                    n_jobs=-1,
                )
            ),
        ),
    ]

    results: list[tuple[dict, Pipeline]] = []
    for name, pipe in candidates:
        pipe.fit(x_train, y_train)
        metrics = evaluate_model(name, pipe, x_test, y_test)
        results.append((metrics, pipe))

    best_metrics, best_pipe = max(
        results,
        key=lambda item: (item[0]["f1"], item[0]["recall"], item[0]["precision"]),
    )

    joblib.dump(best_pipe, MODEL_PATH, compress=3)

    summary = {
        "dataset": {
            "total_messages": len(texts),
            "train_count": len(x_train),
            "test_count": len(x_test),
            "scam_count": sum(labels),
            "safe_count": len(labels) - sum(labels),
        },
        "models": [m for m, _ in results],
        "best_model": best_metrics["model"],
        "best_metrics": best_metrics,
        "saved_model_path": str(MODEL_PATH.relative_to(ROOT_DIR)),
        "saved_model_bytes": MODEL_PATH.stat().st_size,
    }
    METRICS_PATH.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
