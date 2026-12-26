/** Service codes are English in all language versions; never infer a class from a bus name. */
export function busServiceCode(type?: string): string {
  const value = (type || "").trim();
  if (/\b(?:LS\s*FP|LSFP|limited\s*stop\s*fast\s*passenger)\b/i.test(value)) return "LSFP";
  if (/\b(?:LS|LSO|LSOS|limited\s*stop)\b/i.test(value)) return "LS";
  if (/\b(?:SF|super\s*fast)\b/i.test(value)) return "SF";
  if (/\b(?:FP|fast\s*passenger)\b/i.test(value)) return "FP";
  if (/\b(?:ORD|ordinary)\b/i.test(value)) return "ORD";
  if (/\b(?:SD|super\s*deluxe)\b/i.test(value)) return "SD";
  if (/\b(?:EXP|express)\b/i.test(value)) return "EXP";
  return "";
}

export function busIdentity(operator: string, privateBusName?: string, serviceType?: string): string {
  const name = privateBusName?.trim() || operator.trim();
  const code = busServiceCode(serviceType);
  return [name, code].filter(Boolean).join(" · ");
}


export function busStatusLabel(status?: string): string {
  if (status === "temporarily-stopped") return "TEMPORARILY STOPPED";
  if (status === "unconfirmed") return "CHECK SERVICE";
  return "";
}

export function isUpcomingService(status?: string): boolean {
  return !status || status === "active";
}
