// utils/postmanUtils.js
import fs from "fs/promises";
import path from "path";
import { exec } from "child_process";
import { promisify } from "util";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const execAsync = promisify(exec);

export class PostmanUtils {
  constructor() {
    this.apiKey = process.env.POSTMAN_API_KEY;
    this.baseURL = 'https://api.getpostman.com';
    this.workspaceId = process.env.POSTMAN_WORKSPACE_ID;
    
    if (!this.apiKey) {
      console.warn('POSTMAN_API_KEY not found in environment variables');
    }
    
    this.apiClient = axios.create({
      baseURL: this.baseURL,
      headers: {
        'X-API-Key': this.apiKey,
        'Content-Type': 'application/json'
      }
    });
  }

  // Postman API Client Methods
  async getWorkspaces() {
    try {
      const response = await this.apiClient.get('/workspaces');
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async getCollections(workspaceId = this.workspaceId) {
    try {
      const response = await this.apiClient.get('/collections', {
        params: { workspace: workspaceId }
      });
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async getCollection(collectionId) {
    try {
      const response = await this.apiClient.get(`/collections/${collectionId}`);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async createCollection(collectionData, workspaceId = this.workspaceId) {
    try {
      const response = await this.apiClient.post('/collections', {
        collection: collectionData,
        workspace: workspaceId
      });
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async updateCollection(collectionId, collectionData) {
    try {
      const response = await this.apiClient.put(`/collections/${collectionId}`, {
        collection: collectionData
      });
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async deleteCollection(collectionId) {
    try {
      const response = await this.apiClient.delete(`/collections/${collectionId}`);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async getEnvironments(workspaceId = this.workspaceId) {
    try {
      const response = await this.apiClient.get('/environments', {
        params: { workspace: workspaceId }
      });
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async getEnvironment(environmentId) {
    try {
      const response = await this.apiClient.get(`/environments/${environmentId}`);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async createEnvironment(environmentData, workspaceId = this.workspaceId) {
    try {
      const response = await this.apiClient.post('/environments', {
        environment: environmentData,
        workspace: workspaceId
      });
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async updateEnvironment(environmentId, environmentData) {
    try {
      const response = await this.apiClient.put(`/environments/${environmentId}`, {
        environment: environmentData
      });
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async deleteEnvironment(environmentId) {
    try {
      const response = await this.apiClient.delete(`/environments/${environmentId}`);
      return { success: true, data: response.data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async syncCollectionToFile(collectionId, outputPath) {
    try {
      const collectionResult = await this.getCollection(collectionId);
      if (!collectionResult.success) {
        return collectionResult;
      }

      await fs.writeFile(outputPath, JSON.stringify(collectionResult.data.collection, null, 2));
      return { 
        success: true, 
        message: `Collection synced to ${outputPath}`,
        collection: collectionResult.data.collection 
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async syncEnvironmentToFile(environmentId, outputPath) {
    try {
      const environmentResult = await this.getEnvironment(environmentId);
      if (!environmentResult.success) {
        return environmentResult;
      }

      await fs.writeFile(outputPath, JSON.stringify(environmentResult.data.environment, null, 2));
      return { 
        success: true, 
        message: `Environment synced to ${outputPath}`,
        environment: environmentResult.data.environment 
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Newman Execution Methods (existing functionality)
  static async runCollection(collectionPath, environmentPath, options = {}) {
    const {
      reporter = "cli,html,junitfull",
      outputDir = "reports/postman",
      bailOnFailure = false,
      timeout = "30s",
      delay = "1s",
    } = options;

    // Ensure output directory exists
    await this.ensureDirectoryExists(outputDir);

    const command = [
      "newman run",
      `"${collectionPath}"`,
      environmentPath ? `-e "${environmentPath}"` : "",
      `-r ${reporter}`,
      `--reporter-html-export ${outputDir}/newman-report.html`,
      `--reporter-junitfull-export ${outputDir}/newman-report.xml`,
      `--timeout-request ${timeout}`,
      `--delay-request ${delay}`,
      bailOnFailure ? "--bail" : "",
    ]
      .filter(Boolean)
      .join(" ");

    try {
      const { stdout, stderr } = await execAsync(command, {
        cwd: process.cwd(),
        shell: "powershell.exe",
      });
      return {
        success: true,
        output: stdout,
        error: stderr,
        reportPath: path.join(outputDir, "newman-report.html"),
      };
    } catch (error) {
      return {
        success: false,
        output: error.stdout,
        error: error.stderr,
        reportPath: null,
      };
    }
  }

  static async validateCollection(collectionPath) {
    try {
      const collectionData = await fs.readFile(collectionPath, "utf8");
      const collection = JSON.parse(collectionData);

      if (!collection.info || !collection.item) {
        throw new Error("Invalid Postman collection format");
      }

      return { valid: true, collection };
    } catch (error) {
      return { valid: false, error: error.message };
    }
  }

  static async syncEnvironmentFromEnv(envFilePath, postmanEnvPath) {
    try {
      const envContent = await fs.readFile(envFilePath, "utf8");
      const envVars = {};

      envContent.split("\n").forEach((line) => {
        const [key, value] = line.split("=");
        if (key && value) {
          envVars[key.trim()] = value.trim();
        }
      });

      const postmanEnvContent = await fs.readFile(postmanEnvPath, "utf8");
      const postmanEnv = JSON.parse(postmanEnvContent);

      postmanEnv.values.forEach((variable) => {
        if (envVars[variable.key]) {
          variable.value = envVars[variable.key];
        }
      });

      await fs.writeFile(postmanEnvPath, JSON.stringify(postmanEnv, null, 2));

      return { success: true, updatedVars: Object.keys(envVars) };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static async runAllCollections(collectionsDir, environment, options = {}) {
    try {
      const files = await fs.readdir(collectionsDir);
      const collectionFiles = files.filter((file) =>
        file.endsWith(".postman_collection.json")
      );

      const results = [];

      for (const collectionFile of collectionFiles) {
        const collectionPath = path.join(collectionsDir, collectionFile);
        const result = await this.runCollection(
          collectionPath,
          environment,
          options
        );
        results.push({
          collection: collectionFile,
          ...result,
        });
      }

      return { success: true, results };
    } catch (error) {
      return { success: false, error: error.message, results: [] };
    }
  }

  static async generateCollectionFromPlaywrightTests(testDir, outputPath) {
    const collection = {
      info: {
        name: "Generated from Playwright Tests",
        description:
          "Auto-generated Postman collection from Playwright API tests",
        schema:
          "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
      },
      item: [],
    };

    try {
      const files = await fs.readdir(testDir);
      const apiTestFiles = files.filter((file) => file.endsWith(".spec.js"));

      for (const file of apiTestFiles) {
        const testContent = await fs.readFile(path.join(testDir, file), "utf8");
        const apiCalls = this.extractApiCallsFromTest(testContent);

        if (apiCalls.length > 0) {
          collection.item.push({
            name: file.replace(".spec.js", ""),
            item: apiCalls,
          });
        }
      }

      await fs.writeFile(outputPath, JSON.stringify(collection, null, 2));
      return { success: true, collection };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  static extractApiCallsFromTest(testContent) {
    const apiCalls = [];
    const patterns = {
      post: /request\.post\(['"`]([^'"`]+)['"`]/g,
      get: /request\.get\(['"`]([^'"`]+)['"`]/g,
      put: /request\.put\(['"`]([^'"`]+)['"`]/g,
      delete: /request\.delete\(['"`]([^'"`]+)['"`]/g,
    };

    Object.entries(patterns).forEach(([method, pattern]) => {
      let match;
      while ((match = pattern.exec(testContent)) !== null) {
        apiCalls.push({
          name: `${method.toUpperCase()} ${match[1]}`,
          request: {
            method: method.toUpperCase(),
            url: {
              raw: `{{baseUrl}}${match[1]}`,
              host: ["{{baseUrl}}"],
              path: match[1].split("/").filter((p) => p),
            },
          },
        });
      }
    });

    return apiCalls;
  }

  static async ensureDirectoryExists(dirPath) {
    try {
      await fs.access(dirPath);
    } catch {
      await fs.mkdir(dirPath, { recursive: true });
    }
  }
}
