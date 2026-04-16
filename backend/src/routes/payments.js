const express = require("express");
const pool = require("../db/pool");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

// ===== WALLET ENDPOINTS =====

// Get wallet balance
router.get("/wallet", authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT wallet_balance FROM users WHERE id = $1",
      [req.user.id]
    );
    if (!result.rows.length) {
      return res.status(404).json({ message: "User not found" });
    }
    return res.json({ balance: Number(result.rows[0].wallet_balance || 0) });
  } catch (err) {
    console.error("Error fetching wallet balance:", err);
    return res.status(500).json({ message: "Failed to fetch wallet balance" });
  }
});

// Deposit money into wallet
router.post("/wallet/deposit", authenticate, async (req, res) => {
  const { amount, paymentMethod } = req.body;

  if (!amount || Number(amount) <= 0) {
    return res.status(400).json({ message: "Amount must be greater than 0" });
  }
  if (!paymentMethod) {
    return res.status(400).json({ message: "Payment method is required" });
  }

  const depositAmount = Number(amount);

  try {
    // Start transaction
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Update wallet balance
      const updateResult = await client.query(
        "UPDATE users SET wallet_balance = COALESCE(wallet_balance, 0) + $1 WHERE id = $2 RETURNING wallet_balance",
        [depositAmount, req.user.id]
      );
      const newBalance = Number(updateResult.rows[0].wallet_balance);

      // Log wallet transaction
      const ref = `DEP-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      await client.query(
        `INSERT INTO wallet_transactions (user_id, type, amount, balance_after, reference_id, description, payment_method)
         VALUES ($1, 'deposit', $2, $3, $4, $5, $6)`,
        [req.user.id, depositAmount, newBalance, ref, `Wallet deposit via ${paymentMethod}`, paymentMethod]
      );

      // Log activity
      await client.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, 'wallet_deposit', 'user', $2, $3)`,
        [req.user.id, req.user.id, JSON.stringify({ amount: depositAmount, paymentMethod, reference: ref, newBalance })]
      );

      await client.query("COMMIT");

      return res.json({
        message: "Deposit successful",
        balance: newBalance,
        transaction: { reference: ref, amount: depositAmount, method: paymentMethod }
      });
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("Error processing deposit:", err);
    return res.status(500).json({ message: "Failed to process deposit" });
  }
});

// Get wallet transaction history
router.get("/wallet/history", authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM wallet_transactions WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50",
      [req.user.id]
    );
    return res.json({ transactions: result.rows });
  } catch (err) {
    console.error("Error fetching wallet history:", err);
    return res.status(500).json({ message: "Failed to fetch wallet history" });
  }
});

// ===== WORK PAYMENT ENDPOINTS =====

// Get payment details for a work (farmer or provider)
router.get("/work/:workId", authenticate, async (req, res) => {
  const workId = Number(req.params.workId);
  
  if (!Number.isFinite(workId)) {
    return res.status(400).json({ message: "Invalid work ID" });
  }

  try {
    const workResult = await pool.query(
      `SELECT w.*, 
              u.full_name as assignee_name, 
              u.phone as assignee_phone,
              f.full_name as farmer_name
       FROM works w 
       LEFT JOIN users u ON w.assignee_id = u.id
       LEFT JOIN users f ON w.farmer_id = f.id
       WHERE w.id = $1`,
      [workId]
    );

    if (!workResult.rows.length) {
      return res.status(404).json({ message: "Work not found" });
    }

    const work = workResult.rows[0];

    // Check authorization
    if (req.user.role === "farmer" && work.farmer_id !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }
    if ((req.user.role === "labour" || req.user.role === "machine") && work.assignee_id !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Get transaction history
    const transResult = await pool.query(
      "SELECT * FROM transactions WHERE work_id = $1 ORDER BY created_at DESC",
      [workId]
    );

    // Calculate final amount based on price_final or original calculation
    let totalAmount = work.price_final;
    if (!totalAmount) {
      const payment = work.payment || {};
      const details = work.details || {};
      
      if (payment.totalAmount) {
        totalAmount = payment.totalAmount;
      } else if (payment.amountPerAcre && details.acres) {
        totalAmount = payment.amountPerAcre * details.acres;
      } else if (payment.amountPerLabour && details.numberOfLabourers) {
        totalAmount = payment.amountPerLabour * details.numberOfLabourers;
      } else {
        totalAmount = work.price_original || 0;
      }
    }

    return res.json({
      work: {
        id: work.id,
        work_type: work.work_type,
        category: work.category,
        status: work.status,
        payment_status: work.payment_status || 'unpaid',
        payment_otp_expires: work.payment_otp_expires,
        price_original: work.price_original,
        price_final: work.price_final,
        total_amount: totalAmount,
        assignee_name: work.assignee_name,
        assignee_phone: work.assignee_phone,
        farmer_name: work.farmer_name,
        details: work.details,
        payment: work.payment
      },
      transactions: transResult.rows
    });
  } catch (err) {
    console.error("Error fetching payment details:", err);
    return res.status(500).json({ message: "Failed to fetch payment details" });
  }
});

// ===== ESCROW PAYMENT FLOW =====
// Step 1: POST /pay → Deduct farmer wallet, hold in escrow, generate OTP
// Step 2: POST /verify-otp → Verify OTP, credit provider wallet, mark completed

// Helper: Generate 6-digit OTP
function generateOTP() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// Step 1: Initiate payment → escrow (farmer only)
router.post("/pay", authenticate, async (req, res) => {
  if (req.user.role !== "farmer") {
    return res.status(403).json({ message: "Only farmers can make payments" });
  }

  const { workId, amount, paymentMethod, notes } = req.body;

  if (!workId || !amount || !paymentMethod) {
    return res.status(400).json({ message: "Work ID, amount, and payment method are required" });
  }

  try {
    const workResult = await pool.query("SELECT * FROM works WHERE id = $1", [workId]);
    if (!workResult.rows.length) {
      return res.status(404).json({ message: "Work not found" });
    }

    const work = workResult.rows[0];

    if (work.farmer_id !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to pay for this work" });
    }

    if (!["Accepted", "In Progress", "Completed"].includes(work.status)) {
      return res.status(400).json({ message: "Work must be accepted or completed to process payment" });
    }

    // Prevent double payment — already in escrow, otp_sent, or completed
    if (["escrow", "otp_sent", "completed"].includes(work.payment_status)) {
      return res.status(400).json({ message: "Payment already initiated or completed for this work." });
    }

    const useWallet = paymentMethod === "wallet";

    // Start DB transaction
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      let newBalance;

      if (useWallet) {
        // Validate wallet balance
        const balResult = await client.query(
          "SELECT wallet_balance FROM users WHERE id = $1 FOR UPDATE",
          [req.user.id]
        );
        const walletBalance = Number(balResult.rows[0].wallet_balance || 0);

        if (walletBalance < Number(amount)) {
          await client.query("ROLLBACK");
          client.release();
          return res.status(400).json({
            message: "Insufficient wallet balance",
            balance: walletBalance,
            required: Number(amount)
          });
        }

        // Deduct from farmer wallet (held in escrow)
        newBalance = walletBalance - Number(amount);
        await client.query(
          "UPDATE users SET wallet_balance = $1 WHERE id = $2",
          [newBalance, req.user.id]
        );

        // Log wallet deduction
        const walletRef = `ESC-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
        await client.query(
          `INSERT INTO wallet_transactions (user_id, type, amount, balance_after, reference_id, description, payment_method)
           VALUES ($1, 'deduction', $2, $3, $4, $5, 'wallet')`,
          [req.user.id, Number(amount), newBalance, walletRef, `Escrow for work #${workId}`]
        );
      }

      // Generate OTP (6-digit, expires in 10 minutes)
      const otp = generateOTP();
      const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

      // Generate transaction reference
      const transactionRef = `PAY-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

      // Create transaction record with 'pending' status (not completed yet)
      const transResult = await client.query(
        `INSERT INTO transactions (work_id, farmer_id, provider_id, provider_role, amount, status, payment_method, transaction_ref, notes)
         VALUES ($1, $2, $3, $4, $5, 'pending', $6, $7, $8)
         RETURNING *`,
        [workId, req.user.id, work.assignee_id, work.assignee_role, amount, paymentMethod, transactionRef, notes || null]
      );

      // Update work: payment_status → escrow, store OTP
      await client.query(
        "UPDATE works SET payment_status = 'escrow', payment_otp = $1, payment_otp_expires = $2 WHERE id = $3",
        [otp, otpExpires, workId]
      );

      // Log activity
      await client.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, 'payment_escrow', 'work', $2, $3)`,
        [req.user.id, workId, JSON.stringify({ amount, paymentMethod, transactionRef })]
      );

      await client.query("COMMIT");

      return res.json({
        message: "Payment held in escrow. Verify OTP to complete.",
        otp, // In production, send via SMS — here we return it for demo
        payment_status: "escrow",
        transaction: transResult.rows[0],
        ...(useWallet ? { newBalance } : {})
      });
    } catch (innerErr) {
      await client.query("ROLLBACK");
      throw innerErr;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("Error initiating payment:", err);
    return res.status(500).json({ message: "Failed to initiate payment" });
  }
});

// Step 2: Verify OTP → release escrow to provider wallet → mark completed
router.post("/verify-otp", authenticate, async (req, res) => {
  if (req.user.role !== "farmer") {
    return res.status(403).json({ message: "Only farmers can verify payment OTP" });
  }

  const { workId, otp } = req.body;

  if (!workId || !otp) {
    return res.status(400).json({ message: "Work ID and OTP are required" });
  }

  try {
    const workResult = await pool.query("SELECT * FROM works WHERE id = $1", [workId]);
    if (!workResult.rows.length) {
      return res.status(404).json({ message: "Work not found" });
    }

    const work = workResult.rows[0];

    if (work.farmer_id !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    // Must be in escrow or otp_sent state
    if (!["escrow", "otp_sent"].includes(work.payment_status)) {
      return res.status(400).json({ message: "No pending payment to verify." });
    }

    // Prevent double OTP processing
    if (work.payment_status === "completed") {
      return res.status(400).json({ message: "Payment already completed." });
    }

    // Verify OTP
    if (work.payment_otp !== String(otp).trim()) {
      // Update status to otp_sent (farmer has attempted)
      await pool.query("UPDATE works SET payment_status = 'otp_sent' WHERE id = $1", [workId]);
      return res.status(400).json({ message: "Invalid OTP. Please try again." });
    }

    // Check OTP expiry
    if (work.payment_otp_expires && new Date() > new Date(work.payment_otp_expires)) {
      return res.status(400).json({ message: "OTP has expired. Please initiate payment again." });
    }

    // Start DB transaction for atomic release
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Get the pending transaction for this work
      const transResult = await client.query(
        "SELECT * FROM transactions WHERE work_id = $1 AND status = 'pending' ORDER BY created_at DESC LIMIT 1",
        [workId]
      );

      if (!transResult.rows.length) {
        await client.query("ROLLBACK");
        client.release();
        return res.status(400).json({ message: "No pending transaction found." });
      }

      const transaction = transResult.rows[0];
      const payAmount = Number(transaction.amount);

      // Credit provider wallet
      if (work.assignee_id) {
        const providerResult = await client.query(
          "SELECT wallet_balance FROM users WHERE id = $1 FOR UPDATE",
          [work.assignee_id]
        );
        const providerBalance = Number(providerResult.rows[0]?.wallet_balance || 0);
        const newProviderBalance = providerBalance + payAmount;

        await client.query(
          "UPDATE users SET wallet_balance = $1 WHERE id = $2",
          [newProviderBalance, work.assignee_id]
        );

        // Log wallet credit for provider
        const creditRef = `CRD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
        await client.query(
          `INSERT INTO wallet_transactions (user_id, type, amount, balance_after, reference_id, description, payment_method)
           VALUES ($1, 'deposit', $2, $3, $4, $5, 'escrow_release')`,
          [work.assignee_id, payAmount, newProviderBalance, creditRef, `Payment received for work #${workId}`]
        );
      }

      // Update transaction status → completed
      await client.query(
        "UPDATE transactions SET status = 'completed', payment_date = NOW() WHERE id = $1",
        [transaction.id]
      );

      // Update work: payment_status → completed, status → Completed, clear OTP
      await client.query(
        "UPDATE works SET payment_status = 'completed', status = 'Completed', payment_otp = NULL, payment_otp_expires = NULL WHERE id = $1",
        [workId]
      );

      // Log activity
      await client.query(
        `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
         VALUES ($1, 'payment_completed', 'work', $2, $3)`,
        [req.user.id, workId, JSON.stringify({ amount: payAmount, transactionRef: transaction.transaction_ref })]
      );

      await client.query("COMMIT");

      return res.json({
        message: "Payment verified and completed! Amount released to provider.",
        payment_status: "completed",
        transaction: { ...transaction, status: "completed" }
      });
    } catch (innerErr) {
      await client.query("ROLLBACK");
      throw innerErr;
    } finally {
      client.release();
    }
  } catch (err) {
    console.error("Error verifying OTP:", err);
    return res.status(500).json({ message: "Failed to verify payment" });
  }
});

// Resend OTP for payment verification
router.post("/resend-otp", authenticate, async (req, res) => {
  if (req.user.role !== "farmer") {
    return res.status(403).json({ message: "Only farmers can resend OTP" });
  }

  const { workId } = req.body;
  if (!workId) {
    return res.status(400).json({ message: "Work ID is required" });
  }

  try {
    const workResult = await pool.query("SELECT * FROM works WHERE id = $1", [workId]);
    if (!workResult.rows.length) {
      return res.status(404).json({ message: "Work not found" });
    }

    const work = workResult.rows[0];
    if (work.farmer_id !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (!["escrow", "otp_sent"].includes(work.payment_status)) {
      return res.status(400).json({ message: "No pending payment to resend OTP for." });
    }

    const otp = generateOTP();
    const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

    await pool.query(
      "UPDATE works SET payment_otp = $1, payment_otp_expires = $2, payment_status = 'otp_sent' WHERE id = $3",
      [otp, otpExpires, workId]
    );

    return res.json({
      message: "New OTP generated.",
      otp, // In production, send via SMS
      payment_status: "otp_sent"
    });
  } catch (err) {
    console.error("Error resending OTP:", err);
    return res.status(500).json({ message: "Failed to resend OTP" });
  }
});

// Get farmer's payment history
router.get("/history", authenticate, async (req, res) => {
  try {
    let query;
    let params;

    if (req.user.role === "farmer") {
      query = `
        SELECT t.*, w.work_type, w.category, u.full_name as provider_name
        FROM transactions t
        JOIN works w ON t.work_id = w.id
        LEFT JOIN users u ON t.provider_id = u.id
        WHERE t.farmer_id = $1
        ORDER BY t.created_at DESC
      `;
      params = [req.user.id];
    } else {
      // Provider view
      query = `
        SELECT t.*, w.work_type, w.category, u.full_name as farmer_name
        FROM transactions t
        JOIN works w ON t.work_id = w.id
        LEFT JOIN users u ON t.farmer_id = u.id
        WHERE t.provider_id = $1
        ORDER BY t.created_at DESC
      `;
      params = [req.user.id];
    }

    const result = await pool.query(query, params);

    return res.json({ transactions: result.rows });
  } catch (err) {
    console.error("Error fetching payment history:", err);
    return res.status(500).json({ message: "Failed to fetch payment history" });
  }
});

// Get pending payments for farmer
router.get("/pending", authenticate, async (req, res) => {
  if (req.user.role !== "farmer") {
    return res.status(403).json({ message: "Only farmers can view pending payments" });
  }

  try {
    const result = await pool.query(
      `SELECT w.*, u.full_name as assignee_name
       FROM works w
       LEFT JOIN users u ON w.assignee_id = u.id
       WHERE w.farmer_id = $1 
         AND w.status IN ('Accepted', 'In Progress', 'Completed')
         AND (w.payment_status IS NULL OR w.payment_status NOT IN ('completed'))
       ORDER BY w.created_at DESC`,
      [req.user.id]
    );

    // Calculate amounts for each work
    const works = result.rows.map(work => {
      let totalAmount = work.price_final;
      if (!totalAmount) {
        const payment = work.payment || {};
        const details = work.details || {};
        
        if (payment.totalAmount) {
          totalAmount = payment.totalAmount;
        } else if (payment.amountPerAcre && details.acres) {
          totalAmount = payment.amountPerAcre * details.acres;
        } else if (payment.amountPerLabour && details.numberOfLabourers) {
          totalAmount = payment.amountPerLabour * details.numberOfLabourers;
        } else {
          totalAmount = work.price_original || 0;
        }
      }

      return {
        ...work,
        total_amount: totalAmount
      };
    });

    return res.json({ works });
  } catch (err) {
    console.error("Error fetching pending payments:", err);
    return res.status(500).json({ message: "Failed to fetch pending payments" });
  }
});

module.exports = router;
