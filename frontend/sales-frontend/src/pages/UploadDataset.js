import { useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import Layout from "../components/Layout";
 
export default function UploadDataset() {
  const [file,    setFile]    = useState(null);
  const [loading, setLoading] = useState(false);
  const [result,  setResult]  = useState(null);
  const [error,   setError]   = useState("");
  const [dragging, setDragging] = useState(false);
  const navigate = useNavigate();
 
  const handleFile = (f) => {
    if (f && f.name.endsWith(".csv")) {
      setFile(f);
      setError("");
      setResult(null);
    } else {
      setError("Only CSV files are accepted.");
    }
  };
 
  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) { setError("Please select a CSV file first."); return; }
 
    setLoading(true);
    setError("");
    setResult(null);
 
    const formData = new FormData();
    formData.append("file", file);
 
    try {
      const res = await API.post("/upload-dataset", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.error || "Upload failed.");
    } finally {
      setLoading(false);
    }
  };
 
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&display=swap');
 
        .upload-zone {
          border: 1px dashed rgba(255,255,255,0.1);
          border-radius: 12px;
          padding: 56px 40px;
          text-align: center;
          cursor: pointer;
          transition: all 0.25s ease;
          position: relative;
          background: rgba(255,255,255,0.01);
        }
        .upload-zone:hover, .upload-zone.dragging {
          border-color: rgba(240,219,143,0.35);
          background: rgba(240,219,143,0.03);
        }
        .upload-btn {
          width: 100%;
          padding: 14px;
          background: linear-gradient(135deg, #f0db8f 0%, #e8c96a 100%);
          color: #0a0e1a;
          border: none;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 700;
          font-family: 'Syne', sans-serif;
          cursor: pointer;
          letter-spacing: 1px;
          transition: all 0.2s;
          margin-top: 8px;
        }
        .upload-btn:hover { opacity: 0.9; transform: translateY(-1px); box-shadow: 0 8px 24px rgba(240,219,143,0.2); }
        .upload-btn:disabled { opacity: 0.4; transform: none; box-shadow: none; cursor: not-allowed; }
        .action-btn {
          flex: 1;
          padding: 11px 16px;
          border-radius: 8px;
          font-family: 'DM Mono', monospace;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          letter-spacing: 0.5px;
          transition: all 0.2s;
        }
        .action-btn:hover { transform: translateY(-1px); }
        .col-tag {
          display: inline-block;
          padding: 4px 10px;
          background: rgba(240,219,143,0.08);
          border: 1px solid rgba(240,219,143,0.15);
          border-radius: 4px;
          font-size: 11px;
          color: #f0db8f;
          font-family: 'DM Mono', monospace;
          letter-spacing: 0.5px;
        }
        .col-tag.optional {
          background: rgba(148,163,184,0.06);
          border-color: rgba(148,163,184,0.12);
          color: #4a5568;
        }
      `}</style>
 
      <Layout>
        <div style={styles.page}>
 
          {/* Header */}
          <div style={styles.header}>
            <div style={styles.pageTag}>DATA IMPORT</div>
            <h1 style={styles.title}>Upload Dataset</h1>
            <p style={styles.subtitle}>Import your sales CSV to begin forecasting</p>
          </div>
 
          <div style={styles.grid}>
 
            {/* Left — Upload Form */}
            <div style={styles.formCol}>
 
              {/* Drop Zone */}
              <div style={styles.card}>
                <div style={styles.cardTag}>CSV FILE</div>
 
                <div
                  className={`upload-zone${dragging ? " dragging" : ""}`}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    handleFile(e.dataTransfer.files[0]);
                  }}
                  onClick={() => document.getElementById("csv-input").click()}
                >
                  <input
                    id="csv-input"
                    type="file"
                    accept=".csv"
                    style={{ display: "none" }}
                    onChange={(e) => handleFile(e.target.files[0])}
                  />
 
                  {file ? (
                    <>
                      <div style={styles.fileIcon}>◈</div>
                      <div style={styles.fileName}>{file.name}</div>
                      <div style={styles.fileSize}>
                        {(file.size / 1024).toFixed(1)} KB — Ready to upload
                      </div>
                    </>
                  ) : (
                    <>
                      <div style={styles.dropIcon}>⬆</div>
                      <div style={styles.dropTitle}>Drop your CSV here</div>
                      <div style={styles.dropSubtitle}>or click to browse files</div>
                    </>
                  )}
                </div>
 
                {error && (
                  <div style={styles.error}>
                    <span style={styles.errorDot}>●</span> {error}
                  </div>
                )}
 
                <button
                  className="upload-btn"
                  onClick={handleUpload}
                  disabled={loading || !file}
                >
                  {loading ? "PROCESSING..." : "UPLOAD & PROCESS →"}
                </button>
 
                {file && !loading && !result && (
                  <button
                    style={styles.clearBtn}
                    onClick={() => { setFile(null); setError(""); }}
                  >
                    Clear selection
                  </button>
                )}
              </div>
 
              {/* Success Result */}
              {result && (
                <div style={styles.successCard}>
                  <div style={styles.successHeader}>
                    <div style={styles.successIcon}>✓</div>
                    <div>
                      <div style={styles.successTitle}>Upload Successful</div>
                      <div style={styles.successSub}>Dataset is ready for analysis</div>
                    </div>
                  </div>
 
                  <div style={styles.successStats}>
                    {[
                      { label: "DATASET ID",    value: `#${result.dataset_id}` },
                      { label: "ROWS IMPORTED", value: result.rows_inserted?.toLocaleString() },
                      { label: "DATE COLUMN",   value: result.date_column    || "date" },
                      { label: "REVENUE COL",   value: result.revenue_column || "revenue" },
                    ].map((s) => (
                      <div key={s.label} style={styles.statRow}>
                        <span style={styles.statLabel}>{s.label}</span>
                        <span style={styles.statValue}>{s.value}</span>
                      </div>
                    ))}
                  </div>
 
                  <div style={styles.successActions}>
                    <button
                      className="action-btn"
                      style={styles.primaryAction}
                      onClick={() => navigate("/dashboard")}
                    >
                      VIEW DASHBOARD →
                    </button>
                    <button
                      className="action-btn"
                      style={styles.secondaryAction}
                      onClick={() => navigate("/forecast")}
                    >
                      RUN FORECAST →
                    </button>
                  </div>
                </div>
              )}
            </div>
 
            {/* Right — Format Guide */}
            <div style={styles.guideCol}>
 
              <div style={styles.card}>
                <div style={styles.cardTag}>FORMAT GUIDE</div>
                <div style={styles.cardTitle}>Required Columns</div>
 
                <div style={styles.colGroup}>
                  <div style={styles.colGroupLabel}>REQUIRED</div>
                  <div style={styles.colRow}>
                    <span className="col-tag">date</span>
                    <span style={styles.colDesc}>Transaction date</span>
                  </div>
                  <div style={styles.colRow}>
                    <span className="col-tag">revenue</span>
                    <span style={styles.colDesc}>Sales amount</span>
                  </div>
                </div>
 
                <div style={styles.colGroup}>
                  <div style={styles.colGroupLabel}>AUTO-DETECTED ALIASES</div>
                  <div style={styles.aliasList}>
                    {[
                      "Order Date", "invoice_date", "sale_date",
                      "Sales", "Amount", "Total", "gross_sales",
                    ].map((a) => (
                      <span key={a} className="col-tag optional">{a}</span>
                    ))}
                  </div>
                </div>
 
                <div style={styles.colGroup}>
                  <div style={styles.colGroupLabel}>OPTIONAL</div>
                  <div style={styles.colRow}>
                    <span className="col-tag optional">product_name</span>
                    <span style={styles.colDesc}>Enables product forecasting</span>
                  </div>
                  <div style={styles.colRow}>
                    <span className="col-tag optional">quantity</span>
                    <span style={styles.colDesc}>Units sold per row</span>
                  </div>
                </div>
              </div>
 
              {/* CSV Preview */}
              <div style={styles.card}>
                <div style={styles.cardTag}>EXAMPLE</div>
                <div style={styles.cardTitle}>Sample CSV Format</div>
                <div style={styles.codeBlock}>
                  <div style={styles.codeLine}>
                    <span style={styles.codeKey}>date</span>
                    <span style={styles.codeSep}>,</span>
                    <span style={styles.codeKey}>revenue</span>
                    <span style={styles.codeSep}>,</span>
                    <span style={styles.codeOptional}>product_name</span>
                  </div>
                  {[
                    ["2024-01-01", "15000", "Product A"],
                    ["2024-01-02", "12500", "Product B"],
                    ["2024-01-03", "18200", "Product A"],
                  ].map((row, i) => (
                    <div key={i} style={styles.codeLine}>
                      <span style={styles.codeVal}>{row[0]}</span>
                      <span style={styles.codeSep}>,</span>
                      <span style={styles.codeVal}>{row[1]}</span>
                      <span style={styles.codeSep}>,</span>
                      <span style={styles.codeVal}>{row[2]}</span>
                    </div>
                  ))}
                </div>
 
                <div style={styles.tipCard}>
                  <span style={styles.tipIcon}>◆</span>
                  <span style={styles.tipText}>
                    For ARIMA forecasting, ensure your data spans at least 6 months.
                  </span>
                </div>
              </div>
 
            </div>
          </div>
        </div>
      </Layout>
    </>
  );
}
 
const styles = {
  page:     { fontFamily: "'DM Mono', monospace", maxWidth: "1100px" },
  header:   { marginBottom: "36px" },
  pageTag:  { fontSize: "12px", color: "#94a3b8", letterSpacing: "2px", marginBottom: "6px" },
  title:    { fontFamily: "'Syne', sans-serif", fontSize: "32px", fontWeight: "800", color: "#f1f5f9", letterSpacing: "-0.8px", marginBottom: "6px" },
  subtitle: { fontSize: "13px", color: "#94a3b8" },
 
  grid:     { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", alignItems: "start" },
  formCol:  { display: "flex", flexDirection: "column", gap: "16px" },
  guideCol: { display: "flex", flexDirection: "column", gap: "16px" },
 
  card: {
    background: "#0d1220",
    border: "1px solid rgba(255,255,255,0.05)",
    borderRadius: "12px",
    padding: "24px",
  },
  cardTag:   { fontSize: "12px", color: "#94a3b8", letterSpacing: "0.8px", marginBottom: "4px" },
  cardTitle: { fontFamily: "'Syne', sans-serif", fontSize: "15px", fontWeight: "600", color: "#f1f5f9", marginBottom: "20px" },
 
  dropIcon:    { fontSize: "28px", color: "#606772", marginBottom: "14px" },
  dropTitle:   { fontFamily: "'Syne', sans-serif", fontSize: "15px", fontWeight: "600", color: "#606772", marginBottom: "6px" },
  dropSubtitle: { fontSize: "12px", color: "#606772" },
 
  fileIcon: { fontSize: "24px", color: "#f0db8f", marginBottom: "12px" },
  fileName: { fontFamily: "'Syne', sans-serif", fontSize: "14px", fontWeight: "600", color: "#f1f5f9", marginBottom: "4px", wordBreak: "break-all" },
  fileSize: { fontSize: "11px", color: "#606772" },
 
  error: {
    display: "flex", alignItems: "center", gap: "8px",
    color: "#fc814a", fontSize: "12px",
    background: "rgba(252,129,74,0.06)",
    border: "1px solid rgba(252,129,74,0.12)",
    borderRadius: "6px", padding: "10px 14px", marginTop: "14px",
  },
  errorDot: { fontSize: "8px" },
 
  clearBtn: {
    width: "100%", padding: "10px", marginTop: "10px",
    background: "transparent",
    border: "1px solid rgba(255,255,255,0.05)",
    borderRadius: "8px", color: "#94a3b8",
    fontFamily: "'DM Mono', monospace", fontSize: "12px",
    cursor: "pointer", letterSpacing: "0.5px",
  },
 
  successCard: {
    background: "#0d1220",
    border: "1px solid rgba(110,231,183,0.2)",
    borderRadius: "12px", padding: "24px",
  },
  successHeader: { display: "flex", alignItems: "center", gap: "14px", marginBottom: "20px" },
  successIcon: {
    width: "36px", height: "36px", borderRadius: "50%",
    background: "rgba(110,231,183,0.1)",
    border: "1px solid rgba(110,231,183,0.25)",
    display: "flex", alignItems: "center", justifyContent: "center",
    color: "#6ee7b7", fontSize: "16px", fontWeight: "700", flexShrink: 0,
  },
  successTitle: { fontFamily: "'Syne', sans-serif", fontSize: "15px", fontWeight: "700", color: "#6ee7b7" },
  successSub:   { fontSize: "11px", color: "#606772", marginTop: "2px" },
 
  successStats: { display: "flex", flexDirection: "column", gap: "10px", marginBottom: "20px" },
  statRow:   { display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.03)", paddingBottom: "10px" },
  statLabel: { fontSize: "12px", color: "#94a3b8", letterSpacing: "1px" },
  statValue: { fontFamily: "'Syne', sans-serif", fontSize: "14px", fontWeight: "600", color: "#f1f5f9" },
 
  successActions: { display: "flex", gap: "10px" },
  primaryAction: {
    background: "rgba(240,219,143,0.08)",
    border: "1px solid rgba(240,219,143,0.2)",
    color: "#f0db8f",
  },
  secondaryAction: {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.07)",
    color: "#606772",
  },
 
  colGroup:     { marginBottom: "20px" },
  colGroupLabel: { fontSize: "11px", color: "#606772", letterSpacing: "0.8px", marginBottom: "10px" },
  colRow:  { display: "flex", alignItems: "center", gap: "12px", marginBottom: "8px" },
  colDesc: { fontSize: "12px", color: "#94a3b8" },
  aliasList: { display: "flex", flexWrap: "wrap", gap: "6px" },
 
  codeBlock: {
    background: "#080c18",
    border: "1px solid rgba(255,255,255,0.04)",
    borderRadius: "8px", padding: "16px",
    marginBottom: "16px",
  },
  codeLine:    { display: "flex", gap: "0", marginBottom: "6px", flexWrap: "wrap" },
  codeKey:     { color: "#f0db8f", fontSize: "12px", fontFamily: "'DM Mono', monospace" },
  codeOptional:{ color: "#606772", fontSize: "12px", fontFamily: "'DM Mono', monospace" },
  codeSep:     { color: "#94a3b8", fontSize: "12px", fontFamily: "'DM Mono', monospace", margin: "0 2px" },
  codeVal:     { color: "#6ee7b7", fontSize: "12px", fontFamily: "'DM Mono', monospace" },
 
  tipCard: {
    display: "flex", alignItems: "flex-start", gap: "10px",
    background: "rgba(240,219,143,0.04)",
    border: "1px solid rgba(240,219,143,0.08)",
    borderRadius: "8px", padding: "12px 14px",
  },
  tipIcon: { color: "#f0db8f", fontSize: "12px", marginTop: "1px", flexShrink: 0 },
  tipText: { fontSize: "12px", color: "#606772", lineHeight: 1.6 },
};