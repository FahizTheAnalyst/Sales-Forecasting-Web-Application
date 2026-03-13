import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";
 
export default function Login() {
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [error,    setError]    = useState("");
  const [loading,  setLoading]  = useState(false);
  const { login } = useAuth();
  const navigate  = useNavigate();
 
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await API.post("/login", { email, password });
      login(res.data);
      navigate(res.data.role === "admin" ? "/admin" : "/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Invalid credentials.");
    } finally {
      setLoading(false);
    }
  };
 
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
 
        .login-input {
          width: 100%;
          padding: 13px 16px;
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 6px;
          color: #e2e8f0;
          font-size: 14px;
          font-family: 'DM Mono', monospace;
          outline: none;
          transition: all 0.2s;
        }
        .login-input:focus {
          border-color: rgba(240,219,143,0.4);
          background: rgba(240,219,143,0.03);
          box-shadow: 0 0 0 3px rgba(240,219,143,0.06);
        }
        .login-input::placeholder { color: #2d3748; }
        .login-btn {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #f0db8f 0%, #e8c96a 100%);
          color: #0a0e1a;
          border: none;
          border-radius: 6px;
          font-size: 14px;
          font-weight: 700;
          font-family: 'Syne', sans-serif;
          cursor: pointer;
          letter-spacing: 0.5px;
          transition: all 0.2s;
          margin-top: 8px;
        }
        .login-btn:hover { opacity: 0.9; transform: translateY(-1px); box-shadow: 0 8px 24px rgba(240,219,143,0.2); }
        .login-btn:disabled { opacity: 0.5; transform: none; }
        .grid-bg {
          position: absolute;
          inset: 0;
          background-image: linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px),
                            linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px);
          background-size: 40px 40px;
        }
      `}</style>
 
      <div style={styles.page}>
        <div className="grid-bg" style={{ pointerEvents: "none" }} />
 
        {/* Left Panel */}
        <div style={styles.leftPanel}>
          <div style={styles.leftContent}>
            <div style={styles.logoArea}>
              <div style={styles.logoMark}>◈</div>
              <span style={styles.logoText}>SalesCast</span>
            </div>
            <h1 style={styles.headline}>
              Predict your<br />
              <span style={styles.headlineAccent}>revenue future.</span>
            </h1>
            <p style={styles.description}>
              Upload historical sales data, analyze trends, and generate
              12-month forecasts powered by ARIMA time-series models.
            </p>
            <div style={styles.stats}>
              {[
                { value: "ARIMA", label: "Forecast Model" },
                { value: "12mo", label: "Prediction Horizon" },
                { value: "Any CSV", label: "Data Format" },
              ].map((s) => (
                <div key={s.label} style={styles.statItem}>
                  <div style={styles.statValue}>{s.value}</div>
                  <div style={styles.statLabel}>{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
 
        {/* Right Panel — Login Form */}
        <div style={styles.rightPanel}>
          <div style={styles.formCard}>
            <div style={styles.formHeader}>
              <h2 style={styles.formTitle}>Sign In</h2>
              <p style={styles.formSubtitle}>Access your forecasting dashboard</p>
            </div>
 
            {error && (
              <div style={styles.error}>
                <span style={styles.errorDot}>●</span> {error}
              </div>
            )}
 
            <form onSubmit={handleLogin} style={styles.form}>
              <div style={styles.field}>
                <label style={styles.label}>EMAIL ADDRESS</label>
                <input
                  className="login-input"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  required
                />
              </div>
              <div style={styles.field}>
                <label style={styles.label}>PASSWORD</label>
                <input
                  className="login-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                />
              </div>
              <button className="login-btn" type="submit" disabled={loading}>
                {loading ? "AUTHENTICATING..." : "SIGN IN →"}
              </button>
            </form>
 
            <p style={styles.registerLink}>
              No account?{" "}
              <Link to="/register" style={styles.link}>Create one here</Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
 
const styles = {
  page: {
    minHeight: "100vh",
    background: "#080c18",
    display: "flex",
    position: "relative",
    overflow: "hidden",
  },
  leftPanel: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    padding: "60px 80px",
    borderRight: "1px solid rgba(255,255,255,0.04)",
    position: "relative",
  },
  leftContent: { maxWidth: "460px" },
  logoArea: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    marginBottom: "60px",
  },
  logoMark: {
    fontSize: "22px",
    color: "#f0db8f",
    filter: "drop-shadow(0 0 8px rgba(240,219,143,0.4))",
  },
  logoText: {
    fontFamily: "'Syne', sans-serif",
    fontSize: "18px",
    fontWeight: "800",
    color: "#f1f5f9",
    letterSpacing: "-0.3px",
  },
  headline: {
    fontFamily: "'Syne', sans-serif",
    fontSize: "52px",
    fontWeight: "800",
    color: "#f1f5f9",
    lineHeight: 1.1,
    letterSpacing: "-1.5px",
    marginBottom: "20px",
  },
  headlineAccent: {
    color: "#f0db8f",
    display: "block",
  },
  description: {
    fontFamily: "'DM Mono', monospace",
    fontSize: "13px",
    color: "#7b7f86",
    lineHeight: 1.7,
    marginBottom: "48px",
  },
  stats: { display: "flex", gap: "40px" },
  statItem: {},
  statValue: {
    fontFamily: "'Syne', sans-serif",
    fontSize: "20px",
    fontWeight: "700",
    color: "#f0db8f",
    marginBottom: "4px",
  },
  statLabel: {
    fontFamily: "'DM Mono', monospace",
    fontSize: "12px",
    color: "#94a3b8",
    letterSpacing: "1px",
    textTransform: "uppercase",
  },
  rightPanel: {
    width: "480px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "60px 48px",
  },
  formCard: { width: "100%" },
  formHeader: { marginBottom: "32px" },
  formTitle: {
    fontFamily: "'Syne', sans-serif",
    fontSize: "28px",
    fontWeight: "800",
    color: "#f1f5f9",
    letterSpacing: "-0.5px",
    marginBottom: "6px",
  },
  formSubtitle: {
    fontFamily: "'DM Mono', monospace",
    fontSize: "12px",
    color: "#94a3b8",
    letterSpacing: "0.5px",
  },
  error: {
    background: "rgba(252,129,74,0.08)",
    border: "1px solid rgba(252,129,74,0.2)",
    color: "#fc814a",
    borderRadius: "6px",
    padding: "10px 14px",
    fontSize: "13px",
    fontFamily: "'DM Mono', monospace",
    marginBottom: "20px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  errorDot: { fontSize: "8px" },
  form: { display: "flex", flexDirection: "column", gap: "20px" },
  field: { display: "flex", flexDirection: "column", gap: "8px" },
  label: {
    fontFamily: "'DM Mono', monospace",
    fontSize: "12px",
    color: "#94a3b8",
    letterSpacing: "0.8px",
  },
  registerLink: {
    fontFamily: "'DM Mono', monospace",
    fontSize: "12px",
    color: "#94a3b8",
    marginTop: "24px",
    textAlign: "center",
  },
  link: { color: "#f0db8f", textDecoration: "none" },
};