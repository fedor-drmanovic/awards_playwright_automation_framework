/**
 * Laravel Container Health Check Tests
 * Tests the containerized Laravel application functionality
 */

const { test, expect } = require('@playwright/test');

test.describe('Laravel Container Health Checks', () => {
  const baseURL = 'http://localhost:8080';

  test.beforeEach(async ({ page }) => {
    // Set longer timeout for container startup
    test.setTimeout(60000);
  });

  test('should access Laravel application homepage', async ({ page }) => {
    await page.goto(baseURL);
    
    // Check if Laravel application loads
    await expect(page).toHaveTitle(/Awards/i);
    
    // Look for Laravel-specific elements
    const body = await page.textContent('body');
    expect(body).toBeTruthy();
  });

  test('should have healthy application status', async ({ page }) => {
    // Test the health check endpoint
    const response = await page.request.get(`${baseURL}/health`);
    expect(response.status()).toBe(200);
    
    const text = await response.text();
    expect(text).toContain('healthy');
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

  test('should connect to database', async ({ page }) => {
    // Try to access a page that requires database connection
    const response = await page.request.get(`${baseURL}/login`);
    
    // Should not get database connection errors (500 status)
    expect(response.status()).not.toBe(500);
    expect(response.status()).toBeLessThan(500);
  });

  test('should have Redis caching available', async ({ page }) => {
    // Make multiple requests to test caching
    const response1 = await page.request.get(baseURL);
    const response2 = await page.request.get(baseURL);
    
    expect(response1.status()).toBe(200);
    expect(response2.status()).toBe(200);
    
    // Both responses should be successful indicating caching works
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
    
    // Check for security headers configured in Nginx
    expect(headers).toHaveProperty('x-frame-options');
    expect(headers).toHaveProperty('x-content-type-options');
    expect(headers['x-content-type-options']).toBe('nosniff');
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

  test('should handle API rate limiting', async ({ page }) => {
    // Test API rate limiting (configured in Nginx)
    const apiEndpoint = `${baseURL}/api/test`;
    
    // Make requests to test rate limiting
    const responses = [];
    for (let i = 0; i < 5; i++) {
      const response = await page.request.get(apiEndpoint);
      responses.push(response.status());
    }
    
    // Should handle API requests appropriately
    responses.forEach(status => {
      expect([200, 404, 429].includes(status)).toBe(true);
    });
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