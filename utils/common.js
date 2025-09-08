// utils/common.js
import { exec } from "child_process";
import { promisify } from "util";
import fs from "fs/promises";
import path from "path";

export const execAsync = promisify(exec);

export const ensureDirectoryExists = async (dirPath) => {
  try {
    await fs.access(dirPath);
  } catch {
    await fs.mkdir(dirPath, { recursive: true });
  }
};

export const fileExists = async (filePath) => {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
};

export const getWindowsPath = (relativePath) => {
  return path.resolve(relativePath).replace(/\//g, "\\");
};