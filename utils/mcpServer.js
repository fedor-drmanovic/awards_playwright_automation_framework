// utils/mcpServer.js
import http from 'http';
import url from 'url';
import { PostmanUtils } from "./postmanUtils.js";
import dotenv from "dotenv";

dotenv.config();

class PostmanMCPServer {
  constructor() {
    this.port = process.env.MCP_SERVER_PORT || 3001;
    this.host = process.env.MCP_SERVER_HOST || 'localhost';
    this.postmanUtils = new PostmanUtils();
    
    this.tools = [
      {
        name: "get_collections",
        description: "Get all collections from Postman workspace",
        inputSchema: {
          type: "object",
          properties: {
            workspace_id: { type: "string", description: "Optional workspace ID" }
          }
        }
      },
      {
        name: "get_collection", 
        description: "Get a specific collection by ID",
        inputSchema: {
          type: "object",
          properties: {
            collection_id: { type: "string", description: "Collection ID to retrieve" }
          },
          required: ["collection_id"]
        }
      },
      {
        name: "run_collection",
        description: "Run a Postman collection using Newman", 
        inputSchema: {
          type: "object",
          properties: {
            collection_path: { type: "string", description: "Path to collection file" },
            environment_path: { type: "string", description: "Optional environment file path" }
          },
          required: ["collection_path"]
        }
      },
      {
        name: "get_workspaces",
        description: "Get all accessible Postman workspaces",
        inputSchema: { type: "object", properties: {} }
      }
    ];
  }

  createServer() {
    return http.createServer(async (req, res) => {
      // Enable CORS
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Content-Type', 'application/json');

      if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
      }

      const parsedUrl = url.parse(req.url, true);

      try {
        switch (parsedUrl.pathname) {
          case '/health':
            res.writeHead(200);
            res.end(JSON.stringify({ 
              status: 'OK', 
              service: 'postman-mcp-server',
              timestamp: new Date().toISOString() 
            }));
            break;

          case '/tools':
            if (req.method === 'GET') {
              res.writeHead(200);
              res.end(JSON.stringify({ tools: this.tools }));
            } else {
              res.writeHead(405);
              res.end(JSON.stringify({ error: 'Method not allowed' }));
            }
            break;

          case '/call':
            if (req.method === 'POST') {
              let body = '';
              req.on('data', chunk => body += chunk);
              req.on('end', async () => {
                try {
                  const { tool, arguments: args } = JSON.parse(body);
                  const result = await this.handleToolCall(tool, args);
                  res.writeHead(200);
                  res.end(JSON.stringify(result));
                } catch (error) {
                  res.writeHead(400);
                  res.end(JSON.stringify({ error: error.message }));
                }
              });
            } else {
              res.writeHead(405);
              res.end(JSON.stringify({ error: 'Method not allowed' }));
            }
            break;

          default:
            res.writeHead(404);
            res.end(JSON.stringify({ error: 'Not found' }));
        }
      } catch (error) {
        res.writeHead(500);
        res.end(JSON.stringify({ error: error.message }));
      }
    });
  }

  async handleToolCall(toolName, args) {
    console.log(`Executing tool: ${toolName}`, args);
    
    try {
      switch (toolName) {
        case 'get_collections':
          return await this.handleGetCollections(args);
        
        case 'get_collection':
          return await this.handleGetCollection(args);
          
        case 'run_collection':
          return await this.handleRunCollection(args);
          
        case 'get_workspaces':
          return await this.handleGetWorkspaces(args);
          
        default:
          throw new Error(`Unknown tool: ${toolName}`);
      }
    } catch (error) {
      console.error(`Tool execution error:`, error);
      return { success: false, error: error.message };
    }
  }

  async handleGetCollections(args) {
    const result = await this.postmanUtils.getCollections(args.workspace_id);
    
    if (result.success) {
      return {
        success: true,
        content: `Found ${result.data.collections.length} collections:\n` +
                result.data.collections.map(c => `- ${c.name} (${c.id})`).join('\n')
      };
    } else {
      return { success: false, error: result.error };
    }
  }

  async handleGetCollection(args) {
    const result = await this.postmanUtils.getCollection(args.collection_id);
    
    if (result.success) {
      return {
        success: true,
        content: `Collection: ${result.data.collection.info.name}\n` +
                `Description: ${result.data.collection.info.description || 'N/A'}\n` +
                `Requests: ${result.data.collection.item?.length || 0}`
      };
    } else {
      return { success: false, error: result.error };
    }
  }

  async handleRunCollection(args) {
    const result = await PostmanUtils.runCollection(
      args.collection_path,
      args.environment_path
    );

    if (result.success) {
      return {
        success: true,
        content: `Collection run completed.\nReport: ${result.reportPath || 'N/A'}\nOutput: ${result.output}`
      };
    } else {
      return { success: false, error: result.error };
    }
  }

  async handleGetWorkspaces(args) {
    const result = await this.postmanUtils.getWorkspaces();
    
    if (result.success) {
      return {
        success: true,
        content: `Found ${result.data.workspaces.length} workspaces:\n` +
                result.data.workspaces.map(w => `- ${w.name} (${w.id})`).join('\n')
      };
    } else {
      return { success: false, error: result.error };
    }
  }

  start() {
    const server = this.createServer();
    
    server.listen(this.port, this.host, () => {
      console.log(`🚀 Postman MCP Server running on http://${this.host}:${this.port}`);
      console.log(`📊 Health check: http://${this.host}:${this.port}/health`);
      console.log(`🔧 Tools endpoint: http://${this.host}:${this.port}/tools`);
      console.log(`📞 Call endpoint: http://${this.host}:${this.port}/call`);
    });

    return server;
  }
}

// Start server if run directly
if (process.argv[1] && import.meta.url === `file://${process.argv[1].replace(/\\/g, '/')}`) {
  const server = new PostmanMCPServer();
  server.start();
}

export { PostmanMCPServer };