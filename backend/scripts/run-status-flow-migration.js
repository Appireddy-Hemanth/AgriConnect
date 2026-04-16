const { Pool } = require("pg");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

async function run() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  console.log("Connecting to database...");
  
  try {
    const sql = fs.readFileSync(
      path.join(__dirname, "..", "sql", "migration-status-flow.sql"),
      "utf8"
    );
    console.log("Running status flow migration...");
    await pool.query(sql);
    console.log("✅ Status flow migration completed successfully!");
    console.log("  - payment_status: unpaid → escrow → otp_sent → completed");
    console.log("  - review_status: not_reviewed → reviewed");
    console.log("  - ON DELETE CASCADE added to foreign keys");
  } catch (err) {
    console.error("❌ Migration failed:", err.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

run();
