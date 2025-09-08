// utils/testRunner.js
import { PostmanUtils } from "./postmanUtils.js";
import { JiraUtils } from "./jiraUtils.js";
import { JiraTestHooks } from "./jiraTestHooks.js";
import { execAsync } from "./common.js";
import fs from "fs/promises";
import path from "path";

export class IntegratedTestRunner {
  constructor() {
    this.postmanUtils = new PostmanUtils();
    this.jiraUtils = new JiraUtils();
    this.jiraHooks = new JiraTestHooks();
  }

  async runAllTests(options = {}) {
    const {
      includeE2E = true,
      includeAPI = true,
      includePostman = true,
      createJiraReports = true,
      environment = "development",
    } = options;

    const results = {
      playwright: null,
      postman: null,
      combined: {
        total: 0,
        passed: 0,
        failed: 0,
        duration: null,
        startTime: new Date().toISOString(),
      },
    };

    try {
      // Start Jira test suite tracking
      if (createJiraReports) {
        await this.jiraHooks.onTestSuiteStart("Complete Test Suite");
      }

      // Run Playwright tests
      if (includeE2E || includeAPI) {
        console.log("Running Playwright tests...");
        results.playwright = await this.runPlaywrightTests();
        this.updateCombinedResults(results.combined, results.playwright);
      }

      // Run Postman tests
      if (includePostman) {
        console.log("Running Postman tests...");
        results.postman = await this.runPostmanTests(environment);
        this.updateCombinedResults(results.combined, results.postman);
      }

      // Complete test suite
      results.combined.endTime = new Date().toISOString();
      results.combined.duration = this.calculateDuration(
        results.combined.startTime,
        results.combined.endTime
      );

      // Create Jira reports
      if (createJiraReports) {
        await this.createJiraReports(results);
      }

      return results;
    } catch (error) {
      console.error("Test execution failed:", error);
      return { error: error.message, results };
    }
  }

  async runPlaywrightTests() {
    try {
      const { stdout, stderr } = await execAsync(
        "npx playwright test --reporter=json",
        {
          shell: "powershell.exe",
        }
      );

      // Parse Playwright results
      const reportPath = "reports/test-results.json";
      const reportData = await fs.readFile(reportPath, "utf8");
      const results = JSON.parse(reportData);

      return {
        success: true,
        total: results.stats?.total || 0,
        passed: results.stats?.passed || 0,
        failed: results.stats?.failed || 0,
        skipped: results.stats?.skipped || 0,
        duration: results.stats?.duration || 0,
        output: stdout,
        reportPath: reportPath,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        total: 0,
        passed: 0,
        failed: 1,
      };
    }
  }

  async runPostmanTests(environment) {
    try {
      const collectionsDir = "collections";
      const environmentPath = `environments/${environment}.postman_environment.json`;

      const results = await this.postmanUtils.runAllCollections(
        collectionsDir,
        environmentPath,
        {
          reporter: "cli,html,junitfull",
          outputDir: "reports/postman",
        }
      );

      if (results.success) {
        // Parse Newman results from XML or JSON reports
        const summary = await this.parseNewmanResults();
        return {
          success: true,
          ...summary,
          reportPath: "reports/postman/newman-report.html",
        };
      } else {
        return {
          success: false,
          error: results.error,
          total: 0,
          passed: 0,
          failed: 1,
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        total: 0,
        passed: 0,
        failed: 1,
      };
    }
  }

  async parseNewmanResults() {
    // Parse Newman XML or JSON results
    // This would need to be implemented based on Newman output format
    return {
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
      duration: 0,
    };
  }

  updateCombinedResults(combined, testResults) {
    if (testResults) {
      combined.total += testResults.total || 0;
      combined.passed += testResults.passed || 0;
      combined.failed += testResults.failed || 0;
    }
  }

  calculateDuration(startTime, endTime) {
    const start = new Date(startTime);
    const end = new Date(endTime);
    const diffMs = end - start;
    return Math.round(diffMs / 1000); // seconds
  }

  async createJiraReports(results) {
    try {
      // Create comprehensive test execution report
      await this.jiraUtils.createTestExecutionReport(
        "Complete Test Suite",
        results.combined
      );

      // Process any failures
      if (results.combined.failed > 0) {
        await this.processTestFailures(results);
      }

      // End test suite tracking
      await this.jiraHooks.onTestSuiteEnd();
    } catch (error) {
      console.error("Failed to create Jira reports:", error);
    }
  }

  async processTestFailures(results) {
    // Process Playwright failures
    if (results.playwright && results.playwright.failed > 0) {
      // Would need to parse detailed Playwright results for individual failures
    }

    // Process Postman failures
    if (results.postman && results.postman.failed > 0) {
      // Would need to parse detailed Newman results for individual failures
    }
  }
}
