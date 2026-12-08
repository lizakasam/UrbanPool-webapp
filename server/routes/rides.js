const express = require('express');
const { pool } = require('../db');
const { authMiddleware, driverOnly } = require('../middleware');

const router = express.Router();

/*  GET /api/rides?from=&to=&date=  */
router.get('/', authMiddleware, async (req, res) => {
  const { from, to, date } = req.query;
  try {
    let sql = `
      SELECT r.*,
             u.first_name, u.last_name, u.rating AS driver_rating,
             (SELECT COUNT(*) FROM bookings b WHERE b.ride_id = r.id AND b.status = 'accepted') AS seats_booked
      FROM rides r
      JOIN users u ON u.id = r.driver_id
      WHERE r.status IN ('active','full')
        AND r.driver_id != ?
    `;
    const params = [req.userId];

    if (from)  { sql += ` AND r.origin LIKE ?`;         params.push(`%${from}%`); }
    if (to)    { sql += ` AND r.destination LIKE ?`;    params.push(`%${to}%`); }
    if (date)  { sql += ` AND r.departure_date = ?`;    params.push(date); }

    sql += ' ORDER BY r.departure_date ASC, r.departure_time ASC';

    const [rows] = await pool.query(sql, params);

    // Attach current user's booking status for each ride
    const rideIds = rows.map(r => r.id);
    let bookingMap = {};
    if (rideIds.length) {
      const [bookings] = await pool.query(
        'SELECT ride_id, status FROM bookings WHERE passenger_id = ? AND ride_id IN (?)',
        [req.userId, rideIds]
      );
      bookings.forEach(b => { bookingMap[b.ride_id] = b.status; });
    }

    const result = rows.map(r => ({
      id:            r.id,
      from:          r.origin,
      to:            r.destination,
      originLat:     r.origin_lat,
      originLng:     r.origin_lng,
      destLat:       r.dest_lat,
      destLng:       r.dest_lng,
      departureDate: r.departure_date?.toISOString?.().split('T')[0] || r.departure_date,
      departureTime: r.departure_time?.slice?.(0, 5) || r.departure_time,
      seats:         r.seats_total,
      seatsBooked:   r.seats_booked,
      pricePerSeat:  parseFloat(r.price_per_seat),
      vehicleModel:  r.vehicle_model,
      vehiclePlate:  r.vehicle_plate,
      notes:         r.notes,
      status:        r.status,
      driverName:    `${r.first_name} ${r.last_name}`,
      driverRating:  parseFloat(r.driver_rating),
      driverId:      r.driver_id,
      myBooking:     bookingMap[r.id] || null,
      createdAt:     r.created_at,
    }));

    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch rides.' });
  }
});

/*  POST /api/rides  */
router.post('/', authMiddleware, driverOnly, async (req, res) => {
  const { from, to, originLat, originLng, destLat, destLng,
          departureDate, departureTime, seats, pricePerSeat,
          vehicleModel, vehiclePlate, notes } = req.body;

  if (!from || !to || !departureDate || !departureTime || !seats || !pricePerSeat)
    return res.status(400).json({ error: 'Required fields missing.' });
  if (from === to)
    return res.status(400).json({ error: 'Origin and destination must differ.' });

  try {
    const [result] = await pool.query(
      `INSERT INTO rides
        (driver_id, origin, origin_lat, origin_lng, destination, dest_lat, dest_lng,
         departure_date, departure_time, seats_total, seats_available, price_per_seat,
         vehicle_model, vehicle_plate, notes)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [req.userId, from, originLat||null, originLng||null, to, destLat||null, destLng||null,
       departureDate, departureTime, seats, seats, pricePerSeat,
       vehicleModel||null, vehiclePlate||null, notes||null]
    );
    res.status(201).json({ ok: true, rideId: result.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to publish ride.' });
  }
});

/*  GET /api/rides/my-published  */
router.get('/my-published', authMiddleware, driverOnly, async (req, res) => {
  try {
    const [rides] = await pool.query(
      `SELECT r.*,
              (SELECT COUNT(*) FROM bookings b WHERE b.ride_id=r.id AND b.status='accepted') AS seats_booked
       FROM rides r WHERE r.driver_id = ? ORDER BY r.created_at DESC`,
      [req.userId]
    );

    const result = [];
    for (const r of rides) {
      const [bookings] = await pool.query(
        `SELECT b.*, u.first_name, u.last_name, u.email, u.phone
         FROM bookings b JOIN users u ON u.id = b.passenger_id
         WHERE b.ride_id = ? ORDER BY b.created_at ASC`,
        [r.id]
      );
      result.push({
        id:            r.id,
        from:          r.origin,
        to:            r.destination,
        departureDate: r.departure_date?.toISOString?.().split('T')[0] || r.departure_date,
        departureTime: r.departure_time?.slice?.(0,5) || r.departure_time,
        seats:         r.seats_total,
        seatsBooked:   r.seats_booked,
        pricePerSeat:  parseFloat(r.price_per_seat),
        vehicleModel:  r.vehicle_model,
        vehiclePlate:  r.vehicle_plate,
        notes:         r.notes,
        status:        r.status,
        createdAt:     r.created_at,
        bookings: bookings.map(b => ({
          id:             b.id,
          passengerName:  `${b.first_name} ${b.last_name}`,
          passengerEmail: b.email,
          passengerPhone: b.phone,
          status:         b.status,
          requestedAt:    b.created_at,
        })),
      });
    }
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch rides.' });
  }
});

/*  GET /api/rides/my-bookings  */
router.get('/my-bookings', authMiddleware, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.*, b.status AS booking_status, b.created_at AS booked_at,
              u.first_name AS drv_first, u.last_name AS drv_last, u.rating AS driver_rating
       FROM bookings b
       JOIN rides r ON r.id = b.ride_id
       JOIN users u ON u.id = r.driver_id
       WHERE b.passenger_id = ?
       ORDER BY r.departure_date ASC`,
      [req.userId]
    );
    const result = rows.map(r => ({
      id:             r.id,
      from:           r.origin,
      to:             r.destination,
      departureDate:  r.departure_date?.toISOString?.().split('T')[0] || r.departure_date,
      departureTime:  r.departure_time?.slice?.(0,5) || r.departure_time,
      seats:          r.seats_total,
      pricePerSeat:   parseFloat(r.price_per_seat),
      vehicleModel:   r.vehicle_model,
      notes:          r.notes,
      status:         r.status,
      driverName:     `${r.drv_first} ${r.drv_last}`,
      driverRating:   parseFloat(r.driver_rating),
      bookingStatus:  r.booking_status,
      bookedAt:       r.booked_at,
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch bookings.' });
  }
});

/*  POST /api/rides/:id/book  */
router.post('/:id/book', authMiddleware, async (req, res) => {
  const rideId = req.params.id;
  try {
    const [rides] = await pool.query("SELECT * FROM rides WHERE id=? AND status='active'", [rideId]);
    if (!rides.length)
      return res.status(404).json({ error: 'Ride not found or no longer active.' });

    const ride = rides[0];
    if (ride.driver_id === req.userId)
      return res.status(400).json({ error: "You can't book your own ride." });

    // Check existing booking
    const [existing] = await pool.query(
      'SELECT id FROM bookings WHERE ride_id=? AND passenger_id=?', [rideId, req.userId]
    );
    if (existing.length)
      return res.status(409).json({ error: 'You already requested this ride.' });

    // Check seats
    const [accepted] = await pool.query(
      "SELECT COUNT(*) AS cnt FROM bookings WHERE ride_id=? AND status='accepted'", [rideId]
    );
    if (accepted[0].cnt >= ride.seats_total)
      return res.status(400).json({ error: 'No seats available.' });

    await pool.query(
      'INSERT INTO bookings (ride_id, passenger_id) VALUES (?,?)', [rideId, req.userId]
    );
    res.status(201).json({ ok: true, message: 'Booking request sent!' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Booking failed.' });
  }
});

/*  PATCH /api/rides/:rideId/bookings/:bookingId  */
router.patch('/:rideId/bookings/:bookingId', authMiddleware, driverOnly, async (req, res) => {
  const { status } = req.body; // 'accepted' | 'rejected'
  if (!['accepted','rejected'].includes(status))
    return res.status(400).json({ error: 'Invalid status.' });

  try {
    // Verify ownership
    const [rides] = await pool.query(
      'SELECT * FROM rides WHERE id=? AND driver_id=?', [req.params.rideId, req.userId]
    );
    if (!rides.length) return res.status(403).json({ error: 'Unauthorized.' });

    await pool.query(
      'UPDATE bookings SET status=? WHERE id=? AND ride_id=?',
      [status, req.params.bookingId, req.params.rideId]
    );

    // If accepted, check if ride is now full
    if (status === 'accepted') {
      const [acc] = await pool.query(
        "SELECT COUNT(*) AS cnt FROM bookings WHERE ride_id=? AND status='accepted'",
        [req.params.rideId]
      );
      if (acc[0].cnt >= rides[0].seats_total)
        await pool.query("UPDATE rides SET status='full' WHERE id=?", [req.params.rideId]);
    }

    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update booking.' });
  }
});

/*  DELETE /api/rides/:id (cancel)  */
router.delete('/:id', authMiddleware, driverOnly, async (req, res) => {
  try {
    const [result] = await pool.query(
      "UPDATE rides SET status='cancelled' WHERE id=? AND driver_id=?",
      [req.params.id, req.userId]
    );
    if (!result.affectedRows) return res.status(404).json({ error: 'Ride not found.' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel ride.' });
  }
});

module.exports = router;
