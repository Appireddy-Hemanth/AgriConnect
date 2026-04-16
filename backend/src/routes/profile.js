const express = require("express");
const bcrypt = require("bcryptjs");
const pool = require("../db/pool");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

// Get full profile
router.get("/", authenticate, async (req, res) => {
  try {
    // First try with all columns (including new ones)
    let result;
    try {
      result = await pool.query(
        `SELECT id, role, full_name, username, phone, village, mandal, district, 
                team_size, team_leader_name, team_name, machine_type, machine_capacity, 
                availability_status, profile, 
                COALESCE(profile_image, NULL) as profile_image, 
                created_at, 
                COALESCE(updated_at, created_at) as updated_at 
         FROM users WHERE id = $1`,
        [req.user.id]
      );
    } catch (columnErr) {
      // Fallback query without new columns
      console.log("Using fallback query (new columns may not exist)");
      result = await pool.query(
        `SELECT id, role, full_name, username, phone, village, mandal, district, 
                team_size, team_leader_name, team_name, machine_type, machine_capacity, 
                availability_status, profile, created_at
         FROM users WHERE id = $1`,
        [req.user.id]
      );
    }
    
    if (!result.rows.length) {
      return res.status(404).json({ message: "User not found" });
    }
    
    const user = result.rows[0];
    return res.json({ profile: user });
  } catch (err) {
    console.error("Get profile error:", err);
    return res.status(500).json({ message: "Failed to load profile" });
  }
});

// Update profile (role-based fields)
router.patch("/", authenticate, async (req, res) => {
  try {
    const { role } = req.user;
    
    // Admin cannot edit profile
    if (role === "admin") {
      return res.status(403).json({ message: "Admin profiles are read-only" });
    }
    
    const updates = [];
    const values = [];
    let paramCount = 1;
    
    // Common editable fields
    const commonFields = ["phone", "village", "mandal", "district"];
    
    // Role-specific editable fields
    const roleFields = {
      farmer: ["full_name", ...commonFields],
      labour: ["team_leader_name", "team_size", ...commonFields],
      machine: ["full_name", "machine_type", "machine_capacity", "availability_status", ...commonFields]
    };
    
    const allowedFields = roleFields[role] || [];
    
    // Build update query dynamically
    for (const field of allowedFields) {
      // Map frontend field names to database columns
      const fieldMap = {
        full_name: "full_name",
        phone: "phone",
        village: "village",
        mandal: "mandal",
        district: "district",
        team_size: "team_size",
        team_leader_name: "team_leader_name",
        machine_type: "machine_type",
        machine_capacity: "machine_capacity",
        availability_status: "availability_status"
      };
      
      const dbField = fieldMap[field];
      if (req.body[field] !== undefined && dbField) {
        updates.push(`${dbField} = $${paramCount}`);
        values.push(req.body[field]);
        paramCount++;
      }
    }
    
    // Handle profile JSONB updates
    if (req.body.profile) {
      const currentResult = await pool.query(
        "SELECT profile FROM users WHERE id = $1",
        [req.user.id]
      );
      const currentProfile = currentResult.rows[0]?.profile || {};
      const updatedProfile = { ...currentProfile, ...req.body.profile };
      
      updates.push(`profile = $${paramCount}`);
      values.push(JSON.stringify(updatedProfile));
      paramCount++;
    }
    
    // Handle profile image
    if (req.body.profile_image !== undefined) {
      updates.push(`profile_image = $${paramCount}`);
      values.push(req.body.profile_image);
      paramCount++;
    }
    
    if (updates.length === 0) {
      return res.status(400).json({ message: "No valid fields to update" });
    }
    
    values.push(req.user.id);
    
    const query = `
      UPDATE users 
      SET ${updates.join(", ")}, updated_at = NOW()
      WHERE id = $${paramCount}
      RETURNING id, role, full_name, username, phone, village, mandal, district,
                team_size, team_leader_name, team_name, machine_type, machine_capacity,
                availability_status, profile, profile_image, updated_at
    `;
    
    const result = await pool.query(query, values);
    
    return res.json({ 
      message: "Profile updated successfully",
      profile: result.rows[0]
    });
  } catch (err) {
    console.error("Update profile error:", err);
    return res.status(500).json({ message: "Failed to update profile" });
  }
});

// Change password
router.patch("/password", authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    
    // Admin cannot change password through this route
    if (req.user.role === "admin") {
      return res.status(403).json({ message: "Admin password change requires special permissions" });
    }
    
    // Validation
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: "All password fields are required" });
    }
    
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "New passwords do not match" });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }
    
    // Verify current password
    const userResult = await pool.query(
      "SELECT password_hash FROM users WHERE id = $1",
      [req.user.id]
    );
    
    if (!userResult.rows.length) {
      return res.status(404).json({ message: "User not found" });
    }
    
    const valid = await bcrypt.compare(currentPassword, userResult.rows[0].password_hash);
    if (!valid) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }
    
    // Update password
    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query(
      "UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2",
      [newHash, req.user.id]
    );
    
    return res.json({ message: "Password changed successfully" });
  } catch (err) {
    console.error("Change password error:", err);
    return res.status(500).json({ message: "Failed to change password" });
  }
});

// Update team members (labour teams only)
router.patch("/team-members", authenticate, async (req, res) => {
  try {
    if (req.user.role !== "labour") {
      return res.status(403).json({ message: "Only labour teams can manage team members" });
    }
    
    const { teamMembers } = req.body;
    
    if (!Array.isArray(teamMembers)) {
      return res.status(400).json({ message: "Team members must be an array" });
    }
    
    // Validate team members structure
    for (const member of teamMembers) {
      if (!member.name || typeof member.name !== "string") {
        return res.status(400).json({ message: "Each team member must have a name" });
      }
    }
    
    // Get current profile and update
    const currentResult = await pool.query(
      "SELECT profile, team_size FROM users WHERE id = $1",
      [req.user.id]
    );
    
    const currentProfile = currentResult.rows[0]?.profile || {};
    const teamSize = currentResult.rows[0]?.team_size || 15;
    
    if (teamMembers.length > teamSize) {
      return res.status(400).json({ 
        message: `Team members cannot exceed team size (${teamSize})` 
      });
    }
    
    const updatedProfile = { ...currentProfile, teamMembers };
    
    await pool.query(
      "UPDATE users SET profile = $1, updated_at = NOW() WHERE id = $2",
      [JSON.stringify(updatedProfile), req.user.id]
    );
    
    return res.json({ 
      message: "Team members updated successfully",
      teamMembers
    });
  } catch (err) {
    console.error("Update team members error:", err);
    return res.status(500).json({ message: "Failed to update team members" });
  }
});

// Update machine list (machine owners only)
router.patch("/machines", authenticate, async (req, res) => {
  try {
    if (req.user.role !== "machine") {
      return res.status(403).json({ message: "Only machine owners can manage machines" });
    }
    
    const { machines } = req.body;
    
    if (!Array.isArray(machines)) {
      return res.status(400).json({ message: "Machines must be an array" });
    }
    
    // Validate machine structure
    for (const machine of machines) {
      if (!machine.type || typeof machine.type !== "string") {
        return res.status(400).json({ message: "Each machine must have a type" });
      }
    }
    
    // Get current profile and update
    const currentResult = await pool.query(
      "SELECT profile FROM users WHERE id = $1",
      [req.user.id]
    );
    
    const currentProfile = currentResult.rows[0]?.profile || {};
    const updatedProfile = { ...currentProfile, machines };
    
    await pool.query(
      "UPDATE users SET profile = $1, updated_at = NOW() WHERE id = $2",
      [JSON.stringify(updatedProfile), req.user.id]
    );
    
    return res.json({ 
      message: "Machines updated successfully",
      machines
    });
  } catch (err) {
    console.error("Update machines error:", err);
    return res.status(500).json({ message: "Failed to update machines" });
  }
});

// Upload profile image (base64)
router.patch("/avatar", authenticate, async (req, res) => {
  try {
    const { image } = req.body;
    
    if (!image) {
      return res.status(400).json({ message: "Image data is required" });
    }
    
    // Basic validation - check if it's a valid base64 image
    if (!image.startsWith("data:image/")) {
      return res.status(400).json({ message: "Invalid image format" });
    }
    
    // Check size (limit to ~2MB base64)
    if (image.length > 2 * 1024 * 1024 * 1.37) {
      return res.status(400).json({ message: "Image too large. Maximum size is 2MB" });
    }
    
    await pool.query(
      "UPDATE users SET profile_image = $1, updated_at = NOW() WHERE id = $2",
      [image, req.user.id]
    );
    
    return res.json({ 
      message: "Profile image updated successfully",
      profile_image: image
    });
  } catch (err) {
    console.error("Upload avatar error:", err);
    return res.status(500).json({ message: "Failed to upload profile image" });
  }
});

module.exports = router;
