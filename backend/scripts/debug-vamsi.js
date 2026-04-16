require('dotenv').config();
const pool = require('../src/db/pool');

async function debug() {
  try {
    // Check jaga's details
    const user = await pool.query(
      "SELECT id, full_name, username, machine_type FROM users WHERE id = 11"
    );
    console.log('User 11:', JSON.stringify(user.rows[0], null, 2));

    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
}

debug();
