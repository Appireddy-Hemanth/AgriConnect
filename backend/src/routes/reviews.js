const express = require("express");
const pool = require("../db/pool");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

// POST /api/reviews - Submit a review (farmers only, after work completed)
router.post("/", authenticate, async (req, res) => {
  const { work_id, reviewee_id, rating, comment, feedback } = req.body;

  // Only farmers can review
  if (req.user.role !== "farmer") {
    return res.status(403).json({ message: "Only farmers can submit reviews." });
  }

  // Validate rating
  if (!rating || rating < 1 || rating > 5) {
    return res.status(400).json({ message: "Rating must be between 1 and 5." });
  }

  if (!work_id || !reviewee_id) {
    return res.status(400).json({ message: "work_id and reviewee_id are required." });
  }

  // Comment is required (mandatory feedback)
  if (!comment || !comment.trim()) {
    return res.status(400).json({ message: "Please provide your feedback comment." });
  }

  // Prevent self-review
  if (req.user.id === reviewee_id) {
    return res.status(400).json({ message: "You cannot review yourself." });
  }

  try {
    // Verify the work exists, belongs to this farmer, and is completed
    const workResult = await pool.query(
      "SELECT * FROM works WHERE id = $1",
      [work_id]
    );

    if (!workResult.rows.length) {
      return res.status(404).json({ message: "Work not found." });
    }

    const work = workResult.rows[0];

    if (work.farmer_id !== req.user.id) {
      return res.status(403).json({ message: "You can only review works you posted." });
    }

    if (work.status !== "Completed") {
      return res.status(400).json({ message: "You can only review completed works." });
    }

    if (work.payment_status !== "completed") {
      return res.status(400).json({ message: "Payment must be completed before reviewing." });
    }

    if (work.assignee_id !== reviewee_id) {
      return res.status(400).json({ message: "You can only review the assigned worker." });
    }

    // Prevent duplicate review submissions
    const existingReview = await pool.query(
      "SELECT id FROM reviews WHERE work_id = $1 AND reviewer_id = $2",
      [work_id, req.user.id]
    );

    if (existingReview.rows.length) {
      return res.status(409).json({ message: "You have already reviewed this work." });
    }

    // Insert the review
    const result = await pool.query(
      `INSERT INTO reviews (work_id, reviewer_id, reviewee_id, rating, comment, feedback)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [work_id, req.user.id, reviewee_id, rating, comment.trim(), JSON.stringify(feedback || {})]
    );

    // Update review_status on work
    await pool.query(
      "UPDATE works SET review_status = 'reviewed' WHERE id = $1",
      [work_id]
    );

    res.status(201).json({
      message: "Review submitted successfully!",
      review: result.rows[0]
    });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ message: "You have already reviewed this work." });
    }
    console.error("Error submitting review:", err);
    res.status(500).json({ message: "Failed to submit review.", error: err.message });
  }
});

// GET /api/reviews/user/:userId - Get reviews and average rating for a user
router.get("/user/:userId", authenticate, async (req, res) => {
  const userId = Number(req.params.userId);

  if (!Number.isFinite(userId)) {
    return res.status(400).json({ message: "Invalid user ID." });
  }

  try {
    // Get average rating and count
    const statsResult = await pool.query(
      `SELECT 
        COALESCE(AVG(rating), 0) AS average_rating,
        COUNT(*) AS total_reviews
       FROM reviews
       WHERE reviewee_id = $1`,
      [userId]
    );

    // Get individual reviews with reviewer info
    const reviewsResult = await pool.query(
      `SELECT r.*, u.full_name AS reviewer_name, w.work_type
       FROM reviews r
       JOIN users u ON r.reviewer_id = u.id
       JOIN works w ON r.work_id = w.id
       WHERE r.reviewee_id = $1
       ORDER BY r.created_at DESC`,
      [userId]
    );

    res.json({
      average_rating: parseFloat(Number(statsResult.rows[0].average_rating).toFixed(1)),
      total_reviews: parseInt(statsResult.rows[0].total_reviews),
      reviews: reviewsResult.rows
    });
  } catch (err) {
    console.error("Error fetching reviews:", err);
    res.status(500).json({ message: "Failed to fetch reviews.", error: err.message });
  }
});

// GET /api/reviews/work/:workId - Check if a work has been reviewed by current user
router.get("/work/:workId", authenticate, async (req, res) => {
  const workId = Number(req.params.workId);

  if (!Number.isFinite(workId)) {
    return res.status(400).json({ message: "Invalid work ID." });
  }

  try {
    const result = await pool.query(
      "SELECT * FROM reviews WHERE work_id = $1 AND reviewer_id = $2",
      [workId, req.user.id]
    );

    res.json({
      reviewed: result.rows.length > 0,
      review: result.rows[0] || null
    });
  } catch (err) {
    console.error("Error checking review:", err);
    res.status(500).json({ message: "Failed to check review.", error: err.message });
  }
});

// GET /api/reviews/my-rating - Get current user's own rating (for labour/machine)
router.get("/my-rating", authenticate, async (req, res) => {
  try {
    const statsResult = await pool.query(
      `SELECT 
        COALESCE(AVG(rating), 0) AS average_rating,
        COUNT(*) AS total_reviews
       FROM reviews
       WHERE reviewee_id = $1`,
      [req.user.id]
    );

    res.json({
      average_rating: parseFloat(Number(statsResult.rows[0].average_rating).toFixed(1)),
      total_reviews: parseInt(statsResult.rows[0].total_reviews)
    });
  } catch (err) {
    console.error("Error fetching my rating:", err);
    res.status(500).json({ message: "Failed to fetch rating.", error: err.message });
  }
});

module.exports = router;
