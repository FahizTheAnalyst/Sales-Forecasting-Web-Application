from flask import Blueprint, request, jsonify
import bcrypt
import jwt
import datetime
from flask import current_app
from db import get_db_connection
from decorators import token_required

auth_bp = Blueprint("auth", __name__)


# ---------------- REGISTER ----------------
@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.json
    name = data["name"]
    email = data["email"]
    password = data["password"]
    role = data.get("role", "manager")

    hashed_pw = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())

    connection = get_db_connection()
    with connection.cursor() as cursor:
        sql = "INSERT INTO users (name, email, password, role) VALUES (%s, %s, %s, %s)"
        cursor.execute(sql, (name, email, hashed_pw.decode('utf-8'), role))
    connection.commit()
    connection.close()

    return jsonify({"message": "User registered successfully!"})


# ---------------- LOGIN ----------------
@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.json
    email = data["email"]
    password = data["password"]

    connection = get_db_connection()
    with connection.cursor() as cursor:
        cursor.execute("SELECT * FROM users WHERE email=%s", (email,))
        user = cursor.fetchone()
    connection.close()

    if not user:
        return jsonify({"message": "User not found"}), 404

    if bcrypt.checkpw(password.encode('utf-8'), user["password"].encode('utf-8')):
        token = jwt.encode({
            "user_id": user["id"],
            "role": user["role"],
            "exp": datetime.datetime.utcnow() + datetime.timedelta(hours=2)
        }, current_app.config['SECRET_KEY'], algorithm="HS256")

        return jsonify({"token": token})
    else:
        return jsonify({"message": "Invalid password"}), 401


# ---------------- PROTECTED ----------------
@auth_bp.route("/protected", methods=["GET"])
@token_required
def protected(user_data):
    return jsonify({
        "message": "Access granted!",
        "user_id": user_data["user_id"],
        "role": user_data["role"]
    })