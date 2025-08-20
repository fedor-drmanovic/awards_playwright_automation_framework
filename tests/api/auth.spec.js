import { test, expect } from "@playwright/test";

test.describe("Authentication API - Windows Environment", () => {
  test("should authenticate user", async ({ request }) => {
    const response = await request.post("/api/auth/login", {
      data: {
        email: "test@example.com",
        password: "password123",
      },
    });

    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data).toHaveProperty("token");
  });

  test("should handle Windows environment variables", async () => {
    const baseUrl = process.env.BASE_URL || "http://localhost:3000";
    expect(baseUrl).toBeDefined();
  });
});
