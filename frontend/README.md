# Multi-Horizon Internet Traffic Forecasting (DS-473)

Forecasting hourly internet traffic (`n_bytes`) 1, 6 and 24 hours ahead, with a web dashboard for the results.

## Data

- Dataset: CESNET-TimeSeries26
- Series used: Institution 0, hourly
- Timeline: October 2023 to June 2026, 23,902 hours, 452 missing
- Short gaps are imputed. Two long gaps (50 h and 380 h) split the series into 3 segments
- Chronological split: train, validation, test (70/15/15)

## Models and results

Simple baselines, Holt-Winters, SARIMA and XGBoost with lag features.

XGBoost (univariate) SMAPE on the test split:

| Horizon | SMAPE |
|---|---|
| 1 hour | 22.31 |
| 6 hours | 28.61 |
| 24 hours | 27.37 |

The test split was also used in later exploratory comparisons, so it is not a fully untouched holdout.

## Project structure

- `03` to `11` notebooks: EDA, preprocessing, analysis, models, drift, capacity
- `export_forecasts.py`: exports hourly predictions from the saved models
- `backend/`: FastAPI service that serves the files in `outputs/`
- Frontend (React, Vite, Recharts): `C:\dev\traffic-frontend`

## How to run

Use two terminals and keep both open.

**1. Backend** (from the project root):

```powershell
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --reload --port 8001
```

Check: http://127.0.0.1:8001/health

**2. Frontend:**

```powershell
cd C:\dev\traffic-frontend
npm install   # first time only
npm run dev
```

Open http://localhost:5173

## Refreshing the forecast page data

```powershell
.\.venv\Scripts\python.exe export_forecasts.py
```

The script uses the saved models and does not retrain them.

## Dashboard pages

Data and EDA, Preprocessing, Time Series Analysis, Model Comparison, Univariate vs Multivariate, Drift and Retraining, Capacity and Peaks, Forecast vs Actual.