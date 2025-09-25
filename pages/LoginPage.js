// pages/LoginPage.js
import { BasePage } from "./BasePage.js";

export class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    // Flexible selectors to match various login forms
    this.emailInput = 'input[name="email"], input[type="email"], input[id="email"]';
    this.passwordInput = 'input[name="password"], input[type="password"], input[id="password"]';
    this.loginButton = 'button[type="submit"], input[type="submit"], #submit-login, .btn-login';
    this.errorMessage = '.alert-danger, .error-message, .text-danger, .error, .alert-error';
    this.successMessage = '.alert-success, .success-message, .text-success';
    this.forgotPasswordLink = 'a[href*="password"], a[href*="forgot"], a[href*="reset"]';
    this.form = 'form, .login-form';
  }

  async login(email, password) {
    await this.page.waitForSelector(this.emailInput);
    await this.fill(this.emailInput, email);
    await this.fill(this.passwordInput, password);
    await this.click(this.loginButton);
    
    // Wait for navigation or error message
    await this.page.waitForTimeout(1000);
  }

  async loginAndWaitForNavigation(email, password) {
    await this.page.waitForSelector(this.emailInput);
    await this.fill(this.emailInput, email);
    await this.fill(this.passwordInput, password);
    
    // Wait for navigation after clicking login
    await Promise.all([
      this.page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
      this.click(this.loginButton)
    ]);
  }

  async getErrorMessage() {
    try {
      await this.page.waitForSelector(this.errorMessage, { timeout: 5000 });
      return await this.getText(this.errorMessage);
    } catch {
      return null;
    }
  }

  async isLoginFormVisible() {
    return await this.page.isVisible(this.form);
  }

  async clickForgotPassword() {
    await this.click(this.forgotPasswordLink);
  }

  async getCurrentUrl() {
    return this.page.url();
  }

  async waitForPageLoad() {
    await this.page.waitForLoadState('domcontentloaded');
  }
}
