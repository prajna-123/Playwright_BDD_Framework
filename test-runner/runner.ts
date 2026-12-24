import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ensureOutputDirectories } from '../config/config';
import { generateHtmlReport } from '../utils/html-report';

// Cucumber executes feature steps; this wrapper adds convenient flags and builds the HTML report afterward.
function main(): void {
  ensureOutputDirectories();

  const forwardedArguments: string[] = [];
  for (const argument of process.argv.slice(2)) {
    if (argument === '--headed') {
      process.env.HEADLESS = 'false';
    } else if (argument === '--headless') {
      process.env.HEADLESS = 'true';
    } else if (argument !== '--html') {
      forwardedArguments.push(argument);
    }
  }

  const cucumberCli = path.resolve(
    process.cwd(),
    'node_modules',
    '@cucumber',
    'cucumber',
    'bin',
    'cucumber.js'
  );
  if (!fs.existsSync(cucumberCli)) {
    throw new Error('Cucumber CLI was not found. Run "npm install" before starting the tests.');
  }

  const cucumberResult = spawnSync(process.execPath, [cucumberCli, ...forwardedArguments], {
    cwd: process.cwd(),
    env: process.env,
    stdio: 'inherit'
  });

  if (cucumberResult.error) {
    throw cucumberResult.error;
  }

  const jsonReport = path.resolve(process.cwd(), 'reports', 'cucumber-report.json');
  if (!fs.existsSync(jsonReport)) {
    throw new Error(`Cucumber did not create the expected JSON report: ${jsonReport}`);
  }

  const htmlReport = path.resolve(process.cwd(), 'reports', 'cucumber-report.html');
  generateHtmlReport(jsonReport, htmlReport);
  console.log(`HTML report created: ${htmlReport}`);

  process.exitCode = cucumberResult.status ?? 1;
}

main();
