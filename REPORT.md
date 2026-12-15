# CrateKey

Household logistics · Product report · Version 0.2.0 · 15 December 2026

**Find the smallest group of moving boxes that supplies tonight’s essentials, including quantities and acceptable substitutes.**

## Who would open it

Mira is unpacking after a move. Her labels say Red holds two towels and Blue holds one towel and a mug. Tonight she needs two towels and one cup, with a mug acceptable. She needs both boxes unless the guest box arrives with all three items.

## Plan for a missing carton

A household has located the fewest cartons to open tonight. Then one of those cartons turns out to be inaccessible. CrateKey gives a single packing list and current shortages. Its allocations cannot tell the household whether other sealed cartons could cover the missing units after redistributing substitutes.

A fallback sheet rematches all needs after removing each selected carton separately.

Select `fallbacks` in **Results**. Find the unavailable box, then open the list in openInstead. The newlyNeeded column identifies extra cartons and additionalMissing separates new losses from existing shortages.

**Worked example** — Without Red, Blue still supplies one towel and the mug. One bedding unit remains missing.

## Research and comparison

* [United Van Lines first-night checklist](https://www.unitedvanlines.com/moving-tips/moving-checklists/first-night-box) — The checklist recommends keeping essentials accessible when residents arrive ahead of the movers. A delayed carton is worth testing before unpacking starts.

* [BoxTrack moving inventory](https://box-track.com/for/movers) — The product describes checking cartons off the truck by QR label and locating individual items by container. These checks supply the arrival status and location data a fallback needs.

A BoxTrack search can point to another carton containing a mug. The relevant decision here is whether that mug can cover breakfast while leaving enough items for every competing request. The existing matcher already handles those dependencies for a single inventory.

## Design and verification for version 0.2

Add a fallback sheet for each carton on the opening list. Show the best remaining list, newly needed cartons, remaining shortages by need and the extra units lost relative to the original plan.

Remove one selected carton at a time. Find maximum coverage among all remaining present boxes, then identify indispensable cartons and search subsets in increasing size and code order until they achieve that coverage. Rematch all requests, including previously fulfilled flexible needs. Cache coverage by subset across trials to avoid repeating the same search work within the 14-box limit.

**Check this case** — Removing Red in the example leaves Blue with one towel and the mug. One bedding unit is missing. Removing Blue leaves Red and costs one breakfast unit. With Guest present, removing Guest should reopen Blue and Red with zero loss. An absent Guest must never appear in a fallback.

Each trial assumes a single missing box before opening any others. Equally good allocations can shift which need goes short.

**Implementation limits** — Each trial starts before unpacking and removes one carton. Equal coverage can leave different needs short.

## Follow-up review

Every single-carton fallback now lists the quantities to take from each remaining box. The search skips substitutes that disappeared with the lost carton.

Filter fallbackAllocations by unavailable, then pick the listed count of each item for its named need.

**Regression case** — Removing Guest with 250 exclusive cup choices leaves Blue’s mug for breakfast and matches a fresh allocation without Guest.

A fully uncovered need has no allocation row. Read shortages in fallbacks before unpacking.

## Alternate example · The guest box arrives

Mark Guest as present. Its two towels and one cup supply all three units, so only Guest needs opening.

Choose **Compare examples** in the app. It sets the built-in example as a baseline, loads the alternate inputs and selects the `openBoxes` result. Review the changed rows. Use Undo to return to the previous input or Restore example to start over.

**Review tip** — Give each item one code. Put cup|mug in accepts when either works. Each physical unit can fill only one request.

## Why build a separate tool

Treat sealed boxes as bundles, count substitutes only once, and list uncovered needs if some boxes arrive late.

Try that task with [sysadminsmedia/homebox](https://github.com/sysadminsmedia/homebox) or your existing workflow as a benchmark. Include preparation time in the comparison. The specific question is whether the resulting decision is useful enough to repeat.

The GitHub screen used two queries. [`moving box inventory stars:>=1000`](https://github.com/search?type=repositories&q=moving+box+inventory+stars%3A%3E%3D1000) returned 0 of up to 12 leads. [`moving box inventory in:name,description,topics stars:1..999`](https://github.com/search?type=repositories&q=moving+box+inventory+in%3Aname%2Cdescription%2Ctopics+stars%3A1..999) returned 3 of up to 5 leads. The counts include unrelated results and may change. The comparison project was selected separately. Similar work may exist elsewhere.

## What to bring

* **`boxes`** — Give each box a unique box code and a boolean here indicating whether it has arrived.

* **`contents`** — Each row links box to item by exact code. count is the positive whole quantity packed. Repeated lines add together.

* **`needs`** — Give each requirement a unique need label, positive whole count and accepts, a pipe-separated list of item codes allowing substitutes.

Start with one small case that you can check by hand. Keep identifiers as text where the example uses text, including leading zeroes. Use consistent units throughout a case. Replace sample tables together so that references stay meaningful. Use aliases for personal records. When possible, work on copies with sensitive columns removed.

## How the decision works

Try subsets of up to 14 present boxes and 60 requested units. Match units to needs using augmenting paths, moving earlier assignments if a less flexible need requires them. Maximize total units supplied, then minimize boxes opened, then choose the alphabetically first box list. Report partial coverage when stock runs short.

## What to do with the result

Use openBoxes for the unpacking list, allocations for which units to take, and gaps to check what needs borrowing. Verify labels before opening anything. Toggle here when another box arrives.

Keep a baseline before changing assumptions. Compare the rows affected by a single change and retain the original input with the decision. A reviewer should be able to reproduce the conclusion and point to the records behind it.

## Data reference

Input headers and cell types follow the bundled example.

* **`boxes`** — `box` (string), `here` (boolean)

* **`contents`** — `box` (string), `item` (string), `count` (number)

* **`needs`** — `need` (string), `count` (number), `accepts` (string)

The counts below compare the original example with the alternate case, in that order. Columns are those observed in the two runs. Other inputs can reveal additional diagnostics.

* **`openBoxes`** · 2 → 1 rows. `box`.

* **`allocations`** · 3 → 2 rows. `box`, `item`, `need`, `count`.

* **`gaps`** · 0 → 0 rows. Empty in both examples.

* **`fallbacks`** · 2 → 1 rows. `unavailable`, `openInstead`, `newlyNeeded`, `missingUnits`, `additionalMissing`, `shortages`.

* **`fallbackAllocations`** · 3 → 3 rows. `unavailable`, `box`, `item`, `need`, `count`.

## Components and data flow

1. **Workspace.** An offline page opens with editable sample data. The table editor handles adding, duplicating and removing records. Whole-workspace JSON preserves data types and supports a repeatable handoff. Load a table from a matching CSV or paste cells copied from a spreadsheet. Use Match columns to map renamed headers, semicolon exports or tab-delimited data and skip unused columns. When pasting without a header, follow the displayed column order.
2. **Input checks.** The example defines table names, required columns and cell types. A shared validator rejects malformed records before the product rules run. The decision engine applies the domain rules above. Errors must leave the input available for correction.
3. **Calculation.** A standalone JavaScript module consumes the supplied records. It makes no calls to remote services. The same calculation powers the command line and the browser edition so the example can become an automated regression check.
4. **Review.** Output tables retain detail for inspection. Filter the rows to investigate a particular case. Select a result header to sort, reverse or reset its order. Set a baseline and review the added and removed rows before acting. An empty table may mean no matching evidence, so interpret it alongside the other results and the stated limitations.
5. **Handoff.** Save the source workspace separately from the result. JSON preserves the calculated values. A CSV supplies a single result table for a spreadsheet. Direct printing includes all result tables together, up to 10,000 rows, 60,000 cells and four million text characters. Larger cases need a file export. The plain-text and static HTML reports include every current output table with the limitations. HTML export supports up to 50,000 rows and 24 million characters of table body markup. Anyone receiving those files can read their contents.
6. **Recovery.** The browser works in memory. An explicit workspace download provides a checkpoint that survives closing the page. A file must fit within 8 MB in UTF-8. Oversized saves are blocked. Results have a separate conservative budget of 64 million UTF-16 code units for indented JSON, with a limit of eight million per value. Split calculations that exceed it. Store it privately. Edits to the working copy do not change the external source files.

## Boundaries and failure modes

Units are interchangeable only within your explicit choices. All requested units carry equal weight. A tie can change which need goes short.

## Acceptance cases

One mug accepted by two one-unit needs covers just one. A late all-in-one box changes a two-box plan to one only when marked present.

Also check a malformed import, compare a repeated run with identical data and verify the saved result independently of screen formatting. Treat the cases above as a test specification. The automated test files define the checks actually run.

Product checks in `engine.test.mjs` include the following cases.

* Two boxes until the guest box arrives
* A shared mug has one owner even if the request accepts alternatives
* Known boxes and limited requests are required
* Tied minimal lists use the earliest box code
* Item codes reserve the alternative separator, even in absent boxes
* One lost carton leaves one unit uncovered by the remaining plan
* A sealed alternative can replace Guest without losing supply
* Each withdrawal agrees with a separate run and preserves earlier shortfalls
* The full fourteen-carton case preserves missing alternatives and avoids redundant subsets
* Every fallback has a unit allocation, even after losing hundreds of alternatives

## Pilot before broader release

Compare with choosing boxes from a label photo. Count boxes opened and units still missing after the first pass.

Record setup time as well as time spent interpreting results. Ask a second person to work from the export without coaching. If the incumbent catches the same issues faster or the preparation cost exceeds the benefit, revisit the workflow before promotion. No pilot, adoption figure or future star count is implied.
