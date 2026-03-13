from flask import Blueprint, jsonify
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
from db import get_db_connection
from decorators import token_required
import pymysql
 
forecasting_bp = Blueprint("forecasting", __name__)
 
 
# ─────────────────────────────────────────
# FORECAST
# FIX: No duplicate inserts — clears old forecast first
# FIX: model_used now saved to DB
# FIX: Returns both historical + forecast for chart overlay
# FIX: Linear Regression added as better fallback than flat average
# ─────────────────────────────────────────
@forecasting_bp.route("/forecast/<int:dataset_id>", methods=["GET"])
@token_required
def forecast(current_user, dataset_id):
    connection = None
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)
 
        # Fetch sales records
        cursor.execute(
            """
            SELECT sale_date, revenue
            FROM sales_records
            WHERE dataset_id = %s
            ORDER BY sale_date ASC
            """,
            (dataset_id,)
        )
        records = cursor.fetchall()
 
        if not records:
            return jsonify({"error": "No data found for this dataset"}), 404
 
        # Build monthly time-series
        df = pd.DataFrame(records)
        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"]   = df["revenue"].astype(float)
        df.set_index("sale_date", inplace=True)
        monthly = df["revenue"].resample("ME").sum()
 
        if len(monthly) < 2:
            return jsonify({"error": "Need at least 2 months of data to forecast"}), 400
 
        forecast_steps = 12
        model_name     = None
        predictions    = []
 
        # ── Try ARIMA first (needs ≥6 months) ──
        if len(monthly) >= 6:
            try:
                from statsmodels.tsa.statespace.sarimax import SARIMAX
                model = SARIMAX(monthly, order=(1, 1, 1), seasonal_order=(1, 1, 0, 12))
                model_fit = model.fit(disp=False)
                forecast_values = model_fit.forecast(steps=forecast_steps)
                model_name = "SARIMA(1,1,1)(1,1,0,12)"
 
                last_date = monthly.index.max()
                for i in range(forecast_steps):
                    fm  = last_date + pd.DateOffset(months=i + 1)
                    val = max(0.0, round(float(forecast_values.iloc[i]), 2))
                    predictions.append({"month": fm.strftime("%Y-%m"), "predicted_revenue": val})
 
            except Exception:
                model_name = None  # fall through to linear regression
 
        # ── Linear Regression fallback ──
        if not predictions:
            X = np.arange(len(monthly)).reshape(-1, 1)
            y = monthly.values
            lr = LinearRegression()
            lr.fit(X, y)
 
            last_date = monthly.index.max()
            for i in range(forecast_steps):
                x_pred = np.array([[len(monthly) + i]])
                val    = max(0.0, round(float(lr.predict(x_pred)[0]), 2))
                fm     = last_date + pd.DateOffset(months=i + 1)
                predictions.append({"month": fm.strftime("%Y-%m"), "predicted_revenue": val})
 
            model_name = "Linear Regression"
 
        # FIX: Delete previous forecasts for this dataset before inserting new ones
        cursor.execute(
            "DELETE FROM forecast_results WHERE dataset_id = %s",
            (dataset_id,)
        )
 
        # Insert new forecast rows
        rows = [
            (dataset_id, p["month"] + "-01", p["predicted_revenue"], model_name)
            for p in predictions
        ]
        cursor.executemany(
            """
            INSERT INTO forecast_results (dataset_id, forecast_month, predicted_revenue, model_used)
            VALUES (%s, %s, %s, %s)
            """,
            rows
        )
        connection.commit()
 
        # Build historical data for chart overlay
        historical = [
            {"month": d.strftime("%Y-%m"), "actual_revenue": round(float(v), 2)}
            for d, v in monthly.items()
        ]
 
        cursor.close()
        connection.close()
 
        return jsonify({
            "dataset_id":     dataset_id,
            "model_used":     model_name,
            "forecast_months": forecast_steps,
            "historical":     historical,
            "predictions":    predictions
        }), 200
 
    except Exception as e:
        if connection:
            connection.close()
        return jsonify({"error": f"Forecast failed: {str(e)}"}), 500
 
 
# ─────────────────────────────────────────
# GET SAVED FORECAST (without re-running model)
# ─────────────────────────────────────────
@forecasting_bp.route("/forecast-results/<int:dataset_id>", methods=["GET"])
@token_required
def get_forecast_results(current_user, dataset_id):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)
 
        cursor.execute(
            """
            SELECT forecast_month, predicted_revenue, model_used
            FROM forecast_results
            WHERE dataset_id = %s
            ORDER BY forecast_month ASC
            """,
            (dataset_id,)
        )
        results = cursor.fetchall()
        cursor.close()
        connection.close()
 
        if not results:
            return jsonify({"message": "No forecast found. Run /forecast first."}), 404
 
        predictions = [
            {
                "month":             r["forecast_month"].strftime("%Y-%m"),
                "predicted_revenue": float(r["predicted_revenue"]),
                "model_used":        r["model_used"]
            }
            for r in results
        ]
 
        return jsonify({
            "dataset_id":  dataset_id,
            "predictions": predictions
        }), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500