from __future__ import annotations

from pathlib import Path
import sys

ROOT_DIR = Path(__file__).resolve().parents[1]
sys.path.append(str(ROOT_DIR))

from app.ml import load_dataset, train_models, save_model


def main():
    df = load_dataset()
    trained, report = train_models(df)
    save_model(trained["Random Forest"])
    print("Best model:", report.best_model)
    print("Scores:", report.scores)


if __name__ == "__main__":
    main()
