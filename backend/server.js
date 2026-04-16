require("dotenv").config();
const pool = require("./src/db/pool");
const app = require("./src/app");

const port = process.env.PORT || 5000;

async function startServer() {
  // Check if DATABASE_URL is configured
  if (!process.env.DATABASE_URL) {
    console.error("❌ DATABASE_URL environment variable is not set!");
    console.error("   Please create a .env file with DATABASE_URL=postgresql://...");
    process.exit(1);
  }

  try {
    // Test database connection using the pool
    const client = await pool.connect();
    console.log("✅ Database Connected Successfully");
    client.release();

    app.listen(port, () => {
      console.log(`🚀 AgriLink API listening on port ${port}`);
    });

  } catch (err) {
    console.error("❌ Database Connection Failed:");
    console.error("   Error:", err.message || err);
    console.error("   Code:", err.code);
    if (err.code === "ENOTFOUND") {
      console.error("   Hint: Check if the database hostname is correct");
    } else if (err.code === "ECONNREFUSED") {
      console.error("   Hint: Check if PostgreSQL is running");
    } else if (err.code === "28P01") {
      console.error("   Hint: Check database username/password");
    }
    process.exit(1);
  }
}

startServer();
