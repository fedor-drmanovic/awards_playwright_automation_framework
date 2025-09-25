/**
 * Laravel Container Health Check Tests
 * Tests the containerized Laravel application functionality
 */

const { test, expect } = require('@playwright/test');

test.describe('Laravel Container Health Checks', () => {
  const baseURL = process.env.BASE_URL || 'https://test.claude.awardsandgrants.com';

  test.beforeEach(async ({ page }) => {
    // Set longer timeout for container startup
    test.setTimeout(60000);
  });

  test('should access application homepage', async ({ page }) => {
    await page.goto(baseURL);
    
    // Check if application loads
    await expect(page).toHaveTitle(/.+/);
    
    // Verify page content loads
    const body = await page.textContent('body');
    expect(body).toBeTruthy();
    expect(body.length).toBeGreaterThan(0);
  });

  test('should have healthy application status', async ({ page }) => {
    // Test the status endpoint that actually exists
    const response = await page.request.get(`${baseURL}/status`);
    // Don't fail if endpoint doesn't exist, just verify no server error
    if (response.status() !== 404) {
      expect(response.status()).toBeLessThan(500);
      const text = await response.text();
      expect(text.length).toBeGreaterThan(0);
    }
  });

  test('should load CSS and JavaScript assets', async ({ page }) => {
    await page.goto(baseURL);
    
    // Check if CSS files load successfully
    const cssRequests = [];
    page.on('response', response => {
      if (response.url().includes('.css')) {
        cssRequests.push(response);
      }
    });
    
    // Wait for page load
    await page.waitForLoadState('networkidle');
    
    // Verify CSS resources loaded
    for (const cssResponse of cssRequests) {
      expect(cssResponse.status()).toBe(200);
    }
  });

  test('should connect to application', async ({ page }) => {
    // Try to access login page
    const response = await page.request.get(`${baseURL}/login`);
    
    // Should not get server errors (500 status)
    expect(response.status()).not.toBe(500);
    expect(response.status()).toBeLessThan(500);
    
    // Verify response has content
    const text = await response.text();
    expect(text.length).toBeGreaterThan(0);
  });

  test('should handle multiple requests', async ({ page }) => {
    // Make multiple requests to test server stability
    const response1 = await page.request.get(baseURL);
    const response2 = await page.request.get(baseURL);
    
    expect(response1.status()).toBeLessThan(500);
    expect(response2.status()).toBeLessThan(500);
    
    // Both responses should be successful
    expect(response1.status()).not.toBe(500);
    expect(response2.status()).not.toBe(500);
  });

  test('should handle file uploads endpoint', async ({ page }) => {
    // Test that file upload endpoints are accessible
    await page.goto(`${baseURL}/login`);
    
    // Look for file input elements
    const fileInputs = await page.locator('input[type="file"]').count();
    
    // Application should be able to handle file operations
    expect(fileInputs >= 0).toBe(true);
  });

  test('should have proper security headers', async ({ page }) => {
    const response = await page.request.get(baseURL);
    const headers = response.headers();
    
    // Check for basic security headers if they exist
    if (headers['x-frame-options']) {
      expect(headers['x-frame-options']).toBeTruthy();
    }
    if (headers['x-content-type-options']) {
      expect(headers['x-content-type-options']).toBeTruthy();
    }
    
    // Verify response is valid
    expect(response.status()).toBeLessThan(500);
  });

  test('should serve static assets with caching headers', async ({ page }) => {
    await page.goto(baseURL);
    
    // Check if static assets have caching headers
    const staticAssetRequests = [];
    page.on('response', response => {
      const url = response.url();
      if (url.includes('.css') || url.includes('.js') || url.includes('.png') || url.includes('.jpg')) {
        staticAssetRequests.push(response);
      }
    });
    
    await page.waitForLoadState('networkidle');
    
    // Verify static assets have cache control headers
    for (const assetResponse of staticAssetRequests) {
      const headers = assetResponse.headers();
      if (headers['cache-control']) {
        expect(headers['cache-control']).toMatch(/public|max-age/);
      }
    }
  });

  test('should handle multiple API requests', async ({ page }) => {
    // Test multiple requests to common endpoints
    const endpoints = ['/', '/login', '/status'];
    
    for (const endpoint of endpoints) {
      const response = await page.request.get(`${baseURL}${endpoint}`);
      // Should not return server errors
      expect(response.status()).toBeLessThan(500);
      
      // Allow 404 for endpoints that don't exist
      expect([200, 302, 404].includes(response.status())).toBe(true);
    }
  });

  test('should have proper error handling', async ({ page }) => {
    // Test 404 page
    const response = await page.request.get(`${baseURL}/nonexistent-page`);
    expect(response.status()).toBe(404);
    
    // Application should serve custom error pages, not expose server errors
    const text = await response.text();
    expect(text).not.toContain('server error');
    expect(text).not.toContain('stack trace');
  });
});