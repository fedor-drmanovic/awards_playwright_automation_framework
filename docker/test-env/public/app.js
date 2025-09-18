// Client-side JavaScript for test application

// Set environment info
document.addEventListener('DOMContentLoaded', async () => {
  try {
    const response = await fetch('/api/status');
    const data = await response.json();
    document.getElementById('environment').textContent = data.environment || 'test';
  } catch (error) {
    console.error('Failed to load environment info:', error);
  }
});

// Login form handler
document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  const resultDiv = document.getElementById('result');
  const loginBtn = document.getElementById('loginBtn');
  
  // Client-side validation
  if (!username || !password) {
    showResult('error', 'Username and password are required');
    return;
  }
  
  if (username.length < 3) {
    showResult('error', 'Username must be at least 3 characters long');
    return;
  }
  
  // Disable button during request
  loginBtn.disabled = true;
  loginBtn.textContent = 'Logging in...';
  
  try {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({ username, password })
    });
    
    const result = await response.json();
    
    if (response.ok) {
      showResult('success', `Login successful!<br>Token: ${result.token}<br>User: ${result.user.username}`);
      // Store token for potential future requests
      sessionStorage.setItem('authToken', result.token);
    } else {
      showResult('error', `Login failed!<br>${result.message || result.error}`);
    }
  } catch (error) {
    showResult('error', `Network error: ${error.message}`);
  } finally {
    // Re-enable button
    loginBtn.disabled = false;
    loginBtn.textContent = 'Login';
  }
});

function showResult(type, message) {
  const resultDiv = document.getElementById('result');
  resultDiv.innerHTML = `<div class="result ${type}"><strong>${type === 'success' ? 'Success!' : 'Error!'}</strong><br>${message}</div>`;
}