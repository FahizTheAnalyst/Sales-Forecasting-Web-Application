from flask import Blueprint, request, jsonify
import pandas as pd
import pymysql
from db import get_db_connection
from decorators import token_required, admin_required
 
datasets_bp = Blueprint("datasets", __name__)

COST_ALIASES = [
    "cost", "costs", "cost_price", "unit_cost", "cogs",
    "expense", "expenses", "total_cost", "purchase_price"
]

def detect_cost_column(columns):
    for alias in COST_ALIASES:
        if alias in columns:
            return alias
    return None
 
 
# ─────────────────────────────────────────
# SMART COLUMN DETECTION
# Accepts any Kaggle CSV with date + revenue/sales columns
# ─────────────────────────────────────────
DATE_COLUMN_NAMES = [
    "date", "Date", "DATE",
    "order_date", "Order Date", "OrderDate",
    "transaction_date", "Transaction Date",
    "sale_date", "Sale Date", "SaleDate",
    "invoice_date", "Invoice Date", "InvoiceDate",
    "purchase_date", "Purchase Date",
    "ship_date", "Ship Date",
    "period", "Period", "month", "Month", "year", "Year"
]
 
REVENUE_COLUMN_NAMES = [
    "revenue", "Revenue", "REVENUE",
    "sales", "Sales", "SALES",
    "amount", "Amount", "AMOUNT",
    "total", "Total", "TOTAL",
    "total_sales", "Total Sales", "TotalSales",
    "total_revenue", "Total Revenue", "TotalRevenue",
    "sale_amount", "Sale Amount", "SaleAmount",
    "gross_sales", "Gross Sales", "GrossSales",
    "net_sales", "Net Sales", "NetSales",
    "price", "Price", "PRICE",
    "value", "Value", "VALUE",
    "income", "Income", "INCOME",
    "turnover", "Turnover",
]
 
PRODUCT_COLUMN_NAMES = [
    "product", "Product", "product_name", "Product Name",
    "ProductName", "item", "Item", "item_name", "Item Name",
    "product_id", "Product ID", "sku", "SKU",
    "category", "Category", "description", "Description"
]
 
QUANTITY_COLUMN_NAMES = [
    "quantity", "Quantity", "QUANTITY",
    "qty", "Qty", "QTY",
    "units", "Units", "unit_sold",
    "quantity_sold", "Quantity Sold", "units_sold"
]
 
 
def find_column(df_columns, candidates):
    """Find first matching column name from candidates list."""
    for candidate in candidates:
        if candidate in df_columns:
            return candidate
    lower_cols = {c.lower(): c for c in df_columns}
    for candidate in candidates:
        if candidate.lower() in lower_cols:
            return lower_cols[candidate.lower()]
    return None
 
 
# ─────────────────────────────────────────
# UPLOAD DATASET
# ─────────────────────────────────────────
@datasets_bp.route("/upload-dataset", methods=["POST"])
@token_required
def upload_dataset(current_user):
    if "file" not in request.files:
        return jsonify({"message": "No file uploaded"}), 400
 
    file = request.files["file"]
    if file.filename == "":
        return jsonify({"message": "No file selected"}), 400
 
    if not file.filename.endswith(".csv"):
        return jsonify({"message": "Only CSV files are supported"}), 400
 
    try:
        df = pd.read_csv(file)
        detected_columns = list(df.columns)
 
        date_col = find_column(df.columns, DATE_COLUMN_NAMES)
        if not date_col:
            return jsonify({
                "error": f"No date column found. Your columns are: {detected_columns}. Please rename your date column to 'date'."
            }), 400
 
        revenue_col = find_column(df.columns, REVENUE_COLUMN_NAMES)
        if not revenue_col:
            return jsonify({
                "error": f"No revenue/sales column found. Your columns are: {detected_columns}. Please rename your sales column to 'revenue'."
            }), 400
 
        product_col  = find_column(df.columns, PRODUCT_COLUMN_NAMES)
        quantity_col = find_column(df.columns, QUANTITY_COLUMN_NAMES)
        cost_col = detect_cost_column(df.columns)
        if cost_col:
            df[cost_col] = pd.to_numeric(df[cost_col], errors="coerce")
 
        df[date_col]    = pd.to_datetime(df[date_col], errors="coerce")
        df[revenue_col] = pd.to_numeric(df[revenue_col], errors="coerce")
        df = df.dropna(subset=[date_col, revenue_col])
        df = df[df[revenue_col] >= 0]
 
        if df.empty:
            return jsonify({"error": "No valid data rows after cleaning."}), 400
 
        connection = get_db_connection()
        cursor = connection.cursor()
 
        cursor.execute(
            "INSERT INTO sales_dataset (user_id, dataset_name, row_count) VALUES (%s, %s, %s)",
            (current_user["user_id"], file.filename, len(df))
        )
        connection.commit()
        dataset_id = cursor.lastrowid
 
        rows = []
        for _, row in df.iterrows():
            rows.append((
                dataset_id,
                row[date_col].date(),
                str(row[product_col])  if product_col  and pd.notna(row.get(product_col))  else None,
                int(row[quantity_col]) if quantity_col and pd.notna(row.get(quantity_col)) else None,
                float(row[revenue_col]),
                float(row[cost_col]) if cost_col and pd.notna(row.get(cost_col)) else None
            ))
 
        cursor.executemany(
            "INSERT INTO sales_records (dataset_id, sale_date, product_name, quantity, revenue, cost) VALUES (%s, %s, %s, %s, %s, %s)",
            rows
        )
        connection.commit()
        cursor.close()
        connection.close()
 
        return jsonify({
            "message":         "Dataset uploaded successfully",
            "dataset_id":      dataset_id,
            "rows_inserted":   len(rows),
            "date_column":     date_col,
            "revenue_column":  revenue_col,
            "product_column":  product_col,
            "quantity_column": quantity_col,
            "cost_column":     cost_col
        }), 201
 
    except Exception as e:
        import traceback
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500
 
 
# ─────────────────────────────────────────
# GET ALL DATASETS FOR CURRENT USER
# ─────────────────────────────────────────
@datasets_bp.route("/datasets", methods=["GET"])
@token_required
def get_datasets(current_user):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)
 
        if current_user["role"] == "admin":
            cursor.execute("""
                SELECT sd.id, sd.dataset_name, sd.row_count, sd.uploaded_at,
                       u.name AS uploaded_by
                FROM sales_dataset sd
                JOIN users u ON sd.user_id = u.id
                ORDER BY sd.uploaded_at DESC
            """)
        else:
            cursor.execute("""
                SELECT id, dataset_name, row_count, uploaded_at
                FROM sales_dataset
                WHERE user_id = %s
                ORDER BY uploaded_at DESC
            """, (current_user["user_id"],))
 
        datasets = cursor.fetchall()
        cursor.close()
        connection.close()
 
        for d in datasets:
            if d.get("uploaded_at"):
                d["uploaded_at"] = d["uploaded_at"].strftime("%Y-%m-%d %H:%M")
 
        return jsonify({"datasets": datasets}), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500
 
 
# ─────────────────────────────────────────
# DELETE DATASET
# ─────────────────────────────────────────
@datasets_bp.route("/datasets/<int:dataset_id>", methods=["DELETE"])
@token_required
def delete_dataset(current_user, dataset_id):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)
 
        cursor.execute("SELECT user_id FROM sales_dataset WHERE id = %s", (dataset_id,))
        dataset = cursor.fetchone()
 
        if not dataset:
            return jsonify({"error": "Dataset not found"}), 404
 
        if current_user["role"] != "admin" and dataset["user_id"] != current_user["user_id"]:
            return jsonify({"error": "Not authorized to delete this dataset"}), 403
 
        cursor.execute("DELETE FROM sales_dataset WHERE id = %s", (dataset_id,))
        connection.commit()
        cursor.close()
        connection.close()
 
        return jsonify({"message": "Dataset deleted successfully"}), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500
    
#Profit margin endpoint
@datasets_bp.route("/profit-margin/<int:dataset_id>", methods=["GET"])
@token_required
def profit_margin(current_user, dataset_id):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)
        cursor.execute("""
            SELECT sale_date, revenue, cost FROM sales_records
            WHERE dataset_id = %s AND cost IS NOT NULL
            ORDER BY sale_date ASC
        """, (dataset_id,))
        records = cursor.fetchall()
        cursor.close()
        connection.close()

        if not records:
            return jsonify({"has_cost_data": False}), 200

        df = pd.DataFrame(records)
        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"]   = df["revenue"].astype(float)
        df["cost"]      = df["cost"].astype(float)
        df["profit"]    = df["revenue"] - df["cost"]
        df.set_index("sale_date", inplace=True)

        monthly_rev    = df["revenue"].resample("ME").sum()
        monthly_cost   = df["cost"].resample("ME").sum()
        monthly_profit = df["profit"].resample("ME").sum()
        monthly_margin = (monthly_profit / monthly_rev * 100).round(2)

        monthly_data = [{
            "month":          d.strftime("%Y-%m"),
            "revenue":        round(float(monthly_rev[d]),    2),
            "cost":           round(float(monthly_cost[d]),   2),
            "profit":         round(float(monthly_profit[d]), 2),
            "margin_percent": round(float(monthly_margin[d]), 2),
        } for d in monthly_rev.index]

        return jsonify({
            "has_cost_data":      True,
            "total_revenue":      round(float(df["revenue"].sum()), 2),
            "total_cost":         round(float(df["cost"].sum()),    2),
            "total_profit":       round(float(df["profit"].sum()),  2),
            "avg_margin":         round(float(monthly_margin.mean()), 2),
            "best_margin_month":  monthly_margin.idxmax().strftime("%Y-%m"),
            "worst_margin_month": monthly_margin.idxmin().strftime("%Y-%m"),
            "monthly":            monthly_data,
        }), 200

    except Exception as e:
        return jsonify({"error": str(e)}), 500