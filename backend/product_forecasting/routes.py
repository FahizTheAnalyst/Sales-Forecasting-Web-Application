from flask import Blueprint, jsonify
import pandas as pd
import numpy as np
from sklearn.linear_model import LinearRegression
from db import get_db_connection
from decorators import token_required
import pymysql
 
product_forecasting_bp = Blueprint("product_forecasting", __name__)
 
 
# ─────────────────────────────────────────
# GET ALL PRODUCT CATEGORIES IN A DATASET
# ─────────────────────────────────────────
@product_forecasting_bp.route("/products/<int:dataset_id>", methods=["GET"])
@token_required
def get_products(current_user, dataset_id):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)
 
        cursor.execute("""
            SELECT DISTINCT product_name, 
                   COUNT(*) as record_count,
                   SUM(revenue) as total_revenue
            FROM sales_records
            WHERE dataset_id = %s AND product_name IS NOT NULL
            GROUP BY product_name
            ORDER BY total_revenue DESC
        """, (dataset_id,))
 
        products = cursor.fetchall()
        cursor.close()
        connection.close()
 
        if not products:
            return jsonify({
                "has_products": False,
                "message": "No product data found. Your CSV may not have a product column."
            }), 200
 
        return jsonify({
            "has_products": True,
            "dataset_id": dataset_id,
            "products": [
                {
                    "name": p["product_name"],
                    "record_count": p["record_count"],
                    "total_revenue": round(float(p["total_revenue"]), 2)
                }
                for p in products
            ]
        }), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500
 
 
# ─────────────────────────────────────────
# FORECAST BY PRODUCT / CATEGORY
# ─────────────────────────────────────────
@product_forecasting_bp.route("/forecast-by-product/<int:dataset_id>", methods=["GET"])
@token_required
def forecast_by_product(current_user, dataset_id):
    from flask import request
    product_name = request.args.get("product")
 
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)
 
        if product_name:
            cursor.execute("""
                SELECT sale_date, revenue FROM sales_records
                WHERE dataset_id = %s AND product_name = %s
                ORDER BY sale_date ASC
            """, (dataset_id, product_name))
        else:
            # All products combined
            cursor.execute("""
                SELECT sale_date, SUM(revenue) as revenue FROM sales_records
                WHERE dataset_id = %s
                GROUP BY sale_date
                ORDER BY sale_date ASC
            """, (dataset_id,))
 
        records = cursor.fetchall()
        cursor.close()
        connection.close()
 
        if not records:
            return jsonify({"error": "No data found for this product"}), 404
 
        # Build monthly series
        df = pd.DataFrame(records)
        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"]   = df["revenue"].astype(float)
        df.set_index("sale_date", inplace=True)
        monthly = df["revenue"].resample("ME").sum()
 
        if len(monthly) < 2:
            return jsonify({"error": "Need at least 2 months of data"}), 400
 
        forecast_steps = 12
        model_name     = None
        predictions    = []
 
        # Try ARIMA first
        if len(monthly) >= 6:
            try:
                from statsmodels.tsa.statespace.sarimax import SARIMAX
                model = SARIMAX(monthly, order=(1, 1, 1), seasonal_order=(1, 1, 0, 12))
                model_fit = model.fit(disp=False)
                forecast_values = model_fit.forecast(steps=forecast_steps)
                model_name = "SARIMA(1,1,1)(1,1,0,12)" 
                last_date  = monthly.index.max()
                for i in range(forecast_steps):
                    fm  = last_date + pd.DateOffset(months=i + 1)
                    val = max(0.0, round(float(forecast_values.iloc[i]), 2))
                    predictions.append({"month": fm.strftime("%Y-%m"), "predicted_revenue": val})
            except Exception:
                model_name = None
 
        # Linear Regression fallback
        if not predictions:
            X  = np.arange(len(monthly)).reshape(-1, 1)
            y  = monthly.values
            lr = LinearRegression()
            lr.fit(X, y)
            last_date = monthly.index.max()
            for i in range(forecast_steps):
                x_pred = np.array([[len(monthly) + i]])
                val    = max(0.0, round(float(lr.predict(x_pred)[0]), 2))
                fm     = last_date + pd.DateOffset(months=i + 1)
                predictions.append({"month": fm.strftime("%Y-%m"), "predicted_revenue": val})
            model_name = "Linear Regression"
 
        historical = [
            {"month": d.strftime("%Y-%m"), "actual_revenue": round(float(v), 2)}
            for d, v in monthly.items()
        ]
 
        return jsonify({
            "dataset_id":    dataset_id,
            "product":       product_name or "All Products",
            "model_used":    model_name,
            "historical":    historical,
            "predictions":   predictions,
            "total_actual":  round(float(monthly.sum()), 2),
            "total_forecast": round(sum(p["predicted_revenue"] for p in predictions), 2),
        }), 200
 
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500
 
 
# ─────────────────────────────────────────
# COMPARE ALL PRODUCTS SIDE BY SIDE
# ─────────────────────────────────────────
@product_forecasting_bp.route("/product-comparison/<int:dataset_id>", methods=["GET"])
@token_required
def product_comparison(current_user, dataset_id):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)
 
        cursor.execute("""
            SELECT product_name,
                   SUM(revenue) as total_revenue,
                   COUNT(*) as sales_count,
                   AVG(revenue) as avg_revenue,
                   MIN(sale_date) as first_sale,
                   MAX(sale_date) as last_sale
            FROM sales_records
            WHERE dataset_id = %s AND product_name IS NOT NULL
            GROUP BY product_name
            ORDER BY total_revenue DESC
            LIMIT 10
        """, (dataset_id,))
 
        products = cursor.fetchall()
        cursor.close()
        connection.close()
 
        result = []
        for p in products:
            result.append({
                "name":          p["product_name"],
                "total_revenue": round(float(p["total_revenue"]), 2),
                "sales_count":   p["sales_count"],
                "avg_revenue":   round(float(p["avg_revenue"]), 2),
                "first_sale":    p["first_sale"].strftime("%Y-%m-%d") if p["first_sale"] else None,
                "last_sale":     p["last_sale"].strftime("%Y-%m-%d")  if p["last_sale"]  else None,
            })
 
        return jsonify({
            "dataset_id": dataset_id,
            "comparison": result
        }), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500