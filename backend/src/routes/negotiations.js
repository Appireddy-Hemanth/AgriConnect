const express = require("express");
const router = express.Router();
const pool = require("../db/pool");
const { authenticate } = require("../middleware/auth");

// Get all negotiations for a work (farmer view)
router.get("/work/:workId", authenticate, async (req, res) => {
  try {
    const { workId } = req.params;
    
    // Verify the user owns this work or is a provider with negotiation
    const workResult = await pool.query(
      "SELECT farmer_id FROM works WHERE id = $1",
      [workId]
    );
    
    if (!workResult.rows.length) {
      return res.status(404).json({ message: "Work not found" });
    }
    
    const isFarmer = workResult.rows[0].farmer_id === req.user.id;
    
    let query;
    let params;
    
    if (isFarmer) {
      // Farmer can see all negotiations for their work
      query = `
        SELECT n.*, u.full_name as provider_name, u.team_name, u.phone
        FROM negotiations n
        JOIN users u ON n.provider_id = u.id
        WHERE n.work_id = $1
        ORDER BY n.updated_at DESC
      `;
      params = [workId];
    } else {
      // Provider can only see their own negotiation
      query = `
        SELECT n.*, u.full_name as farmer_name, u.phone as farmer_phone
        FROM negotiations n
        JOIN users u ON n.farmer_id = u.id
        WHERE n.work_id = $1 AND n.provider_id = $2
      `;
      params = [workId, req.user.id];
    }
    
    const result = await pool.query(query, params);
    
    return res.json({ negotiations: result.rows });
  } catch (err) {
    console.error("Get negotiations error:", err);
    return res.status(500).json({ message: "Failed to fetch negotiations" });
  }
});

// Get provider's negotiations (all their active negotiations)
router.get("/my-negotiations", authenticate, async (req, res) => {
  try {
    if (req.user.role === "farmer") {
      // Get negotiations on farmer's works
      const result = await pool.query(`
        SELECT n.*, w.work_type, w.category, w.details, u.full_name as provider_name, u.team_name
        FROM negotiations n
        JOIN works w ON n.work_id = w.id
        JOIN users u ON n.provider_id = u.id
        WHERE n.farmer_id = $1
        ORDER BY n.updated_at DESC
      `, [req.user.id]);
      
      return res.json({ negotiations: result.rows });
    } else {
      // Get provider's negotiations
      const result = await pool.query(`
        SELECT n.*, w.work_type, w.category, w.details, w.location, u.full_name as farmer_name
        FROM negotiations n
        JOIN works w ON n.work_id = w.id
        JOIN users u ON n.farmer_id = u.id
        WHERE n.provider_id = $1
        ORDER BY n.updated_at DESC
      `, [req.user.id]);
      
      return res.json({ negotiations: result.rows });
    }
  } catch (err) {
    console.error("Get my negotiations error:", err);
    return res.status(500).json({ message: "Failed to fetch negotiations" });
  }
});

// Create or update a negotiation (provider initiates bargain)
router.post("/create", authenticate, async (req, res) => {
  try {
    const { workId, offerPrice, message } = req.body;
    
    if (req.user.role === "farmer") {
      return res.status(403).json({ message: "Farmers cannot initiate negotiations" });
    }
    
    // Validate offer price
    if (!offerPrice || offerPrice <= 0) {
      return res.status(400).json({ message: "Invalid offer price" });
    }
    
    // Get work details
    const workResult = await pool.query(
      "SELECT * FROM works WHERE id = $1",
      [workId]
    );
    
    if (!workResult.rows.length) {
      return res.status(404).json({ message: "Work not found" });
    }
    
    const work = workResult.rows[0];
    
    // Check work status
    if (work.status !== "Posted") {
      return res.status(400).json({ message: "Work is not available for negotiation" });
    }
    
    // Check if provider is the right type
    const providerRole = req.user.role;
    if (work.category === "labour" && providerRole !== "labour") {
      return res.status(403).json({ message: "Only labour teams can negotiate labour work" });
    }
    if (work.category === "machine" && providerRole !== "machine") {
      return res.status(403).json({ message: "Only machine owners can negotiate machine work" });
    }
    
    // Calculate original price
    const originalPrice = work.price_original || 
      work.payment?.totalAmount || 
      (work.payment?.amountPerLabour * (work.details?.numberOfLabourers || 1)) ||
      (work.payment?.amountPerAcre * (work.details?.acres || 1)) ||
      0;
    
    // Check if negotiation already exists
    const existingResult = await pool.query(
      "SELECT * FROM negotiations WHERE work_id = $1 AND provider_id = $2",
      [workId, req.user.id]
    );
    
    if (existingResult.rows.length) {
      const existing = existingResult.rows[0];
      
      // Check if it's closed
      if (existing.status === "agreed") {
        return res.status(400).json({ message: "Negotiation already agreed" });
      }
      if (existing.status === "rejected") {
        return res.status(400).json({ message: "Negotiation was rejected" });
      }
      if (existing.status === "expired") {
        return res.status(400).json({ message: "Negotiation has expired" });
      }
      
      // Check if it's provider's turn
      if (existing.last_offer_by === "provider") {
        return res.status(400).json({ message: "Waiting for farmer's response" });
      }
      
      // Check round limit
      if (existing.round_count >= (work.max_negotiation_rounds || 3)) {
        return res.status(400).json({ message: "Maximum negotiation rounds reached" });
      }
      
      // Update existing negotiation
      const updateResult = await pool.query(`
        UPDATE negotiations 
        SET current_offer_price = $1, 
            last_offer_by = 'provider', 
            round_count = round_count + 1,
            message = $2,
            expires_at = NOW() + INTERVAL '24 hours',
            updated_at = NOW()
        WHERE id = $3
        RETURNING *
      `, [offerPrice, message || null, existing.id]);
      
      return res.json({ 
        negotiation: updateResult.rows[0],
        message: "Counter offer sent"
      });
    }
    
    // Create new negotiation
    const insertResult = await pool.query(`
      INSERT INTO negotiations (
        work_id, farmer_id, provider_id, provider_role,
        original_price, current_offer_price, last_offer_by,
        round_count, status, message, expires_at
      ) VALUES ($1, $2, $3, $4, $5, $6, 'provider', 1, 'active', $7, NOW() + INTERVAL '24 hours')
      RETURNING *
    `, [workId, work.farmer_id, req.user.id, providerRole, originalPrice, offerPrice, message || null]);
    
    // Update work negotiation status
    await pool.query(
      "UPDATE works SET negotiation_status = 'active' WHERE id = $1",
      [workId]
    );
    
    return res.status(201).json({
      negotiation: insertResult.rows[0],
      message: "Negotiation started"
    });
  } catch (err) {
    console.error("Create negotiation error:", err);
    return res.status(500).json({ message: "Failed to create negotiation" });
  }
});

// Respond to negotiation (accept, reject, counter)
router.post("/respond", authenticate, async (req, res) => {
  try {
    const { negotiationId, action, counterPrice, message } = req.body;
    
    if (!["accept", "reject", "counter"].includes(action)) {
      return res.status(400).json({ message: "Invalid action" });
    }
    
    // Get negotiation
    const negResult = await pool.query(
      "SELECT * FROM negotiations WHERE id = $1",
      [negotiationId]
    );
    
    if (!negResult.rows.length) {
      return res.status(404).json({ message: "Negotiation not found" });
    }
    
    const negotiation = negResult.rows[0];
    
    // Check if user is involved
    const isFarmer = negotiation.farmer_id === req.user.id;
    const isProvider = negotiation.provider_id === req.user.id;
    
    if (!isFarmer && !isProvider) {
      return res.status(403).json({ message: "You are not part of this negotiation" });
    }
    
    // Check negotiation status
    if (negotiation.status !== "active") {
      return res.status(400).json({ message: `Negotiation is ${negotiation.status}` });
    }
    
    // Check if expired
    if (new Date(negotiation.expires_at) < new Date()) {
      await pool.query(
        "UPDATE negotiations SET status = 'expired' WHERE id = $1",
        [negotiationId]
      );
      return res.status(400).json({ message: "Negotiation has expired" });
    }
    
    // Determine whose turn it is
    const expectedResponder = negotiation.last_offer_by === "farmer" ? "provider" : "farmer";
    const actualResponder = isFarmer ? "farmer" : "provider";
    
    if (expectedResponder !== actualResponder) {
      return res.status(400).json({ message: `Waiting for ${expectedResponder}'s response` });
    }
    
    // Get work for round limit check
    const workResult = await pool.query(
      "SELECT max_negotiation_rounds FROM works WHERE id = $1",
      [negotiation.work_id]
    );
    const maxRounds = workResult.rows[0]?.max_negotiation_rounds || 3;
    
    if (action === "accept") {
      // Accept the current offer
      await pool.query(`
        UPDATE negotiations 
        SET status = 'agreed', updated_at = NOW()
        WHERE id = $1
      `, [negotiationId]);
      
      // Auto-accept the work and assign to provider
      await pool.query(`
        UPDATE works 
        SET status = 'Accepted',
            price_final = $1, 
            negotiation_status = 'completed',
            assignee_id = $2,
            assignee_role = $3
        WHERE id = $4
      `, [negotiation.current_offer_price, negotiation.provider_id, negotiation.provider_role, negotiation.work_id]);
      
      // Reject all other active negotiations for this work
      await pool.query(
        "UPDATE negotiations SET status = 'rejected' WHERE work_id = $1 AND id != $2 AND status = 'active'",
        [negotiation.work_id, negotiationId]
      );
      
      return res.json({ 
        message: "Offer accepted! Work has been assigned.",
        finalPrice: negotiation.current_offer_price,
        workAccepted: true
      });
    }
    
    if (action === "reject") {
      // Reject the negotiation
      await pool.query(`
        UPDATE negotiations 
        SET status = 'rejected', updated_at = NOW()
        WHERE id = $1
      `, [negotiationId]);
      
      // Check if there are other active negotiations
      const otherActive = await pool.query(
        "SELECT id FROM negotiations WHERE work_id = $1 AND status = 'active' AND id != $2",
        [negotiation.work_id, negotiationId]
      );
      
      if (otherActive.rows.length === 0) {
        await pool.query(
          "UPDATE works SET negotiation_status = 'none' WHERE id = $1",
          [negotiation.work_id]
        );
      }
      
      return res.json({ message: "Negotiation rejected" });
    }
    
    if (action === "counter") {
      // Validate counter price
      if (!counterPrice || counterPrice <= 0) {
        return res.status(400).json({ message: "Invalid counter price" });
      }
      
      // Check round limit
      if (negotiation.round_count >= maxRounds) {
        return res.status(400).json({ message: "Maximum negotiation rounds reached. Accept or reject." });
      }
      
      // Update with counter offer
      await pool.query(`
        UPDATE negotiations 
        SET current_offer_price = $1,
            last_offer_by = $2,
            round_count = round_count + 1,
            message = $3,
            expires_at = NOW() + INTERVAL '24 hours',
            updated_at = NOW()
        WHERE id = $4
      `, [counterPrice, actualResponder, message || null, negotiationId]);
      
      return res.json({ message: "Counter offer sent" });
    }
  } catch (err) {
    console.error("Respond negotiation error:", err);
    return res.status(500).json({ message: "Failed to respond to negotiation" });
  }
});

// Get single negotiation details
router.get("/:id", authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT n.*, 
        w.work_type, w.category, w.details, w.location, w.schedule,
        f.full_name as farmer_name, f.phone as farmer_phone,
        p.full_name as provider_name, p.team_name, p.phone as provider_phone
      FROM negotiations n
      JOIN works w ON n.work_id = w.id
      JOIN users f ON n.farmer_id = f.id
      JOIN users p ON n.provider_id = p.id
      WHERE n.id = $1
    `, [id]);
    
    if (!result.rows.length) {
      return res.status(404).json({ message: "Negotiation not found" });
    }
    
    const negotiation = result.rows[0];
    
    // Check if user is involved
    if (negotiation.farmer_id !== req.user.id && negotiation.provider_id !== req.user.id) {
      return res.status(403).json({ message: "Access denied" });
    }
    
    return res.json({ negotiation });
  } catch (err) {
    console.error("Get negotiation error:", err);
    return res.status(500).json({ message: "Failed to fetch negotiation" });
  }
});

// Expire old negotiations (can be called by cron job)
router.post("/expire-old", async (req, res) => {
  try {
    const result = await pool.query(`
      UPDATE negotiations 
      SET status = 'expired', updated_at = NOW()
      WHERE status = 'active' AND expires_at < NOW()
      RETURNING id, work_id
    `);
    
    // Update work negotiation status for expired negotiations
    for (const neg of result.rows) {
      const otherActive = await pool.query(
        "SELECT id FROM negotiations WHERE work_id = $1 AND status = 'active'",
        [neg.work_id]
      );
      
      if (otherActive.rows.length === 0) {
        await pool.query(
          "UPDATE works SET negotiation_status = 'none' WHERE id = $1",
          [neg.work_id]
        );
      }
    }
    
    return res.json({ 
      message: `Expired ${result.rows.length} negotiations`,
      expired: result.rows.length
    });
  } catch (err) {
    console.error("Expire negotiations error:", err);
    return res.status(500).json({ message: "Failed to expire negotiations" });
  }
});

module.exports = router;
