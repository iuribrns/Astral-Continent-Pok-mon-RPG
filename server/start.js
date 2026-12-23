import { validateUploads } from "./media.js";
import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { resolve, extname, sep } from "node:path";
import { backend } from "./api.js";
const api = backend(
  process.env.DB_FILE || "astral.sqlite",
  process.env.FIRST_INVITE,
);
const root = resolve("dist");
const types = {
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".html": "text/html; charset=utf-8",
  ".woff2": "font/woff2",
  ".md": "text/plain; charset=utf-8",
};
const attempts = new Map();
// Somente um sinal. Os dados continuam passando pela projeção de cada conta.
const listeners = new Map();
function refreshOthers(auth) {
  for (const [res, key] of listeners) {
    if (key === auth) continue;
    try {
      api(key, { action: "checkSession" });
      res.write("atualizar\n");
    } catch {
      res.end();
      listeners.delete(res);
    }
  }
}
createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  const path = new URL(req.url, "http://localhost").pathname;
  if (path === "/api") {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      if (
        req.method !== "POST" ||
        req.headers["content-type"] !== "application/json"
      )
        throw Error("Requisição inválida");
      let body = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 16000000) throw Error("Arquivo grande demais");
      }
      const q = JSON.parse(body);
      if (["register", "login"].includes(q.action)) {
        const ip = req.socket.remoteAddress;
        const recent = (attempts.get(ip) || []).filter(
          (t) => Date.now() - t < 60000,
        );
        if (recent.length > 18) throw Error("Espere um minuto");
        attempts.set(ip, [...recent, Date.now()]);
      }
      const auth = req.headers.authorization?.slice(7) || "";
      if (
        ["world", "import", "save", "submit", "first", "decide"].includes(
          q.action,
        )
      ) {
        api(auth, { action: "checkSession" });
        await validateUploads(q);
      }
      if (q.action === "listen") {
        api(auth, { action: "checkSession" });
        res.setHeader("Content-Type", "text/plain");
        res.setHeader("X-Accel-Buffering", "no");
        res.write("aberto\n");
        listeners.set(res, auth);
        const timer = setTimeout(() => res.end(), 55000);
        res.on("close", () => {
          clearTimeout(timer);
          listeners.delete(res);
        });
        return;
      }
      res.end(JSON.stringify(api(auth, q)));
      if (
        [
          "world",
          "submit",
          "decide",
          "first",
          "review",
          "accept",
          "reward",
          "access",
        ].includes(q.action) ||
        q.config
      )
        refreshOthers(auth);
    } catch (e) {
      res.statusCode = 403;
      res.end(
        JSON.stringify({
          error:
            e.code || e.name !== "Error"
              ? "Operação ou dados inválidos"
              : e.message,
        }),
      );
    }
    return;
  }
  if (path === "/mode.json") {
    res.setHeader("Content-Type", "application/json");
    res.end('{"private":true}');
    return;
  }
  const file = resolve(root, "." + (path === "/" ? "/index.html" : path));
  if (
    !file.startsWith(root + sep) ||
    !statSync(file, { throwIfNoEntry: false })?.isFile()
  ) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader(
    "Content-Type",
    types[extname(file)] || "application/octet-stream",
  );
  createReadStream(file).pipe(res);
}).listen(+(process.env.PORT || 8080), process.env.HOST || "127.0.0.1");
