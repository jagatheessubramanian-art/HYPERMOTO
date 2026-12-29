const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  console.error('FATAL: JWT_SECRET environment variable must be set and at least 32 characters long.');
  process.exit(1);
}

const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 60 * 60 * 1000 // 1 hour
};

app.use(helmet());
app.use(cors({ origin: FRONTEND_ORIGIN, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));

// Rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many authentication attempts. Please try again later.' }
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: 'Too many requests. Please try again later.' }
});

app.use('/api/', apiLimiter);

// Auth middleware for JWT verification (cookie first, Authorization header fallback)
function authMiddleware(req, res, next) {
  let token = req.cookies?.token;
  if (!token) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }
  }
  if (!token) {
    return res.status(401).json({ success: false, error: 'Unauthorized: missing token' });
  }
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, error: 'Unauthorized: invalid or expired token' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ success: false, error: 'Forbidden: admin access required' });
  }
  next();
}

// Seed initial admin if ADMIN_EMAIL and ADMIN_PASSWORD are provided
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
  const existingAdmin = db.findUserByEmail(process.env.ADMIN_EMAIL.toLowerCase());
  if (!existingAdmin) {
    db.createUser({
      username: 'Admin',
      email: process.env.ADMIN_EMAIL.toLowerCase(),
      password_hash: db.hashPassword(process.env.ADMIN_PASSWORD),
      role: 'admin'
    });
    console.log('✅ Seeded initial admin user from ADMIN_EMAIL');
  }
}

// Input Sanitization Helper
function sanitizeInput(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/[<>]/g, '').trim();
}

// Root Endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'HyperMoto 3D Showroom SQL API Backend',
    status: 'online',
    db_type: db.isSQLiteAvailable ? 'SQLite Native Database' : 'SQL-compatible File Store',
    endpoints: {
      health: '/api/health',
      bikes: '/api/bikes',
      bookings: '/api/bookings',
      customizations: '/api/customizations',
      garage: '/api/garage',
      adminMetrics: '/api/admin/metrics'
    },
    timestamp: new Date().toISOString()
  });
});

// Health Check Endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    db_type: db.isSQLiteAvailable ? 'SQLite Native Database' : 'SQL-compatible File Store',
    timestamp: new Date().toISOString()
  });
});

// AUTH ENDPOINTS
app.post('/api/auth/register', authLimiter, (req, res) => {
  try {
    const username = sanitizeInput(req.body.username);
    const email = sanitizeInput(req.body.email)?.toLowerCase();
    const password = req.body.password;

    if (!username || !email || typeof password !== 'string') {
      return res.status(400).json({ success: false, error: 'Username, email and password are required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, error: 'Invalid email format' });
    }
    if (password.length < 8) {
      return res.status(400).json({ success: false, error: 'Password must be at least 8 characters long' });
    }
    const existing = db.findUserByEmail(email);
    if (existing) {
      return res.status(400).json({ success: false, error: 'Email is already registered' });
    }
    // Always create role 'user' (never trust client-supplied role)
    const user = db.createUser(username, email, password, 'user');
    const token = jwt.sign(
      { id: user.id, email: user.email, username: user.username, role: 'user' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
    res.cookie('token', token, COOKIE_OPTIONS);
    res.status(201).json({
      success: true,
      user: { id: user.id, username: user.username, email: user.email, role: 'user' },
      message: 'User account created successfully'
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/auth/login', authLimiter, (req, res) => {
  try {
    const email = sanitizeInput(req.body.email)?.toLowerCase();
    const password = req.body.password;

    if (!email || typeof password !== 'string') {
      return res.status(400).json({ success: false, error: 'Email and password are required' });
    }
    const user = db.findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }
    const { valid, needsMigration } = db.verifyPassword(password, user.password_hash);
    if (!valid) {
      return res.status(401).json({ success: false, error: 'Invalid email or password' });
    }
    if (needsMigration) {
      db.updateUserPasswordHash(user.id, db.hashPassword(password));
    }
    const role = user.role || 'user';
    const token = jwt.sign(
      { id: user.id, email: user.email, username: user.username, role },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
    res.cookie('token', token, COOKIE_OPTIONS);
    res.json({
      success: true,
      user: { id: user.id, username: user.username, email: user.email, role },
      message: 'Login successful'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production'
  });
  res.json({ success: true, message: 'Logged out successfully' });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  try {
    const user = db.findUserById(req.user.id);
    if (!user) return res.status(404).json({ success: false, error: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GARAGE ENDPOINTS (JWT PROTECTED)
app.get('/api/garage', authMiddleware, (req, res) => {
  try {
    const items = db.getUserGarageItems(req.user.id);
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/garage', authMiddleware, (req, res) => {
  try {
    const { bike_id, bike_name, primary_color, finish, wheel_finish, exhaust_style, carbon_pkg, total_price } = req.body;
    if (!bike_id || !primary_color) {
      return res.status(400).json({ success: false, error: 'Missing garage payload details' });
    }
    const item = db.createGarageItem(req.user.id, {
      bike_id: sanitizeInput(bike_id),
      bike_name: sanitizeInput(bike_name) || 'Custom Bike',
      primary_color: sanitizeInput(primary_color),
      finish: sanitizeInput(finish) || 'gloss',
      wheel_finish: sanitizeInput(wheel_finish) || 'anodized-gold',
      exhaust_style: sanitizeInput(exhaust_style) || 'titanium',
      carbon_pkg: !!carbon_pkg,
      total_price: Number(total_price) || 25000
    });
    console.log(`🏎️ Saved build to user #${req.user.id} garage: ${item.bike_name}`);
    res.status(201).json({ success: true, data: item, message: 'Saved to personal 3D garage!' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/garage/:id', authMiddleware, (req, res) => {
  try {
    const itemId = Number(req.params.id);
    db.deleteGarageItem(req.user.id, itemId);
    res.json({ success: true, message: 'Item deleted from garage' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Bikes Endpoints
app.get('/api/bikes', (req, res) => {
  try {
    const bikes = db.getAllBikes();
    const formatted = bikes.map(b => ({
      ...b,
      features: typeof b.features === 'string' ? JSON.parse(b.features) : b.features
    }));
    res.json({ success: true, data: formatted });
  } catch (err) {
    console.error('Error fetching bikes:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/bikes/:id', (req, res) => {
  try {
    const bike = db.getBikeById(req.params.id);
    if (!bike) {
      return res.status(404).json({ success: false, message: 'Bike not found' });
    }
    const formatted = {
      ...bike,
      features: typeof bike.features === 'string' ? JSON.parse(bike.features) : bike.features
    };
    res.json({ success: true, data: formatted });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Bookings Endpoints (FULL CRUD)
app.post('/api/bookings', (req, res) => {
  try {
    const bike_id = sanitizeInput(req.body.bike_id);
    const bike_name = sanitizeInput(req.body.bike_name);
    const customer_name = sanitizeInput(req.body.customer_name);
    const email = sanitizeInput(req.body.email);
    const phone = sanitizeInput(req.body.phone);
    const preferred_date = sanitizeInput(req.body.preferred_date);
    const location = sanitizeInput(req.body.location);
    const notes = sanitizeInput(req.body.notes);

    if (!bike_id || !customer_name || !email || !phone || !preferred_date) {
      return res.status(400).json({ success: false, error: 'Missing required booking fields' });
    }
    const booking = db.createBooking({
      bike_id,
      bike_name: bike_name || 'Flagship Superbike',
      customer_name,
      email,
      phone,
      preferred_date,
      location,
      notes
    });
    console.log(`📌 New Test Ride Booking saved to SQL DB: ${customer_name} (${email}) for ${bike_name}`);
    res.status(201).json({ success: true, data: booking, message: 'Test ride booked successfully in database' });
  } catch (err) {
    console.error('Error saving booking:', err);
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/bookings', authMiddleware, requireAdmin, (req, res) => {
  try {
    const bookings = db.getAllBookings();
    res.json({ success: true, data: bookings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.put('/api/bookings/:id', authMiddleware, requireAdmin, (req, res) => {
  try {
    const id = req.params.id;
    const status = sanitizeInput(req.body.status) || 'Confirmed';
    const updated = db.updateBookingStatus(id, status);
    res.json({ success: true, data: updated, message: `Booking status updated to ${status}` });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/bookings/:id', authMiddleware, requireAdmin, (req, res) => {
  try {
    const id = req.params.id;
    db.deleteBooking(id);
    res.json({ success: true, message: 'Booking deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Customizations Endpoints
app.post('/api/customizations', (req, res) => {
  try {
    const { bike_id, bike_name, primary_color, finish, wheel_finish, exhaust_style, carbon_pkg, total_price, customer_email } = req.body;
    if (!bike_id || !primary_color) {
      return res.status(400).json({ success: false, error: 'Missing customizer payload' });
    }
    const saveRecord = db.createCustomizationSave({
      bike_id: sanitizeInput(bike_id),
      bike_name: sanitizeInput(bike_name) || 'Custom Bike',
      primary_color: sanitizeInput(primary_color),
      finish: sanitizeInput(finish) || 'gloss',
      wheel_finish: sanitizeInput(wheel_finish) || 'anodized-gold',
      exhaust_style: sanitizeInput(exhaust_style) || 'titanium',
      carbon_pkg: !!carbon_pkg,
      total_price: Number(total_price) || 25000,
      customer_email: sanitizeInput(customer_email) || ''
    });
    console.log(`🎨 Custom 3D Bike saved to SQL DB: ${saveRecord.bike_name} - ${saveRecord.primary_color}`);
    res.status(201).json({ success: true, data: saveRecord, message: 'Custom 3D Build configuration saved to database!' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/customizations', (req, res) => {
  try {
    const saves = db.getCustomizationSaves();
    res.json({ success: true, data: saves });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/customizations/:id', (req, res) => {
  try {
    const id = req.params.id;
    db.deleteCustomizationSave(id);
    res.json({ success: true, message: 'Saved build deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Admin Dashboard Metrics
app.get('/api/admin/metrics', authMiddleware, requireAdmin, (req, res) => {
  try {
    const metrics = db.getDashboardMetrics();
    res.json({ success: true, data: metrics });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// Customer Inquiries
app.post('/api/inquiries', (req, res) => {
  try {
    const name = sanitizeInput(req.body.name);
    const email = sanitizeInput(req.body.email);
    const message = sanitizeInput(req.body.message);

    if (!name || !email || !message) {
      return res.status(400).json({ success: false, error: 'Missing required inquiry fields' });
    }
    const inquiry = db.createInquiry({ name, email, message });
    res.status(201).json({ success: true, data: inquiry });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 SQL Showroom API Backend running on http://localhost:${PORT}`);
});
