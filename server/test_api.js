const assert = require('assert');
const db = require('./db');

const BASE_URL = process.env.API_URL || 'http://localhost:5001';

async function runTests() {
  console.log('Running HyperMoto Security & API Tests...');

  // 1. Unauthenticated access to GET /api/bookings -> 401
  const unauthRes = await fetch(`${BASE_URL}/api/bookings`);
  assert.strictEqual(unauthRes.status, 401, 'Expected 401 for unauthenticated GET /api/bookings');
  console.log('✅ 1. Unauthenticated GET /api/bookings returned 401');

  // 2. Register a regular user -> role 'user', then test GET /api/bookings -> 403
  const testEmail = `rider_${Date.now()}@example.com`;
  const regRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'TestRider', email: testEmail, password: 'Password123!' })
  });
  assert.strictEqual(regRes.status, 201, 'Expected 201 on register');
  const regCookie = regRes.headers.get('set-cookie');
  assert.ok(regCookie && regCookie.includes('token='), 'Expected httpOnly token cookie on register');

  const nonAdminRes = await fetch(`${BASE_URL}/api/bookings`, {
    headers: { Cookie: regCookie }
  });
  assert.strictEqual(nonAdminRes.status, 403, 'Expected 403 for non-admin GET /api/bookings');
  console.log('✅ 2. Non-admin GET /api/bookings returned 403');

  // 3. Admin access -> 200 (if ADMIN_EMAIL & ADMIN_PASSWORD are set)
  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const adminLoginRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD })
    });
    assert.strictEqual(adminLoginRes.status, 200, 'Expected 200 for admin login');
    const adminCookie = adminLoginRes.headers.get('set-cookie');
    const adminBookingsRes = await fetch(`${BASE_URL}/api/bookings`, {
      headers: { Cookie: adminCookie }
    });
    assert.strictEqual(adminBookingsRes.status, 200, 'Expected 200 for admin GET /api/bookings');
    console.log('✅ 3. Admin GET /api/bookings returned 200');
  } else {
    console.log('⚠️ 3. Skipped admin 200 test (set ADMIN_EMAIL and ADMIN_PASSWORD to run)');
  }

  // 4. Password hash migration (legacy SHA-256 -> scrypt)
  const legacyHash = require('crypto')
    .createHash('sha256')
    .update('LegacyPass123!hyper_salt_99')
    .digest('hex');
  const { valid, needsMigration } = db.verifyPassword('LegacyPass123!', legacyHash);
  assert.strictEqual(valid, true, 'Expected legacy SHA-256 verification to succeed');
  assert.strictEqual(needsMigration, true, 'Expected needsMigration=true for legacy SHA-256 hash');
  const newHash = db.hashPassword('LegacyPass123!');
  assert.ok(newHash.startsWith('scrypt:'), 'Expected new hash to use scrypt');
  console.log('✅ 4. Password hash migration (SHA-256 -> scrypt) verified');

  // 5. Login rate limiting (10 req / 15 min)
  let rateLimited = false;
  for (let i = 0; i < 12; i++) {
    const r = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@example.com', password: 'WrongPassword1!' })
    });
    if (r.status === 429) {
      rateLimited = true;
      break;
    }
  }
  assert.strictEqual(rateLimited, true, 'Expected 429 rate limit on repeated login attempts');
  console.log('✅ 5. Login rate limiting returned 429');

  console.log('🎉 All security tests passed!');
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
