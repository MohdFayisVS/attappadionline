import { isUpcomingService } from "./busService";
// All schedules on this site use the local time at the boarding station (IST),
// not the viewer's device timezone. Use a 00–23 clock including midnight.
const indiaClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function currentIndiaTime(now: Date = new Date()): string {
  return indiaClock.format(now);
}

export function scheduledMinute(time: string): number | null {
  // The distance-based estimates have a trailing ≈ marker. It must not
  // affect sorting/filtering or be mistaken for a confirmed departure.
  const match = /^([01]\d|2[0-3]):([0-5]\d)(?:\s+≈)?$/.exec(time.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

export function visibleStationDepartures<T extends {time: string;serviceStatus?: string}>(trips: T[], currentTime: string, upcomingOnly: boolean): T[] {
  if (!upcomingOnly) return trips;
  const current = scheduledMinute(currentTime);
  if (current === null) return trips;
  return trips.filter(trip => {
    const minute = scheduledMinute(trip.time);
    return isUpcomingService(trip.serviceStatus) && minute !== null && minute >= current;
  });
}
