from flask import Blueprint, jsonify, request
import pymysql
from db import get_db_connection
from decorators import token_required, admin_required
 
admin_bp = Blueprint("admin", __name__)
 
 
# ─────────────────────────────────────────
# GET ALL USERS
# ─────────────────────────────────────────
@admin_bp.route("/admin/users", methods=["GET"])
@token_required
@admin_required
def get_all_users(current_user):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)
        cursor.execute(
            "SELECT id, name, email, role, created_at FROM users ORDER BY created_at DESC"
        )
        users = cursor.fetchall()
        cursor.close()
        connection.close()
 
        for u in users:
            if u.get("created_at"):
                u["created_at"] = u["created_at"].strftime("%Y-%m-%d %H:%M")
 
        return jsonify({"users": users}), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500
 
 
# ─────────────────────────────────────────
# DELETE USER
# ─────────────────────────────────────────
@admin_bp.route("/admin/users/<int:user_id>", methods=["DELETE"])
@token_required
@admin_required
def delete_user(current_user, user_id):
    if user_id == current_user["user_id"]:
        return jsonify({"error": "Cannot delete your own account"}), 400
 
    try:
        connection = get_db_connection()
        cursor = connection.cursor()
        cursor.execute("DELETE FROM users WHERE id = %s", (user_id,))
        connection.commit()
        cursor.close()
        connection.close()
        return jsonify({"message": "User deleted successfully"}), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500
 
 
# ─────────────────────────────────────────
# GET SYSTEM STATS (admin dashboard summary)
# ─────────────────────────────────────────
@admin_bp.route("/admin/stats", methods=["GET"])
@token_required
@admin_required
def system_stats(current_user):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)
 
        cursor.execute("SELECT COUNT(*) AS total_users FROM users")
        total_users = cursor.fetchone()["total_users"]
 
        cursor.execute("SELECT COUNT(*) AS total_datasets FROM sales_dataset")
        total_datasets = cursor.fetchone()["total_datasets"]
 
        cursor.execute("SELECT COUNT(*) AS total_records FROM sales_records")
        total_records = cursor.fetchone()["total_records"]
 
        cursor.execute("SELECT COUNT(*) AS total_forecasts FROM forecast_results")
        total_forecasts = cursor.fetchone()["total_forecasts"]
 
        cursor.execute("""
            SELECT u.name, COUNT(sd.id) AS dataset_count
            FROM users u
            LEFT JOIN sales_dataset sd ON u.id = sd.user_id
            GROUP BY u.id, u.name
            ORDER BY dataset_count DESC
            LIMIT 5
        """)
        top_users = cursor.fetchall()
 
        cursor.close()
        connection.close()
 
        return jsonify({
            "total_users":     total_users,
            "total_datasets":  total_datasets,
            "total_records":   total_records,
            "total_forecasts": total_forecasts,
            "top_users":       top_users
        }), 200
 
    except Exception as e:
        return jsonify({"error": str(e)}), 500