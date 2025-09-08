// utils/jiraTestHooks.js
import { JiraUtils } from "./jiraUtils.js";
import path from "path";

export class JiraTestHooks {
  constructor() {
    this.jiraUtils = new JiraUtils();
    this.testResults = {
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
      failedTests: [],
      passedTests: [],
      startTime: null,
      endTime: null,
      duration: null,
      suiteName: null,
    };
  }

  // Hook for test suite start
  async onTestSuiteStart(suiteName) {
    this.testResults.suiteName = suiteName;
    this.testResults.startTime = new Date().toISOString();
    console.log(`Starting test suite: ${suiteName}`);
  }

  // Hook for test suite end
  async onTestSuiteEnd() {
    this.testResults.endTime = new Date().toISOString();
    this.testResults.duration = this.calculateDuration();

    // Create comprehensive test execution report
    await this.jiraUtils.createTestExecutionReport(
      this.testResults.suiteName,
      this.testResults
    );

    // Process failed tests
    if (this.testResults.failed > 0) {
      await this.processFailedTests();
    }

    console.log(`Test suite completed. Creating Jira reports...`);
  }

  // Hook for individual test failure
  async onTestFailure(testInfo, error) {
    this.testResults.failed++;
    this.testResults.total++;

    const failedTest = {
      name: testInfo.title,
      file: testInfo.file,
      error: error.message,
      stack: error.stack,
      expected: testInfo.expectedResult || "Test should pass",
      actual: error.message,
      screenshotPath: testInfo.screenshotPath,
      videoPath: testInfo.videoPath,
      reportPath: testInfo.reportPath,
      duration: testInfo.duration,
    };

    this.testResults.failedTests.push(failedTest);

    // Create bug report immediately for critical failures
    if (this.isCriticalFailure(error)) {
      await this.jiraUtils.createBugFromTestFailure(failedTest, {
        priority: "High",
        component: this.determineComponent(testInfo.file),
      });
    }
  }

  // Hook for individual test success
  async onTestSuccess(testInfo) {
    this.testResults.passed++;
    this.testResults.total++;

    this.testResults.passedTests.push({
      name: testInfo.title,
      file: testInfo.file,
      duration: testInfo.duration,
    });
  }

  // Hook for skipped test
  async onTestSkipped(testInfo) {
    this.testResults.skipped++;
    this.testResults.total++;
  }

  // Process all failed tests at end of suite
  async processFailedTests() {
    for (const failedTest of this.testResults.failedTests) {
      // Search for existing bugs related to this test
      const jql = `summary ~ "${failedTest.name}" AND status != "Done" AND labels = "automated-test"`;
      const existingIssues = await this.jiraUtils.searchIssuesByJQL(jql);

      if (existingIssues.success && existingIssues.issues.length > 0) {
        // Update existing issue
        const issueKey = existingIssues.issues[0].key;
        await this.jiraUtils.automateWorkflow(
          issueKey,
          "testFailure",
          failedTest
        );
      } else {
        // Create new bug if not critical (critical bugs already created)
        if (!this.isCriticalFailure({ message: failedTest.error })) {
          await this.jiraUtils.createBugFromTestFailure(failedTest);
        }
      }
    }
  }

  // Determine if failure is critical
  isCriticalFailure(error) {
    const criticalKeywords = [
      "timeout",
      "network error",
      "server error",
      "database connection",
      "authentication failed",
    ];

    return criticalKeywords.some((keyword) =>
      error.message.toLowerCase().includes(keyword)
    );
  }

  // Determine component based on test file path
  determineComponent(filePath) {
    if (filePath.includes("api/")) return "API";
    if (filePath.includes("e2e/")) return "Frontend";
    if (filePath.includes("integration/")) return "Integration";
    return "Test Automation";
  }

  // Calculate test duration
  calculateDuration() {
    if (this.testResults.startTime && this.testResults.endTime) {
      const start = new Date(this.testResults.startTime);
      const end = new Date(this.testResults.endTime);
      const diffMs = end - start;
      const diffMins = Math.round(diffMs / 60000);
      return `${diffMins} minutes`;
    }
    return "N/A";
  }

  // Reset results for new test run
  reset() {
    this.testResults = {
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
      failedTests: [],
      passedTests: [],
      startTime: null,
      endTime: null,
      duration: null,
      suiteName: null,
    };
  }
}
