from __future__ import annotations

from pathlib import Path
import json

import numpy as np
import pandas as pd
import tensorflow as tf
from tensorflow.keras import Sequential
from tensorflow.keras.layers import LSTM, Dense

DATA_DIR = Path(__file__).resolve().parents[1] / "data"
MODEL_DIR = Path(__file__).resolve().parents[1] / "models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)


def build_sequences(df: pd.DataFrame, window: int = 3):
    df = df.sort_values("year")
    features = df[["rainfall", "temperature", "humidity"]].values
    X, y = [], []
    for i in range(len(features) - window):
        X.append(features[i : i + window])
        y.append(features[i + window])
    return np.array(X), np.array(y)


def train_lstm():
    df = pd.read_csv(DATA_DIR / "weather.csv")
    X, y = build_sequences(df, window=3)

    model = Sequential([
        LSTM(32, input_shape=(X.shape[1], X.shape[2])),
        Dense(16, activation="relu"),
        Dense(3),
    ])
    model.compile(optimizer="adam", loss="mse")
    history = model.fit(X, y, epochs=30, batch_size=8, verbose=0)

    model.save(MODEL_DIR / "lstm_weather.keras")
    with (MODEL_DIR / "lstm_history.json").open("w", encoding="utf-8") as handle:
        json.dump(history.history, handle)
    print("LSTM model saved.")


if __name__ == "__main__":
    train_lstm()
