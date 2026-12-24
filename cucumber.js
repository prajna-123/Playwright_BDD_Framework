module.exports = {
  default: {
    requireModule: ["tsx/cjs"],
    require: ["hooks/hooks.ts", "step-definitions/**/*.ts"],
    paths: ["features/**/*.feature"],
    format: ["progress", "json:reports/cucumber-report.json"]
  }
};
