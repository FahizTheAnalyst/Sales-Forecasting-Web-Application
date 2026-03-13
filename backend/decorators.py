import jwt
from functools import wraps
from flask import request, jsonify, current_app
 
 
def token_required(f):
    """
    JWT authentication decorator.
    FIX: Consistently named parameter 'current_user' across all routes.
    Injects decoded JWT payload as first argument to the route function.
    """
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
 
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
 
        if not token:
            return jsonify({"message": "Token is missing"}), 401
 
        try:
            current_user = jwt.decode(
                token,
                current_app.config["SECRET_KEY"],
                algorithms=["HS256"]
            )
        except jwt.ExpiredSignatureError:
            return jsonify({"message": "Token has expired"}), 401
        except jwt.InvalidTokenError:
            return jsonify({"message": "Token is invalid"}), 401
 
        # FIX: consistently pass as 'current_user' to every route
        return f(current_user, *args, **kwargs)
 
    return decorated
 
 
def admin_required(f):
    """
    Admin-only route decorator.
    Must be used AFTER @token_required.
    """
    @wraps(f)
    def decorated(current_user, *args, **kwargs):
        if current_user.get("role") != "admin":
            return jsonify({"message": "Admin access required"}), 403
        return f(current_user, *args, **kwargs)
    return decorated