import type { BusRouteItem, BusStopTransit } from '../types';

// Approximate chainage along the Mannarkkad–Anaikatty main road, in km.
// Forest Department's Silent Valley guide puts Mukkali about 20 km from
// Mannarkkad; Visit Attappadi puts Agali about 38–40 km from Mannarkkad.
// Kerala Tourism puts Goolikkadavu 1.5 km from Agali. Remaining anchors are
// rounded locality road-distance estimates, not a surveyed stop-to-stop map.
// https://forest.kerala.gov.in/images/flash/silentvalley.pdf
// https://visitattappadi.com/how-to-reach-attappadi
// https://www.keralatourism.org/routes-locations/goolikkadavu/id/4021
// https://www.onefivenine.com/india/villages/Palakkad/Attappadi/Thavalam
// https://www.distancesfrom.com/in/distance-from-Kottathara-to-Agali/DistanceHistory/5787269.aspx
// https://www.tickettogetlost.com/2022/04/06/ksrtc-rsc203-mannarkkad-anaikatty-bus-timings/
const corridor = [
  { km: 0, typeEn: 'Mannarkkad', typeMl: 'മണ്ണാർക്കാട്', typeTa: 'மன்னார்க்காடு' },
  { km: 20, typeEn: 'Mukkali', typeMl: 'മുക്കാലി', typeTa: 'முக்காலி' },
  // Minor stops remain anchors only if their original timings are supplied.
  // Chemmanur's two platforms and stop order are listed at:
  // https://buspe.app/in/kerala-ksrtc/stops/chemanur-27467
  // https://buspe.app/in/kerala-ksrtc/stops/chemanur-2934
  { km: 21.6, typeEn: 'Kakkappadi', typeMl: 'കക്കുപ്പടി', typeTa: 'கக்குப்படி', anchorOnly: true },
  { km: 22.7, typeEn: 'Kalkkandi', typeMl: 'കൽക്കണ്ടി', typeTa: 'கல்கண்டி', anchorOnly: true },
  { km: 24.5, typeEn: 'Chemmanur', typeMl: 'ചെമ്മണ്ണൂർ', typeTa: 'செம்மண்ணூர்' },
  { km: 31, typeEn: 'Thavalam', typeMl: 'താവളം', typeTa: 'தவளம்' },
  { km: 36.5, typeEn: 'Goolikkadavu', typeMl: 'ഗൂളിക്കടവ്', typeTa: 'கூளிக்கடவு' },
  { km: 38, typeEn: 'Agali', typeMl: 'അഗളി', typeTa: 'அகளி' },
  { km: 43, typeEn: 'Kottathara', typeMl: 'കോട്ടത്തറ', typeTa: 'கோட்டத்தறை' },
  { km: 56, typeEn: 'Anaikatty', typeMl: 'ആനക്കട്ടി', typeTa: 'ஆனைகட்டி' },
] as const;

function stationKey(name: string): string {
  const key = name.toUpperCase().replace(/[^A-Z]/g, '');
  if (key === 'MANNARKAD') return 'MANNARKKAD';
  if (['ANAKKATTY', 'ANAIKKATTY', 'ANAIKKATTI', 'ANAIKATTI', 'AANAIKKATTY', 'AANAIKKATTI'].includes(key)) return 'ANAIKATTY';
  if (['CHEMANUR','CHEMMANNUR','CHEMMANNOOR','CHEMANOOR','CHEMMANOOR'].includes(key)) return 'CHEMMANUR';
  if (['KALKANDI','KALKANDY','KALKKANDY','KALKANDIYUR'].includes(key)) return 'KALKKANDI';
  if (['KAKKUPPADI','KAKKUPADI','KAKUPADI','KAKKAPADI','KAKUPPADI'].includes(key)) return 'KAKKAPPADI';
  if (key === 'AGALY') return 'AGALI';
  if (key === 'GOOLIKADAVU' || key === 'GULIKADAVU') return 'GOOLIKKADAVU';
  return key;
}
const corridorIndex = new Map(corridor.map((stop, i) => [stationKey(stop.typeEn), i]));
function minutes(time: string): number | undefined {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  return match ? Number(match[1]) * 60 + Number(match[2]) : undefined;
}
function estimateLabel(time: number): string {
  return `${String(Math.floor(time / 60)).padStart(2, '0')}:${String(time % 60).padStart(2, '0')} ≈`;
}

/**
 * Public display only. Interpolate between adjacent published stops on the
 * same known corridor, never extrapolate, and never replace a supplied time.
 * A non-corridor anchor (e.g. Sholayur) prevents inventing a detour or a service
 * through a branch. Rounded estimates are marked in the displayed time itself,
 * including in search cards and route timelines. The source record is untouched.
 */
export function withEstimatedBusStops(route: BusRouteItem): BusRouteItem {
  if (route.list.length < 2) return route;
  const supplied = new Set(route.list.map(stop => stationKey(stop.typeEn)));
  const result: BusStopTransit[] = [];
  const added = new Set<string>();
  for (let i = 0; i < route.list.length; i++) {
    const from = route.list[i];
    result.push(from);
    const to = route.list[i + 1];
    if (!to) continue;
    const a = corridorIndex.get(stationKey(from.typeEn));
    const b = corridorIndex.get(stationKey(to.typeEn));
    const start = minutes(from.time), end = minutes(to.time);
    if (a === undefined || b === undefined || start === undefined || end === undefined || end <= start || Math.abs(b - a) < 2) continue;
    const step = b > a ? 1 : -1;
    let previous = start;
    for (let j = a + step; j !== b; j += step) {
      const stop = corridor[j];
      const key = stationKey(stop.typeEn);
      if ("anchorOnly" in stop && stop.anchorOnly) continue;
      if (supplied.has(key) || added.has(key)) continue;
      const fraction = (stop.km - corridor[a].km) / (corridor[b].km - corridor[a].km);
      const raw = start + (end - start) * fraction;
      // Normally round to 5 minutes. If two close stops would coincide, use
      // a rounded minute within the interval instead of a duplicate time.
      let estimate = Math.round(raw / 5) * 5;
      if (estimate <= previous || estimate >= end) estimate = Math.round(raw);
      if (estimate <= previous || estimate >= end) continue;
      result.push({ time: estimateLabel(estimate), typeEn: stop.typeEn, typeMl: stop.typeMl, typeTa: stop.typeTa, viaCodeEn: '', viaCodeMl: '', viaCodeTa: '' });
      previous = estimate;
      added.add(key);
    }
  }
  // The admin's operating-hours note can also identify a supplied endpoint
  // time as approximate (e.g. "15:20 – approx. 18:45"). Mark it only at
  // the final stop, after interpolation has used the numeric time.
  const approximateArrival = /\bapprox(?:imately)?\.?\s*([01]\d|2[0-3]):([0-5]\d)\s*$/i.exec(route.timingsEn || '');
  const finalStop = result.at(-1);
  const markArrival = approximateArrival && finalStop && finalStop.time === `${approximateArrival[1]}:${approximateArrival[2]}`;
  if (markArrival && finalStop) result[result.length - 1] = { ...finalStop, time: `${finalStop.time} ≈` };
  // A locally calculated return departure must not look like a supplied time.
  // The admin can prefix both endpoints in its note: "approx. 05:30 – approx. 06:45".
  const approximateDeparture = /^\s*approx(?:imately)?\.?\s*([01]\d|2[0-3]):([0-5]\d)\b/i.exec(route.timingsEn || '');
  const firstStop = result[0];
  const markDeparture = approximateDeparture && firstStop && firstStop.time === `${approximateDeparture[1]}:${approximateDeparture[2]}`;
  if (markDeparture && firstStop) result[0] = { ...firstStop, time: `${firstStop.time} ≈` };
  return added.size || markArrival || markDeparture ? { ...route, list: result } : route;
}
