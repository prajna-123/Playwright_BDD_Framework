import type { LaunchOptions } from 'playwright';
import { appConfig, type BrowserName } from './config/config';

export interface PlaywrightRuntimeConfig {
  browserName: BrowserName;
  launchOptions: LaunchOptions;
  baseUrl: string;
  timeoutMs: number;
}

// These settings are consumed by the Cucumber hooks; Playwright Test is not the runner.
export const playwrightConfig: PlaywrightRuntimeConfig = {
  browserName: appConfig.browserName,
  launchOptions: {
    headless: appConfig.headless,
    ...(appConfig.browserChannel ? { channel: appConfig.browserChannel } : {})
  },
  baseUrl: appConfig.baseUrl,
  timeoutMs: appConfig.timeoutMs
};
