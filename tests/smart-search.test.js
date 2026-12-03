// Run: node --test tests/
const test = require("node:test");
const assert = require("node:assert");
const N = require("../js/smart-search.js");
const gyms = require("../data/gyms.json");
const q = (t) => N.parse(t).query;

test("landmark implies city", () => {
  const r = q("near the convention center in orlando, need a squat rack under $25");
  assert.equal(r.city, "Orlando"); assert.equal(r.landmark.name, "Orange County Convention Center");
  assert.equal(r.budget, 25); assert.deepEqual(r.want, ["squat racks"]);
});
test("typo tolerant city", () => assert.equal(q("gym in orlnado").city, "Orlando"));
test("money formats", () => {
  assert.equal(q("under 20 bucks").budget, 20);
  assert.equal(q("max $30 day pass").budget, 30);
  assert.equal(q("something cheap").budget, 20);
});
test("time and duration", () => {
  const r = q("Miami Beach, sauna and showers, 6 am, for 3 days");
  assert.equal(r.landmark.name, "South Beach"); assert.equal(r.time, 6); assert.equal(r.days, 3);
  assert.deepEqual(r.want.sort(), ["sauna", "showers"]);
  assert.equal(q("a week in daytona").days, 7);
  assert.equal(q("weekend in daytona").days, 2);
});
test("negation", () => {
  const r = q("powerlifting gym in daytona, no crossfit, don't need a pool");
  assert.deepEqual(r.styles, ["powerlifting / strength"]);
  assert.deepEqual(r.avoid.sort(), ["crossfit", "pool"]);
  assert.equal(q("no more than $25").budget, 25);
});
test("ranking returns city gyms with reasons", () => {
  const s = N.search("orlando, squat rack, under $25", gyms);
  assert.ok(s.results.length > 0);
  s.results.forEach((r) => assert.equal(r.gym.city, "Orlando"));
  assert.ok(s.results[0].why.length > 0);
});
test("trip cost picks cheaper plan", () => {
  assert.equal(N.tripCost(20, 1).cheaper, "payAsYouGo");
  assert.equal(N.tripCost(20, 6).cheaper, "traveler");
});
