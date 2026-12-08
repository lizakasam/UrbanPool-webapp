const express = require('express');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const { pool } = require('../db');
const { authMiddleware } = require('../middleware');

const router = express.Router();

// Configure multer for licence uploads
const uploadDir = path.join(__dirname, '..', process.env.UPLOAD_DIR || 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename:    (req, file, cb) => {
    const ext  = path.extname(file.originalname);
    const name = `licence_${req.userId}_${Date.now()}${ext}`;
    cb(null, name);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg','.jpeg','.png','.pdf','.webp'];
    if (allowed.includes(path.extname(file.originalname).toLowerCase())) cb(null, true);
    else cb(new Error('Only images and PDF are allowed.'));
  },
});

/*  POST /api/driver/apply  */
router.post('/apply', authMiddleware, upload.single('licenseImage'), async (req, res) => {
  const { licenseNumber, licenseExpiry, vehicleModel, vehiclePlate, vehicleYear } = req.body;
  if (!licenseNumber || !licenseExpiry || !vehicleModel || !vehiclePlate)
    return res.status(400).json({ error: 'All fields are required.' });
  if (!req.file)
    return res.status(400).json({ error: 'Licence image is required.' });

  try {
    // Check for existing pending/approved application
    const [existing] = await pool.query(
      "SELECT id, status FROM driver_applications WHERE user_id = ? AND status IN ('pending','approved')",
      [req.userId]
    );
    if (existing.length)
      return res.status(409).json({ error: `Application already ${existing[0].status}.` });

    await pool.query(
      `INSERT INTO driver_applications
        (user_id, license_number, license_expiry, license_image, vehicle_model, vehicle_plate, vehicle_year)
       VALUES (?,?,?,?,?,?,?)`,
      [req.userId, licenseNumber, licenseExpiry, req.file.filename, vehicleModel, vehiclePlate, vehicleYear || null]
    );
    res.status(201).json({ ok: true, message: 'Application submitted. Awaiting admin approval.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to submit application.' });
  }
});

/* GET /api/driver/status  */
router.get('/status', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM driver_applications WHERE user_id = ? ORDER BY submitted_at DESC LIMIT 1',
      [req.userId]
    );
    res.json(rows[0] || null);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch status.' });
  }
});

module.exports = router;
