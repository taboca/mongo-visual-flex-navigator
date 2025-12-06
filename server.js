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
let activeMongo = selectMongoFromConfig(cachedConfig);

app.use(express.json());
app.use(express.static(distPath));

app.post("/api/connection", async (req, res) => {
  const { name } = req.body || {};
  const next = selectMongoFromConfig(cachedConfig, name);
  if (!next) {
    return res.status(400).json({ ok: false, error: "No mongo connections configured" });
  }
  if (!activeMongo || activeMongo.name !== next.name || activeMongo.url !== next.url) {
    await resetClient();
    activeMongo = next;
  }
  // eslint-disable-next-line no-console
  console.log("[connection] activate request", { name: next.name, url: next.url });
  res.json({
    ok: true,
    name: next.name,
    label: next.label,
    url: next.url,
    user: next.user,
    database: next.database,
    savedAt: new Date().toISOString()
  });
});

app.get("/api/health", (req, res) => {
  res.json({ ok: true, mongoUrl: activeMongo?.url, connection: activeMongo?.name });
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
    const parsed = JSON.parse(raw);
    if (!mongoListFromConfig(parsed).length) {
      // Invalid or missing mongo config; fall back entirely to env defaults rather than trusting file data.
      return defaultConfig();
    }
    return parsed;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("Failed to read config.json, using defaults", err);
    return defaultConfig();
  }
}

function defaultConfig() {
  return {
    mongo: [
      {
        name: "fallback",
        label: "Env default",
        url: process.env.MONGO_URL || "mongodb://root:examplepassword@127.0.0.1:27017",
        user: process.env.MONGO_USER || "root",
        password: process.env.MONGO_PASSWORD || "examplepassword",
        database: process.env.MONGO_DB || "weplexDB"
      }
    ],
    ui: {
      defaultLimit: 10
    }
  };
}

function mongoListFromConfig(config) {
  const { mongo } = config || {};
  if (Array.isArray(mongo)) return mongo;
  if (mongo && typeof mongo === "object") return [mongo];
  return [];
}

function selectMongoFromConfig(config, name) {
  const list = mongoListFromConfig(config);
  if (!list.length) return null;
  if (name) {
    const found = list.find((entry) => entry.name === name);
    if (found) return found;
  }
  return list[0];
}

async function resetClient() {
  if (cachedClient) {
    await cachedClient.close();
    cachedClient = null;
  }
}

async function getDb() {
  if (!activeMongo?.url) {
    throw new Error("Mongo URL missing");
  }
  if (!cachedClient) {
    cachedClient = new MongoClient(activeMongo.url, { serverSelectionTimeoutMS: 2000 });
    await cachedClient.connect();
  }
  const dbName = activeMongo.database || "admin";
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
