const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = Number(process.env.PORT || 3000);
const DEFAULT_NEON_URL =
  process.env.DATABASE_URL ||
  "postgresql://neondb_owner:npg_V3PU1JRFNclz@ep-winter-moon-bevugdbe-pooler.c-9.us-east-2.aws.neon.tech/neondb?sslmode=require";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon"
};

function cleanNeonConnStr(connStr) {
  return String(connStr || "")
    .trim()
    .replace(/([?&])channel_binding=[^&]*/gi, "")
    .replace(/\?&/, "?")
    .replace(/[?&]$/, "");
}

function getNeonEndpoints(connStr) {
  const url = new URL(connStr.replace(/^postgres(ql)?:\/\//i, "https://"));
  const directHost = url.hostname.replace("-pooler.", ".");
  const endpoints = [`https://${directHost}/sql`];
  if (url.hostname !== directHost) {
    endpoints.push(`https://${url.hostname}/sql`);
  }
  return endpoints;
}

function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Neon-Connection-String");
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 10 * 1024 * 1024) {
        reject(new Error("Payload too large"));
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  setCors(res);

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqPath = (req.url || "/").split("?")[0];

  if (req.method === "POST" && reqPath === "/api/sql") {
    try {
      const body = await readJsonBody(req);
      const rawConn = req.headers["neon-connection-string"] || DEFAULT_NEON_URL;
      const connStr = cleanNeonConnStr(rawConn);
      if (!connStr) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: "Missing Neon connection string" }));
        return;
      }

      const endpoints = getNeonEndpoints(connStr);
      let lastErr = null;
      for (const endpoint of endpoints) {
        try {
          const neonRes = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Neon-Connection-String": connStr
            },
            body: JSON.stringify({
              query: body.query,
              params: body.params || []
            })
          });
          const text = await neonRes.text();
          res.writeHead(neonRes.status, { "Content-Type": "application/json" });
          res.end(text);
          return;
        } catch (err) {
          lastErr = err;
        }
      }

      res.writeHead(502, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: lastErr ? lastErr.message : "Failed to reach Neon" }));
    } catch (err) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: err.message }));
    }
    return;
  }

  // Static file serving
  const safePath = decodeURIComponent(reqPath === "/" ? "/index.html" : reqPath);
  const fullPath = path.join(__dirname, safePath);

  if (!fullPath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not Found");
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    res.end(data);
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Timeverse Hackathon server running at http://127.0.0.1:${PORT}`);
  console.log(`Submission Portal: http://127.0.0.1:${PORT}/index.html`);
  console.log(`Judging Dashboard: http://127.0.0.1:${PORT}/jubging.html`);
});
