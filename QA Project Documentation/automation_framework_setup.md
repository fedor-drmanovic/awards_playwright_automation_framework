# Complete Test Automation Framework Setup with Claude Code, VS Code, Playwright & Docker

## Prerequisites

- VS Code
- Docker Desktop
- Node.js (v18+)
- Git
- Claude Code CLI tool

## Phase 1: Claude Code Setup

### 1.1 Install Claude Code CLI

**Method 1: Native Installer (Recommended)**
```bash
# For macOS/Linux
curl -fsSL https://claude.ai/install.sh | bash

# For Windows (PowerShell)
irm https://claude.ai/install.ps1 | iex

# Verify installation
claude --version
```

**Method 2: NPM Installation**
```bash
# Install Claude Code globally via npm
npm install -g @anthropic-ai/claude-code

# Verify installation
claude --version
```

**Method 3: Local Project Installation**
```bash
# Install locally in your project
npm install --save-dev @anthropic-ai/claude-code

# Run via npx
npx claude --version
```

### 1.2 Authenticate Claude Code

After installation, you need to authenticate. You have two options:

**Option A: Claude Pro/Max Subscription**
```bash
# Start Claude Code and authenticate with your Claude account
claude

# When prompted, log in with your Claude.ai credentials
# This works if you have a Pro or Max subscription
```

**Option B: Anthropic Console (API)**
```bash
# If using Anthropic Console/API
claude

# When prompted, select "Anthropic Console" option
# Complete the OAuth process
# Requires active billing at console.anthropic.com
```

**Verify your setup:**
```bash
# Check if authentication worked
claude doctor

# This will verify your installation and authentication
```

## Phase 2: Project Structure Setup

### 2.1 Create Project Directory

```bash
# Create main project directory
mkdir playwright-automation-framework
cd playwright-automation-framework

# Initialize npm project
npm init -y

# Create project structure
mkdir -p {tests,pages,utils,config,docker,reports,fixtures}
```

### 2.2 Project Structure Overview

```
playwright-automation-framework/
├── tests/
│   ├── api/
│   ├── e2e/
│   └── integration/
├── pages/
├── utils/
├── config/
├── docker/
│   ├── test-env/
│   └── compose/
├── reports/
├── fixtures/
├── package.json
├── playwright.config.js
├── docker-compose.yml
└── .claudeignore
```

## Phase 3: Playwright Installation & Configuration

### 3.1 Install Playwright and Dependencies

```bash
# Install Playwright
npm install --save-dev @playwright/test
npm install --save-dev playwright

# Install additional utilities
npm install --save-dev dotenv
npm install --save-dev allure-playwright
npm install --save-dev cross-env

# Install Playwright browsers
npx playwright install
```

### 3.2 Create Playwright Configuration

```javascript
// playwright.config.js
import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';

dotenv.config();

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html'],
    ['json', { outputFile: 'reports/test-results.json' }],
    ['allure-playwright']
  ],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],
  webServer: {
    command: 'docker-compose up test-app',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

## Phase 4: Docker Environment Setup

### 4.1 Create Docker Compose Configuration

```yaml
# docker-compose.yml
version: '3.8'

services:
  test-app:
    build:
      context: ./docker/test-env
      dockerfile: Dockerfile.app
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=test
      - DATABASE_URL=postgresql://test:test@postgres:5432/testdb
    depends_on:
      - postgres
      - redis
    networks:
      - test-network

  postgres:
    image: postgres:15
    environment:
      - POSTGRES_USER=test
      - POSTGRES_PASSWORD=test
      - POSTGRES_DB=testdb
    ports:
      - "5432:5432"
    volumes:
      - postgres-data:/var/lib/postgresql/data
    networks:
      - test-network

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    networks:
      - test-network

  playwright-runner:
    build:
      context: .
      dockerfile: docker/Dockerfile.playwright
    volumes:
      - ./tests:/app/tests
      - ./reports:/app/reports
      - ./config:/app/config
    environment:
      - BASE_URL=http://test-app:3000
    depends_on:
      - test-app
    networks:
      - test-network

volumes:
  postgres-data:

networks:
  test-network:
    driver: bridge
```

### 4.2 Create Application Docker Image

```dockerfile
# docker/test-env/Dockerfile.app
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY . .

# Expose port
EXPOSE 3000

# Start application
CMD ["npm", "start"]
```

### 4.3 Create Playwright Docker Image

```dockerfile
# docker/Dockerfile.playwright
FROM mcr.microsoft.com/playwright:v1.40.0-focal

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy test files
COPY . .

# Install browsers (already included in base image)
# RUN npx playwright install

# Run tests
CMD ["npx", "playwright", "test"]
```

## Phase 5: VS Code Integration

### 5.1 Create VS Code Project Configuration

1. **Open VS Code**
2. **Open Project**: File → Open Folder → Select your project directory
3. **Install Extensions**:
   - Playwright Test for VSCode
   - Docker
   - Claude Code (if available)
   - JavaScript/TypeScript support (built-in)

### 5.2 Configure VS Code Settings

**VS Code Settings (.vscode/settings.json):**
```json
{
  "playwright.reuseBrowser": true,
  "playwright.showTrace": true,
  "files.associations": {
    "*.spec.js": "javascript"
  },
  "terminal.integrated.defaultProfile.windows": "PowerShell",
  "javascript.preferences.includePackageJsonAutoImports": "auto"
}
```

**VS Code Launch Configuration (.vscode/launch.json):**
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Playwright Tests",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/playwright",
      "args": ["test", "--debug"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    }
  ]
}
```

### 5.3 Add NPM Scripts

```json
{
  "scripts": {
    "test": "playwright test",
    "test:headed": "playwright test --headed",
    "test:debug": "playwright test --debug",
    "test:docker": "docker-compose run playwright-runner",
    "test:report": "playwright show-report",
    "docker:up": "docker-compose up -d",
    "docker:down": "docker-compose down",
    "claude:test": "claude-code test generate",
    "claude:page": "claude-code page generate"
  }
}
```

## Phase 6: Claude Code Integration

### 6.1 Create Claude Code Configuration

```json
// .claude-code.json
{
  "version": "1.0",
  "project": {
    "name": "Playwright Automation Framework",
    "type": "test-automation",
    "language": "javascript",
    "framework": "playwright"
  },
  "ai": {
    "model": "claude-sonnet-4-20250514",
    "temperature": 0.1,
    "max_tokens": 4000
  },
  "test": {
    "framework": "playwright",
    "testDir": "./tests",
    "pageObjectDir": "./pages",
    "utilsDir": "./utils",
    "configDir": "./config"
  },
  "generation": {
    "includeComments": true,
    "includeTypeScript": false,
    "includeBestPractices": true
  }
}
```

### 6.2 Create Claude Ignore File

```
# .claudeignore
node_modules/
reports/
test-results/
playwright-report/
.git/
*.log
docker/
.env.local
```

### 6.3 Claude Code Commands Setup

```bash
# Generate test files with Claude
claude "generate test for login flow using playwright"

# Navigate to project and start Claude Code
cd your-project
claude

# Inside Claude Code session, you can ask for:
# - "Generate page object model for login page"
# - "Create API test for authentication endpoint"  
# - "Generate test data fixtures"
# - "Review and optimize existing tests"
```

## Phase 7: Page Object Model Setup

### 7.1 Base Page Class

```javascript
// pages/BasePage.js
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
    await this.page.screenshot({ path: `reports/screenshots/${name}.png` });
  }
}
```

### 7.2 Example Page Object

```javascript
// pages/LoginPage.js
import { BasePage } from './BasePage.js';

export class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.emailInput = '[data-testid="email"]';
    this.passwordInput = '[data-testid="password"]';
    this.loginButton = '[data-testid="login-button"]';
    this.errorMessage = '[data-testid="error-message"]';
  }

  async login(email, password) {
    await this.fill(this.emailInput, email);
    await this.fill(this.passwordInput, password);
    await this.click(this.loginButton);
  }

  async getErrorMessage() {
    return await this.getText(this.errorMessage);
  }
}
```

## Phase 8: Test Structure

### 8.1 Example E2E Test

```javascript
// tests/e2e/login.spec.js
import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage.js';

test.describe('Login Flow', () => {
  let loginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto('/login');
  });

  test('should login with valid credentials', async () => {
    await loginPage.login('test@example.com', 'password123');
    await expect(page).toHaveURL('/dashboard');
  });

  test('should show error with invalid credentials', async () => {
    await loginPage.login('invalid@example.com', 'wrongpassword');
    const error = await loginPage.getErrorMessage();
    expect(error).toContain('Invalid credentials');
  });
});
```

### 8.2 API Test Example

```javascript
// tests/api/auth.spec.js
import { test, expect } from '@playwright/test';

test.describe('Authentication API', () => {
  test('should authenticate user', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: {
        email: 'test@example.com',
        password: 'password123'
      }
    });

    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data).toHaveProperty('token');
  });
});
```

## Phase 9: Utility Functions

### 9.1 Test Data Utilities

```javascript
// utils/testData.js
export const generateTestUser = () => ({
  email: `test-${Date.now()}@example.com`,
  password: 'TestPassword123!',
  firstName: 'Test',
  lastName: 'User'
});

export const loadFixture = async (filename) => {
  const fs = await import('fs/promises');
  const path = await import('path');
  const data = await fs.readFile(
    path.resolve('fixtures', filename), 
    'utf8'
  );
  return JSON.parse(data);
};
```

### 9.2 Docker Utilities

```javascript
// utils/dockerUtils.js
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export class DockerUtils {
  static async startEnvironment() {
    await execAsync('docker-compose up -d');
    await this.waitForService('test-app', 3000);
  }

  static async stopEnvironment() {
    await execAsync('docker-compose down');
  }

  static async waitForService(serviceName, port, timeout = 30000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try {
        await execAsync(`docker-compose exec ${serviceName} curl -f http://localhost:${port}/health`);
        return true;
      } catch (error) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    throw new Error(`Service ${serviceName} did not start within ${timeout}ms`);
  }
}
```

## Phase 10: Claude Code Workflow Integration

### 10.1 Generate Tests with Claude

```bash
# Generate comprehensive test suite
claude-code generate test-suite \
  --feature "user-registration" \
  --include-api \
  --include-e2e \
  --include-edge-cases

# Generate page objects from existing tests
claude-code analyze tests/ --generate-pages

# Optimize existing test suite
claude-code optimize tests/ --suggestions
```

### 10.2 VS Code Integration Commands

Create VS Code tasks for Claude integration in `.vscode/tasks.json`:
```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Claude Generate Test",
      "type": "shell",
      "command": "claude",
      "args": ["generate playwright test for ${input:testPrompt}"],
      "group": "build",
      "presentation": {
        "echo": true,
        "reveal": "always",
        "focus": false,
        "panel": "shared"
      }
    },
    {
      "label": "Claude Review Code",
      "type": "shell",
      "command": "claude",
      "args": ["review this file: ${file}"],
      "group": "build"
    }
  ],
  "inputs": [
    {
      "id": "testPrompt",
      "description": "What test do you want to generate?",
      "default": "login flow",
      "type": "promptString"
    }
  ]
}
```

**Claude Generate Test:**
- Program: `claude`
- Arguments: `"generate playwright test for $Prompt$"`
- Working Directory: `$ProjectFileDir# Complete Test Automation Framework Setup with Claude Code, VS Code, Playwright & Docker

## Prerequisites

- VS Code
- Docker Desktop
- Node.js (v18+)
- Git
- Claude Code CLI tool

## Phase 1: Claude Code Setup

### 1.1 Install Claude Code CLI

**Method 1: Native Installer (Recommended)**
```bash
# For macOS/Linux
curl -fsSL https://claude.ai/install.sh | bash

# For Windows (PowerShell)
irm https://claude.ai/install.ps1 | iex

# Verify installation
claude --version
```

**Method 2: NPM Installation**
```bash
# Install Claude Code globally via npm
npm install -g @anthropic-ai/claude-code

# Verify installation
claude --version
```

**Method 3: Local Project Installation**
```bash
# Install locally in your project
npm install --save-dev @anthropic-ai/claude-code

# Run via npx
npx claude --version
```

### 1.2 Authenticate Claude Code

After installation, you need to authenticate. You have two options:

**Option A: Claude Pro/Max Subscription**
```bash
# Start Claude Code and authenticate with your Claude account
claude

# When prompted, log in with your Claude.ai credentials
# This works if you have a Pro or Max subscription
```

**Option B: Anthropic Console (API)**
```bash
# If using Anthropic Console/API
claude

# When prompted, select "Anthropic Console" option
# Complete the OAuth process
# Requires active billing at console.anthropic.com
```

**Verify your setup:**
```bash
# Check if authentication worked
claude doctor

# This will verify your installation and authentication
```

## Phase 2: Project Structure Setup

### 2.1 Create Project Directory

```bash
# Create main project directory
mkdir playwright-automation-framework
cd playwright-automation-framework

# Initialize npm project
npm init -y

# Create project structure
mkdir -p {tests,pages,utils,config,docker,reports,fixtures}
```

### 2.2 Project Structure Overview

```
playwright-automation-framework/
├── tests/
│   ├── api/
│   ├── e2e/
│   └── integration/
├── pages/
├── utils/
├── config/
├── docker/
│   ├── test-env/
│   └── compose/
├── reports/
├── fixtures/
├── package.json
├── playwright.config.js
├── docker-compose.yml
└── .claudeignore
```

## Phase 3: Playwright Installation & Configuration

### 3.1 Install Playwright and Dependencies

```bash
# Install Playwright
npm install --save-dev @playwright/test
npm install --save-dev playwright

# Install additional utilities
npm install --save-dev dotenv
npm install --save-dev allure-playwright
npm install --save-dev cross-env

# Install Playwright browsers
npx playwright install
```

### 3.2 Create Playwright Configuration

```javascript
// playwright.config.js
import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';

dotenv.config();

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html'],
    ['json', { outputFile: 'reports/test-results.json' }],
    ['allure-playwright']
  ],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],
  webServer: {
    command: 'docker-compose up test-app',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

## Phase 4: Docker Environment Setup

### 4.1 Create Docker Compose Configuration

```yaml
# docker-compose.yml
version: '3.8'

services:
  test-app:
    build:
      context: ./docker/test-env
      dockerfile: Dockerfile.app
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=test
      - DATABASE_URL=postgresql://test:test@postgres:5432/testdb
    depends_on:
      - postgres
      - redis
    networks:
      - test-network

  postgres:
    image: postgres:15
    environment:
      - POSTGRES_USER=test
      - POSTGRES_PASSWORD=test
      - POSTGRES_DB=testdb
    ports:
      - "5432:5432"
    volumes:
      - postgres-data:/var/lib/postgresql/data
    networks:
      - test-network

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    networks:
      - test-network

  playwright-runner:
    build:
      context: .
      dockerfile: docker/Dockerfile.playwright
    volumes:
      - ./tests:/app/tests
      - ./reports:/app/reports
      - ./config:/app/config
    environment:
      - BASE_URL=http://test-app:3000
    depends_on:
      - test-app
    networks:
      - test-network

volumes:
  postgres-data:

networks:
  test-network:
    driver: bridge
```

### 4.2 Create Application Docker Image

```dockerfile
# docker/test-env/Dockerfile.app
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY . .

# Expose port
EXPOSE 3000

# Start application
CMD ["npm", "start"]
```

### 4.3 Create Playwright Docker Image

```dockerfile
# docker/Dockerfile.playwright
FROM mcr.microsoft.com/playwright:v1.40.0-focal

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy test files
COPY . .

# Install browsers (already included in base image)
# RUN npx playwright install

# Run tests
CMD ["npx", "playwright", "test"]
```

## Phase 5: VS Code Integration

### 5.1 Create VS Code Project Configuration

1. **Open VS Code**
2. **Open Project**: File → Open Folder → Select your project directory
3. **Install Extensions**:
   - Playwright Test for VSCode
   - Docker
   - Claude Code (if available)
   - JavaScript/TypeScript support (built-in)

### 5.2 Configure VS Code Settings

**VS Code Settings (.vscode/settings.json):**
```json
{
  "playwright.reuseBrowser": true,
  "playwright.showTrace": true,
  "files.associations": {
    "*.spec.js": "javascript"
  },
  "terminal.integrated.defaultProfile.windows": "PowerShell",
  "javascript.preferences.includePackageJsonAutoImports": "auto"
}
```

**VS Code Launch Configuration (.vscode/launch.json):**
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Playwright Tests",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/playwright",
      "args": ["test", "--debug"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    }
  ]
}
```

### 5.3 Add NPM Scripts

```json
{
  "scripts": {
    "test": "playwright test",
    "test:headed": "playwright test --headed",
    "test:debug": "playwright test --debug",
    "test:docker": "docker-compose run playwright-runner",
    "test:report": "playwright show-report",
    "docker:up": "docker-compose up -d",
    "docker:down": "docker-compose down",
    "claude:test": "claude-code test generate",
    "claude:page": "claude-code page generate"
  }
}
```

## Phase 6: Claude Code Integration

### 6.1 Create Claude Code Configuration

```json
// .claude-code.json
{
  "version": "1.0",
  "project": {
    "name": "Playwright Automation Framework",
    "type": "test-automation",
    "language": "javascript",
    "framework": "playwright"
  },
  "ai": {
    "model": "claude-sonnet-4-20250514",
    "temperature": 0.1,
    "max_tokens": 4000
  },
  "test": {
    "framework": "playwright",
    "testDir": "./tests",
    "pageObjectDir": "./pages",
    "utilsDir": "./utils",
    "configDir": "./config"
  },
  "generation": {
    "includeComments": true,
    "includeTypeScript": false,
    "includeBestPractices": true
  }
}
```

### 6.2 Create Claude Ignore File

```
# .claudeignore
node_modules/
reports/
test-results/
playwright-report/
.git/
*.log
docker/
.env.local
```

### 6.3 Claude Code Commands Setup

```bash
# Generate test files with Claude
claude "generate test for login flow using playwright"

# Navigate to project and start Claude Code
cd your-project
claude

# Inside Claude Code session, you can ask for:
# - "Generate page object model for login page"
# - "Create API test for authentication endpoint"  
# - "Generate test data fixtures"
# - "Review and optimize existing tests"
```

## Phase 7: Page Object Model Setup

### 7.1 Base Page Class

```javascript
// pages/BasePage.js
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
    await this.page.screenshot({ path: `reports/screenshots/${name}.png` });
  }
}
```

### 7.2 Example Page Object

```javascript
// pages/LoginPage.js
import { BasePage } from './BasePage.js';

export class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.emailInput = '[data-testid="email"]';
    this.passwordInput = '[data-testid="password"]';
    this.loginButton = '[data-testid="login-button"]';
    this.errorMessage = '[data-testid="error-message"]';
  }

  async login(email, password) {
    await this.fill(this.emailInput, email);
    await this.fill(this.passwordInput, password);
    await this.click(this.loginButton);
  }

  async getErrorMessage() {
    return await this.getText(this.errorMessage);
  }
}
```

## Phase 8: Test Structure

### 8.1 Example E2E Test

```javascript
// tests/e2e/login.spec.js
import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage.js';

test.describe('Login Flow', () => {
  let loginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto('/login');
  });

  test('should login with valid credentials', async () => {
    await loginPage.login('test@example.com', 'password123');
    await expect(page).toHaveURL('/dashboard');
  });

  test('should show error with invalid credentials', async () => {
    await loginPage.login('invalid@example.com', 'wrongpassword');
    const error = await loginPage.getErrorMessage();
    expect(error).toContain('Invalid credentials');
  });
});
```

### 8.2 API Test Example

```javascript
// tests/api/auth.spec.js
import { test, expect } from '@playwright/test';

test.describe('Authentication API', () => {
  test('should authenticate user', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: {
        email: 'test@example.com',
        password: 'password123'
      }
    });

    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data).toHaveProperty('token');
  });
});
```

## Phase 9: Utility Functions

### 9.1 Test Data Utilities

```javascript
// utils/testData.js
export const generateTestUser = () => ({
  email: `test-${Date.now()}@example.com`,
  password: 'TestPassword123!',
  firstName: 'Test',
  lastName: 'User'
});

export const loadFixture = async (filename) => {
  const fs = await import('fs/promises');
  const path = await import('path');
  const data = await fs.readFile(
    path.resolve('fixtures', filename), 
    'utf8'
  );
  return JSON.parse(data);
};
```

### 9.2 Docker Utilities

```javascript
// utils/dockerUtils.js
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export class DockerUtils {
  static async startEnvironment() {
    await execAsync('docker-compose up -d');
    await this.waitForService('test-app', 3000);
  }

  static async stopEnvironment() {
    await execAsync('docker-compose down');
  }

  static async waitForService(serviceName, port, timeout = 30000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try {
        await execAsync(`docker-compose exec ${serviceName} curl -f http://localhost:${port}/health`);
        return true;
      } catch (error) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    throw new Error(`Service ${serviceName} did not start within ${timeout}ms`);
  }
}
```

## Phase 10: Claude Code Workflow Integration

### 10.1 Generate Tests with Claude

```bash
# Generate comprehensive test suite
claude-code generate test-suite \
  --feature "user-registration" \
  --include-api \
  --include-e2e \
  --include-edge-cases

# Generate page objects from existing tests
claude-code analyze tests/ --generate-pages

# Optimize existing test suite
claude-code optimize tests/ --suggestions
```

### 10.2 VS Code Integration Commands

Create VS Code tasks for Claude integration in `.vscode/tasks.json`:
```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Claude Generate Test",
      "type": "shell",
      "command": "claude",
      "args": ["generate playwright test for ${input:testPrompt}"],
      "group": "build",
      "presentation": {
        "echo": true,
        "reveal": "always",
        "focus": false,
        "panel": "shared"
      }
    },
    {
      "label": "Claude Review Code",
      "type": "shell",
      "command": "claude",
      "args": ["review this file: ${file}"],
      "group": "build"
    }
  ],
  "inputs": [
    {
      "id": "testPrompt",
      "description": "What test do you want to generate?",
      "default": "login flow",
      "type": "promptString"
    }
  ]
}
```



**Claude Review Code:**
- Program: `claude`  
- Arguments: `"review this file: $FilePath$"`
- Working Directory: `$ProjectFileDir# Complete Test Automation Framework Setup with Claude Code, VS Code, Playwright & Docker

## Prerequisites

- VS Code
- Docker Desktop
- Node.js (v18+)
- Git
- Claude Code CLI tool

## Phase 1: Claude Code Setup

### 1.1 Install Claude Code CLI

**Method 1: Native Installer (Recommended)**
```bash
# For macOS/Linux
curl -fsSL https://claude.ai/install.sh | bash

# For Windows (PowerShell)
irm https://claude.ai/install.ps1 | iex

# Verify installation
claude --version
```

**Method 2: NPM Installation**
```bash
# Install Claude Code globally via npm
npm install -g @anthropic-ai/claude-code

# Verify installation
claude --version
```

**Method 3: Local Project Installation**
```bash
# Install locally in your project
npm install --save-dev @anthropic-ai/claude-code

# Run via npx
npx claude --version
```

### 1.2 Authenticate Claude Code

After installation, you need to authenticate. You have two options:

**Option A: Claude Pro/Max Subscription**
```bash
# Start Claude Code and authenticate with your Claude account
claude

# When prompted, log in with your Claude.ai credentials
# This works if you have a Pro or Max subscription
```

**Option B: Anthropic Console (API)**
```bash
# If using Anthropic Console/API
claude

# When prompted, select "Anthropic Console" option
# Complete the OAuth process
# Requires active billing at console.anthropic.com
```

**Verify your setup:**
```bash
# Check if authentication worked
claude doctor

# This will verify your installation and authentication
```

## Phase 2: Project Structure Setup

### 2.1 Create Project Directory

```bash
# Create main project directory
mkdir playwright-automation-framework
cd playwright-automation-framework

# Initialize npm project
npm init -y

# Create project structure
mkdir -p {tests,pages,utils,config,docker,reports,fixtures}
```

### 2.2 Project Structure Overview

```
playwright-automation-framework/
├── tests/
│   ├── api/
│   ├── e2e/
│   └── integration/
├── pages/
├── utils/
├── config/
├── docker/
│   ├── test-env/
│   └── compose/
├── reports/
├── fixtures/
├── package.json
├── playwright.config.js
├── docker-compose.yml
└── .claudeignore
```

## Phase 3: Playwright Installation & Configuration

### 3.1 Install Playwright and Dependencies

```bash
# Install Playwright
npm install --save-dev @playwright/test
npm install --save-dev playwright

# Install additional utilities
npm install --save-dev dotenv
npm install --save-dev allure-playwright
npm install --save-dev cross-env

# Install Playwright browsers
npx playwright install
```

### 3.2 Create Playwright Configuration

```javascript
// playwright.config.js
import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';

dotenv.config();

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [
    ['html'],
    ['json', { outputFile: 'reports/test-results.json' }],
    ['allure-playwright']
  ],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],
  webServer: {
    command: 'docker-compose up test-app',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
  },
});
```

## Phase 4: Docker Environment Setup

### 4.1 Create Docker Compose Configuration

```yaml
# docker-compose.yml
version: '3.8'

services:
  test-app:
    build:
      context: ./docker/test-env
      dockerfile: Dockerfile.app
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=test
      - DATABASE_URL=postgresql://test:test@postgres:5432/testdb
    depends_on:
      - postgres
      - redis
    networks:
      - test-network

  postgres:
    image: postgres:15
    environment:
      - POSTGRES_USER=test
      - POSTGRES_PASSWORD=test
      - POSTGRES_DB=testdb
    ports:
      - "5432:5432"
    volumes:
      - postgres-data:/var/lib/postgresql/data
    networks:
      - test-network

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    networks:
      - test-network

  playwright-runner:
    build:
      context: .
      dockerfile: docker/Dockerfile.playwright
    volumes:
      - ./tests:/app/tests
      - ./reports:/app/reports
      - ./config:/app/config
    environment:
      - BASE_URL=http://test-app:3000
    depends_on:
      - test-app
    networks:
      - test-network

volumes:
  postgres-data:

networks:
  test-network:
    driver: bridge
```

### 4.2 Create Application Docker Image

```dockerfile
# docker/test-env/Dockerfile.app
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy application code
COPY . .

# Expose port
EXPOSE 3000

# Start application
CMD ["npm", "start"]
```

### 4.3 Create Playwright Docker Image

```dockerfile
# docker/Dockerfile.playwright
FROM mcr.microsoft.com/playwright:v1.40.0-focal

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy test files
COPY . .

# Install browsers (already included in base image)
# RUN npx playwright install

# Run tests
CMD ["npx", "playwright", "test"]
```

## Phase 5: VS Code Integration

### 5.1 Create VS Code Project Configuration

1. **Open VS Code**
2. **Open Project**: File → Open Folder → Select your project directory
3. **Install Extensions**:
   - Playwright Test for VSCode
   - Docker
   - Claude Code (if available)
   - JavaScript/TypeScript support (built-in)

### 5.2 Configure VS Code Settings

**VS Code Settings (.vscode/settings.json):**
```json
{
  "playwright.reuseBrowser": true,
  "playwright.showTrace": true,
  "files.associations": {
    "*.spec.js": "javascript"
  },
  "terminal.integrated.defaultProfile.windows": "PowerShell",
  "javascript.preferences.includePackageJsonAutoImports": "auto"
}
```

**VS Code Launch Configuration (.vscode/launch.json):**
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Debug Playwright Tests",
      "type": "node",
      "request": "launch",
      "program": "${workspaceFolder}/node_modules/.bin/playwright",
      "args": ["test", "--debug"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    }
  ]
}
```

### 5.3 Add NPM Scripts

```json
{
  "scripts": {
    "test": "playwright test",
    "test:headed": "playwright test --headed",
    "test:debug": "playwright test --debug",
    "test:docker": "docker-compose run playwright-runner",
    "test:report": "playwright show-report",
    "docker:up": "docker-compose up -d",
    "docker:down": "docker-compose down",
    "claude:test": "claude-code test generate",
    "claude:page": "claude-code page generate"
  }
}
```

## Phase 6: Claude Code Integration

### 6.1 Create Claude Code Configuration

```json
// .claude-code.json
{
  "version": "1.0",
  "project": {
    "name": "Playwright Automation Framework",
    "type": "test-automation",
    "language": "javascript",
    "framework": "playwright"
  },
  "ai": {
    "model": "claude-sonnet-4-20250514",
    "temperature": 0.1,
    "max_tokens": 4000
  },
  "test": {
    "framework": "playwright",
    "testDir": "./tests",
    "pageObjectDir": "./pages",
    "utilsDir": "./utils",
    "configDir": "./config"
  },
  "generation": {
    "includeComments": true,
    "includeTypeScript": false,
    "includeBestPractices": true
  }
}
```

### 6.2 Create Claude Ignore File

```
# .claudeignore
node_modules/
reports/
test-results/
playwright-report/
.git/
*.log
docker/
.env.local
```

### 6.3 Claude Code Commands Setup

```bash
# Generate test files with Claude
claude "generate test for login flow using playwright"

# Navigate to project and start Claude Code
cd your-project
claude

# Inside Claude Code session, you can ask for:
# - "Generate page object model for login page"
# - "Create API test for authentication endpoint"  
# - "Generate test data fixtures"
# - "Review and optimize existing tests"
```

## Phase 7: Page Object Model Setup

### 7.1 Base Page Class

```javascript
// pages/BasePage.js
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
    await this.page.screenshot({ path: `reports/screenshots/${name}.png` });
  }
}
```

### 7.2 Example Page Object

```javascript
// pages/LoginPage.js
import { BasePage } from './BasePage.js';

export class LoginPage extends BasePage {
  constructor(page) {
    super(page);
    this.emailInput = '[data-testid="email"]';
    this.passwordInput = '[data-testid="password"]';
    this.loginButton = '[data-testid="login-button"]';
    this.errorMessage = '[data-testid="error-message"]';
  }

  async login(email, password) {
    await this.fill(this.emailInput, email);
    await this.fill(this.passwordInput, password);
    await this.click(this.loginButton);
  }

  async getErrorMessage() {
    return await this.getText(this.errorMessage);
  }
}
```

## Phase 8: Test Structure

### 8.1 Example E2E Test

```javascript
// tests/e2e/login.spec.js
import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages/LoginPage.js';

test.describe('Login Flow', () => {
  let loginPage;

  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto('/login');
  });

  test('should login with valid credentials', async () => {
    await loginPage.login('test@example.com', 'password123');
    await expect(page).toHaveURL('/dashboard');
  });

  test('should show error with invalid credentials', async () => {
    await loginPage.login('invalid@example.com', 'wrongpassword');
    const error = await loginPage.getErrorMessage();
    expect(error).toContain('Invalid credentials');
  });
});
```

### 8.2 API Test Example

```javascript
// tests/api/auth.spec.js
import { test, expect } from '@playwright/test';

test.describe('Authentication API', () => {
  test('should authenticate user', async ({ request }) => {
    const response = await request.post('/api/auth/login', {
      data: {
        email: 'test@example.com',
        password: 'password123'
      }
    });

    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data).toHaveProperty('token');
  });
});
```

## Phase 9: Utility Functions

### 9.1 Test Data Utilities

```javascript
// utils/testData.js
export const generateTestUser = () => ({
  email: `test-${Date.now()}@example.com`,
  password: 'TestPassword123!',
  firstName: 'Test',
  lastName: 'User'
});

export const loadFixture = async (filename) => {
  const fs = await import('fs/promises');
  const path = await import('path');
  const data = await fs.readFile(
    path.resolve('fixtures', filename), 
    'utf8'
  );
  return JSON.parse(data);
};
```

### 9.2 Docker Utilities

```javascript
// utils/dockerUtils.js
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export class DockerUtils {
  static async startEnvironment() {
    await execAsync('docker-compose up -d');
    await this.waitForService('test-app', 3000);
  }

  static async stopEnvironment() {
    await execAsync('docker-compose down');
  }

  static async waitForService(serviceName, port, timeout = 30000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try {
        await execAsync(`docker-compose exec ${serviceName} curl -f http://localhost:${port}/health`);
        return true;
      } catch (error) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    throw new Error(`Service ${serviceName} did not start within ${timeout}ms`);
  }
}
```

## Phase 10: Claude Code Workflow Integration

### 10.1 Generate Tests with Claude

```bash
# Generate comprehensive test suite
claude-code generate test-suite \
  --feature "user-registration" \
  --include-api \
  --include-e2e \
  --include-edge-cases

# Generate page objects from existing tests
claude-code analyze tests/ --generate-pages

# Optimize existing test suite
claude-code optimize tests/ --suggestions
```

### 10.2 VS Code Integration Commands

Create VS Code tasks for Claude integration in `.vscode/tasks.json`:
```json
{
  "version": "2.0.0",
  "tasks": [
    {
      "label": "Claude Generate Test",
      "type": "shell",
      "command": "claude",
      "args": ["generate playwright test for ${input:testPrompt}"],
      "group": "build",
      "presentation": {
        "echo": true,
        "reveal": "always",
        "focus": false,
        "panel": "shared"
      }
    },
    {
      "label": "Claude Review Code",
      "type": "shell",
      "command": "claude",
      "args": ["review this file: ${file}"],
      "group": "build"
    }
  ],
  "inputs": [
    {
      "id": "testPrompt",
      "description": "What test do you want to generate?",
      "default": "login flow",
      "type": "promptString"
    }
  ]
}
```



## Phase 11: CI/CD Integration

### 11.1 GitHub Actions Workflow

```yaml
# .github/workflows/playwright.yml
name: Playwright Tests

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    timeout-minutes: 60
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v4
    
    - uses: actions/setup-node@v4
      with:
        node-version: 18
        
    - name: Install dependencies
      run: npm ci
      
    - name: Start test environment
      run: docker-compose up -d
      
    - name: Run Playwright tests
      run: npm run test
      
    - uses: actions/upload-artifact@v4
      if: always()
      with:
        name: playwright-report
        path: playwright-report/
        retention-days: 30
```

## Phase 12: Execution Commands

### 12.1 Development Workflow

```bash
# 1. Start development environment
npm run docker:up

# 2. Run tests in different modes
npm run test                    # Headless
npm run test:headed            # With browser UI
npm run test:debug             # Debug mode

# 3. Run specific test suites
npx playwright test tests/e2e/  # E2E tests only
npx playwright test tests/api/  # API tests only

# 4. Generate new tests with Claude
claude-code generate test --interactive

# 5. Review and optimize
claude-code review tests/ --output reports/review.md
```

### 12.2 Docker-based Testing

```bash
# Run tests in Docker containers
npm run test:docker

# Scale testing with multiple containers
docker-compose up --scale playwright-runner=3

# Clean up
npm run docker:down
```

## Usage Summary

1. **Setup**: Follow phases 1-6 for initial setup
2. **Development**: Use VS Code for coding, Claude Code for AI assistance
3. **Testing**: Run tests locally or in Docker containers
4. **Maintenance**: Use Claude Code to generate and optimize tests
5. **CI/CD**: Automated testing with GitHub Actions

This framework provides a complete, scalable solution for test automation with AI-powered test generation and maintenance capabilities.