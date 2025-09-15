# Postman MCP Server Integration Setup

This guide explains how to set up and use the Postman MCP (Model Context Protocol) Server integration with your automation framework.

## Overview

The Postman MCP Server integration provides:
- **AI-powered collection management** via VS Code extensions
- **Seamless API testing workflows** with Claude/GitHub Copilot
- **Automated collection synchronization** between Postman cloud and local files
- **Newman execution** through MCP tools
- **Full Postman API access** for CRUD operations

## Prerequisites

1. **Postman Account** with API access
2. **VS Code** with Claude/GitHub Copilot extension
3. **Node.js 18+** installed
4. **Docker** (optional, for containerized MCP server)

## Quick Setup

### 1. Get Postman API Key

1. Go to [Postman API Keys](https://postman.com/settings/me/api-keys)
2. Click "Generate API Key"
3. Copy the generated key
4. Add it to your `.env` file:

```bash
POSTMAN_API_KEY=PMAK-your-api-key-here
POSTMAN_WORKSPACE_ID=your-workspace-id
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure VS Code

The framework includes `.vscode/mcp.json` with two server options:

**Option A: Streamable HTTP (Recommended)**
- Uses Postman's hosted MCP server
- No local server setup required
- Automatic updates

**Option B: Local Server**  
- Runs your own MCP server instance
- Full control and customization
- Better for development

### 4. Test Integration

```bash
# Test Postman API connection
npm run mcp:test

# Start local MCP server (if using local option)  
npm run mcp:start

# Development mode with auto-restart
npm run mcp:dev
```

## Available MCP Tools

Once connected, your AI assistant can use these tools:

### Collection Management
- `get_collections` - List all collections in workspace
- `get_collection` - Get specific collection details
- `create_collection` - Create new collection
- `sync_collection_to_file` - Download collection to local file

### Environment Management  
- `get_environments` - List all environments
- `get_environment` - Get specific environment details

### Test Execution
- `run_collection` - Execute collection with Newman
- `validate_collection` - Validate local collection file

### Workspace Operations
- `get_workspaces` - List accessible workspaces

## Usage Examples

### With Claude in VS Code

**Create a new collection:**
```
Create a new Postman collection called "User Management API" with description "CRUD operations for user management"
```

**Run existing tests:**
```  
Run the auth-api collection with the development environment and generate an HTML report
```

**Sync from Postman:**
```
Download the collection with ID "12345" to ./collections/user-management.json
```

### Command Line Usage

```bash
# List all collections
node -e "
import { PostmanUtils } from './utils/postmanUtils.js';
const pm = new PostmanUtils();
const result = await pm.getCollections();
console.log(result);
"

# Run collection with Newman
npm run test:postman

# Sync collection from Postman cloud
node -e "
import { PostmanUtils } from './utils/postmanUtils.js';
const pm = new PostmanUtils();
await pm.syncCollectionToFile('collection-id', './collections/new-collection.json');
"
```

## Docker Integration

### Start MCP Server in Docker

```bash
# Start MCP server with Docker profile
docker-compose --profile mcp up -d

# Check server health
curl http://localhost:3001/health

# View server logs
docker-compose logs mcp-server
```

### Environment Variables for Docker

Add to your `.env`:
```bash
MCP_SERVER_PORT=3001
MCP_SERVER_HOST=localhost  
MCP_LOG_LEVEL=info
```

## VS Code Configuration Details

The `.vscode/mcp.json` file contains:

```json
{
  "mcpServers": {
    "postman-api-streamable": {
      "type": "sse",
      "url": "https://mcp.postman.com/mcp", 
      "headers": {
        "Authorization": "Bearer ${input:postman-api-key}"
      }
    },
    "postman-api-http-server": {
      "command": "node",
      "args": ["utils/mcpServer.js"],
      "env": {
        "POSTMAN_API_KEY": "${input:postman-api-key}"
      }
    }
  },
  "defaultServer": "postman-api-streamable"
}
```

## Advanced Configuration

### Custom MCP Server

To customize the MCP server, edit `utils/mcpServer.js`:

```javascript
// Add new tools
{
  name: "custom_operation",
  description: "Your custom operation",
  inputSchema: {
    // Define schema
  }
}
```

### Newman Integration

The MCP server integrates with Newman for test execution:

```javascript
// Custom Newman options
const newmanOptions = {
  reporter: 'cli,html,json',
  timeout: '60s',
  delay: '500ms',
  bailOnFailure: false
};
```

### Jira Integration

Combine with existing Jira integration:

```bash
# Create Jira issue from failed test
npm run jira:create:bug

# Link test execution to Jira  
npm run jira:create:test-execution
```

## Troubleshooting

### Common Issues

**1. API Key Authentication Failed**
```bash
Error: "Client must be authenticated to access this resource"
```
- Verify API key is correct in `.env`
- Check key has required permissions
- Regenerate key if necessary

**2. VS Code MCP Connection Failed**  
```bash
Error: "Failed to connect to MCP server"
```
- Ensure VS Code extension is updated
- Check `.vscode/mcp.json` configuration
- Try streamable HTTP server option

**3. Local Server Won't Start**
```bash
Error: "Port already in use"  
```
- Change `MCP_SERVER_PORT` in `.env`
- Check for conflicting processes
- Use Docker option instead

**4. Newman Execution Failed**
```bash
Error: "Collection file not found"
```
- Check file paths are correct
- Ensure collections directory exists
- Sync collection from Postman first

### Debug Mode

Enable debug logging:

```bash
# Set debug environment
export MCP_LOG_LEVEL=debug

# Run with verbose output
npm run mcp:dev -- --verbose
```

## Integration Workflows

### Typical Development Flow

1. **Design APIs** in Postman web app
2. **Sync collections** to local files via MCP
3. **Run tests** with Newman integration  
4. **Create Jira issues** for failures automatically
5. **Update collections** through AI assistant
6. **Deploy** with CI/CD pipelines

### CI/CD Integration

The GitHub Actions workflows support MCP:

```yaml
- name: Test Postman Collections
  run: npm run test:postman:all
  env:
    POSTMAN_API_KEY: ${{ secrets.POSTMAN_API_KEY }}

- name: Sync Collections  
  run: npm run mcp:sync
  env:
    POSTMAN_API_KEY: ${{ secrets.POSTMAN_API_KEY }}
```

## Security Considerations

- **API Keys**: Store in environment variables, never commit to code
- **Network Access**: MCP server only binds to localhost by default
- **Rate Limits**: Postman API has rate limits, implement backoff
- **Workspace Access**: Use separate workspaces for different environments

## Performance Tips

- **Use streamable HTTP** for better performance
- **Cache collections** locally when possible
- **Batch API operations** to reduce network calls
- **Use Docker** for consistent environment

## Support

For issues and questions:

1. Check this documentation
2. Review logs with `MCP_LOG_LEVEL=debug`
3. Test with `npm run mcp:test`  
4. Check [Postman MCP documentation](https://learning.postman.com/docs/developer/postman-api/postman-mcp-server/)
5. File issues in project repository

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run mcp:start` | Start local MCP server |
| `npm run mcp:dev` | Start MCP server in development mode |
| `npm run mcp:test` | Test MCP integration |
| `npm run test:postman` | Run Postman collections with Newman |
| `docker-compose --profile mcp up` | Start MCP server in Docker |