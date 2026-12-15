function groupBy(input, select) {
  const groups = new Map();
  for (const row of input) {
    const k = select(row);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(row);
  }
  return groups;
}
function parts(value, field, optional = false) {
  if (optional && value === "") return [];
  ensure(typeof value === "string" && value.length <= 2000, field + " needs a short pipe-separated list");
  const list = value.split("|").map((v) => label(v.trim(), field));
  ensure(new Set(list).size === list.length, "Duplicate entry in " + field);
  return list;
}
function whole(value, field, low = 0, high = 1000000) {
  ensure(
    Number.isSafeInteger(value) && value >= low && value <= high,
    field + " must be a whole number from " + low + " to " + high,
  );
  return value;
}
function indexBy(table, field, maximum = 500, minimum = 1) {
  rows(table, field, maximum, minimum);
  const map = new Map();
  for (const row of table) {
    const code = label(row[field], field);
    ensure(!map.has(code), "Duplicate " + field + " " + code);
    map.set(code, row);
  }
  return map;
}
function label(value, field) {
  ensure(
    typeof value === "string" && value.trim().length > 0 && value === value.trim() && value.length <= 150,
    field + " must be a nonblank code up to 150 characters without surrounding spaces",
  );
  return value;
}
function rows(table, name, maximum = 500, minimum = 1) {
  ensure(
    Array.isArray(table) && table.length >= minimum && table.length <= maximum,
    name + " needs " + minimum + " to " + maximum + " rows",
  );
}
function ensure(condition, message) {
  if (!condition) throw new Error(message);
}
export const example = {
  boxes: [
    { box: "Red", here: true },
    { box: "Blue", here: true },
    { box: "Guest", here: false },
  ],
  contents: [
    { box: "Red", item: "towel", count: 2 },
    { box: "Blue", item: "towel", count: 1 },
    { box: "Blue", item: "mug", count: 1 },
    { box: "Guest", item: "towel", count: 2 },
    { box: "Guest", item: "cup", count: 1 },
  ],
  needs: [
    { need: "Bedding", count: 2, accepts: "towel" },
    { need: "Breakfast", count: 1, accepts: "cup|mug" },
  ],
};
export function analyze({ boxes, contents, needs }) {
  const known = indexBy(boxes, "box", 500, 0),
    present = [];
  for (const b of boxes) {
    ensure(typeof b.here === "boolean", "Mark each box here or absent");
    if (b.here) present.push(b.box);
  }
  ensure(present.length <= 14, "Choose at most 14 present boxes");
  present.sort();
  indexBy(needs, "need", 60);
  const requests = [];
  for (const n of needs) {
    const options = parts(n.accepts, "accepts");
    for (let i = 0; i < whole(n.count, "Need count", 1, 60); i++)
      requests.push({ need: n.need, options, accepted: options });
  }
  ensure(requests.length <= 60, "Use at most 60 requested units");
  rows(contents, "contents", 1000, 0);
  const packed = new Map(boxes.map((b) => [b.box, new Map()]));
  for (const r of contents) {
    ensure(known.has(r.box), "Unknown box " + r.box);
    label(r.item, "item");
    ensure(!r.item.includes("|"), "Item codes cannot contain |. Use it between alternatives in accepts.");
    const box = packed.get(r.box);
    box.set(r.item, (box.get(r.item) || 0) + whole(r.count, "Packed count", 1));
  }
  const knownItems = new Set(present.flatMap((box) => [...packed.get(box).keys()]));
  const demand = new Map();
  for (const request of requests) {
    request.options = request.options.filter((item) => knownItems.has(item));
    for (const item of request.options) demand.set(item, (demand.get(item) || 0) + 1);
  }
  // All units of one request share an ordered set of substitutes. Each mask
  // records the cartons that can supply an item, including duplicate stock.
  const sources = new Map();
  present.forEach((box, i) => {
    for (const item of packed.get(box).keys()) sources.set(item, (sources.get(item) || 0) | (1 << i));
  });
  const choices = new Map();
  for (const { need, options } of requests) if (!choices.has(need)) choices.set(need, options);
  const limits = present.map((box) => {
    let total = 0;
    for (const [item, count] of packed.get(box)) total += Math.min(count, demand.get(item) || 0);
    return Math.min(total, requests.length);
  });
  // Each item pool can serve several requests. An augmenting path reassigns a flexible request before giving up.
  function match(chosen, options) {
    const pools = new Map();
    for (const box of chosen)
      for (const [item, count] of packed.get(box)) {
        if (!pools.has(item)) pools.set(item, { left: 0, users: [] });
        pools.get(item).left += count;
      }
    function place(request, seen) {
      for (const item of options.get(request.need)) {
        const pool = pools.get(item);
        if (!pool || seen.has(item)) continue;
        seen.add(item);
        if (pool.left) {
          pool.left--;
          pool.users.push(request);
          return true;
        }
        for (let i = 0; i < pool.users.length; i++)
          if (place(pool.users[i], seen)) {
            pool.users[i] = request;
            return true;
          }
      }
      return false;
    }
    const missing = requests.filter((request) => !place(request, new Set()));
    return { missing, pools };
  }
  // Coverage is shared between the original plan and every single-carton withdrawal.
  const full = (1 << present.length) - 1;
  const scores = new Int8Array(full + 1).fill(-1);
  const names = (mask) => present.filter((_, i) => mask & (1 << i));
  function solve(available) {
    // Drop vanished alternatives once per withdrawal, before any subset searches.
    const options = new Map();
    for (const [need, items] of choices)
      options.set(
        need,
        items.filter((item) => (sources.get(item) & available) !== 0),
      );
    function missing(mask) {
      if (scores[mask] === -1) scores[mask] = match(names(mask), options).missing.length;
      return scores[mask];
    }
    const target = missing(available);
    // A box is mandatory if even all other present boxes cannot achieve this coverage.
    let mandatory = 0,
      capacity = 0;
    for (let i = 0; i < present.length; i++) {
      const bit = 1 << i;
      if (available & bit && limits[i] && missing(available ^ bit) > target) {
        mandatory |= bit;
        capacity += limits[i];
      }
    }
    function choose(bits, next, remaining, upperBound) {
      if (!remaining) return upperBound >= requests.length - target && missing(bits) === target ? bits : -1;
      for (let i = next; i <= present.length - remaining; i++) {
        const bit = 1 << i;
        if (!(available & bit) || bits & bit || !limits[i]) continue;
        const result = choose(bits | bit, i + 1, remaining - 1, upperBound + limits[i]);
        if (result !== -1) return result;
      }
      return -1;
    }
    for (let n = 0; n <= present.length; n++) {
      const mask = choose(mandatory, 0, n, capacity);
      if (mask !== -1) {
        const chosen = names(mask);
        return { chosen, ...match(chosen, options) };
      }
    }
  }
  function allocate(solution) {
    const rows = [];
    for (const box of solution.chosen)
      for (const [item, count] of packed.get(box)) {
        const taken = solution.pools.get(item).users.splice(0, count);
        for (const [need, units] of groupBy(taken, (u) => u.need))
          rows.push({ box, item, need, count: units.length });
      }
    return rows;
  }
  const plan = solve(full);
  const fallbackAllocations = [];
  const fallbacks = plan.chosen.map((unavailable) => {
    const alt = solve(full ^ (1 << present.indexOf(unavailable)));
    for (const row of allocate(alt)) fallbackAllocations.push({ unavailable, ...row });
    const shortages = Array.from(
      groupBy(alt.missing, (u) => u.need),
      ([need, units]) => need + " × " + units.length,
    );
    return {
      unavailable,
      openInstead: alt.chosen.join(", "),
      newlyNeeded: alt.chosen.filter((b) => !plan.chosen.includes(b)).join(", "),
      missingUnits: alt.missing.length,
      additionalMissing: alt.missing.length - plan.missing.length,
      shortages: shortages.join(" | "),
    };
  });
  const allocations = allocate(plan);
  return {
    openBoxes: plan.chosen.map((box) => ({ box })),
    allocations,
    gaps: Array.from(
      groupBy(plan.missing, (u) => u.need),
      ([need, units]) => ({ need, missing: units.length, accepts: units[0].accepted.join("|") }),
    ),
    fallbacks,
    fallbackAllocations,
  };
}
