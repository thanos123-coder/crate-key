import { test } from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";
test("Two boxes until the guest box arrives", () => {
  const data = structuredClone(example);
  assert.deepEqual(analyze(data).openBoxes, [{ box: "Blue" }, { box: "Red" }]);
  data.boxes[2].here = true;
  assert.deepEqual(analyze(data).openBoxes, [{ box: "Guest" }]);
});
test("A shared mug has one owner even if the request accepts alternatives", () => {
  const data = structuredClone(example);
  data.needs = [
    { need: "Cup", count: 1, accepts: "mug|towel" },
    { need: "Mug", count: 1, accepts: "mug" },
  ];
  const result = analyze(data);
  assert.equal(result.gaps.length, 0);
  assert.equal(result.allocations.find((r) => r.need === "Cup").item, "towel");
  data.needs[0].accepts = "mug";
  assert.equal(analyze(data).gaps[0].missing, 1);
});
test("Known boxes and limited requests are required", () => {
  const data = structuredClone(example);
  data.contents[0].box = "Lost";
  assert.throws(() => analyze(data), /Unknown box/);
  data.contents = [];
  data.needs[0].count = 60;
  assert.throws(() => analyze(data), /60 requested/);
});
test("Tied minimal lists use the earliest box code", () => {
  const data = structuredClone(example);
  data.needs = data.needs.slice(0, 1);
  data.needs[0].count = 1;
  assert.equal(analyze(data).openBoxes[0].box, "Blue");
});

test("Item codes reserve the alternative separator, even in absent boxes", () => {
  const x = structuredClone(example);
  x.contents.at(-1).item = "cup|mug";
  assert.throws(() => analyze(x), /Item codes.*accepts/);
});

test("One lost carton leaves one unit uncovered by the remaining plan", () => {
  const f = analyze(example).fallbacks;
  assert.deepEqual(
    f.map((x) => [x.unavailable, x.openInstead, x.shortages, x.additionalMissing]),
    [
      ["Blue", "Red", "Breakfast × 1", 1],
      ["Red", "Blue", "Bedding × 1", 1],
    ],
  );
});
test("A sealed alternative can replace Guest without losing supply", () => {
  const x = structuredClone(example);
  x.boxes[2].here = true;
  const [r] = analyze(x).fallbacks;
  assert.equal(r.newlyNeeded, "Blue, Red");
  assert.equal(r.additionalMissing, 0);
  x.boxes.forEach((b) => (b.here = false));
  assert.deepEqual(analyze(x).fallbacks, []);
});
test("Each withdrawal agrees with a separate run and preserves earlier shortfalls", () => {
  const x = structuredClone(example);
  x.needs.push({ need: "Extra", count: 2, accepts: "soap" });
  for (const f of analyze(x).fallbacks) {
    const y = structuredClone(x);
    y.boxes.find((b) => b.box === f.unavailable).here = false;
    const r = analyze(y);
    assert.equal(r.openBoxes.map((b) => b.box).join(", "), f.openInstead);
    assert.equal(
      r.gaps.reduce((a, g) => a + g.missing, 0),
      f.missingUnits,
    );
    assert.equal(f.additionalMissing, 1);
  }
});

test("The full fourteen-carton case preserves missing alternatives and avoids redundant subsets", () => {
  const boxes = Array.from({ length: 14 }, (_, i) => ({ box: "C" + i, here: true }));
  const x = {
    boxes,
    contents: boxes.map(({ box }) => ({ box, item: box, count: 4 })),
    needs: [{ need: "All", count: 60, accepts: [...boxes.map((b) => b.box), "missing"].join("|") }],
  };
  const result = analyze(x);
  assert.equal(result.openBoxes.length, 14);
  assert.equal(result.gaps[0].accepts, x.needs[0].accepts);
  assert.equal(result.gaps[0].missing, 4);
  assert.ok(result.fallbacks.every((r) => r.additionalMissing === 4));
});

test("Every fallback has a unit allocation, even after losing hundreds of alternatives", () => {
  const x = structuredClone(example);
  x.boxes[2].here = true;
  const items = Array.from({ length: 250 }, (_, i) => "cup" + i);
  x.contents.push(...items.map((item) => ({ box: "Guest", item, count: 1 })));
  x.needs[1].accepts = [...items, "cup", "mug"].join("|");
  const result = analyze(x);
  assert.deepEqual(result.openBoxes, [{ box: "Guest" }]);
  x.boxes[2].here = false;
  assert.deepEqual(
    result.fallbackAllocations,
    analyze(x).allocations.map((row) => ({ unavailable: "Guest", ...row })),
  );
  assert.equal(result.fallbackAllocations.find((r) => r.need === "Breakfast").item, "mug");
  x.boxes[1].here = false;
  assert.deepEqual(analyze(x).fallbackAllocations, []);
});
