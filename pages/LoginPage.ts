import type { Page } from 'playwright';
import { appConfig, getCredentials } from '../config/config';

// Page Object Model: selectors and page-specific UI behavior stay together here.
export class LoginPage {
  private readonly usernameInput: ReturnType<Page['locator']>;
  private readonly passwordInput: ReturnType<Page['locator']>;
  private readonly loginButton: ReturnType<Page['locator']>;
  private readonly inventoryHeading: ReturnType<Page['locator']>;
  private readonly errorMessage: ReturnType<Page['locator']>;

  constructor(private readonly page: Page) {
    this.usernameInput = page.locator('[data-test="username"]');
    this.passwordInput = page.locator('[data-test="password"]');
    this.loginButton = page.locator('[data-test="login-button"]');
    this.inventoryHeading = page.locator('.title');
    this.errorMessage = page.locator('[data-test="error"]');
  }

  async navigateToLoginPage(): Promise<void> {
    await this.page.goto(appConfig.baseUrl);
  }

  async enterUsername(username: string): Promise<void> {
    await this.usernameInput.fill(username);
  }

  async enterPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  async enterValidCredentials(): Promise<void> {
    const credentials = getCredentials();
    await this.enterUsername(credentials.username);
    await this.enterPassword(credentials.password);
  }

  async clickLogin(): Promise<void> {
    await this.loginButton.click();
  }

  async verifySuccessfulLogin(): Promise<void> {
    await this.page.waitForURL('**/inventory.html');
    await this.inventoryHeading.waitFor({ state: 'visible' });
    const heading = (await this.inventoryHeading.innerText()).trim();
    if (heading !== 'Products') {
      throw new Error(`Expected the inventory heading to be "Products", but found "${heading}".`);
    }
  }

  async verifyInvalidLogin(): Promise<void> {
    await this.errorMessage.waitFor({ state: 'visible' });
    const message = (await this.errorMessage.innerText()).trim();
    if (!message.includes('Username and password do not match')) {
      throw new Error(`Expected an invalid-credentials message, but found "${message}".`);
    }
  }
}
