const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'awards-grants-secret';

// Security middleware
app.use(helmet({
  contentSecurityPolicy: false, // Disable for development
}));

// CORS configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production' ? false : '*',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100 // limit each IP to 100 requests per windowMs
});
app.use(limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use(express.static(path.join(__dirname, '../public')));

// In-memory storage for demo purposes (replace with database in production)
let users = [
  {
    id: '1',
    username: 'admin',
    email: 'admin@awards.gov',
    password: bcrypt.hashSync('admin123', 10),
    role: 'admin',
    profile: {
      firstName: 'System',
      lastName: 'Administrator',
      organization: 'Awards & Grants System'
    }
  },
  {
    id: '2',
    username: 'applicant',
    email: 'applicant@example.com',
    password: bcrypt.hashSync('applicant123', 10),
    role: 'applicant',
    profile: {
      firstName: 'John',
      lastName: 'Applicant',
      organization: 'Test Organization'
    }
  }
];

let awards = [
  {
    id: '1',
    title: 'Innovation Excellence Award',
    description: 'Recognizing outstanding innovation in technology',
    category: 'Innovation',
    eligibility: 'Open to all organizations',
    deadline: '2024-12-31',
    amount: 50000,
    status: 'active',
    createdAt: new Date().toISOString()
  },
  {
    id: '2',
    title: 'Community Impact Grant',
    description: 'Supporting community development initiatives',
    category: 'Community',
    eligibility: 'Non-profit organizations only',
    deadline: '2024-11-30',
    amount: 25000,
    status: 'active',
    createdAt: new Date().toISOString()
  }
];

let applications = [];

// Middleware for authentication
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid token' });
    }
    req.user = user;
    next();
  });
};

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    service: 'awards-grants-app',
    environment: process.env.NODE_ENV || 'production',
    uptime: process.uptime(),
    version: '1.0.0'
  });
});

// API status endpoint
app.get('/api/status', (req, res) => {
  res.json({
    message: 'Awards and Grants API is running',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'production',
    timestamp: new Date().toISOString(),
    endpoints: {
      auth: '/api/auth',
      awards: '/api/awards',
      applications: '/api/applications',
      profile: '/api/profile'
    }
  });
});

// Authentication endpoints
app.post('/api/auth/login', [
  body('username').trim().isLength({ min: 3, max: 50 }),
  body('password').isLength({ min: 6 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { username, password } = req.body;
    const user = users.find(u => u.username === username || u.email === username);

    if (!user || !bcrypt.compareSync(password, user.password)) {
      // Add delay to prevent brute force attacks
      await new Promise(resolve => setTimeout(resolve, 1000));
      return res.status(401).json({ 
        error: 'Invalid credentials' 
      });
    }

    const token = jwt.sign(
      { 
        id: user.id, 
        username: user.username, 
        email: user.email,
        role: user.role 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        profile: user.profile
      },
      expiresIn: 86400000, // 24 hours in milliseconds
      message: 'Login successful'
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      error: 'Internal server error' 
    });
  }
});

app.post('/api/auth/register', [
  body('username').trim().isLength({ min: 3, max: 50 }),
  body('email').isEmail(),
  body('password').isLength({ min: 6 }),
  body('firstName').trim().isLength({ min: 1 }),
  body('lastName').trim().isLength({ min: 1 })
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { username, email, password, firstName, lastName, organization } = req.body;
    
    // Check if user already exists
    const existingUser = users.find(u => u.username === username || u.email === email);
    if (existingUser) {
      return res.status(409).json({ 
        error: 'User already exists' 
      });
    }

    const newUser = {
      id: uuidv4(),
      username,
      email,
      password: bcrypt.hashSync(password, 10),
      role: 'applicant',
      profile: {
        firstName,
        lastName,
        organization: organization || ''
      }
    };

    users.push(newUser);

    res.status(201).json({
      message: 'User registered successfully',
      user: {
        id: newUser.id,
        username: newUser.username,
        email: newUser.email,
        role: newUser.role,
        profile: newUser.profile
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ 
      error: 'Internal server error' 
    });
  }
});

// Awards endpoints
app.get('/api/awards', (req, res) => {
  const { category, status, search } = req.query;
  let filteredAwards = awards;

  if (category) {
    filteredAwards = filteredAwards.filter(award => 
      award.category.toLowerCase().includes(category.toLowerCase())
    );
  }

  if (status) {
    filteredAwards = filteredAwards.filter(award => award.status === status);
  }

  if (search) {
    filteredAwards = filteredAwards.filter(award => 
      award.title.toLowerCase().includes(search.toLowerCase()) ||
      award.description.toLowerCase().includes(search.toLowerCase())
    );
  }

  res.json({
    awards: filteredAwards,
    total: filteredAwards.length,
    timestamp: new Date().toISOString()
  });
});

app.get('/api/awards/:id', (req, res) => {
  const award = awards.find(a => a.id === req.params.id);
  if (!award) {
    return res.status(404).json({ error: 'Award not found' });
  }
  res.json(award);
});

// Applications endpoints (requires authentication)
app.get('/api/applications', authenticateToken, (req, res) => {
  const userApplications = applications.filter(app => app.applicantId === req.user.id);
  res.json({
    applications: userApplications,
    total: userApplications.length,
    timestamp: new Date().toISOString()
  });
});

app.post('/api/applications', authenticateToken, [
  body('awardId').notEmpty(),
  body('proposal').isLength({ min: 10 }),
  body('requestedAmount').isNumeric()
], (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        error: 'Validation failed', 
        details: errors.array() 
      });
    }

    const { awardId, proposal, requestedAmount } = req.body;
    
    // Check if award exists
    const award = awards.find(a => a.id === awardId);
    if (!award) {
      return res.status(404).json({ error: 'Award not found' });
    }

    // Check if user already applied
    const existingApplication = applications.find(app => 
      app.awardId === awardId && app.applicantId === req.user.id
    );
    if (existingApplication) {
      return res.status(409).json({ error: 'Application already submitted' });
    }

    const newApplication = {
      id: uuidv4(),
      awardId,
      applicantId: req.user.id,
      applicantUsername: req.user.username,
      proposal,
      requestedAmount: parseInt(requestedAmount),
      status: 'submitted',
      submittedAt: new Date().toISOString(),
      award: {
        title: award.title,
        category: award.category
      }
    };

    applications.push(newApplication);

    res.status(201).json({
      message: 'Application submitted successfully',
      application: newApplication
    });
  } catch (error) {
    console.error('Application error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Profile endpoints
app.get('/api/profile', authenticateToken, (req, res) => {
  const user = users.find(u => u.id === req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  res.json({
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    profile: user.profile
  });
});

// Root endpoint - serve main application
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Admin endpoints (requires admin role)
app.get('/api/admin/applications', authenticateToken, (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }

  res.json({
    applications: applications,
    total: applications.length,
    timestamp: new Date().toISOString()
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: `The requested resource ${req.method} ${req.originalUrl} was not found`,
    timestamp: new Date().toISOString()
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  
  res.status(err.status || 500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'production' 
      ? 'Something went wrong' 
      : err.message,
    timestamp: new Date().toISOString()
  });
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Received SIGTERM, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`Awards and Grants application listening on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Environment: ${process.env.NODE_ENV || 'production'}`);
  console.log(`API documentation: http://localhost:${PORT}/api/status`);
});

module.exports = app;