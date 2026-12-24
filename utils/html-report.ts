import fs from 'node:fs';
import path from 'node:path';

interface CucumberResult {
  status?: string;
  duration?: number;
  error_message?: string;
}

interface CucumberEmbedding {
  data?: string;
  mime_type?: string;
}

interface CucumberStep {
  name?: string;
  keyword?: string;
  result?: CucumberResult;
  embeddings?: CucumberEmbedding[];
}

interface CucumberHook {
  result?: CucumberResult;
  embeddings?: CucumberEmbedding[];
}

interface CucumberScenario {
  name?: string;
  type?: string;
  tags?: Array<{ name?: string }>;
  steps?: CucumberStep[];
  before?: CucumberHook[];
  after?: CucumberHook[];
}

interface CucumberFeature {
  name?: string;
  elements?: CucumberScenario[];
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return entities[character];
  });
}

function formatDuration(nanoseconds: number): string {
  return `${(nanoseconds / 1_000_000_000).toFixed(2)} s`;
}

function scenarioStatus(scenario: CucumberScenario): 'passed' | 'failed' | 'skipped' {
  const results = [
    ...(scenario.steps ?? []).map((step) => step.result),
    ...(scenario.before ?? []).map((hook) => hook.result),
    ...(scenario.after ?? []).map((hook) => hook.result)
  ].filter((result): result is CucumberResult => result !== undefined);

  if (results.some((result) => result.status === 'failed' || result.status === 'ambiguous' || result.status === 'undefined')) {
    return 'failed';
  }
  if (results.some((result) => result.status === 'skipped' || result.status === 'pending')) {
    return 'skipped';
  }
  return 'passed';
}

function collectEmbeddings(scenario: CucumberScenario): CucumberEmbedding[] {
  return [
    ...(scenario.steps ?? []).flatMap((step) => step.embeddings ?? []),
    ...(scenario.before ?? []).flatMap((hook) => hook.embeddings ?? []),
    ...(scenario.after ?? []).flatMap((hook) => hook.embeddings ?? [])
  ].filter((embedding) => Boolean(embedding.data && embedding.mime_type?.startsWith('image/')));
}

function renderScenario(scenario: CucumberScenario): string {
  const steps = scenario.steps ?? [];
  const status = scenarioStatus(scenario);
  const duration = steps.reduce((total, step) => total + (step.result?.duration ?? 0), 0);
  const tags = (scenario.tags ?? []).map((tag) => tag.name ?? '').filter(Boolean).join(' ');
  const errors = [
    ...steps.map((step) => step.result?.error_message),
    ...(scenario.before ?? []).map((hook) => hook.result?.error_message),
    ...(scenario.after ?? []).map((hook) => hook.result?.error_message)
  ].filter((message): message is string => Boolean(message));

  const stepRows = steps.map((step) => {
    const stepStatus = step.result?.status ?? 'unknown';
    return `<li class="${escapeHtml(stepStatus)}"><span>${escapeHtml(step.keyword ?? '')}</span>${escapeHtml(step.name ?? '')}<strong>${escapeHtml(stepStatus)}</strong></li>`;
  }).join('');

  const screenshots = collectEmbeddings(scenario).map((embedding) => {
    const mimeType = embedding.mime_type ?? 'image/png';
    return `<img alt="Failure screenshot" src="data:${escapeHtml(mimeType)};base64,${embedding.data}">`;
  }).join('');

  const failureDetails = errors.length
    ? `<pre class="failure">${errors.map(escapeHtml).join('\n\n')}</pre>`
    : '';

  return `<article class="scenario ${status}">
    <header><div><h3>${escapeHtml(scenario.name ?? 'Unnamed scenario')}</h3>
    ${tags ? `<p class="tags">${escapeHtml(tags)}</p>` : ''}</div>
    <div class="summary"><span class="badge">${status}</span><span>${formatDuration(duration)}</span></div></header>
    <ol>${stepRows}</ol>${failureDetails}${screenshots ? `<div class="screenshots">${screenshots}</div>` : ''}
  </article>`;
}

// Cucumber's JSON output is transformed into a self-contained HTML report with inline failure screenshots.
export function generateHtmlReport(jsonPath: string, htmlPath: string): void {
  const features = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as CucumberFeature[];
  const scenarios = features.flatMap((feature) => feature.elements ?? []);
  const passed = scenarios.filter((scenario) => scenarioStatus(scenario) === 'passed').length;
  const failed = scenarios.filter((scenario) => scenarioStatus(scenario) === 'failed').length;
  const skipped = scenarios.length - passed - failed;
  const featureMarkup = features.map((feature) => {
    const featureScenarios = (feature.elements ?? []).map(renderScenario).join('');
    return `<section><h2>${escapeHtml(feature.name ?? 'Unnamed feature')}</h2>${featureScenarios}</section>`;
  }).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Cucumber BDD Test Report</title>
  <style>
    body{font:15px/1.5 Arial,sans-serif;max-width:1050px;margin:32px auto;padding:0 20px;color:#202124}
    h1{margin-bottom:4px}h2{border-bottom:1px solid #ddd;padding-bottom:8px}
    .totals,.summary{display:flex;gap:14px;align-items:center}.scenario{border:1px solid #ddd;border-left:5px solid #888;border-radius:5px;margin:16px 0;padding:16px}
    .scenario.passed{border-left-color:#218838}.scenario.failed{border-left-color:#c62828}.scenario.skipped{border-left-color:#c88700}
    header{display:flex;justify-content:space-between;gap:16px}h3{margin:0}.tags{color:#555;margin:4px 0}
    ol{padding-left:24px}li{padding:4px 0}li strong{float:right;text-transform:uppercase;font-size:12px}
    li.passed strong{color:#218838}li.failed strong{color:#c62828}li.skipped strong{color:#9a6700}
    .badge{font-weight:bold;text-transform:uppercase}.failure{white-space:pre-wrap;overflow-wrap:anywhere;background:#fff0f0;padding:12px}
    .screenshots img{max-width:100%;border:1px solid #ccc;margin-top:8px}.muted{color:#666}
  </style>
</head>
<body>
  <h1>Cucumber BDD Test Report</h1>
  <p class="muted">Generated ${escapeHtml(new Date().toLocaleString())}</p>
  <div class="totals"><span>Features: ${features.length}</span><span>Scenarios: ${scenarios.length}</span>
  <span>Passed: ${passed}</span><span>Failed: ${failed}</span><span>Skipped: ${skipped}</span></div>
  ${featureMarkup || '<p>No features were found in the Cucumber report.</p>'}
</body>
</html>`;

  fs.mkdirSync(path.dirname(htmlPath), { recursive: true });
  fs.writeFileSync(htmlPath, html, 'utf8');
}
