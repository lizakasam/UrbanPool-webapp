const express = require('express');
const { pool } = require('../db');
const { authMiddleware, adminOnly } = require('../middleware');

const router = express.Router();
router.use(authMiddleware, adminOnly);

/*  GET /api/admin/stats  */
router.get('/stats', async (req, res) => {
  try {
    const [[users]]    = await pool.query('SELECT COUNT(*) AS cnt FROM users WHERE role != "admin"');
    const [[drivers]]  = await pool.query('SELECT COUNT(*) AS cnt FROM users WHERE role = "driver"');
    const [[rides]]    = await pool.query('SELECT COUNT(*) AS cnt FROM rides');
    const [[bookings]] = await pool.query('SELECT COUNT(*) AS cnt FROM bookings WHERE status = "accepted"');
    const [[pending]]  = await pool.query('SELECT COUNT(*) AS cnt FROM driver_applications WHERE status = "pending"');
    res.json({
      totalUsers:       users.cnt,
      totalDrivers:     drivers.cnt,
      totalRides:       rides.cnt,
      totalBookings:    bookings.cnt,
      pendingApps:      pending.cnt,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch stats.' });
  }
});

/*  GET /api/admin/applications  */
router.get('/applications', async (req, res) => {
  const { status } = req.query;
  try {
    let sql = `
      SELECT da.*, u.first_name, u.last_name, u.email, u.phone,
             a.first_name AS admin_first, a.last_name AS admin_last
      FROM driver_applications da
      JOIN users u ON u.id = da.user_id
      LEFT JOIN users a ON a.id = da.reviewed_by
    `;
    const params = [];
    if (status) { sql += ' WHERE da.status = ?'; params.push(status); }
    sql += ' ORDER BY da.submitted_at DESC';

    const [rows] = await pool.query(sql, params);
    res.json(rows.map(r => ({
      id:             r.id,
      userId:         r.user_id,
      firstName:      r.first_name,
      lastName:       r.last_name,
      email:          r.email,
      phone:          r.phone,
      licenseNumber:  r.license_number,
      licenseExpiry:  r.license_expiry?.toISOString?.().split('T')[0] || r.license_expiry,
      licenseImage:   r.license_image,
      vehicleModel:   r.vehicle_model,
      vehiclePlate:   r.vehicle_plate,
      vehicleYear:    r.vehicle_year,
      status:         r.status,
      adminNote:      r.admin_note,
      submittedAt:    r.submitted_at,
      reviewedAt:     r.reviewed_at,
      reviewedBy:     r.admin_first ? `${r.admin_first} ${r.admin_last}` : null,
    })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch applications.' });
  }
});

/*  PATCH /api/admin/applications/:id  */
router.patch('/applications/:id', async (req, res) => {
  const { status, adminNote } = req.body;
  if (!['approved','rejected'].includes(status))
    return res.status(400).json({ error: 'Status must be approved or rejected.' });

  try {
    const [apps] = await pool.query('SELECT * FROM driver_applications WHERE id=?', [req.params.id]);
    if (!apps.length) return res.status(404).json({ error: 'Application not found.' });

    const app = apps[0];

    await pool.query(
      'UPDATE driver_applications SET status=?, admin_note=?, reviewed_at=NOW(), reviewed_by=? WHERE id=?',
      [status, adminNote||null, req.userId, req.params.id]
    );

    if (status === 'approved') {
      // Promote user to driver role
      await pool.query("UPDATE users SET role='driver' WHERE id=?", [app.user_id]);
    } else {
      // Ensure user stays rider on rejection
      await pool.query("UPDATE users SET role='rider' WHERE id=? AND role='driver'", [app.user_id]);
    }

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update application.' });
  }
});

/*  GET /api/admin/users  */
router.get('/users', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.first_name, u.last_name, u.email, u.phone, u.role, u.rating, u.total_rides, u.created_at,
              (SELECT COUNT(*) FROM rides WHERE driver_id = u.id) AS rides_published,
              (SELECT COUNT(*) FROM bookings WHERE passenger_id = u.id AND status='accepted') AS rides_taken
       FROM users u WHERE u.role != 'admin'
       ORDER BY u.created_at DESC`
    );
    res.json(rows.map(r => ({
      id:             r.id,
      firstName:      r.first_name,
      lastName:       r.last_name,
      email:          r.email,
      phone:          r.phone,
      role:           r.role,
      rating:         parseFloat(r.rating),
      totalRides:     r.total_rides,
      ridesPublished: r.rides_published,
      ridesTaken:     r.rides_taken,
      createdAt:      r.created_at,
    })));
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users.' });
  }
});

/* ── GET /api/admin/rides ────────────────────────────────── */
router.get('/rides', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.*, u.first_name, u.last_name,
              (SELECT COUNT(*) FROM bookings b WHERE b.ride_id=r.id AND b.status='accepted') AS booked
       FROM rides r JOIN users u ON u.id = r.driver_id
       ORDER BY r.created_at DESC LIMIT 100`
    );
    res.json(rows.map(r => ({
      id:            r.id,
      from:          r.origin,
      to:            r.destination,
      departureDate: r.departure_date?.toISOString?.().split('T')[0] || r.departure_date,
      departureTime: r.departure_time?.slice?.(0,5) || r.departure_time,
      seats:         r.seats_total,
      seatsBooked:   r.booked,
      pricePerSeat:  parseFloat(r.price_per_seat),
      status:        r.status,
      driverName:    `${r.first_name} ${r.last_name}`,
      createdAt:     r.created_at,
    })));
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch rides.' });
  }
});

module.exports = router;
