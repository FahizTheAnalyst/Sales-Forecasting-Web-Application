import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  CartesianGrid, ResponsiveContainer, BarChart, Bar, Cell
} from "recharts";
import Layout from "../components/Layout";
import API from "../services/api";
 
const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{ background: "#0d1220", border: "1px solid rgba(240,219,143,0.15)", borderRadius: "6px", padding: "10px 14px", fontFamily: "'DM Mono', monospace", fontSize: "12px" }}>
        <div style={{ color: "#64748b", marginBottom: "4px" }}>{label}</div>
        <div style={{ color: "#f0db8f" }}>₹ {Number(payload[0]?.value || 0).toLocaleString()}</div>
      </div>
    );
  }
  return null;
};
 
export default function Dashboard() {
  const [datasets,    setDatasets]    = useState([]);
  const [selectedId,  setSelectedId]  = useState(null);
  const [summary,     setSummary]     = useState(null);
  const [seasonality, setSeasonality] = useState(null);
  const [loading,     setLoading]     = useState(false);
  const [error,       setError]       = useState("");
  const navigate = useNavigate();
 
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
    setSummary(null);
    setSeasonality(null);
    Promise.all([
      API.get(`/analysis/summary/${selectedId}`),
      API.get(`/analysis/seasonality/${selectedId}`),
    ])
      .then(([sumRes, seaRes]) => {
        setSummary(sumRes.data);
        setSeasonality(seaRes.data);
      })
      .catch(() => setError("Failed to load analysis."))
      .finally(() => setLoading(false));
  }, [selectedId]);
 
  const kpis = summary ? [
    { label: "TOTAL REVENUE", value: `₹${(summary.total_revenue / 1000).toFixed(1)}K` },
    { label: "AVG MONTHLY",   value: `₹${(summary.avg_monthly   / 1000).toFixed(1)}K` },
    { label: "BEST MONTH",    value: summary.best_month || "—" },
    { label: "DATA POINTS",   value: summary.total_records?.toLocaleString() },
  ] : [];
 
  const maxSeasonalRevenue = seasonality
    ? Math.max(...(seasonality.seasonality || []).map((s) => s.avg_revenue))
    : 0;
  const minSeasonalRevenue = seasonality
    ? Math.min(...(seasonality.seasonality || []).map((s) => s.avg_revenue))
    : 0;
  const maxYearlyRevenue = seasonality?.yearly?.length
    ? Math.max(...seasonality.yearly.map((y) => y.total_revenue))
    : 1;
 
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&display=swap');
        .ds-select { background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.08); border-radius: 6px; color: #e2e8f0; font-family: 'DM Mono', monospace; font-size: 12px; padding: 8px 14px; outline: none; cursor: pointer; min-width: 220px; }
        .ds-select option { background: #0d1220; }
        .ds-select:focus { border-color: rgba(240,219,143,0.3); }
        .kpi-card { transition: transform 0.2s, border-color 0.2s; }
        .kpi-card:hover { transform: translateY(-2px); border-color: rgba(240,219,143,0.15) !important; }
        .forecast-btn { padding: 9px 20px; background: rgba(240,219,143,0.08); border: 1px solid rgba(240,219,143,0.2); border-radius: 6px; color: #f0db8f; font-family: 'DM Mono', monospace; font-size: 12px; font-weight: 500; cursor: pointer; letter-spacing: 0.5px; transition: all 0.2s; }
        .forecast-btn:hover { background: rgba(240,219,143,0.12); }
      `}</style>
 
      <Layout>
        <div style={styles.page}>
 
          {/* Header */}
          <div style={styles.header}>
            <div>
              <div style={styles.pageTag}>ANALYTICS</div>
              <h1 style={styles.title}>Sales Dashboard</h1>
            </div>
            <div style={styles.headerRight}>
              {datasets.length > 0 && (
                <select className="ds-select" value={selectedId || ""} onChange={(e) => setSelectedId(Number(e.target.value))}>
                  {datasets.map((d) => (
                    <option key={d.id} value={d.id} style={{ background: "#0d1220" }}>
                      {d.dataset_name} ({d.row_count} rows)
                    </option>
                  ))}
                </select>
              )}
              <button className="forecast-btn" onClick={() => navigate("/forecast")}>VIEW FORECAST →</button>
            </div>
          </div>
 
          {!loading && datasets.length === 0 && (
            <div style={styles.emptyState}>
              <div style={styles.emptyIcon}>◈</div>
              <p style={styles.emptyTitle}>No datasets yet</p>
              <p style={styles.emptyText}>Upload a CSV file to start analyzing your sales data.</p>
              <button style={styles.uploadBtn} onClick={() => navigate("/upload")}>UPLOAD CSV →</button>
            </div>
          )}
 
          {error   && <div style={styles.error}>{error}</div>}
          {loading && <div style={styles.loading}><div style={styles.loadingDot} />Loading analytics...</div>}
 
          {summary && !loading && (
            <>
              {/* KPI Grid */}
              <div style={styles.kpiGrid}>
                {kpis.map((k) => (
                  <div key={k.label} className="kpi-card" style={styles.kpiCard}>
                    <div style={styles.kpiLabel}>{k.label}</div>
                    <div style={styles.kpiValue}>{k.value}</div>
                  </div>
                ))}
              </div>
 
              {/* Best / Worst Day */}
              <div style={styles.dayGrid}>
                <div style={styles.dayCard}>
                  <div style={styles.dayLabel}>BEST SALES DAY</div>
                  <div style={styles.dayDate}>{summary.best_day?.date}</div>
                  <div style={styles.dayRevenue}>₹ {summary.best_day?.revenue?.toLocaleString()}</div>
                  <div style={styles.dayBar}><div style={{ ...styles.dayBarFill, background: "#6ee7b7", width: "100%" }} /></div>
                </div>
                <div style={styles.dayCard}>
                  <div style={styles.dayLabel}>WORST SALES DAY</div>
                  <div style={styles.dayDate}>{summary.worst_day?.date}</div>
                  <div style={styles.dayRevenue}>₹ {summary.worst_day?.revenue?.toLocaleString()}</div>
                  <div style={styles.dayBar}><div style={{ ...styles.dayBarFill, background: "#fc814a", width: `${(summary.worst_day?.revenue / summary.best_day?.revenue) * 100}%` }} /></div>
                </div>
              </div>
 
              {/* Monthly Revenue */}
              <div style={styles.chartCard}>
                <div style={styles.chartTag}>TIME SERIES</div>
                <div style={styles.chartTitle}>Monthly Revenue</div>
                <ResponsiveContainer width="100%" height={280}>
                  <LineChart data={summary.monthly_sales} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="1 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
                    <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 11, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: "#64748b", fontSize: 11, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} />
                    <Tooltip content={<CustomTooltip />} />
                    <Line type="monotone" dataKey="revenue" stroke="#f0db8f" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: "#f0db8f", strokeWidth: 0 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
 
              {/* Growth Rate */}
              {summary.growth_rate?.length > 0 && (
                <div style={styles.chartCard}>
                  <div style={styles.chartTag}>PERFORMANCE</div>
                  <div style={styles.chartTitle}>Month-over-Month Growth Rate</div>
                  <ResponsiveContainer width="100%" height={240}>
                    <BarChart data={summary.growth_rate} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="1 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
                      <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 11, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: "#64748b", fontSize: 11, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} unit="%" />
                      <Tooltip content={<CustomTooltip />} />
                      <Bar dataKey="growth_rate" fill="rgba(110,231,183,0.5)" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
 
              {/* ── SEASONALITY SECTION ── */}
              {seasonality?.seasonality?.length > 0 && (
                <>
                  {/* Section divider */}
                  <div style={styles.sectionDivider}>
                    <div style={styles.sectionLine} />
                    <div style={styles.sectionLabel}>SEASONALITY ANALYSIS</div>
                    <div style={styles.sectionLine} />
                  </div>
 
                  {/* Peak / Low / Yearly callout row */}
                  <div style={styles.seasonCalloutGrid}>
 
                    {/* Peak month */}
                    <div style={{ ...styles.seasonCallout, borderColor: "rgba(240,219,143,0.12)" }}>
                      <div style={styles.seasonCalloutTag}>PEAK SEASON</div>
                      <div style={styles.seasonCalloutMonth}>{seasonality.peak_month}</div>
                      <div style={styles.seasonCalloutRevenue}>
                        ₹ {seasonality.peak_revenue?.toLocaleString()} avg/month
                      </div>
                      <div style={styles.seasonBadge}>
                        <span style={{ ...styles.seasonDot, background: "#f0db8f", boxShadow: "0 0 6px rgba(240,219,143,0.4)" }} />
                        Highest avg revenue
                      </div>
                    </div>
 
                    {/* Low month */}
                    <div style={{ ...styles.seasonCallout, borderColor: "rgba(252,129,74,0.1)" }}>
                      <div style={styles.seasonCalloutTag}>LOW SEASON</div>
                      <div style={styles.seasonCalloutMonth}>{seasonality.low_month}</div>
                      <div style={styles.seasonCalloutRevenue}>
                        ₹ {seasonality.low_revenue?.toLocaleString()} avg/month
                      </div>
                      <div style={styles.seasonBadge}>
                        <span style={{ ...styles.seasonDot, background: "#fc814a", boxShadow: "0 0 6px rgba(252,129,74,0.4)" }} />
                        Lowest avg revenue
                      </div>
                    </div>
 
                    {/* Yearly totals */}
                    {seasonality.yearly?.length > 0 && (
                      <div style={styles.seasonCallout}>
                        <div style={styles.seasonCalloutTag}>YEARLY TOTALS</div>
                        <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "12px" }}>
                          {seasonality.yearly.map((y) => (
                            <div key={y.year} style={styles.yearRow}>
                              <span style={styles.yearLabel}>{y.year}</span>
                              <div style={styles.yearBarWrap}>
                                <div style={{ ...styles.yearBarFill, width: `${(y.total_revenue / maxYearlyRevenue) * 100}%` }} />
                              </div>
                              <span style={styles.yearValue}>₹{(y.total_revenue / 1000).toFixed(0)}K</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
 
                  {/* Seasonality bar chart */}
                  <div style={styles.chartCard}>
                    <div style={styles.chartTag}>SEASONALITY PATTERN</div>
                    <div style={styles.chartTitle}>Average Revenue by Calendar Month</div>
                    <div style={styles.seasonSubtitle}>
                      Based on all years of data — shows which months consistently perform best
                    </div>
                    <ResponsiveContainer width="100%" height={260}>
                      <BarChart data={seasonality.seasonality} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="1 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
                        <XAxis dataKey="month" tick={{ fill: "#64748b", fontSize: 11, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#64748b", fontSize: 11, fontFamily: "DM Mono" }} axisLine={false} tickLine={false} />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar dataKey="avg_revenue" radius={[4, 4, 0, 0]} name="Avg Revenue">
                          {seasonality.seasonality.map((entry, i) => (
                            <Cell
                              key={i}
                              fill={
                                entry.avg_revenue === maxSeasonalRevenue
                                  ? "#f0db8f"
                                  : entry.avg_revenue === minSeasonalRevenue
                                  ? "rgba(252,129,74,0.55)"
                                  : "rgba(240,219,143,0.22)"
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
 
                    <div style={styles.seasonLegend}>
                      {[
                        { color: "#f0db8f",                    label: "Peak month" },
                        { color: "rgba(252,129,74,0.55)",      label: "Low month" },
                        { color: "rgba(240,219,143,0.22)",     label: "Other months" },
                      ].map((l) => (
                        <span key={l.label} style={styles.legendItem}>
                          <span style={{ width: "10px", height: "10px", borderRadius: "2px", background: l.color, display: "inline-block" }} />
                          {l.label}
                        </span>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </Layout>
    </>
  );
}
 
const styles = {
  page:        { fontFamily: "'DM Mono', monospace", maxWidth: "1100px" },
  header:      { display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "40px" },
  pageTag:     { fontSize: "11px", color: "#64748b", letterSpacing: "2px", marginBottom: "6px" },
  title:       { fontFamily: "'Syne', sans-serif", fontSize: "32px", fontWeight: "800", color: "#f1f5f9", letterSpacing: "-0.8px" },
  headerRight: { display: "flex", alignItems: "center", gap: "12px" },
 
  emptyState:  { textAlign: "center", padding: "100px 20px" },
  emptyIcon:   { fontSize: "40px", color: "#1a2035", marginBottom: "16px" },
  emptyTitle:  { fontFamily: "'Syne', sans-serif", fontSize: "20px", fontWeight: "700", color: "#64748b", marginBottom: "8px" },
  emptyText:   { fontSize: "13px", color: "#64748b", marginBottom: "24px" },
  uploadBtn:   { padding: "10px 24px", background: "rgba(240,219,143,0.08)", border: "1px solid rgba(240,219,143,0.2)", borderRadius: "6px", color: "#f0db8f", fontFamily: "'DM Mono', monospace", fontSize: "12px", cursor: "pointer" },
 
  error:       { color: "#fc814a", fontSize: "13px", padding: "12px 0" },
  loading:     { display: "flex", alignItems: "center", gap: "10px", color: "#64748b", fontSize: "13px", padding: "40px 0" },
  loadingDot:  { width: "6px", height: "6px", borderRadius: "50%", background: "#f0db8f" },
 
  kpiGrid:  { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "20px" },
  kpiCard:  { background: "#0d1220", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "10px", padding: "22px 20px", cursor: "default" },
  kpiLabel: { fontSize: "11px", color: "#64748b", letterSpacing: "1.5px", marginBottom: "12px" },
  kpiValue: { fontFamily: "'Syne', sans-serif", fontSize: "26px", fontWeight: "700", color: "#f1f5f9", letterSpacing: "-0.5px" },
 
  dayGrid:    { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" },
  dayCard:    { background: "#0d1220", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "10px", padding: "20px" },
  dayLabel:   { fontSize: "11px", color: "#64748b", letterSpacing: "1.5px", marginBottom: "10px" },
  dayDate:    { fontFamily: "'Syne', sans-serif", fontSize: "15px", fontWeight: "600", color: "#94a3b8", marginBottom: "4px" },
  dayRevenue: { fontFamily: "'Syne', sans-serif", fontSize: "22px", fontWeight: "700", color: "#f1f5f9", marginBottom: "12px" },
  dayBar:     { height: "3px", background: "rgba(255,255,255,0.05)", borderRadius: "2px", overflow: "hidden" },
  dayBarFill: { height: "100%", borderRadius: "2px", transition: "width 1s ease" },
 
  chartCard:  { background: "#0d1220", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "10px", padding: "24px", marginBottom: "20px" },
  chartTag:   { fontSize: "11px", color: "#64748b", letterSpacing: "1.5px", marginBottom: "4px" },
  chartTitle: { fontFamily: "'Syne', sans-serif", fontSize: "16px", fontWeight: "600", color: "#f1f5f9", marginBottom: "20px" },
 
  // Section divider
  sectionDivider: { display: "flex", alignItems: "center", gap: "16px", margin: "32px 0 20px" },
  sectionLine:    { flex: 1, height: "1px", background: "rgba(255,255,255,0.05)" },
  sectionLabel:   { fontSize: "11px", color: "#64748b", letterSpacing: "2px", whiteSpace: "nowrap" },
 
  // Seasonality
  seasonCalloutGrid:    { display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px", marginBottom: "20px" },
  seasonCallout:        { background: "#0d1220", border: "1px solid rgba(255,255,255,0.05)", borderRadius: "10px", padding: "20px" },
  seasonCalloutTag:     { fontSize: "11px", color: "#64748b", letterSpacing: "1.5px", marginBottom: "10px" },
  seasonCalloutMonth:   { fontFamily: "'Syne', sans-serif", fontSize: "30px", fontWeight: "800", color: "#f1f5f9", marginBottom: "4px" },
  seasonCalloutRevenue: { fontSize: "12px", color: "#94a3b8", marginBottom: "12px" },
  seasonBadge:          { display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", color: "#94a3b8"},
  seasonDot:            { width: "6px", height: "6px", borderRadius: "50%", display: "inline-block", flexShrink: 0 },
 
  yearRow:     { display: "flex", alignItems: "center", gap: "10px" },
  yearLabel:   { fontSize: "12px", color: "#64748b", width: "36px", flexShrink: 0 },
  yearBarWrap: { flex: 1, height: "4px", background: "rgba(255,255,255,0.05)", borderRadius: "2px", overflow: "hidden" },
  yearBarFill: { height: "100%", background: "linear-gradient(90deg, #f0db8f, #e8c96a)", borderRadius: "2px", transition: "width 0.8s ease" },
  yearValue:   { fontSize: "12px", color: "#94a3b8", width: "48px", textAlign: "right", flexShrink: 0 },
 
  seasonSubtitle: { fontSize: "12px", color: "#64748b", marginTop: "-14px", marginBottom: "20px" },
  seasonLegend:   { display: "flex", gap: "20px", marginTop: "14px" },
  legendItem:     { display: "flex", alignItems: "center", gap: "6px", fontSize: "11px", color: "#94a3b8"},
};