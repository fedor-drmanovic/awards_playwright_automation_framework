import fs from "fs/promises";
import path from "path";

export const generateTestUser = () => ({
  email: `test-${Date.now()}@example.com`,
  password: "TestPassword123!",
  firstName: "Test",
  lastName: "User",
});

export const loadFixture = async (filename) => {
  // Windows-compatible path resolution
  const fixturePath = path.resolve(process.cwd(), "fixtures", filename);
  const data = await fs.readFile(fixturePath, "utf8");
  return JSON.parse(data);
};

export const getWindowsCompatiblePath = (relativePath) => {
  return path.resolve(relativePath).replace(/\//g, "\\");
};

export const ensureDirectoryExists = async (dirPath) => {
  try {
    await fs.access(dirPath);
  } catch {
    await fs.mkdir(dirPath, { recursive: true });
  }
};
