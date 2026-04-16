const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const pool = require("../src/db/pool");

async function runMigration() {
  try {
    const sql = fs.readFileSync(
      path.join(__dirname, "..", "sql", "migration-wallet.sql"),
      "utf8"
    );
    await pool.query(sql);
    console.log("✅ Wallet migration completed successfully!");
    console.log("   - Added wallet_balance column to users");
    console.log("   - Created wallet_transactions table");
  } catch (err) {
    console.error("❌ Migration failed:", err.message);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

runMigration();
