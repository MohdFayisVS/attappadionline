import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currentIndiaTime, scheduledMinute, visibleStationDepartures } from '../src/utils/busDepartureTime';

test('the timetable uses Indian local time, including midnight and visitors outside India', () => {
  assert.equal(currentIndiaTime(new Date('2026-12-25T18:29:00Z')), '23:59');
  assert.equal(currentIndiaTime(new Date('2026-12-25T18:30:00Z')), '00:00');
  assert.equal(currentIndiaTime(new Date('2026-12-26T03:30:00Z')), '09:00');
});
test('default upcoming filter includes estimated and published current-minute and later trips, not earlier ones', () => {
  const trips = [{time:'08:59'}, {time:'09:00 ≈'}, {time:'09:05'}, {time:'20:00 ≈'}, {time:'unknown'}];
  assert.deepEqual(visibleStationDepartures(trips,'09:00',true),trips.slice(1,4));
  assert.equal(visibleStationDepartures(trips,'23:59',true).length,0);
  assert.equal(visibleStationDepartures(trips,'09:00',false),trips);
  assert.equal(scheduledMinute('06:55 ≈'),415);
  assert.equal(scheduledMinute('24:00'),null);
});
