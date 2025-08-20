import path from "path";
import { fileURLToPath } from "url";

export class BasePage {
  constructor(page) {
    this.page = page;
  }

  async goto(url) {
    await this.page.goto(url);
  }

  async waitForSelector(selector, options = {}) {
    return await this.page.waitForSelector(selector, options);
  }

  async click(selector) {
    await this.page.click(selector);
  }

  async fill(selector, text) {
    await this.page.fill(selector, text);
  }

  async getText(selector) {
    return await this.page.textContent(selector);
  }

  async screenshot(name) {
    // Windows-compatible path handling
    const screenshotDir = path.join(process.cwd(), "reports", "screenshots");
    const screenshotPath = path.join(screenshotDir, `${name}.png`);
    await this.page.screenshot({ path: screenshotPath });
  }

  // Windows-specific utility method
  async getWindowsPath(relativePath) {
    return path.resolve(relativePath).replace(/\//g, "\\");
  }
}
