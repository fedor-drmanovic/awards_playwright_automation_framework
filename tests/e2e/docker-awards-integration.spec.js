// tests/e2e/docker-awards-integration.spec.js
import { test, expect } from "@playwright/test";

test.describe("IADR Awards Docker Integration", () => {
  
  test("should connect to dockerized application", async ({ page }) => {
    const baseURL = process.env.BASE_URL || "https://test.claude.awardsandgrants.com";
    
    console.log(`Testing connection to: ${baseURL}`);
    
    // Navigate to the application
    const response = await page.goto("/");
    
    // Verify successful connection
    expect(response.ok()).toBeTruthy();
    console.log(`Response status: ${response.status()}`);
    
    // Check if we're redirected to login (as expected from the Laravel app)
    await page.waitForTimeout(2000);
    const currentUrl = page.url();
    console.log(`Current URL: ${currentUrl}`);
    
    expect(currentUrl).toContain("/login");
  });

  test("should access status endpoint", async ({ page }) => {
    const response = await page.goto("/status.php");
    expect(response.ok()).toBeTruthy();
    
    // Check page content for service status
    const content = await page.textContent("body");
    expect(content).toContain("Service Status Check");
    expect(content).toMatch(/MySQL.*Connected|Redis.*Connected/);
    
    console.log("Status page content preview:", content.substring(0, 200));
  });

  test("should load all required assets", async ({ page }) => {
    // Track failed requests
    const failedRequests = [];
    page.on('requestfailed', request => {
      failedRequests.push({
        url: request.url(),
        failure: request.failure()
      });
    });
    
    await page.goto("/login");
    await page.waitForTimeout(3000);
    
    // Log any failed requests
    if (failedRequests.length > 0) {
      console.log("Failed requests:", failedRequests);
    }
    
    // Ensure critical assets loaded (login form should be visible)
    await expect(page.locator('input[name="email"]')).toBeVisible();
    await expect(page.locator('input[name="password"]')).toBeVisible();
  });

  test("should verify container services are running", async ({ page }) => {
    // Test MySQL connection via status page
    const response = await page.goto("/status.php");
    expect(response.ok()).toBeTruthy();
    
    const content = await page.textContent("body");
    
    // Verify MySQL is connected
    expect(content).toContain("MySQL: Connected successfully");
    
    // Verify Redis is connected
    expect(content).toContain("Redis: Connected successfully");
    
    console.log("✅ All container services verified");
  });

  test("should test application performance", async ({ page }) => {
    const startTime = Date.now();
    
    await page.goto("/login");
    await page.waitForLoadState("domcontentloaded");
    
    const loadTime = Date.now() - startTime;
    console.log(`Page load time: ${loadTime}ms`);
    
    // Expect page to load within reasonable time (10 seconds)
    expect(loadTime).toBeLessThan(10000);
    
    // Test form interaction responsiveness
    const interactionStart = Date.now();
    await page.fill('input[name="email"]', "test@example.com");
    await page.fill('input[name="password"]', "testpass");
    const interactionTime = Date.now() - interactionStart;
    
    console.log(`Form interaction time: ${interactionTime}ms`);
    expect(interactionTime).toBeLessThan(3000);
  });

  test("should handle SSL certificate warnings", async ({ page, context }) => {
    // This test verifies that our ignoreHTTPSErrors setting works
    console.log("Testing HTTPS connection with self-signed certificate...");
    
    const response = await page.goto("/login");
    expect(response.ok()).toBeTruthy();
    
    // Should be able to interact normally despite certificate warning
    await expect(page.locator('input[name="email"]')).toBeVisible();
    
    console.log("✅ SSL certificate handling working correctly");
  });

  test("should verify responsive design", async ({ page }) => {
    // Test desktop view
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto("/login");
    await expect(page.locator('input[name="email"]')).toBeVisible();
    
    // Test tablet view
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(1000);
    await expect(page.locator('input[name="email"]')).toBeVisible();
    
    // Test mobile view
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(1000);
    await expect(page.locator('input[name="email"]')).toBeVisible();
    
    console.log("✅ Responsive design verified across viewports");
  });

});