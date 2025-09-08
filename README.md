# Awards & Grants Automation Testing Framework

A comprehensive test automation framework for the Awards and Grants application, integrating Playwright for E2E/API testing, Postman/Newman for API testing, and Jira for issue tracking and test management.

## 🎯 Overview

This framework provides end-to-end test automation capabilities for the Awards and Grants system, supporting multiple testing approaches:
- **UI Testing**: Cross-browser E2E testing with Playwright
- **API Testing**: REST API testing with both Playwright and Postman/Newman
- **CI/CD Integration**: Seamless integration with Jenkins, Spinnaker, Azure DevOps, and GitHub Actions
- **Test Management**: Automated Jira integration for bug tracking and test execution reporting

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn
- Docker (optional, for containerized testing)
- Jira account (for issue tracking integration)

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd awards_playwright_automation_framework
```

2. Install dependencies:
```bash
npm run setup:complete
```

3. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration:
# - BASE_URL=https://your-app-url.com
# - JIRA_HOST=your-instance.atlassian.net
# - JIRA_USERNAME=your-email@example.com
# - JIRA_API_TOKEN=your-api-token
# - JIRA_PROJECT_KEY=YOUR_PROJECT
```

## 📁 Project Structure

```
awards_playwright_automation_framework/
├── tests/               # Test specifications
│   ├── api/            # API test specs
│   ├── e2e/            # End-to-end UI test specs
│   └── integration/    # Integration test specs
├── pages/              # Page Object Model classes
│   └── BasePage.js     # Base page class with common utilities
├── utils/              # Utility modules
│   ├── jiraUtils.js    # Jira integration utilities
│   ├── postmanUtils.js # Newman runner utilities
│   ├── dockerUtils.js  # Docker environment helpers
│   └── testData.js     # Test data management
├── collections/        # Postman collections (JSON)
├── environments/       # Postman environment configs
├── jira/              # Jira templates and workflows
├── docker/            # Docker configurations
├── .github/workflows/ # GitHub Actions CI/CD
├── playwright.config.js # Playwright configuration
└── docker-compose.yml  # Docker services setup
```

## 🧪 Running Tests

### Playwright Tests

```bash
# Run all tests
npm test

# Run with specific browser
npm test -- --project=chromium
npm test -- --project=firefox
npm test -- --project=webkit

# Run with UI mode for debugging
npm run test:ui

# Run in headed mode (see browser)
npm run test:headed

# Run specific test suites
npm run test:api        # API tests only
npm run test:e2e        # E2E tests only

# Debug a specific test
npm run test:debug tests/e2e/login.spec.js
```

### Postman/Newman Tests

```bash
# Run with development environment
npm run test:postman

# Run with specific environment
npm run test:postman:dev   # Development
npm run test:postman:test  # Testing

# Run all collections
npm run test:postman:all
```

### Docker Testing

```bash
# Start Docker environment
npm run docker:up

# Run tests in Docker
npm run test:docker         # Playwright in Docker
npm run test:postman:docker # Newman in Docker

# View logs
npm run docker:logs

# Clean up
npm run docker:down
```

## 🔗 Jira Integration

The framework includes automated Jira integration for comprehensive test management:

### Automatic Features
- Bug creation from test failures with screenshots/videos
- Test execution reports with metrics
- Issue status updates based on test results
- Bulk updates for related issues

### Manual Commands
```bash
# Create bug from test failure
npm run jira:create:bug

# Create test execution report
npm run jira:create:test-execution

# Update issue status
npm run jira:update:status

# Run automated workflow
npm run jira:workflow:auto
```

## 📊 Reporting

Test results are available in multiple formats:
- **Playwright HTML Report**: `playwright-report/index.html`
- **Allure Reports**: Via allure-playwright reporter
- **JSON Results**: `reports/test-results.json`
- **Postman Reports**: `reports/postman/newman-report.html`
- **Jira Reports**: Automatic test execution reports in Jira

View reports:
```bash
npm run test:report     # Open Playwright HTML report
npm run test:trace      # View trace files
```

## 🔄 CI/CD Integration

### Azure DevOps
The project includes Azure Pipelines configuration (`azure-pipelines.yml`) with:
- Matrix strategy for parallel browser testing
- Windows-optimized pipeline
- Automatic Jira integration
- Artifact uploads

### GitHub Actions
Complete testing workflow (`.github/workflows/complete-testing.yml`) with:
- Parallel browser testing
- Test artifact uploads
- Jira integration
- Cross-platform support

### Jenkins/Spinnaker (S1M Flow)
Integration with S1M CI/CD pipeline:
1. Developer commit triggers Jenkins
2. Build and compile application
3. Bake JBoss deployment image
4. Pre-deployment validation
5. RAT (Regression, Acceptance, Testing) execution
6. Deploy to AWS via Spinnaker

## 🛠️ Development

### Code Quality
```bash
# Run ESLint
npm run lint

# Format with Prettier
npm run format

# Clean test artifacts
npm run clean
```

### Windows Setup
For Windows environments:
```bash
npm run setup:windows
```

## 🐳 Docker Services

The `docker-compose.yml` orchestrates:
- `test-app`: Application under test
- `postgres`: Database service
- `redis`: Cache service
- `playwright-runner`: Containerized Playwright tests
- `newman-runner`: Containerized Postman tests

All services connect via `test-network` bridge network.

## 📋 Environment Variables

Required in `.env`:
```
BASE_URL=https://your-app.com
JIRA_HOST=your-instance.atlassian.net
JIRA_USERNAME=your-email@example.com
JIRA_API_TOKEN=your-api-token
JIRA_PROJECT_KEY=PROJECT_KEY
NODE_ENV=test
```

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Run tests locally
4. Submit a pull request

## 📝 Documentation

- [CLAUDE.md](CLAUDE.md) - AI assistant instructions
- [S1M CI/CD Flow](S1M_CI-CD_Flow_Overview.md) - Pipeline documentation
- [QA Project Documentation](QA%20Project%20Documentation/) - Detailed QA processes

## 📄 License

[Your License Here]

## 🆘 Support

For issues or questions:
- Create a Jira ticket via `npm run jira:create:bug`
- Check existing documentation in `/QA Project Documentation/`
- Contact the QA team

---
Built with ❤️ for comprehensive test automation