from flask import Flask
from flask_cors import CORS
import config

from auth.routes import auth_bp
from datasets.routes import datasets_bp
from forecasting.routes import forecasting_bp
from analysis.routes import analysis_bp

app = Flask(__name__)
CORS(app)

app.config['SECRET_KEY'] = config.SECRET_KEY

# Register Blueprints
app.register_blueprint(auth_bp)
app.register_blueprint(datasets_bp)
app.register_blueprint(forecasting_bp)
app.register_blueprint(analysis_bp)

@app.route("/test", methods=["GET"])
def test():
    from flask import jsonify
    return jsonify({"message": "Backend is working!"})

if __name__ == "__main__":
    app.run(debug=True)