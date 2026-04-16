require('dotenv').config();
const pool = require('../src/db/pool');

async function deleteUsers() {
  const ids = [23, 28]; // Balanagi (farmer), Bala (labour)
  
  try {
    // Check columns in each table first
    for (const t of ['complaints', 'transactions', 'reviews', 'negotiations', 'wallet_transactions']) {
      const r = await pool.query(
        `SELECT column_name FROM information_schema.columns WHERE table_name=$1 ORDER BY ordinal_position`, [t]
      );
      console.log(`${t}: ${r.rows.map(x => x.column_name).join(', ')}`);
    }

    // Delete related data
    console.log('\n--- Deleting related data ---');

    // Reviews
    await pool.query('DELETE FROM reviews WHERE reviewer_id = ANY($1) OR reviewee_id = ANY($1)', [ids]);
    console.log('Deleted reviews');

    // Complaints  
    const complaintCols = await pool.query(
      `SELECT column_name FROM information_schema.columns WHERE table_name='complaints' AND column_name LIKE '%user%' OR (table_name='complaints' AND column_name LIKE '%farmer%') OR (table_name='complaints' AND column_name LIKE '%id%')`
    );
    console.log('Complaint ID columns:', complaintCols.rows.map(x => x.column_name));
    
    // Try complaint deletion with farmer_id
    try {
      await pool.query('DELETE FROM complaints WHERE farmer_id = ANY($1)', [ids]);
      console.log('Deleted complaints by farmer_id');
    } catch(e) {
      console.log('No farmer_id in complaints, trying complainant_id...');
      try {
        await pool.query('DELETE FROM complaints WHERE complainant_id = ANY($1)', [ids]);
        console.log('Deleted complaints by complainant_id');
      } catch(e2) {
        console.log('Skipping complaints:', e2.message);
      }
    }

    // Transactions
    try {
      await pool.query('DELETE FROM transactions WHERE farmer_id = ANY($1) OR provider_id = ANY($1)', [ids]);
      console.log('Deleted transactions');
    } catch(e) {
      console.log('Transactions error:', e.message);
    }

    // Wallet transactions
    try {
      await pool.query('DELETE FROM wallet_transactions WHERE user_id = ANY($1)', [ids]);
      console.log('Deleted wallet_transactions');
    } catch(e) {
      console.log('Wallet transactions error:', e.message);
    }

    // Negotiations (linked to works)
    await pool.query('DELETE FROM negotiations WHERE work_id IN (SELECT id FROM works WHERE farmer_id = ANY($1) OR assignee_id = ANY($1))', [ids]);
    console.log('Deleted negotiations');

    // Works
    await pool.query('DELETE FROM works WHERE farmer_id = ANY($1) OR assignee_id = ANY($1)', [ids]);
    console.log('Deleted works');

    // Activity logs
    try {
      await pool.query('DELETE FROM activity_logs WHERE admin_id = ANY($1)', [ids]);
      console.log('Deleted activity_logs');
    } catch(e) {
      console.log('Activity logs:', e.message);
    }

    // Finally delete users
    const result = await pool.query('DELETE FROM users WHERE id = ANY($1) RETURNING id, username, role', [ids]);
    console.log('\n✅ Deleted users:', result.rows);

    await pool.end();
  } catch (err) {
    console.error('Error:', err.message);
    await pool.end();
    process.exit(1);
  }
}

deleteUsers();
