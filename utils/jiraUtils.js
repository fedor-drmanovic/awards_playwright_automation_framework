// utils/jiraUtils.js
import fs from "fs/promises";
import path from "path";
import { exec } from "child_process";
import { promisify } from "util";
import JiraClient from "jira-client";
import axios from "axios";
import FormData from "form-data";

const execAsync = promisify(exec);

export class JiraUtils {
  constructor() {
    this.jira = new JiraClient({
      protocol: "https",
      host: process.env.JIRA_HOST,
      username: process.env.JIRA_USERNAME,
      password: process.env.JIRA_API_TOKEN,
      apiVersion: "2",
      strictSSL: true,
    });

    this.config = null;
    this.loadConfig();
  }

  async loadConfig() {
    try {
      const configPath = path.resolve("config", "jira.config.json");
      const configData = await fs.readFile(configPath, "utf8");
      this.config = JSON.parse(configData);
    } catch (error) {
      console.error("Failed to load Jira configuration:", error.message);
    }
  }

  // Create bug from test failure
  async createBugFromTestFailure(testResults, options = {}) {
    const {
      assignee = process.env.JIRA_DEFAULT_ASSIGNEE,
      priority = "Medium",
      component = "Test Automation",
      environment = process.env.NODE_ENV || "test",
    } = options;

    try {
      const template = await this.loadTemplate("bug-report");

      const bugData = this.replaceTemplateVariables(template, {
        projectKey: process.env.JIRA_PROJECT_KEY,
        summary: `Test Failure: ${testResults.testName}`,
        environment: environment,
        steps: testResults.steps || "Automated test execution",
        expected: testResults.expected || "Test should pass",
        actual: testResults.actual || testResults.error,
        testReport: await this.generateTestReportLink(testResults),
        priority: priority,
        assigneeId: assignee,
        component: component,
      });

      const issue = await this.jira.addNewIssue(bugData);
      console.log(`Created bug: ${issue.key}`);

      // Add attachments if available
      if (testResults.screenshotPath) {
        await this.addAttachment(issue.key, testResults.screenshotPath);
      }

      if (testResults.videoPath) {
        await this.addAttachment(issue.key, testResults.videoPath);
      }

      // Add test report as attachment
      if (testResults.reportPath) {
        await this.addAttachment(issue.key, testResults.reportPath);
      }

      return { success: true, issueKey: issue.key, issueId: issue.id };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Create comprehensive test execution report
  async createTestExecutionReport(testSuite, results, options = {}) {
    try {
      const template = await this.loadTemplate("test-execution");
      const date = new Date().toISOString().split("T")[0];

      const reportData = this.replaceTemplateVariables(template, {
        projectKey: process.env.JIRA_PROJECT_KEY,
        testSuite: testSuite,
        environment: process.env.NODE_ENV || "test",
        date: date,
        totalTests: results.total || 0,
        passed: results.passed || 0,
        failed: results.failed || 0,
        skipped: results.skipped || 0,
        duration: results.duration || "N/A",
        reportLinks: await this.generateReportLinks(),
        executionDetails: this.formatExecutionDetails(results),
        assigneeId: options.assignee || process.env.JIRA_DEFAULT_ASSIGNEE,
      });

      const issue = await this.jira.addNewIssue(reportData);
      console.log(`Created test execution report: ${issue.key}`);

      // Link all test reports
      await this.linkTestReports(issue.key, [
        "playwright-report/index.html",
        "reports/postman/newman-report.html",
        "reports/test-results.json",
      ]);

      return { success: true, issueKey: issue.key };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Update issue status with automated workflow
  async updateIssueStatus(issueKey, transitionName, comment = null) {
    try {
      const transitions = await this.jira.listTransitions(issueKey);
      const transition = transitions.transitions.find(
        (t) => t.name.toLowerCase() === transitionName.toLowerCase()
      );

      if (!transition) {
        throw new Error(
          `Transition '${transitionName}' not found for issue ${issueKey}`
        );
      }

      await this.jira.transitionIssue(issueKey, {
        transition: { id: transition.id },
      });

      if (comment) {
        await this.addComment(issueKey, comment);
      }

      console.log(`Updated ${issueKey} status to '${transitionName}'`);
      return { success: true, transitionId: transition.id };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Add intelligent comment with test results
  async addComment(issueKey, commentText, visibility = null) {
    try {
      const commentData = {
        body: {
          type: "doc",
          version: 1,
          content: [
            {
              type: "paragraph",
              content: [
                {
                  type: "text",
                  text: commentText,
                },
              ],
            },
          ],
        },
      };

      if (visibility) {
        commentData.visibility = visibility;
      }

      await this.jira.addComment(issueKey, commentData);
      console.log(`Added comment to ${issueKey}`);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Automated workflow based on test results
  async automateWorkflow(issueKey, workflowType, testResults) {
    const workflows = await this.loadWorkflows();
    const workflow = workflows[workflowType];

    if (!workflow) {
      return { success: false, error: `Workflow '${workflowType}' not found` };
    }

    try {
      // Update status if specified
      if (workflow.transition) {
        await this.updateIssueStatus(issueKey, workflow.transition);
      }

      // Add comment if specified
      if (workflow.comment) {
        const comment = this.replaceVariables(workflow.comment, testResults);
        await this.addComment(issueKey, comment);
      }

      // Update assignee if specified
      if (workflow.assignee) {
        const assigneeId = this.replaceVariables(
          workflow.assignee,
          testResults
        );
        await this.assignIssue(issueKey, assigneeId);
      }

      // Add labels if specified
      if (workflow.labels) {
        await this.addLabels(issueKey, workflow.labels);
      }

      return { success: true, workflowApplied: workflowType };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Link test reports to Jira issue
  async linkTestReports(issueKey, reportPaths) {
    try {
      const attachedFiles = [];

      for (const reportPath of reportPaths) {
        if (await this.fileExists(reportPath)) {
          const result = await this.addAttachment(issueKey, reportPath);
          if (result.success) {
            attachedFiles.push(reportPath);
          }
        }
      }

      return { success: true, attachedFiles: attachedFiles.length };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Search issues with JQL
  async searchIssuesByJQL(
    jql,
    fields = ["key", "summary", "status", "assignee"]
  ) {
    try {
      const searchResults = await this.jira.searchJira(jql, {
        fields: fields,
        maxResults: 100,
      });

      return {
        success: true,
        issues: searchResults.issues,
        total: searchResults.total,
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Bulk update issues based on test results
  async bulkUpdateIssuesFromTestResults(testResults) {
    try {
      const results = [];

      // Find issues related to failed tests
      for (const failedTest of testResults.failedTests || []) {
        const jql = `summary ~ "${failedTest.name}" AND status != "Done"`;
        const searchResult = await this.searchIssuesByJQL(jql);

        if (searchResult.success && searchResult.issues.length > 0) {
          for (const issue of searchResult.issues) {
            const updateResult = await this.automateWorkflow(
              issue.key,
              "testFailure",
              failedTest
            );
            results.push({
              issueKey: issue.key,
              testName: failedTest.name,
              ...updateResult,
            });
          }
        }
      }

      return { success: true, updatedIssues: results };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Generate comprehensive test report
  async generateTestReportSummary(testResults) {
    const summary = {
      totalTests: testResults.total || 0,
      passed: testResults.passed || 0,
      failed: testResults.failed || 0,
      skipped: testResults.skipped || 0,
      passRate:
        testResults.total > 0
          ? Math.round((testResults.passed / testResults.total) * 100)
          : 0,
      duration: testResults.duration || "N/A",
      environment: process.env.NODE_ENV || "test",
      timestamp: new Date().toISOString(),
      reportLinks: await this.generateReportLinks(),
    };

    // Save summary to file
    const summaryPath = path.join("reports", "jira", "test-summary.json");
    await this.ensureDirectoryExists(path.dirname(summaryPath));
    await fs.writeFile(summaryPath, JSON.stringify(summary, null, 2));

    return summary;
  }

  // Helper methods
  async loadTemplate(templateName) {
    const templatePath = path.resolve(
      "jira",
      "templates",
      `${templateName}.json`
    );
    const templateData = await fs.readFile(templatePath, "utf8");
    return JSON.parse(templateData);
  }

  async loadWorkflows() {
    const workflowPath = path.resolve("jira", "workflows", "status-updates.js");
    const { statusWorkflows } = await import(workflowPath);
    return statusWorkflows;
  }

  replaceTemplateVariables(template, variables) {
    let templateStr = JSON.stringify(template);

    Object.entries(variables).forEach(([key, value]) => {
      const placeholder = `\${${key}}`;
      templateStr = templateStr.replaceAll(placeholder, value || "");
    });

    return JSON.parse(templateStr);
  }

  replaceVariables(text, variables) {
    let result = text;
    Object.entries(variables).forEach(([key, value]) => {
      const placeholder = `\${${key}}`;
      result = result.replaceAll(placeholder, value || "");
    });
    return result;
  }

  async generateTestReportLink(testResults) {
    const reportPath = testResults.reportPath || "playwright-report/index.html";
    return `${process.env.BASE_URL || "http://localhost:3000"}/${reportPath}`;
  }

  async generateReportLinks() {
    const links = [];

    if (await this.fileExists("playwright-report/index.html")) {
      links.push("Playwright Report: playwright-report/index.html");
    }

    if (await this.fileExists("reports/postman/newman-report.html")) {
      links.push("API Test Report: reports/postman/newman-report.html");
    }

    return links.join("\n");
  }

  formatExecutionDetails(results) {
    return `
Execution Summary:
- Test Suite: ${results.suiteName || "Unknown"}
- Start Time: ${results.startTime || "N/A"}
- End Time: ${results.endTime || "N/A"}
- Duration: ${results.duration || "N/A"}
- Environment: ${process.env.NODE_ENV || "test"}
- Browser: ${results.browser || "chromium"}

Failed Tests:
${
  results.failedTests
    ? results.failedTests.map((test) => `- ${test.name || test}`).join("\n")
    : "None"
}

Passed Tests:
${
  results.passedTests
    ? results.passedTests.map((test) => `- ${test.name || test}`).join("\n")
    : "All listed in full report"
}
    `.trim();
  }

  async addAttachment(issueKey, filePath) {
    try {
      const fileData = await fs.readFile(filePath);
      const fileName = path.basename(filePath);

      const formData = new FormData();
      formData.append("file", fileData, fileName);

      const response = await axios.post(
        `https://${process.env.JIRA_HOST}/rest/api/2/issue/${issueKey}/attachments`,
        formData,
        {
          headers: {
            Authorization: `Basic ${Buffer.from(
              `${process.env.JIRA_USERNAME}:${process.env.JIRA_API_TOKEN}`
            ).toString("base64")}`,
            "X-Atlassian-Token": "no-check",
            ...formData.getHeaders(),
          },
        }
      );

      return { success: true, attachment: response.data[0] };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async assignIssue(issueKey, assigneeId) {
    try {
      await this.jira.updateIssue(issueKey, {
        fields: {
          assignee: { accountId: assigneeId },
        },
      });

      console.log(`Assigned ${issueKey} to ${assigneeId}`);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async addLabels(issueKey, labels) {
    try {
      const issue = await this.jira.findIssue(issueKey);
      const existingLabels = issue.fields.labels || [];
      const newLabels = [...new Set([...existingLabels, ...labels])];

      await this.jira.updateIssue(issueKey, {
        fields: { labels: newLabels },
      });

      return { success: true, labels: newLabels };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async fileExists(filePath) {
    try {
      await fs.access(filePath);
      return true;
    } catch {
      return false;
    }
  }

  async ensureDirectoryExists(dirPath) {
    try {
      await fs.access(dirPath);
    } catch {
      await fs.mkdir(dirPath, { recursive: true });
    }
  }
}

// CLI interface for npm scripts
if (import.meta.url === `file://${process.argv[1]}`) {
  const jiraUtils = new JiraUtils();
  const command = process.argv[2];
  const args = process.argv.slice(3);

  switch (command) {
    case "create-bug":
      console.log("Creating bug from test failure...");
      // Implementation based on command line args
      break;

    case "update-status":
      console.log("Updating issue status...");
      // Implementation based on command line args
      break;

    case "add-comment":
      console.log("Adding comment to issue...");
      // Implementation based on command line args
      break;

    case "create-execution-report":
      console.log("Creating test execution report...");
      // Implementation based on command line args
      break;

    default:
      console.log(
        "Available commands: create-bug, update-status, add-comment, create-execution-report"
      );
  }
}
