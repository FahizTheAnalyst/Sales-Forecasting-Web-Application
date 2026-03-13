from flask import Flask, jsonify
from flask_cors import CORS
import config
 
from auth.routes                import auth_bp
from datasets.routes            import datasets_bp
from forecasting.routes         import forecasting_bp
from analysis.routes            import analysis_bp
from admin.routes               import admin_bp
from product_forecasting.routes import product_forecasting_bp
 
app = Flask(__name__)
CORS(app)
 
app.config["SECRET_KEY"] = config.SECRET_KEY
 
app.register_blueprint(auth_bp)
app.register_blueprint(datasets_bp)
app.register_blueprint(forecasting_bp)
app.register_blueprint(analysis_bp)
app.register_blueprint(admin_bp)
app.register_blueprint(product_forecasting_bp)
 
@app.route("/test", methods=["GET"])
def test():
    return jsonify({"message": "Backend is running!"}), 200
 
if __name__ == "__main__":
    app.run(debug=True)