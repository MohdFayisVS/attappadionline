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


/** Explicit Tamil Nadu side aliases must be recognized before legacy Anaikatty. */
export function isTamilNaduAnaikkatti(name?: string): boolean {
  return /^(?:A?ANAIK{1,2}ATT[IY]|ANAKKATT[IY])(?:\(TN\)|_TN)$/i.test((name || "").replace(/\s/g,""));
}

/** Local TNSTC town route ends at the Tamil Nadu side of Anaikkatty.
 * Correct only the legacy category on this exact two-terminal route; do not
 * relabel services which continue into Kerala or explicit express services. */
type TownRouteInput = { type?: string; routeEn?: string; busTypeEn?: string; busTypeMl?: string; busTypeTa?: string };
function townRouteDirection(route: TownRouteInput): { from: string; to: string } | null {
  if (!/^(TNSTC|TNRTC)$/i.test(route.type?.trim() || "")) return null;
  const parts = (route.routeEn || "").replace(/\s*\((?:TNSTC|TNRTC)\)\s*$/i,"").split(/\s*[-–—→]\s*/).map(part=>part.trim());
  if (parts.length !== 2) return null;
  const anaikattyName = (name:string): string | null => {
    const compact = name.replace(/\s/g,"");
    const match = /^(?:A?ANAIK{1,2}ATT[IY]|ANAKKATT[IY])(\(TN\)|_TN)?$/i.exec(compact);
    if (!match) return null;
    return match[1] ? "Anaikkatti (TN)" : "Anaikatty";
  };
  const isCoimbatore = (name:string) => /^COIMBATORE$/i.test(name);
  const from = anaikattyName(parts[0]), to = anaikattyName(parts[1]);
  if (from && isCoimbatore(parts[1])) return { from, to: "Coimbatore" };
  if (isCoimbatore(parts[0]) && to) return { from: "Coimbatore", to };
  return null;
}
export const isLocalTownTnstc = (route: TownRouteInput) => Boolean(townRouteDirection(route));
export function normalizeTownTnstcClass<T extends TownRouteInput>(route: T): T {
  if (!isLocalTownTnstc(route) || !/^(?:TNSTC\s+)?Interstate$/i.test(route.busTypeEn?.trim() || "")) return route;
  return { ...route, busTypeEn:"Ordinary", busTypeMl:"ഓർഡിനറി", busTypeTa:"சாதாரண பேருந்து" };
}

/** Frequency-only records intentionally store one source anchor at the
 * beginning of the reported window, not an individual bus departure. */
type FrequencyRouteInput = TownRouteInput & { frequencyEn?: string; timingsEn?: string; serviceStatus?: string };
const clockMinute = (value: string): number | null => {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  return match ? Number(match[1])*60+Number(match[2]) : null;
};
export function townFrequencySchedule(route: FrequencyRouteInput) {
  const direction = townRouteDirection(route);
  const interval = /^Frequency only:\s*approximately every (\d{1,3}) minutes\s*$/i.exec(route.frequencyEn || "");
  const hours = /^\s*([01]\d|2[0-3]):([0-5]\d)\s*[-–—]\s*([01]\d|2[0-3]):([0-5]\d)\s*$/.exec(route.timingsEn || "");
  if (!direction || !interval || !hours) return null;
  const minutes = Number(interval[1]), startTime = `${hours[1]}:${hours[2]}`, endTime = `${hours[3]}:${hours[4]}`;
  const startMinute = clockMinute(startTime)!, endMinute = clockMinute(endTime)!;
  if (minutes < 1 || minutes > 180 || startMinute >= endMinute) return null;
  return { ...direction, minutes, startTime, endTime, startMinute, endMinute, range: `${startTime}–${endTime}` };
}
export function townFrequencyVisible(route: FrequencyRouteInput, clock: string, upcomingOnly: boolean): boolean {
  const schedule = townFrequencySchedule(route);
  if (!schedule) return false;
  if (!upcomingOnly) return true;
  const now = clockMinute(clock);
  return isUpcomingService(route.serviceStatus) && now !== null && now <= schedule.endMinute;
}
