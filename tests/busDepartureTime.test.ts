import { test } from 'node:test';
import assert from 'node:assert/strict';
import { currentIndiaTime, currentIndiaTimeWithSeconds, scheduledMinute, scheduledCountdown, stationDepartureIndex, visibleStationDepartures, visibleDirectionDepartures } from '../src/utils/busDepartureTime';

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

test('seconds countdown appears from one hour until the scheduled instant', () => {
  assert.equal(currentIndiaTimeWithSeconds(new Date('2026-12-25T18:29:59Z')), '23:59:59');
  assert.equal(currentIndiaTimeWithSeconds(new Date('2026-12-25T18:30:00Z')), '00:00:00');
  assert.equal(currentIndiaTimeWithSeconds(new Date('2026-12-26T03:30:25Z')), '09:00:25');
  assert.equal(scheduledCountdown('10:00','08:59:59'),'');
  assert.equal(scheduledCountdown('10:00','09:00:00'),'01:00:00');
  assert.equal(scheduledCountdown('10:00 ≈','09:00:01'),'00:59:59');
  assert.equal(scheduledCountdown('10:00','09:59:59'),'00:00:01');
  assert.equal(scheduledCountdown('10:00','10:00:00'),'00:00:00');
  assert.equal(scheduledCountdown('10:00','10:00:01'),'');
  assert.equal(scheduledCountdown('00:00','23:59:59'),'');
  assert.equal(scheduledCountdown('unknown','10:00:00'),'');
  assert.equal(scheduledCountdown('10:00','10:00'),'');
});

test('station results exclude incoming terminals but keep separate departures and full stop arrays', () => {
  const normalize=(name:string)=>name.toLowerCase().replace(/\s/g,'');
  const incoming=[{typeEn:'Coimbatore'},{typeEn:'Anaikatty'}];
  const onward=[{typeEn:'Anaikatty'},{typeEn:'Mannarkkad'}];
  const loop=[{typeEn:'Anaikatty'},{typeEn:'Agali'},{typeEn:'Anaikatty'}];
  assert.equal(stationDepartureIndex(incoming,'ANAIKATTY',normalize),-1);
  assert.equal(stationDepartureIndex(incoming,'Coimbatore',normalize),0);
  assert.equal(stationDepartureIndex(onward,'Anaikatty',normalize),0);
  assert.equal(stationDepartureIndex(onward,'Mannarkkad',normalize),-1);
  assert.equal(stationDepartureIndex(loop,'Anaikatty',normalize),0);
  assert.equal(stationDepartureIndex([{typeEn:'Anaikatty'}],'Anaikatty',normalize),-1);
  assert.equal(stationDepartureIndex(onward,'',normalize),-1);
  assert.equal(incoming.length,2);
});

test('direction filter uses the boarding station time, estimated departures and service status',()=>{
 const trips=[
  {depTime:'08:55',arrTime:'10:30'},
  {depTime:'09:00 ≈',arrTime:'09:45'},
  {depTime:'09:15',arrTime:'10:05',serviceStatus:'active'},
  {depTime:'10:00',arrTime:'11:00',serviceStatus:'temporarily-stopped'},
  {depTime:'10:30',arrTime:'11:30',serviceStatus:'unconfirmed'},
  {depTime:'unknown',arrTime:'11:30'}
 ];
 assert.deepEqual(visibleDirectionDepartures(trips,'09:00',true),trips.slice(1,3));
 assert.equal(visibleDirectionDepartures(trips,'09:16',true).length,0);
 assert.equal(visibleDirectionDepartures(trips,'09:00',false),trips);
});
