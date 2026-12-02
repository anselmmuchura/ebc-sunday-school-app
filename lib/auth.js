import crypto from 'crypto';

export const COOKIE = 'ssv_coord';

export function authConfigured() {
  return !!(process.env.COORDINATOR_PASSCODE && process.env.SESSION_SECRET);
}

// The cookie value depends on the secret AND the passcode, so changing the passcode signs everyone out.
function expectedToken() {
  const secret = process.env.SESSION_SECRET;
  const pass = process.env.COORDINATOR_PASSCODE;
  if (!secret || !pass) return null;
  return crypto.createHmac('sha256', secret).update('coordinator-v1:' + pass).digest('hex');
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function makeToken() {
  return expectedToken();
}

export function isCoordinatorToken(value) {
  const t = expectedToken();
  if (!t || !value) return false;
  return safeEqual(value, t);
}

export function passcodeOk(input) {
  const p = process.env.COORDINATOR_PASSCODE;
  if (!p || !input) return false;
  return safeEqual(input, p);
}

// For route handlers.
export function isCoordinator(request) {
  return isCoordinatorToken(request.cookies.get(COOKIE)?.value);
}
