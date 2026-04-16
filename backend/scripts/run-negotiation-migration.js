require("dotenv").config();
const fs = require("fs");
const path = require("path");
const pool = require("../src/db/pool");

async function runMigration() {
  try {
    console.log("Running negotiation system migration...");
    
    const sqlPath = path.join(__dirname, "../sql/migration-negotiations.sql");
    const sql = fs.readFileSync(sqlPath, "utf8");
    
    await pool.query(sql);
    
    console.log("✓ Negotiation migration completed successfully!");
    
    // Verify the changes
    const result = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'negotiations'
      ORDER BY ordinal_position
    `);
    
    console.log("\nNegotiations table columns:");
    result.rows.forEach(row => {
      console.log(`  - ${row.column_name}: ${row.data_type}`);
    });
    
    process.exit(0);
  } catch (err) {
    console.error("Migration failed:", err.message);
    process.exit(1);
  }
}

runMigration();
