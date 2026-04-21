// ── Servidor WebSocket para widgets Pokémon ───────────────
// Ejecuta con: node server.cjs

const http      = require("http");
const WebSocket = require("ws");

const PORT = 8765;

const server = http.createServer((req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");

  if (req.method === "OPTIONS") { res.writeHead(204); res.end(); return; }

  const broadcast = (msg) => {
    wss.clients.forEach((c) => {
      if (c.readyState === WebSocket.OPEN) c.send(msg);
    });
  };

  const url = req.url.split("?")[0];

  // ── Ruleta ──────────────────────────────────────────────
  if (url === "/spin") {
    broadcast("spin");
    console.log("🎰 Spin enviado");
    res.writeHead(200); res.end("ok");

  } else if (url === "/reset") {
    broadcast("reset");
    console.log("🔄 Reset enviado");
    res.writeHead(200); res.end("ok");

  // ── Votación ────────────────────────────────────────────
  } else if (url === "/startvote") {
    broadcast("startvote");
    console.log("🗳️  Votación iniciada");
    res.writeHead(200); res.end("ok");

  } else if (url.startsWith("/vote/")) {
    const pokemon = url.slice(6).toLowerCase();
    broadcast(`vote:${pokemon}`);
    console.log(`✅ Voto: ${pokemon}`);
    res.writeHead(200); res.end("ok");

  } else {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("Servidor widgets OK ✅");
  }
});

const wss = new WebSocket.Server({ server });
wss.on("connection", (ws) => {
  console.log("🟢 Widget conectado");
  ws.on("close", () => console.log("🔴 Widget desconectado"));
});

server.listen(PORT, () => {
  console.log("");
  console.log("╔══════════════════════════════════════════╗");
  console.log("║     SERVIDOR WIDGETS POKÉMON ✅          ║");
  console.log(`║  Puerto: ${PORT}                           ║`);
  console.log("╠══════════════════════════════════════════╣");
  console.log("║  Ruleta:    GET /spin                    ║");
  console.log("║  Votación:  GET /startvote               ║");
  console.log("║  Voto chat: GET /vote/pikachu            ║");
  console.log("╚══════════════════════════════════════════╝");
  console.log("");
});
