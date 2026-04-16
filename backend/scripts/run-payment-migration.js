require('dotenv').config();
const fs = require('fs');
const path = require('path');
const pool = require('../src/db/pool');

async function runMigration() {
  try {
    const sqlPath = path.join(__dirname, '../sql/migration-payments.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    console.log('Running payment migration...');
    await pool.query(sql);
    console.log('✅ Payment migration completed successfully!');
    
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err.message);
    process.exit(1);
  }
}

runMigration();
