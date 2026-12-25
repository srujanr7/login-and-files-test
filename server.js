import crypto from "node:crypto";
import express from "express";
import { toNodeHandler, fromNodeHeaders } from "better-auth/node";
import { auth, mail } from "./auth.js";

const app = express();
const store = (path, init = {}) => fetch(process.env.DEPLOYINN_APP_URL + path, { ...init, headers: { Authorization: "Bearer " + process.env.DEPLOYINN_APP_TOKEN, ...init.headers } });
const member = async (req, res, next) => {
  const s = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  if (!s) return res.status(401).json({ error: "Log in first" });
  req.user = s.user; next();
};

app.all("/api/auth/*", toNodeHandler(auth));
app.post("/api/upload", member, express.raw({ type: () => true, limit: "25mb" }), async (req, res) => {
  const path = (req.query.private ? "private/" : "public/") + crypto.randomUUID() + "-" + String(req.query.name).replace(/[^\w.-]/g, "_").slice(-80);
  const r = await store("/files/" + path, { method: "PUT", headers: { "Content-Type": req.headers["content-type"] }, body: req.body });
  res.status(r.status).json(await r.json());
});
app.use(express.json());
app.post("/api/big", member, async (req, res) => {
  const r = await store("/uploads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: "private/big.bin", size: req.body.size, type: "application/octet-stream" }) });
  res.status(r.status).json(await r.json());
});
app.post("/api/link", member, async (req, res) => {
  const r = await store("/links", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ path: req.body.path, expiresIn: 300 }) });
  res.status(r.status).json(await r.json());
});
app.get("/api/files", member, async (_req, res) => { const r = await store("/files"); res.status(r.status).json(await r.json()); });
app.delete("/api/files", member, async (req, res) => { const r = await store("/files/" + req.query.path, { method: "DELETE" }); res.status(r.status).json(await r.json()); });
app.get("/api/mail", member, (_req, res) => res.json(mail.last));
app.get("/", (_req, res) => res.send("<!doctype html><title>Login and files test</title><h1>Login and files test</h1><p>A temporary app that checks login and uploads.</p>"));
app.listen(process.env.PORT || 8080, "0.0.0.0");
