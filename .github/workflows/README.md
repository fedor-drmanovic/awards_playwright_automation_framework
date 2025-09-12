# GitHub Actions Workflows

## Current Status: AUTOMATIC TESTS DISABLED

The Playwright test workflows are currently set to **manual trigger only** to prevent failing test notifications while the Docker container environment is being set up.

## How to Re-enable Automatic Tests

When your Docker container with the app environment is ready for testing:

### 1. playwright-windows.yml
Uncomment lines 5-9:
```yaml
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]
```

### 2. complete-testing.yml  
Uncomment lines 6-12:
```yaml
on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]
  schedule:
    - cron: '0 2 * * *' # Daily at 2 AM
```

## Manual Testing

You can still run tests manually anytime by:
1. Go to GitHub → Actions tab
2. Select the workflow you want to run
3. Click "Run workflow" button
4. Configure parameters and run

## Workflows Available

- **Playwright Tests - Windows**: Basic Playwright testing
- **Complete Test Automation - Windows**: Full testing suite with Jira integration