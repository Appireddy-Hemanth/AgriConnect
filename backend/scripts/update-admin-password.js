require('dotenv').config();
const pool = require('../src/db/pool');
const bcrypt = require('bcryptjs');

(async () => {
  try {
    const hash = await bcrypt.hash('admin123', 10);
    console.log('Generated hash:', hash);
    
    await pool.query('UPDATE users SET password_hash = $1 WHERE username = $2', [hash, 'admin']);
    console.log('Admin password updated successfully!');
    
    // Also ensure admin user exists
    const check = await pool.query('SELECT id, username, role FROM users WHERE username = $1', ['admin']);
    if (check.rows.length === 0) {
      await pool.query(
        "INSERT INTO users (role, full_name, username, password_hash) VALUES ($1, $2, $3, $4)",
        ['admin', 'System Administrator', 'admin', hash]
      );
      console.log('Admin user created!');
    } else {
      console.log('Admin user:', check.rows[0]);
    }
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
})();
