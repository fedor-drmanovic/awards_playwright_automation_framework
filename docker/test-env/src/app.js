const express = require('express');
const path = require('path');
const crypto = require('crypto');
const app = express();
const PORT = process.env.PORT || 3000;

// Environment variables for test credentials
const TEST_USERNAME = process.env.TEST_USERNAME || 'testuser';
const TEST_PASSWORD = process.env.TEST_PASSWORD || 'testpass';
const JWT_SECRET = process.env.JWT_SECRET || 'test-secret-key';

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, '../public')));

// Input validation middleware
const validateLoginInput = (req, res, next) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Username and password are required'
    });
  }
  
  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Username and password must be strings'
    });
  }
  
  if (username.length < 3 || username.length > 50) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Username must be between 3 and 50 characters'
    });
  }
  
  if (password.length < 6) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Password must be at least 6 characters long'
    });
  }
  
  // Sanitize input
  req.body.username = username.trim().toLowerCase();
  next();
};

// Generate dynamic JWT-like token
const generateToken = (username) => {
  const timestamp = Date.now();
  const payload = { username, timestamp };
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(JSON.stringify(payload))
    .digest('hex')
    .substring(0, 16);
  
  return `${Buffer.from(JSON.stringify(payload)).toString('base64')}.${signature}`;
};

// Error handling middleware
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Health check endpoint
app.get('/health', asyncHandler(async (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'test-app',
    environment: process.env.NODE_ENV || 'test',
    uptime: process.uptime()
  });
}));

// Basic API endpoints for testing
app.get('/api/status', asyncHandler(async (req, res) => {
  res.json({ 
    message: 'API is running',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'test',
    timestamp: new Date().toISOString()
  });
}));

app.get('/api/test', asyncHandler(async (req, res) => {
  res.json({ 
    message: 'Test endpoint working',
    timestamp: new Date().toISOString(),
    requestId: crypto.randomUUID()
  });
}));

// Improved login endpoint with validation and dynamic token
app.post('/api/auth/login', validateLoginInput, asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  
  try {
    // Check credentials against environment variables
    if (username === TEST_USERNAME.toLowerCase() && password === TEST_PASSWORD) {
      const token = generateToken(username);
      const expiresAt = new Date(Date.now() + 3600000); // 1 hour
      
      res.json({ 
        token, 
        user: { 
          id: crypto.randomInt(1000, 9999), 
          username: TEST_USERNAME, 
          role: 'tester' 
        },
        expires: expiresAt.toISOString(),
        message: 'Login successful'
      });
    } else {
      // Add small delay to prevent brute force attacks
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      res.status(401).json({ 
        error: 'Unauthorized',
        message: 'Invalid credentials provided'
      });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'An error occurred during authentication'
    });
  }
}));

// Terms of Use endpoint (addressing AG-5 issue)
app.get('/terms', asyncHandler(async (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Terms of Use - Test Application</title>
      <meta charset="utf-8">
      <link rel="stylesheet" href="/styles.css">
    </head>
    <body>
      <div class="container">
        <h1>Terms of Use</h1>
        <p>This is a test application for automation testing purposes.</p>
        <p><a href="/">← Back to main page</a></p>
      </div>
    </body>
    </html>
  `);
}));

// Root endpoint - serve HTML
app.get('/', asyncHandler(async (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
}));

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
  console.log(`Test app listening on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Environment: ${process.env.NODE_ENV || 'test'}`);
  console.log(`Test credentials: ${TEST_USERNAME}/${TEST_PASSWORD}`);
});

module.exports = app;