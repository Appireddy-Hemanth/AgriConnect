const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const pool = require("../src/db/pool");

async function runMigration() {
  try {
    const sql = fs.readFileSync(
      path.join(__dirname, "..", "sql", "migration-feedback.sql"),
      "utf8"
    );
    await pool.query(sql);
    console.log("✅ Feedback migration completed successfully!");
    console.log("   - Added feedback JSONB column to reviews table");
  } catch (err) {
    console.error("❌ Migration failed:", err.message);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

runMigration();
