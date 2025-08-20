import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export class DockerUtils {
  static async startEnvironment() {
    // Windows-specific Docker commands
    await execAsync("docker-compose up -d", {
      shell: "powershell.exe",
      cwd: process.cwd(),
    });
    await this.waitForService("test-app", 3000);
  }

  static async stopEnvironment() {
    await execAsync("docker-compose down", {
      shell: "powershell.exe",
      cwd: process.cwd(),
    });
  }

  static async waitForService(serviceName, port, timeout = 30000) {
    const start = Date.now();
    while (Date.now() - start < timeout) {
      try {
        // Windows-compatible health check
        await execAsync(
          `docker-compose exec ${serviceName} curl -f http://localhost:${port}/health`,
          { shell: "powershell.exe" }
        );
        return true;
      } catch (error) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }
    }
    throw new Error(`Service ${serviceName} did not start within ${timeout}ms`);
  }

  static async getDockerLogs(serviceName) {
    const { stdout } = await execAsync(`docker-compose logs ${serviceName}`, {
      shell: "powershell.exe",
    });
    return stdout;
  }
}
