// utils/dockerUtils.js
import { exec } from "child_process";
import { promisify } from "util";
import axios from "axios";

const execAsync = promisify(exec);

export class DockerUtils {
  static async startEnvironment(options = {}) {
    const { 
      profile = null, 
      services = null, 
      detached = true,
      timeout = 120000 
    } = options;
    
    console.log('Starting Docker environment...');
    
    try {
      let command = 'docker-compose up';
      if (detached) command += ' -d';
      if (profile) command += ` --profile ${profile}`;
      if (services) command += ` ${services}`;
      
      const { stdout, stderr } = await execAsync(command, {
        shell: process.platform === 'win32' ? 'powershell.exe' : 'bash',
        cwd: process.cwd(),
        timeout: timeout
      });
      
      console.log('Docker services starting:', stdout);
      if (stderr) console.warn('Docker warnings:', stderr);
      
      // Wait for core services
      await this.waitForService('test-app', 3000, 60000);
      console.log('Docker environment ready!');
      
    } catch (error) {
      console.error('Failed to start Docker environment:', error.message);
      throw error;
    }
  }

  static async stopEnvironment(options = {}) {
    const { removeVolumes = false, removeImages = false } = options;
    
    console.log('Stopping Docker environment...');
    
    try {
      let command = 'docker-compose down';
      if (removeVolumes) command += ' -v';
      if (removeImages) command += ' --rmi all';
      
      const { stdout } = await execAsync(command, {
        shell: process.platform === 'win32' ? 'powershell.exe' : 'bash',
        cwd: process.cwd(),
      });
      
      console.log('Docker environment stopped:', stdout);
      
    } catch (error) {
      console.error('Failed to stop Docker environment:', error.message);
      throw error;
    }
  }

  static async waitForService(serviceName, port, timeout = 60000) {
    const start = Date.now();
    const url = `http://localhost:${port}/health`;
    
    console.log(`Waiting for ${serviceName} service at ${url}...`);
    
    while (Date.now() - start < timeout) {
      try {
        const response = await axios.get(url, { 
          timeout: 5000,
          validateStatus: (status) => status === 200
        });
        
        if (response.status === 200) {
          console.log(`Service ${serviceName} is ready!`);
          return true;
        }
      } catch (error) {
        // Service not ready yet, continue waiting
        await new Promise((resolve) => setTimeout(resolve, 2000));
      }
    }
    
    // Try to get service logs for debugging
    try {
      const logs = await this.getDockerLogs(serviceName);
      console.error(`Service logs for ${serviceName}:`, logs);
    } catch (logError) {
      console.error('Could not retrieve service logs:', logError.message);
    }
    
    throw new Error(`Service ${serviceName} did not start within ${timeout}ms at ${url}`);
  }

  static async getDockerLogs(serviceName, options = {}) {
    const { tail = 50, follow = false } = options;
    
    try {
      let command = `docker-compose logs --tail=${tail}`;
      if (follow) command += ' -f';
      command += ` ${serviceName}`;
      
      const { stdout, stderr } = await execAsync(command, {
        shell: process.platform === 'win32' ? 'powershell.exe' : 'bash',
        cwd: process.cwd(),
      });
      
      return stdout || stderr;
    } catch (error) {
      console.error(`Failed to get logs for ${serviceName}:`, error.message);
      throw error;
    }
  }

  static async getServiceStatus() {
    try {
      const { stdout } = await execAsync('docker-compose ps', {
        shell: process.platform === 'win32' ? 'powershell.exe' : 'bash',
        cwd: process.cwd(),
      });
      
      return stdout;
    } catch (error) {
      console.error('Failed to get service status:', error.message);
      throw error;
    }
  }

  static async runTests(testType = 'playwright', options = {}) {
    const { profile = 'test' } = options;
    
    try {
      console.log(`Running ${testType} tests...`);
      
      let command;
      switch (testType) {
        case 'playwright':
          command = `docker-compose --profile ${profile} run --rm playwright-runner`;
          break;
        case 'newman':
          command = `docker-compose --profile ${profile} run --rm newman-runner`;
          break;
        case 'all':
          await this.runTests('playwright', options);
          await this.runTests('newman', options);
          return;
        default:
          throw new Error(`Unknown test type: ${testType}`);
      }
      
      const { stdout, stderr } = await execAsync(command, {
        shell: process.platform === 'win32' ? 'powershell.exe' : 'bash',
        cwd: process.cwd(),
        timeout: 300000 // 5 minutes
      });
      
      console.log(`${testType} test results:`, stdout);
      if (stderr) console.warn(`${testType} test warnings:`, stderr);
      
    } catch (error) {
      console.error(`Failed to run ${testType} tests:`, error.message);
      throw error;
    }
  }

  static async cleanupEnvironment() {
    console.log('Cleaning up Docker environment...');
    
    try {
      // Stop and remove containers, networks, and volumes
      await this.stopEnvironment({ removeVolumes: true });
      
      // Remove unused images and networks
      await execAsync('docker system prune -f', {
        shell: process.platform === 'win32' ? 'powershell.exe' : 'bash',
      });
      
      console.log('Docker environment cleaned up!');
      
    } catch (error) {
      console.error('Failed to cleanup Docker environment:', error.message);
      throw error;
    }
  }
}
