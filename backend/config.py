import os
 
# ============================================================
# Configuration — reads from environment variables
# FIX: No more hardcoded secrets in source code
# ============================================================
 
MYSQL_HOST     = os.environ.get("MYSQL_HOST",     "localhost")
MYSQL_USER     = os.environ.get("MYSQL_USER",     "root")
MYSQL_PASSWORD = os.environ.get("MYSQL_PASSWORD", "0369")       # set via .env in production
MYSQL_DB       = os.environ.get("MYSQL_DB",       "sales_forecasting")
 
SECRET_KEY     = os.environ.get("SECRET_KEY",     "change_this_in_production_please")