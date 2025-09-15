// utils/mcpTestClient.js
import { PostmanUtils } from "./postmanUtils.js";
import dotenv from "dotenv";

dotenv.config();

class MCPTestClient {
  constructor() {
    this.postmanUtils = new PostmanUtils();
  }

  async testConnection() {
    console.log('🧪 Testing Postman API Connection...\n');

    if (!process.env.POSTMAN_API_KEY) {
      console.error('❌ POSTMAN_API_KEY not found in environment variables');
      console.log('💡 Please add your Postman API key to .env file');
      console.log('💡 Generate key at: https://postman.com/settings/me/api-keys\n');
      return false;
    }

    // Test 1: Get Workspaces
    console.log('1. Testing workspace access...');
    const workspacesResult = await this.postmanUtils.getWorkspaces();
    
    if (workspacesResult.success) {
      console.log(`✅ Found ${workspacesResult.data.workspaces.length} workspaces`);
      workspacesResult.data.workspaces.forEach(w => {
        console.log(`   - ${w.name} (${w.id})`);
      });
    } else {
      console.log(`❌ Workspace access failed: ${workspacesResult.error}`);
      return false;
    }

    // Test 2: Get Collections
    console.log('\n2. Testing collections access...');
    const collectionsResult = await this.postmanUtils.getCollections();
    
    if (collectionsResult.success) {
      console.log(`✅ Found ${collectionsResult.data.collections.length} collections`);
      collectionsResult.data.collections.forEach(c => {
        console.log(`   - ${c.name} (${c.id})`);
      });
    } else {
      console.log(`❌ Collections access failed: ${collectionsResult.error}`);
    }

    // Test 3: Get Environments
    console.log('\n3. Testing environments access...');
    const environmentsResult = await this.postmanUtils.getEnvironments();
    
    if (environmentsResult.success) {
      console.log(`✅ Found ${environmentsResult.data.environments.length} environments`);
      environmentsResult.data.environments.forEach(e => {
        console.log(`   - ${e.name} (${e.id})`);
      });
    } else {
      console.log(`❌ Environments access failed: ${environmentsResult.error}`);
    }

    console.log('\n🎉 Postman API connection test completed!');
    return true;
  }

  async testLocalCollections() {
    console.log('\n🧪 Testing Local Collections...\n');

    // Test local collection validation
    console.log('1. Validating local collections...');
    
    try {
      const authCollectionResult = await PostmanUtils.validateCollection(
        'collections/auth-api.postman_collection.json'
      );
      
      if (authCollectionResult.valid) {
        console.log(`✅ Auth collection is valid: ${authCollectionResult.collection.info.name}`);
        console.log(`   Requests: ${authCollectionResult.collection.item.length}`);
      } else {
        console.log(`❌ Auth collection validation failed: ${authCollectionResult.error}`);
      }
    } catch (error) {
      console.log(`❌ Error validating auth collection: ${error.message}`);
    }

    console.log('\n🎉 Local collections test completed!');
  }

  async testNewmanExecution() {
    console.log('\n🧪 Testing Newman Execution...\n');

    console.log('1. Running auth-api collection with development environment...');
    
    try {
      const runResult = await PostmanUtils.runCollection(
        'collections/auth-api.postman_collection.json',
        'environments/development.postman_environments.json',
        {
          reporter: 'cli,html',
          outputDir: 'reports/postman/test'
        }
      );

      if (runResult.success) {
        console.log('✅ Newman execution completed successfully');
        console.log(`Report: ${runResult.reportPath}`);
      } else {
        console.log(`❌ Newman execution failed: ${runResult.error}`);
        console.log(`Output: ${runResult.output}`);
      }
    } catch (error) {
      console.log(`❌ Error running Newman: ${error.message}`);
    }

    console.log('\n🎉 Newman execution test completed!');
  }

  async runAllTests() {
    console.log('🚀 Starting MCP Integration Tests\n');
    console.log('========================================\n');

    await this.testConnection();
    await this.testLocalCollections();
    await this.testNewmanExecution();

    console.log('\n========================================');
    console.log('🏁 All tests completed!');
  }
}

// Run tests if executed directly
if (import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  const testClient = new MCPTestClient();
  testClient.runAllTests().catch(console.error);
}

export { MCPTestClient };