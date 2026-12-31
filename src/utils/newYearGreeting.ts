// The greeting follows Attappadi's local calendar, regardless of visitor timezone.
const START = Date.parse("2026-12-31T00:00:00+05:30");
const END = Date.parse("2027-01-02T00:00:00+05:30");

export function isNewYearGreetingActive(now: Date): boolean {
  const time = now.getTime();
  return time >= START && time < END;
}

