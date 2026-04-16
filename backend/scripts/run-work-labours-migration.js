require("dotenv").config();
const fs = require("fs");
const path = require("path");
const pool = require("../src/db/pool");

async function runMigration() {
  try {
    const sql = fs.readFileSync(
      path.join(__dirname, "..", "sql", "migration-work-labours.sql"),
      "utf8"
    );
    console.log("Running work_labours migration...");
    await pool.query(sql);
    console.log("Migration completed successfully!");
    
    // Show what was backfilled
    const result = await pool.query("SELECT wl.*, u.full_name FROM work_labours wl JOIN users u ON u.id = wl.labour_id");
    console.log("Current work_labours entries:", result.rows);
    
    process.exit(0);
  } catch (err) {
    console.error("Migration failed:", err.message);
    process.exit(1);
  }
}

runMigration();
