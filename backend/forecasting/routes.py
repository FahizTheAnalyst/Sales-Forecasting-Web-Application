from flask import Blueprint, jsonify
import pandas as pd
from statsmodels.tsa.arima.model import ARIMA
from db import get_db_connection
from decorators import token_required

forecasting_bp = Blueprint("forecasting", __name__)


# ---------------- FORECAST ----------------
@forecasting_bp.route("/forecast/<int:dataset_id>", methods=["GET"])
@token_required
def forecast(current_user, dataset_id):
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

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

        df = pd.DataFrame(records, columns=["sale_date", "revenue"])
        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"] = df["revenue"].astype(float)
        df = df.groupby("sale_date")["revenue"].sum().reset_index()
        df.set_index("sale_date", inplace=True)

        monthly = df["revenue"].resample("ME").sum()

        if len(monthly) >= 6:
            try:
                model = ARIMA(monthly, order=(1, 1, 1))
                model_fit = model.fit()

                forecast_steps = 12
                forecast_values = model_fit.forecast(steps=forecast_steps)
                last_date = monthly.index.max()

                predictions = []
                for i in range(forecast_steps):
                    forecast_month = last_date + pd.DateOffset(months=i + 1)
                    predicted_value = round(float(forecast_values.iloc[i]), 2)

                    cursor.execute(
                        """
                        INSERT INTO forecast_results
                        (dataset_id, forecast_month, predicted_revenue)
                        VALUES (%s, %s, %s)
                        """,
                        (dataset_id, forecast_month.strftime("%Y-%m-%d"), predicted_value)
                    )

                    predictions.append({
                        "month": forecast_month.strftime("%Y-%m"),
                        "predicted_revenue": predicted_value
                    })

                connection.commit()
                cursor.close()
                connection.close()

                return jsonify({
                    "dataset_id": dataset_id,
                    "model_used": "ARIMA(1,1,1)",
                    "forecast_months": 12,
                    "predictions": predictions
                }), 200

            except Exception as e:
                return jsonify({"error": f"ARIMA failed: {str(e)}"}), 500

        else:
            return _moving_average_forecast(dataset_id, monthly)

    except ValueError as e:
        return jsonify({"error": f"Data format error: {str(e)}"}), 400
    except Exception as e:
        return jsonify({"error": f"Forecast failed: {str(e)}"}), 500


# ---------------- MOVING AVERAGE FALLBACK ----------------
def _moving_average_forecast(dataset_id, monthly):
    predicted_revenue = monthly.mean()
    last_date = monthly.index.max()

    predictions = []
    for i in range(12):
        forecast_month = last_date + pd.DateOffset(months=i + 1)
        predictions.append({
            "month": forecast_month.strftime("%Y-%m"),
            "predicted_revenue": round(float(predicted_revenue), 2)
        })

    return jsonify({
        "dataset_id": dataset_id,
        "model_used": "Simple Moving Average",
        "forecast_months": 12,
        "predictions": predictions
    }), 200