import { useEffect, useState } from "react";
import API from "../services/api";
import Layout from "../components/Layout";
 
export default function AdminPanel() {
  const [stats,   setStats]   = useState(null);
  const [users,   setUsers]   = useState([]);
  const [tab,     setTab]     = useState("stats");
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");
 
  useEffect(() => {
    Promise.all([
      API.get("/admin/stats"),
      API.get("/admin/users"),
    ])
      .then(([statsRes, usersRes]) => {
        setStats(statsRes.data);
        setUsers(usersRes.data.users);
      })
      .catch(() => setError("Failed to load admin data."))
      .finally(() => setLoading(false));
  }, []);
 
  const handleDeleteUser = async (id, name) => {
    if (!window.confirm(`Delete user "${name}"? This cannot be undone.`)) return;
    try {
      await API.delete(`/admin/users/${id}`);
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch (err) {
      setError(err.response?.data?.error || "Delete failed.");
    }
  };
 
  const statCards = stats ? [
    { label: "TOTAL USERS",     value: stats.total_users,                        accent: "#6ee7b7" },
    { label: "TOTAL DATASETS",  value: stats.total_datasets,                     accent: "#f0db8f" },
    { label: "TOTAL RECORDS",   value: stats.total_records?.toLocaleString(),    accent: "#93c5fd" },
    { label: "TOTAL FORECASTS", value: stats.total_forecasts,                    accent: "#c4b5fd" },
  ] : [];
 
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&display=swap');
 
        .ap-kpi-card {
          background: #0d1220;
          border: 1px solid rgba(255,255,255,0.05);
          border-radius: 10px;
          padding: 22px;
          transition: border-color 0.2s, transform 0.2s;
          cursor: default;
        }
        .ap-kpi-card:hover {
          transform: translateY(-2px);
          border-color: rgba(240,219,143,0.1);
        }
        .ap-tab-btn {
          padding: 9px 20px;
          background: transparent;
          border: 1px solid rgba(255,255,255,0.06);
          border-radius: 6px;
          color: #64748b;
          font-family: 'DM Mono', monospace;
          font-size: 11px;
          cursor: pointer;
          letter-spacing: 1px;
          transition: all 0.2s;
        }
        .ap-tab-btn:hover { border-color: rgba(240,219,143,0.15); color: #94a3b8; }
        .ap-tab-btn.active {
          background: rgba(240,219,143,0.06);
          border-color: rgba(240,219,143,0.2);
          color: #f0db8f;
        }
        .ap-tr:hover td { background: rgba(255,255,255,0.015); }
        .ap-delete-btn {
          padding: 5px 12px;
          background: rgba(252,129,74,0.05);
          border: 1px solid rgba(252,129,74,0.15);
          border-radius: 5px;
          color: #fc814a;
          font-family: 'DM Mono', monospace;
          font-size: 11px;
          cursor: pointer;
          transition: all 0.2s;
          letter-spacing: 0.3px;
        }
        .ap-delete-btn:hover { background: rgba(252,129,74,0.1); }
      `}</style>
 
      <Layout>
        <div style={styles.page}>
 
          {/* Header */}
          <div style={styles.header}>
            <div>
              <div style={styles.pageTag}>SYSTEM CONTROL</div>
              <h1 style={styles.title}>Admin Panel</h1>
            </div>
            <div style={styles.adminBadge}>
              <span style={styles.adminDot} />
              ADMIN ACCESS
            </div>
          </div>
 
          {error   && <div style={styles.error}><span>●</span> {error}</div>}
          {loading && <div style={styles.loading}><span style={styles.loadingDot} /> Loading system data...</div>}
 
          {!loading && (
            <>
              {/* KPI Grid */}
              <div style={styles.kpiGrid}>
                {statCards.map((k) => (
                  <div key={k.label} className="ap-kpi-card">
                    <div style={styles.kpiLabel}>{k.label}</div>
                    <div style={{ ...styles.kpiValue, color: k.accent }}>{k.value}</div>
                    <div style={{ ...styles.kpiBar }}>
                      <div style={{ ...styles.kpiBarFill, background: k.accent }} />
                    </div>
                  </div>
                ))}
              </div>
 
              {/* Tabs */}
              <div style={styles.tabs}>
                {[
                  { key: "stats", label: "SYSTEM ACTIVITY" },
                  { key: "users", label: "USER MANAGEMENT" },
                ].map((t) => (
                  <button
                    key={t.key}
                    className={`ap-tab-btn${tab === t.key ? " active" : ""}`}
                    onClick={() => setTab(t.key)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
 
              {/* Stats Tab */}
              {tab === "stats" && stats?.top_users && (
                <div style={styles.card}>
                  <div style={styles.cardTag}>LEADERBOARD</div>
                  <div style={styles.cardTitle}>Top Users by Dataset Count</div>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>RANK</th>
                        <th style={styles.th}>USER</th>
                        <th style={styles.th}>DATASETS</th>
                        <th style={styles.th}>ACTIVITY</th>
                      </tr>
                    </thead>
                    <tbody>
                      {stats.top_users.map((u, i) => {
                        const maxCount = stats.top_users[0]?.dataset_count || 1;
                        const pct = Math.round((u.dataset_count / maxCount) * 100);
                        return (
                          <tr key={i} className="ap-tr">
                            <td style={styles.td}>
                              <span style={{
                                ...styles.rankBadge,
                                background: i === 0 ? "rgba(240,219,143,0.12)" : "rgba(255,255,255,0.03)",
                                color: i === 0 ? "#f0db8f" : "#64748b",
                                border: `1px solid ${i === 0 ? "rgba(240,219,143,0.2)" : "rgba(255,255,255,0.06)"}`,
                              }}>
                                {String(i + 1).padStart(2, "0")}
                              </span>
                            </td>
                            <td style={{ ...styles.td, color: "#f1f5f9", fontFamily: "'Syne', sans-serif", fontWeight: "600" }}>
                              {u.name}
                            </td>
                            <td style={{ ...styles.td, color: "#f0db8f" }}>{u.dataset_count}</td>
                            <td style={styles.td}>
                              <div style={styles.activityBar}>
                                <div style={{ ...styles.activityFill, width: `${pct}%` }} />
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
 
              {/* Users Tab */}
              {tab === "users" && (
                <div style={styles.card}>
                  <div style={styles.cardTag}>DIRECTORY</div>
                  <div style={styles.cardTitle}>
                    All Users
                    <span style={styles.userCount}>{users.length}</span>
                  </div>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>ID</th>
                        <th style={styles.th}>NAME</th>
                        <th style={styles.th}>EMAIL</th>
                        <th style={styles.th}>ROLE</th>
                        <th style={styles.th}>JOINED</th>
                        <th style={styles.th}>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {users.map((u) => (
                        <tr key={u.id} className="ap-tr">
                          <td style={{ ...styles.td, color: "#94a3b8"}}>
                            #{u.id}
                          </td>
                          <td style={{ ...styles.td, color: "#f1f5f9", fontFamily: "'Syne', sans-serif", fontWeight: "600" }}>
                            {u.name}
                          </td>
                          <td style={{ ...styles.td, color: "#94a3b8" }}>{u.email}</td>
                          <td style={styles.td}>
                            <span style={{
                              ...styles.roleBadge,
                              ...(u.role === "admin" ? styles.adminRole : styles.managerRole),
                            }}>
                              {u.role.toUpperCase()}
                            </span>
                          </td>
                          <td style={{ ...styles.td, color: "#94a3b8"}}>{u.created_at}</td>
                          <td style={styles.td}>
                            {u.role !== "admin" ? (
                              <button
                                className="ap-delete-btn"
                                onClick={() => handleDeleteUser(u.id, u.name)}
                              >
                                DELETE
                              </button>
                            ) : (
                              <span style={{ fontSize: "11px", color: "#94a3b8"}}>—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </Layout>
    </>
  );
}
 
const styles = {
  page:    { fontFamily: "'DM Mono', monospace", maxWidth: "1100px" },
  header:  { display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "32px" },
  pageTag: { fontSize: "11px", color: "#64748b", letterSpacing: "1.5px", marginBottom: "6px" },
  title:   { fontFamily: "'Syne', sans-serif", fontSize: "32px", fontWeight: "800", color: "#f1f5f9", letterSpacing: "-0.8px" },
 
  adminBadge: {
    display: "inline-flex", alignItems: "center", gap: "8px",
    padding: "7px 14px",
    background: "rgba(240,219,143,0.06)",
    border: "1px solid rgba(240,219,143,0.15)",
    borderRadius: "6px",
    fontSize: "11px", color: "#f0db8f",
    letterSpacing: "1.2px",
  },
  adminDot: {
    width: "6px", height: "6px", borderRadius: "50%",
    background: "#f0db8f",
    boxShadow: "0 0 6px rgba(240,219,143,0.6)",
    display: "inline-block",
  },
 
  error:      { display: "flex", alignItems: "center", gap: "8px", color: "#fc814a", fontSize: "12px", background: "rgba(252,129,74,0.06)", border: "1px solid rgba(252,129,74,0.12)", borderRadius: "6px", padding: "10px 14px", marginBottom: "20px" },
  loading:    { display: "flex", alignItems: "center", gap: "10px", color: "#64748b", fontSize: "13px", padding: "40px 0" },
  loadingDot: { width: "6px", height: "6px", borderRadius: "50%", background: "#f0db8f", display: "inline-block" },
 
  kpiGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "28px" },
  kpiLabel: { fontSize: "10px", color: "#64748b", letterSpacing: "1.5px", marginBottom: "10px" },
  kpiValue: { fontFamily: "'Syne', sans-serif", fontSize: "28px", fontWeight: "800", letterSpacing: "-0.5px", marginBottom: "14px" },
  kpiBar:     { height: "2px", background: "rgba(255,255,255,0.04)", borderRadius: "1px", overflow: "hidden" },
  kpiBarFill: { height: "100%", width: "60%", borderRadius: "1px", opacity: 0.5 },
 
  tabs: { display: "flex", gap: "8px", marginBottom: "20px" },
 
  card: {
    background: "#0d1220",
    border: "1px solid rgba(255,255,255,0.05)",
    borderRadius: "10px",
    padding: "24px",
    marginBottom: "20px",
  },
  cardTag:   { fontSize: "10px", color: "#64748b", letterSpacing: "1.5px", marginBottom: "4px" },
  cardTitle: {
    fontFamily: "'Syne', sans-serif",
    fontSize: "16px", fontWeight: "600", color: "#f1f5f9",
    marginBottom: "20px",
    display: "flex", alignItems: "center", gap: "10px",
  },
  userCount: {
    fontSize: "12px", fontFamily: "'DM Mono', monospace",
    color: "#64748b", background: "rgba(255,255,255,0.04)",
    border: "1px solid rgba(255,255,255,0.06)",
    padding: "2px 10px", borderRadius: "20px",
  },
 
  table: { width: "100%", borderCollapse: "collapse" },
  th:    { padding: "10px 14px", textAlign: "left", fontSize: "10px", color: "#64748b", letterSpacing: "1.2px", borderBottom: "1px solid rgba(255,255,255,0.04)" },
  td:    { padding: "13px 14px", fontSize: "12px", color: "#94a3b8", borderBottom: "1px solid rgba(255,255,255,0.03)" },
 
  rankBadge: {
    display: "inline-flex", alignItems: "center", justifyContent: "center",
    width: "28px", height: "28px", borderRadius: "6px",
    fontFamily: "'DM Mono', monospace", fontSize: "11px", fontWeight: "500",
  },
  activityBar: { height: "4px", background: "rgba(255,255,255,0.04)", borderRadius: "2px", width: "100px", overflow: "hidden" },
  activityFill: { height: "100%", background: "linear-gradient(90deg, #f0db8f, #e8c96a)", borderRadius: "2px", transition: "width 0.6s ease" },
 
  roleBadge:   { padding: "3px 10px", borderRadius: "4px", fontSize: "10px", fontWeight: "500", letterSpacing: "0.8px" },
  adminRole:   { background: "rgba(240,219,143,0.08)", color: "#f0db8f",   border: "1px solid rgba(240,219,143,0.15)" },
  managerRole: { background: "rgba(147,197,253,0.06)", color: "#93c5fd",   border: "1px solid rgba(147,197,253,0.12)" },
};