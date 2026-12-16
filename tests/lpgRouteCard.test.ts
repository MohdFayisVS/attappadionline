import { deepEqual, equal, ok } from "node:assert/strict";
import test from "node:test";
import { fitLpgStops, lpgRouteCardContent } from "../src/utils/lpgRouteCard";

const route = {
  id: "test", agencyNameEn: "Matha Indane, Agali", agencyNameMl: "മാതാ ഇൻഡെയ്ൻ",
  agencyNameTa: "மாதா இன்டேன்", areasEn: "Gudayoor, Karara, Mundampara; Kathirampathi\nAchanmukku, mundampara",
  areasMl: "ഗുഡയൂർ, കരാര, മുണ്ടംപാറ, കതിരമ്പതി, അച്ചൻമുക്ക്",
  areasTa: "குடயூர், கராரா, முண்டம்பாறை, கதிரம்பதி, அச்சன்முக்கு",
  statusEn: "Delivering Today", statusMl: "ഇന്ന് വിതരണമുണ്ട്", statusTa: "இன்று விநியோகம்",
  date: "Wednesday, December 16", contact: "  ",
};
const measure = (line: string, size: number) => Array.from(line).length * size * 0.57;

test("LPG stops keep their published order, omit duplicates and take the main type size", () => {
  const card = lpgRouteCardContent(route, "en");
  deepEqual(card.stops, ["Gudayoor", "Karara", "Mundampara", "Kathirampathi", "Achanmukku"]);
  equal(card.phone, "");
  const layout = fitLpgStops(card.stops, 952, 747, measure);
  equal(layout.cols, 1);
  ok(layout.size >= 60);
  deepEqual(layout.lines.flat(), card.stops);
});

test("Tamil route details stay localized and the agency phone stays a separate field", () => {
  const card = lpgRouteCardContent({ ...route, contact: "  +91 00000 00000  " }, "ta");
  equal(card.agency, "மாதா இன்டேன்");
  equal(card.status, "இன்று விநியோகம்");
  equal(card.phone, "+91 00000 00000");
  equal(card.stops[2], "முண்டம்பாறை");
});

test("long multi-stop routes keep complete names inside a two-column grid", () => {
  const cards = Array.from({ length: 12 }, (_, i) => `Delivery stop number ${i + 1} near the public community hall`);
  const layout = fitLpgStops(cards, 952, 747, measure);
  equal(layout.cols, 2);
  deepEqual(layout.lines.map(lines => lines.join(" ")), cards);
  ok(layout.lines.every(lines => lines.length * layout.size * 1.19 <= layout.rowHeight - 18));
  ok(layout.rowCount * layout.rowHeight + (layout.rowCount - 1) * layout.gap <= 748);
});
