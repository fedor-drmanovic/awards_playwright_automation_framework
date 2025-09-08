// tests/e2e/login.spec.js
import { test, expect } from "@playwright/test";
import { LoginPage } from "../../pages/LoginPage.js";

test.describe("Login Flow", () => {
  let loginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto("/login");
  });

  test("should login with valid credentials", async ({ page }) => {
    await loginPage.login("test@example.com", "password123");
    await expect(page).toHaveURL("/dashboard");
  });

  test("should show error with invalid credentials", async () => {
    await loginPage.login("invalid@example.com", "wrongpassword");
    const error = await loginPage.getErrorMessage();
    expect(error).toContain("Invalid credentials");
  });
});
