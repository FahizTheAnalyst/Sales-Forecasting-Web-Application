import { useState } from "react";
 
// ─── Excel Export (uses SheetJS via CDN) ───────────────────────────────────
function exportToExcel(data, datasetName) {
  const XLSX = window.XLSX;
  if (!XLSX) { alert("Excel library not loaded yet, please try again."); return; }
 
  // Sheet 1 — Summary
  const summaryData = [
    ["SalesCast — Forecast Report"],
    ["Dataset", datasetName],
    ["Model Used", data.model_used],
    ["Forecast Horizon", "12 Months"],
    ["Total Forecast Revenue", data.predictions.reduce((s, p) => s + p.predicted_revenue, 0).toFixed(2)],
    ["Avg Monthly Forecast", (data.predictions.reduce((s, p) => s + p.predicted_revenue, 0) / 12).toFixed(2)],
    ["Peak Forecast Month", data.predictions.reduce((a, b) => a.predicted_revenue > b.predicted_revenue ? a : b).month],
    [],
    ["Generated on", new Date().toLocaleDateString()],
  ];
 
  // Sheet 2 — Monthly Predictions
  const predHeaders = ["#", "Month", "Predicted Revenue (₹)", "vs Avg (%)"];
  const avg = data.predictions.reduce((s, p) => s + p.predicted_revenue, 0) / 12;
  const predRows = data.predictions.map((p, i) => [
    i + 1,
    p.month,
    parseFloat(p.predicted_revenue.toFixed(2)),
    parseFloat(((p.predicted_revenue - avg) / avg * 100).toFixed(1)),
  ]);
 
  // Sheet 3 — Historical
  const histHeaders = ["Month", "Actual Revenue (₹)"];
  const histRows = (data.historical || []).map((h) => [h.month, parseFloat(h.actual_revenue.toFixed(2))]);
 
  const wb = XLSX.utils.book_new();
 
  const ws1 = XLSX.utils.aoa_to_sheet(summaryData);
  ws1["!cols"] = [{ wch: 28 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, ws1, "Summary");
 
  const ws2 = XLSX.utils.aoa_to_sheet([predHeaders, ...predRows]);
  ws2["!cols"] = [{ wch: 4 }, { wch: 10 }, { wch: 24 }, { wch: 14 }];
  XLSX.utils.book_append_sheet(wb, ws2, "Forecast");
 
  if (histRows.length > 0) {
    const ws3 = XLSX.utils.aoa_to_sheet([histHeaders, ...histRows]);
    ws3["!cols"] = [{ wch: 10 }, { wch: 22 }];
    XLSX.utils.book_append_sheet(wb, ws3, "Historical");
  }
 
  XLSX.writeFile(wb, `forecast_${datasetName.replace(/[^a-z0-9]/gi, "_")}.xlsx`);
}
 
// ─── PDF Export (uses jsPDF + autoTable via CDN) ───────────────────────────
function exportToPDF(data, datasetName) {
  const { jsPDF } = window.jspdf;
  if (!jsPDF) { alert("PDF library not loaded yet, please try again."); return; }
 
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const totalForecast = data.predictions.reduce((s, p) => s + p.predicted_revenue, 0);
  const avg = totalForecast / 12;
  const peak = data.predictions.reduce((a, b) => a.predicted_revenue > b.predicted_revenue ? a : b);
 
  // ── Header bar ──
  doc.setFillColor(10, 14, 26);
  doc.rect(0, 0, 210, 36, "F");
 
  // Logo symbol area
  doc.setFillColor(240, 219, 143);
  doc.roundedRect(14, 10, 16, 16, 3, 3, "F");
  doc.setTextColor(10, 14, 26);
  doc.setFontSize(14);
  doc.setFont("helvetica", "bold");
  doc.text("SC", 22, 21, { align: "center" });
 
  // Title
  doc.setTextColor(241, 245, 249);
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.text("SalesCast", 36, 18);
  doc.setFontSize(8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(148, 163, 184);
  doc.text("SALES FORECAST REPORT", 36, 25);
 
  // Date top right
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Generated: ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`, 196, 18, { align: "right" });
 
  // ── Dataset & model info ──
  doc.setFillColor(13, 18, 32);
  doc.rect(0, 36, 210, 18, "F");
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(`Dataset: ${datasetName}`, 14, 45);
  doc.setTextColor(110, 231, 183);
  doc.text(`● ${data.model_used}  —  12-month forecast`, 14, 51);
 
  // ── KPI cards row ──
  const kpis = [
    { label: "TOTAL FORECAST",    value: `Rs ${Math.round(totalForecast).toLocaleString("en-IN")}` },
    { label: "AVG MONTHLY",       value: `Rs ${Math.round(avg).toLocaleString("en-IN")}` },
    { label: "PEAK MONTH",        value: peak.month },
    { label: "FORECAST HORIZON",  value: "12 Months" },
  ];
 
  let kx = 14;
  kpis.forEach((k) => {
    doc.setFillColor(13, 18, 32);
    doc.roundedRect(kx, 60, 43, 22, 2, 2, "F");
    doc.setDrawColor(30, 40, 60);
    doc.roundedRect(kx, 60, 43, 22, 2, 2, "S");
 
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(k.label, kx + 4, 67);
 
    doc.setFontSize(11);
    doc.setTextColor(240, 219, 143);
    doc.setFont("helvetica", "bold");
    doc.text(k.value, kx + 4, 76);
    doc.setFont("helvetica", "normal");
    kx += 46;
  });
 
  // ── Quarterly breakdown ──
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text("QUARTERLY BREAKDOWN", 14, 94);
 
  const quarters = [
    { label: "Q1  (Jan–Mar)", value: data.predictions.slice(0, 3).reduce((s, p) => s + p.predicted_revenue, 0) },
    { label: "Q2  (Apr–Jun)", value: data.predictions.slice(3, 6).reduce((s, p) => s + p.predicted_revenue, 0) },
    { label: "Q3  (Jul–Sep)", value: data.predictions.slice(6, 9).reduce((s, p) => s + p.predicted_revenue, 0) },
    { label: "Q4  (Oct–Dec)", value: data.predictions.slice(9, 12).reduce((s, p) => s + p.predicted_revenue, 0) },
  ];
  const maxQ = Math.max(...quarters.map((q) => q.value));
 
  let qy = 99;
  quarters.forEach((q) => {
    const barW = Math.round((q.value / maxQ) * 120);
    doc.setFillColor(30, 40, 60);
    doc.roundedRect(50, qy - 3, 120, 5, 1, 1, "F");
    doc.setFillColor(240, 219, 143);
    doc.roundedRect(50, qy - 3, barW, 5, 1, 1, "F");
 
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.setFont("helvetica", "normal");
    doc.text(q.label, 14, qy + 1);
    doc.setTextColor(241, 245, 249);
    doc.text(`Rs ${Math.round(q.value).toLocaleString("en-IN")}`, 175, qy + 1, { align: "right" });
    qy += 10;
  });
 
  // ── Monthly forecast table ──
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text("12-MONTH PREDICTION TABLE", 14, 146);
 
  const tableRows = data.predictions.map((p, i) => {
    const vsAvg = ((p.predicted_revenue - avg) / avg * 100).toFixed(1);
    return [
      String(i + 1).padStart(2, "0"),
      p.month,
      `Rs ${Math.round(p.predicted_revenue).toLocaleString("en-IN")}`,
      `${vsAvg > 0 ? "+" : ""}${vsAvg}%`,
    ];
  });
 
  doc.autoTable({
    startY: 150,
    head: [["#", "Month", "Predicted Revenue", "vs Avg"]],
    body: tableRows,
    theme: "plain",
    styles: {
      font: "helvetica",
      fontSize: 9,
      cellPadding: { top: 3, right: 4, bottom: 3, left: 4 },
      textColor: [148, 163, 184],
      fillColor: [13, 18, 32],
      lineColor: [20, 30, 50],
      lineWidth: 0.3,
    },
    headStyles: {
      fillColor: [8, 12, 24],
      textColor: [100, 116, 139],
      fontSize: 8,
      fontStyle: "normal",
    },
    alternateRowStyles: { fillColor: [15, 22, 38] },
    columnStyles: {
      0: { cellWidth: 12, halign: "center" },
      1: { cellWidth: 30 },
      2: { cellWidth: 60, textColor: [240, 219, 143] },
      3: { cellWidth: 30, halign: "right" },
    },
    margin: { left: 14, right: 14 },
  });
 
  // ── Footer ──
  const pageH = doc.internal.pageSize.height;
  doc.setFillColor(10, 14, 26);
  doc.rect(0, pageH - 10, 210, 10, "F");
  doc.setFontSize(7);
  doc.setTextColor(50, 60, 80);
  doc.text("Generated by SalesCast  •  Confidential", 105, pageH - 4, { align: "center" });
 
  doc.save(`forecast_${datasetName.replace(/[^a-z0-9]/gi, "_")}.pdf`);
}
 
// ─── Component ─────────────────────────────────────────────────────────────
export default function ExportButton({ data, datasetName }) {
  const [open, setOpen] = useState(false);
  const [exporting, setExporting] = useState(null);
 
  if (!data) return null;
 
  const handleExport = async (type) => {
    setExporting(type);
    setOpen(false);
    // small delay so UI updates before heavy work
    await new Promise((r) => setTimeout(r, 80));
    try {
      if (type === "excel") exportToExcel(data, datasetName || "forecast");
      if (type === "pdf")   exportToPDF(data, datasetName || "forecast");
    } catch (e) {
      alert("Export failed: " + e.message);
    }
    setExporting(null);
  };
 
  return (
    <>
      <style>{`
        .export-dropdown {
          position: absolute;
          top: calc(100% + 8px);
          right: 0;
          background: var(--bg-card, #0d1220);
          border: 1px solid var(--border-accent, rgba(240,219,143,0.2));
          border-radius: 8px;
          overflow: hidden;
          z-index: 200;
          min-width: 170px;
          box-shadow: 0 8px 32px rgba(0,0,0,0.4);
          animation: fadeDown 0.15s ease;
        }
        @keyframes fadeDown {
          from { opacity: 0; transform: translateY(-6px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .export-option {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 11px 16px;
          cursor: pointer;
          font-family: 'DM Mono', monospace;
          font-size: 12px;
          color: var(--text-secondary, #94a3b8);
          border: none;
          background: transparent;
          width: 100%;
          text-align: left;
          transition: background 0.15s;
          letter-spacing: 0.3px;
        }
        .export-option:hover { background: var(--accent-dim, rgba(240,219,143,0.06)); color: var(--accent, #f0db8f); }
        .export-option:not(:last-child) { border-bottom: 1px solid var(--border, rgba(255,255,255,0.05)); }
        .export-trigger {
          padding: 9px 18px;
          background: var(--accent-dim, rgba(240,219,143,0.08));
          border: 1px solid var(--border-accent, rgba(240,219,143,0.2));
          border-radius: 6px;
          color: var(--accent, #f0db8f);
          font-family: 'DM Mono', monospace;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          letter-spacing: 0.5px;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .export-trigger:hover { background: rgba(240,219,143,0.12); }
        .export-trigger:disabled { opacity: 0.5; cursor: not-allowed; }
      `}</style>
 
      {/* Load CDN libraries once */}
      {typeof window.XLSX === "undefined" && (
        <script src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js" />
      )}
 
      <div style={{ position: "relative" }}>
        <button
          className="export-trigger"
          onClick={() => setOpen((v) => !v)}
          disabled={!!exporting}
        >
          <span>⬇</span>
          {exporting ? `EXPORTING ${exporting.toUpperCase()}...` : "EXPORT →"}
        </button>
 
        {open && (
          <>
            {/* Backdrop */}
            <div
              style={{ position: "fixed", inset: 0, zIndex: 199 }}
              onClick={() => setOpen(false)}
            />
            <div className="export-dropdown">
              <button className="export-option" onClick={() => handleExport("excel")}>
                <span style={{ fontSize: "16px" }}>📊</span>
                <div>
                  <div style={{ fontWeight: "500" }}>Export to Excel</div>
                  <div style={{ fontSize: "10px", opacity: 0.6, marginTop: "1px" }}>3 sheets — summary, forecast, history</div>
                </div>
              </button>
              <button className="export-option" onClick={() => handleExport("pdf")}>
                <span style={{ fontSize: "16px" }}>📄</span>
                <div>
                  <div style={{ fontWeight: "500" }}>Export to PDF</div>
                  <div style={{ fontSize: "10px", opacity: 0.6, marginTop: "1px" }}>Styled report with KPIs & table</div>
                </div>
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}