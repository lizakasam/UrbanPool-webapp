const express  = require('express');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const { pool } = require('../db');
const { authMiddleware, SECRET } = require('../middleware');
const router = express.Router();

/*POST /api/auth/register  */
router.post('/register', async (req, res) => {
  const { firstName, lastName, email, password, phone } = req.body;
  if (!firstName || !lastName || !email || !password)
    return res.status(400).json({ error: 'All fields are required.' });
  if (password.length < 8)
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });

  try {
    console.log('JWT Secret:', SECRET);
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email.toLowerCase()]);
    if (existing.length)
      return res.status(409).json({ error: 'An account with this email already exists.' });

    const hash = await bcrypt.hash(password, 10);
    const [result] = await pool.query(
      'INSERT INTO users (first_name, last_name, email, password, phone) VALUES (?,?,?,?,?)',
      [firstName, lastName, email.toLowerCase(), hash, phone || null]
    );
    console.log("hello")
    const user = { id: result.insertId, firstName, lastName, email: email.toLowerCase(), phone, role: 'rider', rating: 5.0 };
    const token = jwt.sign({ userId: user.id, role: user.role }, SECRET, { expiresIn: '7d' });
    res.status(201).json({ token, user });
  } catch (err) {
    console.error('Error during registration:', err.message);
    console.error('Stack trace:', err.stack);
    res.status(500).json({ error: 'Server error during registration.' });
  }
});

/* POST /api/auth/login  */
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password are required.' });

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email.toLowerCase()]);
    if (!rows.length)
      return res.status(401).json({ error: 'No account found. Please sign up.' });

    const dbUser = rows[0];
    const match  = await bcrypt.compare(password, dbUser.password);
    if (!match)
      return res.status(401).json({ error: 'Incorrect password. Try again.' });

    // Fetch driver application status if applicable
    let licenseStatus = 'none';
    let driverDetails = {};
    if (dbUser.role === 'driver' || dbUser.role === 'rider') {
      const [apps] = await pool.query(
        'SELECT * FROM driver_applications WHERE user_id = ? ORDER BY submitted_at DESC LIMIT 1',
        [dbUser.id]
      );
      if (apps.length) {
        licenseStatus = apps[0].status;
        if (apps[0].status === 'approved') {
          driverDetails = {
            licenseNumber: apps[0].license_number,
            licenseExpiry: apps[0].license_expiry,
            vehicleModel:  apps[0].vehicle_model,
            vehiclePlate:  apps[0].vehicle_plate,
            vehicleYear:   apps[0].vehicle_year,
          };
        }
      }
    }

    const user = {
      id:            dbUser.id,
      firstName:     dbUser.first_name,
      lastName:      dbUser.last_name,
      email:         dbUser.email,
      phone:         dbUser.phone,
      role:          dbUser.role,
      isDriver:      dbUser.role === 'driver',
      rating:        parseFloat(dbUser.rating),
      totalRides:    dbUser.total_rides,
      licenseStatus,
      ...driverDetails,
    };

    const token = jwt.sign({ userId: dbUser.id, role: dbUser.role }, SECRET, { expiresIn: '7d' });
    res.json({ token, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error during login.' });
  }
});

/* GET /api/auth/me */
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.userId]);
    if (!rows.length) return res.status(404).json({ error: 'User not found.' });

    const dbUser = rows[0];
    let licenseStatus = 'none';
    let driverDetails = {};
    const [apps] = await pool.query(
      'SELECT * FROM driver_applications WHERE user_id = ? ORDER BY submitted_at DESC LIMIT 1',
      [dbUser.id]
    );
    if (apps.length) {
      licenseStatus = apps[0].status;
      if (apps[0].status === 'approved') {
        driverDetails = {
          licenseNumber: apps[0].license_number,
          licenseExpiry: apps[0].license_expiry,
          vehicleModel:  apps[0].vehicle_model,
          vehiclePlate:  apps[0].vehicle_plate,
          vehicleYear:   apps[0].vehicle_year,
        };
      }
    }

    res.json({
      id:         dbUser.id,
      firstName:  dbUser.first_name,
      lastName:   dbUser.last_name,
      email:      dbUser.email,
      phone:      dbUser.phone,
      role:       dbUser.role,
      isDriver:   dbUser.role === 'driver',
      rating:     parseFloat(dbUser.rating),
      totalRides: dbUser.total_rides,
      licenseStatus,
      ...driverDetails,
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error.' });
  }
});

/*PUT /api/auth/profile */
router.put('/profile', authMiddleware, async (req, res) => {
  const { firstName, lastName, phone } = req.body;
  if (!firstName || !lastName)
    return res.status(400).json({ error: 'Name is required.' });
  try {
    await pool.query(
      'UPDATE users SET first_name=?, last_name=?, phone=? WHERE id=?',
      [firstName, lastName, phone || null, req.userId]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

module.exports = router;
