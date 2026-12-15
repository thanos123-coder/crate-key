# CrateKey

Find the smallest group of moving boxes that supplies tonight’s essentials, including quantities and acceptable substitutes.

Mira is unpacking after a move. Her labels say Red holds two towels and Blue holds one towel and a mug. Tonight she needs two towels and one cup, with a mug acceptable. She needs both boxes unless the guest box arrives with all three items.

## Plan for a missing carton

A fallback sheet rematches all needs after removing each selected carton separately. Without Red, Blue still supplies one towel and the mug. One bedding unit remains missing.

Every single-carton fallback now lists the quantities to take from each remaining box. The search skips substitutes that disappeared with the lost carton.

![CrateKey offline decision workspace](preview.png)

## Try it locally

Download and extract the source. Open [index.html](index.html) directly in a modern desktop browser. The example runs immediately. It needs no account, server or package installation.

1. Choose **Set baseline** below the inputs. Change one value in the sample and press **Calculate**. Compare the rows in each result tab.
2. Use **Open JSON** for a whole case, or replace individual tables with **Import CSV**. Choose **Paste cells** for tab-separated rows copied from a spreadsheet. Use the displayed headers or uncheck the header box and keep the exact order. The arrow buttons move rows when sequence or tie-breaking matters. Export CSV headers from the selected input tab. Match the displayed column names and the example’s cell types. Boolean fields use true or false. An imported table replaces the whole active table.
3. If your headers differ, choose **Match columns**. Load a comma, tab or semicolon file. Assign each field once using the preview of the first row. Extra columns are ignored. Press **Replace table** to apply the mapping. Undo and Redo step through up to twelve edits.
4. Save a workspace before closing the page. A results download contains computed tables only. Use JSON for exact values, or filter a table and export matches as CSV. Formula-like text in CSV receives a protective apostrophe. Direct printing includes all result tables up to 10,000 rows, 60,000 cells and four million text characters. Use a file export for larger runs.

## Read the decision

Select `fallbacks` in Results. Find the unavailable box, then open the list in openInstead. The newlyNeeded column identifies extra cartons and additionalMissing separates new losses from existing shortages.

Filter fallbackAllocations by unavailable, then pick the listed count of each item for its named need.

Each trial starts before unpacking and removes one carton. Equal coverage can leave different needs short. A fully uncovered need has no allocation row. Read shortages in fallbacks before unpacking.

Click a result header once to sort, again to reverse, and a third time to restore the calculated order. With a baseline set, use the row menu to inspect additions, removals or the previous table. CSV exports follow the selected view and include matches across all pages. **Save HTML report** writes a script-free, printable copy of the complete current results, up to 50,000 rows and 24 million characters of table body markup. Results can contain private values. Check the report before sharing.

## Compare two cases

**The guest box arrives** — Mark Guest as present. Its two towels and one cup supply all three units, so only Guest needs opening.

Choose **Compare examples** to load the second case and inspect `openBoxes`. The [scenario file](scenario.json) includes the changed input and expected rows. **Undo** brings your previous input back. **Start blank** clears all tables and removes the baseline. For a printable handoff choose **Save text report**. The report includes all results and limits. It can contain private information.

Give each item one code. Put cup|mug in accepts when either works. Each physical unit can fill only one request.

## Input reference

- **`boxes`** · Give each box a unique box code and a boolean here indicating whether it has arrived.
  
  Headers — `box`, `here`
- **`contents`** · Each row links box to item by exact code. count is the positive whole quantity packed. Repeated lines add together.
  
  Headers — `box`, `item`, `count`
- **`needs`** · Give each requirement a unique need label, positive whole count and accepts, a pipe-separated list of item codes allowing substitutes.
  
  Headers — `need`, `count`, `accepts`

The shared reader accepts up to 20,000 rows per table and 20,000 characters per text field. Imports and saved workspaces are limited to 8,000,000 bytes in UTF-8. Use a smaller case if a save fails. Results have a separate conservative limit of 64 million UTF-16 code units of indented JSON, with up to eight million per value. Product limits may be tighter. Start from [example.json](example.json). Keep personal data outside this repository.

## Example result

- `openBoxes` · 2 sample rows
- `allocations` · 3 sample rows
- `gaps` · 0 sample rows
- `fallbacks` · 2 sample rows
- `fallbackAllocations` · 3 sample rows

First row of `fallbacks` from the included example

```json
{
  "unavailable": "Blue",
  "openInstead": "Red",
  "newlyNeeded": "",
  "missingUnits": 1,
  "additionalMissing": 1,
  "shortages": "Breakfast × 1"
}
```

Use openBoxes for the unpacking list, allocations for which units to take, and gaps to check what needs borrowing. Verify labels before opening anything. Toggle here when another box arrives.

## Command line

Node.js 22 or newer is sufficient. There are no package dependencies.

```sh
node cli.mjs example.json
node cli.mjs --scenario --text
node cli.mjs --demo --csv fallbacks
node cli.mjs --scenario --compare --demo
node cli.mjs --demo --html > results.html
node cli.mjs --example > my-case.json
node cli.mjs my-case.json --replace boxes=records.csv
npm test
```

Use `node cli.mjs revised.json --compare original.json` for row differences between saved cases. The last data command expects your own matching CSV file. Substitute `-` for the workspace path to read JSON from standard input. Use `--scenario --input` for the alternate workspace. Add `--input` to save a type-checked combined input instead of the results. For an optional local command, run `npm install --global .` in a trusted, extracted copy and use `crate-key --demo`. Remove it with `npm uninstall --global crate-key`.

## Method and limits

Try subsets of up to 14 present boxes and 60 requested units. Match units to needs using augmenting paths, moving earlier assignments if a less flexible need requires them. Maximize total units supplied, then minimize boxes opened, then choose the alphabetically first box list. Report partial coverage when stock runs short.

Units are interchangeable only within your explicit choices. All requested units carry equal weight. A tie can change which need goes short.

Read the [product report](REPORT.md) for examples, adjacent projects and acceptance cases. This is an early local release. Validate recommendations independently.

## Development

Edit the decision logic in engine.mjs. The workspace module handles types, CSV and result validation. The CLI and standalone page share that calculation. Regenerate index.html and example.json with `npm run build`. The tests check generated artifacts and calculation behavior.

[Contributing](CONTRIBUTING.md) · [Conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Support](SUPPORT.md) · [MIT license](LICENSE)
