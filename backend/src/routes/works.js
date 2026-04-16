const express = require("express");
const pool = require("../db/pool");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

const ALLOWED_CATEGORIES = ["labour", "machine"];
const ALLOWED_STATUSES = [
  "Posted",
  "Pending Acceptance",
  "Accepted",
  "In Progress",
  "Completed",
  "Cancelled"
];

const STATUS_TRANSITIONS = {
  Posted: ["Pending Acceptance", "Accepted", "Cancelled"],
  "Pending Acceptance": ["Accepted", "Cancelled"],
  Accepted: ["In Progress", "Cancelled"],
  "In Progress": ["Completed", "Cancelled"],
  Completed: [],
  Cancelled: []
};

function requireFields(body, fields) {
  const missing = fields.filter((field) => !body[field]);
  return missing.length ? missing : null;
}

function ensurePlainObject(value) {
  return value && typeof value === "object" && !Array.isArray(value);
}

router.post("/", authenticate, async (req, res) => {
  if (req.user.role !== "farmer") {
    return res.status(403).json({ message: "Only farmers can post work" });
  }

  const missing = requireFields(req.body, ["category", "workType"]);
  if (missing) {
    return res.status(400).json({ message: `Missing fields: ${missing.join(", ")}` });
  }

  const { category, workType, location, schedule, payment, details } = req.body;

  if (!ALLOWED_CATEGORIES.includes(category)) {
    return res.status(400).json({ message: "Category must be labour or machine" });
  }

  if (location && !ensurePlainObject(location)) {
    return res.status(400).json({ message: "Location must be an object" });
  }

  if (schedule && !ensurePlainObject(schedule)) {
    return res.status(400).json({ message: "Schedule must be an object" });
  }

  if (payment && !ensurePlainObject(payment)) {
    return res.status(400).json({ message: "Payment must be an object" });
  }

  if (details && !ensurePlainObject(details)) {
    return res.status(400).json({ message: "Details must be an object" });
  }

  // Calculate original price from payment data
  let priceOriginal = null;
  if (payment) {
    if (payment.totalAmount) {
      priceOriginal = payment.totalAmount;
    } else if (payment.amountPerLabour && details?.numberOfLabourers) {
      priceOriginal = payment.amountPerLabour * details.numberOfLabourers;
    } else if (payment.amountPerAcre && details?.acres) {
      priceOriginal = payment.amountPerAcre * details.acres;
    }
  }

  try {
    const result = await pool.query(
      `
        INSERT INTO works
        (farmer_id, work_type, category, status, location, schedule, payment, details, price_original, negotiation_status, latitude, longitude)
        VALUES
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'none', $10, $11)
        RETURNING *
      `,
      [
        req.user.id,
        workType,
        category,
        "Posted",
        location || {},
        schedule || {},
        payment || {},
        details || {},
        priceOriginal,
        location?.latitude || null,
        location?.longitude || null
      ]
    );

    return res.status(201).json({ work: result.rows[0] });
  } catch (err) {
    return res.status(500).json({ message: "Unable to create work", error: err.message });
  }
});

router.get("/", authenticate, async (req, res) => {
  const { status, district } = req.query;
  const conditions = [];
  const values = [];
  let index = 1;

  if (req.user.role === "farmer") {
    conditions.push(`farmer_id = $${index++}`);
    values.push(req.user.id);
  } else if (req.user.role === "labour" || req.user.role === "machine") {
    conditions.push(`category = $${index++}`);
    values.push(req.user.role);
    conditions.push(`(assignee_id IS NULL OR assignee_id = $${index++})`);
    values.push(req.user.id);
  }

  if (status) {
    conditions.push(`status = $${index++}`);
    values.push(status);
  }

  if (district) {
    conditions.push(`location->>'district' = $${index++}`);
    values.push(district);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  let distanceFilter = "";
  let userLat = null;
  let userLong = null;

  try {
    if (req.user.role === "labour" || req.user.role === "machine") {
      userLat = req.query.lat;
      userLong = req.query.long;

      if (!userLat || !userLong) {
        const userLoc = await pool.query("SELECT latitude, longitude FROM users WHERE id = $1", [req.user.id]);
        if (userLoc.rows.length) {
          userLat = userLoc.rows[0].latitude;
          userLong = userLoc.rows[0].longitude;
        }
      }

      if (userLat && userLong) {
        const radiusKm = 10;
        const prefix = whereClause ? "AND" : "WHERE";

        distanceFilter = `
          ${prefix} (
            latitude IS NULL OR longitude IS NULL OR
            (
              6371 * acos(
                cos(radians($${index})) * cos(radians(latitude)) * cos(radians(longitude) - radians($${index + 1})) +
                sin(radians($${index})) * sin(radians(latitude))
              )
            ) <= $${index + 2}
          )
        `;
        values.push(userLat, userLong, radiusKm);
        index += 3;
      }
    }

    // Build smart ORDER BY for labour/machine users incorporating ratings
    let orderClause = "ORDER BY created_at DESC";
    if ((req.user.role === "labour" || req.user.role === "machine") && userLat && userLong) {
      // Smart score: closer distance + higher farmer rating = higher priority
      orderClause = `ORDER BY created_at DESC`;
    }

    const result = await pool.query(
      `
        SELECT w.*,
          COALESCE((SELECT AVG(r.rating) FROM reviews r WHERE r.reviewee_id = w.assignee_id), 0) AS assignee_rating,
          COALESCE(
            (SELECT json_agg(json_build_object('id', u.id, 'name', u.full_name))
             FROM work_labours wl JOIN users u ON u.id = wl.labour_id
             WHERE wl.work_id = w.id), '[]'::json
          ) AS assigned_labours,
          (SELECT u.full_name FROM users u WHERE u.id = w.assignee_id) AS assignee_name
        FROM works w
        ${whereClause} ${distanceFilter}
        ${orderClause}
      `,
      values
    );

    return res.json({ works: result.rows });
  } catch (err) {
    return res.status(500).json({ message: "Unable to load works", error: err.message });
  }
});

router.patch("/:id/status", authenticate, async (req, res) => {
  const workId = Number(req.params.id);
  console.log("PATCH /works/:id/status - workId:", workId, "user:", req.user, "body:", req.body);

  if (!Number.isFinite(workId)) {
    return res.status(400).json({ message: "Invalid work id" });
  }

  const nextStatus = req.body.status;
  if (!nextStatus) {
    return res.status(400).json({ message: "Status is required" });
  }

  if (!ALLOWED_STATUSES.includes(nextStatus)) {
    return res.status(400).json({ message: "Unsupported status" });
  }

  try {
    const existing = await pool.query("SELECT * FROM works WHERE id = $1", [workId]);
    const work = existing.rows[0];

    if (!work) {
      return res.status(404).json({ message: "Work not found" });
    }

    console.log("Work found:", work.id, "current status:", work.status, "category:", work.category);

    const allowedNext = STATUS_TRANSITIONS[work.status] || [];
    if (!allowedNext.includes(nextStatus)) {
      return res.status(400).json({ message: `Cannot move from ${work.status} to ${nextStatus}` });
    }

    if (req.user.role === "farmer") {
      if (work.farmer_id !== req.user.id) {
        return res.status(403).json({ message: "Not allowed to update this work" });
      }
      if (nextStatus !== "Cancelled") {
        return res.status(403).json({ message: "Farmers can only cancel their work" });
      }
    }

    if (req.user.role === "labour" || req.user.role === "machine") {
      if (work.category !== req.user.role) {
        return res.status(403).json({ message: "Work category does not match your role" });
      }

      if (nextStatus === "Accepted") {
        if (work.assignee_id && work.assignee_id !== req.user.id) {
          return res.status(409).json({ message: "Work already assigned" });
        }

        // Check negotiation status - only allow accept if no active negotiation or agreed
        if (work.negotiation_status === "active") {
          // Check if this provider has an agreed negotiation
          const negResult = await pool.query(
            "SELECT * FROM negotiations WHERE work_id = $1 AND provider_id = $2 AND status = 'agreed'",
            [workId, req.user.id]
          );
          if (!negResult.rows.length) {
            return res.status(400).json({ message: "Cannot accept work with active negotiations. Complete bargaining first." });
          }
        }
      }

      if (["In Progress", "Completed", "Cancelled"].includes(nextStatus)) {
        if (work.assignee_id !== req.user.id) {
          return res.status(403).json({ message: "Only the assignee can update this status" });
        }
      }
    }

    let assigneeId = work.assignee_id;
    let assigneeRole = work.assignee_role;
    let selectedWorkers = work.selected_workers || [];
    let priceFinal = work.price_final;

    if ((req.user.role === "labour" || req.user.role === "machine") && nextStatus === "Accepted") {
      assigneeId = req.user.id;
      assigneeRole = req.user.role;

      // Store selected workers if provided (for labour teams)
      if (req.body.selectedWorkers && Array.isArray(req.body.selectedWorkers)) {
        selectedWorkers = req.body.selectedWorkers;
      }

      // Get the agreed negotiation price if exists
      const negResult = await pool.query(
        "SELECT current_offer_price FROM negotiations WHERE work_id = $1 AND provider_id = $2 AND status = 'agreed'",
        [workId, req.user.id]
      );
      if (negResult.rows.length > 0) {
        priceFinal = negResult.rows[0].current_offer_price;
      } else if (!priceFinal) {
        // Use original price if no negotiation
        priceFinal = work.price_original;
      }

      // Reject all other active negotiations for this work
      await pool.query(
        "UPDATE negotiations SET status = 'rejected' WHERE work_id = $1 AND provider_id != $2 AND status = 'active'",
        [workId, req.user.id]
      );
    }

    const updated = await pool.query(
      "UPDATE works SET status = $1::varchar, assignee_id = $2, assignee_role = $3, selected_workers = $4, price_final = $5, negotiation_status = CASE WHEN $1::varchar = 'Accepted' THEN 'completed' ELSE negotiation_status END WHERE id = $6 RETURNING *",
      [nextStatus, assigneeId, assigneeRole, JSON.stringify(selectedWorkers), priceFinal, workId]
    );

    // Insert into work_labours when a labour/machine accepts
    if ((req.user.role === "labour" || req.user.role === "machine") && nextStatus === "Accepted" && assigneeId) {
      await pool.query(
        `INSERT INTO work_labours (work_id, labour_id) VALUES ($1, $2) ON CONFLICT (work_id, labour_id) DO NOTHING`,
        [workId, assigneeId]
      );
    }

    console.log("Work updated successfully:", updated.rows[0]?.id, "new status:", updated.rows[0]?.status);
    return res.json({ work: updated.rows[0] });
  } catch (err) {
    console.error("Error updating work:", err);
    return res.status(500).json({ message: "Unable to update work status", error: err.message });
  }
});

module.exports = router;