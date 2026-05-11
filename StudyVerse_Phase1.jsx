import { useState, useEffect, useRef } from "react";

// ─── THEME & CONSTANTS ───────────────────────────────────────────────────────
const THEME = {
  bg:        "#0a0a0f",
  bgCard:    "#12121a",
  bgElevated:"#1a1a26",
  border:    "#2a2a3d",
  borderHover:"#4a4a6d",
  primary:   "#7c6ff7",
  primaryHover:"#9b96f9",
  primaryGlow:"rgba(124,111,247,0.35)",
  secondary: "#ff6b6b",
  accent:    "#00d4aa",
  accentGlow:"rgba(0,212,170,0.25)",
  gold:      "#ffd700",
  textPrimary: "#e8e8f0",
  textSecondary:"#8888a8",
  textMuted:  "#555570",
};

// ─── PARTICLE BACKGROUND ─────────────────────────────────────────────────────
function ParticleField() {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let animId;
    const resize = () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; };
    resize();
    window.addEventListener("resize", resize);

    const particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 1.5 + 0.3,
      dx: (Math.random() - 0.5) * 0.3,
      dy: (Math.random() - 0.5) * 0.3,
      opacity: Math.random() * 0.5 + 0.1,
      color: Math.random() > 0.6 ? THEME.primary : Math.random() > 0.5 ? THEME.accent : "#ffffff",
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.x += p.dx; p.y += p.dy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.fill();
      });
      ctx.globalAlpha = 1;
      // Draw faint connection lines
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 100) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = THEME.primary;
            ctx.globalAlpha = (1 - dist / 100) * 0.08;
            ctx.lineWidth = 0.5;
            ctx.stroke();
            ctx.globalAlpha = 1;
          }
        }
      }
      animId = requestAnimationFrame(draw);
    };
    draw();
    return () => { cancelAnimationFrame(animId); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={canvasRef} style={{ position:"fixed", top:0, left:0, width:"100%", height:"100%", pointerEvents:"none", zIndex:0 }} />;
}

// ─── GLOWING ORBS BACKGROUND ─────────────────────────────────────────────────
function GlowOrbs() {
  return (
    <div style={{ position:"fixed", inset:0, overflow:"hidden", pointerEvents:"none", zIndex:0 }}>
      <div style={{ position:"absolute", top:"-20%", left:"-10%", width:500, height:500, borderRadius:"50%", background:`radial-gradient(circle, ${THEME.primaryGlow} 0%, transparent 70%)` }} />
      <div style={{ position:"absolute", bottom:"-20%", right:"-10%", width:600, height:600, borderRadius:"50%", background:`radial-gradient(circle, ${THEME.accentGlow} 0%, transparent 70%)` }} />
      <div style={{ position:"absolute", top:"40%", left:"50%", width:300, height:300, borderRadius:"50%", background:`radial-gradient(circle, rgba(255,107,107,0.1) 0%, transparent 70%)` }} />
    </div>
  );
}

// ─── INPUT COMPONENT ─────────────────────────────────────────────────────────
function GlowInput({ label, type, value, onChange, placeholder, icon, error }) {
  const [focused, setFocused] = useState(false);
  return (
    <div style={{ marginBottom: 20 }}>
      <label style={{ display:"block", color: THEME.textSecondary, fontSize:12, letterSpacing:"0.08em", textTransform:"uppercase", marginBottom:8, fontFamily:"'Rajdhani', sans-serif" }}>
        {label}
      </label>
      <div style={{ position:"relative" }}>
        {icon && (
          <span style={{ position:"absolute", left:14, top:"50%", transform:"translateY(-50%)", color: focused ? THEME.primary : THEME.textMuted, fontSize:16, transition:"color 0.2s" }}>
            {icon}
          </span>
        )}
        <input
          type={type || "text"}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={{
            width:"100%", boxSizing:"border-box",
            padding: `13px 14px 13px ${icon ? "42px" : "14px"}`,
            background: focused ? "rgba(124,111,247,0.06)" : "rgba(255,255,255,0.03)",
            border: `1px solid ${focused ? THEME.primary : error ? THEME.secondary : THEME.border}`,
            borderRadius:10,
            color: THEME.textPrimary,
            fontSize:15,
            outline:"none",
            transition:"all 0.25s",
            fontFamily:"'Rajdhani', sans-serif",
            letterSpacing:"0.02em",
            boxShadow: focused ? `0 0 0 3px ${THEME.primaryGlow}, inset 0 1px 0 rgba(255,255,255,0.05)` : "none",
          }}
        />
      </div>
      {error && <p style={{ color:THEME.secondary, fontSize:12, marginTop:5 }}>{error}</p>}
    </div>
  );
}

// ─── BUTTON COMPONENT ─────────────────────────────────────────────────────────
function GlowButton({ children, onClick, variant="primary", loading, disabled, style={} }) {
  const [hovered, setHovered] = useState(false);
  const isPrimary = variant === "primary";
  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        width:"100%", padding:"14px 24px",
        background: isPrimary
          ? hovered ? `linear-gradient(135deg, ${THEME.primaryHover}, #a855f7)` : `linear-gradient(135deg, ${THEME.primary}, #8b5cf6)`
          : "transparent",
        border: isPrimary ? "none" : `1px solid ${hovered ? THEME.primary : THEME.border}`,
        borderRadius:10, color:"#fff",
        fontSize:15, fontWeight:700,
        fontFamily:"'Rajdhani', sans-serif",
        letterSpacing:"0.08em", textTransform:"uppercase",
        cursor: disabled || loading ? "not-allowed" : "pointer",
        transition:"all 0.25s",
        boxShadow: isPrimary && hovered ? `0 0 30px ${THEME.primaryGlow}, 0 4px 20px rgba(0,0,0,0.4)` : isPrimary ? `0 4px 15px rgba(0,0,0,0.3)` : "none",
        opacity: disabled || loading ? 0.6 : 1,
        position:"relative",
        overflow:"hidden",
        ...style,
      }}
    >
      {loading ? (
        <span style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
          <span style={{ width:16, height:16, border:"2px solid rgba(255,255,255,0.3)", borderTopColor:"#fff", borderRadius:"50%", display:"inline-block", animation:"spin 0.7s linear infinite" }} />
          Loading…
        </span>
      ) : children}
    </button>
  );
}

// ─── LOGO ─────────────────────────────────────────────────────────────────────
function Logo({ size = "md" }) {
  const big = size === "lg";
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:big?12:6 }}>
      <div style={{
        width: big?80:48, height:big?80:48,
        background:`linear-gradient(135deg, ${THEME.primary}, ${THEME.accent})`,
        borderRadius:big?20:12,
        display:"flex", alignItems:"center", justifyContent:"center",
        fontSize:big?36:22,
        boxShadow:`0 0 ${big?40:24}px ${THEME.primaryGlow}`,
        position:"relative",
      }}>
        ⚔️
        <div style={{ position:"absolute", inset:-2, borderRadius:big?22:14, border:`1px solid rgba(124,111,247,0.4)` }} />
      </div>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontFamily:"'Orbitron', monospace", fontWeight:900, fontSize:big?32:18, letterSpacing:"0.12em", background:`linear-gradient(90deg, ${THEME.primary}, ${THEME.accent})`, WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>
          STUDYVERSE
        </div>
        {big && <div style={{ color:THEME.textMuted, fontSize:12, letterSpacing:"0.2em", marginTop:4, fontFamily:"'Rajdhani', sans-serif" }}>LEVEL UP YOUR MIND</div>}
      </div>
    </div>
  );
}

// ─── XP BAR ──────────────────────────────────────────────────────────────────
function XPBar({ current, max, level }) {
  const pct = Math.min((current / max) * 100, 100);
  return (
    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
      <div style={{ background:`linear-gradient(135deg, ${THEME.primary}, ${THEME.accent})`, borderRadius:6, padding:"2px 8px", fontFamily:"'Orbitron', monospace", fontSize:11, fontWeight:700, whiteSpace:"nowrap", color:"#fff" }}>
        LV {level}
      </div>
      <div style={{ flex:1, height:8, background:THEME.border, borderRadius:999, overflow:"hidden", position:"relative" }}>
        <div style={{ width:`${pct}%`, height:"100%", background:`linear-gradient(90deg, ${THEME.primary}, ${THEME.accent})`, borderRadius:999, transition:"width 1s ease", boxShadow:`0 0 8px ${THEME.primaryGlow}` }} />
      </div>
      <span style={{ color:THEME.textMuted, fontSize:11, whiteSpace:"nowrap", fontFamily:"'Rajdhani', sans-serif" }}>{current}/{max} XP</span>
    </div>
  );
}

// ─── STAT CARD ────────────────────────────────────────────────────────────────
function StatCard({ icon, label, value, color, glow }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: THEME.bgCard,
        border:`1px solid ${hovered ? color : THEME.border}`,
        borderRadius:14,
        padding:"18px 20px",
        display:"flex", flexDirection:"column", gap:8,
        transition:"all 0.3s",
        boxShadow: hovered ? `0 0 24px ${glow || "rgba(124,111,247,0.2)"}` : "none",
        cursor:"default",
        flex:1, minWidth:120,
      }}
    >
      <div style={{ fontSize:24 }}>{icon}</div>
      <div style={{ fontFamily:"'Orbitron', monospace", fontSize:22, fontWeight:700, color }}>{value}</div>
      <div style={{ color:THEME.textMuted, fontSize:12, letterSpacing:"0.05em", fontFamily:"'Rajdhani', sans-serif", textTransform:"uppercase" }}>{label}</div>
    </div>
  );
}

// ─── AUTH SCREEN ─────────────────────────────────────────────────────────────
function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState("login"); // login | signup
  const [form, setForm] = useState({ username:"", email:"", password:"", confirm:"" });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  const validate = () => {
    const e = {};
    if (!form.email.includes("@")) e.email = "Enter a valid email";
    if (form.password.length < 6) e.password = "Password must be 6+ characters";
    if (mode === "signup") {
      if (!form.username.trim()) e.username = "Choose a warrior name";
      if (form.password !== form.confirm) e.confirm = "Passwords don't match";
    }
    return e;
  };

  const handleSubmit = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); setShake(true); setTimeout(() => setShake(false), 500); return; }
    setErrors({}); setLoading(true);
    // Simulate API call — replace with real Flask endpoint
    await new Promise(r => setTimeout(r, 1400));
    setLoading(false);
    onLogin({
      username: form.username || form.email.split("@")[0],
      email: form.email,
      level: 1,
      xp: 0,
      xpMax: 200,
      coins: 0,
      streak: 0,
      totalSessions: 0,
    });
  };

  const setField = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div style={{ minHeight:"100vh", display:"flex", alignItems:"center", justifyContent:"center", padding:20, position:"relative", background:THEME.bg }}>
      <GlowOrbs />
      <ParticleField />

      <div style={{
        position:"relative", zIndex:1,
        width:"100%", maxWidth:440,
        background:`linear-gradient(135deg, rgba(18,18,26,0.95), rgba(26,26,38,0.9))`,
        border:`1px solid ${THEME.border}`,
        borderRadius:24,
        padding:"40px 36px",
        backdropFilter:"blur(20px)",
        boxShadow:`0 0 80px rgba(0,0,0,0.6), 0 0 40px ${THEME.primaryGlow}`,
        animation: shake ? "shake 0.4s ease" : "slideUp 0.5s ease",
      }}>
        {/* Top accent line */}
        <div style={{ position:"absolute", top:0, left:"20%", right:"20%", height:2, background:`linear-gradient(90deg, transparent, ${THEME.primary}, ${THEME.accent}, transparent)`, borderRadius:999 }} />

        <div style={{ marginBottom:32, display:"flex", justifyContent:"center" }}>
          <Logo size="lg" />
        </div>

        {/* Tab switcher */}
        <div style={{ display:"flex", background:"rgba(255,255,255,0.04)", borderRadius:10, padding:4, marginBottom:28, border:`1px solid ${THEME.border}` }}>
          {["login","signup"].map(m => (
            <button key={m} onClick={() => { setMode(m); setErrors({}); }} style={{
              flex:1, padding:"9px 0",
              background: mode===m ? THEME.primary : "transparent",
              border:"none", borderRadius:8,
              color: mode===m ? "#fff" : THEME.textMuted,
              fontFamily:"'Rajdhani', sans-serif",
              fontSize:14, fontWeight:700, letterSpacing:"0.08em", textTransform:"uppercase",
              cursor:"pointer", transition:"all 0.2s",
              boxShadow: mode===m ? `0 0 16px ${THEME.primaryGlow}` : "none",
            }}>
              {m === "login" ? "⚔️ Login" : "🛡️ Sign Up"}
            </button>
          ))}
        </div>

        {mode === "signup" && (
          <GlowInput label="Warrior Name" value={form.username} onChange={v => setField("username",v)} placeholder="Choose your legend" icon="🗡️" error={errors.username} />
        )}
        <GlowInput label="Email" type="email" value={form.email} onChange={v => setField("email",v)} placeholder="your@email.com" icon="✉️" error={errors.email} />
        <GlowInput label="Password" type="password" value={form.password} onChange={v => setField("password",v)} placeholder="Secret passphrase" icon="🔒" error={errors.password} />
        {mode === "signup" && (
          <GlowInput label="Confirm Password" type="password" value={form.confirm} onChange={v => setField("confirm",v)} placeholder="Repeat passphrase" icon="🔑" error={errors.confirm} />
        )}

        <div style={{ marginTop:8 }}>
          <GlowButton onClick={handleSubmit} loading={loading}>
            {mode === "login" ? "⚔️ Enter the Verse" : "🚀 Begin Your Quest"}
          </GlowButton>
        </div>

        {mode === "login" && (
          <p style={{ textAlign:"center", marginTop:16, color:THEME.textMuted, fontSize:13, fontFamily:"'Rajdhani', sans-serif" }}>
            <span style={{ color:THEME.primary, cursor:"pointer" }} onClick={() => {}}>Forgot password?</span>
          </p>
        )}

        {/* Demo hint */}
        <div style={{ marginTop:20, padding:"10px 14px", background:"rgba(124,111,247,0.07)", borderRadius:8, border:`1px solid rgba(124,111,247,0.2)`, textAlign:"center" }}>
          <p style={{ color:THEME.textMuted, fontSize:12, fontFamily:"'Rajdhani', sans-serif" }}>
            🎮 <span style={{ color:THEME.textSecondary }}>Demo mode</span> — fill any email &amp; 6+ char password to continue
          </p>
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Rajdhani:wght@400;500;600;700&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slideUp { from { opacity:0; transform:translateY(30px); } to { opacity:1; transform:translateY(0); } }
        @keyframes shake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-8px)} 40%{transform:translateX(8px)} 60%{transform:translateX(-5px)} 80%{transform:translateX(5px)} }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.6} }
        * { box-sizing: border-box; }
        input::placeholder { color: #555570; }
        input::-webkit-input-placeholder { color: #555570; }
        body { margin:0; }
      `}</style>
    </div>
  );
}

// ─── SIDEBAR NAV ──────────────────────────────────────────────────────────────
const NAV_ITEMS = [
  { id:"dashboard", icon:"🏠", label:"Dashboard" },
  { id:"timer",     icon:"⏱️",  label:"Study Timer" },
  { id:"quests",    icon:"📋",  label:"Quests" },
  { id:"boss",      icon:"👹",  label:"Boss Battle" },
  { id:"shop",      icon:"🛒",  label:"Shop" },
  { id:"leaderboard",icon:"🏆", label:"Leaderboard" },
  { id:"profile",   icon:"👤",  label:"Profile" },
];

function Sidebar({ active, onNav, user, onLogout }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <div style={{
      width: collapsed ? 64 : 220,
      minHeight:"100vh",
      background: THEME.bgCard,
      borderRight:`1px solid ${THEME.border}`,
      display:"flex", flexDirection:"column",
      transition:"width 0.25s ease",
      overflow:"hidden",
      position:"relative",
      zIndex:10,
      flexShrink:0,
    }}>
      {/* Logo area */}
      <div style={{ padding: collapsed?"14px 0":"20px 16px", borderBottom:`1px solid ${THEME.border}`, display:"flex", alignItems:"center", justifyContent: collapsed?"center":"space-between", gap:8 }}>
        {!collapsed && <Logo />}
        <button onClick={() => setCollapsed(c => !c)} style={{
          background:"none", border:"none", color:THEME.textMuted, cursor:"pointer", fontSize:18, padding:6, borderRadius:6, flexShrink:0
        }}>
          {collapsed ? "▶" : "◀"}
        </button>
      </div>

      {/* XP bar (when expanded) */}
      {!collapsed && (
        <div style={{ padding:"12px 16px", borderBottom:`1px solid ${THEME.border}` }}>
          <XPBar current={user.xp} max={user.xpMax} level={user.level} />
        </div>
      )}

      {/* Nav items */}
      <nav style={{ flex:1, padding:"12px 8px", display:"flex", flexDirection:"column", gap:4 }}>
        {NAV_ITEMS.map(item => {
          const isActive = active === item.id;
          return (
            <button key={item.id} onClick={() => onNav(item.id)} style={{
              display:"flex", alignItems:"center", gap:12,
              padding: collapsed ? "10px 0" : "10px 12px",
              justifyContent: collapsed ? "center" : "flex-start",
              background: isActive ? `linear-gradient(90deg, rgba(124,111,247,0.2), rgba(124,111,247,0.05))` : "none",
              border: isActive ? `1px solid rgba(124,111,247,0.3)` : "1px solid transparent",
              borderRadius:10, width:"100%",
              color: isActive ? THEME.primary : THEME.textMuted,
              cursor:"pointer", transition:"all 0.2s",
              fontSize:14, fontFamily:"'Rajdhani', sans-serif", fontWeight:600, letterSpacing:"0.04em",
            }}>
              <span style={{ fontSize:18, flexShrink:0 }}>{item.icon}</span>
              {!collapsed && <span>{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Logout */}
      <div style={{ padding:"12px 8px", borderTop:`1px solid ${THEME.border}` }}>
        <button onClick={onLogout} style={{
          display:"flex", alignItems:"center", gap:12,
          justifyContent: collapsed?"center":"flex-start",
          padding: collapsed?"10px 0":"10px 12px",
          background:"none", border:"1px solid transparent",
          borderRadius:10, width:"100%",
          color:THEME.textMuted, cursor:"pointer",
          fontSize:14, fontFamily:"'Rajdhani', sans-serif", fontWeight:600,
          transition:"all 0.2s",
        }}
          onMouseEnter={e => { e.currentTarget.style.color = THEME.secondary; e.currentTarget.style.borderColor = "rgba(255,107,107,0.3)"; }}
          onMouseLeave={e => { e.currentTarget.style.color = THEME.textMuted; e.currentTarget.style.borderColor = "transparent"; }}
        >
          <span style={{ fontSize:18 }}>🚪</span>
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );
}

// ─── DASHBOARD PAGE ───────────────────────────────────────────────────────────
function DashboardPage({ user }) {
  const [greeting] = useState(() => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 18) return "Good afternoon";
    return "Good evening";
  });

  const missions = [
    { id:1, title:"Study for 25 minutes", xp:50, done:false, icon:"⏱️" },
    { id:2, title:"Complete 3 study sessions", xp:150, done:false, icon:"🔥" },
    { id:3, title:"Add 5 study tasks", xp:75, done:false, icon:"📝" },
    { id:4, title:"Maintain your streak", xp:100, done:false, icon:"⚡" },
  ];

  return (
    <div style={{ padding:"28px 32px", maxWidth:960, margin:"0 auto" }}>
      {/* Header */}
      <div style={{ marginBottom:32 }}>
        <p style={{ color:THEME.textMuted, fontSize:13, letterSpacing:"0.1em", textTransform:"uppercase", fontFamily:"'Rajdhani', sans-serif", marginBottom:4 }}>
          {greeting}, Warrior
        </p>
        <h1 style={{ fontFamily:"'Orbitron', monospace", fontSize:28, fontWeight:900, color:THEME.textPrimary, margin:0 }}>
          Welcome back, <span style={{ background:`linear-gradient(90deg, ${THEME.primary}, ${THEME.accent})`, WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" }}>{user.username}</span>
        </h1>
        <p style={{ color:THEME.textMuted, marginTop:8, fontFamily:"'Rajdhani', sans-serif", fontSize:15 }}>
          Your adventure continues. Ready to level up today?
        </p>
      </div>

      {/* Stat cards */}
      <div style={{ display:"flex", gap:14, flexWrap:"wrap", marginBottom:28 }}>
        <StatCard icon="⚡" label="Total XP" value={user.xp.toLocaleString()} color={THEME.primary} glow={THEME.primaryGlow} />
        <StatCard icon="🔥" label="Day Streak" value={user.streak} color="#ff6b35" glow="rgba(255,107,53,0.3)" />
        <StatCard icon="💰" label="Coins" value={user.coins} color={THEME.gold} glow="rgba(255,215,0,0.2)" />
        <StatCard icon="📖" label="Sessions" value={user.totalSessions} color={THEME.accent} glow={THEME.accentGlow} />
      </div>

      {/* Boss preview + Missions row */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1.3fr", gap:16, marginBottom:28 }}>
        {/* Boss card */}
        <div style={{ background:THEME.bgCard, border:`1px solid ${THEME.border}`, borderRadius:16, padding:"22px 24px", position:"relative", overflow:"hidden" }}>
          <div style={{ position:"absolute", top:-40, right:-40, width:120, height:120, borderRadius:"50%", background:"rgba(255,107,107,0.08)" }} />
          <div style={{ position:"absolute", top:0, left:0, right:0, height:2, background:`linear-gradient(90deg, transparent, ${THEME.secondary}, transparent)` }} />
          <p style={{ color:THEME.secondary, fontSize:11, letterSpacing:"0.12em", textTransform:"uppercase", fontFamily:"'Rajdhani', sans-serif", marginBottom:8 }}>⚠️ Active Boss</p>
          <h3 style={{ fontFamily:"'Orbitron', monospace", fontSize:18, fontWeight:900, color:THEME.textPrimary, margin:"0 0 6px" }}>Final Exams</h3>
          <div style={{ margin:"14px 0 8px" }}>
            <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
              <span style={{ color:THEME.textMuted, fontSize:12, fontFamily:"'Rajdhani', sans-serif" }}>Boss HP</span>
              <span style={{ color:THEME.secondary, fontSize:12, fontFamily:"'Orbitron', monospace" }}>1000 / 1000</span>
            </div>
            <div style={{ height:10, background:THEME.border, borderRadius:999, overflow:"hidden" }}>
              <div style={{ width:"100%", height:"100%", background:`linear-gradient(90deg, ${THEME.secondary}, #ff4444)`, borderRadius:999, boxShadow:"0 0 8px rgba(255,107,107,0.5)" }} />
            </div>
          </div>
          <p style={{ color:THEME.textMuted, fontSize:12, fontFamily:"'Rajdhani', sans-serif", marginTop:10 }}>
            💡 Start a study session to deal damage!
          </p>
        </div>

        {/* Daily missions */}
        <div style={{ background:THEME.bgCard, border:`1px solid ${THEME.border}`, borderRadius:16, padding:"22px 24px" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
            <h3 style={{ fontFamily:"'Orbitron', monospace", fontSize:15, fontWeight:700, color:THEME.textPrimary, margin:0 }}>Daily Missions</h3>
            <span style={{ color:THEME.textMuted, fontSize:12, fontFamily:"'Rajdhani', sans-serif" }}>0 / {missions.length}</span>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {missions.map(m => (
              <div key={m.id} style={{ display:"flex", alignItems:"center", gap:12, padding:"10px 12px", background:"rgba(255,255,255,0.02)", borderRadius:10, border:`1px solid ${THEME.border}` }}>
                <span style={{ fontSize:16 }}>{m.icon}</span>
                <span style={{ flex:1, color: m.done ? THEME.textMuted : THEME.textPrimary, fontSize:13, fontFamily:"'Rajdhani', sans-serif", textDecoration: m.done ? "line-through" : "none" }}>{m.title}</span>
                <span style={{ color:THEME.primary, fontSize:11, fontFamily:"'Orbitron', monospace", whiteSpace:"nowrap" }}>+{m.xp} XP</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Getting started callout */}
      <div style={{
        background:`linear-gradient(135deg, rgba(124,111,247,0.1), rgba(0,212,170,0.05))`,
        border:`1px solid rgba(124,111,247,0.3)`,
        borderRadius:16, padding:"22px 28px",
        display:"flex", alignItems:"center", gap:20,
      }}>
        <span style={{ fontSize:40 }}>🚀</span>
        <div style={{ flex:1 }}>
          <h3 style={{ fontFamily:"'Orbitron', monospace", fontSize:16, color:THEME.textPrimary, margin:"0 0 6px" }}>Ready to start your first session?</h3>
          <p style={{ color:THEME.textMuted, fontSize:13, fontFamily:"'Rajdhani', sans-serif", margin:0 }}>
            Head to the Study Timer to begin earning XP, maintaining your streak, and dealing damage to the boss!
          </p>
        </div>
        <div style={{ background:`linear-gradient(135deg, ${THEME.primary}, ${THEME.accent})`, borderRadius:10, padding:"10px 22px", fontFamily:"'Rajdhani', sans-serif", fontWeight:700, color:"#fff", fontSize:14, letterSpacing:"0.06em", cursor:"pointer", whiteSpace:"nowrap" }}>
          Start Timer →
        </div>
      </div>
    </div>
  );
}

// ─── COMING SOON PAGE ─────────────────────────────────────────────────────────
function ComingSoonPage({ title, icon, phase }) {
  return (
    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", minHeight:"60vh", gap:20, padding:40 }}>
      <div style={{ fontSize:64 }}>{icon}</div>
      <h2 style={{ fontFamily:"'Orbitron', monospace", fontSize:24, color:THEME.textPrimary, margin:0, textAlign:"center" }}>{title}</h2>
      <div style={{ background:`rgba(124,111,247,0.1)`, border:`1px solid rgba(124,111,247,0.3)`, borderRadius:12, padding:"12px 24px" }}>
        <p style={{ color:THEME.primary, fontFamily:"'Rajdhani', sans-serif", fontSize:14, letterSpacing:"0.1em", textTransform:"uppercase", margin:0 }}>
          🔧 Coming in Phase {phase}
        </p>
      </div>
      <p style={{ color:THEME.textMuted, fontFamily:"'Rajdhani', sans-serif", fontSize:15, textAlign:"center", maxWidth:400 }}>
        This feature is being built. Stay tuned as we develop each phase of StudyVerse!
      </p>
    </div>
  );
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function StudyVerse() {
  const [user, setUser] = useState(null);
  const [activePage, setActivePage] = useState("dashboard");

  const handleLogin = (userData) => setUser(userData);
  const handleLogout = () => { setUser(null); setActivePage("dashboard"); };

  if (!user) return <AuthScreen onLogin={handleLogin} />;

  const renderPage = () => {
    switch (activePage) {
      case "dashboard":    return <DashboardPage user={user} />;
      case "timer":        return <ComingSoonPage title="Study Timer" icon="⏱️" phase={2} />;
      case "quests":       return <ComingSoonPage title="Quests & Tasks" icon="📋" phase={2} />;
      case "boss":         return <ComingSoonPage title="Boss Battles" icon="👹" phase={3} />;
      case "shop":         return <ComingSoonPage title="Coin Shop" icon="🛒" phase={3} />;
      case "leaderboard":  return <ComingSoonPage title="Leaderboard" icon="🏆" phase={3} />;
      case "profile":      return <ComingSoonPage title="Profile & Stats" icon="👤" phase={4} />;
      default:             return <DashboardPage user={user} />;
    }
  };

  return (
    <div style={{ display:"flex", minHeight:"100vh", background:THEME.bg, color:THEME.textPrimary, position:"relative" }}>
      <GlowOrbs />
      <ParticleField />

      {/* Sidebar */}
      <Sidebar active={activePage} onNav={setActivePage} user={user} onLogout={handleLogout} />

      {/* Main content */}
      <div style={{ flex:1, overflowY:"auto", position:"relative", zIndex:1 }}>
        {/* Top bar */}
        <div style={{
          padding:"14px 28px",
          borderBottom:`1px solid ${THEME.border}`,
          display:"flex", alignItems:"center", justifyContent:"space-between",
          background:`rgba(10,10,15,0.8)`,
          backdropFilter:"blur(12px)",
          position:"sticky", top:0, zIndex:20,
        }}>
          <div style={{ display:"flex", alignItems:"center", gap:12 }}>
            <span style={{ fontSize:18 }}>{NAV_ITEMS.find(n=>n.id===activePage)?.icon}</span>
            <span style={{ fontFamily:"'Orbitron', monospace", fontSize:14, fontWeight:700, color:THEME.textPrimary, textTransform:"uppercase", letterSpacing:"0.08em" }}>
              {NAV_ITEMS.find(n=>n.id===activePage)?.label}
            </span>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:16 }}>
            {/* Coins */}
            <div style={{ display:"flex", alignItems:"center", gap:6, background:THEME.bgCard, border:`1px solid ${THEME.border}`, borderRadius:8, padding:"6px 12px" }}>
              <span style={{ fontSize:14 }}>💰</span>
              <span style={{ fontFamily:"'Orbitron', monospace", fontSize:12, color:THEME.gold }}>{user.coins}</span>
            </div>
            {/* Streak */}
            <div style={{ display:"flex", alignItems:"center", gap:6, background:THEME.bgCard, border:`1px solid ${THEME.border}`, borderRadius:8, padding:"6px 12px" }}>
              <span style={{ fontSize:14 }}>🔥</span>
              <span style={{ fontFamily:"'Orbitron', monospace", fontSize:12, color:"#ff6b35" }}>{user.streak}d</span>
            </div>
            {/* Avatar */}
            <div style={{
              width:34, height:34,
              background:`linear-gradient(135deg, ${THEME.primary}, ${THEME.accent})`,
              borderRadius:"50%",
              display:"flex", alignItems:"center", justifyContent:"center",
              fontSize:16, border:`2px solid ${THEME.border}`,
              cursor:"pointer",
            }} onClick={() => setActivePage("profile")}>
              {user.username[0].toUpperCase()}
            </div>
          </div>
        </div>

        {renderPage()}
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@700;900&family=Rajdhani:wght@400;500;600;700&display=swap');
        @keyframes spin { to { transform: rotate(360deg); } }
        * { box-sizing: border-box; margin:0; padding:0; scrollbar-width:thin; scrollbar-color: ${THEME.border} transparent; }
        ::-webkit-scrollbar { width:6px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${THEME.border}; border-radius:3px; }
      `}</style>
    </div>
  );
}
