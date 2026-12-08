const mysql = require('mysql2/promise');
require('dotenv').config();

const pool = mysql.createPool({
  host:            process.env.DB_HOST     || 'localhost',
  port:            parseInt(process.env.DB_PORT || '3306'),
  user:            process.env.DB_USER     || 'root',
  password:        process.env.DB_PASSWORD || '',
  database:        process.env.DB_NAME     || 'urbanpool',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 50,
  acquireTimeout: 60000,
  timeout: 60000,
  resetAfterUse: true,
  timezone:        '+00:00',
});

// Health check function
async function healthCheck() {
  try {
    const [result] = await pool.query('SELECT 1 as healthy');
    return { healthy: true, result: result[0].healthy };
  } catch (err) {
    return { healthy: false, error: err.message };
  }
}

// Test connection + query on startup (better than just getConnection)
(async () => {
  try {
    const health = await healthCheck();
    if (health.healthy) {
      console.log('✅ MySQL pool healthy - startup query OK');
    } else {
      throw new Error(health.error);
    }
  } catch (err) {
    console.error('❌ MySQL pool failed startup test:', err.message);
    process.exit(1);
  }
})();

module.exports = { pool, healthCheck };

