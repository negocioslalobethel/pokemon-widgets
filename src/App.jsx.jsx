import { useState, useEffect, useLayoutEffect, useRef } from "react";

const TOTAL_POKEMON = 15;
const N      = 12;
const ORBIT  = 250;
const CARD   = 76;
const TEAM   = 48;
const SLIDE  = ORBIT + CARD + 80;
const eo4    = (t) => 1 - (1 - t) ** 4;

const COLORS = [
  "#FF4757","#2ED573","#1E90FF","#FFA502",
  "#FF6B81","#7BED9F","#70A1FF","#FFD32A",
  "#A855F7","#F43F5E","#10B981","#F59E0B",
];

const pickRandom = () => {
  const all = Array.from({ length: TOTAL_POKEMON }, (_, i) => i + 1);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, N).map((n, i) => ({
    id: i, src: `/pokemon/${n}.png`, color: COLORS[i % COLORS.length], num: n,
  }));
};

// Partículas de confetti — posiciones radiales
const SPARKS = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * 360;
  const dist  = 80 + Math.random() * 50;
  return { angle, dist, size: 6 + Math.random() * 8, color: COLORS[i % COLORS.length] };
});

export default function Widget() {
  const cardsRef = useRef(pickRandom());
  const teamRef  = useRef([]);
  const cardEls  = useRef([]);
  const rotRef   = useRef(0);
  const spinRef  = useRef(false);
  const spinImpl = useRef(null);
  const animRef  = useRef(null);
  const audioRef = useRef(null);

  const [cards,    setCards]    = useState(() => pickRandom());
  const [team,     setTeam]     = useState([]);
  const [winner,   setWinner]   = useState(null);
  const [busy,     setBusy]     = useState(false);
  const [sliding,  setSliding]  = useState("out");
  const [sparkling,setSparkling]= useState(false);

  useEffect(() => { cardsRef.current = cards; }, [cards]);
  useEffect(() => { teamRef.current  = team;  }, [team]);

  // Precargar audio
  useEffect(() => {
    audioRef.current = new Audio("/Giro.mp3");
    audioRef.current.loop = true;
    return () => { audioRef.current?.pause(); };
  }, []);

  /* ── DOM card update ─────────────────────────────────── */
  const updateDom = (rot) => {
    const arc = (2 * Math.PI) / N;
    cardEls.current.forEach((el, i) => {
      if (!el) return;
      const angle = i * arc + rot;
      const x     = ORBIT * Math.cos(angle);
      const y     = ORBIT * Math.sin(angle);
      const raw   = ((angle - Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
      const nd    = Math.min(raw, 2 * Math.PI - raw) / Math.PI;
      const col   = cardsRef.current[i]?.color ?? COLORS[i];
      const act   = nd < 0.09;

      el.style.right      = `${(-x - CARD / 2).toFixed(1)}px`;
      el.style.top        = `calc(50% + ${(y - CARD / 2).toFixed(1)}px)`;
      el.style.transform  = `scale(${(1 - nd * 0.38).toFixed(4)})`;
      el.style.opacity    = (1 - nd * 0.50).toFixed(4);
      el.style.zIndex     = String(Math.round(5 + (1 - nd) * 20));
      el.style.background = "rgba(255,255,255,0.95)";
      el.style.border     = `3px solid ${act ? "#FFD700" : col}`;
      el.style.boxShadow  = act
        ? `0 0 28px ${col}cc, 0 0 56px ${col}55`
        : "0 2px 8px rgba(0,0,0,0.15)";
    });
  };

  useLayoutEffect(() => { updateDom(rotRef.current); }, [cards]);

  /* ── Spin ─────────────────────────────────────────────── */
  spinImpl.current = () => {
    if (spinRef.current || teamRef.current.length >= 6) return;

    // 1. Nuevas imágenes — DOM directo
    const newCards = pickRandom();
    cardsRef.current = newCards;
    cardEls.current.forEach((el, i) => {
      if (!el) return;
      const img = el.querySelector("img");
      if (img) img.src = newCards[i].src;
      el.style.background = "rgba(255,255,255,0.95)";
      el.style.border     = "3px solid " + newCards[i].color;
    });
    rotRef.current = 0;

    // 2. Slide IN + sonido
    setSliding("in");
    setWinner(null);
    setSparkling(false);
    setBusy(true);
    spinRef.current = true;

    setTimeout(() => {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      }
    }, 700);

    // 3. Calcular giro
    const arc = (2 * Math.PI) / N;
    const seg = Math.floor(Math.random() * N);
    const tgt = Math.PI - seg * arc;
    const xtr = (8 + Math.random() * 5) * 2 * Math.PI;
    const k   = Math.ceil((xtr - tgt) / (2 * Math.PI));
    const fin = tgt + k * 2 * Math.PI;
    const dur = 4800 + Math.random() * 700;

    setTimeout(() => {
      const t0 = performance.now();
      const frame = (now) => {
        const p = Math.min((now - t0) / dur, 1);
        const c = fin * eo4(p);
        rotRef.current = c;
        updateDom(c);
        if (p < 1) {
          animRef.current = requestAnimationFrame(frame);
        } else {
          // Detener sonido
          if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
          }
          const norm = ((Math.PI - fin) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
          const won  = cardsRef.current[Math.floor(norm / arc) % N];
          spinRef.current = false;
          setBusy(false);
          setWinner(won);
          setSparkling(true);
          setTeam((prev) => prev.length < 6 ? [...prev, won] : prev);
          setCards([...cardsRef.current]);

          setTimeout(() => setSparkling(false), 1200);
          setTimeout(() => setSliding("out"), 4500);
        }
      };
      animRef.current = requestAnimationFrame(frame);
    }, 700);
  };

  /* ── WebSocket ─────────────────────────────────────────── */
  useEffect(() => {
    let ws, retryTimeout;
    const connect = () => {
      try {
        ws = new WebSocket("ws://localhost:8765");
        ws.onopen    = () => console.log("✅ Conectado");
        ws.onmessage = (e) => {
          if (e.data === "spin")  spinImpl.current?.();
          if (e.data === "reset") { setTeam([]); setWinner(null); setSliding("out"); }
        };
        ws.onclose = () => { retryTimeout = setTimeout(connect, 3000); };
        ws.onerror = () => ws.close();
      } catch { retryTimeout = setTimeout(connect, 3000); }
    };
    connect();
    const params = new URLSearchParams(window.location.search);
    if (params.get("spin") === "1") setTimeout(() => spinImpl.current?.(), 300);
    return () => { clearTimeout(retryTimeout); ws?.close(); };
  }, []);

  /* ── Render ────────────────────────────────────────────── */
  const arc0 = (2 * Math.PI) / N;
  const slideStyle = {
    transform:  sliding === "in" ? "translateX(0)" : `translateX(${SLIDE}px)`,
    transition: sliding === "in"
      ? "transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)"
      : "transform 0.55s cubic-bezier(0.55, 0, 1, 0.45)",
  };

  // Posición del ganador: centro del círculo (9 o'clock = right: ORBIT del contenedor)
  const WINNER_SIZE = 110;
  const winnerRight = ORBIT - WINNER_SIZE / 2;

  return (
    <div style={{
      width:"100%", height:"100vh", position:"relative",
      overflow:"hidden", background:"transparent",
      fontFamily:"'Press Start 2P', monospace",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet"/>
      <style>{`
        @keyframes glow { 0%,100%{box-shadow:0 0 6px rgba(255,215,0,.3)} 50%{box-shadow:0 0 20px rgba(255,215,0,.7)} }
        @keyframes winnerPulse {
          0%,100% { transform:scale(1);    box-shadow:0 0 20px rgba(255,215,0,0.6); }
          50%      { transform:scale(1.08); box-shadow:0 0 50px rgba(255,215,0,1),0 0 80px rgba(255,215,0,0.4); }
        }
        @keyframes sparkOut {
          0%   { transform:translate(0,0) scale(1); opacity:1; }
          100% { transform:translate(var(--tx),var(--ty)) scale(0); opacity:0; }
        }
        @keyframes winnerEntry {
          0%   { opacity:0; transform:scale(0.5); }
          60%  { transform:scale(1.15); }
          100% { opacity:1; transform:scale(1); }
        }
      `}</style>

      <div style={{ position:"absolute", inset:0, ...slideStyle }}>

        {/* Orbit arc */}
        <svg style={{ position:"absolute", right:0, top:"50%", transform:"translateY(-50%)",
          overflow:"visible", width:0, height:0, zIndex:1, pointerEvents:"none" }}>
          <path d={`M 0 ${-ORBIT} A ${ORBIT} ${ORBIT} 0 0 0 0 ${ORBIT}`}
            fill="none" stroke="rgba(124,58,237,0.18)" strokeWidth="2" strokeDasharray="10 8"/>
        </svg>

        {/* Pointer */}
        <div style={{
          position:"absolute", right:ORBIT+55, top:"50%", transform:"translateY(-50%)",
          width:0, height:0,
          borderTop:"16px solid transparent",
          borderBottom:"16px solid transparent",
          borderLeft:"26px solid #FFD700",
          filter:"drop-shadow(0 0 10px rgba(255,215,0,1))",
          zIndex:30, pointerEvents:"none",
        }}/>

        {/* Cards */}
        {cards.map((card, i) => {
          const angle = i * arc0;
          const x = ORBIT * Math.cos(angle);
          const y = ORBIT * Math.sin(angle);
          const raw = ((angle - Math.PI) % (2*Math.PI) + 2*Math.PI) % (2*Math.PI);
          const nd  = Math.min(raw, 2*Math.PI-raw) / Math.PI;
          return (
            <div key={i} ref={(el) => { cardEls.current[i] = el; }}
              style={{
                position:"absolute",
                right: -x - CARD/2, top:`calc(50% + ${y - CARD/2}px)`,
                width:CARD, height:CARD, borderRadius:18,
                border:`3px solid ${card.color}`,
                background:"rgba(255,255,255,0.95)",
                overflow:"hidden",
                display:"flex", alignItems:"center", justifyContent:"center",
                padding:5, boxSizing:"border-box",
                transform:`scale(${(1-nd*0.38).toFixed(3)})`,
                transformOrigin:"center",
                opacity:(1-nd*0.50).toFixed(3),
                zIndex:Math.round(5+(1-nd)*20),
                boxShadow:nd<0.09?`0 0 28px ${card.color}cc,0 0 56px ${card.color}55`:"0 2px 8px rgba(0,0,0,0.15)",
              }}>
              <img src={card.src} alt="" style={{width:"100%",height:"100%",objectFit:"contain"}}/>
            </div>
          );
        })}

        {/* Ganador — dentro del círculo, parpadeando */}
        {winner && !busy && (
          <div style={{
            position:"absolute",
            right: winnerRight,
            top:`calc(50% - ${WINNER_SIZE/2}px)`,
            width:WINNER_SIZE, height:WINNER_SIZE,
            borderRadius:22,
            border:`4px solid ${winner.color}`,
            background:"rgba(255,255,255,0.98)",
            overflow:"hidden",
            display:"flex", alignItems:"center", justifyContent:"center",
            padding:6, boxSizing:"border-box",
            zIndex:40,
            animation:"winnerEntry 0.5s ease forwards, winnerPulse 1.2s ease-in-out 0.5s infinite",
          }}>
            <img src={winner.src} alt=""
              style={{width:"100%",height:"100%",objectFit:"contain"}}/>
          </div>
        )}

        {/* Partículas de confetti */}
        {sparkling && SPARKS.map((s, i) => (
          <div key={i} style={{
            position:"absolute",
            right: winnerRight + WINNER_SIZE/2 - s.size/2,
            top:`calc(50% - ${s.size/2}px)`,
            width:s.size, height:s.size,
            borderRadius:"50%",
            background:s.color,
            zIndex:45,
            "--tx": `${Math.cos(s.angle*Math.PI/180)*s.dist}px`,
            "--ty": `${Math.sin(s.angle*Math.PI/180)*s.dist}px`,
            animation:`sparkOut 1s ease-out forwards`,
            animationDelay:`${i*0.05}s`,
          }}/>
        ))}

        {/* Team slots */}
        <div style={{
          position:"absolute", right:ORBIT+70, bottom:"8%",
          display:"flex", gap:6, zIndex:15,
        }}>
          {Array.from({length:6}).map((_,i) => {
            const m = team[i];
            return (
              <div key={i} style={{
                width:TEAM, height:TEAM, borderRadius:12,
                border:`2px solid ${m?"#FFD700":"rgba(124,58,237,0.35)"}`,
                background:"rgba(255,255,255,0.9)",
                overflow:"hidden",
                display:"flex", alignItems:"center", justifyContent:"center",
                padding:3, boxSizing:"border-box",
                animation:m?"glow 2.8s ease-in-out infinite":"none",
              }}>
                {m
                  ? <img src={m.src} alt="" style={{width:"100%",height:"100%",objectFit:"contain"}}/>
                  : <span style={{fontSize:8,color:"rgba(124,58,237,0.3)"}}>{i+1}</span>
                }
              </div>
            );
          })}
        </div>

        {/* Reset */}
        {team.length > 0 && !busy && (
          <button onClick={() => { setTeam([]); setWinner(null); }}
            style={{
              position:"absolute", bottom:14, right:ORBIT+70,
              padding:"5px 10px", fontSize:6, fontFamily:"inherit",
              background:"rgba(255,255,255,0.9)",
              border:"1px solid rgba(239,68,68,0.5)",
              color:"#EF4444", cursor:"pointer", borderRadius:6, zIndex:20,
            }}>
            RESETEAR
          </button>
        )}
      </div>
    </div>
  );
}
