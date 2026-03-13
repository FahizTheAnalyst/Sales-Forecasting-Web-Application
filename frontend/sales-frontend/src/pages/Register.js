import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../services/api";
 
export default function Register() {
  const [form,    setForm]    = useState({ name: "", email: "", password: "" });
  const [error,   setError]   = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
 
  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });
 
  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
 
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
 
    setLoading(true);
    try {
      await API.post("/register", { ...form, role: "manager" });
      setSuccess("Account created! Redirecting to login...");
      // FIX: Redirect to login after successful registration
      setTimeout(() => navigate("/"), 1500);
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };
 
  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.header}>
          <span style={styles.logo}>📉</span>
          <h1 style={styles.title}>Create Account</h1>
          <p style={styles.subtitle}>Join SalesCast today</p>
        </div>
 
        {error   && <div style={styles.error}>{error}</div>}
        {success && <div style={styles.success}>{success}</div>}
 
        <form onSubmit={handleRegister} style={styles.form}>
          {[
            { name: "name",     label: "Full Name",      type: "text",     placeholder: "John Smith" },
            { name: "email",    label: "Email",           type: "email",    placeholder: "you@company.com" },
            { name: "password", label: "Password",        type: "password", placeholder: "Min. 6 characters" },
          ].map((f) => (
            <div key={f.name} style={styles.field}>
              <label style={styles.label}>{f.label}</label>
              <input
                type={f.type}
                name={f.name}
                value={form[f.name]}
                onChange={handleChange}
                placeholder={f.placeholder}
                style={styles.input}
                required
              />
            </div>
          ))}
 
          <button type="submit" style={styles.btn} disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>
 
        <p style={styles.footer}>
          Already have an account?{" "}
          <Link to="/" style={styles.link}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
 
const styles = {
  page: {
    minHeight: "100vh",
    background: "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontFamily: "'Segoe UI', sans-serif",
  },
  card: {
    background: "#fff",
    borderRadius: "16px",
    padding: "48px 40px",
    width: "100%",
    maxWidth: "400px",
    boxShadow: "0 25px 60px rgba(0,0,0,0.3)",
  },
  header:   { textAlign: "center", marginBottom: "32px" },
  logo:     { fontSize: "40px" },
  title:    { fontSize: "28px", fontWeight: "700", color: "#0f172a", margin: "8px 0 4px" },
  subtitle: { color: "#94a3b8", fontSize: "14px" },
  error: {
    background: "#fef2f2", border: "1px solid #fecaca",
    color: "#dc2626", borderRadius: "8px",
    padding: "10px 14px", fontSize: "14px", marginBottom: "16px",
  },
  success: {
    background: "#f0fdf4", border: "1px solid #bbf7d0",
    color: "#16a34a", borderRadius: "8px",
    padding: "10px 14px", fontSize: "14px", marginBottom: "16px",
  },
  form:  { display: "flex", flexDirection: "column", gap: "20px" },
  field: { display: "flex", flexDirection: "column", gap: "6px" },
  label: { fontSize: "14px", fontWeight: "600", color: "#374151" },
  input: {
    padding: "11px 14px", borderRadius: "8px",
    border: "1.5px solid #e2e8f0", fontSize: "15px", outline: "none",
  },
  btn: {
    padding: "13px",
    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
    color: "#fff", border: "none", borderRadius: "8px",
    fontSize: "16px", fontWeight: "600", cursor: "pointer", marginTop: "4px",
  },
  footer: { textAlign: "center", marginTop: "24px", color: "#94a3b8", fontSize: "14px" },
  link:   { color: "#6366f1", fontWeight: "600", textDecoration: "none" },
};