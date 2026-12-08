require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');
const { pool: dbPool, healthCheck } = require('./db');  // Destructure pool and healthCheck

const app = express();

// Middleware
app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:5174'], credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded licence images
const uploadDir = path.join(__dirname, process.env.UPLOAD_DIR || 'uploads');
app.use('/uploads', express.static(uploadDir));

// Routes
app.use('/api/auth',   require('./routes/auth'));
app.use('/api/driver', require('./routes/driver'));
app.use('/api/rides',  require('./routes/rides'));
app.use('/api/admin',  require('./routes/admin'));

app.get('/', (req, res) => {
  res.send('Welcome to UrbanPool API!');
});

// Basic health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

// DB health check
app.get('/api/db-health', async (req, res) => {
  const health = await healthCheck();
  if (health.healthy) {
    res.json({ db: 'healthy', ...health });
  } else {
    res.status(500).json({ db: 'unhealthy', ...health });
  }
});

// Error handler
app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE')
    return res.status(413).json({ error: 'File too large. Maximum 5MB.' });
  console.error(err);
  res.status(500).json({ error: err.message || 'Internal server error.' });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`🚀 UrbanPool server running on http://localhost:${PORT}`));

