const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const worksRoutes = require("./routes/works");
const adminRoutes = require("./routes/admin");
const profileRoutes = require("./routes/profile");
const negotiationsRoutes = require("./routes/negotiations");
const paymentsRoutes = require("./routes/payments");
const reviewsRoutes = require("./routes/reviews");

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));
app.use(express.json({ limit: "5mb" }));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/works", worksRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/negotiations", negotiationsRoutes);
app.use("/api/payments", paymentsRoutes);
app.use("/api/reviews", reviewsRoutes);

module.exports = app;
