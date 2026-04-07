# Crop Yield Intelligence

AI-assisted crop yield prediction using soil, weather, and crop data. The system compares Linear Regression, Decision Tree, Random Forest, and LSTM, applies K-Means soil clustering, and serves predictions through a Flask + SQLite web app with a modern dashboard UI.

## What is included
- Flask backend with SQLite storage
- Modern HTML/CSS/JS frontend
- Synthetic datasets (soil, weather, crop yield)
- ML training pipeline and model evaluation
- LSTM weather sequence trainer
- Jupyter notebook for analysis

## Quick start
1. Create and activate a Python environment.
2. Install dependencies:
   - `pip install -r requirements.txt`
3. Generate datasets (optional):
   - `python scripts/generate_datasets.py`
4. Train models:
   - `python scripts/train_models.py`
5. Run the app:
   - `python wsgi.py`

The app will be available at http://127.0.0.1:5000.

## Data files
- data/soil.csv
- data/weather.csv
- data/crop_yield.csv
- data/combined.csv

## Notebook
Open notebooks/crop_yield_analysis.ipynb in Jupyter or VS Code.
