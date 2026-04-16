const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Connection pool settings
  max: 10,                    // Maximum connections in pool
  idleTimeoutMillis: 30000,   // Close idle connections after 30s
  connectionTimeoutMillis: 10000, // Connection timeout 10s
});

// Handle pool errors to prevent crashes
pool.on("error", (err, client) => {
  console.error("Unexpected error on idle database client:", err.message);
  // Don't exit - the pool will handle reconnection
});

// Handle connection events
pool.on("connect", () => {
  console.log("New database connection established");
});

module.exports = pool;
