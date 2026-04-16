require("dotenv").config();
const { Client } = require("pg");
const fs = require("fs");
const path = require("path");

async function runMigration() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("DATABASE_URL is missing in backend/.env");
    return;
  }

  const client = new Client({ connectionString: dbUrl });
  
  try {
    await client.connect();
    
    const migrationSQL = fs.readFileSync(
      path.join(__dirname, "../sql/migration-profile.sql"),
      "utf-8"
    );
    
    console.log("Running profile migration...");
    await client.query(migrationSQL);
    console.log("Migration completed successfully!");
  } catch (err) {
    console.error("Migration error:", err.message);
  } finally {
    await client.end();
  }
}

runMigration();
