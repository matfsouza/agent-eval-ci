declare module "virtual:suite" {
  export const suite: import("../src/config.js").Suite;
  export const baseline: import("../src/baseline.js").Baseline;
}
