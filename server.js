const express = require('express');
const dotenv = require('dotenv');
const morgan = require('morgan');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const path = require('path');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/error');

// Load environment variables
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();

// --- SECURITY MIDDLEWARES ---
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        imgSrc: ["'self'", "data:", "https://images.unsplash.com"],
        connectSrc: ["'self'"]
      }
    }
  })
);

// Enable CORS
app.use(cors());

// Body parser
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// --- LOGGING ---
if (process.env.NODE_ENV === 'development' || !process.env.NODE_ENV) {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// --- RATE LIMIT ---
const limiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 300,
  message: {
    success: false,
    error: 'Too many requests. Try again later.'
  },
  standardHeaders: true,
  legacyHeaders: false
});
app.use('/api/', limiter);

// --- ROOT FIX (IMPORTANT FIX) ---
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: "ApexLMS Backend is running 🚀"
  });
});

// --- HEALTH CHECK ---
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'ApexLMS API is working fine',
    timestamp: new Date()
  });
});

// --- ROUTES ---
app.use('/api/auth', require('./routes/auth'));
app.use('/api/courses', require('./routes/courses'));
app.use('/api/enrollments', require('./routes/enrollments'));

// --- ERROR HANDLER ---
app.use(errorHandler);

// --- SERVER START ---
const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// --- ERROR HANDLING ---
process.on('unhandledRejection', (err) => {
  console.error("Unhandled Rejection:", err.message);
  server.close(() => process.exit(1));
});