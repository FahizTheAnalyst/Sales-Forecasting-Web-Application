import Sidebar from "./Sidebar";
 
export default function Layout({ children }) {
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #080c18; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #0a0e1a; }
        ::-webkit-scrollbar-thumb { background: #1a2035; border-radius: 3px; }
      `}</style>
      <div style={{ display: "flex", minHeight: "100vh", background: "#080c18" }}>
        <Sidebar />
        <main style={{
          marginLeft: "220px",
          flex: 1,
          padding: "40px 48px",
          overflowY: "auto",
          minHeight: "100vh",
        }}>
          {children}
        </main>
      </div>
    </>
  );
}