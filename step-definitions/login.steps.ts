import { Given, When, Then } from '@cucumber/cucumber';
import type { ScenarioWorld } from '../hooks/hooks';

function getLoginPage(world: ScenarioWorld) {
  if (!world.loginPage) {
    throw new Error('The login page is not initialized. Check that the Before hook completed.');
  }
  return world.loginPage;
}

// Step definitions connect readable Gherkin phrases to reusable page-object actions.
Given('I navigate to the login page', async function (this: ScenarioWorld): Promise<void> {
  await getLoginPage(this).navigateToLoginPage();
});

When('I enter valid username and password', async function (this: ScenarioWorld): Promise<void> {
  await getLoginPage(this).enterValidCredentials();
});

When('I enter invalid username and password', async function (this: ScenarioWorld): Promise<void> {
  const loginPage = getLoginPage(this);
  await loginPage.enterUsername('invalid_user');
  await loginPage.enterPassword('invalid_password');
});

When('I click the login button', async function (this: ScenarioWorld): Promise<void> {
  await getLoginPage(this).clickLogin();
});

Then('I should be successfully logged in', async function (this: ScenarioWorld): Promise<void> {
  await getLoginPage(this).verifySuccessfulLogin();
});

Then('I should see an invalid login error', async function (this: ScenarioWorld): Promise<void> {
  await getLoginPage(this).verifyInvalidLogin();
});
