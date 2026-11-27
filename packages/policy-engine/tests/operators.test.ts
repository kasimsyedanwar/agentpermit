import { describe, expect, it } from "vitest";

import {
  equals,
  notEquals,
  inList,
  startsWith,
  matchesGlob,
  matchesOperator,
  isValidGlobPattern,
  isValidGlobInput,
  isValidPolicyCondition,
} from "../src/index.js";

describe("EQUALS", () => {
  it.each([
    ["main", "main", true],
    ["main", "develop", false],
    ["main", "MAIN", false],
    [undefined, "main", false],
    [null, "main", false],
    [123, "123", false],
    ["", "", false],
    ["   ", "   ", false],
    ["x".repeat(4097), "x".repeat(4097), false],
  ])("compares operands %#", (actual, expected, result) => {
    expect(equals(actual, expected)).toBe(result);
  });
});

describe("NOT_EQUALS", () => {
  it.each([
    ["main", "develop", true],
    ["main", "main", false],
    ["main", "MAIN", true],
    [undefined, "main", false],
    [null, "main", false],
    ["main", undefined, false],
    ["", "main", false],
    [123, "main", false],
  ])("compares operands %#", (actual, expected, result) => {
    expect(notEquals(actual, expected)).toBe(result);
  });
});

describe("IN", () => {
  it.each([
    ["main", ["main", "master"], true],
    ["develop", ["main", "master"], false],
    ["MAIN", ["main"], false],
    ["main", [], false],
    ["main", "main", false],
    ["main", ["main", 123], false],
    ["main", ["main", ""], false],
    [undefined, ["main"], false],
    ["main", Array(51).fill("main"), false],
  ])("checks list membership %#", (actual, expected, result) => {
    expect(inList(actual, expected)).toBe(result);
  });
});

describe("STARTS_WITH", () => {
  it.each([
    ["feature/login", "feature/", true],
    ["feature/login", "release/", false],
    ["feature/login", "Feature/", false],
    ["feature/login", "", false],
    ["feature/login", null, false],
    [undefined, "feature/", false],
    ["feature", "feature", true],
  ])("checks prefix %#", (actual, expected, result) => {
    expect(startsWith(actual, expected)).toBe(result);
  });
});

describe("MATCHES", () => {
  it.each([
    ["src/index.ts", "src/*.ts", true],
    ["src/utils/logger.ts", "src/*.ts", false],
    ["src/utils/logger.ts", "src/**", true],
    ["src/index.ts", "src/**/*.ts", true],
    ["src/utils/auth/jwt.ts", "src/**/*.ts", true],
    ["src/index.js", "src/**/*.ts", false],
    ["tests/app.ts", "src/**", false],
    [".env", ".env*", true],
    [".env.production", ".env*", true],
    ["config/.env.local", "**/.env*", true],
    [".env", "**/.env*", true],
    ["config/settings.json", "**/.env*", false],
    ["src/index.ts", "src/index.ts", true],
    ["src/index.ts", "SRC/**", false],
    ["src", "src/**", true],
    ["file.ts", "**", true],
    ["a/b/c.ts", "**/*.ts", true],
    ["src/file.ts", "src/f*e.ts", true],
    ["src/../secret", "src/**", false],
    ["src\\index.ts", "src/**", false],
    [undefined, "src/**", false],
    ["src/index.ts", undefined, false],
  ])("matches glob %#", (actual, pattern, result) => {
    expect(matchesGlob(actual, pattern)).toBe(result);
  });
});

describe("glob pattern validation", () => {
  it.each([
    "src/**",
    "src/*.ts",
    "**/.env*",
    "feature/*",
    "src/index.ts",
    "**",
  ])("accepts pattern %s", (pattern) => {
    expect(isValidGlobPattern(pattern)).toBe(true);
  });

  it.each([
    "",
    "   ",
    "../secrets/*",
    "/src/**",
    "src//index.ts",
    "src/**abc",
    "src/***",
    "src/[abc].ts",
    "src/{a,b}.ts",
    "src/?.ts",
    "src\\*",
    "src/\n*",
    "x".repeat(257),
    Array(65).fill("a").join("/"),
    null,
    undefined,
    123,
  ])("rejects invalid pattern %#", (pattern) => {
    expect(isValidGlobPattern(pattern)).toBe(false);
    expect(matchesGlob("src/index.ts", pattern)).toBe(false);
  });
});

describe("glob input validation", () => {
  it.each(["src/index.ts", "config/.env", "feature/login"])(
    "accepts input %s",
    (input) => {
      expect(isValidGlobInput(input)).toBe(true);
    },
  );

  it.each([
    "",
    "/src/index.ts",
    "src/../secret",
    "src/./index.ts",
    "src//index.ts",
    "src\\index.ts",
    "src/\nindex.ts",
    "x".repeat(4097),
    Array(129).fill("a").join("/"),
    undefined,
    null,
  ])("rejects invalid input %#", (input) => {
    expect(isValidGlobInput(input)).toBe(false);
  });
});

describe("operator dispatcher", () => {
  it.each([
    ["EQUALS", "main", "main", true],
    ["NOT_EQUALS", "main", "develop", true],
    ["IN", "main", ["main", "master"], true],
    ["STARTS_WITH", "feature/login", "feature/", true],
    ["MATCHES", "src/index.ts", "src/**", true],
    ["UNKNOWN", "main", "main", false],
    [undefined, "main", "main", false],
  ])("dispatches operator %#", (operator, actual, expected, result) => {
    expect(matchesOperator(operator, actual, expected)).toBe(result);
  });
});

describe("policy condition validation", () => {
  it.each([
    { field: "branch", operator: "EQUALS", value: "main" },
    { field: "branch", operator: "IN", value: ["main", "master"] },
    { field: "path", operator: "MATCHES", value: "src/**" },
    { field: "path", operator: "MATCHES", value: "**/.env*" },
    { field: "environment", operator: "EQUALS", value: "production" },
  ])("accepts valid condition %#", (condition) => {
    expect(isValidPolicyCondition(condition)).toBe(true);
  });

  it.each([
    { field: "branch", operator: "IN", value: "main" },
    { field: "path", operator: "MATCHES", value: "src/**abc" },
    { field: "path", operator: "MATCHES", value: "../secrets/*" },
    { field: "path", operator: "MATCHES", value: "src/[abc].ts" },
    { field: "environment", operator: "EQUALS", value: "testing" },
    { field: "agentType", operator: "STARTS_WITH", value: "CODE" },
    { field: "unknown", operator: "EQUALS", value: "main" },
    { field: "branch", operator: "UNKNOWN", value: "main" },
    null,
    undefined,
  ])("rejects invalid condition %#", (condition) => {
    expect(isValidPolicyCondition(condition)).toBe(false);
  });
});
