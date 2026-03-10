from flask import Blueprint, jsonify
import pandas as pd
import pymysql
from db import get_db_connection
from decorators import token_required

analysis_bp = Blueprint("analysis", __name__)


# ---------------- TOTAL REVENUE ----------------
@analysis_bp.route("/total-revenue/<int:dataset_id>", methods=["GET"])
@token_required
def total_revenue(current_user, dataset_id):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)

        cursor.execute(
            "SELECT sale_date, revenue FROM sales_records WHERE dataset_id = %s",
            (dataset_id,)
        )
        records = cursor.fetchall()
        cursor.close()
        connection.close()

        if not records:
            return jsonify({"error": "No data found for this dataset"}), 404

        df = pd.DataFrame(records)
        df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce")
        df = df.dropna(subset=["revenue"])

        return jsonify({
            "dataset_id": dataset_id,
            "total_revenue": round(float(df["revenue"].sum()), 2)
        }), 200

    except Exception as e:
        return jsonify({"error": f"Analysis failed: {str(e)}"}), 500


# ---------------- MONTHLY SALES ----------------
@analysis_bp.route("/monthly-sales/<int:dataset_id>", methods=["GET"])
@token_required
def monthly_sales(current_user, dataset_id):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)

        cursor.execute(
            "SELECT sale_date, revenue FROM sales_records WHERE dataset_id = %s",
            (dataset_id,)
        )
        records = cursor.fetchall()
        cursor.close()
        connection.close()

        if not records:
            return jsonify({"error": "No data found"}), 404

        df = pd.DataFrame(records)
        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce")
        df = df.dropna(subset=["revenue"])
        df.set_index("sale_date", inplace=True)

        monthly = df["revenue"].resample("ME").sum()

        result = [
            {"month": date.strftime("%Y-%m"), "revenue": round(float(value), 2)}
            for date, value in monthly.items()
        ]

        return jsonify({"dataset_id": dataset_id, "monthly_sales": result}), 200

    except Exception as e:
        return jsonify({"error": f"Monthly analysis failed: {str(e)}"}), 500


# ---------------- GROWTH RATE ----------------
@analysis_bp.route("/growth-rate/<int:dataset_id>", methods=["GET"])
@token_required
def growth_rate(current_user, dataset_id):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)

        cursor.execute(
            "SELECT sale_date, revenue FROM sales_records WHERE dataset_id = %s",
            (dataset_id,)
        )
        records = cursor.fetchall()
        cursor.close()
        connection.close()

        if not records:
            return jsonify({"error": "No data found"}), 404

        df = pd.DataFrame(records)
        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce")
        df = df.dropna(subset=["revenue"])
        df.set_index("sale_date", inplace=True)

        monthly = df["revenue"].resample("ME").sum()
        growth = monthly.pct_change() * 100

        result = [
            {"month": date.strftime("%Y-%m"), "growth_rate_percent": round(float(value), 2)}
            for date, value in growth.items()
            if pd.notna(value)
        ]

        return jsonify({"dataset_id": dataset_id, "growth_rate": result}), 200

    except Exception as e:
        return jsonify({"error": f"Growth calculation failed: {str(e)}"}), 500


# ---------------- BEST SALES DAY ----------------
@analysis_bp.route("/best-sales-day/<int:dataset_id>", methods=["GET"])
@token_required
def best_sales_day(current_user, dataset_id):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)

        cursor.execute(
            "SELECT sale_date, revenue FROM sales_records WHERE dataset_id = %s",
            (dataset_id,)
        )
        records = cursor.fetchall()
        cursor.close()
        connection.close()

        if not records:
            return jsonify({"error": "No data found"}), 404

        df = pd.DataFrame(records)
        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce")
        df = df.dropna(subset=["revenue"])

        best_day = df.loc[df["revenue"].idxmax()]

        return jsonify({
            "dataset_id": dataset_id,
            "best_sales_day": best_day["sale_date"].strftime("%Y-%m-%d"),
            "revenue": round(float(best_day["revenue"]), 2)
        }), 200

    except Exception as e:
        return jsonify({"error": f"Best sales day analysis failed: {str(e)}"}), 500


# ---------------- WORST SALES DAY ----------------
@analysis_bp.route("/worst-sales-day/<int:dataset_id>", methods=["GET"])
@token_required
def worst_sales_day(current_user, dataset_id):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)

        cursor.execute(
            "SELECT sale_date, revenue FROM sales_records WHERE dataset_id = %s",
            (dataset_id,)
        )
        records = cursor.fetchall()
        cursor.close()
        connection.close()

        if not records:
            return jsonify({"error": "No data found"}), 404

        df = pd.DataFrame(records)
        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce")
        df = df.dropna(subset=["revenue"])

        worst_day = df.loc[df["revenue"].idxmin()]

        return jsonify({
            "dataset_id": dataset_id,
            "worst_sales_day": worst_day["sale_date"].strftime("%Y-%m-%d"),
            "revenue": round(float(worst_day["revenue"]), 2)
        }), 200

    except Exception as e:
        return jsonify({"error": f"Worst sales day analysis failed: {str(e)}"}), 500