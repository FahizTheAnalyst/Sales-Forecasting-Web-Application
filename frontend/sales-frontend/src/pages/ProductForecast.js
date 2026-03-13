import { useEffect, useState } from "react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  CartesianGrid, ResponsiveContainer,
  BarChart, Bar, Cell, ReferenceLine
} from "recharts";
import Layout from "../components/Layout";
import API from "../services/api";
 
const COLORS = ["#f0db8f", "#6ee7b7", "#93c5fd", "#fc814a", "#c4b5fd", "#fb7185"];
 
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: "#0d1220", border: "1px solid rgba(240,219,143,0.15)", borderRadius: "6px", padding: "10px 14px", fontFamily: "'DM Mono', monospace", fontSize: "12px" }}>
        <div style={{ color: "#606772", marginBottom: "4px" }}>{label}</div>
        {payload.map((p, i) => (
          <div key={i} style={{ color: p.color || "#f0db8f" }}>
            {p.name}: ₹ {Number(p.value || 0).toLocaleString()}
          </div>
        ))}
      </div>
    );
  }
  return null;
};
 
export default function ProductForecast() {
  const [datasets,    setDatasets]    = useState([]);
  const [selectedId,  setSelectedId]  = useState(null);
  const [products,    setProducts]    = useState([]);
  const [selectedProduct, setSelectedProduct] = useState("all");
  const [forecastData, setForecastData] = useState(null);
  const [comparison,  setComparison]  = useState(null);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");
  const [tab,         setTab]         = useState("forecast");
 
  // Load datasets
  useEffect(() => {
    API.get("/datasets")
      .then((res) => {
        setDatasets(res.data.datasets);
        if (res.data.datasets.length > 0) setSelectedId(res.data.datasets[0].id);
      });
  }, []);
 
  // Load products when dataset changes
  useEffect(() => {
    if (!selectedId) return;
    setProducts([]);
    setForecastData(null);
    setComparison(null);
    setSelectedProduct("all");
 
    API.get(`/products/${selectedId}`)
      .then((res) => {
        if (res.data.has_products) setProducts(res.data.products);
      });
 
    // Load comparison
    API.get(`/product-comparison/${selectedId}`)
      .then((res) => setComparison(res.data.comparison))
      .catch(() => {});
  }, [selectedId]);
 
  const runForecast = () => {
    if (!selectedId) return;
    setLoading(true);
    setError("");
    setForecastData(null);
 
    const url = selectedProduct === "all"
      ? `/forecast-by-product/${selectedId}`
      : `/forecast-by-product/${selectedId}?product=${encodeURIComponent(selectedProduct)}`;
 
    API.get(url)
      .then((res) => setForecastData(res.data))
      .catch((err) => setError(err.response?.data?.error || "Forecast failed."))
      .finally(() => setLoading(false));
  };
 
  // Build combined chart data
  const chartData = forecastData ? [
    ...(forecastData.historical || []).map((h) => ({
      month: h.month,
      actual: h.actual_revenue,
      forecast: null,
    })),
    ...(forecastData.predictions || []).map((p) => ({
      month: p.month,
      actual: null,
      forecast: p.predicted_revenue,
    })),
  ] : [];
 
  const forecastStart = forecastData?.predictions?.[0]?.month;
 
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&display=swap');
        .pf-select {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 6px;
          color: #e2e8f0;
          font-family: 'DM Mono', monospace;
          font-size: 12px;
          padding: 9px 14px;
          outline: none;
          cursor: pointer;
          min-width: 200px;
        }
        .pf-select option { background: #0d1220; }
        .run-btn {
          padding: 9px 24px;
          background: linear-gradient(135deg, #f0db8f, #e8c96a);
          border: none;
          border-radius: 6px;
          color: #0a0e1a;
          font-family: 'Syne', sans-serif;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          letter-spacing: 0.5px;
          transition: all 0.2s;
        }
        .run-btn:hover { opacity: 0.9; transform: translateY(-1px); }
        .run-btn:disabled { opacity: 0.4; transform: none; }
        .tab-btn { transition: all 0.2s; }
        .tab-btn:hover { border-color: rgba(240,219,143,0.2) !important; color: #94a3b8 !important; }
      `}</style>
 
      <Layout>
        <div style={styles.page}>
          {/* Header */}
          <div style={styles.header}>
            <div>
              <div style={styles.pageTag}>PRODUCT ANALYTICS</div>
              <h1 style={styles.title}>Forecast by Product</h1>
            </div>
          </div>
 
          {/* Controls */}
          <div style={styles.controlsCard}>
            <div style={styles.controlsRow}>
              <div style={styles.field}>
                <div style={styles.fieldLabel}>DATASET</div>
                <select
                  className="pf-select"
                  value={selectedId || ""}
                  onChange={(e) => setSelectedId(Number(e.target.value))}
                >
                  {datasets.map((d) => (
                    <option key={d.id} value={d.id}>{d.dataset_name}</option>
                  ))}
                </select>
              </div>
 
              <div style={styles.field}>
                <div style={styles.fieldLabel}>PRODUCT / CATEGORY</div>
                <select
                  className="pf-select"
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                >
                  <option value="all">All Products Combined</option>
                  {products.map((p) => (
                    <option key={p.name} value={p.name}>
                      {p.name} (₹{(p.total_revenue/1000).toFixed(1)}K)
                    </option>
                  ))}
                </select>
              </div>
 
              <div style={{ alignSelf: "flex-end" }}>
                <button
                  className="run-btn"
                  onClick={runForecast}
                  disabled={loading || !selectedId}
                >
                  {loading ? "RUNNING..." : "RUN FORECAST →"}
                </button>
              </div>
            </div>
 
            {products.length === 0 && selectedId && (
              <div style={styles.noProducts}>
                ⚠ No product column detected in this dataset. Showing combined forecast only.
              </div>
            )}
          </div>
 
          {error && <div style={styles.error}>{error}</div>}
 
          {/* Tabs */}
          <div style={styles.tabs}>
            {["forecast", "comparison"].map((t) => (
              <button
                key={t}
                className="tab-btn"
                style={{
                  ...styles.tab,
                  ...(tab === t ? styles.tabActive : {}),
                }}
                onClick={() => setTab(t)}
              >
                {t === "forecast" ? "FORECAST VIEW" : "PRODUCT COMPARISON"}
              </button>
            ))}
          </div>
 
          {/* Forecast Tab */}
          {tab === "forecast" && (
            <>
              {forecastData && !loading && (
                <>
                  {/* Summary KPIs */}
                  <div style={styles.kpiGrid}>
                    <div style={styles.kpiCard}>
                      <div style={styles.kpiLabel}>PRODUCT</div>
                      <div style={styles.kpiValue}>{forecastData.product}</div>
                    </div>
                    <div style={styles.kpiCard}>
                      <div style={styles.kpiLabel}>HISTORICAL REVENUE</div>
                      <div style={styles.kpiValue}>₹ {forecastData.total_actual?.toLocaleString()}</div>
                    </div>
                    <div style={styles.kpiCard}>
                      <div style={styles.kpiLabel}>12-MONTH FORECAST</div>
                      <div style={{ ...styles.kpiValue, color: "#f0db8f" }}>₹ {forecastData.total_forecast?.toLocaleString()}</div>
                    </div>
                    <div style={styles.kpiCard}>
                      <div style={styles.kpiLabel}>MODEL USED</div>
                      <div style={styles.kpiValue}>{forecastData.model_used}</div>
                    </div>
                  </div>
 
                  {/* Chart */}
                  <div style={styles.chartCard}>
                    <div style={styles.chartHeader}>
                      <div style={styles.chartTag}>ACTUAL VS PREDICTED</div>
                      <div style={styles.chartTitle}>{forecastData.product} — Revenue Forecast</div>
                    </div>
                    <div style={styles.legendRow}>
                      <span style={styles.legendItem}>
                        <span style={{ ...styles.legendDot, background: "#6ee7b7" }} /> Actual
                      </span>
                      <span style={styles.legendItem}>
                        <span style={{ ...styles.legendDot, background: "#f0db8f", opacity: 0.7 }} /> Forecast
                      </span>
                    </div>
                    <ResponsiveContainer width="100%" height={320}>
                      <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="1 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
                        <XAxis dataKey="month" tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} />
                        <Tooltip content={<CustomTooltip />} />
                        {forecastStart && (
                          <ReferenceLine x={forecastStart} stroke="rgba(255,255,255,0.08)" strokeDasharray="4 4" />
                        )}
                        <Line type="monotone" dataKey="actual" stroke="#6ee7b7" strokeWidth={2} dot={false} connectNulls={false} name="Actual" />
                        <Line type="monotone" dataKey="forecast" stroke="#f0db8f" strokeWidth={2} strokeDasharray="6 3" dot={false} connectNulls={false} name="Forecast" />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
 
                  {/* Predictions Table */}
                  <div style={styles.tableCard}>
                    <div style={styles.chartTag}>MONTHLY BREAKDOWN</div>
                    <div style={styles.chartTitle} >12-Month Forecast Table</div>
                    <table style={styles.table}>
                      <thead>
                        <tr>
                          <th style={styles.th}>#</th>
                          <th style={styles.th}>MONTH</th>
                          <th style={styles.th}>PREDICTED REVENUE</th>
                        </tr>
                      </thead>
                      <tbody>
                        {forecastData.predictions?.map((p, i) => (
                          <tr key={p.month} style={styles.tr}>
                            <td style={styles.td}>{String(i + 1).padStart(2, "0")}</td>
                            <td style={styles.td}>{p.month}</td>
                            <td style={{ ...styles.td, color: "#f0db8f", fontWeight: "500" }}>
                              ₹ {Number(p.predicted_revenue).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
 
              {!forecastData && !loading && (
                <div style={styles.emptyState}>
                  <div style={styles.emptyIcon}>◈</div>
                  <p style={styles.emptyTitle}>Select a product and run the forecast</p>
                  <p style={styles.emptyText}>Choose a dataset and product category above, then click Run Forecast.</p>
                </div>
              )}
            </>
          )}
 
          {/* Comparison Tab */}
          {tab === "comparison" && (
            <div style={styles.chartCard}>
              <div style={styles.chartTag}>TOP 10 PRODUCTS</div>
              <div style={styles.chartTitle}>Revenue by Product</div>
 
              {comparison && comparison.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={comparison} layout="vertical" margin={{ top: 10, right: 30, left: 120, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="1 4" stroke="rgba(255,255,255,0.04)" horizontal={false} />
                      <XAxis type="number" tick={{ fill: "#b4bbc6", fontSize: 11, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} />
                      <YAxis type="category" dataKey="name" tick={{ fill: "#b4bbc6", fontSize: 8, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} width={110} />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="total_revenue" radius={[0, 4, 4, 0]} name="Revenue">
                        {comparison.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} fillOpacity={0.7} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
 
                  <table style={{ ...styles.table, marginTop: "24px" }}>
                    <thead>
                      <tr>
                        <th style={styles.th}>PRODUCT</th>
                        <th style={styles.th}>TOTAL REVENUE</th>
                        <th style={styles.th}>SALES COUNT</th>
                        <th style={styles.th}>AVG PER SALE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparison.map((p, i) => (
                        <tr key={p.name} style={styles.tr}>
                          <td style={{ ...styles.td, display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{ width: "8px", height: "8px", borderRadius: "2px", background: COLORS[i % COLORS.length], display: "inline-block", flexShrink: 0 }} />
                            {p.name}
                          </td>
                          <td style={{ ...styles.td, color: "#f0db8f" }}>₹ {p.total_revenue?.toLocaleString()}</td>
                          <td style={styles.td}>{p.sales_count}</td>
                          <td style={styles.td}>₹ {p.avg_revenue?.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ) : (
                <div style={{ color: "#94a3b8", fontSize: "13px", padding: "40px 0" }}>
                  No product data available for this dataset.
                </div>
              )}
            </div>
          )}
        </div>
      </Layout>
    </>
  );
}
 
const styles = {
  page:    { fontFamily: "'DM Mono', monospace", maxWidth: "1100px" },
  header:  { marginBottom: "32px" },
  pageTag: { fontSize: "12px", color: "#94a3b8", letterSpacing: "2px", marginBottom: "6px" },
  title:   { fontFamily: "'Syne', sans-serif", fontSize: "32px", fontWeight: "800", color: "#f1f5f9", letterSpacing: "-0.8px" },
  controlsCard: { background: "#0d1220", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "10px", padding: "24px", marginBottom: "24px" },
  controlsRow:  { display: "flex", alignItems: "flex-end", gap: "16px", flexWrap: "wrap" },
  field:      { display: "flex", flexDirection: "column", gap: "8px" },
  fieldLabel: { fontSize: "12px", color: "#94a3b8", letterSpacing: "0.8px" },
  noProducts: { marginTop: "14px", fontSize: "12px", color: "#606772", background: "rgba(252,129,74,0.06)", border: "1px solid rgba(252,129,74,0.1)", borderRadius: "6px", padding: "8px 14px" },
  error: { color: "#fc814a", fontSize: "13px", padding: "12px 0" },
  tabs: { display: "flex", gap: "8px", marginBottom: "24px" },
  tab: {
    padding: "8px 18px",
    background: "transparent",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: "6px",
    color: "#94a3b8",
    fontFamily: "'DM Mono', monospace",
    fontSize: "11px",
    cursor: "pointer",
    letterSpacing: "1px",
  },
  tabActive: {
    background: "rgba(240,219,143,0.06)",
    borderColor: "rgba(240,219,143,0.2)",
    color: "#f0db8f",
  },
  kpiGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "20px" },
  kpiCard: { background: "#0d1220", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "10px", padding: "20px" },
  kpiLabel: { fontSize: "12px", color: "#94a3b8", letterSpacing: "0.8px", marginBottom: "10px" },
  kpiValue: { fontFamily: "'Syne', sans-serif", fontSize: "18px", fontWeight: "700", color: "#f1f5f9", wordBreak: "break-word" },
  chartCard:  { background: "#0d1220", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "10px", padding: "24px", marginBottom: "20px" },
  chartHeader: { marginBottom: "20px" },
  chartTag:   { fontSize: "12px", color: "#94a3b8", letterSpacing: "0.8px", marginBottom: "4px" },
  chartTitle: { fontFamily: "'Syne', sans-serif", fontSize: "16px", fontWeight: "600", color: "#f1f5f9", marginBottom: "16px" },
  legendRow:  { display: "flex", gap: "20px", marginBottom: "16px" },
  legendItem: { display: "flex", alignItems: "center", gap: "8px", fontSize: "11px", color: "#606772" },
  legendDot:  { width: "8px", height: "8px", borderRadius: "50%", display: "inline-block" },
  tableCard:  { background: "#0d1220", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "10px", padding: "24px", marginBottom: "20px" },
  table:  { width: "100%", borderCollapse: "collapse", marginTop: "16px" },
  th:     { padding: "10px 14px", textAlign: "left", fontSize: "12px", color: "#94a3b8", letterSpacing: "0.8px", borderBottom: "1px solid rgba(255,255,255,0.04)" },
  td:     { padding: "12px 14px", fontSize: "12px", color: "#94a3b8", borderBottom: "1px solid rgba(255,255,255,0.03)" },
  tr:     { transition: "background 0.15s" },
  emptyState: { textAlign: "center", padding: "80px 20px" },
  emptyIcon:  { fontSize: "36px", color: "#606772", marginBottom: "16px" },
  emptyTitle: { fontFamily: "'Syne', sans-serif", fontSize: "18px", fontWeight: "700", color: "#94a3b8", marginBottom: "8px" },
  emptyText:  { fontSize: "12px", color: "#606772" },
};