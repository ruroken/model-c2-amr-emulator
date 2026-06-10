const jwt = require('jsonwebtoken');

const JWT_ACCESS_SECRET = process.env.ACCESS_TOKEN_SECRET;
const JWT_REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET;

const isProd = process.env.NODE_ENV === 'production';

const ACCESS_TTL_MS = 15 * 60 * 1000; // 15 min
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const accessCookieOpts = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax',
  path: '/',
  maxAge: ACCESS_TTL_MS,
};

const refreshCookieOpts = {
  httpOnly: true,
  secure: isProd,
  sameSite: 'lax',
  path: '/',
  maxAge: REFRESH_TTL_MS,
};

function createToken(payload, secret, expiresIn) {
  return new Promise((resolve, reject) => {
    const opts = expiresIn !== undefined ? { expiresIn } : {};
    jwt.sign(payload, secret, opts, (err, token) => {
      if (err) reject(err);
      resolve(token);
    });
  });
}

function signAccess(payload) {
  return jwt.sign(payload, JWT_ACCESS_SECRET, {
    expiresIn: ACCESS_TTL_MS / 1000,
  });
}
function signRefresh(payload, jti) {
  return jwt.sign({ ...payload, jti }, JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TTL_MS / 1000,
  });
}

async function issueAndSetCookies(res, user) {
  const jti = cryptoRandom();

  const accessToken = signAccess({ sub: user._id, role: user.role });
  const refreshToken = signRefresh({ sub: user._id }, jti);

  res.cookie('accessToken', accessToken, accessCookieOpts);
  res.cookie('refreshToken', refreshToken, refreshCookieOpts);
  return accessToken;
}

function clearAuthCookies(res) {
  res.clearCookie('accessToken', {
    path: accessCookieOpts.path,
    sameSite: accessCookieOpts.sameSite,
  });
  res.clearCookie('refreshToken', {
    path: refreshCookieOpts.path,
    sameSite: refreshCookieOpts.sameSite,
  });
}

function verifyToken(token, secret) {
  return new Promise((resolve, reject) => {
    jwt.verify(token, secret, (err, payload) => {
      if (err) {
        console.error('verifyToken: ', err);
        resolve(null);
        //reject(err);
      }
      resolve(payload);
    });
  });
}
const verifyAccessToken = (token) =>
  verifyToken(token, process.env.ACCESS_TOKEN_SECRET);
const verifyRefreshToken = (token) =>
  verifyToken(token, process.env.REFRESH_TOKEN_SECRET);

function cryptoRandom() {
  return require('crypto').randomBytes(16).toString('hex');
}

function normalizeToken(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  if (!s || s === 'undefined' || s === 'null') return null;
  return s;
}

function getCookie(header, name) {
  if (!header) return null;
  const cookies = header.split(';').map((c) => c.trim());
  for (const c of cookies) {
    if (c.startsWith(name + '=')) {
      return decodeURIComponent(c.slice(name.length + 1));
    }
  }
  return null;
}

module.exports = {
  issueAndSetCookies,
  verifyAccessToken,
  clearAuthCookies,
  verifyRefreshToken,
  createToken,
  normalizeToken,
  getCookie,
};
