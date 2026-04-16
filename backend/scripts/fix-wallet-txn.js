require('dotenv').config();
const pool = require('../src/db/pool');

async function fixWalletTxn() {
  try {
    const bal = await pool.query('SELECT wallet_balance FROM users WHERE id = 33');
    const balance = bal.rows[0].wallet_balance;
    
    await pool.query(
      `INSERT INTO wallet_transactions (user_id, type, amount, balance_after, reference_id, description, payment_method) 
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [33, 'credit', 200, balance, 'work_23', 'Payment received for work #23', 'wallet']
    );
    console.log('✅ Wallet transaction added for Anil (labour). Balance:', balance);
    await pool.end();
  } catch (err) {
    console.error('Error:', err.message);
    await pool.end();
  }
}

fixWalletTxn();
