import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import Layout from "../components/Layout";
 
export default function Datasets() {
  const [datasets, setDatasets] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState("");
  const navigate = useNavigate();
 
  const loadDatasets = () => {
    setLoading(true);
    API.get("/datasets")
      .then((res) => setDatasets(res.data.datasets))
      .catch(() => setError("Failed to load datasets."))
      .finally(() => setLoading(false));
  };
 
  useEffect(() => { loadDatasets(); }, []);
 
  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete dataset "${name}"? This cannot be undone.`)) return;
    try {
      await API.delete(`/datasets/${id}`);
      setDatasets((prev) => prev.filter((d) => d.id !== id));
    } catch (err) {
      setError(err.response?.data?.error || "Delete failed.");
    }
  };
 
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&display=swap');
 
        .ds-card {
          background: #0d1220;
          border: 1px solid rgba(255,255,255,0.05);
          border-radius: 12px;
          padding: 22px;
          transition: border-color 0.2s, transform 0.2s;
        }
        .ds-card:hover {
          border-color: rgba(240,219,143,0.12);
          transform: translateY(-2px);
        }
        .ds-analyze-btn {
          flex: 1;
          padding: 9px 8px;
          background: rgba(110,231,183,0.06);
          border: 1px solid rgba(110,231,183,0.15);
          border-radius: 6px;
          color: #6ee7b7;
          font-family: 'DM Mono', monospace;
          font-size: 11px;
          font-weight: 500;
          cursor: pointer;
          letter-spacing: 0.5px;
          transition: all 0.2s;
        }
        .ds-analyze-btn:hover { background: rgba(110,231,183,0.1); }
 
        .ds-forecast-btn {
          flex: 1;
          padding: 9px 8px;
          background: rgba(240,219,143,0.06);
          border: 1px solid rgba(240,219,143,0.15);
          border-radius: 6px;
          color: #f0db8f;
          font-family: 'DM Mono', monospace;
          font-size: 11px;
          font-weight: 500;
          cursor: pointer;
          letter-spacing: 0.5px;
          transition: all 0.2s;
        }
        .ds-forecast-btn:hover { background: rgba(240,219,143,0.1); }
 
        .ds-delete-btn {
          padding: 9px 13px;
          background: rgba(252,129,74,0.05);
          border: 1px solid rgba(252,129,74,0.12);
          border-radius: 6px;
          color: #fc814a;
          font-family: 'DM Mono', monospace;
          font-size: 12px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .ds-delete-btn:hover { background: rgba(252,129,74,0.1); }
 
        .ds-upload-btn {
          padding: 10px 22px;
          background: linear-gradient(135deg, #f0db8f, #e8c96a);
          border: none;
          border-radius: 6px;
          color: #0a0e1a;
          font-family: 'Syne', sans-serif;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          letter-spacing: 0.8px;
          transition: all 0.2s;
        }
        .ds-upload-btn:hover { opacity: 0.9; transform: translateY(-1px); box-shadow: 0 6px 20px rgba(240,219,143,0.2); }
 
        .ds-empty-btn {
          padding: 11px 28px;
          background: rgba(240,219,143,0.08);
          border: 1px solid rgba(240,219,143,0.2);
          border-radius: 6px;
          color: #f0db8f;
          font-family: 'DM Mono', monospace;
          font-size: 12px;
          cursor: pointer;
          letter-spacing: 0.5px;
          transition: all 0.2s;
          margin-top: 8px;
        }
        .ds-empty-btn:hover { background: rgba(240,219,143,0.12); }
      `}</style>
 
      <Layout>
        <div style={styles.page}>
 
          {/* Header */}
          <div style={styles.header}>
            <div>
              <div style={styles.pageTag}>DATA MANAGEMENT</div>
              <h1 style={styles.title}>My Datasets</h1>
            </div>
            <button className="ds-upload-btn" onClick={() => navigate("/upload")}>
              UPLOAD NEW →
            </button>
          </div>
 
          {/* Stats Bar */}
          {!loading && datasets.length > 0 && (
            <div style={styles.statsBar}>
              <div style={styles.statItem}>
                <span style={styles.statValue}>{datasets.length}</span>
                <span style={styles.statLabel}>TOTAL DATASETS</span>
              </div>
              <div style={styles.statDivider} />
              <div style={styles.statItem}>
                <span style={styles.statValue}>
                  {datasets.reduce((s, d) => s + (d.row_count || 0), 0).toLocaleString()}
                </span>
                <span style={styles.statLabel}>TOTAL RECORDS</span>
              </div>
              <div style={styles.statDivider} />
              <div style={styles.statItem}>
                <span style={styles.statValue}>{datasets[0]?.uploaded_at?.split(" ")[0] || "—"}</span>
                <span style={styles.statLabel}>LAST UPLOAD</span>
              </div>
            </div>
          )}
 
          {error   && <div style={styles.error}><span>●</span> {error}</div>}
          {loading && (
            <div style={styles.loading}>
              <span style={styles.loadingDot} /> Loading datasets...
            </div>
          )}
 
          {/* Empty State */}
          {!loading && datasets.length === 0 && (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>◈</div>
              <div style={styles.emptyTitle}>No datasets yet</div>
              <div style={styles.emptyText}>
                Upload a CSV file to start analyzing and forecasting your sales data.
              </div>
              <button className="ds-empty-btn" onClick={() => navigate("/upload")}>
                UPLOAD FIRST DATASET →
              </button>
            </div>
          )}
 
          {/* Dataset Grid */}
          {!loading && datasets.length > 0 && (
            <div style={styles.grid}>
              {datasets.map((d) => (
                <div key={d.id} className="ds-card">
 
                  {/* Card Top */}
                  <div style={styles.cardTop}>
                    <div style={styles.cardIconWrap}>
                      <span style={styles.cardIconSymbol}>◈</span>
                    </div>
                    <span style={styles.cardId}>#{d.id}</span>
                  </div>
 
                  {/* Dataset Name */}
                  <div style={styles.cardName}>{d.dataset_name}</div>
 
                  {/* Meta Info */}
                  <div style={styles.metaGrid}>
                    <div style={styles.metaItem}>
                      <div style={styles.metaLabel}>RECORDS</div>
                      <div style={styles.metaValue}>
                        {d.row_count?.toLocaleString() || 0}
                      </div>
                    </div>
                    <div style={styles.metaItem}>
                      <div style={styles.metaLabel}>UPLOADED</div>
                      <div style={styles.metaValue}>
                        {d.uploaded_at?.split(" ")[0] || "—"}
                      </div>
                    </div>
                    {d.uploaded_by && (
                      <div style={styles.metaItem}>
                        <div style={styles.metaLabel}>BY</div>
                        <div style={styles.metaValue}>{d.uploaded_by}</div>
                      </div>
                    )}
                  </div>
 
                  {/* Divider */}
                  <div style={styles.cardDivider} />
 
                  {/* Actions */}
                  <div style={styles.cardActions}>
                    <button
                      className="ds-analyze-btn"
                      onClick={() => navigate(`/dashboard?dataset=${d.id}`)}
                    >
                      ANALYZE →
                    </button>
                    <button
                      className="ds-forecast-btn"
                      onClick={() => navigate(`/forecast?dataset=${d.id}`)}
                    >
                      FORECAST →
                    </button>
                    <button
                      className="ds-delete-btn"
                      onClick={() => handleDelete(d.id, d.dataset_name)}
                      title="Delete dataset"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Layout>
    </>
  );
}
 
const styles = {
  page:    { fontFamily: "'DM Mono', monospace", maxWidth: "1100px" },
  header:  { display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "28px" },
  pageTag: { fontSize: "11px", color: "#64748b", letterSpacing: "1.5px", marginBottom: "6px" },
  title:   { fontFamily: "'Syne', sans-serif", fontSize: "32px", fontWeight: "800", color: "#f1f5f9", letterSpacing: "-0.8px" },
 
  statsBar: {
    display: "flex",
    alignItems: "center",
    gap: "0",
    background: "#0d1220",
    border: "1px solid rgba(255,255,255,0.05)",
    borderRadius: "10px",
    padding: "16px 28px",
    marginBottom: "28px",
  },
  statItem:    { display: "flex", flexDirection: "column", gap: "4px", padding: "0 24px" },
  statDivider: { width: "1px", height: "32px", background: "rgba(255,255,255,0.05)" },
  statValue:   { fontFamily: "'Syne', sans-serif", fontSize: "20px", fontWeight: "700", color: "#f1f5f9" },
  statLabel:   { fontSize: "10px", color: "#64748b", letterSpacing: "1.2px" },
 
  error:      { display: "flex", alignItems: "center", gap: "8px", color: "#fc814a", fontSize: "12px", background: "rgba(252,129,74,0.06)", border: "1px solid rgba(252,129,74,0.12)", borderRadius: "6px", padding: "10px 14px", marginBottom: "20px" },
  loading:    { display: "flex", alignItems: "center", gap: "10px", color: "#64748b", fontSize: "13px", padding: "40px 0" },
  loadingDot: { width: "6px", height: "6px", borderRadius: "50%", background: "#f0db8f", display: "inline-block" },
 
  emptyState: { textAlign: "center", padding: "100px 20px" },
  emptyIcon:  { fontSize: "36px", color: "#1a2840", marginBottom: "20px" },
  emptyTitle: { fontFamily: "'Syne', sans-serif", fontSize: "20px", fontWeight: "700", color: "#606772", marginBottom: "10px" },
  emptyText:  { fontSize: "13px", color: "#64748b", maxWidth: "340px", margin: "0 auto", lineHeight: 1.7 },
 
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "16px" },
 
  cardTop:        { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" },
  cardIconWrap:   { width: "36px", height: "36px", borderRadius: "8px", background: "rgba(240,219,143,0.08)", border: "1px solid rgba(240,219,143,0.12)", display: "flex", alignItems: "center", justifyContent: "center" },
  cardIconSymbol: { fontSize: "16px", color: "#f0db8f" },
  cardId:         { fontFamily: "'DM Mono', monospace", fontSize: "11px", color: "#64748b", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)", padding: "3px 10px", borderRadius: "20px" },
 
  cardName: {
    fontFamily: "'Syne', sans-serif",
    fontSize: "15px",
    fontWeight: "600",
    color: "#f1f5f9",
    marginBottom: "16px",
    wordBreak: "break-word",
    lineHeight: 1.4,
  },
 
  metaGrid:  { display: "flex", gap: "20px", marginBottom: "16px" },
  metaItem:  { display: "flex", flexDirection: "column", gap: "4px" },
  metaLabel: { fontSize: "9px", color: "#64748b", letterSpacing: "1.2px" },
  metaValue: { fontSize: "12px", color: "#94a3b8", fontWeight: "500" },
 
  cardDivider: { height: "1px", background: "rgba(255,255,255,0.04)", marginBottom: "16px" },
 
  cardActions: { display: "flex", gap: "8px" },
};