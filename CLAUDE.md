# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

#Standard Workflow
1.First think through the problem, read the codebase for relevant files, and write a plan to todo.md.
2.The plan should have a list of todo items that you can check off as you complete them
3.Before you begin working, check in with me and I will verify the plan.
4.Then, begin working on the todo items, marking them as complete as you go.
5.Please every step of the way just give me a high level explanation of what changes you made
6.Make every task and code change you do as simple as possible. We want to avoid making any massive or complex changes. Every change should impact as little code as possible. Everything is about simplicity.
7.Finally, add a review section to the todo.md file with a summary of the changes you made and any other relevant information.

## Core Commands

### Testing Commands

```bash
# Run all Playwright tests
npm test

# Run tests with specific browser
npm test -- --project=chromium
npm test -- --project=firefox
npm test -- --project=webkit

# Run tests with UI mode for debugging
npm run test:ui

# Run tests in headed mode (see browser)
npm run test:headed

# Run only API tests
npm run test:api

# Run only E2E tests
npm run test:e2e

# Run a single test file
npx playwright test tests/e2e/login.spec.js

# Run tests matching a pattern
npx playwright test --grep "should login"

# Debug a specific test
npm run test:debug tests/e2e/login.spec.js
```

### Postman/Newman Commands

```bash
# Run Postman collection with development environment
npm run test:postman

# Run with specific environment
npm run test:postman:dev   # Development
npm run test:postman:test  # Testing

# Run all Postman collections
npm run test:postman:all
```

### Docker Commands

```bash
# Start Docker environment
npm run docker:up
docker-compose up -d

# Run tests in Docker
npm run test:docker        # Playwright in Docker
npm run test:postman:docker # Newman in Docker

# View Docker logs
npm run docker:logs

# Clean up Docker environment
npm run docker:down
npm run docker:clean
```

### Jira Integration Commands

```bash
# Create bug from test failure
npm run jira:create:bug

# Create test execution report
npm run jira:create:test-execution

# Update issue status
npm run jira:update:status

# Run automated workflow for test failures
npm run jira:workflow:auto

# Link test reports to Jira
npm run jira:link:test-reports
```

### Lint and Format

```bash
# Run ESLint
npm run lint

# Format code with Prettier
npm run format

# Clean test results and reports
npm run clean
npm run clean:all  # Also cleans Docker
```

## Architecture Overview

### Test Framework Structure

This is a comprehensive test automation framework integrating Playwright, Postman/Newman, and Jira for Windows environments.

**Key Components:**

- **Playwright Tests**: E2E and API testing with multiple browser support
- **Page Object Model**: Base page class with common utilities in `pages/`
- **Postman Integration**: API testing via Newman with environment management
- **Jira Integration**: Automated bug creation and test execution reporting
- **Docker Support**: Containerized test execution environment
- **CI/CD Pipelines**: Azure DevOps and GitHub Actions workflows

### Directory Structure

- `tests/` - Test specifications
  - `api/` - API test specs using Playwright's request context
  - `e2e/` - End-to-end UI test specs
  - `integration/` - Integration test specs
- `pages/` - Page Object Model classes
  - `BasePage.js` - Base class with common page utilities
  - Individual page classes extend BasePage
- `utils/` - Utility modules
  - `jiraUtils.js` - Comprehensive Jira integration
  - `postmanUtils.js` - Newman runner utilities
  - `dockerUtils.js` - Docker environment helpers
  - `testData.js` - Test data management
- `collections/` - Postman collections (JSON format)
- `environments/` - Postman environment configurations
- `jira/` - Jira templates and workflows
- `docker/` - Docker configurations and test environment

### Configuration Files

- `playwright.config.js` - Main Playwright configuration with browser projects
- `config/jira.config.json` - Jira integration settings
- `.env` - Environment variables (BASE_URL, JIRA credentials)
- `docker-compose.yml` - Docker services configuration

### Test Execution Flow

1. Tests use Page Object Model for UI interactions
2. API tests use Playwright's request context or Newman for Postman collections
3. Test failures automatically create Jira bugs with screenshots/videos
4. Test execution reports are generated and linked to Jira
5. Docker environment provides isolated test execution

### CI/CD Integration

- **Azure Pipelines** (`azure-pipelines.yml`): Windows-optimized pipeline with matrix strategy for browsers
- **GitHub Actions** (`.github/workflows/complete-testing.yml`): Parallel browser testing with artifact uploads
- Both pipelines include Jira integration for automated reporting

### Key Environment Variables

Required in `.env` file:

- `BASE_URL` - Application under test URL
- `JIRA_HOST` - Jira instance hostname
- `JIRA_USERNAME` - Jira username
- `JIRA_API_TOKEN` - Jira API token
- `JIRA_PROJECT_KEY` - Jira project key
- `NODE_ENV` - Environment (test/development/production)

### Reporting

- **Playwright HTML Report**: `playwright-report/index.html`
- **Allure Reports**: Configured via `allure-playwright` reporter
- **JSON Results**: `reports/test-results.json`
- **Postman Reports**: `reports/postman/newman-report.html`
- **Jira Reports**: Automatic test execution reports in Jira

### Windows-Specific Considerations

- All paths use Windows path resolution (`path.resolve()`)
- PowerShell scripts for Windows setup (`scripts/windows-setup.ps1`)
- Docker Compose uses explicit volume bindings for Windows compatibility
- CI/CD pipelines use Windows runners with PowerShell tasks

### Test Data Management

- Test data is managed via `utils/testData.js`
- Environment-specific data in Postman environment files
- Credentials and sensitive data via environment variables

### Jira Workflow Automation

The framework includes sophisticated Jira integration:

- Automatic bug creation from test failures with attachments
- Test execution reports with comprehensive metrics
- Issue status updates based on test results
- Bulk updates for related issues
- JQL search capabilities for issue management

### Docker Environment

Docker Compose orchestrates:

- `test-app`: Application under test
- `postgres`: Database service
- `redis`: Cache service
- `playwright-runner`: Containerized Playwright tests
- `newman-runner`: Containerized Postman tests

All services are connected via `test-network` bridge network.
