// tests/api/auth.spec.js
import { test, expect } from "@playwright/test";

test.describe("Authentication API", () => {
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
});
