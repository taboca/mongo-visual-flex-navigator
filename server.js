import express from "express";
import path from "path";
import fs from "fs";
import { MongoClient, ObjectId } from "mongodb";
import { fileURLToPath } from "url";

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, "dist");
const indexFile = path.join(distPath, "index.html");
const configPath = path.join(__dirname, "config.json");

let cachedConfig = loadConfig();
let cachedClient = null;

app.use(express.json());
app.use(express.static(distPath));

app.post("/api/connection", (req, res) => {
  const { url, user, password, database } = req.body || {};
  // Note: not writing to disk; this just updates runtime overrides.
  cachedConfig = {
    ...cachedConfig,
    mongo: {
      ...cachedConfig.mongo,
      url: url || cachedConfig.mongo?.url,
      user: user || cachedConfig.mongo?.user,
      password: password || cachedConfig.mongo?.password,
      database: database || cachedConfig.mongo?.database
    }
  };
  // eslint-disable-next-line no-console
  console.log("[connection] update request", { url, user, database });
  res.json({ ok: true, url, user, database, savedAt: new Date().toISOString() });
});

app.get("/api/health", (req, res) => {
  res.json({ ok: true, mongoUrl: cachedConfig.mongo?.url });
});

app.get("/api/collections", async (req, res) => {
  try {
    const db = await getDb();
    const collections = await db.listCollections().toArray();
    const names = collections.map((c) => c.name).sort();
    res.json({ ok: true, collections: names });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/api/collections/:name", async (req, res) => {
  const { name } = req.params;
  const limit = Math.min(parseInt(req.query.limit, 10) || 10, 50);
  try {
    const db = await getDb();
    const docs = await db.collection(name).find({}).limit(limit).toArray();
    const plainDocs = docs.map(cleanDoc);
    const fields = inferFields(docs);
    res.json({ ok: true, name, fields, items: plainDocs, count: plainDocs.length });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/command", async (req, res) => {
  const { command } = req.body || {};
  if (!command || typeof command !== "object") {
    return res.status(400).json({ ok: false, error: "command object required" });
  }
  try {
    const db = await getDb();
    const result = await db.command(command);
    res.json({ ok: true, result: cleanDoc(result) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/collections/:name/cart", async (req, res) => {
  const { name } = req.params;
  const { ids = [], action = "view" } = req.body || {};
  if (!Array.isArray(ids) || !ids.length) {
    return res.status(400).json({ ok: false, error: "ids array required" });
  }
  const parsedIds = ids.map(parseId);
  try {
    const db = await getDb();
    const coll = db.collection(name);
    if (action === "delete") {
      const result = await coll.deleteMany({ _id: { $in: parsedIds } });
      return res.json({
        ok: true,
        action,
        deletedCount: result.deletedCount || 0
      });
    }
    const docs = await coll
      .find({ _id: { $in: parsedIds } })
      .limit(100)
      .toArray();
    res.json({ ok: true, action: "view", items: docs.map(cleanDoc) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("*", (req, res) => {
  res.sendFile(indexFile);
});

const port = process.env.PORT || 4173;
app.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`db-flows running at http://localhost:${port}`);
});

function loadConfig() {
  try {
    const raw = fs.readFileSync(configPath, "utf-8");
    return JSON.parse(raw);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("Failed to read config.json, using defaults", err);
    return {
      mongo: {
        url: process.env.MONGO_URL || "mongodb://root:examplepassword@127.0.0.1:27017",
        user: process.env.MONGO_USER || "root",
        password: process.env.MONGO_PASSWORD || "examplepassword",
        database: process.env.MONGO_DB || "admin"
      },
      ui: {
        defaultLimit: 10
      }
    };
  }
}

async function getDb() {
  if (!cachedClient) {
    const url = cachedConfig.mongo?.url;
    if (!url) {
      throw new Error("Mongo URL missing");
    }
    cachedClient = new MongoClient(url, { serverSelectionTimeoutMS: 2000 });
    await cachedClient.connect();
  }
  const dbName = cachedConfig.mongo?.database || "admin";
  return cachedClient.db(dbName);
}

function inferFields(docs) {
  if (!docs.length) return [];
  const keys = new Set();
  docs.forEach((doc) => {
    Object.keys(doc || {}).forEach((key) => keys.add(key));
  });
  return Array.from(keys).map((key) => ({
    name: key,
    type: typeOfValue(docs[0]?.[key]),
    notes: ""
  }));
}

function typeOfValue(value) {
  if (value instanceof ObjectId) return "ObjectId";
  if (value instanceof Date) return "Date";
  if (Array.isArray(value)) return "Array";
  if (value === null || value === undefined) return "null";
  return typeof value === "object" ? "Object" : typeof value;
}

function cleanDoc(doc) {
  if (doc === null || doc === undefined) return doc;
  if (doc instanceof ObjectId) return doc.toHexString();
  if (doc instanceof Date) return doc.toISOString();
  if (Array.isArray(doc)) return doc.map((v) => cleanDoc(v));
  if (typeof doc === "object") {
    return Object.entries(doc).reduce((acc, [k, v]) => {
      acc[k] = cleanDoc(v);
      return acc;
    }, {});
  }
  return doc;
}

function parseId(id) {
  if (typeof id === "string" && /^[a-fA-F0-9]{24}$/.test(id)) {
    return new ObjectId(id);
  }
  return id;
}
