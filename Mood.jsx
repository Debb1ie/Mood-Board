import { useState, useEffect, useRef, useCallback } from "react";

/* ─── PALETTE ─────────────────────────────────────────────────────────────── */
const C = {
  bg:        "#F2EDE6",
  surface:   "#FAF7F2",
  surfaceB:  "#EFE9E0",
  sage:      "#7A9E7E",
  sageLight: "#B8D4BA",
  mist:      "#8EAFC2",
  mistLight: "#C2D8E8",
  blush:     "#C9847C",
  blushLight:"#E8BDB9",
  honey:     "#C8A96E",
  honeyLight:"#E8D5A8",
  stone:     "#8C8278",
  text:      "#2E2A25",
  textMid:   "#6B6258",
  textLight: "#A09890",
  border:    "#DDD5CA",
};

/* ─── MOOD DATA ────────────────────────────────────────────────────────────── */
const MOODS = [
  { id: "radiant",  label: "Radiant",   emoji: "☀",  color: C.honey,  bg: C.honeyLight },
  { id: "content",  label: "Content",   emoji: "○",  color: C.sage,   bg: C.sageLight  },
  { id: "calm",     label: "Calm",      emoji: "~",  color: C.mist,   bg: C.mistLight  },
  { id: "low",      label: "Low",       emoji: "◌",  color: C.stone,  bg: C.surfaceB   },
  { id: "heavy",    label: "Heavy",     emoji: "●",  color: C.blush,  bg: C.blushLight },
];

const BOARD_WORDS = [
  "peace","rest","flow","soft","wild","free","home","still","open","warm",
  "light","deep","slow","full","bare","safe","real","new","bold","kind",
  "breathe","wonder","roots","bloom","drift","held","clear","tender","brave","enough",
];

const BOARD_COLORS = [
  C.sageLight, C.mistLight, C.blushLight, C.honeyLight, C.surfaceB,
  "#D4C8BC", "#C8D8C4", "#BED0DC", "#DCC8C4", "#D8CCA8",
];

const BOARD_SHAPES = ["circle","square","diamond","leaf","pill"];

/* ─── STORAGE ──────────────────────────────────────────────────────────────── */
function useStorage(key, initial) {
  const [val, setVal] = useState(() => {
    try {
      const s = localStorage.getItem(key);
      return s ? JSON.parse(s) : initial;
    } catch { return initial; }
  });
  const set = useCallback((v) => {
    setVal(v);
    try { localStorage.setItem(key, JSON.stringify(v)); } catch {}
  }, [key]);
  return [val, set];
}

/* ─── AMBIENT ORB ──────────────────────────────────────────────────────────── */
function AmbientOrb({ x, y, size, color, dur = 8 }) {
  return (
    <div style={{
      position:"fixed", left:x, top:y, width:size, height:size,
      borderRadius:"50%", background:color,
      filter:"blur(60px)", opacity:0.25, pointerEvents:"none", zIndex:0,
      animation:`orbFloat ${dur}s ease-in-out infinite alternate`,
    }}/>
  );
}

/* ─── NAV ──────────────────────────────────────────────────────────────────── */
function Nav({ tab, setTab }) {
  const tabs = [
    { id:"board",  label:"Mood Board" },
    { id:"track",  label:"How am I?" },
    { id:"journal",label:"Journal"    },
  ];
  return (
    <nav style={{
      display:"flex", gap:6, background:C.surface,
      borderRadius:18, padding:5, border:`1px solid ${C.border}`,
      boxShadow:"0 2px 12px rgba(0,0,0,0.05)",
    }}>
      {tabs.map(t => (
        <button key={t.id} onClick={() => setTab(t.id)} style={{
          padding:"10px 22px", borderRadius:14, border:"none",
          background: tab===t.id ? C.bg : "transparent",
          color: tab===t.id ? C.text : C.textMid,
          fontFamily:"'DM Serif Display', Georgia, serif",
          fontSize:15, cursor:"pointer",
          boxShadow: tab===t.id ? "0 1px 6px rgba(0,0,0,0.08)" : "none",
          transition:"all 0.25s ease",
          fontWeight: tab===t.id ? 400 : 400,
        }}>{t.label}</button>
      ))}
    </nav>
  );
}

/* ─── BOARD TAB ────────────────────────────────────────────────────────────── */
function BoardTab() {
  const [tiles, setTiles] = useStorage("cs_board", []);
  const [adding, setAdding] = useState(null); // 'word' | 'color' | 'shape'
  const [dragId, setDragId] = useState(null);
  const [dragOffset, setDragOffset] = useState({x:0,y:0});
  const boardRef = useRef();

  const addWord = (word) => {
    const rect = boardRef.current.getBoundingClientRect();
    setTiles(t => [...t, {
      id: Date.now(), type:"word", content:word,
      x: 40 + Math.random()*(rect.width-180),
      y: 40 + Math.random()*(rect.height-80),
      color: BOARD_COLORS[Math.floor(Math.random()*BOARD_COLORS.length)],
    }]);
    setAdding(null);
  };

  const addColor = (color) => {
    const rect = boardRef.current.getBoundingClientRect();
    setTiles(t => [...t, {
      id:Date.now(), type:"swatch", color,
      x:40+Math.random()*(rect.width-100),
      y:40+Math.random()*(rect.height-100),
      size: 60+Math.floor(Math.random()*60),
    }]);
    setAdding(null);
  };

  const addShape = (shape) => {
    const rect = boardRef.current.getBoundingClientRect();
    setTiles(t => [...t, {
      id:Date.now(), type:"shape", shape,
      color: BOARD_COLORS[Math.floor(Math.random()*BOARD_COLORS.length)],
      x:40+Math.random()*(rect.width-100),
      y:40+Math.random()*(rect.height-100),
    }]);
    setAdding(null);
  };

  const removeTile = (id) => setTiles(t => t.filter(x => x.id !== id));

  const onMouseDown = (e, id) => {
    e.preventDefault();
    const tile = tiles.find(t => t.id === id);
    setDragId(id);
    setDragOffset({ x: e.clientX - tile.x, y: e.clientY - tile.y });
  };

  useEffect(() => {
    if (!dragId) return;
    const move = (e) => {
      const rect = boardRef.current.getBoundingClientRect();
      setTiles(t => t.map(tile => tile.id === dragId
        ? { ...tile, x: Math.max(0,Math.min(e.clientX-dragOffset.x, rect.width-80)), y: Math.max(0,Math.min(e.clientY-dragOffset.y, rect.height-60)) }
        : tile
      ));
    };
    const up = () => setDragId(null);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    return () => { window.removeEventListener("mousemove", move); window.removeEventListener("mouseup", up); };
  }, [dragId, dragOffset]);

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", gap:16 }}>
      {/* Toolbar */}
      <div style={{ display:"flex", gap:10, alignItems:"center", flexWrap:"wrap" }}>
        <span style={{ fontFamily:"'DM Serif Display',Georgia,serif", fontSize:13, color:C.textLight, letterSpacing:"0.08em", marginRight:4 }}>ADD</span>
        {[
          { key:"word",  label:"+ Word"  },
          { key:"color", label:"+ Swatch"},
          { key:"shape", label:"+ Shape" },
        ].map(btn => (
          <button key={btn.key} onClick={() => setAdding(adding===btn.key ? null : btn.key)} style={{
            padding:"8px 18px", borderRadius:20, border:`1.5px solid ${adding===btn.key ? C.sage : C.border}`,
            background: adding===btn.key ? C.sageLight : C.surface,
            color: adding===btn.key ? C.sage : C.textMid,
            fontFamily:"'DM Serif Display',Georgia,serif", fontSize:13,
            cursor:"pointer", transition:"all 0.2s",
          }}>{btn.label}</button>
        ))}
        <div style={{ flex:1 }}/>
        {tiles.length > 0 && (
          <button onClick={() => setTiles([])} style={{
            padding:"8px 16px", borderRadius:20, border:`1px solid ${C.blushLight}`,
            background:"transparent", color:C.blush, fontSize:12,
            fontFamily:"'DM Serif Display',Georgia,serif", cursor:"pointer",
          }}>Clear</button>
        )}
      </div>

      {/* Picker panels */}
      {adding === "word" && (
        <div style={{ display:"flex", flexWrap:"wrap", gap:8, padding:"16px 20px", background:C.surface, borderRadius:16, border:`1px solid ${C.border}` }}>
          {BOARD_WORDS.map(w => (
            <button key={w} onClick={() => addWord(w)} style={{
              padding:"7px 16px", borderRadius:20, border:`1px solid ${C.border}`,
              background:C.bg, color:C.textMid, fontFamily:"'DM Serif Display',Georgia,serif",
              fontSize:14, cursor:"pointer", transition:"all 0.15s",
            }}
            onMouseEnter={e => { e.target.style.background=C.sageLight; e.target.style.color=C.sage; e.target.style.borderColor=C.sage; }}
            onMouseLeave={e => { e.target.style.background=C.bg; e.target.style.color=C.textMid; e.target.style.borderColor=C.border; }}
            >{w}</button>
          ))}
        </div>
      )}

      {adding === "color" && (
        <div style={{ display:"flex", gap:10, padding:"16px 20px", background:C.surface, borderRadius:16, border:`1px solid ${C.border}`, flexWrap:"wrap" }}>
          {BOARD_COLORS.map((c,i) => (
            <div key={i} onClick={() => addColor(c)} style={{
              width:40, height:40, borderRadius:10, background:c, cursor:"pointer",
              border:"2px solid transparent", transition:"transform 0.15s, border-color 0.15s",
            }}
            onMouseEnter={e => { e.target.style.transform="scale(1.2)"; e.target.style.borderColor=C.stone; }}
            onMouseLeave={e => { e.target.style.transform="scale(1)"; e.target.style.borderColor="transparent"; }}
            />
          ))}
        </div>
      )}

      {adding === "shape" && (
        <div style={{ display:"flex", gap:12, padding:"16px 20px", background:C.surface, borderRadius:16, border:`1px solid ${C.border}` }}>
          {BOARD_SHAPES.map(s => (
            <div key={s} onClick={() => addShape(s)} style={{
              width:52, height:52, display:"flex", alignItems:"center", justifyContent:"center",
              background:C.bg, borderRadius:12, cursor:"pointer", border:`1px solid ${C.border}`,
              transition:"all 0.15s",
            }}
            onMouseEnter={e => { e.currentTarget.style.background=C.sageLight; e.currentTarget.style.borderColor=C.sage; }}
            onMouseLeave={e => { e.currentTarget.style.background=C.bg; e.currentTarget.style.borderColor=C.border; }}
            >
              <ShapeIcon shape={s} size={28} color={C.sage} />
            </div>
          ))}
        </div>
      )}

      {/* Canvas */}
      <div ref={boardRef} style={{
        flex:1, minHeight:380, position:"relative",
        background:`radial-gradient(ellipse at 20% 30%, ${C.sageLight}30 0%, transparent 60%),
                    radial-gradient(ellipse at 80% 70%, ${C.mistLight}25 0%, transparent 55%),
                    ${C.surface}`,
        borderRadius:20, border:`1px solid ${C.border}`,
        overflow:"hidden", userSelect:"none",
      }}>
        {tiles.length === 0 && (
          <div style={{
            position:"absolute", inset:0, display:"flex", flexDirection:"column",
            alignItems:"center", justifyContent:"center", gap:10, pointerEvents:"none",
          }}>
            <div style={{ width:48, height:48, borderRadius:"50%", border:`1.5px dashed ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
              <span style={{ fontSize:20, color:C.textLight }}>+</span>
            </div>
            <p style={{ fontFamily:"'DM Serif Display',Georgia,serif", color:C.textLight, fontSize:14 }}>
              Add words, swatches & shapes above
            </p>
          </div>
        )}
        {tiles.map(tile => (
          <TileItem key={tile.id} tile={tile} onMouseDown={onMouseDown} onRemove={removeTile} isDragging={dragId===tile.id} />
        ))}
      </div>
    </div>
  );
}

function ShapeIcon({ shape, size=24, color }) {
  const s = size;
  switch(shape) {
    case "circle":  return <div style={{ width:s, height:s, borderRadius:"50%", border:`2px solid ${color}` }}/>;
    case "square":  return <div style={{ width:s*0.85, height:s*0.85, borderRadius:4, border:`2px solid ${color}` }}/>;
    case "diamond": return <div style={{ width:s*0.7, height:s*0.7, border:`2px solid ${color}`, transform:"rotate(45deg)", borderRadius:3 }}/>;
    case "leaf":    return <div style={{ width:s, height:s, borderRadius:"80% 0 80% 0", border:`2px solid ${color}`, transform:"rotate(45deg)" }}/>;
    case "pill":    return <div style={{ width:s*1.3, height:s*0.55, borderRadius:s, border:`2px solid ${color}` }}/>;
    default:        return null;
  }
}

function TileItem({ tile, onMouseDown, onRemove, isDragging }) {
  const [hover, setHover] = useState(false);
  const base = {
    position:"absolute", left:tile.x, top:tile.y,
    cursor:"grab", zIndex: isDragging ? 100 : hover ? 10 : 1,
    transition: isDragging ? "none" : "box-shadow 0.2s",
  };

  if (tile.type === "word") return (
    <div
      onMouseDown={e => onMouseDown(e, tile.id)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ ...base, padding:"8px 18px", borderRadius:24,
        background:tile.color, color:C.text,
        fontFamily:"'DM Serif Display',Georgia,serif", fontSize:16,
        boxShadow: hover ? "0 4px 16px rgba(0,0,0,0.12)" : "0 2px 8px rgba(0,0,0,0.06)",
        display:"flex", alignItems:"center", gap:8,
      }}
    >
      {tile.content}
      {hover && (
        <span onClick={e => { e.stopPropagation(); onRemove(tile.id); }}
          style={{ fontSize:11, color:C.textLight, cursor:"pointer", lineHeight:1 }}>✕</span>
      )}
    </div>
  );

  if (tile.type === "swatch") return (
    <div
      onMouseDown={e => onMouseDown(e, tile.id)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{ ...base, width:tile.size, height:tile.size, borderRadius:12,
        background:tile.color,
        boxShadow: hover ? "0 4px 16px rgba(0,0,0,0.12)" : "0 2px 8px rgba(0,0,0,0.06)",
        display:"flex", alignItems:"flex-start", justifyContent:"flex-end", padding:4,
      }}
    >
      {hover && (
        <span onClick={e => { e.stopPropagation(); onRemove(tile.id); }}
          style={{ fontSize:10, color:C.textLight, cursor:"pointer", background:"rgba(255,255,255,0.7)", borderRadius:"50%", width:16, height:16, display:"flex", alignItems:"center", justifyContent:"center" }}>✕</span>
      )}
    </div>
  );

  if (tile.type === "shape") {
    const shapeEl = (shape, color) => {
      switch(shape) {
        case "circle":  return <div style={{ width:64, height:64, borderRadius:"50%", background:color }}/>;
        case "square":  return <div style={{ width:56, height:56, borderRadius:10, background:color }}/>;
        case "diamond": return <div style={{ width:50, height:50, borderRadius:6, background:color, transform:"rotate(45deg)" }}/>;
        case "leaf":    return <div style={{ width:64, height:64, borderRadius:"80% 0 80% 0", background:color, transform:"rotate(45deg)" }}/>;
        case "pill":    return <div style={{ width:90, height:38, borderRadius:38, background:color }}/>;
        default:        return null;
      }
    };
    return (
      <div
        onMouseDown={e => onMouseDown(e, tile.id)}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        style={{ ...base, padding:4, display:"flex", alignItems:"center", justifyContent:"center" }}
      >
        {shapeEl(tile.shape, tile.color)}
        {hover && (
          <span onClick={e => { e.stopPropagation(); onRemove(tile.id); }}
            style={{ position:"absolute", top:0, right:0, fontSize:10, color:C.textLight, cursor:"pointer",
              background:"rgba(255,255,255,0.85)", borderRadius:"50%", width:16, height:16,
              display:"flex", alignItems:"center", justifyContent:"center" }}>✕</span>
        )}
      </div>
    );
  }
  return null;
}

/* ─── MOOD TRACK TAB ───────────────────────────────────────────────────────── */
function TrackTab() {
  const [entries, setEntries] = useStorage("cs_mood", []);
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState(false);

  const todayKey = new Date().toISOString().slice(0,10);
  const todayEntry = entries.find(e => e.date === todayKey);

  const saveEntry = () => {
    if (!selected) return;
    const entry = { date:todayKey, mood:selected, note, time: new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}) };
    setEntries(prev => [...prev.filter(e => e.date !== todayKey), entry]);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const last7 = Array.from({length:7}, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6-i));
    const key = d.toISOString().slice(0,10);
    const e = entries.find(x => x.date === key);
    return { key, label: d.toLocaleDateString("en",{weekday:"short"})[0], entry:e };
  });

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:28, maxWidth:560, margin:"0 auto", width:"100%" }}>
      {/* Today check-in */}
      <div style={{ background:C.surface, borderRadius:20, padding:"28px 28px 24px", border:`1px solid ${C.border}` }}>
        <p style={{ fontFamily:"'DM Serif Display',Georgia,serif", fontSize:11, letterSpacing:"0.2em", color:C.textLight, textTransform:"uppercase", marginBottom:6 }}>
          {new Date().toLocaleDateString("en",{weekday:"long", month:"long", day:"numeric"})}
        </p>
        <h2 style={{ fontFamily:"'DM Serif Display',Georgia,serif", fontSize:28, color:C.text, marginBottom:24, fontWeight:400 }}>
          How are you right now?
        </h2>

        <div style={{ display:"flex", gap:10, flexWrap:"wrap", marginBottom:20 }}>
          {MOODS.map(m => (
            <button key={m.id} onClick={() => setSelected(m.id)} style={{
              padding:"10px 20px", borderRadius:24,
              border:`1.5px solid ${selected===m.id ? m.color : C.border}`,
              background: selected===m.id ? m.bg : C.bg,
              color: selected===m.id ? m.color : C.textMid,
              fontFamily:"'DM Serif Display',Georgia,serif", fontSize:15,
              cursor:"pointer", transition:"all 0.2s", display:"flex", alignItems:"center", gap:8,
            }}>
              <span style={{ fontSize:16, fontFamily:"monospace" }}>{m.emoji}</span>
              {m.label}
            </button>
          ))}
        </div>

        <textarea
          value={note}
          onChange={e => setNote(e.target.value)}
          placeholder="A few words about this moment... (optional)"
          rows={3}
          style={{
            width:"100%", borderRadius:14, border:`1px solid ${C.border}`,
            background:C.bg, padding:"14px 16px", resize:"none",
            fontFamily:"'DM Serif Display',Georgia,serif", fontSize:14,
            color:C.text, lineHeight:1.7, outline:"none",
            transition:"border-color 0.2s", boxSizing:"border-box",
          }}
          onFocus={e => e.target.style.borderColor=C.sage}
          onBlur={e => e.target.style.borderColor=C.border}
        />

        <button onClick={saveEntry} disabled={!selected} style={{
          marginTop:14, padding:"12px 28px", borderRadius:24,
          background: selected ? C.sage : C.border, color: selected ? C.surface : C.textLight,
          border:"none", fontFamily:"'DM Serif Display',Georgia,serif", fontSize:15,
          cursor: selected ? "pointer" : "default", transition:"all 0.25s",
          transform: saved ? "scale(0.97)" : "scale(1)",
        }}>
          {saved ? "Saved" : "Save check-in"}
        </button>
      </div>

      {/* 7-day view */}
      <div style={{ background:C.surface, borderRadius:20, padding:"24px 28px", border:`1px solid ${C.border}` }}>
        <h3 style={{ fontFamily:"'DM Serif Display',Georgia,serif", fontSize:18, color:C.text, marginBottom:20, fontWeight:400 }}>
          This week
        </h3>
        <div style={{ display:"flex", gap:8, justifyContent:"space-between" }}>
          {last7.map(({ key, label, entry }) => {
            const mood = entry ? MOODS.find(m => m.id === entry.mood) : null;
            const isToday = key === todayKey;
            return (
              <div key={key} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:8 }}>
                <div style={{
                  width:"100%", aspectRatio:"1", borderRadius:12,
                  background: mood ? mood.bg : C.surfaceB,
                  border: isToday ? `2px solid ${C.sage}` : `1px solid ${C.border}`,
                  display:"flex", alignItems:"center", justifyContent:"center",
                  fontSize:16, fontFamily:"monospace",
                  color: mood ? mood.color : C.textLight,
                  transition:"all 0.3s",
                }}>
                  {mood ? mood.emoji : "·"}
                </div>
                <span style={{ fontFamily:"'DM Serif Display',Georgia,serif", fontSize:11, color: isToday ? C.sage : C.textLight }}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>
        {entries.length > 7 && (
          <p style={{ fontFamily:"'DM Serif Display',Georgia,serif", fontSize:12, color:C.textLight, marginTop:16, textAlign:"center" }}>
            {entries.length} total check-ins
          </p>
        )}
      </div>
    </div>
  );
}

/* ─── JOURNAL TAB ──────────────────────────────────────────────────────────── */
const PROMPTS = [
  "What's one small thing that felt good today?",
  "What's weighing on your mind right now?",
  "What would feel like relief today?",
  "Describe how your body feels right now.",
  "What do you need more of this week?",
  "What are you grateful for in this moment?",
  "What's one thing you'd tell yourself from last week?",
  "What are you allowing yourself to feel?",
];

function JournalTab() {
  const [entries, setEntries] = useStorage("cs_journal", []);
  const [text, setText] = useState("");
  const [prompt, setPrompt] = useState(() => PROMPTS[Math.floor(Math.random()*PROMPTS.length)]);
  const [viewMode, setViewMode] = useState("write"); // 'write' | 'history'
  const [wordCount, setWordCount] = useState(0);
  const [saving, setSaving] = useState(false);

  const handleText = (e) => {
    setText(e.target.value);
    setWordCount(e.target.value.trim() ? e.target.value.trim().split(/\s+/).length : 0);
  };

  const save = () => {
    if (!text.trim()) return;
    setSaving(true);
    const entry = {
      id: Date.now(),
      text: text.trim(),
      prompt,
      date: new Date().toLocaleDateString("en",{month:"short",day:"numeric",year:"numeric"}),
      time: new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),
    };
    setEntries(prev => [entry, ...prev]);
    setText("");
    setWordCount(0);
    setPrompt(PROMPTS[Math.floor(Math.random()*PROMPTS.length)]);
    setTimeout(() => setSaving(false), 600);
  };

  const deleteEntry = (id) => setEntries(prev => prev.filter(e => e.id !== id));

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:16, maxWidth:640, margin:"0 auto", width:"100%" }}>
      {/* Tab toggle */}
      <div style={{ display:"flex", gap:8 }}>
        {[{id:"write",label:"Write"},{id:"history",label:`Entries (${entries.length})`}].map(t => (
          <button key={t.id} onClick={() => setViewMode(t.id)} style={{
            padding:"8px 20px", borderRadius:20, border:`1px solid ${viewMode===t.id ? C.sage : C.border}`,
            background: viewMode===t.id ? C.sageLight : "transparent",
            color: viewMode===t.id ? C.sage : C.textMid,
            fontFamily:"'DM Serif Display',Georgia,serif", fontSize:13,
            cursor:"pointer", transition:"all 0.2s",
          }}>{t.label}</button>
        ))}
      </div>

      {viewMode === "write" ? (
        <div style={{ background:C.surface, borderRadius:20, padding:"28px", border:`1px solid ${C.border}` }}>
          {/* Prompt */}
          <div style={{ marginBottom:20, display:"flex", alignItems:"flex-start", justifyContent:"space-between", gap:12 }}>
            <p style={{
              fontFamily:"'DM Serif Display',Georgia,serif", fontSize:17,
              color:C.textMid, fontStyle:"italic", lineHeight:1.6, flex:1,
            }}>
              "{prompt}"
            </p>
            <button onClick={() => setPrompt(PROMPTS[Math.floor(Math.random()*PROMPTS.length)])} style={{
              padding:"6px 12px", borderRadius:12, border:`1px solid ${C.border}`,
              background:"transparent", color:C.textLight, fontSize:11,
              fontFamily:"'DM Serif Display',Georgia,serif", cursor:"pointer", whiteSpace:"nowrap",
              letterSpacing:"0.05em",
            }}>new prompt</button>
          </div>

          <textarea
            value={text}
            onChange={handleText}
            placeholder="Start writing... there's no right or wrong here."
            rows={10}
            style={{
              width:"100%", borderRadius:14, border:`1px solid ${C.border}`,
              background:C.bg, padding:"18px 20px", resize:"none",
              fontFamily:"'DM Serif Display',Georgia,serif", fontSize:16,
              color:C.text, lineHeight:1.9, outline:"none",
              transition:"border-color 0.2s", boxSizing:"border-box",
            }}
            onFocus={e => e.target.style.borderColor=C.sage}
            onBlur={e => e.target.style.borderColor=C.border}
          />

          <div style={{ marginTop:14, display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <span style={{ fontFamily:"'DM Serif Display',Georgia,serif", fontSize:12, color:C.textLight }}>
              {wordCount > 0 ? `${wordCount} word${wordCount!==1?"s":""}` : ""}
            </span>
            <button onClick={save} disabled={!text.trim()} style={{
              padding:"12px 28px", borderRadius:24,
              background: text.trim() ? C.sage : C.border,
              color: text.trim() ? C.surface : C.textLight,
              border:"none", fontFamily:"'DM Serif Display',Georgia,serif", fontSize:15,
              cursor: text.trim() ? "pointer" : "default", transition:"all 0.25s",
              transform: saving ? "scale(0.96)" : "scale(1)",
            }}>
              {saving ? "Saved" : "Save entry"}
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
          {entries.length === 0 ? (
            <div style={{ background:C.surface, borderRadius:20, padding:"40px 28px", border:`1px solid ${C.border}`, textAlign:"center" }}>
              <p style={{ fontFamily:"'DM Serif Display',Georgia,serif", color:C.textLight, fontSize:16 }}>
                No entries yet. Start writing.
              </p>
            </div>
          ) : entries.map(e => (
            <div key={e.id} style={{
              background:C.surface, borderRadius:16, padding:"20px 22px",
              border:`1px solid ${C.border}`, position:"relative",
              transition:"box-shadow 0.2s",
            }}
            onMouseEnter={el => el.currentTarget.style.boxShadow="0 4px 16px rgba(0,0,0,0.06)"}
            onMouseLeave={el => el.currentTarget.style.boxShadow="none"}
            >
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:10, alignItems:"baseline" }}>
                <span style={{ fontFamily:"'DM Serif Display',Georgia,serif", fontSize:13, color:C.textLight }}>
                  {e.date} · {e.time}
                </span>
                <button onClick={() => deleteEntry(e.id)} style={{
                  background:"none", border:"none", color:C.textLight, cursor:"pointer", fontSize:12,
                }}>✕</button>
              </div>
              {e.prompt && (
                <p style={{ fontFamily:"'DM Serif Display',Georgia,serif", fontSize:12, color:C.stone, fontStyle:"italic", marginBottom:8 }}>
                  {e.prompt}
                </p>
              )}
              <p style={{ fontFamily:"'DM Serif Display',Georgia,serif", fontSize:15, color:C.text, lineHeight:1.75, whiteSpace:"pre-wrap" }}>
                {e.text}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── ROOT ─────────────────────────────────────────────────────────────────── */
export default function App() {
  const [tab, setTab] = useState("board");

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        html, body { height: 100%; background: ${C.bg}; }
        @keyframes orbFloat {
          from { transform: translate(0,0) scale(1); }
          to   { transform: translate(20px,30px) scale(1.08); }
        }
        textarea, button, input { font-family: inherit; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: ${C.sageLight}; border-radius: 4px; }
      `}</style>

      {/* Ambient background */}
      <AmbientOrb x="-5vw"  y="-5vh"  size="35vw" color={C.sageLight} dur={9}  />
      <AmbientOrb x="70vw"  y="10vh"  size="28vw" color={C.mistLight} dur={11} />
      <AmbientOrb x="60vw"  y="65vh"  size="30vw" color={C.blushLight} dur={10}/>
      <AmbientOrb x="-8vw"  y="70vh"  size="25vw" color={C.honeyLight} dur={8} />

      <div style={{
        minHeight:"100vh", position:"relative", zIndex:1,
        padding:"32px clamp(16px,4vw,48px) 60px",
        display:"flex", flexDirection:"column", alignItems:"center",
      }}>
        {/* Header */}
        <div style={{ textAlign:"center", marginBottom:36 }}>
          <h1 style={{
            fontFamily:"'DM Serif Display',Georgia,serif",
            fontSize:"clamp(32px,5vw,52px)", fontWeight:400,
            color:C.text, letterSpacing:"-0.01em",
            marginBottom:6,
          }}>
            Your calm space
          </h1>
          <p style={{ fontFamily:"'DM Serif Display',Georgia,serif", fontSize:14, color:C.textLight, fontStyle:"italic" }}>
            expressive · intentional · yours
          </p>
        </div>

        {/* Nav */}
        <div style={{ marginBottom:32 }}>
          <Nav tab={tab} setTab={setTab} />
        </div>

        {/* Content */}
        <div style={{
          width:"100%", maxWidth: tab==="board" ? 900 : 700,
          animation:"fadeIn 0.4s ease",
        }}>
          {tab === "board"   && <BoardTab />}
          {tab === "track"   && <TrackTab />}
          {tab === "journal" && <JournalTab />}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn {
          from { opacity:0; transform:translateY(10px); }
          to   { opacity:1; transform:translateY(0); }
        }
      `}</style>
    </>
  );
}
