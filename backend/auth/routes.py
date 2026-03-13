from flask import Blueprint, request, jsonify, current_app
import bcrypt
import jwt
import datetime
import pymysql
from db import get_db_connection
from decorators import token_required
 
auth_bp = Blueprint("auth", __name__)
 
 
# ─────────────────────────────────────────
# REGISTER
# FIX: Input validation + duplicate email handling
# ─────────────────────────────────────────
@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json()
 
    # FIX: Validate required fields
    name     = (data.get("name")     or "").strip()
    email    = (data.get("email")    or "").strip()
    password = (data.get("password") or "").strip()
    role     = data.get("role", "manager")
 
    if not name or not email or not password:
        return jsonify({"message": "Name, email and password are required"}), 400
 
    if role not in ("admin", "manager"):
        role = "manager"
 
    if len(password) < 6:
        return jsonify({"message": "Password must be at least 6 characters"}), 400
 
    hashed_pw = bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt())
 
    try:
        connection = get_db_connection()
        with connection.cursor() as cursor:
            cursor.execute(
                "INSERT INTO users (name, email, password, role) VALUES (%s, %s, %s, %s)",
                (name, email, hashed_pw.decode("utf-8"), role)
            )
        connection.commit()
        connection.close()
        return jsonify({"message": "User registered successfully!"}), 201
 
    except pymysql.err.IntegrityError:
        # FIX: Handle duplicate email gracefully instead of crashing
        return jsonify({"message": "Email already registered"}), 409
    except Exception as e:
        return jsonify({"message": f"Registration failed: {str(e)}"}), 500
 
 
# ─────────────────────────────────────────
# LOGIN
# FIX: Returns role so frontend can redirect correctly
# ─────────────────────────────────────────
@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json()
 
    email    = (data.get("email")    or "").strip()
    password = (data.get("password") or "").strip()
 
    if not email or not password:
        return jsonify({"message": "Email and password are required"}), 400
 
    try:
        connection = get_db_connection()
        with connection.cursor() as cursor:
            cursor.execute("SELECT * FROM users WHERE email = %s", (email,))
            user = cursor.fetchone()
        connection.close()
    except Exception as e:
        return jsonify({"message": f"Login failed: {str(e)}"}), 500
 
    if not user:
        return jsonify({"message": "Invalid email or password"}), 401
 
    if not bcrypt.checkpw(password.encode("utf-8"), user["password"].encode("utf-8")):
        return jsonify({"message": "Invalid email or password"}), 401
 
    token = jwt.encode(
        {
            "user_id": user["id"],
            "name":    user["name"],
            "role":    user["role"],
            "exp":     datetime.datetime.utcnow() + datetime.timedelta(hours=8)
        },
        current_app.config["SECRET_KEY"],
        algorithm="HS256"
    )
 
    return jsonify({
        "token": token,
        "role":  user["role"],   # FIX: frontend uses this to redirect
        "name":  user["name"],
        "user_id": user["id"]
    }), 200
 
 
# ─────────────────────────────────────────
# GET CURRENT USER (me)
# ─────────────────────────────────────────
@auth_bp.route("/me", methods=["GET"])
@token_required
def me(current_user):
    return jsonify({
        "user_id": current_user["user_id"],
        "name":    current_user["name"],
        "role":    current_user["role"]
    }), 200