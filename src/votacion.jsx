import { useState, useEffect, useRef } from "react";

// ── Configuración ──────────────────────────────────────────
const TOTAL    = 20;   // total de pokemon en la carpeta /votos/
const SHOW     = 5;    // cuántos aparecen por votación
const DURATION = 60;   // segundos de votación

const COLORS = [
  "#FF4757","#2ED573","#1E90FF","#FFA502","#A855F7",
];

const CARD_W = 140;
const CARD_H = 160;

// Lista de pokemon disponibles — agrega o quita nombres según tu carpeta /votos/
const POKEMON_POOL = [
  "aromatisse","audino","azumarill","chimeco","dedenne",
  "furfrou","garbodor","machamp","meganium","pikachu",
  "pinsir","politoed","rotom","sandaconda","slowbro",
  "stunfisk","tucannon","vanilluxe","watchog","zoroark",
];

const pickRandom5 = () => {
  const shuffled = [...POKEMON_POOL].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, SHOW).map((name, i) => ({
    name,
    src: `/votos/${name}.png`,
    color: COLORS[i],
    votes: 0,
  }));
};

export default function Votacion() {
  const [options,   setOptions]   = useState([]);
  const [timeLeft,  setTimeLeft]  = useState(DURATION);
  const [phase,     setPhase]     = useState("hidden"); // hidden | voting | winner
  const [winner,    setWinner]    = useState(null);
  const [sliding,   setSliding]   = useState("out");    // out | in

  const optionsRef  = useRef([]);
  const phaseRef    = useRef("hidden");
  const timerRef    = useRef(null);
  const countRef    = useRef(DURATION);

  useEffect(() => { optionsRef.current = options; }, [options]);
  useEffect(() => { phaseRef.current   = phase;   }, [phase]);

  /* ── Iniciar votación ─────────────────────────────────── */
  const startVote = () => {
    if (phaseRef.current !== "hidden") return;

    const picked = pickRandom5();
    setOptions(picked);
    optionsRef.current = picked;
    setTimeLeft(DURATION);
    countRef.current = DURATION;
    setWinner(null);
    setPhase("voting");
    phaseRef.current = "voting";
    setSliding("in");

    timerRef.current = setInterval(() => {
      countRef.current -= 1;
      setTimeLeft(countRef.current);
      if (countRef.current <= 0) endVote();
    }, 1000);
  };

  /* ── Registrar voto ───────────────────────────────────── */
  const registerVote = (pokemonName) => {
    if (phaseRef.current !== "voting") return;
    const name = pokemonName.toLowerCase().trim();
    setOptions(prev => {
      const next = prev.map(p =>
        p.name === name ? { ...p, votes: p.votes + 1 } : p
      );
      optionsRef.current = next;
      return next;
    });
  };

  /* ── Terminar votación ────────────────────────────────── */
  const endVote = () => {
    clearInterval(timerRef.current);
    setPhase("winner");
    phaseRef.current = "winner";

    const opts = optionsRef.current;
    const max  = Math.max(...opts.map(p => p.votes));
    const won  = opts.find(p => p.votes === max) ?? opts[0];
    setWinner(won);

    // Ocultar después de 6 segundos
    setTimeout(() => {
      setSliding("out");
      setTimeout(() => {
        setPhase("hidden");
        phaseRef.current = "hidden";
        setOptions([]);
        setWinner(null);
      }, 700);
    }, 6000);
  };

  /* ── WebSocket ─────────────────────────────────────────── */
  useEffect(() => {
    let ws, retryTimeout;
    const connect = () => {
      try {
        ws = new WebSocket("ws://localhost:8765");
        ws.onmessage = (e) => {
          const msg = e.data;
          if (msg === "startvote") startVote();
          else if (msg.startsWith("vote:")) registerVote(msg.slice(5));
        };
        ws.onclose = () => { retryTimeout = setTimeout(connect, 3000); };
        ws.onerror = () => ws.close();
      } catch { retryTimeout = setTimeout(connect, 3000); }
    };
    window.startVote = startVote;
    connect();

    const params = new URLSearchParams(window.location.search);
    if (params.get("startvote") === "1") setTimeout(startVote, 300);

    return () => { clearTimeout(retryTimeout); ws?.close(); delete window.startVote; };
  }, []);

  /* ── Helpers ──────────────────────────────────────────── */
  const totalVotes = options.reduce((s, p) => s + p.votes, 0);
  const slideStyle = {
    transform:  sliding === "in" ? "translateY(0)" : "translateY(220px)",
    transition: sliding === "in"
      ? "transform 0.65s cubic-bezier(0.22,1,0.36,1)"
      : "transform 0.55s cubic-bezier(0.55,0,1,0.45)",
  };

  /* ── Render ────────────────────────────────────────────── */
  return (
    <div style={{
      width:"100%", height:"100vh", position:"relative",
      overflow:"hidden", background:"transparent",
      fontFamily:"'Press Start 2P', monospace",
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet"/>
      <style>{`
        @keyframes winnerEntry {
          0%   { opacity:0; transform:translate(-50%,-50%) scale(0.4); }
          60%  { transform:translate(-50%,-50%) scale(1.12); }
          100% { opacity:1; transform:translate(-50%,-50%) scale(1); }
        }
        @keyframes winnerPulse {
          0%,100% { box-shadow:0 0 30px rgba(255,215,0,0.6); }
          50%     { box-shadow:0 0 70px rgba(255,215,0,1),0 0 120px rgba(255,215,0,0.4); }
        }
        @keyframes sparkOut {
          0%   { transform:translate(0,0) scale(1); opacity:1; }
          100% { transform:translate(var(--tx),var(--ty)) scale(0); opacity:0; }
        }
        @keyframes barFill {
          from { width:0; }
        }
        @keyframes timerPulse {
          0%,100% { color:#FFD700; }
          50%     { color:#FF4757; }
        }
      `}</style>

      {/* ── Panel de votación (desliza desde abajo) ── */}
      {phase !== "hidden" && phase !== "winner" && (
        <div style={{
          position:"absolute", bottom:0, left:"50%",
          transform:"translateX(-50%)",
          width:"100%", maxWidth:900,
          ...slideStyle,
        }}>
          {/* Fondo del panel */}
          <div style={{
            background:"rgba(13,2,33,0.88)",
            borderTop:"3px solid rgba(124,58,237,0.6)",
            borderRadius:"20px 20px 0 0",
            padding:"18px 24px 20px",
          }}>
            {/* Header */}
            <div style={{
              display:"flex", justifyContent:"space-between",
              alignItems:"center", marginBottom:14,
            }}>
              <div style={{fontSize:8, color:"#A78BFA", letterSpacing:1}}>
                ⚡ VOTA CON <span style={{color:"#FFD700"}}>!nombre</span> EN EL CHAT
              </div>
              <div style={{
                fontSize:10,
                color: timeLeft <= 10 ? "#FF4757" : "#FFD700",
                animation: timeLeft <= 10 ? "timerPulse 0.8s ease-in-out infinite" : "none",
              }}>
                {timeLeft}s
              </div>
            </div>

            {/* Cards de Pokémon */}
            <div style={{
              display:"flex", gap:12, justifyContent:"center",
            }}>
              {options.map((p, i) => {
                const pct = totalVotes > 0 ? Math.round((p.votes/totalVotes)*100) : 0;
                return (
                  <div key={p.name} style={{
                    width:CARD_W, flexShrink:0,
                    display:"flex", flexDirection:"column",
                    alignItems:"center", gap:6,
                  }}>
                    {/* Card imagen */}
                    <div style={{
                      width:CARD_W, height:CARD_W,
                      borderRadius:18,
                      border:`3px solid ${p.color}`,
                      background:"rgba(255,255,255,0.95)",
                      overflow:"hidden",
                      display:"flex", alignItems:"center", justifyContent:"center",
                      padding:6, boxSizing:"border-box",
                      boxShadow: p.votes > 0 ? `0 0 18px ${p.color}99` : "0 2px 8px rgba(0,0,0,0.3)",
                      transition:"box-shadow 0.3s",
                    }}>
                      <img src={p.src} alt={p.name}
                        style={{width:"100%",height:"100%",objectFit:"contain"}}/>
                    </div>

                    {/* Nombre */}
                    <div style={{
                      fontSize:6, color:"#fff", textAlign:"center",
                      letterSpacing:0.5, textTransform:"capitalize",
                    }}>
                      !{p.name}
                    </div>

                    {/* Barra de votos */}
                    <div style={{
                      width:"100%", height:8,
                      borderRadius:4,
                      background:"rgba(255,255,255,0.15)",
                      overflow:"hidden",
                    }}>
                      <div style={{
                        height:"100%", borderRadius:4,
                        background:`linear-gradient(90deg,${p.color},${p.color}cc)`,
                        width:`${pct}%`,
                        transition:"width 0.4s ease",
                      }}/>
                    </div>

                    {/* Porcentaje y votos */}
                    <div style={{
                      fontSize:7, color:p.color, fontWeight:"bold",
                    }}>
                      {pct}% <span style={{color:"rgba(255,255,255,0.5)",fontSize:6}}>({p.votes})</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── Ganador en el centro ── */}
      {phase === "winner" && winner && (
        <>
          {/* Overlay oscuro */}
          <div style={{
            position:"absolute", inset:0,
            background:"rgba(0,0,0,0.55)",
            zIndex:40,
          }}/>

          {/* Card ganadora */}
          <div style={{
            position:"absolute",
            left:"50%", top:"50%",
            width:200, height:200,
            borderRadius:28,
            border:`5px solid ${winner.color}`,
            background:"rgba(255,255,255,0.98)",
            overflow:"hidden",
            display:"flex", alignItems:"center", justifyContent:"center",
            padding:10, boxSizing:"border-box",
            zIndex:50,
            animation:"winnerEntry 0.6s ease forwards, winnerPulse 1.2s ease-in-out 0.6s infinite",
          }}>
            <img src={winner.src} alt={winner.name}
              style={{width:"100%",height:"100%",objectFit:"contain"}}/>
          </div>

          {/* Nombre ganador */}
          <div style={{
            position:"absolute",
            left:"50%", top:"calc(50% + 120px)",
            transform:"translateX(-50%)",
            fontSize:10, color:"#FFD700",
            textTransform:"capitalize",
            textAlign:"center",
            zIndex:50,
            textShadow:"0 0 20px rgba(255,215,0,0.8)",
            animation:"winnerEntry 0.6s ease forwards",
          }}>
            ¡{winner.name.toUpperCase()}!
          </div>

          {/* Partículas */}
          {Array.from({length:16}).map((_,i) => {
            const angle = (i/16)*360;
            const dist  = 120 + Math.random()*60;
            const size  = 8 + Math.random()*10;
            return (
              <div key={i} style={{
                position:"absolute",
                left:`calc(50% - ${size/2}px)`,
                top:`calc(50% - ${size/2}px)`,
                width:size, height:size,
                borderRadius:"50%",
                background:COLORS[i%COLORS.length],
                zIndex:51,
                "--tx":`${Math.cos(angle*Math.PI/180)*dist}px`,
                "--ty":`${Math.sin(angle*Math.PI/180)*dist}px`,
                animation:"sparkOut 1.2s ease-out forwards",
                animationDelay:`${i*0.04}s`,
              }}/>
            );
          })}
        </>
      )}
    </div>
  );
}
