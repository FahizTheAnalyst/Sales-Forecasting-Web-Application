from flask import Flask, request, jsonify
from flask_cors import CORS
import pymysql
import bcrypt
import jwt
import datetime
import config
import pandas as pd
from statsmodels.tsa.arima.model import ARIMA



app = Flask(__name__)
CORS(app)

app.config['SECRET_KEY'] = config.SECRET_KEY

# Database connection function
def get_db_connection():
    return pymysql.connect(
        host=config.MYSQL_HOST,
        user=config.MYSQL_USER,
        password=config.MYSQL_PASSWORD,
        database=config.MYSQL_DB,
        cursorclass=pymysql.cursors.DictCursor
    )

# ---------------- TEST ROUTE ----------------
@app.route("/test", methods=["GET"])
def test():
    return jsonify({"message": "Backend is working!"})


# ---------------- REGISTER ----------------
@app.route("/register", methods=["POST"])
def register():
    data = request.json
    name = data["name"]
    email = data["email"]
    password = data["password"]
    role = data.get("role", "manager")  # default role

    hashed_pw = bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt())

    connection = get_db_connection()
    with connection.cursor() as cursor:
        sql = "INSERT INTO users (name, email, password, role) VALUES (%s, %s, %s, %s)"
        cursor.execute(sql, (name, email, hashed_pw.decode('utf-8'), role))
    connection.commit()
    connection.close()

    return jsonify({"message": "User registered successfully!"})


# ---------------- LOGIN ----------------
@app.route("/login", methods=["POST"])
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
        }, app.config['SECRET_KEY'], algorithm="HS256")

        return jsonify({"token": token})
    else:
        return jsonify({"message": "Invalid password"}), 401




from functools import wraps

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None

        if "Authorization" in request.headers:
            token = request.headers["Authorization"].split(" ")[1]

        if not token:
            return jsonify({"message": "Token is missing"}), 401

        try:
            data = jwt.decode(token, app.config["SECRET_KEY"], algorithms=["HS256"])
        except:
            return jsonify({"message": "Token is invalid"}), 401

        return f(data, *args, **kwargs)

    return decorated

@app.route("/protected", methods=["GET"])
@token_required
def protected(user_data):
    return jsonify({
        "message": "Access granted!",
        "user_id": user_data["user_id"],
        "role": user_data["role"]
    })
##########

@app.route("/upload-dataset", methods=["POST"])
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
                return jsonify({
                    "error": f"Missing required column: {col}"
                }), 400

        # Clean data
        df["date"] = pd.to_datetime(df["date"], errors="coerce")
        df = df.dropna(subset=["date", "revenue"])

        # Connect to database
        connection = get_db_connection()
        cursor = connection.cursor()

        # Insert into sales_dataset
        dataset_name = file.filename

        cursor.execute(
            "INSERT INTO sales_dataset (user_id, dataset_name) VALUES (%s, %s)",
            (current_user["user_id"], dataset_name)
        )
        connection.commit()

        dataset_id = cursor.lastrowid

        # Insert rows into sales_records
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
    
####forecast route :
   
@app.route("/forecast/<int:dataset_id>", methods=["GET"])
@token_required
def forecast(current_user, dataset_id):
    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        cursor.execute(
            """
            SELECT sale_date, revenue
            FROM sales_records
            WHERE dataset_id = %s
            ORDER BY sale_date ASC
            """,
            (dataset_id,)
        )

        records = cursor.fetchall()

        if not records:
            return jsonify({"error": "No data found for this dataset"}), 404

        # Convert to DataFrame
        df = pd.DataFrame(records, columns=["sale_date", "revenue"])

        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"] = df["revenue"].astype(float)

        # Group by date
        df = df.groupby("sale_date")["revenue"].sum().reset_index()

        df.set_index("sale_date", inplace=True)

        # 🔹 MONTHLY AGGREGATION (Phase 5 requirement)
        monthly = df["revenue"].resample("ME").sum()

        # Train ARIMA if enough data
        if len(monthly) >= 6:
            try:
                model = ARIMA(monthly, order=(1,1,1))
                model_fit = model.fit()

                forecast_steps = 12
                forecast_values = model_fit.forecast(steps=forecast_steps)

                last_date = monthly.index.max()

                predictions = []

                for i in range(forecast_steps):

                    forecast_month = last_date + pd.DateOffset(months=i+1)

                    predicted_value = round(float(forecast_values.iloc[i]), 2)

                    # 🔹 STORE FORECAST IN DATABASE
                    cursor.execute(
                        """
                        INSERT INTO forecast_results
                        (dataset_id, forecast_month, predicted_revenue)
                        VALUES (%s, %s, %s)
                        """,
                        (dataset_id, forecast_month.strftime("%Y-%m-%d"), predicted_value)
                    )

                    predictions.append({
                        "month": forecast_month.strftime("%Y-%m"),
                        "predicted_revenue": predicted_value
                    })

                connection.commit()

                cursor.close()
                connection.close()

                return jsonify({
                    "dataset_id": dataset_id,
                    "model_used": "ARIMA(1,1,1)",
                    "forecast_months": 12,
                    "predictions": predictions
                }), 200

            except Exception as e:
                return jsonify({"error": f"ARIMA failed: {str(e)}"}), 500

        else:
            return _moving_average_forecast(dataset_id, monthly)

    except ValueError as e:
        return jsonify({"error": f"Data format error: {str(e)}"}), 400
    except Exception as e:
        return jsonify({"error": f"Forecast failed: {str(e)}"}), 500


#sales analysis module
#total revenue

@app.route("/total-revenue/<int:dataset_id>", methods=["GET"])
@token_required
def total_revenue(current_user, dataset_id):
    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)

        query = """
        SELECT sale_date, revenue
        FROM sales_records
        WHERE dataset_id = %s
        """

        cursor.execute(query, (dataset_id,))
        records = cursor.fetchall()

        cursor.close()
        connection.close()

        if not records:
            return jsonify({"error": "No data found for this dataset"}), 404

        # Convert to DataFrame
        df = pd.DataFrame(records)

        # Convert revenue to numeric
        df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce")

        # Remove null values
        df = df.dropna(subset=["revenue"])

        total_revenue = df["revenue"].sum()

        return jsonify({
            "dataset_id": dataset_id,
            "total_revenue": round(float(total_revenue), 2)
        }), 200

    except Exception as e:
        return jsonify({"error": f"Analysis failed: {str(e)}"}), 500
    
#monthly-sales
@app.route("/monthly-sales/<int:dataset_id>", methods=["GET"])
@token_required
def monthly_sales(current_user, dataset_id):

    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)

        query = """
        SELECT sale_date, revenue
        FROM sales_records
        WHERE dataset_id = %s
        """

        cursor.execute(query, (dataset_id,))
        records = cursor.fetchall()

        cursor.close()
        connection.close()

        if not records:
            return jsonify({"error": "No data found"}), 404

        df = pd.DataFrame(records)

        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce")

        df = df.dropna(subset=["revenue"])

        # Set date as index
        df.set_index("sale_date", inplace=True)

        # Group by month
        monthly = df["revenue"].resample("ME").sum()

        result = []

        for date, value in monthly.items():
            result.append({
                "month": date.strftime("%Y-%m"),
                "revenue": round(float(value), 2)
            })

        return jsonify({
            "dataset_id": dataset_id,
            "monthly_sales": result
        }), 200

    except Exception as e:
        return jsonify({"error": f"Monthly analysis failed: {str(e)}"}), 500
    
#growth rate
@app.route("/growth-rate/<int:dataset_id>", methods=["GET"])
@token_required
def growth_rate(current_user, dataset_id):

    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)

        query = """
        SELECT sale_date, revenue
        FROM sales_records
        WHERE dataset_id = %s
        """

        cursor.execute(query, (dataset_id,))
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

        result = []

        for date, value in growth.items():
            if pd.notna(value):
                result.append({
                    "month": date.strftime("%Y-%m"),
                    "growth_rate_percent": round(float(value), 2)
                })

        return jsonify({
            "dataset_id": dataset_id,
            "growth_rate": result
        }), 200

    except Exception as e:
        return jsonify({"error": f"Growth calculation failed: {str(e)}"}), 500


#best sales day
@app.route("/best-sales-day/<int:dataset_id>", methods=["GET"])
@token_required
def best_sales_day(current_user, dataset_id):

    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)

        query = """
        SELECT sale_date, revenue
        FROM sales_records
        WHERE dataset_id = %s
        """

        cursor.execute(query, (dataset_id,))
        records = cursor.fetchall()

        cursor.close()
        connection.close()

        if not records:
            return jsonify({"error": "No data found"}), 404

        df = pd.DataFrame(records)

        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce")

        df = df.dropna(subset=["revenue"])

        # Find the row with highest revenue
        best_day = df.loc[df["revenue"].idxmax()]

        return jsonify({
            "dataset_id": dataset_id,
            "best_sales_day": best_day["sale_date"].strftime("%Y-%m-%d"),
            "revenue": round(float(best_day["revenue"]), 2)
        }), 200

    except Exception as e:
        return jsonify({"error": f"Best sales day analysis failed: {str(e)}"}), 500
    
#worst sales day
@app.route("/worst-sales-day/<int:dataset_id>", methods=["GET"])
@token_required
def worst_sales_day(current_user, dataset_id):

    try:
        connection = get_db_connection()
        cursor = connection.cursor(pymysql.cursors.DictCursor)

        query = """
        SELECT sale_date, revenue
        FROM sales_records
        WHERE dataset_id = %s
        """

        cursor.execute(query, (dataset_id,))
        records = cursor.fetchall()

        cursor.close()
        connection.close()

        if not records:
            return jsonify({"error": "No data found"}), 404

        df = pd.DataFrame(records)

        df["sale_date"] = pd.to_datetime(df["sale_date"])
        df["revenue"] = pd.to_numeric(df["revenue"], errors="coerce")

        df = df.dropna(subset=["revenue"])

        # Find lowest revenue day
        worst_day = df.loc[df["revenue"].idxmin()]

        return jsonify({
            "dataset_id": dataset_id,
            "worst_sales_day": worst_day["sale_date"].strftime("%Y-%m-%d"),
            "revenue": round(float(worst_day["revenue"]), 2)
        }), 200

    except Exception as e:
        return jsonify({"error": f"Worst sales day analysis failed: {str(e)}"}), 500



#moving average forecast
def _moving_average_forecast(dataset_id, monthly):

    predicted_revenue = monthly.mean()

    last_date = monthly.index.max()

    predictions = []

    for i in range(12):

        forecast_month = last_date + pd.DateOffset(months=i + 1)

        predictions.append({
            "month": forecast_month.strftime("%Y-%m"),
            "predicted_revenue": round(float(predicted_revenue), 2)
        })

    return jsonify({
        "dataset_id": dataset_id,
        "model_used": "Simple Moving Average",
        "forecast_months": 12,
        "predictions": predictions
    }), 200






if __name__ == "__main__":
    app.run(debug=True)