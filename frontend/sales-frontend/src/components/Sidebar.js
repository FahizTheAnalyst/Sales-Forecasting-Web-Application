import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
 
const NAV_ITEMS = [
  { to: "/dashboard",       label: "Dashboard"   },
  { to: "/datasets",        label: "Datasets"    },
  { to: "/upload",          label: "Upload CSV"  },
  { to: "/forecast",        label: "Forecast"    },
  { to: "/product-forecast",label: "By Product"  },
];
 
const ADMIN_ITEMS = [
  { to: "/admin", label: "Admin Panel" },
];
 
export default function Sidebar() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
 
  const handleLogout = () => { logout(); navigate("/"); };
 
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&display=swap');
 
        .sidebar-nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 11px 16px;
          border-radius: 6px;
          color: var(--text-muted);
          text-decoration: none;
          font-size: 13px;
          font-weight: 500;
          font-family: 'DM Mono', monospace;
          transition: all 0.2s ease;
          border: 1px solid transparent;
          letter-spacing: 0.3px;
        }
        .sidebar-nav-item:hover {
          color: var(--text-primary);
          background: var(--accent-dim);
          border-color: var(--border);
        }
        .sidebar-nav-item.active {
          color: var(--accent);
          background: var(--accent-dim);
          border-color: var(--border-accent);
        }
        .sidebar-nav-item.active .nav-dot {
          background: var(--accent);
          box-shadow: 0 0 8px rgba(240,219,143,0.4);
        }
        .nav-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--border);
          flex-shrink: 0;
          transition: all 0.2s;
        }
        .logout-btn:hover {
          background: rgba(252,129,74,0.08) !important;
          border-color: rgba(252,129,74,0.2) !important;
          color: var(--red) !important;
        }
        .theme-toggle {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: calc(100% - 24px);
          margin: 0 12px;
          padding: 10px 14px;
          background: var(--accent-dim);
          border: 1px solid var(--border-accent);
          border-radius: 6px;
          cursor: pointer;
          transition: all 0.2s;
        }
        .theme-toggle:hover { opacity: 0.85; }
        .toggle-track {
          width: 32px;
          height: 18px;
          border-radius: 9px;
          background: var(--border);
          position: relative;
          transition: background 0.3s;
          flex-shrink: 0;
        }
        .toggle-track.on { background: var(--accent); }
        .toggle-thumb {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: #fff;
          position: absolute;
          top: 3px;
          left: 3px;
          transition: transform 0.3s;
        }
        .toggle-thumb.on { transform: translateX(14px); background: #0a0e1a; }
      `}</style>
 
      <aside style={{
        width: "220px",
        minHeight: "100vh",
        background: "var(--sidebar-bg)",
        display: "flex",
        flexDirection: "column",
        position: "fixed",
        top: 0,
        left: 0,
        zIndex: 100,
        borderRight: "1px solid var(--border)",
        transition: "background 0.3s",
      }}>
 
        {/* Logo */}
        <div style={styles.logoArea}>
          <div style={styles.logoMark}>
            <span style={styles.logoSymbol}>◈</span>
          </div>
          <div>
            <div style={styles.logoText}>SalesCast</div>
            <div style={{ ...styles.logoTagline, color: "var(--text-muted)" }}>Analytics Platform</div>
          </div>
        </div>
 
        <div style={{ height: "1px", background: "var(--border)", margin: "0 20px" }} />
 
        {/* User Card */}
        <div style={styles.userCard}>
          <div style={styles.avatarRing}>
            <div style={styles.avatar}>{user?.name?.charAt(0).toUpperCase()}</div>
          </div>
          <div style={{ overflow: "hidden" }}>
            <div style={{ ...styles.userName, color: "var(--text-primary)" }}>{user?.name}</div>
            <div style={{ ...styles.userRole, color: "var(--text-muted)" }}>
              <span style={styles.roleDot} />
              {user?.role?.toUpperCase()}
            </div>
          </div>
        </div>
 
        <div style={{ height: "1px", background: "var(--border)", margin: "0 20px" }} />
 
        {/* Navigation */}
        <nav style={styles.nav}>
          <div style={{ ...styles.navLabel, color: "var(--text-muted)" }}>NAVIGATION</div>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `sidebar-nav-item${isActive ? " active" : ""}`}
            >
              <span className="nav-dot" />
              <span>{item.label}</span>
            </NavLink>
          ))}
 
          {user?.role === "admin" && (
            <>
              <div style={{ ...styles.navLabel, color: "var(--text-muted)", marginTop: "20px" }}>ADMIN</div>
              {ADMIN_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => `sidebar-nav-item${isActive ? " active" : ""}`}
                >
                  <span className="nav-dot" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </>
          )}
        </nav>
 
        {/* Bottom */}
        <div style={{ padding: "0 0 16px" }}>
          <div style={{ height: "1px", background: "var(--border)", margin: "0 20px 12px" }} />
 
          {/* Theme Toggle */}
          <button className="theme-toggle" onClick={toggleTheme}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "13px" }}>{isDark ? "🌙" : "☀️"}</span>
              <span style={{ fontFamily: "'DM Mono', monospace", fontSize: "11px", color: "var(--accent)", letterSpacing: "0.5px" }}>
                {isDark ? "DARK MODE" : "LIGHT MODE"}
              </span>
            </div>
            <div className={`toggle-track${isDark ? " on" : ""}`}>
              <div className={`toggle-thumb${isDark ? " on" : ""}`} />
            </div>
          </button>
 
          {/* Sign Out */}
          <button
            className="logout-btn"
            onClick={handleLogout}
            style={{
              display: "flex", alignItems: "center", gap: "10px",
              width: "calc(100% - 24px)", margin: "8px 12px 0",
              padding: "10px 16px",
              background: "transparent",
              border: "1px solid var(--border)",
              borderRadius: "6px",
              color: "var(--text-muted)",
              cursor: "pointer",
              fontSize: "13px",
              fontFamily: "'DM Mono', monospace",
              fontWeight: "500",
              letterSpacing: "0.3px",
              transition: "all 0.2s",
              textAlign: "left",
            }}
          >
            <span style={{ fontSize: "14px" }}>⏻</span>
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
 
const styles = {
  logoArea:    { display: "flex", alignItems: "center", gap: "12px", padding: "24px 20px 20px" },
  logoMark:    { width: "36px", height: "36px", borderRadius: "8px", background: "linear-gradient(135deg, #f0db8f 0%, #e8c96a 100%)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 4px 12px rgba(240,219,143,0.25)" },
  logoSymbol:  { fontSize: "18px", color: "#0a0e1a", fontWeight: "700" },
  logoText:    { fontFamily: "'Syne', sans-serif", fontSize: "16px", fontWeight: "800", color: "var(--text-primary)", letterSpacing: "-0.3px" },
  logoTagline: { fontFamily: "'DM Mono', monospace", fontSize: "9px", letterSpacing: "1.5px", textTransform: "uppercase", marginTop: "1px" },
  userCard:    { display: "flex", alignItems: "center", gap: "10px", padding: "16px 20px" },
  avatarRing:  { padding: "2px", borderRadius: "50%", background: "linear-gradient(135deg, #f0db8f, #e8c96a)", flexShrink: 0 },
  avatar:      { width: "32px", height: "32px", borderRadius: "50%", background: "var(--sidebar-bg)", display: "flex", alignItems: "center", justifyContent: "center", color: "#f0db8f", fontFamily: "'Syne', sans-serif", fontWeight: "700", fontSize: "14px" },
  userName:    { fontFamily: "'Syne', sans-serif", fontSize: "13px", fontWeight: "600", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  userRole:    { display: "flex", alignItems: "center", gap: "5px", fontFamily: "'DM Mono', monospace", fontSize: "9px", letterSpacing: "1px", marginTop: "2px" },
  roleDot:     { width: "4px", height: "4px", borderRadius: "50%", background: "#f0db8f", flexShrink: 0 },
  nav:         { flex: 1, padding: "16px 12px 8px", display: "flex", flexDirection: "column", gap: "2px" },
  navLabel:    { fontFamily: "'DM Mono', monospace", fontSize: "9px", letterSpacing: "1.5px", padding: "0 4px", marginBottom: "6px", marginTop: "4px" },
};