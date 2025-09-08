// jira/workflows/status-updates.js
export const statusWorkflows = {
  testFailure: {
    transition: "In Progress",
    comment:
      "Automated test failure detected. Test: ${testName}\nError: ${error}\nScreenshot: ${screenshotPath}",
    assignee: "${testAuthor}",
    labels: ["test-failure", "needs-investigation"],
  },

  testSuccess: {
    transition: "Done",
    comment: "All automated tests passed successfully. Duration: ${duration}",
    labels: ["test-passed", "verified"],
  },

  bugVerification: {
    transition: "Resolved",
    comment:
      "Bug verified as fixed through automated testing. Test report: ${reportLink}",
    labels: ["auto-verified", "resolved"],
  },

  regressionDetected: {
    transition: "Reopened",
    comment:
      "Regression detected in automated tests. Previously passing test now fails.\nTest: ${testName}\nError: ${error}",
    assignee: "${originalAssignee}",
    labels: ["regression", "critical", "auto-detected"],
  },
};

export const notificationRules = {
  criticalFailure: {
    recipients: ["${teamLead}", "${productOwner}"],
    template: "Critical test failure requires immediate attention",
  },

  testSuiteCompletion: {
    recipients: ["${qaTeam}"],
    template: "Test suite execution completed with ${passRate}% pass rate",
  },
};
