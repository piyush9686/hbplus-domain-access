require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 4000;
const allowedOrigin = process.env.FRONTEND_ORIGIN || 'http://localhost:8081';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be configured and at least 32 characters long.');
}

app.use(helmet());
app.use(cors({
  origin: allowedOrigin.split(',').map(v => v.trim()),
  credentials: true
}));
app.use(express.json({ limit: '20kb' }));
app.use(cookieParser());
app.use('/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30,standardHeader:'draft-8',legacyHeaders:false }), authRoutes);
app.use('/admin', adminRoutes);


app.get('/', (_req, res) =>{ res.send( 'Welcome to the HBPlus Domain Access API.' ) });


app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'hbplus-domain-access-api' }));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});

app.listen(PORT, () => console.log(`API listening on port ${PORT}`));
