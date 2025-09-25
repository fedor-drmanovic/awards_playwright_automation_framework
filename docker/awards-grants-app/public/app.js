// Awards & Grants Portal - Frontend JavaScript

// Global state
let currentUser = null;
let authToken = null;
let awards = [];
let myApplications = [];

// API Base URL
const API_BASE = '/api';

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    checkAuthStatus();
    loadInitialData();
    setupEventListeners();
});

// Setup event listeners
function setupEventListeners() {
    // Login form
    document.getElementById('login-form').addEventListener('submit', handleLogin);
    
    // Register form
    document.getElementById('register-form').addEventListener('submit', handleRegister);
    
    // Application form
    document.getElementById('application-form').addEventListener('submit', handleApplicationSubmit);
}

// Check if user is already authenticated
function checkAuthStatus() {
    const token = localStorage.getItem('authToken');
    const userData = localStorage.getItem('userData');
    
    if (token && userData) {
        authToken = token;
        currentUser = JSON.parse(userData);
        showLoggedInState();
    } else {
        showLoggedOutState();
    }
}

// Show logged in navigation
function showLoggedInState() {
    document.getElementById('nav-logged-out').style.display = 'none';
    document.getElementById('nav-logged-in').style.display = 'block';
    document.getElementById('user-welcome').textContent = `Welcome, ${currentUser.username}!`;
    showDashboard();
}

// Show logged out navigation
function showLoggedOutState() {
    document.getElementById('nav-logged-out').style.display = 'block';
    document.getElementById('nav-logged-in').style.display = 'none';
    showWelcome();
}

// Load initial data
async function loadInitialData() {
    try {
        const response = await fetch(`${API_BASE}/awards`);
        const data = await response.json();
        awards = data.awards || [];
        
        // Update stats
        document.getElementById('total-awards').textContent = awards.length;
        
        if (currentUser) {
            document.getElementById('available-awards-count').textContent = awards.length;
            loadMyApplications();
        }
    } catch (error) {
        console.error('Error loading initial data:', error);
        showMessage('Error loading data', 'error');
    }
}

// Navigation functions
function showWelcome() {
    hideAllSections();
    document.getElementById('welcome-section').style.display = 'block';
}

function showLogin() {
    hideAllSections();
    document.getElementById('login-section').style.display = 'block';
}

function showRegister() {
    hideAllSections();
    document.getElementById('register-section').style.display = 'block';
}

function showDashboard() {
    if (!currentUser) {
        showLogin();
        return;
    }
    hideAllSections();
    document.getElementById('dashboard-section').style.display = 'block';
    loadMyApplications();
}

function showAwards() {
    hideAllSections();
    document.getElementById('awards-section').style.display = 'block';
    displayAwards();
}

function hideAllSections() {
    const sections = document.querySelectorAll('.section');
    sections.forEach(section => {
        section.style.display = 'none';
    });
}

// Authentication functions
async function handleLogin(event) {
    event.preventDefault();
    showLoading(true);
    
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    
    try {
        const response = await fetch(`${API_BASE}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            authToken = data.token;
            currentUser = data.user;
            
            // Store in localStorage
            localStorage.setItem('authToken', authToken);
            localStorage.setItem('userData', JSON.stringify(currentUser));
            
            showMessage('Login successful!', 'success');
            showLoggedInState();
            
            // Clear form
            document.getElementById('login-form').reset();
        } else {
            showMessage(data.error || 'Login failed', 'error');
        }
    } catch (error) {
        console.error('Login error:', error);
        showMessage('Login failed. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

async function handleRegister(event) {
    event.preventDefault();
    showLoading(true);
    
    const formData = {
        username: document.getElementById('register-username').value,
        email: document.getElementById('register-email').value,
        password: document.getElementById('register-password').value,
        firstName: document.getElementById('register-firstname').value,
        lastName: document.getElementById('register-lastname').value,
        organization: document.getElementById('register-organization').value
    };
    
    try {
        const response = await fetch(`${API_BASE}/auth/register`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage('Registration successful! Please login.', 'success');
            showLogin();
            
            // Pre-fill login form
            document.getElementById('login-username').value = formData.username;
            
            // Clear register form
            document.getElementById('register-form').reset();
        } else {
            showMessage(data.error || 'Registration failed', 'error');
        }
    } catch (error) {
        console.error('Registration error:', error);
        showMessage('Registration failed. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

function logout() {
    authToken = null;
    currentUser = null;
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');
    
    showMessage('Logged out successfully', 'success');
    showLoggedOutState();
}

// Awards functions
function displayAwards(filteredAwards = null) {
    const awardsToShow = filteredAwards || awards;
    const awardsContainer = document.getElementById('awards-list');
    
    if (awardsToShow.length === 0) {
        awardsContainer.innerHTML = '<p style="text-align: center; color: #718096;">No awards found.</p>';
        return;
    }
    
    awardsContainer.innerHTML = awardsToShow.map(award => `
        <div class="award-card">
            <h3>${award.title}</h3>
            <p>${award.description}</p>
            <div class="award-meta">
                <span class="award-category">${award.category}</span>
                <span class="award-amount">$${award.amount.toLocaleString()}</span>
            </div>
            <div class="award-deadline">Deadline: ${new Date(award.deadline).toLocaleDateString()}</div>
            <p><strong>Eligibility:</strong> ${award.eligibility}</p>
            ${currentUser ? `
                <button class="apply-btn" onclick="startApplication('${award.id}')">
                    Apply Now
                </button>
            ` : `
                <p style="text-align: center; margin-top: 1rem; color: #718096;">
                    <a href="#" onclick="showLogin()">Login</a> to apply
                </p>
            `}
        </div>
    `).join('');
}

function searchAwards() {
    const searchTerm = document.getElementById('search-awards').value.toLowerCase();
    const categoryFilter = document.getElementById('category-filter').value.toLowerCase();
    
    let filtered = awards;
    
    if (searchTerm) {
        filtered = filtered.filter(award => 
            award.title.toLowerCase().includes(searchTerm) ||
            award.description.toLowerCase().includes(searchTerm)
        );
    }
    
    if (categoryFilter) {
        filtered = filtered.filter(award => 
            award.category.toLowerCase().includes(categoryFilter)
        );
    }
    
    displayAwards(filtered);
}

function filterAwards() {
    searchAwards(); // Use the same logic
}

// Application functions
function startApplication(awardId) {
    const award = awards.find(a => a.id === awardId);
    if (!award) {
        showMessage('Award not found', 'error');
        return;
    }
    
    // Populate award details
    document.getElementById('award-details').innerHTML = `
        <h3>${award.title}</h3>
        <p><strong>Category:</strong> ${award.category}</p>
        <p><strong>Max Amount:</strong> $${award.amount.toLocaleString()}</p>
        <p><strong>Deadline:</strong> ${new Date(award.deadline).toLocaleDateString()}</p>
        <p><strong>Description:</strong> ${award.description}</p>
        <p><strong>Eligibility:</strong> ${award.eligibility}</p>
    `;
    
    // Set hidden award ID
    document.getElementById('award-id').value = awardId;
    
    // Set max amount for requested amount input
    document.getElementById('requested-amount').max = award.amount;
    
    // Clear form
    document.getElementById('application-form').reset();
    document.getElementById('award-id').value = awardId; // Reset doesn't affect hidden inputs
    
    // Show application section
    hideAllSections();
    document.getElementById('application-section').style.display = 'block';
}

async function handleApplicationSubmit(event) {
    event.preventDefault();
    showLoading(true);
    
    const formData = {
        awardId: document.getElementById('award-id').value,
        proposal: document.getElementById('proposal').value,
        requestedAmount: document.getElementById('requested-amount').value
    };
    
    try {
        const response = await fetch(`${API_BASE}/applications`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(formData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            showMessage('Application submitted successfully!', 'success');
            showDashboard();
            loadMyApplications(); // Refresh applications
        } else {
            showMessage(data.error || 'Application submission failed', 'error');
        }
    } catch (error) {
        console.error('Application error:', error);
        showMessage('Application submission failed. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}

async function loadMyApplications() {
    if (!authToken) return;
    
    try {
        const response = await fetch(`${API_BASE}/applications`, {
            headers: {
                'Authorization': `Bearer ${authToken}`
            }
        });
        
        const data = await response.json();
        
        if (response.ok) {
            myApplications = data.applications || [];
            document.getElementById('application-count').textContent = myApplications.length;
            displayMyApplications();
        } else {
            console.error('Error loading applications:', data.error);
        }
    } catch (error) {
        console.error('Error loading applications:', error);
    }
}

function displayMyApplications() {
    const container = document.getElementById('my-applications');
    
    if (myApplications.length === 0) {
        container.innerHTML = '<p style="text-align: center; color: #718096;">No applications submitted yet.</p>';
        return;
    }
    
    container.innerHTML = `
        <h3>My Applications</h3>
        ${myApplications.map(app => `
            <div class="application-card">
                <h4>${app.award.title}</h4>
                <span class="application-status status-${app.status.replace(' ', '-')}">${app.status}</span>
                <p><strong>Category:</strong> ${app.award.category}</p>
                <p><strong>Requested Amount:</strong> $${app.requestedAmount.toLocaleString()}</p>
                <p><strong>Submitted:</strong> ${new Date(app.submittedAt).toLocaleDateString()}</p>
                <p><strong>Proposal:</strong> ${app.proposal.substring(0, 100)}${app.proposal.length > 100 ? '...' : ''}</p>
            </div>
        `).join('')}
    `;
}

// Utility functions
function showLoading(show) {
    document.getElementById('loading').style.display = show ? 'flex' : 'none';
}

function showMessage(text, type = 'success') {
    const messageEl = document.getElementById('message');
    messageEl.textContent = text;
    messageEl.className = `message ${type}`;
    messageEl.style.display = 'block';
    
    setTimeout(() => {
        messageEl.style.display = 'none';
    }, 4000);
}

// API request helper
async function apiRequest(endpoint, options = {}) {
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
            ...(authToken && { 'Authorization': `Bearer ${authToken}` })
        }
    };
    
    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...defaultOptions,
        ...options,
        headers: {
            ...defaultOptions.headers,
            ...options.headers
        }
    });
    
    if (!response.ok) {
        if (response.status === 401) {
            // Token expired, logout
            logout();
            throw new Error('Authentication expired');
        }
    }
    
    return response.json();
}