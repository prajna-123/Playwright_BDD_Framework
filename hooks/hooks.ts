import fs from 'node:fs';
import path from 'node:path';
import {
  After,
  Before,
  Status,
  World,
  setDefaultTimeout,
  setWorldConstructor,
  type IWorldOptions,
  type ITestCaseHookParameter
} from '@cucumber/cucumber';
import { chromium, firefox, webkit, type Browser, type BrowserContext, type Page, type BrowserType } from 'playwright';
import { playwrightConfig } from '../playwright.config';
import { ensureOutputDirectories } from '../config/config';
import { LoginPage } from '../pages/LoginPage';

setDefaultTimeout(playwrightConfig.timeoutMs);

// A Browser is the launched browser process; each scenario gets its own isolated BrowserContext.
export class ScenarioWorld extends World {
  browser?: Browser;
  context?: BrowserContext;
  // A Playwright Page represents the browser tab used by this scenario.
  page?: Page;
  loginPage?: LoginPage;

  constructor(options: IWorldOptions) {
    super(options);
  }

  async closeBrowserResources(): Promise<void> {
    try {
      await this.page?.close();
    } finally {
      try {
        await this.context?.close();
      } finally {
        await this.browser?.close();
      }
    }
  }
}

setWorldConstructor(ScenarioWorld);

const browserTypes: Record<typeof playwrightConfig.browserName, BrowserType> = {
  chromium,
  firefox,
  webkit
};

// Before runs for each scenario and creates a fresh browser context and page.
Before(async function (this: ScenarioWorld): Promise<void> {
  ensureOutputDirectories();
  this.browser = await browserTypes[playwrightConfig.browserName].launch(playwrightConfig.launchOptions);
  this.context = await this.browser.newContext();
  this.page = await this.context.newPage();
  this.page.setDefaultTimeout(playwrightConfig.timeoutMs);
  this.loginPage = new LoginPage(this.page);
});

// After attaches a failure screenshot when possible, then always attempts resource cleanup.
After(async function (this: ScenarioWorld, { result, pickle }: ITestCaseHookParameter): Promise<void> {
  try {
    if (result?.status === Status.FAILED && this.page) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const scenarioName = pickle.name.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '');
      const screenshotPath = path.resolve(
        process.cwd(),
        'screenshots',
        `${scenarioName || 'failed-scenario'}-${timestamp}.png`
      );
      const screenshot = await this.page.screenshot({ path: screenshotPath, fullPage: true });
      await this.attach(screenshot, 'image/png');
      console.error(`Failure screenshot saved to ${screenshotPath}`);
    }
  } finally {
    await this.closeBrowserResources();
  }
});
