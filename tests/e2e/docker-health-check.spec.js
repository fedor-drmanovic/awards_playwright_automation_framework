// tests/e2e/docker-health-check.spec.js
import { test, expect } from '@playwright/test';

test.describe('Docker Environment Health Checks', () => {
  test('should connect to test application', async ({ page }) => {
    // Go to the test application
    await page.goto('/');
    
    // Verify the page loads
    await expect(page).toHaveTitle(/Test Application/);
    
    // Check for the main heading
    await expect(page.locator('h1')).toContainText('Test Application');
    
    // Verify the status section exists
    await expect(page.locator('.status')).toBeVisible();
  });

  test('should access health endpoint', async ({ request }) => {
    // Test the health endpoint
    const response = await request.get('/health');
    
    expect(response.ok()).toBeTruthy();
    expect(response.status()).toBe(200);
    
    const healthData = await response.json();
    expect(healthData.status).toBe('OK');
    expect(healthData.service).toBe('test-app');
  });

  test('should test login functionality', async ({ page }) => {
    await page.goto('/');
    
    // Fill in login form
    await page.fill('[data-testid="username"]', 'testuser');
    await page.fill('[data-testid="password"]', 'testpass');
    
    // Click login button
    await page.click('[data-testid="login-button"]');
    
    // Wait for response and verify success
    await expect(page.locator('.result.success')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('.result.success')).toContainText('Login successful');
  });

  test('should test API endpoints', async ({ request }) => {
    // Test status endpoint
    const statusResponse = await request.get('/api/status');
    expect(statusResponse.ok()).toBeTruthy();
    
    const statusData = await statusResponse.json();
    expect(statusData.message).toBe('API is running');
    
    // Test login endpoint
    const loginResponse = await request.post('/api/auth/login', {
      data: {
        username: 'testuser',
        password: 'testpass'
      }
    });
    
    expect(loginResponse.ok()).toBeTruthy();
    const loginData = await loginResponse.json();
    expect(loginData.token).toBe('test-token-12345');
    expect(loginData.user.username).toBe('testuser');
  });
});