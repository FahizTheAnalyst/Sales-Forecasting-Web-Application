from flask import Blueprint, request, jsonify
import pandas as pd
from db import get_db_connection
from decorators import token_required

datasets_bp = Blueprint("datasets", __name__)


# ---------------- UPLOAD DATASET ----------------
@datasets_bp.route("/upload-dataset", methods=["POST"])
@token_required
def upload_dataset(current_user):
    if 'file' not in request.files:
        return jsonify({"message": "No file uploaded"}), 400

    file = request.files['file']

    if file.filename == "":
        return jsonify({"message": "No selected file"}), 400

    try:
        df = pd.read_csv(file)

        # Validate required columns
        required_columns = ["date", "revenue"]
        for col in required_columns:
            if col not in df.columns:
                return jsonify({"error": f"Missing required column: {col}"}), 400

        # Clean data
        df["date"] = pd.to_datetime(df["date"], errors="coerce")
        df = df.dropna(subset=["date", "revenue"])

        connection = get_db_connection()
        cursor = connection.cursor()

        dataset_name = file.filename
        cursor.execute(
            "INSERT INTO sales_dataset (user_id, dataset_name) VALUES (%s, %s)",
            (current_user["user_id"], dataset_name)
        )
        connection.commit()

        dataset_id = cursor.lastrowid

        for _, row in df.iterrows():
            cursor.execute(
                """
                INSERT INTO sales_records (dataset_id, sale_date, revenue)
                VALUES (%s, %s, %s)
                """,
                (dataset_id, row["date"].date(), row["revenue"])
            )

        connection.commit()
        cursor.close()
        connection.close()

        return jsonify({
            "message": "Dataset uploaded and saved successfully",
            "dataset_id": dataset_id,
            "rows_inserted": len(df)
        }), 201

    except Exception as e:
        return jsonify({"error": str(e)}), 500