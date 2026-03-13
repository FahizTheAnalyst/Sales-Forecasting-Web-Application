import { useEffect, useState } from "react";
import {
  LineChart, BarChart, Bar, Line, XAxis, YAxis, Tooltip,
  CartesianGrid, ResponsiveContainer, ReferenceLine
} from "recharts";
import Layout from "../components/Layout";
import API from "../services/api";
import ExportButton from "../components/ExportButton";
 
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const filtered = payload.filter((p) => p.value !== null);
    if (!filtered.length) return null;
    return (
      <div style={{
        background: "#0d1220",
        border: "1px solid rgba(240,219,143,0.15)",
        borderRadius: "6px",
        padding: "10px 14px",
        fontFamily: "'DM Mono', monospace",
        fontSize: "12px",
      }}>
        <div style={{ color: "#4a5568", marginBottom: "6px" }}>{label}</div>
        {filtered.map((p, i) => (
          <div key={i} style={{ color: p.color, marginBottom: "2px" }}>
            {p.name}: ₹ {Number(p.value).toLocaleString()}
          </div>
        ))}
      </div>
    );
  }
  return null;
};
 
export default function Forecast() {
  const [datasets,   setDatasets]   = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [data,       setData]       = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [running,    setRunning]    = useState(false);
  const [error,      setError]      = useState("");
  const [target,      setTarget]      = useState("");
  const [marginData,  setMarginData]  = useState(null);
 
  useEffect(() => {
    API.get("/datasets")
      .then((res) => {
        setDatasets(res.data.datasets);
        if (res.data.datasets.length > 0) setSelectedId(res.data.datasets[0].id);
      })
      .catch(() => setError("Failed to load datasets."));
  }, []);
 
  useEffect(() => {
    if (!selectedId) return;
    setLoading(true);
    setError("");
    setData(null);
    API.get(`/forecast-results/${selectedId}`)
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
    API.get(`/profit-margin/${selectedId}`)
      .then((res) => setMarginData(res.data))
      .catch(() => {});
  }, [selectedId]);

  
 
  const runForecast = async () => {
    setRunning(true);
    setError("");
    try {
      const res = await API.get(`/forecast/${selectedId}`);
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.error || "Forecast failed.");
    } finally {
      setRunning(false);
    }
  };

 
  const chartData = (() => {
    if (!data) return [];
    const hist  = (data.historical  || []).map((h) => ({ month: h.month, actual: h.actual_revenue, forecast: null }));
    const preds = (data.predictions || []).map((p) => ({ month: p.month, actual: null, forecast: p.predicted_revenue }));
    if (hist.length > 0 && preds.length > 0) {
      preds[0].actual = hist[hist.length - 1].actual;
    }
    return [...hist, ...preds];
  })();
 
  const forecastStartMonth = data?.predictions?.[0]?.month;
  const totalForecast = data?.predictions
    ? data.predictions.reduce((s, p) => s + p.predicted_revenue, 0)
    : 0;
  const avgMonthly = totalForecast / 12;
 
  // Find highest forecast month
  const peakMonth = data?.predictions
    ? data.predictions.reduce((a, b) => a.predicted_revenue > b.predicted_revenue ? a : b, {})
    : null;
 
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&display=swap');
 
        .fc-select {
          background: rgba(255,255,255,0.03);
          border: 1px solid rgba(255,255,255,0.08);
          border-radius: 6px;
          color: #e2e8f0;
          font-family: 'DM Mono', monospace;
          font-size: 12px;
          padding: 9px 14px;
          outline: none;
          cursor: pointer;
          min-width: 240px;
        }
        .fc-select option { background: #0d1220; }
        .fc-select:focus { border-color: rgba(240,219,143,0.3); }
 
        .run-btn {
          padding: 10px 28px;
          background: linear-gradient(135deg, #f0db8f, #e8c96a);
          border: none;
          border-radius: 6px;
          color: #0a0e1a;
          font-family: 'Syne', sans-serif;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          letter-spacing: 1px;
          transition: all 0.2s;
        }
        .run-btn:hover { opacity: 0.9; transform: translateY(-1px); box-shadow: 0 6px 20px rgba(240,219,143,0.2); }
        .run-btn:disabled { opacity: 0.4; transform: none; box-shadow: none; cursor: not-allowed; }
 
        .kpi-card { transition: border-color 0.2s, transform 0.2s; }
        .kpi-card:hover { border-color: rgba(240,219,143,0.12) !important; transform: translateY(-2px); }
 
        .fc-tr:hover td { background: rgba(255,255,255,0.02); }
      `}</style>
 
      <Layout>
        <div style={styles.page}>
 
          {/* Header */}
          <div style={styles.header}>
            <div>
              <div style={styles.pageTag}>TIME-SERIES FORECAST</div>
              <h1 style={styles.title}>Sales Forecast</h1>
            </div>
          </div>
 
          {/* Controls Card */}
          <div style={styles.controlsCard}>
            <div style={styles.controlsRow}>
              <div style={styles.field}>
                <div style={styles.fieldLabel}>DATASET</div>
                <select
                  className="fc-select"
                  value={selectedId || ""}
                  onChange={(e) => setSelectedId(Number(e.target.value))}
                >
                  {datasets.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.dataset_name} ({d.row_count} rows)
                    </option>
                  ))}
                </select>
              </div>
 
              <div style={{ alignSelf: "flex-end", display: "flex", gap: "10px" }}>
                <button
                  className="run-btn"
                  onClick={runForecast}
                  disabled={running || !selectedId}
                >
                  {running ? "RUNNING MODEL..." : "RUN FORECAST →"}
                </button>
                <ExportButton
                  data={data}
                  datasetName={datasets.find((d) => d.id === selectedId)?.dataset_name || "forecast"}
                />
              </div>
            </div>
 
            {data?.model_used && (
              <div style={styles.modelBadge}>
                <span style={styles.modelDot} />
                {data.model_used} — 12-month horizon
              </div>
            )}
          </div>
 
          {error   && <div style={styles.error}><span style={styles.errorDot}>●</span> {error}</div>}
          {loading && <div style={styles.loading}><span style={styles.loadingDot} /> Loading forecast...</div>}
 
          {data && !loading && (
            <>
              {/* KPI Cards */}
              <div style={styles.kpiGrid}>
                {[
                  { label: "FORECAST HORIZON",  value: "12 Months",                                         accent: false },
                  { label: "TOTAL FORECAST",    value: `₹ ${Math.round(totalForecast).toLocaleString()}`,   accent: true  },
                  { label: "AVG MONTHLY",       value: `₹ ${Math.round(avgMonthly).toLocaleString()}`,      accent: false },
                  { label: "PEAK MONTH",        value: peakMonth?.month || "—",                             accent: false },
                ].map((k) => (
                  <div key={k.label} className="kpi-card" style={styles.kpiCard}>
                    <div style={styles.kpiLabel}>{k.label}</div>
                    <div style={{ ...styles.kpiValue, color: k.accent ? "#f0db8f" : "#f1f5f9" }}>
                      {k.value}
                    </div>
                  </div>
                ))}
              </div>
 
              {/* Chart */}
              <div style={styles.chartCard}>
                <div style={styles.chartHeader}>
                  <div>
                    <div style={styles.chartTag}>ACTUAL VS PREDICTED</div>
                    <div style={styles.chartTitle}>Revenue Timeline</div>
                  </div>
                  <div style={styles.legendRow}>
                    <span style={styles.legendItem}>
                      <span style={{ ...styles.legendLine, background: "#6ee7b7" }} />
                      Actual
                    </span>
                    <span style={styles.legendItem}>
                      <span style={{ ...styles.legendLine, background: "#f0db8f", opacity: 0.7 }} />
                      Forecast
                    </span>
                  </div>
                </div>
 
                <ResponsiveContainer width="100%" height={340}>
                  <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="1 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
                    <XAxis
                      dataKey="month"
                      tick={{ fill: "#2d3748", fontSize: 10, fontFamily: "DM Mono" }}
                      axisLine={false}
                      tickLine={false}
                      angle={-30}
                      textAnchor="end"
                      height={45}
                      interval={1}
                    />
                    <YAxis
                      tick={{ fill: "#2d3748", fontSize: 10, fontFamily: "DM Mono" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    {forecastStartMonth && (
                      <ReferenceLine
                        x={forecastStartMonth}
                        stroke="rgba(255,255,255,0.06)"
                        strokeDasharray="4 4"
                        label={{ value: "→ forecast", fill: "#2d3748", fontSize: 10, fontFamily: "DM Mono" }}
                      />
                    )}
                    <Line
                      type="monotone"
                      dataKey="actual"
                      stroke="#6ee7b7"
                      strokeWidth={2}
                      dot={false}
                      activeDot={{ r: 4, fill: "#6ee7b7", strokeWidth: 0 }}
                      connectNulls={true}
                      name="Actual"
                    />
                    <Line
                      type="monotone"
                      dataKey="forecast"
                      stroke="#f0db8f"
                      strokeWidth={2}
                      strokeDasharray="6 3"
                      dot={false}
                      activeDot={{ r: 4, fill: "#f0db8f", strokeWidth: 0 }}
                      connectNulls={true}
                      name="Forecast"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
 
              {/* Yearly Forecast Summary */}
              <div style={styles.yearlyCard}>
                <div style={styles.yearlyLeft}>
                  <div style={styles.chartTag}>YEARLY PROJECTION</div>
                  <div style={styles.yearlyTitle}>Forecast Year Total</div>
                  <div style={styles.yearlyAmount}>₹ {Math.round(totalForecast).toLocaleString()}</div>
                  <div style={styles.yearlySubtitle}>Projected annual revenue across 12 forecast months</div>
                </div>
                <div style={styles.yearlyRight}>
                  {[
                    { label: "Q1  Months 1–3",   value: data.predictions?.slice(0, 3).reduce((s, p) => s + p.predicted_revenue, 0) },
                    { label: "Q2  Months 4–6",   value: data.predictions?.slice(3, 6).reduce((s, p) => s + p.predicted_revenue, 0) },
                    { label: "Q3  Months 7–9",   value: data.predictions?.slice(6, 9).reduce((s, p) => s + p.predicted_revenue, 0) },
                    { label: "Q4  Months 10–12", value: data.predictions?.slice(9, 12).reduce((s, p) => s + p.predicted_revenue, 0) },
                  ].map((q) => (
                    <div key={q.label} style={styles.quarterRow}>
                      <span style={styles.quarterLabel}>{q.label}</span>
                      <div style={styles.quarterBarWrap}>
                        <div style={{ ...styles.quarterBarFill, width: `${(q.value / totalForecast) * 100}%` }} />
                      </div>
                      <span style={styles.quarterValue}>₹{(q.value / 1000).toFixed(1)}K</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── REVENUE TARGET ── */}
<div style={styles.targetCard}>
  <div style={styles.chartTag}>REVENUE TARGET</div>
  <div style={styles.chartTitle}>Set Your Annual Goal</div>
  <div style={styles.targetRow}>
    <div style={styles.targetInputWrap}>
      <span style={styles.rupee}>₹</span>
      <input
        style={styles.targetInput}
        type="number"
        placeholder="e.g. 300000"
        value={target}
        onChange={(e) => setTarget(e.target.value)}
      />
    </div>
    {target && (() => {
      const goal     = parseFloat(target);
      const pct      = Math.min((totalForecast / goal) * 100, 100).toFixed(1);
      const met      = totalForecast >= goal;
      const diff     = Math.abs(totalForecast - goal);
      return (
        <div style={styles.targetResult}>
          <div style={styles.targetBarWrap}>
            <div style={{
              ...styles.targetBarFill,
              width: `${pct}%`,
              background: met ? "#6ee7b7" : "#f0db8f",
            }} />
          </div>
          <div style={styles.targetStats}>
            <span style={{ color: met ? "#6ee7b7" : "#f0db8f", fontWeight: "600" }}>
              {pct}% of goal
            </span>
            <span style={{ color: met ? "#6ee7b7" : "#fc814a" }}>
              {met
                ? `✓ Exceeds target by ₹${Math.round(diff).toLocaleString()}`
                : `✗ Short by ₹${Math.round(diff).toLocaleString()}`}
            </span>
          </div>
        </div>
      );
    })()}
  </div>
</div>

{/* ── PROFIT MARGIN ── */}
{marginData?.has_cost_data && (
  <div style={styles.marginCard}>
    <div style={styles.chartTag}>PROFIT MARGIN</div>
    <div style={styles.chartTitle}>Revenue vs Cost vs Profit</div>
    <div style={styles.marginKpis}>
      {[
        { label: "TOTAL PROFIT",  value: `₹${(marginData.total_profit/1000).toFixed(1)}K`,  color: "#6ee7b7" },
        { label: "TOTAL COST",    value: `₹${(marginData.total_cost/1000).toFixed(1)}K`,    color: "#fc814a" },
        { label: "AVG MARGIN",    value: `${marginData.avg_margin}%`,                        color: "#f0db8f" },
        { label: "BEST MONTH",    value: marginData.best_margin_month,                       color: "#93c5fd" },
      ].map((k) => (
        <div key={k.label} style={styles.marginKpi}>
          <div style={styles.kpiLabel}>{k.label}</div>
          <div style={{ ...styles.kpiValue, color: k.color }}>{k.value}</div>
        </div>
      ))}
    </div>
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={marginData.monthly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="1 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
        <XAxis dataKey="month" tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} />
        <YAxis tick={{ fill: "#94a3b8", fontSize: 10, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="revenue" fill="rgba(240,219,143,0.4)" radius={[3,3,0,0]} name="Revenue" />
        <Bar dataKey="cost"    fill="rgba(252,129,74,0.4)"  radius={[3,3,0,0]} name="Cost" />
        <Bar dataKey="profit"  fill="rgba(110,231,183,0.6)" radius={[3,3,0,0]} name="Profit" />
      </BarChart>
    </ResponsiveContainer>
  </div>
)}

{!marginData?.has_cost_data && (
  <div style={styles.marginNoData}>
    <span style={{ fontSize: "18px" }}>◈</span>
    No cost data in this dataset — add a <code>cost</code> column to your CSV to enable profit tracking.
  </div>
)}
 
              {/* Predictions Table */}
              <div style={styles.tableCard}>
                <div style={styles.chartTag}>MONTHLY BREAKDOWN</div>
                <div style={styles.chartTitle}>12-Month Prediction Table</div>
                <table style={styles.table}>
                  <thead>
                    <tr>
                      <th style={styles.th}>#</th>
                      <th style={styles.th}>MONTH</th>
                      <th style={styles.th}>PREDICTED REVENUE</th>
                      <th style={styles.th}>VS AVG</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.predictions?.map((p, i) => {
                      const vsAvg = ((p.predicted_revenue - avgMonthly) / avgMonthly * 100).toFixed(1);
                      const isAbove = p.predicted_revenue >= avgMonthly;
                      return (
                        <tr key={p.month} className="fc-tr">
                          <td style={styles.td}>{String(i + 1).padStart(2, "0")}</td>
                          <td style={styles.td}>{p.month}</td>
                          <td style={{ ...styles.td, color: "#f0db8f", fontWeight: "500" }}>
                            ₹ {Number(p.predicted_revenue).toLocaleString()}
                          </td>
                          <td style={{ ...styles.td, color: isAbove ? "#6ee7b7" : "#fc814a" }}>
                            {isAbove ? "+" : ""}{vsAvg}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
 
          {/* Empty State */}
          {!data && !loading && selectedId && (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>◈</div>
              <div style={styles.emptyTitle}>No forecast generated yet</div>
              <div style={styles.emptyText}>Select a dataset and click Run Forecast to generate predictions.</div>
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
  pageTag: { fontSize: "10px", color: "#2d3748", letterSpacing: "2px", marginBottom: "6px" },
  title:   { fontFamily: "'Syne', sans-serif", fontSize: "32px", fontWeight: "800", color: "#f1f5f9", letterSpacing: "-0.8px" },
 
  controlsCard: {
    background: "#0d1220",
    border: "1px solid rgba(255,255,255,0.05)",
    borderRadius: "10px",
    padding: "24px",
    marginBottom: "24px",
  },
  controlsRow: { display: "flex", alignItems: "flex-end", gap: "16px" },
  field:       { display: "flex", flexDirection: "column", gap: "8px" },
  fieldLabel:  { fontSize: "10px", color: "#2d3748", letterSpacing: "1.5px" },
 
  modelBadge: {
    display: "inline-flex", alignItems: "center", gap: "8px",
    marginTop: "14px",
    fontSize: "11px", color: "#4a5568",
    background: "rgba(255,255,255,0.02)",
    border: "1px solid rgba(255,255,255,0.05)",
    borderRadius: "4px", padding: "6px 12px",
    fontFamily: "'DM Mono', monospace",
    letterSpacing: "0.5px",
  },
  modelDot: {
    width: "6px", height: "6px", borderRadius: "50%",
    background: "#6ee7b7",
    boxShadow: "0 0 6px rgba(110,231,183,0.5)",
    display: "inline-block", flexShrink: 0,
  },
 
  error:      { display: "flex", alignItems: "center", gap: "8px", color: "#fc814a", fontSize: "12px", background: "rgba(252,129,74,0.06)", border: "1px solid rgba(252,129,74,0.12)", borderRadius: "6px", padding: "10px 14px", marginBottom: "20px" },
  errorDot:   { fontSize: "8px" },
  loading:    { display: "flex", alignItems: "center", gap: "10px", color: "#2d3748", fontSize: "13px", padding: "40px 0" },
  loadingDot: { width: "6px", height: "6px", borderRadius: "50%", background: "#f0db8f", display: "inline-block" },
 
  kpiGrid: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "20px" },
  kpiCard: {
    background: "#0d1220",
    border: "1px solid rgba(255,255,255,0.05)",
    borderRadius: "10px",
    padding: "20px 22px",
    cursor: "default",
  },
  kpiLabel: { fontSize: "10px", color: "#2d3748", letterSpacing: "1.5px", marginBottom: "10px" },
  kpiValue: { fontFamily: "'Syne', sans-serif", fontSize: "22px", fontWeight: "700", letterSpacing: "-0.3px" },
 
  chartCard: {
    background: "#0d1220",
    border: "1px solid rgba(255,255,255,0.05)",
    borderRadius: "10px",
    padding: "24px",
    marginBottom: "20px",
  },
  chartHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "24px" },
  chartTag:    { fontSize: "10px", color: "#2d3748", letterSpacing: "1.5px", marginBottom: "4px" },
  chartTitle:  { fontFamily: "'Syne', sans-serif", fontSize: "16px", fontWeight: "600", color: "#f1f5f9", marginBottom: "16px" },
 
  legendRow: { display: "flex", gap: "16px", alignItems: "center" },
  legendItem: { display: "flex", alignItems: "center", gap: "8px", fontSize: "11px", color: "#4a5568" },
  legendLine: { width: "20px", height: "2px", borderRadius: "1px", display: "inline-block" },
 
  tableCard: {
    background: "#0d1220",
    border: "1px solid rgba(255,255,255,0.05)",
    borderRadius: "10px",
    padding: "24px",
    marginBottom: "20px",
  },
  yearlyCard: {
    background: "#0d1220",
    border: "1px solid rgba(240,219,143,0.1)",
    borderRadius: "10px",
    padding: "24px",
    marginBottom: "20px",
    display: "grid",
    gridTemplateColumns: "1fr 1.6fr",
    gap: "32px",
    alignItems: "center",
  },
  yearlyLeft:     { display: "flex", flexDirection: "column" },
  yearlyTitle:    { fontFamily: "'Syne', sans-serif", fontSize: "16px", fontWeight: "600", color: "#f1f5f9", marginBottom: "10px" },
  yearlyAmount:   { fontFamily: "'Syne', sans-serif", fontSize: "36px", fontWeight: "800", color: "#f0db8f", letterSpacing: "-1px", marginBottom: "8px" },
  yearlySubtitle: { fontSize: "11px", color: "#64748b", lineHeight: 1.6 },
  yearlyRight:    { display: "flex", flexDirection: "column", gap: "12px" },
  quarterRow:     { display: "flex", alignItems: "center", gap: "12px" },
  quarterLabel:   { fontSize: "11px", color: "#64748b", width: "110px", flexShrink: 0, letterSpacing: "0.3px" },
  quarterBarWrap: { flex: 1, height: "5px", background: "rgba(255,255,255,0.05)", borderRadius: "3px", overflow: "hidden" },
  quarterBarFill: { height: "100%", background: "linear-gradient(90deg, #f0db8f, #e8c96a)", borderRadius: "3px", transition: "width 0.8s ease" },
  quarterValue:   { fontSize: "12px", color: "#94a3b8", width: "56px", textAlign: "right", flexShrink: 0 },
  table: { width: "100%", borderCollapse: "collapse", marginTop: "16px" },
  th:    { padding: "10px 16px", textAlign: "left", fontSize: "10px", color: "#2d3748", letterSpacing: "1.5px", borderBottom: "1px solid rgba(255,255,255,0.04)" },
  td:    { padding: "13px 16px", fontSize: "12px", color: "#94a3b8", borderBottom: "1px solid rgba(255,255,255,0.03)" },
 
  emptyState: { textAlign: "center", padding: "100px 20px" },
  emptyIcon:  { fontSize: "36px", color: "#1a2035", marginBottom: "16px" },
  emptyTitle: { fontFamily: "'Syne', sans-serif", fontSize: "18px", fontWeight: "700", color: "#2d3748", marginBottom: "8px" },
  emptyText:  { fontSize: "12px", color: "#1a2035" },
  targetCard:      { background: "var(--bg-card, #0d1220)", border: "1px solid var(--border, rgba(255,255,255,0.05))", borderRadius: "10px", padding: "24px", marginBottom: "20px" },
targetRow:       { display: "flex", flexDirection: "column", gap: "14px" },
targetInputWrap: { display: "flex", alignItems: "center", gap: "8px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "6px", padding: "10px 14px", maxWidth: "320px" },
rupee:           { color: "#94a3b8", fontFamily: "'DM Mono', monospace", fontSize: "14px" },
targetInput:     { background: "transparent", border: "none", outline: "none", color: "#f1f5f9", fontFamily: "'DM Mono', monospace", fontSize: "14px", width: "100%" },
targetResult:    { display: "flex", flexDirection: "column", gap: "8px", maxWidth: "500px" },
targetBarWrap:   { height: "6px", background: "rgba(255,255,255,0.05)", borderRadius: "3px", overflow: "hidden" },
targetBarFill:   { height: "100%", borderRadius: "3px", transition: "width 0.6s ease" },
targetStats:     { display: "flex", justifyContent: "space-between", fontSize: "12px", fontFamily: "'DM Mono', monospace" },
marginCard:      { background: "var(--bg-card, #0d1220)", border: "1px solid rgba(110,231,183,0.1)", borderRadius: "10px", padding: "24px", marginBottom: "20px" },
marginKpis:      { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "16px", marginBottom: "20px" },
marginKpi:       { background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)", borderRadius: "8px", padding: "16px" },
marginNoData:    { background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "10px", padding: "20px 24px", marginBottom: "20px", fontSize: "13px", color: "#64748b", display: "flex", alignItems: "center", gap: "12px" },
};

