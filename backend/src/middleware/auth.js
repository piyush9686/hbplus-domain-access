// const jwt = require('jsonwebtoken');

// function getToken(req) {
//   if (req.cookies && req.cookies.session) return req.cookies.session;
//   const header = req.headers.authorization || '';
//   if (header.startsWith('Bearer ')) return header.slice(7);
//   return null;
// }

// function requireAuth(req, res, next) {
//   const token = getToken(req);
//   if (!token) return res.status(401).json({ error: 'Please log in to continue.' });

//   try {
//     const payload = jwt.verify(token, process.env.JWT_SECRET);
//     const domain = (process.env.ALLOWED_DOMAIN || 'hbplus.fit').toLowerCase();
//     if (!payload.email || payload.email.trim.split('@').pop().toLowerCase() !== domain) {
//       return res.status(403).json({ error: 'Access restricted. Please login using your official domain email.' });
//     }
//     req.user = payload;
//     next();
//   } catch {
//     return res.status(401).json({ error: 'Your session has expired. Please log in again.' });
//   }
// }

// function requireAdmin(req, res, next) {
//   if (req.user?.role !== 'admin') return res.status(403).json({ error: 'Admin access required.' });
//   next();
// }

// module.exports = { requireAuth, requireAdmin };




//NEW

const jwt = require('jsonwebtoken');

function getToken(req) {
  if (req.cookies && req.cookies.session) {
    return req.cookies.session;
  }

  const header = req.headers.authorization || '';

  if (header.startsWith('Bearer ')) {
    return header.slice(7);
  }

  return null;
}

function requireAuth(req, res, next) {
  const token = getToken(req);

  if (!token) {
    return res.status(401).json({
      error: 'Please log in to continue.'
    });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    const email = typeof payload.email === 'string'
      ? payload.email.trim().toLowerCase()
      : '';

    const domain = (process.env.ALLOWED_DOMAIN || 'hbplus.fit')
      .toLowerCase();

    const allowTestEmails =
      process.env.NODE_ENV === 'development' &&
      process.env.ALLOW_TEST_EMAILS === 'true';

    if (
      !email ||
      (!allowTestEmails && !email.endsWith(`@${domain}`))
    ) {
      return res.status(403).json({
        error: 'Access restricted. Please login using your official domain email.'
      });
    }

    req.user = payload;
    next();

  } catch {
    return res.status(401).json({
      error: 'Your session has expired. Please log in again.'
    });
  }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({
      error: 'Admin access required.'
    });
  }

  next();
}

module.exports = { requireAuth, requireAdmin };