import { test } from "node:test";
import assert from "node:assert/strict";
import { filterStopChoices, normalizeStopSearch, stopLabel } from "../src/utils/stopSearch.ts";

const stops = [
  { id: "AGALI", en: "Agali", ml: "അഗളി", ta: "அகளி" },
  { id: "MUKKALI", en: "Mukkali", ml: "മുക്കാലി", ta: "முக்காலி" },
  { id: "MANNARKKAD", en: "Mannarkkad", ml: "മണ്ണാർക്കാട്", ta: "மண்ணார்க்காடு" },
  { id: "ANAIKKATTY", en: "Anaikkatty", ml: "ആനക്കട്ടി", ta: "ஆனைகட்டி" },
  { id: "ANAIKKATTI_TN", en: "Anaikkatti (TN)", ml: "ആനക്കട്ടി (TN)", ta: "ஆனைக்கட்டி (TN)" },
  { id: "COIMBATORE", en: "Coimbatore", ml: "കോയമ്പത്തൂർ", ta: "கோயம்புத்தூர்" },
];
const ids=(q:string) => filterStopChoices(stops,q).map(s=>s.id);
test("English, Malayalam and Tamil stop queries are language-independent",()=>{
  for (const query of ["muk", "  MUKKALI ", "മുക്കാ", "മുക്കാലി", "முக்கா", "முக்காலி"]) assert.deepEqual(ids(query),["MUKKALI"]);
  for (const query of ["agali","അഗളി","அகளி"]) assert.deepEqual(ids(query),["AGALI"]);
});
test("common spellings, punctuation and separate border stops",()=>{
  assert.deepEqual(ids("mannarkad"),["MANNARKKAD"]);
  assert.deepEqual(ids("கோவை"),["COIMBATORE"]);
  assert.deepEqual(ids("Anaikkatti TN"),["ANAIKKATTI_TN"]);
  assert.deepEqual(ids("ആനക്കട്ടി"),["ANAIKKATTY","ANAIKKATTI_TN"]);
  assert.deepEqual(ids("ஆனைக்கட்டி"),["ANAIKKATTY","ANAIKKATTI_TN"]);
  assert.deepEqual(ids("ஆனைகட்டி"),["ANAIKKATTY","ANAIKKATTI_TN"]);
  assert.deepEqual(ids("Anakatti"),["ANAIKKATTY","ANAIKKATTI_TN"]);
});
test("empty and no results",()=>{
  assert.deepEqual(ids("  "),stops.map(s=>s.id));
  assert.deepEqual(ids("absent"),[]);
  assert.equal(stopLabel(stops[1],"ta"),"முக்காலி");
  assert.equal(stopLabel(stops[1],"ml"),"മുക്കാലി");
  assert.equal(normalizeStopSearch("മണ്ണാര്‍ ക്കാട്"),normalizeStopSearch("മണ്ണാർക്കാട്"));
});
