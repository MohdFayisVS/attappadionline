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

/** Shared presentation for the live board and downloadable timetable. */
type BusPresentationInput = { type?: string; privateBusName?: string; busTypeEn?: string; frequencyEn?: string; timingsEn?: string };
const platePattern = /\b(?:KL|TN|KA)\s*[-.]?\s*\d{1,2}\s*[-.]?\s*[A-Z]{1,3}\s*[-.]?\s*\d{3,4}\b/i;
export function describeBus(route: BusPresentationInput) {
  const operator = (route.type || "").trim().toUpperCase();
  const supplied = route.privateBusName?.trim() || "";
  const registration = [supplied, route.frequencyEn, route.timingsEn].map(value => value?.match(platePattern)?.[0]).find(Boolean)?.toUpperCase() || "";
  const name = supplied.replace(platePattern, "").replace(/^[\s()·,–-]+|[\s()·,–-]+$/g, "").trim();
  const isPrivate = operator === "PRIVATE";
  const rawClass = route.busTypeEn?.trim() || "";
  const service = busServiceCode(rawClass) || (/unconfirmed|unknown/i.test(rawClass) ? "" : rawClass.replace(/^(KSRTC|TNSTC|PRIVATE)\s*[-·]?\s*/i, "").trim());
  return { identity: isPrivate ? name || "STAGE CARRIER" : operator, registration, service, serviceLine: [isPrivate ? "PRIVATE" : "", service].filter(Boolean).join(" · "), name, operator };
}

/** Registrations identify a vehicle. Without one, only a named private service
 * with the same class can be grouped, never the entire KSRTC/private fleet. */
export function specificBusKey(route: BusPresentationInput): string | null {
  const info = describeBus(route);
  if (info.registration) return "plate:" + info.registration.replace(/[^A-Z0-9]/g, "");
  if (info.operator !== "PRIVATE" || !info.name || /^(stage\s*carrier|private(?:\s*bus)?|unknown|unconfirmed)$/i.test(info.name) || /[–—→]/.test(info.name)) return null;
  return "name:" + info.name.trim().toUpperCase().replace(/\s+/g," ") + ":" + info.service.toUpperCase();
}
