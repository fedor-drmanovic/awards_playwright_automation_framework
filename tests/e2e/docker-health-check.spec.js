// tests/e2e/docker-health-check.spec.js
import { test, expect } from '@playwright/test';

test.describe('Docker Environment Health Checks', () => {
  test('should connect to test application', async ({ page }) => {
    // Go to the test application
    await page.goto('/');
    
    // Verify the page loads (check for any title, allowing various login/awards related titles)
    await expect(page).toHaveTitle(/.+/);
    
    // Check that page content loads
    const bodyText = await page.textContent('body');
    expect(bodyText.length).toBeGreaterThan(0);
    
    // Verify login page elements exist (since it redirects to login)
    await expect(page.locator('input[type="email"], input[name="email"]')).toBeVisible();
  });

  test('should access status endpoint', async ({ request }) => {
    // Test the status endpoint that actually exists
    const response = await request.get('/status');
    
    // Should return a successful response or 404 (not server error)
    expect(response.status()).toBeLessThan(500);
    expect([200, 404].includes(response.status())).toBeTruthy();
    
    // If not 404, verify response has content
    if (response.status() !== 404) {
      const responseText = await response.text();
      expect(responseText.length).toBeGreaterThan(0);
    }
  });

  test('should test login page elements', async ({ page }) => {
    await page.goto('/');
    
    // Verify login form elements exist
    await expect(page.locator('input[type="email"], input[name="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"], input[name="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"], input[type="submit"]')).toBeVisible();
    
    // Try filling form with test credentials
    await page.fill('input[type="email"], input[name="email"]', 'admin@example.com');
    await page.fill('input[type="password"], input[name="password"]', 'password');
    
    // Verify form fields can be filled
    const emailValue = await page.inputValue('input[type="email"], input[name="email"]');
    expect(emailValue).toBe('admin@example.com');
  });

  test('should test available endpoints', async ({ request }) => {
    // Test root endpoint
    const rootResponse = await request.get('/');
    expect(rootResponse.status()).toBeLessThan(500);
    
    // Test login endpoint
    const loginResponse = await request.get('/login');
    expect(loginResponse.status()).toBeLessThan(500);
    
    // Test status endpoint if available
    const statusResponse = await request.get('/status');
    // Don't fail if endpoint doesn't exist, just verify no server error
    if (statusResponse.status() !== 404) {
      expect(statusResponse.status()).toBeLessThan(500);
    }
  });
});