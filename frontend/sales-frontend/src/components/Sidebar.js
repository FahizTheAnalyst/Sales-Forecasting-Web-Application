import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

 
const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard",       icon: "▪", sub: "Overview & KPIs" },
  { to: "/datasets",  label: "Datasets",         icon: "▪", sub: "Manage data" },
  { to: "/upload",    label: "Upload CSV",        icon: "▪", sub: "Import sales data" },
  { to: "/forecast",  label: "Forecast",          icon: "▪", sub: "Predictions" },
  { to: "/product-forecast", label: "By Product", icon: "▪", sub: "Category analysis" },
];
 
const ADMIN_ITEMS = [
  { to: "/admin", label: "Admin Panel", icon: "▪", sub: "System control" },
];
 
export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
 
  const handleLogout = () => {
    logout();
    navigate("/");
  };
 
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
          color: #78808d;
          text-decoration: none;
          font-size: 15px;
          font-weight: 500;
          font-family: 'DM Mono', monospace;
          transition: all 0.2s ease;
          border: 1px solid transparent;
          position: relative;
          letter-spacing: 0.3px;
        }
        .sidebar-nav-item:hover {
          color: #e2e8f0;
          background: rgba(226,232,240,0.05);
          border-color: rgba(226,232,240,0.08);
        }
        .sidebar-nav-item.active {
          color: #f0db8f;
          background: rgba(240,219,143,0.06);
          border-color: rgba(240,219,143,0.15);
        }
        .sidebar-nav-item.active .nav-dot {
          background: #f0db8f;
          box-shadow: 0 0 8px rgba(240,219,143,0.5);
        }
        .nav-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #2d3748;
          flex-shrink: 0;
          transition: all 0.2s;
        }
        .logout-btn:hover {
          background: rgba(252,129,74,0.08) !important;
          border-color: rgba(252,129,74,0.2) !important;
          color: #fc814a !important;
        }
      `}</style>
 
      <aside style={styles.sidebar}>
        {/* Logo */}
        <div style={styles.logoArea}>
          <div style={styles.logoMark}>
            <div style={styles.logoInner}>
              <span style={styles.logoSymbol}>◈</span>
            </div>
          </div>
          <div>
            <div style={styles.logoText}>SalesCast</div>
            <div style={styles.logoTagline}>Analytics Platform</div>
          </div>
        </div>
 
        {/* Divider */}
        <div style={styles.divider} />
 
        {/* User Card */}
        <div style={styles.userCard}>
          <div style={styles.avatarRing}>
            <div style={styles.avatar}>
              {user?.name?.charAt(0).toUpperCase()}
            </div>
          </div>
          <div style={styles.userInfo}>
            <div style={styles.userName}>{user?.name}</div>
            <div style={styles.userRole}>
              <span style={styles.roleDot} />
              {user?.role?.toUpperCase()}
            </div>
          </div>
        </div>
 
        <div style={styles.divider} />
 
        {/* Navigation */}
        <nav style={styles.nav}>
          <div style={styles.navLabel}>NAVIGATION</div>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `sidebar-nav-item${isActive ? " active" : ""}`
              }
            >
              <span className="nav-dot" />
              <span>{item.label}</span>
            </NavLink>
          ))}
 
          {user?.role === "admin" && (
            <>
              <div style={{ ...styles.navLabel, marginTop: "20px" }}>ADMIN</div>
              {ADMIN_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `sidebar-nav-item${isActive ? " active" : ""}`
                  }
                >
                  <span className="nav-dot" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </>
          )}
        </nav>
 
        {/* Bottom */}
        <div style={styles.bottom}>
          <div style={styles.divider} />
          <button
            className="logout-btn"
            onClick={handleLogout}
            style={styles.logoutBtn}
          >
            <span style={styles.logoutIcon}>⏻</span>
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
}
 
const styles = {
  sidebar: {
    width: "220px",
    minHeight: "100vh",
    background: "#0a0e1a",
    display: "flex",
    flexDirection: "column",
    position: "fixed",
    top: 0,
    left: 0,
    zIndex: 100,
    borderRight: "1px solid rgba(255,255,255,0.05)",
  },
  logoArea: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "24px 20px 20px",
  },
  logoMark: {
    width: "36px",
    height: "36px",
    borderRadius: "8px",
    background: "linear-gradient(135deg, #f0db8f 0%, #e8c96a 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    boxShadow: "0 4px 12px rgba(240,219,143,0.25)",
  },
  logoInner: { display: "flex", alignItems: "center", justifyContent: "center" },
  logoSymbol: { fontSize: "18px", color: "#0a0e1a", fontWeight: "700" },
  logoText: {
    fontFamily: "'Syne', sans-serif",
    fontSize: "16px",
    fontWeight: "800",
    color: "#f1f5f9",
    letterSpacing: "-0.3px",
  },
  logoTagline: {
    fontFamily: "'DM Mono', monospace",
    fontSize: "11px",
    color: "#94a3b8",
    letterSpacing: "0.8px",
    textTransform: "uppercase",
    marginTop: "1px",
  },
  divider: {
    height: "1px",
    background: "rgba(255,255,255,0.04)",
    margin: "0 20px",
  },
  userCard: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "16px 20px",
  },
  avatarRing: {
    padding: "2px",
    borderRadius: "50%",
    background: "linear-gradient(135deg, #f0db8f, #e8c96a)",
    flexShrink: 0,
  },
  avatar: {
    width: "32px",
    height: "32px",
    borderRadius: "50%",
    background: "#0a0e1a",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#f0db8f",
    fontFamily: "'Syne', sans-serif",
    fontWeight: "700",
    fontSize: "14px",
  },
  userInfo: { overflow: "hidden" },
  userName: {
    fontFamily: "'Syne', sans-serif",
    fontSize: "14px",
    fontWeight: "600",
    color: "#e2e8f0",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis",
  },
  userRole: {
    display: "flex",
    alignItems: "center",
    gap: "5px",
    fontFamily: "'DM Mono', monospace",
    fontSize: "13px",
    color: "#656b75",
    letterSpacing: "1px",
    marginTop: "2px",
  },
  roleDot: {
    width: "4px",
    height: "4px",
    borderRadius: "50%",
    background: "#f0db8f",
    flexShrink: 0,
  },
  nav: { flex: 1, padding: "16px 12px 8px", display: "flex", flexDirection: "column", gap: "2px" },
  navLabel: {
    fontFamily: "'DM Mono', monospace",
    fontSize: "13px",
    color: "#94a3b8",
    letterSpacing: "0.8px",
    padding: "0 4px",
    marginBottom: "6px",
    marginTop: "4px",
  },
  bottom: { padding: "0 0 16px" },
  logoutBtn: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
    width: "calc(100% - 24px)",
    margin: "12px 12px 0",
    padding: "10px 16px",
    background: "transparent",
    border: "1px solid rgba(255,255,255,0.06)",
    borderRadius: "6px",
    color: "#6f757f",
    cursor: "pointer",
    fontSize: "17px",
    fontFamily: "'DM Mono', monospace",
    fontWeight: "500",
    letterSpacing: "0.3px",
    transition: "all 0.2s",
    textAlign: "left",
  },
  logoutIcon: { fontSize: "16px" },
};