import { MongoClient } from "mongodb";

// Usage:
//   node test-mongo.js
//   node test-mongo.js "mongodb://user:pass@host:27017/db?authSource=admin"
//   MONGO_URL="..." node test-mongo.js

const url =
  process.env.MONGO_URL ||
  process.argv[2] ||
  "mongodb://root:examplepassword@localhost:27017/weplexDB?authSource=admin&directConnection=true";

const dbNameFromUrl = () => {
  try {
    const parsed = new URL(url);
    const name = parsed.pathname.replace(/^\//, "");
    return name || "admin";
  } catch (err) {
    return "admin";
  }
};

async function main() {
  const client = new MongoClient(url, { serverSelectionTimeoutMS: 2000 });
  try {
    console.log("[test-mongo] connecting to", url);
    await client.connect();
    const db = client.db(dbNameFromUrl());
    await db.command({ ping: 1 });
    const collections = await db.listCollections({}, { nameOnly: true }).toArray();
    console.log("[test-mongo] success");
    console.log(
      `[test-mongo] database="${db.databaseName}" collections=${collections
        .map((c) => c.name)
        .join(", ") || "(none)"}`
    );
  } catch (err) {
    console.error("[test-mongo] failed:", err.message);
    process.exitCode = 1;
  } finally {
    await client.close().catch(() => {});
  }
}

main();
