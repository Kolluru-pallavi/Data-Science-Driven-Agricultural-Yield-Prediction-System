from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Dict, Tuple

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.tree import DecisionTreeRegressor
from sklearn.cluster import KMeans


DATA_DIR = Path(__file__).resolve().parents[1] / "data"
MODEL_DIR = Path(__file__).resolve().parents[1] / "models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)


@dataclass
class TrainingReport:
    scores: Dict[str, Dict[str, float]]
    best_model: str


def load_dataset() -> pd.DataFrame:
    combined_path = DATA_DIR / "combined.csv"
    if combined_path.exists():
        return pd.read_csv(combined_path)

    crop_df = pd.read_csv(DATA_DIR / "crop_yield.csv")
    soil_df = pd.read_csv(DATA_DIR / "soil.csv")
    weather_df = pd.read_csv(DATA_DIR / "weather.csv")

    merged = crop_df.merge(soil_df, on=["soil_id", "year"]).merge(weather_df, on=["weather_id", "year"])
    return merged.dropna()


def add_soil_clusters(
    df: pd.DataFrame, kmeans: KMeans | None = None, n_clusters: int = 4
) -> tuple[pd.DataFrame, KMeans]:
    soil_features = df[["ph", "nitrogen", "phosphorus", "potassium", "moisture"]]
    if kmeans is None:
        kmeans = KMeans(n_clusters=n_clusters, random_state=42, n_init=10)
        kmeans.fit(soil_features)

    df = df.copy()
    df["soil_cluster"] = kmeans.predict(soil_features)
    return df, kmeans


def _build_preprocessor(
    include_crop_type: bool = True, include_soil_cluster: bool = True
) -> ColumnTransformer:
    numeric_features = [
        "ph",
        "nitrogen",
        "phosphorus",
        "potassium",
        "moisture",
        "rainfall",
        "temperature",
        "humidity",
    ]
    if include_soil_cluster:
        numeric_features.append("soil_cluster")

    categorical_features = ["crop_type"] if include_crop_type else []

    return ColumnTransformer(
        transformers=[
            ("num", StandardScaler(), numeric_features),
            ("cat", OneHotEncoder(handle_unknown="ignore"), categorical_features),
        ]
    )


def train_models(df: pd.DataFrame) -> Tuple[Dict[str, Pipeline], TrainingReport]:
    df, kmeans = add_soil_clusters(df)
    features = df.drop(columns=["yield"])
    target = df["yield"]

    X_train, X_test, y_train, y_test = train_test_split(
        features, target, test_size=0.2, random_state=42
    )

    models = {
        "Linear Regression": LinearRegression(),
        "Decision Tree": DecisionTreeRegressor(random_state=42),
        "Random Forest": RandomForestRegressor(n_estimators=300, random_state=42),
    }

    trained: Dict[str, Pipeline] = {}
    scores: Dict[str, Dict[str, float]] = {}

    for name, model in models.items():
        if name == "Linear Regression":
            preprocessor = ColumnTransformer(
                transformers=[("num", StandardScaler(), ["rainfall", "temperature", "humidity"])])
        else:
            preprocessor = _build_preprocessor()

        pipeline = Pipeline(steps=[("preprocessor", preprocessor), ("model", model)])
        pipeline.fit(X_train, y_train)
        preds = pipeline.predict(X_test)
        scores[name] = {
            "r2": float(r2_score(y_test, preds)),
            "mae": float(mean_absolute_error(y_test, preds)),
        }
        trained[name] = pipeline

    best_model = "Random Forest"
    joblib.dump(kmeans, MODEL_DIR / "soil_kmeans.joblib")
    report = TrainingReport(scores=scores, best_model=best_model)
    return trained, report


def save_model(model: Pipeline) -> Path:
    model_path = MODEL_DIR / "random_forest.joblib"
    joblib.dump(model, model_path)
    return model_path


def get_or_train_model() -> Pipeline:
    model_path = MODEL_DIR / "random_forest.joblib"
    if model_path.exists():
        return joblib.load(model_path)

    df = load_dataset()
    trained, _ = train_models(df)
    save_model(trained["Random Forest"])
    return trained["Random Forest"]


def predict_yield(payload: Dict[str, float | str]) -> float:
    model = get_or_train_model()
    kmeans_path = MODEL_DIR / "soil_kmeans.joblib"
    kmeans = joblib.load(kmeans_path) if kmeans_path.exists() else None

    df = pd.DataFrame([payload])
    df, _ = add_soil_clusters(df, kmeans=kmeans)
    prediction = model.predict(df)[0]
    return float(np.round(prediction, 2))
