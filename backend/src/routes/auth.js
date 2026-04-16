const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db/pool");
const { authenticate } = require("../middleware/auth");

const router = express.Router();
const ROLES = ["farmer", "labour", "machine", "admin"];
const PHONE_REGEX = /^\d{10}$/;

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "8h" });
}

function requireFields(body, fields) {
  const missing = fields.filter((field) => !body[field]);
  return missing.length ? missing : null;
}

function getErrorMessage(err, fallback = "Unexpected server error") {
  if (err && typeof err.message === "string" && err.message.trim()) {
    return err.message;
  }

  return fallback;
}

function isDatabaseUnavailable(err) {
  return err?.code === "ECONNREFUSED" || err?.code === "ENOTFOUND" || err?.code === "57P01";
}

router.post("/register/:role", async (req, res) => {
  const { role } = req.params;

  if (!ROLES.includes(role)) {
    return res.status(400).json({ message: "Unsupported role" });
  }

  if (role === "admin") {
    const adminCode = req.body.adminInviteCode;
    if (!process.env.ADMIN_INVITE_CODE || adminCode !== process.env.ADMIN_INVITE_CODE) {
      return res.status(403).json({ message: "Admin invite code required" });
    }
  }

  const baseRequired = ["phone", "village", "mandal", "district", "username", "password"];
  let required = [...baseRequired];

  if (role === "farmer") {
    required = ["fullName", "age", ...baseRequired];
  }

  if (role === "labour") {
    required = ["teamSize", "teamLeaderName", "mobile", "village", "mandal", "district", "teamName", "password"];
  }

  if (role === "machine") {
    required = ["ownerName", "mobile", "village", "mandal", "district", "machineType", "machineCapacity", "availabilityStatus", "username", "password"];
  }

  const missing = requireFields(req.body, required);
  if (missing) {
    return res.status(400).json({ message: `Missing fields: ${missing.join(", ")}` });
  }

  const phoneValue = req.body.phone || req.body.mobile;
  if (phoneValue && !PHONE_REGEX.test(String(phoneValue))) {
    return res.status(400).json({ message: "Phone number must be 10 digits" });
  }

  if (role === "farmer") {
    const ageValue = Number(req.body.age);
    if (!Number.isFinite(ageValue) || ageValue <= 0) {
      return res.status(400).json({ message: "Age must be a positive number" });
    }
  }

  if (role === "labour") {
    const teamSizeValue = Number(req.body.teamSize);
    if (!Number.isFinite(teamSizeValue) || teamSizeValue < 3 || teamSizeValue > 15) {
      return res.status(400).json({ message: "Team size must be between 3 and 15" });
    }
  }

  if (role === "machine") {
    const capacityValue = Number(req.body.machineCapacity);
    if (!Number.isFinite(capacityValue) || capacityValue <= 0) {
      return res.status(400).json({ message: "Machine capacity must be a positive number" });
    }
  }

  try {
    const existing = await pool.query("SELECT id FROM users WHERE username = $1", [req.body.username || req.body.teamName]);
    if (existing.rows.length) {
      return res.status(409).json({ message: "Username already exists" });
    }

    const passwordHash = await bcrypt.hash(req.body.password, 10);

    const profile = {
      age: req.body.age,
      workerList: req.body.workerList || [],
      availabilityStatus: req.body.availabilityStatus
    };

    const query = `
      INSERT INTO users
      (role, full_name, phone, village, mandal, district, username, password_hash, team_size, team_leader_name, team_name, machine_type, machine_capacity, availability_status, profile, latitude, longitude)
      VALUES
      ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
      RETURNING id, role, full_name, username
    `;

    const values = [
      role,
      req.body.fullName || req.body.teamLeaderName || req.body.ownerName || "Admin",
      req.body.phone || req.body.mobile,
      req.body.village || null,
      req.body.mandal || null,
      req.body.district || null,
      req.body.username || req.body.teamName,
      passwordHash,
      req.body.teamSize || null,
      req.body.teamLeaderName || null,
      req.body.teamName || null,
      req.body.machineType || null,
      req.body.machineCapacity || null,
      req.body.availabilityStatus || null,
      profile,
      req.body.latitude || null,
      req.body.longitude || null
    ];

    const result = await pool.query(query, values);
    const user = result.rows[0];
    const token = signToken(user);

    return res.status(201).json({
      token,
      user: { id: user.id, role: user.role, name: user.full_name, username: user.username }
    });
  } catch (err) {
    if (isDatabaseUnavailable(err)) {
      return res.status(503).json({
        message: "Database service is unavailable",
        error: "Please start PostgreSQL and verify DATABASE_URL in backend/.env"
      });
    }

    return res.status(500).json({ message: "Registration failed", error: getErrorMessage(err) });
  }
});

router.post("/login", async (req, res) => {
  const { username, password, role } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: "Username and password required" });
  }

  try {
    const result = await pool.query("SELECT id, role, full_name, username, password_hash FROM users WHERE username = $1", [username]);
    const user = result.rows[0];

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (role && role !== user.role) {
      return res.status(401).json({ message: "Invalid role for user" });
    }

    const token = signToken(user);
    return res.json({ token, user: { id: user.id, role: user.role, name: user.full_name, username: user.username } });
  } catch (err) {
    if (isDatabaseUnavailable(err)) {
      return res.status(503).json({
        message: "Database service is unavailable",
        error: "Please start PostgreSQL and verify DATABASE_URL in backend/.env"
      });
    }

    return res.status(500).json({ message: "Login failed", error: getErrorMessage(err) });
  }
});

router.get("/me", authenticate, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, role, full_name, username, phone, village, mandal, district, team_size, team_leader_name, team_name, machine_type, machine_capacity, availability_status, profile, latitude, longitude FROM users WHERE id = $1",
      [req.user.id]
    );
    const user = result.rows[0];
    return res.json({ user });
  } catch (err) {
    return res.status(500).json({ message: "Unable to load profile" });
  }
});

// Update worker list (labour teams only)
router.patch("/workers", authenticate, async (req, res) => {
  try {
    const { workerList } = req.body;

    // Get current user role
    const userResult = await pool.query("SELECT role, profile FROM users WHERE id = $1", [req.user.id]);
    const user = userResult.rows[0];

    if (!user || user.role !== "labour") {
      return res.status(403).json({ message: "Only labour teams can manage workers" });
    }

    if (!Array.isArray(workerList)) {
      return res.status(400).json({ message: "Worker list must be an array" });
    }

    // Update profile with new worker list
    const currentProfile = user.profile || {};
    const updatedProfile = { ...currentProfile, workerList };

    await pool.query(
      "UPDATE users SET profile = $1 WHERE id = $2",
      [JSON.stringify(updatedProfile), req.user.id]
    );

    return res.json({ message: "Worker list updated", workerList });
  } catch (err) {
    console.error("Update workers error:", err);
    return res.status(500).json({ message: "Failed to update worker list" });
  }
});

module.exports = router;
