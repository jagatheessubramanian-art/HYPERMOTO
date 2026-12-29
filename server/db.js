const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// Try importing better-sqlite3 or fallback to lightweight file-backed SQL store
let db;
let isSQLiteAvailable = false;

try {
  const Database = require('better-sqlite3');
  const dbPath = path.join(__dirname, 'showroom.db');
  db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  isSQLiteAvailable = true;
  console.log('✅ SQLite Database connected successfully via better-sqlite3');
} catch (err) {
  console.warn('⚠️ SQLite native driver initialized with fallback JSON/SQL store mode:', err.message);
}

// Password hashing helpers (scrypt with random 16-byte salt + timing-safe verify)
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function legacyHashPassword(password) {
  return crypto.createHash('sha256').update(password + 'hyper_salt_99').digest('hex');
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') {
    return { valid: false, needsMigration: false };
  }
  if (storedHash.startsWith('scrypt:')) {
    const [, salt, hashHex] = storedHash.split(':');
    if (!salt || !hashHex) return { valid: false, needsMigration: false };
    const derived = crypto.scryptSync(password, salt, 64);
    const storedBuf = Buffer.from(hashHex, 'hex');
    if (derived.length !== storedBuf.length) return { valid: false, needsMigration: false };
    return { valid: crypto.timingSafeEqual(derived, storedBuf), needsMigration: false };
  }
  // Legacy 64-char SHA-256 hex migration path
  const legacy = Buffer.from(legacyHashPassword(password), 'hex');
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (legacy.length !== storedBuf.length) return { valid: false, needsMigration: false };
  const valid = crypto.timingSafeEqual(legacy, storedBuf);
  return { valid, needsMigration: valid };
}

// Memory fallback store if native driver build environment lacks bindings
class JsonSqlStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.data = {
      bikes: [],
      bookings: [],
      customization_saves: [],
      inquiries: [],
      users: [],
      saved_garage: []
    };
    this.load();
  }

  load() {
    if (fs.existsSync(this.filePath)) {
      try {
        const raw = fs.readFileSync(this.filePath, 'utf8');
        this.data = JSON.parse(raw);
        if (!this.data.users) this.data.users = [];
        if (!this.data.saved_garage) this.data.saved_garage = [];
      } catch (e) {
        console.error('Error loading JSON DB:', e);
      }
    } else {
      this.save();
    }
  }

  save() {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (e) {
      console.error('Error saving JSON DB:', e);
    }
  }
}

const fallbackStore = isSQLiteAvailable ? null : new JsonSqlStore(path.join(__dirname, 'showroom_fallback.json'));

// Initialize Schema
function initSchema() {
  if (isSQLiteAvailable) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS bikes (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        category TEXT NOT NULL,
        price REAL NOT NULL,
        hp INTEGER NOT NULL,
        top_speed INTEGER NOT NULL,
        torque REAL NOT NULL,
        engine TEXT NOT NULL,
        displacement TEXT NOT NULL,
        weight INTEGER NOT NULL,
        accent_color TEXT,
        primary_color TEXT,
        tagline TEXT,
        description TEXT,
        features TEXT
      );

      CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bike_id TEXT NOT NULL,
        bike_name TEXT NOT NULL,
        customer_name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT NOT NULL,
        preferred_date TEXT NOT NULL,
        location TEXT,
        notes TEXT,
        status TEXT DEFAULT 'Confirmed',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS customization_saves (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        bike_id TEXT NOT NULL,
        bike_name TEXT NOT NULL,
        primary_color TEXT NOT NULL,
        finish TEXT NOT NULL,
        wheel_finish TEXT NOT NULL,
        exhaust_style TEXT NOT NULL,
        carbon_pkg INTEGER DEFAULT 0,
        total_price REAL NOT NULL,
        customer_email TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS inquiries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        message TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT DEFAULT 'rider',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS saved_garage (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL,
        bike_id TEXT NOT NULL,
        bike_name TEXT NOT NULL,
        primary_color TEXT NOT NULL,
        finish TEXT NOT NULL,
        wheel_finish TEXT NOT NULL,
        exhaust_style TEXT NOT NULL,
        carbon_pkg INTEGER DEFAULT 0,
        total_price REAL NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
    `);

    try {
      db.exec("ALTER TABLE users ADD COLUMN role TEXT DEFAULT 'rider'");
    } catch (e) {
      // Column role already exists
    }
  }

  seedData();
}

const initialBikes = [
  {
    id: 'apex-1000-rr',
    name: 'Apex 1000 RR',
    category: 'Sportbike',
    price: 24999,
    hp: 215,
    top_speed: 312,
    torque: 113.5,
    engine: 'Inline 4-Cylinder DOHC Titanium Valves',
    displacement: '999 cc',
    weight: 193,
    accent_color: '#ff2d55',
    primary_color: '#0f172a',
    tagline: 'Pure Track Dominance & Aerodynamic Perfection',
    description: 'The flagship supersport engineered with carbon winglets, launch control, dual-clutch transmission, and telemetry recording. Designed for riders seeking razor-sharp track handling.',
    features: JSON.stringify(['Titanium Akrapovič Exhaust', 'Carbon Fiber Aero Fairings', 'Brembo Stylema Calipers', 'Ohlins Semi-Active Suspension', 'Dynamic Traction & Cornering ABS'])
  },
  {
    id: 'volt-hyperion-e',
    name: 'Volt Hyperion E',
    category: 'Electric Sport',
    price: 28500,
    hp: 190,
    top_speed: 280,
    torque: 220,
    engine: 'Direct-Drive Liquid Cooled Flux Motor',
    displacement: '22.5 kWh Battery',
    weight: 210,
    accent_color: '#00f3ff',
    primary_color: '#0a1128',
    tagline: 'Silent Thunder & Instant 220Nm Torque',
    description: 'The future of high-performance riding. 0 to 100 km/h in 2.2 seconds with regenerative braking, fast DC charging in 20 minutes, and customizable synth exhaust sounds.',
    features: JSON.stringify(['220Nm Instant Torque', '20-Min Fast DC Charging', 'Regenerative Braking Levels', '7" TFT Digital Cockpit with GPS', 'OTA Software Performance Updates'])
  },
  {
    id: 'valkyrie-1800',
    name: 'Valkyrie 1800 GT',
    category: 'Cruiser',
    price: 22900,
    hp: 126,
    top_speed: 210,
    torque: 170,
    engine: 'Big-Bore Boxer 6-Cylinder',
    displacement: '1833 cc',
    weight: 365,
    accent_color: '#ff9500',
    primary_color: '#1a1d24',
    tagline: 'Ultimate Long-Haul Comfort & Endless Torque',
    description: 'A heavyweight luxury cruiser with heated grips, electric windshield, shaft drive, audio surround speakers, and massive low-end torque for smooth highway cruising.',
    features: JSON.stringify(['Shaft Drive System', 'Infotainment & Bluetooth Audio', 'Heated Seats & Grips', 'Electronic Reverse Gear', 'Cruise Control & Adaptive Riding Modes'])
  },
  {
    id: 'terra-cross-850',
    name: 'Terra Cross 850 ADV',
    category: 'Adventure',
    price: 18700,
    hp: 95,
    top_speed: 225,
    torque: 92,
    engine: 'Parallel Twin 270° Crank',
    displacement: '853 cc',
    weight: 228,
    accent_color: '#30d158',
    primary_color: '#152219',
    tagline: 'Conquer Uncharted Terrain Without Limits',
    description: 'Built for high-altitude desert rallies and cross-country adventures. Long travel suspension, spoked wheels, aluminum crash bars, and long range 24L fuel capacity.',
    features: JSON.stringify(['21" Front Spoked Wheel', 'Long Travel Suspension (230mm)', 'Aluminum Luggage Panniers', 'Off-Road Pro ABS Mode', 'High-Output LED Fog Lights'])
  }
];

function seedData() {
  if (isSQLiteAvailable) {
    const count = db.prepare('SELECT COUNT(*) as cnt FROM bikes').get().cnt;
    if (count === 0) {
      const insert = db.prepare(`
        INSERT INTO bikes (id, name, category, price, hp, top_speed, torque, engine, displacement, weight, accent_color, primary_color, tagline, description, features)
        VALUES (@id, @name, @category, @price, @hp, @top_speed, @torque, @engine, @displacement, @weight, @accent_color, @primary_color, @tagline, @description, @features)
      `);
      for (const b of initialBikes) {
        insert.run(b);
      }
      console.log('🌱 SQL Database seeded with 4 flagship bikes');
    }
  } else {
    if (fallbackStore.data.bikes.length === 0) {
      fallbackStore.data.bikes = initialBikes;
      fallbackStore.save();
      console.log('🌱 JSON/SQL Store seeded with flagship bikes');
    }
  }
}

// Queries
function getAllBikes() {
  if (isSQLiteAvailable) {
    return db.prepare('SELECT * FROM bikes').all();
  }
  return fallbackStore.data.bikes;
}

function getBikeById(id) {
  if (isSQLiteAvailable) {
    return db.prepare('SELECT * FROM bikes WHERE id = ?').get(id);
  }
  return fallbackStore.data.bikes.find(b => b.id === id);
}

function createBooking(data) {
  if (isSQLiteAvailable) {
    const stmt = db.prepare(`
      INSERT INTO bookings (bike_id, bike_name, customer_name, email, phone, preferred_date, location, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const res = stmt.run(data.bike_id, data.bike_name, data.customer_name, data.email, data.phone, data.preferred_date, data.location || 'Main Flagship Showroom', data.notes || '');
    return { id: res.lastInsertRowid, ...data, status: 'Confirmed', created_at: new Date().toISOString() };
  } else {
    const newBooking = {
      id: Date.now(),
      ...data,
      location: data.location || 'Main Flagship Showroom',
      notes: data.notes || '',
      status: 'Confirmed',
      created_at: new Date().toISOString()
    };
    fallbackStore.data.bookings.unshift(newBooking);
    fallbackStore.save();
    return newBooking;
  }
}

function getAllBookings() {
  if (isSQLiteAvailable) {
    return db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all();
  }
  return fallbackStore.data.bookings;
}

function updateBookingStatus(id, status) {
  if (isSQLiteAvailable) {
    const stmt = db.prepare('UPDATE bookings SET status = ? WHERE id = ?');
    stmt.run(status, id);
    return db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
  } else {
    const b = fallbackStore.data.bookings.find(item => item.id === Number(id));
    if (b) {
      b.status = status;
      fallbackStore.save();
    }
    return b;
  }
}

function deleteBooking(id) {
  if (isSQLiteAvailable) {
    const stmt = db.prepare('DELETE FROM bookings WHERE id = ?');
    stmt.run(id);
    return true;
  } else {
    fallbackStore.data.bookings = fallbackStore.data.bookings.filter(item => item.id !== Number(id));
    fallbackStore.save();
    return true;
  }
}

function createCustomizationSave(data) {
  if (isSQLiteAvailable) {
    const stmt = db.prepare(`
      INSERT INTO customization_saves (bike_id, bike_name, primary_color, finish, wheel_finish, exhaust_style, carbon_pkg, total_price, customer_email)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const res = stmt.run(data.bike_id, data.bike_name, data.primary_color, data.finish, data.wheel_finish, data.exhaust_style, data.carbon_pkg ? 1 : 0, data.total_price, data.customer_email || '');
    return { id: res.lastInsertRowid, ...data, created_at: new Date().toISOString() };
  } else {
    const newSave = {
      id: Date.now(),
      ...data,
      created_at: new Date().toISOString()
    };
    fallbackStore.data.customization_saves.unshift(newSave);
    fallbackStore.save();
    return newSave;
  }
}

function getCustomizationSaves() {
  if (isSQLiteAvailable) {
    return db.prepare('SELECT * FROM customization_saves ORDER BY created_at DESC').all();
  }
  return fallbackStore.data.customization_saves;
}

function deleteCustomizationSave(id) {
  if (isSQLiteAvailable) {
    const stmt = db.prepare('DELETE FROM customization_saves WHERE id = ?');
    stmt.run(id);
    return true;
  } else {
    fallbackStore.data.customization_saves = fallbackStore.data.customization_saves.filter(item => item.id !== Number(id));
    fallbackStore.save();
    return true;
  }
}

function createInquiry(data) {
  if (isSQLiteAvailable) {
    const stmt = db.prepare(`
      INSERT INTO inquiries (name, email, message)
      VALUES (?, ?, ?)
    `);
    const res = stmt.run(data.name, data.email, data.message);
    return { id: res.lastInsertRowid, ...data, created_at: new Date().toISOString() };
  } else {
    const newInquiry = {
      id: Date.now(),
      ...data,
      created_at: new Date().toISOString()
    };
    fallbackStore.data.inquiries.unshift(newInquiry);
    fallbackStore.save();
    return newInquiry;
  }
}

// USER AUTH QUERIES
function createUser(username, email, password, role = 'rider') {
  const pwdHash = hashPassword(password);
  if (isSQLiteAvailable) {
    const stmt = db.prepare(`INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)`);
    const res = stmt.run(username, email, pwdHash, role);
    return { id: res.lastInsertRowid, username, email, role, created_at: new Date().toISOString() };
  } else {
    const existing = fallbackStore.data.users.find(u => u.email === email);
    if (existing) throw new Error('Email already registered');
    const newUser = { id: Date.now(), username, email, password_hash: pwdHash, role, created_at: new Date().toISOString() };
    fallbackStore.data.users.push(newUser);
    fallbackStore.save();
    return { id: newUser.id, username: newUser.username, email: newUser.email, role: newUser.role, created_at: newUser.created_at };
  }
}

function findUserByEmail(email) {
  if (isSQLiteAvailable) {
    return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  }
  return fallbackStore.data.users.find(u => u.email === email);
}

function findUserById(id) {
  if (isSQLiteAvailable) {
    return db.prepare('SELECT id, username, email, role, created_at FROM users WHERE id = ?').get(id);
  }
  const u = fallbackStore.data.users.find(user => user.id === id);
  if (!u) return null;
  return { id: u.id, username: u.username, email: u.email, role: u.role, created_at: u.created_at };
}

// GARAGE QUERIES
function createGarageItem(userId, data) {
  if (isSQLiteAvailable) {
    const stmt = db.prepare(`
      INSERT INTO saved_garage (user_id, bike_id, bike_name, primary_color, finish, wheel_finish, exhaust_style, carbon_pkg, total_price)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const res = stmt.run(userId, data.bike_id, data.bike_name, data.primary_color, data.finish, data.wheel_finish, data.exhaust_style, data.carbon_pkg ? 1 : 0, data.total_price);
    return { id: res.lastInsertRowid, user_id: userId, ...data, created_at: new Date().toISOString() };
  } else {
    const newItem = {
      id: Date.now(),
      user_id: userId,
      ...data,
      created_at: new Date().toISOString()
    };
    fallbackStore.data.saved_garage.unshift(newItem);
    fallbackStore.save();
    return newItem;
  }
}

function getUserGarageItems(userId) {
  if (isSQLiteAvailable) {
    return db.prepare('SELECT * FROM saved_garage WHERE user_id = ? ORDER BY created_at DESC').all(userId);
  }
  return fallbackStore.data.saved_garage.filter(item => item.user_id === userId);
}

function deleteGarageItem(userId, itemId) {
  if (isSQLiteAvailable) {
    const stmt = db.prepare('DELETE FROM saved_garage WHERE id = ? AND user_id = ?');
    stmt.run(itemId, userId);
    return true;
  } else {
    fallbackStore.data.saved_garage = fallbackStore.data.saved_garage.filter(i => !(i.id === itemId && i.user_id === userId));
    fallbackStore.save();
    return true;
  }
}

// DASHBOARD KPI METRICS
function getDashboardMetrics() {
  if (isSQLiteAvailable) {
    const totalBookings = db.prepare('SELECT COUNT(*) as cnt FROM bookings').get().cnt;
    const totalSaves = db.prepare('SELECT COUNT(*) as cnt FROM customization_saves').get().cnt;
    const totalUsers = db.prepare('SELECT COUNT(*) as cnt FROM users').get().cnt;
    const confirmedBookings = db.prepare("SELECT COUNT(*) as cnt FROM bookings WHERE status = 'Confirmed'").get().cnt;
    return { totalBookings, totalSaves, totalUsers, confirmedBookings };
  } else {
    return {
      totalBookings: fallbackStore.data.bookings.length,
      totalSaves: fallbackStore.data.customization_saves.length,
      totalUsers: fallbackStore.data.users.length,
      confirmedBookings: fallbackStore.data.bookings.filter(b => b.status === 'Confirmed').length
    };
  }
}

initSchema();

function updateUserPasswordHash(userId, newHash) {
  if (isSQLiteAvailable) {
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, userId);
  } else {
    const user = fallbackStore.data.users.find(u => u.id === userId);
    if (user) {
      user.password_hash = newHash;
      fallbackStore.save();
    }
  }
}

module.exports = {
  isSQLiteAvailable,
  hashPassword,
  verifyPassword,
  updateUserPasswordHash,
  getAllBikes,
  getBikeById,
  createBooking,
  getAllBookings,
  updateBookingStatus,
  deleteBooking,
  createCustomizationSave,
  getCustomizationSaves,
  deleteCustomizationSave,
  createInquiry,
  createUser,
  findUserByEmail,
  findUserById,
  createGarageItem,
  getUserGarageItems,
  deleteGarageItem,
  getDashboardMetrics
};
