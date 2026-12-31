import assert from "node:assert/strict";
import { test } from "node:test";
import { isNewYearGreetingActive } from "../src/utils/newYearGreeting";
test("New Year greeting displays Dec 31 and Jan 1 IST only", () => {
  assert.equal(isNewYearGreetingActive(new Date("2026-12-30T23:59:59+05:30")), false);
  assert.equal(isNewYearGreetingActive(new Date("2026-12-31T00:00:00+05:30")), true);
  assert.equal(isNewYearGreetingActive(new Date("2027-01-01T23:59:59+05:30")), true);
  assert.equal(isNewYearGreetingActive(new Date("2027-01-02T00:00:00+05:30")), false);
  assert.equal(isNewYearGreetingActive(new Date("2027-12-31T00:00:00+05:30")), false);
});
