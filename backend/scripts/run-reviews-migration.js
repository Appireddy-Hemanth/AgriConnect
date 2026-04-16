require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { Pool } = require("pg");

console.log("Connecting to database...");
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function runMigration() {
  try {
    const sqlPath = path.join(__dirname, "..", "sql", "migration-reviews.sql");
    const sql = fs.readFileSync(sqlPath, "utf8");

    console.log("Running reviews migration...");
    await pool.query(sql);

    console.log("✅ Reviews migration completed successfully!");
    console.log("Reviews table has been created with indexes.");
  } catch (err) {
    console.error("❌ Migration failed:", err.message);
    if (err.code === "28P01") {
      console.error("   Hint: Check your database password in the .env file.");
    } else if (err.code === "ECONNREFUSED") {
      console.error("   Hint: Is your PostgreSQL server running?");
    }
  } finally {
    await pool.end();
  }
}

runMigration();
