import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import dotenv from 'dotenv';

export type BrowserName = 'chromium' | 'firefox' | 'webkit';
export type BrowserChannel = 'chrome' | 'msedge';

const testEnvironment = process.env.TEST_ENV ?? 'qa';

if (testEnvironment !== 'qa' && testEnvironment !== 'uat') {
  throw new Error(`Unsupported TEST_ENV "${testEnvironment}". Use "qa" or "uat".`);
}

const environmentFile = path.resolve(process.cwd(), 'config', `.env.${testEnvironment}`);
const dotenvResult = dotenv.config({ path: environmentFile });

if (dotenvResult.error) {
  throw new Error(`Could not load environment file "${environmentFile}": ${dotenvResult.error.message}`);
}

function readBrowserName(): BrowserName {
  const browserName = (process.env.BROWSER ?? 'chromium').toLowerCase();

  if (browserName !== 'chromium' && browserName !== 'firefox' && browserName !== 'webkit') {
    throw new Error(`Unsupported BROWSER "${browserName}". Use chromium, firefox, or webkit.`);
  }

  return browserName;
}

function readBrowserChannel(): BrowserChannel | undefined {
  const browserChannel = process.env.BROWSER_CHANNEL?.toLowerCase();
  if (browserChannel === undefined || browserChannel === '') {
    return undefined;
  }
  if (browserChannel !== 'chrome' && browserChannel !== 'msedge') {
    throw new Error('BROWSER_CHANNEL must be "chrome" or "msedge".');
  }
  return browserChannel;
}

function readBoolean(name: string, defaultValue: boolean): boolean {
  const value = process.env[name];
  if (value === undefined) {
    return defaultValue;
  }

  if (value.toLowerCase() === 'true') {
    return true;
  }
  if (value.toLowerCase() === 'false') {
    return false;
  }

  throw new Error(`${name} must be "true" or "false".`);
}

function readTimeout(): number {
  const timeout = Number(process.env.TIMEOUT ?? 30000);
  if (!Number.isInteger(timeout) || timeout <= 0) {
    throw new Error('TIMEOUT must be a positive integer in milliseconds.');
  }
  return timeout;
}

export const appConfig = {
  environment: testEnvironment,
  baseUrl: process.env.BASE_URL ?? 'https://www.saucedemo.com',
  browserName: readBrowserName(),
  browserChannel: readBrowserChannel(),
  headless: readBoolean('HEADLESS', true),
  timeoutMs: readTimeout()
} as const;

export function getCredentials(): { username: string; password: string } {
  const processUsername = process.env.USERNAME?.trim();
  const windowsAccountName = process.platform === 'win32' ? os.userInfo().username : undefined;
  // Windows sets USERNAME to the signed-in account; use the selected .env login in that case.
  const username = processUsername?.toLowerCase() === windowsAccountName?.toLowerCase()
    ? dotenvResult.parsed?.USERNAME?.trim() ?? processUsername
    : processUsername;
  const password = process.env.PASSWORD;

  if (!username || !password) {
    throw new Error(
      `USERNAME and PASSWORD must be set in config/.env.${appConfig.environment} or the process environment.`
    );
  }

  return { username, password };
}

export function ensureOutputDirectories(): void {
  for (const directory of ['reports', 'screenshots']) {
    fs.mkdirSync(path.resolve(process.cwd(), directory), { recursive: true });
  }
}
