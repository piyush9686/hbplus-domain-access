// const express = require('express');
// const jwt = require('jsonwebtoken');
// const { initializeFirebase } = require('../config/firebase');
// const { admin } = require('../config/firebase.js');
// const { requireAuth } = require('../middleware/auth');

// const router = express.Router();
// const COOKIE_NAME = 'session';
// const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

// function cookieOptions() {
//   const production = process.env.NODE_ENV === 'production';
//   return {
//     httpOnly: true,
//     secure: production,
//     sameSite: production ? 'none' : 'lax',
//     maxAge: COOKIE_MAX_AGE,
//     path: '/'
//   };
// }

// function isAllowedEmail(email) {
//   const domain = (process.env.ALLOWED_DOMAIN || 'hbplus.fit').toLowerCase();
//   return typeof email === 'string' &&
//     email.trim().toLowerCase().endsWith(`@${domain}`);
// }

// router.post('/session', async (req, res, next) => {
//   try {
//     const idToken = req.body?.idToken;
//     if (!idToken) return res.status(400).json({ error: 'Firebase ID token is required.' });
//     const decoded = await admin.auth().verifyIdToken(idToken, true);
//     const email = (decoded.email || '').trim().toLowerCase();

//     if (!decoded.email_verified || !isAllowedEmail(email)) {
//       return res.status(403).json({
//         error: 'Access restricted. Please login using your official domain email.'
//       });
//     }

//     const adminEmails = (process.env.ADMIN_EMAILS || '')
//       .split(',').map(value => value.trim().toLowerCase()).filter(Boolean);
//     const role = adminEmails.includes(email) ? 'admin' : 'user';

//     const userRef = admin.firestore().collection('users').doc(decoded.uid);
//     const profile = {
//       uid: decoded.uid,
//       email,
//       name: decoded.name || '',
//       picture: decoded.picture || '',
//       role,
//       lastLoginAt: admin.firestore.FieldValue.serverTimestamp()
//     };
//    const existingUser = await userRef.get();

//     await userRef.set({
//   ...profile,
//   ...(!existingUser.exists && {
//     createdAt: admin.firestore.FieldValue.serverTimestamp()
//   })
// }, { merge: true });

//     const sessionToken = jwt.sign(
//       { uid: decoded.uid, email, name: profile.name, picture: profile.picture, role },
//       process.env.JWT_SECRET,
//       { expiresIn: process.env.JWT_EXPIRES_IN || '7d', issuer: 'hbplus-domain-access' }
//     );

//     if (req.get('x-client-platform') !== 'mobile') {
//       res.cookie(COOKIE_NAME, sessionToken, cookieOptions());
//       return res.json({ user: { ...profile, uid: decoded.uid }, authenticated: true });
//     }

//     return res.json({
//       token: sessionToken,
//       user: { ...profile, uid: decoded.uid },
//       authenticated: true
//     });
//   } catch (error) {
//     if (error.code === 'auth/id-token-expired' || error.code === 'auth/argument-error') {
//       return res.status(401).json({ error: 'Google sign-in expired. Please try again.' });
//     }
//     next(error);
//   }
// });

// router.get('/me', requireAuth, async (req, res) => {
//   res.json({ user: req.user });
// });

// router.post('/logout', (req, res) => {
//   res.clearCookie(COOKIE_NAME, {
//     httpOnly: true,
//     secure: process.env.NODE_ENV === 'production',
//     sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
//     path: '/'
//   });
//   res.json({ message: 'Logged out successfully.' });
// });

// module.exports = router;




//new

const express = require('express');
const jwt = require('jsonwebtoken');
const { admin } = require('../config/firebase');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const COOKIE_NAME = 'session';
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

function cookieOptions() {
  const production = process.env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure: production,
    sameSite: production ? 'none' : 'lax',
    maxAge: COOKIE_MAX_AGE,
    path: '/'
  };
}

function isAllowedEmail(email) {
  const normalizedEmail = typeof email === 'string'
    ? email.trim().toLowerCase()
    : '';

  const domain = (process.env.ALLOWED_DOMAIN || 'hbplus.fit')
    .toLowerCase();

  if (
    process.env.NODE_ENV === 'development' &&
    process.env.ALLOW_TEST_EMAILS === 'true'
  ) {
    return normalizedEmail.length > 0;
  }

  return normalizedEmail.endsWith(`@${domain}`);
}

router.post('/session', async (req, res, next) => {
  try {
    const idToken = req.body?.idToken;

    if (!idToken) {
      return res.status(400).json({
        error: 'Firebase ID token is required.'
      });
    }

    const decoded = await admin.auth().verifyIdToken(idToken, true);
    const email = (decoded.email || '').trim().toLowerCase();

    if (!decoded.email_verified || !isAllowedEmail(email)) {
      return res.status(403).json({
        error: 'Access restricted. Please login using your official domain email.'
      });
    }

    const adminEmails = (process.env.ADMIN_EMAILS || '')
      .split(',')
      .map(value => value.trim().toLowerCase())
      .filter(Boolean);

    const role = adminEmails.includes(email) ? 'admin' : 'user';

    const userRef = admin.firestore().collection('users').doc(decoded.uid);

    const profile = {
      uid: decoded.uid,
      email,
      name: decoded.name || '',
      picture: decoded.picture || '',
      role,
      lastLoginAt: admin.firestore.FieldValue.serverTimestamp()
    };

    const existingUser = await userRef.get();

    await userRef.set({
      ...profile,
      ...(!existingUser.exists && {
        createdAt: admin.firestore.FieldValue.serverTimestamp()
      })
    }, { merge: true });

    const sessionToken = jwt.sign(
      {
        uid: decoded.uid,
        email,
        name: profile.name,
        picture: profile.picture,
        role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
        issuer: 'hbplus-domain-access'
      }
    );

    if (req.get('x-client-platform') !== 'mobile') {
      res.cookie(COOKIE_NAME, sessionToken, cookieOptions());

      return res.json({
        user: profile,
        authenticated: true
      });
    }

    return res.json({
      token: sessionToken,
      user: profile,
      authenticated: true
    });

  } catch (error) {
    if (
      error.code === 'auth/id-token-expired' ||
      error.code === 'auth/argument-error'
    ) {
      return res.status(401).json({
        error: 'Google sign-in expired. Please try again.'
      });
    }

    next(error);
  }
});

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: req.user });
});

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/'
  });

  res.json({ message: 'Logged out successfully.' });
});

module.exports = router;
