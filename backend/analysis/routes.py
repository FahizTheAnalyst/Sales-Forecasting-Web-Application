from flask import Blueprint, jsonify
import pandas as pd
import pymysql
from db import get_db_connection
from decorators import token_required
 
analysis_bp = Blueprint("analysis", __name__)
 
 
def _fetch_records(dataset_id):
    """Helper: fetch all records for a dataset in one connection."""
    connection = get_db_connection()
    cursor = connection.cursor(pymysql.cursors.DictCursor)
    cursor.execute(
        "SELECT sale_date, revenue FROM sales_records WHERE dataset_id = %s ORDER BY sale_date ASC",
        (dataset_id,)
    )
    records = cursor.fetchall()
    cursor.close()
    connection.close()
    return records
 
 
def _build_monthly_df(records):
    """Helper: clean records and return monthly resampled Series."""
    df = pd.DataFrame(records)
    df["sale_date"] = pd.to_datetime(df["sale_date"])
    df["revenue"]   = pd.to_numeric(df["revenue"], errors="coerce")
    df = df.dropna(subset=["revenue"])
    df.set_index("sale_date", inplace=True)
    return df["revenue"].resample("ME").sum()
 
 
# ─────────────────────────────────────────
# COMBINED KPI SUMMARY (single endpoint for dashboard)
# FIX: Returns all KPIs in ONE request instead of 5 separate calls
# ─────────────────────────────────────────
@analysis_bp.route("/analysis/summary/<int:dataset_id>", methods=["GET"])
@token_required
def summary(current_user, dataset_id):
    try:
        records = _fetch_records(dataset_id)
        if not records:
            return jsonify({"error": "No data found for this dataset"}), 404
 
        df = pd.DataFrame(records)
        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"]   = pd.to_numeric(df["revenue"], errors="coerce")
        df = df.dropna(subset=["revenue"])
 
        monthly = df.set_index("sale_date")["revenue"].resample("ME").sum()
        growth  = monthly.pct_change() * 100
 
        # Best & worst day
        best_idx  = df["revenue"].idxmax()
        worst_idx = df["revenue"].idxmin()
 
        monthly_list = [
            {"month": d.strftime("%Y-%m"), "revenue": round(float(v), 2)}
            for d, v in monthly.items()
        ]
 
        growth_list = [
            {"month": d.strftime("%Y-%m"), "growth_rate": round(float(v), 2)}
            for d, v in growth.items()
            if pd.notna(v)
        ]
 
        return jsonify({
            "dataset_id":    dataset_id,
            "total_revenue": round(float(df["revenue"].sum()), 2),
            "avg_monthly":   round(float(monthly.mean()), 2),
            "best_month":    monthly.idxmax().strftime("%Y-%m") if not monthly.empty else None,
            "worst_month":   monthly.idxmin().strftime("%Y-%m") if not monthly.empty else None,
            "best_day": {
                "date":    df.loc[best_idx, "sale_date"].strftime("%Y-%m-%d"),
                "revenue": round(float(df.loc[best_idx, "revenue"]), 2)
            },
            "worst_day": {
                "date":    df.loc[worst_idx, "sale_date"].strftime("%Y-%m-%d"),
                "revenue": round(float(df.loc[worst_idx, "revenue"]), 2)
            },
            "total_records": len(df),
            "monthly_sales": monthly_list,
            "growth_rate":   growth_list,
        }), 200
 
    except Exception as e:
        return jsonify({"error": f"Analysis failed: {str(e)}"}), 500
 
 
# ─────────────────────────────────────────
# TOTAL REVENUE
# ─────────────────────────────────────────
@analysis_bp.route("/total-revenue/<int:dataset_id>", methods=["GET"])
@token_required
def total_revenue(current_user, dataset_id):
    try:
        records = _fetch_records(dataset_id)
        if not records:
            return jsonify({"error": "No data found"}), 404
 
        df = pd.DataFrame(records)
        df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce").dropna()
 
        return jsonify({
            "dataset_id":    dataset_id,
            "total_revenue": round(float(df["revenue"].sum()), 2)
        }), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500
 
 
# ─────────────────────────────────────────
# MONTHLY SALES
# ─────────────────────────────────────────
@analysis_bp.route("/monthly-sales/<int:dataset_id>", methods=["GET"])
@token_required
def monthly_sales(current_user, dataset_id):
    try:
        records = _fetch_records(dataset_id)
        if not records:
            return jsonify({"error": "No data found"}), 404
 
        monthly = _build_monthly_df(records)
        result  = [
            {"month": d.strftime("%Y-%m"), "revenue": round(float(v), 2)}
            for d, v in monthly.items()
        ]
        return jsonify({"dataset_id": dataset_id, "monthly_sales": result}), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500
 
 
# ─────────────────────────────────────────
# GROWTH RATE
# ─────────────────────────────────────────
@analysis_bp.route("/growth-rate/<int:dataset_id>", methods=["GET"])
@token_required
def growth_rate(current_user, dataset_id):
    try:
        records = _fetch_records(dataset_id)
        if not records:
            return jsonify({"error": "No data found"}), 404
 
        monthly = _build_monthly_df(records)
        growth  = monthly.pct_change() * 100
        result  = [
            {"month": d.strftime("%Y-%m"), "growth_rate_percent": round(float(v), 2)}
            for d, v in growth.items()
            if pd.notna(v)
        ]
        return jsonify({"dataset_id": dataset_id, "growth_rate": result}), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500
 
 
# ─────────────────────────────────────────
# BEST SALES DAY
# ─────────────────────────────────────────
@analysis_bp.route("/best-sales-day/<int:dataset_id>", methods=["GET"])
@token_required
def best_sales_day(current_user, dataset_id):
    try:
        records = _fetch_records(dataset_id)
        if not records:
            return jsonify({"error": "No data found"}), 404
 
        df  = pd.DataFrame(records)
        df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce")
        df  = df.dropna(subset=["revenue"])
        idx = df["revenue"].idxmax()
        best = df.loc[idx]
 
        return jsonify({
            "dataset_id":    dataset_id,
            "best_sales_day": pd.to_datetime(best["sale_date"]).strftime("%Y-%m-%d"),
            "revenue":       round(float(best["revenue"]), 2)
        }), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500
 
 
# ─────────────────────────────────────────
# SEASONALITY ANALYSIS
# ─────────────────────────────────────────
@analysis_bp.route("/analysis/seasonality/<int:dataset_id>", methods=["GET"])
@token_required
def seasonality(current_user, dataset_id):
    try:
        records = _fetch_records(dataset_id)
        if not records:
            return jsonify({"error": "No data found"}), 404
 
        df = pd.DataFrame(records)
        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"]   = pd.to_numeric(df["revenue"], errors="coerce")
        df = df.dropna(subset=["revenue"])
 
        # Average revenue by calendar month (1=Jan ... 12=Dec)
        df["month_num"]  = df["sale_date"].dt.month
        df["month_name"] = df["sale_date"].dt.strftime("%b")
        monthly_avg = (
            df.groupby(["month_num", "month_name"])["revenue"]
            .mean()
            .reset_index()
            .sort_values("month_num")
        )
 
        # Yearly totals
        df["year"] = df["sale_date"].dt.year
        yearly = (
            df.groupby("year")["revenue"]
            .sum()
            .reset_index()
            .sort_values("year")
        )
 
        # Peak and low season
        peak_row = monthly_avg.loc[monthly_avg["revenue"].idxmax()]
        low_row  = monthly_avg.loc[monthly_avg["revenue"].idxmin()]
 
        season_data = [
            {
                "month_num":  int(r["month_num"]),
                "month":      r["month_name"],
                "avg_revenue": round(float(r["revenue"]), 2),
            }
            for _, r in monthly_avg.iterrows()
        ]
 
        yearly_data = [
            {"year": int(r["year"]), "total_revenue": round(float(r["revenue"]), 2)}
            for _, r in yearly.iterrows()
        ]
 
        return jsonify({
            "dataset_id":   dataset_id,
            "seasonality":  season_data,
            "yearly":       yearly_data,
            "peak_month":   peak_row["month_name"],
            "low_month":    low_row["month_name"],
            "peak_revenue": round(float(peak_row["revenue"]), 2),
            "low_revenue":  round(float(low_row["revenue"]), 2),
        }), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500
 
 
# ─────────────────────────────────────────
# WORST SALES DAY
# ─────────────────────────────────────────
@analysis_bp.route("/worst-sales-day/<int:dataset_id>", methods=["GET"])
@token_required
def worst_sales_day(current_user, dataset_id):
    try:
        records = _fetch_records(dataset_id)
        if not records:
            return jsonify({"error": "No data found"}), 404
 
        df  = pd.DataFrame(records)
        df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce")
        df  = df.dropna(subset=["revenue"])
        idx = df["revenue"].idxmin()
        worst = df.loc[idx]
 
        return jsonify({
            "dataset_id":     dataset_id,
            "worst_sales_day": pd.to_datetime(worst["sale_date"]).strftime("%Y-%m-%d"),
            "revenue":        round(float(worst["revenue"]), 2)
        }), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500
 