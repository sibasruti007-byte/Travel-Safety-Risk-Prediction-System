import jwt from 'jsonwebtoken';

export const AUTH_COOKIE_NAME = 'safeway_token';

export function signAuthToken(user, secret, expiresIn = '7d') {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      isDemo: Boolean(user.isDemo),
    },
    secret,
    { expiresIn }
  );
}

export function getCookieOptions(nodeEnv) {
  const isProd = nodeEnv === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

export function createAuthMiddleware(secret) {
  const requireAuth = (req, res, next) => {
    const token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    try {
      const payload = jwt.verify(token, secret);
      req.user = {
        id: payload.sub,
        email: payload.email,
        name: payload.name,
        role: payload.role,
        isDemo: Boolean(payload.isDemo),
      };
      return next();
    } catch {
      return res.status(401).json({ error: 'Invalid or expired session' });
    }
  };

  const requireRole = (...allowedRoles) => (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    return next();
  };

  return { requireAuth, requireRole };
}
