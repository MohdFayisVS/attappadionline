import { isUpcomingService } from "./busService";
// All schedules on this site use the local time at the boarding station (IST),
// not the viewer's device timezone. Use a 00–23 clock including midnight.
const indiaClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function currentIndiaTime(now: Date = new Date()): string {
  return indiaClock.format(now);
}
const indiaClockSeconds = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});
export function currentIndiaTimeWithSeconds(now: Date = new Date()): string {
  return indiaClockSeconds.format(now);
}

export function scheduledMinute(time: string): number | null {
  // The distance-based estimates have a trailing ≈ marker. It must not
  // affect sorting/filtering or be mistaken for a confirmed departure.
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?:\s+≈)?$/.exec(time.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function visibleDepartures<T extends {serviceStatus?: string}>(trips: T[], currentTime: string, upcomingOnly: boolean, departureTime: (trip:T)=>string): T[] {
  if (!upcomingOnly) return trips;
  const current = scheduledMinute(currentTime);
  if (current === null) return trips;
  return trips.filter(trip => {
    const minute = scheduledMinute(departureTime(trip));
    return isUpcomingService(trip.serviceStatus) && minute !== null && minute >= current;
  });
}
export function visibleStationDepartures<T extends {time: string;serviceStatus?: string}>(trips: T[], currentTime: string, upcomingOnly: boolean): T[] {
  return visibleDepartures(trips,currentTime,upcomingOnly,trip=>trip.time);
}
// Direction search uses boarding time at the chosen starting station, never destination time.
export function visibleDirectionDepartures<T extends {depTime: string;serviceStatus?: string}>(trips: T[], currentTime: string, upcomingOnly: boolean): T[] {
  return visibleDepartures(trips,currentTime,upcomingOnly,trip=>trip.depTime);
}


/** Countdown is for today's listed service time, not live bus tracking.
 * Start at 60 minutes, stop after the scheduled minute begins, and keep
 * approximate departure/passing times eligible. */
export function scheduledCountdown(time: string, clockWithSeconds: string): string {
  const when = scheduledMinute(time);
  const clock = /^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/.exec(clockWithSeconds.trim());
  if (when === null || !clock) return "";
  const now = Number(clock[1])*3600+Number(clock[2])*60+Number(clock[3]);
  const seconds = when*60-now;
  if (seconds < 0 || seconds > 3600) return "";
  const pad = (n:number) => String(n).padStart(2,"0");
  return `${pad(Math.floor(seconds/3600))}:${pad(Math.floor(seconds/60)%60)}:${pad(seconds%60)}`;
}

/** A station board lists departures, not an incoming trip ending here.
 * Preserve separately listed return services and earlier occurrences of a
 * repeated stop on a loop; never remove the terminal from the full trip. */
export function stationDepartureIndex<T extends {typeEn:string}>(stops: readonly T[], selectedStation: string, normalize: (name:string)=>string): number {
  const station=normalize(selectedStation);
  if (!station) return -1;
  return stops.findIndex((stop,index)=>index < stops.length-1 && normalize(stop.typeEn)===station);
}
