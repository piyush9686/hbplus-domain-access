const express = require('express');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const router = express.Router();

router.get('/summary', requireAuth, requireAdmin, async (req, res) => {
  res.json({
    message: 'Admin access verified.',
    admin: { email: req.user.email, role: req.user.role }
  });
});

module.exports = router;
