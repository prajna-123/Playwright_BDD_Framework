# Playwright + Cucumber BDD Framework

A beginner-friendly UI automation framework for SauceDemo. Cucumber runs the Gherkin scenarios, and Playwright controls the browser. The framework does not use Playwright Test to execute scenarios.

## A. Project architecture

```text
playwright-bdd-framework/
├── features/login.feature             # Gherkin feature and tagged scenarios
├── step-definitions/login.steps.ts    # Connects Gherkin steps to page methods
├── pages/LoginPage.ts                 # Login page selectors, actions, and checks
├── hooks/hooks.ts                     # Per-scenario browser setup, screenshots, and cleanup
├── config/config.ts                   # Loads qa/uat settings and validates configuration
├── config/.env.qa                     # QA environment variables
├── config/.env.uat                    # UAT environment variables
├── test-runner/runner.ts              # Runs Cucumber and generates the HTML report
├── utils/html-report.ts               # Converts Cucumber JSON into readable HTML
├── reports/                           # Cucumber JSON and HTML report output
├── screenshots/                       # Screenshots captured for failed scenarios
├── cucumber.js                        # Cucumber TypeScript support and feature discovery
├── playwright.config.ts               # Browser and timeout settings consumed by hooks
├── tsconfig.json                      # TypeScript compiler options
├── package.json                       # Dependencies and npm scripts
└── README.md                          # Setup and usage instructions
```

## B. Installation

From the project root:

```bash
npm install
```

## C. Install Playwright browsers

Install the Chromium browser used by default:

```bash
npx playwright install chromium
```

For another configured browser, use `npx playwright install firefox` or `npx playwright install webkit`.

## D. Configure environments

Edit `config/.env.qa` or `config/.env.uat`:

```dotenv
BASE_URL=https://www.saucedemo.com
USERNAME=standard_user
PASSWORD=secret_sauce
BROWSER=chromium
HEADLESS=true
TIMEOUT=30000
```

Select the environment with `TEST_ENV=qa` or `TEST_ENV=uat`. QA is the default. Variables already present in the process environment generally take precedence over values in the selected file. On Windows, `USERNAME` is also the OS account variable, so the framework uses the selected environment file's login when it detects that default account value. The supplied `.env` files are ignored by Git so local credentials are not committed.

For GitHub Actions, add repository secrets named `BDD_USERNAME` and `BDD_PASSWORD`. The workflows use them to create the ignored QA environment file for each run.

PowerShell example:

```powershell
$env:TEST_ENV = "uat"
npm run test:bdd
```

Supported browser values are `chromium`, `firefox`, and `webkit`; `HEADLESS` accepts `true` or `false`; `TIMEOUT` is a positive number of milliseconds. If your organization blocks Playwright's downloaded browser, you can select an installed, approved browser channel with `BROWSER_CHANNEL=chrome` or `BROWSER_CHANNEL=msedge`. For example, in PowerShell:

```powershell
$env:BROWSER_CHANNEL = "chrome"
npm run test:bdd:headed -- --tags "@smoke"
```

This uses the installed browser only if it is available and permitted by your organization's application-control policy; the framework does not bypass that policy.

## E. Execute all BDD tests

```bash
npm run test:bdd
```

The runner executes every feature under `features/`, writes Cucumber JSON to `reports/cucumber-report.json`, and generates `reports/cucumber-report.html`.

## F. Execute a specific feature

With the framework runner:

```bash
npm run test:bdd -- features/login.feature
```

Or directly through Cucumber:

```bash
npx cucumber-js features/login.feature
```

## G. Execute a specific scenario or tag

Run scenarios marked `@smoke`:

```bash
npx cucumber-js --tags "@smoke"
```

Run scenarios marked `@regression`:

```bash
npx cucumber-js --tags "@regression"
```

Run a scenario by its name:

```bash
npx cucumber-js --name "Successful login with valid credentials"
```

The same Cucumber arguments can be passed through the report-generating runner, for example `npm run test:bdd -- --tags "@smoke"`.

## H. Run in headed mode

```bash
npm run test:bdd:headed
```

This sets `HEADLESS=false` for that run. The environment setting can also be changed in the selected `.env` file.

## I. Generate/view the HTML report

The normal runner generates the report automatically. To explicitly request report mode:

```bash
npm run test:bdd:html
```

Open `reports/cucumber-report.html` in a browser. The report includes features, scenarios, individual step results, duration, failure messages, and screenshots embedded for failed scenarios.

## J. Failure screenshots

An `After` hook checks the Cucumber scenario result. If it failed, the hook saves a full-page PNG in `screenshots/` and attaches the image to Cucumber's JSON output. The HTML report embeds that attachment. The hook closes the page, browser context, and browser even if screenshot capture or cleanup encounters an error.

## K. End-to-end execution flow

```text
Feature File
     ↓
Cucumber
     ↓
Step Definition
     ↓
Page Object
     ↓
Playwright
     ↓
Browser
     ↓
Application
     ↓
Cucumber Report
```

The feature describes behavior in Gherkin. Cucumber matches each step to a TypeScript step definition, which calls a method on `LoginPage`. The page object uses Playwright's `Page` API to interact with the browser tab. Each scenario receives a fresh browser context from the hooks. Cucumber records the results and attachments, and the runner transforms the JSON result into the HTML report.
