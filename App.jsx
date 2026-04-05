import { useState, useEffect, useCallback } from "react";
import { invoke } from "@tauri-apps/api/tauri";
import { open } from "@tauri-apps/api/shell";

// ─── ícones por extensão ──────────────────────────────────────────────────────
const EXT_ICONS = {
  pdf: "📄", txt: "📝", docx: "📃", doc: "📃",
  jpg: "🖼️", jpeg: "🖼️", png: "🖼️", gif: "🖼️", webp: "🖼️", svg: "🖼️",
  mp3: "🎵", flac: "🎵", ogg: "🎵", wav: "🎵",
  mp4: "🎬", mkv: "🎬", avi: "🎬", webm: "🎬",
  zip: "📦", tar: "📦", gz: "📦", rar: "📦",
  sh: "⚙️", exe: "⚙️", deb: "📦", rpm: "📦",
  yml: "⚙️", yaml: "⚙️", json: "⚙️", toml: "⚙️",
  js: "🟨", jsx: "🟨", ts: "🔷", tsx: "🔷",
  rs: "🦀", py: "🐍", html: "🌐", css: "🎨",
  md: "📝", folder: "📁",
};

const getIcon = (name, isDir) => {
  if (isDir) return "📁";
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  return EXT_ICONS[ext] ?? "📄";
};

const formatSize = (bytes) => {
  if (bytes === null || bytes === undefined) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
};

const formatDate = (ts) => {
  if (!ts) return "—";
  return new Date(ts * 1000).toLocaleDateString("pt-BR");
};

// ─── sidebar fixa ─────────────────────────────────────────────────────────────
const HOME = `/home/${window.__USER__ ?? "usuario"}`;
const SIDEBAR_ITEMS = [
  { label: "Início",      path: HOME,                    icon: "🏠" },
  { label: "Documentos",  path: `${HOME}/Documentos`,    icon: "📄" },
  { label: "Imagens",     path: `${HOME}/Imagens`,       icon: "🖼️" },
  { label: "Músicas",     path: `${HOME}/Músicas`,       icon: "🎵" },
  { label: "Vídeos",      path: `${HOME}/Vídeos`,        icon: "🎬" },
  { label: "Downloads",   path: `${HOME}/Downloads`,     icon: "📥" },
  { label: "Raiz /",      path: "/",                     icon: "🖥️" },
];

// ─── componente principal ─────────────────────────────────────────────────────
export default function App() {
  const [path, setPath]         = useState(HOME);
  const [items, setItems]       = useState([]);
  const [selected, setSelected] = useState(null);
  const [view, setView]         = useState("grid");   // "grid" | "list"
  const [search, setSearch]     = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState(null);
  const [history, setHistory]   = useState([HOME]);
  const [histIdx, setHistIdx]   = useState(0);

  // ── carrega diretório atual ────────────────────────────────────────────────
  const loadDir = useCallback(async (p) => {
    setLoading(true);
    setError(null);
    setSelected(null);
    try {
      // invoke chama a função Rust list_dir
      const result = await invoke("list_dir", { path: p });
      setItems(result);
    } catch (e) {
      setError(String(e));
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadDir(path); }, [path, loadDir]);

  // ── navegação ──────────────────────────────────────────────────────────────
  const navigate = (newPath) => {
    const newHist = [...history.slice(0, histIdx + 1), newPath];
    setHistory(newHist);
    setHistIdx(newHist.length - 1);
    setPath(newPath);
    setSearch("");
  };

  const goBack    = () => { if (histIdx > 0) { setHistIdx(i => i - 1); setPath(history[histIdx - 1]); } };
  const goForward = () => { if (histIdx < history.length - 1) { setHistIdx(i => i + 1); setPath(history[histIdx + 1]); } };
  const goUp      = () => {
    const parts = path.split("/").filter(Boolean);
    if (parts.length > 0) { parts.pop(); navigate("/" + parts.join("/")); }
  };

  const handleDoubleClick = async (item) => {
    if (item.is_dir) {
      navigate(item.path);
    } else {
      try { await open(item.path); } catch (e) { console.error(e); }
    }
  };

  const handleDelete = async () => {
    if (!selected) return;
    const confirmed = await invoke("confirm_delete", { path: selected.path, isDir: selected.is_dir });
    if (confirmed) loadDir(path);
  };

  // ── filtro de busca ────────────────────────────────────────────────────────
  const filtered = items.filter(i => i.name.toLowerCase().includes(search.toLowerCase()));

  // ── breadcrumbs ────────────────────────────────────────────────────────────
  const crumbs = path.split("/").filter(Boolean);

  // ── render ─────────────────────────────────────────────────────────────────
  return (
    <div style={S.root}>
      <style>{CSS}</style>

      {/* Titlebar */}
      <div style={S.titlebar}>
        <div style={{ display:"flex", gap:6 }}>
          {["#ff5f57","#febc2e","#28c840"].map((c,i) => (
            <div key={i} style={{ width:12, height:12, borderRadius:"50%", background:c, opacity:0.85 }} />
          ))}
        </div>
        <span style={S.titleText}>gerenciador de arquivos</span>
        <div style={{ flex:1 }} />
        <span style={{ fontSize:11, color:"#3a3550", fontFamily:"'DM Mono',monospace" }}>v0.1.0</span>
      </div>

      {/* Toolbar */}
      <div style={S.toolbar}>
        <button className="tbtn" onClick={goBack}    disabled={histIdx === 0}>←</button>
        <button className="tbtn" onClick={goForward} disabled={histIdx === history.length - 1}>→</button>
        <button className="tbtn" onClick={goUp}      disabled={path === "/"}>↑</button>
        <button className="tbtn" onClick={() => loadDir(path)}>↺</button>

        {/* Breadcrumb */}
        <div style={S.breadcrumb}>
          <span style={S.crumbLink} onClick={() => navigate("/")}>raiz</span>
          {crumbs.map((c, i) => {
            const cp = "/" + crumbs.slice(0, i + 1).join("/");
            return (
              <span key={i} style={{ display:"flex", alignItems:"center", gap:4 }}>
                <span style={{ color:"#3a3550" }}>/</span>
                <span style={i === crumbs.length - 1 ? S.crumbActive : S.crumbLink}
                  onClick={() => navigate(cp)}>{c}</span>
              </span>
            );
          })}
        </div>

        {/* Busca */}
        <div style={{ position:"relative", display:"flex", alignItems:"center" }}>
          <span style={{ position:"absolute", left:9, color:"#5a5575", fontSize:13 }}>🔍</span>
          <input className="search-input" value={search}
            onChange={e => setSearch(e.target.value)} placeholder="buscar..." />
        </div>

        <div style={S.divider} />
        <button className={`tbtn${view==="grid"?" active":""}`} onClick={() => setView("grid")}>⊞</button>
        <button className={`tbtn${view==="list"?" active":""}`} onClick={() => setView("list")}>☰</button>
      </div>

      {/* Body */}
      <div style={S.body}>

        {/* Sidebar */}
        <div style={S.sidebar}>
          <div style={S.sideSection}>favoritos</div>
          {SIDEBAR_ITEMS.map(({ label, path: p, icon }) => (
            <div key={p} className={`sitem${path===p?" active":""}`} onClick={() => navigate(p)}>
              <span>{icon}</span><span>{label}</span>
            </div>
          ))}
          <div style={{ ...S.sideSection, marginTop:12 }}>dispositivos</div>
          <div className="sitem"><span>💾</span><span>disco principal</span></div>
        </div>

        {/* Main */}
        <div style={S.main}>

          {/* status top */}
          <div style={S.statusTop}>
            <span style={S.statusText}>{filtered.length} {filtered.length===1?"item":"itens"}</span>
            {selected && <><span style={{ color:"#2a2535" }}>•</span>
              <span style={{ ...S.statusText, color:"#7c5fe6" }}>{selected.name} selecionado</span></>}
            {loading && <span style={{ ...S.statusText, color:"#7c5fe6" }}>carregando...</span>}
            {error   && <span style={{ ...S.statusText, color:"#e05050" }}>erro: {error}</span>}
          </div>

          {/* Arquivos */}
          <div style={S.filesArea}>
            {!loading && filtered.length === 0 && (
              <div style={S.empty}>
                <span style={{ fontSize:48 }}>📂</span>
                <span style={{ fontSize:13, color:"#5a5575" }}>{error ? "sem acesso" : "pasta vazia"}</span>
              </div>
            )}

            {view === "grid" ? (
              <div style={S.grid}>
                {filtered.map(item => (
                  <div key={item.path}
                    className={`fcard${selected?.path===item.path?" selected":""}`}
                    onClick={() => setSelected(item)}
                    onDoubleClick={() => handleDoubleClick(item)}>
                    <span style={{ fontSize:32 }}>{getIcon(item.name, item.is_dir)}</span>
                    <span style={S.cardName}>{item.name}</span>
                    {!item.is_dir && <span style={S.cardSize}>{formatSize(item.size)}</span>}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:1 }}>
                <div style={S.listHeader}>
                  <span>nome</span><span>tipo</span><span>modificado</span>
                  <span style={{ textAlign:"right" }}>tamanho</span>
                </div>
                {filtered.map(item => {
                  const ext = item.is_dir ? "pasta" : (item.name.split(".").pop()?.toUpperCase() ?? "arquivo");
                  return (
                    <div key={item.path}
                      className={`lrow${selected?.path===item.path?" selected":""}`}
                      onClick={() => setSelected(item)}
                      onDoubleClick={() => handleDoubleClick(item)}>
                      <span style={{ display:"flex", alignItems:"center", gap:8 }}>
                        <span>{getIcon(item.name, item.is_dir)}</span>
                        <span style={{ color: item.is_dir ? "#c4b5fd" : "#e8e6f0" }}>{item.name}</span>
                      </span>
                      <span style={S.mono}>{ext}</span>
                      <span style={S.mono}>{formatDate(item.modified)}</span>
                      <span style={{ ...S.mono, textAlign:"right" }}>{item.is_dir ? "—" : formatSize(item.size)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* status bottom */}
          <div style={S.statusBottom}>
            <span style={S.mono}>{path}</span>
          </div>
        </div>

        {/* Painel detalhe */}
        {selected && (
          <div style={S.detail}>
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:12, marginBottom:20 }}>
              <span style={{ fontSize:52 }}>{getIcon(selected.name, selected.is_dir)}</span>
              <span style={S.detailName}>{selected.name}</span>
            </div>
            <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
              {[
                ["tipo",       selected.is_dir ? "pasta" : (selected.name.split(".").pop()?.toUpperCase() ?? "arquivo")],
                ["tamanho",    selected.is_dir ? "—" : formatSize(selected.size)],
                ["modificado", formatDate(selected.modified)],
                ["caminho",    selected.path],
              ].map(([label, val]) => (
                <div key={label}>
                  <div style={S.detailLabel}>{label}</div>
                  <div style={{ ...S.mono, wordBreak:"break-all" }}>{val}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop:24, display:"flex", flexDirection:"column", gap:6 }}>
              <button className="action-btn" onClick={() => handleDoubleClick(selected)}>abrir</button>
              <button className="action-btn danger" onClick={handleDelete}>mover para lixo</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── estilos ──────────────────────────────────────────────────────────────────
const S = {
  root:        { fontFamily:"'DM Sans',sans-serif", background:"#0f0f13", color:"#e8e6f0", height:"100vh", display:"flex", flexDirection:"column", overflow:"hidden" },
  titlebar:    { background:"#0c0b10", borderBottom:"1px solid #1e1c2a", padding:"0 16px", height:44, display:"flex", alignItems:"center", gap:12, flexShrink:0 },
  titleText:   { fontSize:13, color:"#5a5575", fontFamily:"'DM Mono',monospace", marginLeft:8 },
  toolbar:     { background:"#0f0f13", borderBottom:"1px solid #1a1826", padding:"8px 16px", display:"flex", alignItems:"center", gap:8, flexShrink:0 },
  breadcrumb:  { display:"flex", alignItems:"center", gap:4, flex:1, background:"#13111c", border:"1px solid #1e1c2a", borderRadius:8, padding:"5px 12px", fontFamily:"'DM Mono',monospace", fontSize:12 },
  crumbLink:   { color:"#7c5fe6", cursor:"pointer" },
  crumbActive: { color:"#e8e6f0" },
  divider:     { width:1, height:20, background:"#1e1c2a" },
  body:        { display:"flex", flex:1, overflow:"hidden" },
  sidebar:     { width:200, background:"#0c0b10", borderRight:"1px solid #1a1826", padding:"12px 8px", flexShrink:0, overflowY:"auto" },
  sideSection: { fontSize:10, color:"#3a3550", fontFamily:"'DM Mono',monospace", padding:"0 12px", marginBottom:8, letterSpacing:"0.1em", textTransform:"uppercase" },
  main:        { flex:1, display:"flex", flexDirection:"column", overflow:"hidden" },
  statusTop:   { padding:"6px 20px", borderBottom:"1px solid #13111c", display:"flex", alignItems:"center", gap:8 },
  statusText:  { fontSize:11, color:"#5a5575", fontFamily:"'DM Mono',monospace" },
  filesArea:   { flex:1, overflowY:"auto", padding:"16px 20px" },
  empty:       { display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", height:"100%", gap:12, opacity:0.4 },
  grid:        { display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(110px,1fr))", gap:8 },
  cardName:    { fontSize:11, color:"#c4b5fd", textAlign:"center", wordBreak:"break-word", lineHeight:1.3, fontWeight:500 },
  cardSize:    { fontSize:10, color:"#5a5575", fontFamily:"'DM Mono',monospace" },
  listHeader:  { display:"grid", gridTemplateColumns:"1fr 100px 120px 80px", padding:"6px 12px", fontSize:11, color:"#3a3550", fontFamily:"'DM Mono',monospace", borderBottom:"1px solid #1a1826", marginBottom:4 },
  mono:        { fontSize:11, color:"#5a5575", fontFamily:"'DM Mono',monospace" },
  statusBottom:{ borderTop:"1px solid #1a1826", padding:"6px 20px" },
  detail:      { width:210, background:"#0c0b10", borderLeft:"1px solid #1a1826", padding:"20px 16px", flexShrink:0, overflowY:"auto" },
  detailName:  { fontSize:13, color:"#e8e6f0", fontWeight:600, textAlign:"center", wordBreak:"break-word" },
  detailLabel: { fontSize:10, color:"#3a3550", fontFamily:"'DM Mono',monospace", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:2 },
};

const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap');
  * { box-sizing:border-box; margin:0; padding:0; }
  ::-webkit-scrollbar { width:4px; }
  ::-webkit-scrollbar-thumb { background:#2a2835; border-radius:2px; }
  .tbtn { background:#1a1826; border:none; color:#9993b8; padding:6px 10px; border-radius:7px; cursor:pointer; font-size:14px; transition:background .12s,color .12s; }
  .tbtn:hover { background:#252235; color:#e8e6f0; }
  .tbtn:disabled { opacity:.3; cursor:default; }
  .tbtn.active { background:#2a1f4a; color:#c4b5fd; }
  .search-input { background:#13111c; border:1px solid #1e1c2a; border-radius:8px; padding:5px 12px 5px 28px; color:#e8e6f0; font-size:12px; width:160px; font-family:'DM Sans',sans-serif; outline:none; }
  .sitem { transition:background .12s; cursor:pointer; border-radius:8px; padding:7px 12px; display:flex; align-items:center; gap:9px; font-size:13px; color:#9993b8; }
  .sitem:hover { background:#1a1826; color:#e8e6f0; }
  .sitem.active { background:#1e1a30; color:#c4b5fd; }
  .fcard { transition:background .12s; cursor:pointer; border-radius:10px; padding:14px 10px; display:flex; flex-direction:column; align-items:center; gap:8px; background:transparent; user-select:none; }
  .fcard:hover { background:#1e1c2a; }
  .fcard.selected { background:#2a1f4a; outline:1.5px solid #7c5fe6; }
  .lrow { display:grid; grid-template-columns:1fr 100px 120px 80px; padding:7px 12px; font-size:12px; align-items:center; background:transparent; cursor:pointer; border-radius:6px; }
  .lrow:hover { background:#1a1826; }
  .lrow.selected { background:#2a1f4a; }
  .action-btn { background:#1a1826; border:none; color:#9993b8; padding:7px 12px; border-radius:7px; cursor:pointer; font-size:12px; text-align:left; font-family:'DM Sans',sans-serif; transition:background .12s; }
  .action-btn:hover { background:#252235; color:#e8e6f0; }
  .action-btn.danger { background:transparent; border:1px solid #2a1520; color:#e05050; }
  .action-btn.danger:hover { background:#1a0f0f; }
`;
