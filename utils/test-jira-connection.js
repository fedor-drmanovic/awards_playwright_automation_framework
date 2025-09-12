// utils/test-jira-connection.js
import dotenv from "dotenv";
import { JiraUtils } from "./jiraUtils.js";

// Load environment variables
dotenv.config();

class JiraConnectionTester {
  constructor() {
    this.jiraUtils = new JiraUtils();
    this.results = {
      authentication: { status: "pending", message: "" },
      projectAccess: { status: "pending", message: "" },
      issueTypes: { status: "pending", message: "" },
      customFields: { status: "pending", message: "" },
      permissions: { status: "pending", message: "" },
      createIssue: { status: "pending", message: "" },
    };
  }

  async testConnection() {
    console.log("\n========================================");
    console.log("     JIRA CONNECTION TEST SUITE");
    console.log("========================================\n");

    // Display current configuration
    console.log("📋 Current Configuration:");
    console.log(`   Host: ${process.env.JIRA_HOST || "NOT SET"}`);
    console.log(`   Username: ${process.env.JIRA_USERNAME || "NOT SET"}`);
    console.log(
      `   API Token: ${process.env.JIRA_API_TOKEN ? "***" + process.env.JIRA_API_TOKEN.slice(-4) : "NOT SET"}`
    );
    console.log(`   Project Key: ${process.env.JIRA_PROJECT_KEY || "NOT SET"}`);
    console.log(
      `   Default Assignee: ${process.env.JIRA_DEFAULT_ASSIGNEE || "NOT SET"}\n`
    );

    // Validate environment variables
    if (!this.validateEnvironmentVariables()) {
      return false;
    }

    // Run all tests
    await this.testAuthentication();
    await this.testProjectAccess();
    await this.testIssueTypes();
    await this.testCustomFields();
    await this.testPermissions();
    await this.testCreateAndDeleteIssue();

    // Display results summary
    this.displayResults();

    // Return overall success status
    return this.isAllTestsPassed();
  }

  validateEnvironmentVariables() {
    console.log("🔍 Validating Environment Variables...\n");

    const required = [
      "JIRA_HOST",
      "JIRA_USERNAME",
      "JIRA_API_TOKEN",
      "JIRA_PROJECT_KEY",
    ];
    const missing = [];

    for (const env of required) {
      if (!process.env[env]) {
        missing.push(env);
      }
    }

    if (missing.length > 0) {
      console.log("❌ Missing required environment variables:");
      missing.forEach((env) => console.log(`   - ${env}`));
      console.log(
        "\n💡 Please update your .env file with the missing variables"
      );
      return false;
    }

    // Check for placeholder values
    if (process.env.JIRA_USERNAME === "your-email@domain.com") {
      console.log("❌ JIRA_USERNAME is still set to placeholder value");
      console.log(
        "💡 Please update JIRA_USERNAME in your .env file with your actual Jira email"
      );
      return false;
    }

    console.log("✅ All required environment variables are set\n");
    return true;
  }

  async testAuthentication() {
    console.log("🔐 Testing Authentication...");

    try {
      const currentUser = await this.jiraUtils.jira.getCurrentUser();
      this.results.authentication.status = "passed";
      this.results.authentication.message = `Connected as: ${currentUser.displayName} (${currentUser.emailAddress})`;
      console.log(`   ✅ Authentication successful!`);
      console.log(`   User: ${currentUser.displayName}`);
      console.log(`   Email: ${currentUser.emailAddress}`);
      console.log(`   Account ID: ${currentUser.accountId}\n`);
    } catch (error) {
      this.results.authentication.status = "failed";
      this.results.authentication.message = error.message;
      console.log(`   ❌ Authentication failed: ${error.message}\n`);

      if (error.message.includes("401")) {
        console.log("   💡 Check your JIRA_USERNAME and JIRA_API_TOKEN");
        console.log(
          "   💡 Generate a new API token at: https://id.atlassian.com/manage-profile/security/api-tokens\n"
        );
      }
    }
  }

  async testProjectAccess() {
    console.log("📁 Testing Project Access...");

    try {
      const project = await this.jiraUtils.jira.getProject(
        process.env.JIRA_PROJECT_KEY
      );
      this.results.projectAccess.status = "passed";
      this.results.projectAccess.message = `Project found: ${project.name}`;
      console.log(`   ✅ Project "${project.name}" found!`);
      console.log(`   Key: ${project.key}`);
      console.log(`   Type: ${project.projectTypeKey}`);
      console.log(`   Lead: ${project.lead?.displayName || "Not set"}\n`);
    } catch (error) {
      this.results.projectAccess.status = "failed";
      this.results.projectAccess.message = error.message;
      console.log(`   ❌ Project access failed: ${error.message}\n`);

      if (error.message.includes("404")) {
        console.log(
          `   💡 Project key "${process.env.JIRA_PROJECT_KEY}" not found`
        );
        console.log(
          "   💡 Check if the project exists and you have access to it\n"
        );
      }
    }
  }

  async testIssueTypes() {
    console.log("📝 Testing Issue Types...");

    try {
      const project = await this.jiraUtils.jira.getProject(
        process.env.JIRA_PROJECT_KEY
      );
      const issueTypes = project.issueTypes;

      const requiredTypes = ["Bug", "Task"];
      const availableTypes = issueTypes.map((type) => type.name);
      const missingTypes = requiredTypes.filter(
        (type) => !availableTypes.includes(type)
      );

      if (missingTypes.length === 0) {
        this.results.issueTypes.status = "passed";
        this.results.issueTypes.message = `All required issue types available`;
        console.log("   ✅ Required issue types available!");
      } else {
        this.results.issueTypes.status = "warning";
        this.results.issueTypes.message = `Missing issue types: ${missingTypes.join(", ")}`;
        console.log(`   ⚠️  Missing issue types: ${missingTypes.join(", ")}`);
      }

      console.log("   Available types:");
      availableTypes.forEach((type) => console.log(`     - ${type}`));
      console.log("");
    } catch (error) {
      this.results.issueTypes.status = "failed";
      this.results.issueTypes.message = error.message;
      console.log(`   ❌ Failed to fetch issue types: ${error.message}\n`);
    }
  }

  async testCustomFields() {
    console.log("⚙️  Testing Custom Fields...");

    try {
      const fields = await this.jiraUtils.jira.listFields();
      const customFields = fields.filter((field) => field.custom);

      this.results.customFields.status = "passed";
      this.results.customFields.message = `Found ${customFields.length} custom fields`;
      console.log(`   ✅ Found ${customFields.length} custom fields`);

      // Check if configured custom fields exist
      const configuredFields = this.jiraUtils.config?.customFields || {};
      console.log("   Checking configured custom fields:");

      for (const [name, id] of Object.entries(configuredFields)) {
        const field = customFields.find((f) => f.id === id);
        if (field) {
          console.log(`     ✓ ${name}: ${field.name} (${id})`);
        } else {
          console.log(`     ⚠️  ${name}: Not found (${id})`);
        }
      }
      console.log("");
    } catch (error) {
      this.results.customFields.status = "failed";
      this.results.customFields.message = error.message;
      console.log(`   ❌ Failed to fetch custom fields: ${error.message}\n`);
    }
  }

  async testPermissions() {
    console.log("🔒 Testing Permissions...");

    try {
      const permissions = await this.jiraUtils.jira.getMyPermissions({
        projectKey: process.env.JIRA_PROJECT_KEY,
        permissions:
          "CREATE_ISSUES,EDIT_ISSUES,TRANSITION_ISSUES,ADD_COMMENTS,CREATE_ATTACHMENTS",
      });

      const requiredPerms = [
        "CREATE_ISSUES",
        "EDIT_ISSUES",
        "ADD_COMMENTS",
        "CREATE_ATTACHMENTS",
      ];

      const hasAllPermissions = requiredPerms.every(
        (perm) => permissions.permissions[perm]?.havePermission
      );

      if (hasAllPermissions) {
        this.results.permissions.status = "passed";
        this.results.permissions.message = "All required permissions granted";
        console.log("   ✅ All required permissions granted!");
      } else {
        this.results.permissions.status = "warning";
        this.results.permissions.message = "Some permissions missing";
        console.log("   ⚠️  Some permissions missing");
      }

      console.log("   Permission status:");
      for (const perm of requiredPerms) {
        const hasPermission = permissions.permissions[perm]?.havePermission;
        const icon = hasPermission ? "✓" : "✗";
        console.log(`     ${icon} ${perm}`);
      }
      console.log("");
    } catch (error) {
      this.results.permissions.status = "failed";
      this.results.permissions.message = error.message;
      console.log(`   ❌ Failed to check permissions: ${error.message}\n`);
    }
  }

  async testCreateAndDeleteIssue() {
    console.log("🧪 Testing Issue Creation...");

    try {
      // Create a test issue
      const testIssue = {
        fields: {
          project: { key: process.env.JIRA_PROJECT_KEY },
          summary: "[TEST] Automated Connection Test - Can be deleted",
          description: {
            type: "doc",
            version: 1,
            content: [
              {
                type: "paragraph",
                content: [
                  {
                    type: "text",
                    text: "This is a test issue created by the Jira connection test script. It can be safely deleted.",
                  },
                ],
              },
            ],
          },
          issuetype: { name: "Task" },
        },
      };

      if (process.env.JIRA_DEFAULT_ASSIGNEE) {
        testIssue.fields.assignee = {
          accountId: process.env.JIRA_DEFAULT_ASSIGNEE,
        };
      }

      const createdIssue = await this.jiraUtils.jira.addNewIssue(testIssue);
      console.log(`   ✅ Successfully created test issue: ${createdIssue.key}`);

      // Try to add a comment
      await this.jiraUtils.addComment(
        createdIssue.key,
        "Test comment from automation framework"
      );
      console.log("   ✅ Successfully added comment");

      // Delete the test issue
      await this.jiraUtils.jira.deleteIssue(createdIssue.key);
      console.log("   ✅ Successfully deleted test issue");

      this.results.createIssue.status = "passed";
      this.results.createIssue.message = "Can create and delete issues";
      console.log("");
    } catch (error) {
      this.results.createIssue.status = "failed";
      this.results.createIssue.message = error.message;
      console.log(`   ❌ Issue creation failed: ${error.message}\n`);
    }
  }

  displayResults() {
    console.log("========================================");
    console.log("           TEST RESULTS SUMMARY");
    console.log("========================================\n");

    let passedCount = 0;
    let failedCount = 0;
    let warningCount = 0;

    for (const [testName, result] of Object.entries(this.results)) {
      const displayName = testName.replace(/([A-Z])/g, " $1").trim();
      const capitalizedName =
        displayName.charAt(0).toUpperCase() + displayName.slice(1);

      let statusIcon;
      if (result.status === "passed") {
        statusIcon = "✅";
        passedCount++;
      } else if (result.status === "failed") {
        statusIcon = "❌";
        failedCount++;
      } else if (result.status === "warning") {
        statusIcon = "⚠️ ";
        warningCount++;
      } else {
        statusIcon = "⏭️ ";
      }

      console.log(`${statusIcon} ${capitalizedName}`);
      if (result.message) {
        console.log(`   ${result.message}`);
      }
    }

    console.log("\n========================================");
    console.log(`Tests Passed: ${passedCount}`);
    console.log(`Warnings: ${warningCount}`);
    console.log(`Tests Failed: ${failedCount}`);
    console.log("========================================\n");

    if (failedCount === 0 && warningCount === 0) {
      console.log(
        "🎉 All tests passed! Your Jira integration is ready to use."
      );
    } else if (failedCount === 0) {
      console.log(
        "⚠️  Connection successful with warnings. Review the warnings above."
      );
    } else {
      console.log(
        "❌ Some tests failed. Please fix the issues above before using Jira integration."
      );
      console.log("\n💡 Common fixes:");
      console.log("   1. Update JIRA_USERNAME with your actual email");
      console.log(
        "   2. Generate a new API token at: https://id.atlassian.com/manage-profile/security/api-tokens"
      );
      console.log("   3. Verify the project key exists and you have access");
      console.log(
        "   4. Ensure you have the necessary permissions in the project"
      );
    }
  }

  isAllTestsPassed() {
    return Object.values(this.results).every(
      (result) => result.status === "passed" || result.status === "warning"
    );
  }
}

// Run the test if executed directly
if (
  process.argv[1] &&
  import.meta.url ===
    `file:///${process.argv[1].replace(/\\/g, "/").replace(/^([A-Za-z]):/, "$1:")}`
) {
  const tester = new JiraConnectionTester();
  tester
    .testConnection()
    .then((success) => {
      process.exit(success ? 0 : 1);
    })
    .catch((error) => {
      console.error("Unexpected error:", error);
      process.exit(1);
    });
}

export { JiraConnectionTester };
