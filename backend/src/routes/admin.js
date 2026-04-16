const express = require("express");
const router = express.Router();
const pool = require("../db/pool");
const { authenticate } = require("../middleware/auth");

// Middleware to check if user is admin
const adminOnly = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};

// ==================== DASHBOARD STATS ====================

// GET /api/admin/stats - Dashboard overview statistics
router.get("/stats", authenticate, adminOnly, async (req, res) => {
  try {
    const [
      farmersResult,
      labourResult,
      machineResult,
      worksResult,
      transactionsResult,
      completedWorksResult
    ] = await Promise.all([
      pool.query("SELECT COUNT(*) FROM users WHERE role = 'farmer'"),
      pool.query("SELECT COUNT(*) FROM users WHERE role = 'labour'"),
      pool.query("SELECT COUNT(*) FROM users WHERE role = 'machine'"),
      pool.query("SELECT COUNT(*) FROM works"),
      pool.query("SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE status = 'completed'"),
      pool.query("SELECT COUNT(*) FROM works WHERE status = 'Completed'")
    ]);

    res.json({
      totalFarmers: parseInt(farmersResult.rows[0].count),
      totalLabourTeams: parseInt(labourResult.rows[0].count),
      totalMachineOwners: parseInt(machineResult.rows[0].count),
      totalWorks: parseInt(worksResult.rows[0].count),
      totalTransactions: parseFloat(transactionsResult.rows[0].total),
      completedWorks: parseInt(completedWorksResult.rows[0].count)
    });
  } catch (err) {
    console.error("Admin stats error:", err);
    res.status(500).json({ message: "Failed to fetch statistics" });
  }
});

// GET /api/admin/chart-data - Chart data for analytics
router.get("/chart-data", authenticate, adminOnly, async (req, res) => {
  try {
    // Monthly work growth (last 6 months)
    const workGrowth = await pool.query(`
      SELECT 
        TO_CHAR(created_at, 'Mon') as month,
        COUNT(*) as count
      FROM works
      WHERE created_at >= NOW() - INTERVAL '6 months'
      GROUP BY TO_CHAR(created_at, 'Mon'), DATE_TRUNC('month', created_at)
      ORDER BY DATE_TRUNC('month', created_at)
    `);

    // Monthly transactions (last 6 months)
    const transactionRevenue = await pool.query(`
      SELECT 
        TO_CHAR(created_at, 'Mon') as month,
        COALESCE(SUM(amount), 0) as total
      FROM transactions
      WHERE created_at >= NOW() - INTERVAL '6 months'
      GROUP BY TO_CHAR(created_at, 'Mon'), DATE_TRUNC('month', created_at)
      ORDER BY DATE_TRUNC('month', created_at)
    `);

    // User growth by role
    const userGrowth = await pool.query(`
      SELECT 
        role,
        COUNT(*) as count
      FROM users
      WHERE role != 'admin'
      GROUP BY role
    `);

    // District-wise activity
    const districtActivity = await pool.query(`
      SELECT 
        COALESCE(location->>'district', location->>'address', 'Unknown') as district,
        COUNT(*) as count
      FROM works
      GROUP BY COALESCE(location->>'district', location->>'address', 'Unknown')
      ORDER BY count DESC
      LIMIT 10
    `);

    res.json({
      workGrowth: workGrowth.rows,
      transactionRevenue: transactionRevenue.rows,
      userGrowth: userGrowth.rows,
      districtActivity: districtActivity.rows
    });
  } catch (err) {
    console.error("Chart data error:", err);
    res.status(500).json({ message: "Failed to fetch chart data" });
  }
});

// ==================== USERS MANAGEMENT ====================

// GET /api/admin/users - List all users with filters
router.get("/users", authenticate, adminOnly, async (req, res) => {
  try {
    const { role, status, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT id, role, full_name, username, phone, village, district,
             team_name, machine_type, profile, created_at,
             COALESCE((profile->>'blocked')::boolean, false) as is_blocked
      FROM users WHERE role != 'admin'
    `;
    const params = [];

    if (role) {
      params.push(role);
      query += ` AND role = $${params.length}`;
    }

    if (status === "blocked") {
      query += ` AND (profile->>'blocked')::boolean = true`;
    } else if (status === "active") {
      query += ` AND (COALESCE((profile->>'blocked')::boolean, false) = false)`;
    }

    if (search) {
      params.push(`%${search}%`);
      query += ` AND (full_name ILIKE $${params.length} OR username ILIKE $${params.length} OR phone ILIKE $${params.length})`;
    }

    // Get total count
    const countResult = await pool.query(
      query.replace(/SELECT .* FROM/, "SELECT COUNT(*) FROM").replace(/ORDER BY.*|LIMIT.*|OFFSET.*/g, ""),
      params
    );

    // Add pagination
    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      users: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(countResult.rows[0].count / limit)
    });
  } catch (err) {
    console.error("Users list error:", err);
    res.status(500).json({ message: "Failed to fetch users" });
  }
});

// PATCH /api/admin/users/:id/block - Block/Unblock user
router.patch("/users/:id/block", authenticate, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { blocked } = req.body;

    const result = await pool.query(
      `UPDATE users 
       SET profile = jsonb_set(COALESCE(profile, '{}'::jsonb), '{blocked}', $1::jsonb)
       WHERE id = $2 AND role != 'admin'
       RETURNING id, full_name, role`,
      [JSON.stringify(blocked), id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    // Log activity
    await pool.query(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
       VALUES ($1, $2, 'user', $3, $4)`,
      [req.user.id, blocked ? "block_user" : "unblock_user", id, JSON.stringify({ target: result.rows[0] })]
    );

    res.json({ message: `User ${blocked ? "blocked" : "unblocked"} successfully`, user: result.rows[0] });
  } catch (err) {
    console.error("Block user error:", err);
    res.status(500).json({ message: "Failed to update user status" });
  }
});

// DELETE /api/admin/users/:id - Delete user
router.delete("/users/:id", authenticate, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;

    // Get user info before deleting
    const userResult = await pool.query(
      "SELECT id, full_name, role FROM users WHERE id = $1 AND role != 'admin'",
      [id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    // Delete user's related data (order matters due to FK constraints)
    await pool.query("DELETE FROM reviews WHERE reviewer_id = $1 OR reviewee_id = $1", [id]);
    await pool.query("DELETE FROM complaints WHERE user_id = $1", [id]);
    await pool.query("DELETE FROM negotiations WHERE farmer_id = $1 OR provider_id = $1", [id]);
    await pool.query("DELETE FROM transactions WHERE farmer_id = $1 OR provider_id = $1", [id]);
    await pool.query("DELETE FROM wallet_transactions WHERE user_id = $1", [id]);
    await pool.query("DELETE FROM activity_logs WHERE user_id = $1", [id]);
    await pool.query("DELETE FROM work_labours WHERE labour_id = $1", [id]);
    await pool.query("DELETE FROM work_labours WHERE work_id IN (SELECT id FROM works WHERE farmer_id = $1)", [id]);
    await pool.query("UPDATE works SET assignee_id = NULL WHERE assignee_id = $1", [id]);
    await pool.query("DELETE FROM works WHERE farmer_id = $1", [id]);
    await pool.query("DELETE FROM users WHERE id = $1", [id]);

    // Log activity
    await pool.query(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'delete_user', 'user', $2, $3)`,
      [req.user.id, id, JSON.stringify({ deleted: userResult.rows[0] })]
    );

    res.json({ message: "User deleted successfully" });
  } catch (err) {
    console.error("Delete user error:", err);
    res.status(500).json({ message: "Failed to delete user" });
  }
});

// ==================== WORKS MONITORING ====================

// GET /api/admin/works - List all works with filters
router.get("/works", authenticate, adminOnly, async (req, res) => {
  try {
    const { status, category, district, dateFrom, dateTo, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT w.*, 
             f.full_name as farmer_name, f.phone as farmer_phone,
             a.full_name as assignee_name, a.phone as assignee_phone
      FROM works w
      LEFT JOIN users f ON w.farmer_id = f.id
      LEFT JOIN users a ON w.assignee_id = a.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      params.push(status);
      query += ` AND w.status = $${params.length}`;
    }

    if (category) {
      params.push(category);
      query += ` AND w.category = $${params.length}`;
    }

    if (district) {
      params.push(`%${district}%`);
      query += ` AND (w.location->>'district' ILIKE $${params.length} OR w.location->>'address' ILIKE $${params.length})`;
    }

    if (dateFrom) {
      params.push(dateFrom);
      query += ` AND w.created_at >= $${params.length}`;
    }

    if (dateTo) {
      params.push(dateTo);
      query += ` AND w.created_at <= $${params.length}`;
    }

    // Get total count
    const countQuery = query.replace(/SELECT .* FROM/, "SELECT COUNT(*) FROM");
    const countResult = await pool.query(countQuery, params);

    // Add pagination
    query += ` ORDER BY w.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      works: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(countResult.rows[0].count / limit)
    });
  } catch (err) {
    console.error("Works list error:", err);
    res.status(500).json({ message: "Failed to fetch works" });
  }
});

// PATCH /api/admin/works/:id/status - Update work status
router.patch("/works/:id/status", authenticate, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const result = await pool.query(
      "UPDATE works SET status = $1 WHERE id = $2 RETURNING *",
      [status, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Work not found" });
    }

    // Log activity
    await pool.query(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'update_work_status', 'work', $2, $3)`,
      [req.user.id, id, JSON.stringify({ newStatus: status })]
    );

    res.json({ message: "Work status updated", work: result.rows[0] });
  } catch (err) {
    console.error("Update work status error:", err);
    res.status(500).json({ message: "Failed to update work status" });
  }
});

// ==================== TRANSACTIONS ====================

// GET /api/admin/transactions - List all transactions
router.get("/transactions", authenticate, adminOnly, async (req, res) => {
  try {
    const { status, dateFrom, dateTo, role, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT t.*, 
             f.full_name as farmer_name,
             p.full_name as provider_name,
             w.work_type, w.category
      FROM transactions t
      LEFT JOIN users f ON t.farmer_id = f.id
      LEFT JOIN users p ON t.provider_id = p.id
      LEFT JOIN works w ON t.work_id = w.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      params.push(status);
      query += ` AND t.status = $${params.length}`;
    }

    if (role) {
      params.push(role);
      query += ` AND t.provider_role = $${params.length}`;
    }

    if (dateFrom) {
      params.push(dateFrom);
      query += ` AND t.created_at >= $${params.length}`;
    }

    if (dateTo) {
      params.push(dateTo);
      query += ` AND t.created_at <= $${params.length}`;
    }

    // Get total count
    const countQuery = query.replace(/SELECT .* FROM/, "SELECT COUNT(*) FROM");
    const countResult = await pool.query(countQuery, params);

    // Add pagination
    query += ` ORDER BY t.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      transactions: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(countResult.rows[0].count / limit)
    });
  } catch (err) {
    console.error("Transactions list error:", err);
    res.status(500).json({ message: "Failed to fetch transactions" });
  }
});

// ==================== COMPLAINTS ====================

// GET /api/admin/complaints - List all complaints
router.get("/complaints", authenticate, adminOnly, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT c.*, 
             u.full_name as user_name, u.role as user_role, u.phone as user_phone,
             w.work_type, w.category as work_category
      FROM complaints c
      LEFT JOIN users u ON c.user_id = u.id
      LEFT JOIN works w ON c.work_id = w.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      params.push(status);
      query += ` AND c.status = $${params.length}`;
    }

    // Get total count
    const countQuery = query.replace(/SELECT .* FROM/, "SELECT COUNT(*) FROM");
    const countResult = await pool.query(countQuery, params);

    // Add pagination
    query += ` ORDER BY c.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    res.json({
      complaints: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(countResult.rows[0].count / limit)
    });
  } catch (err) {
    console.error("Complaints list error:", err);
    res.status(500).json({ message: "Failed to fetch complaints" });
  }
});

// PATCH /api/admin/complaints/:id - Resolve/Update complaint
router.patch("/complaints/:id", authenticate, adminOnly, async (req, res) => {
  try {
    const { id } = req.params;
    const { status, admin_notes } = req.body;

    const resolvedAt = status === "resolved" ? "NOW()" : "NULL";
    
    const result = await pool.query(
      `UPDATE complaints 
       SET status = $1, admin_notes = $2, resolved_at = ${status === "resolved" ? "NOW()" : "NULL"}
       WHERE id = $3 RETURNING *`,
      [status, admin_notes, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Complaint not found" });
    }

    // Log activity
    await pool.query(
      `INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details)
       VALUES ($1, 'update_complaint', 'complaint', $2, $3)`,
      [req.user.id, id, JSON.stringify({ status, admin_notes })]
    );

    res.json({ message: "Complaint updated", complaint: result.rows[0] });
  } catch (err) {
    console.error("Update complaint error:", err);
    res.status(500).json({ message: "Failed to update complaint" });
  }
});

// ==================== ACTIVITY LOGS ====================

// GET /api/admin/activity-logs - Get activity logs
router.get("/activity-logs", authenticate, adminOnly, async (req, res) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    const result = await pool.query(
      `SELECT al.*, u.full_name as user_name, u.role as user_role
       FROM activity_logs al
       LEFT JOIN users u ON al.user_id = u.id
       ORDER BY al.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    const countResult = await pool.query("SELECT COUNT(*) FROM activity_logs");

    res.json({
      logs: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(countResult.rows[0].count / limit)
    });
  } catch (err) {
    console.error("Activity logs error:", err);
    res.status(500).json({ message: "Failed to fetch activity logs" });
  }
});

module.exports = router;
