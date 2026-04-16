require("dotenv").config();
const { Client } = require("pg");
const fs = require("fs");

function sanitizeDbName(name) {
  return name.replace(/[^a-zA-Z0-9_]/g, "");
}

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    throw new Error("DATABASE_URL is missing in backend/.env");
  }

  const target = new URL(dbUrl);
  const targetDbName = target.pathname.replace(/^\//, "");

  if (!targetDbName) {
    throw new Error("DATABASE_URL must include a database name");
  }

  const adminUrl = new URL(dbUrl);
  adminUrl.pathname = "/postgres";

  console.log(`Using ${target.hostname}:${target.port || "5432"} target db ${targetDbName}`);

  const adminClient = new Client({ connectionString: adminUrl.toString() });
  await adminClient.connect();

  const dbExists = await adminClient.query("SELECT 1 FROM pg_database WHERE datname = $1", [targetDbName]);
  if (!dbExists.rows.length) {
    const safeDbName = sanitizeDbName(targetDbName);
    await adminClient.query(`CREATE DATABASE ${safeDbName}`);
    console.log(`Created database: ${safeDbName}`);
  } else {
    console.log(`Database already exists: ${targetDbName}`);
  }

  await adminClient.end();

  const appClient = new Client({ connectionString: dbUrl });
  await appClient.connect();

  const schema = fs.readFileSync("./sql/schema.sql", "utf8");
  await appClient.query(schema);
  await appClient.end();

  console.log("Schema applied successfully");
}

main().catch((err) => {
  console.error("DB setup failed:", {
    message: err?.message,
    code: err?.code,
    name: err?.name
  });
  process.exit(1);
});
