# Development Environment Dockerfile for Testing
FROM node:18-alpine

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apk add --no-cache \
    curl \
    postgresql-client

# Copy package files first for better layer caching
COPY package*.json ./

# Install dependencies
RUN npm install express

# Create basic test application structure
RUN mkdir -p src public

# Create the main application file
RUN cat > src/app.js << 'EOF'
const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'test-app',
    environment: process.env.NODE_ENV || 'test'
  });
});

// Basic API endpoints for testing
app.get('/api/status', (req, res) => {
  res.json({ 
    message: 'API is running',
    version: '1.0.0',
    environment: process.env.NODE_ENV
  });
});

app.get('/api/test', (req, res) => {
  res.json({ 
    message: 'Test endpoint working',
    timestamp: new Date().toISOString()
  });
});

// Simple login endpoint for testing
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  
  // Test credentials for automation testing
  if (username === 'testuser' && password === 'testpass') {
    res.json({ 
      token: 'test-token-12345', 
      user: { id: 1, username: 'testuser', role: 'tester' },
      expires: new Date(Date.now() + 3600000).toISOString()
    });
  } else {
    res.status(401).json({ 
      error: 'Invalid credentials',
      message: 'Use testuser/testpass for testing'
    });
  }
});

// Basic HTML page for UI testing
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Test Application - Awards & Grants</title>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body { font-family: Arial, sans-serif; margin: 2rem; background: #f5f5f5; }
        .container { max-width: 600px; margin: 0 auto; background: white; padding: 2rem; border-radius: 8px; }
        h1 { color: #333; text-align: center; }
        .status { padding: 1rem; background: #e8f5e8; border-radius: 4px; margin: 1rem 0; }
        form { margin: 2rem 0; }
        input, button { width: 100%; padding: 0.8rem; margin: 0.5rem 0; border: 1px solid #ddd; border-radius: 4px; }
        button { background: #007bff; color: white; cursor: pointer; }
        button:hover { background: #0056b3; }
        .result { margin: 1rem 0; padding: 1rem; border-radius: 4px; }
        .success { background: #d4edda; color: #155724; border: 1px solid #c3e6cb; }
        .error { background: #f8d7da; color: #721c24; border: 1px solid #f5c6cb; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>Test Application</h1>
        <div class="status">
          <strong>Status:</strong> Application is running
          <br><strong>Environment:</strong> ${process.env.NODE_ENV || 'test'}
          <br><strong>Version:</strong> 1.0.0
        </div>
        
        <h2>Login Test</h2>
        <form id="loginForm">
          <input type="text" id="username" placeholder="Username" value="testuser" data-testid="username">
          <input type="password" id="password" placeholder="Password" value="testpass" data-testid="password">
          <button type="submit" id="loginBtn" data-testid="login-button">Login</button>
        </form>
        <div id="result"></div>
        
        <h2>API Endpoints</h2>
        <ul>
          <li><a href="/health">/health</a> - Health check</li>
          <li><a href="/api/status">/api/status</a> - API status</li>
          <li><a href="/api/test">/api/test</a> - Test endpoint</li>
        </ul>
      </div>
      
      <script>
        document.getElementById('loginForm').addEventListener('submit', async (e) => {
          e.preventDefault();
          const username = document.getElementById('username').value;
          const password = document.getElementById('password').value;
          const resultDiv = document.getElementById('result');
          
          try {
            const response = await fetch('/api/auth/login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ username, password })
            });
            
            const result = await response.json();
            
            if (response.ok) {
              resultDiv.innerHTML = '<div class="result success"><strong>Login successful!</strong><br>Token: ' + result.token + '</div>';
            } else {
              resultDiv.innerHTML = '<div class="result error"><strong>Login failed!</strong><br>' + result.message + '</div>';
            }
          } catch (error) {
            resultDiv.innerHTML = '<div class="result error"><strong>Error:</strong> ' + error.message + '</div>';
          }
        });
      </script>
    </body>
    </html>
  `);
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    path: req.originalUrl,
    method: req.method
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Test app listening on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Environment: ${process.env.NODE_ENV || 'test'}`);
});
EOF

# Expose port
EXPOSE 3000

# Health check for Docker
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Start the application
CMD ["node", "src/app.js"]