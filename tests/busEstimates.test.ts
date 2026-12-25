import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { BusRouteItem, BusStopTransit } from '../src/types';
import { withEstimatedBusStops } from '../src/utils/busEstimates';

const stop = (typeEn: string, time: string): BusStopTransit => ({typeEn, time, typeMl:typeEn, typeTa:typeEn, viaCodeEn:'',viaCodeMl:''});
const route = (...list: BusStopTransit[]): BusRouteItem => ({id:'test',routeEn:'Mannarkkad - Anaikatty',routeMl:'route',type:'KSRTC',busTypeEn:'Ordinary',busTypeMl:'Ordinary',runsEn:'daily',runsMl:'daily',frequencyEn:'one',frequencyMl:'one',timingsEn:'times',timingsMl:'times',list});
test('interpolates in ascending road order and preserves known stops and original record',()=>{
 const original=route(stop('Mannarkkad','06:15'),stop('Thavalam','07:15'),stop('Agali','07:35'),stop('Anaikatty','08:10'));
 const result=withEstimatedBusStops(original);
 assert.deepEqual(result.list.map(s=>s.typeEn),['Mannarkkad','Mukkali','Thavalam','Goolikkadavu','Agali','Kottathara','Anaikatty']);
 assert.deepEqual(result.list.map(s=>s.time),['06:15','06:55 ≈','07:15','07:30 ≈','07:35','07:45 ≈','08:10']);
 assert.equal(original.list.length,4);
});
test('interpolates reverse direction, does not repeat a supplied stop',()=>{
 const original=route(stop('Anaikkatty','08:20'),stop('Agali','08:55'),stop('Mukkali','10:00'),stop('Mannarkkad','10:50'));
 const result=withEstimatedBusStops(original);
 assert.deepEqual(result.list.map(s=>s.typeEn),['Anaikkatty','Kottathara','Agali','Goolikkadavu','Thavalam','Mukkali','Mannarkkad']);
 assert.equal(result.list.find(s=>s.typeEn==='Mukkali')?.time,'10:00');
 assert.deepEqual(result.list.map(s=>s.time.slice(0,5)),result.list.map(s=>s.time.slice(0,5)).sort());
});
test('does not extrapolate or guess across a non-corridor detour, reversed time, or missing time',()=>{
 for (const candidate of [route(stop('Agali','07:10'),stop('Sholayur','07:35'),stop('Anaikatty','08:10')),route(stop('Mannarkkad','11:30'),stop('Agali','10:00')),route(stop('Mannarkkad',''),stop('Agali','08:20')),route(stop('Agali','11:00'))]) assert.equal(withEstimatedBusStops(candidate),candidate);
});
