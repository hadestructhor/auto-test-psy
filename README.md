# Auto-tests psy

A bilingual (FR/EN) web app with **90 psychological self-assessments**, built
to **give access to tests**, **track attempt history per profile** and **share
results easily with a professional**: compact link, client-side PDF export and
complete backup (profiles + results). Filters, search and exports are built in.
Everything runs in the browser: no data is sent to a server.

**Live app:** https://hadestructhor.github.io/auto-test-psy/

> These questionnaires are **screening** tools, not diagnoses. Scores indicate
> what may be worth exploring with a professional.

## Stack

- **[Bun](https://bun.sh)** (package manager and runner)
- **Vite 8** + **React 19** + **TypeScript**
- **Tailwind CSS v4**
- **[shadcn/ui](https://ui.shadcn.com)** (`radix-nova` style, Lucide icons)
- **pdfmake** for client-side PDF export (including mobile)
- **Playwright** for end-to-end smoke testing

## Getting started

```bash
bun install
bun run dev        # development server
bun run build      # type-check then build dist/
bun run preview    # serve the production build
```

## Scripts

| Command | Purpose |
| --- | --- |
| `bun run dev` | Vite dev server with hot reload |
| `bun run build` | `tsc -b` then `vite build` → `dist/` |
| `bun run preview` | Serve `dist/` locally |
| `bun run check` | Validate the catalogue (ids, categories, options/scoring keys, bands, links, scoring, FR/EN summaries and links, `credit`, official links for reference sheets) then run the share codec and backup tests |
| `bun run docs` | Regenerate `docs/test-summaries.md` from the data |
| `bun run smoke` | End-to-end Playwright test: questionnaire, 2 attempts + history, grouped results, URL sharing, NSS reference sheet, complete backup (requires `bun run build` first and Chrome) |
| `bun run lint` | oxlint |

`CHROME_PATH` can point to a different Chrome executable than
`/usr/bin/google-chrome`.

## Structure

```
src/
  data/                 Extracted catalogue, as JSON
    tests.json          90 tests: bilingual items, options, scoring keys, bands, links
    categories.json     32 themes (FR/EN)
    meanings.json       "What it means" per test
    summaries.json      FR/EN summary + further-reading links per test
    nss-guide.json      Narcissism spectrum guide (ND / HN / EN, 0–10 degrees)
    official-links.json Official FR/EN links for restricted tests (no items)
    time.json           Estimated duration per test
    ui.json             Original page copy (disclaimer, crisis resources…)
  lib/
    types.ts            Data model
    data.ts             Typed loading + helpers (txt, optionsForLang, itemText…)
    scoring.ts          Faithful port of score calculation (specific branches included)
    storage.ts          localStorage (profiles, results, language)
    app-context.tsx     Global React state (profiles, results, language)
    export.ts           JSON/CSV exports (catalogue, results, questions + answers)
    pdf.ts              Client-side PDF export (pdfmake, dynamic import)
    share-codec.ts      Reversible binary codec for results in URLs (v3, decodes v2)
    share-url.ts        Build / parse `#/r/...` links
    history.ts          Attempt grouping and sorting (latest per test)
    backup.ts           Profiles + results backup, validation and merge/conflicts
    strings.ts          UI copy (FR/EN)
  components/
    AppHeader.tsx       Navigation, profile selector, language
    TestCard.tsx        Test card on the home page
    ProfileDialog.tsx   Create / rename a profile
    ShareDialog.tsx     Share modal (optional name and dates, link)
    ImportBackupDialog.tsx  Profile conflicts when importing a backup
    ui/                 shadcn/ui components
  views/                Home, Test, Results, Profiles, About, SharedResult
scripts/
  validate-catalog.ts   `bun run check`
  test-share-codec.ts   Share codec round-trip tests
  test-backup.ts        Backup and conflict tests
  build-summaries-doc.ts `bun run docs`
  smoke.ts              `bun run smoke`
docs/
  test-summaries.md     FR/EN summaries of the 90 tests + links + NSS guide
```

## Data

The 90 questionnaires and their bilingual text live in `src/data/tests.json`,
the app's source of truth. `scoring.ts` is a faithful port of the original
scoring function, verified by automated comparison (1280 random cases across
the 90 tests, in French and English: 0 discrepancies).

### Test model

```ts
{
  id: "phq9",                       // unique identifier
  name: { fr, en } | "string",
  cat: "dep",                       // must exist in categories.json
  items: [{ text, textFr, section?, group? }],
  options: string[] | string[][],    // one list, or one list per question
  optionsFr?: same,
  values: number[][],               // scoring key, one row per item
  max: number,                      // maximum displayed next to the score
  bands?: [{ u, labelFr?, labelEn?, tFr, tEn }],
  desc / what / limit: { fr, en } | "string",
  restricted?: true,                // copyrighted: public reference sheet + local interactive
  publicAllowed?: true,             // cleared publicly (after written permission): interactive in public build
  credit?: { fr, en },              // rights / attribution notice (displayed)
  links: [["Label", "https://…"]]
}
```

## Adding a test

1. Add the entry to `src/data/tests.json` (see the model above), with
   `optionsFr`, `textFr` and a `values` key matching the option count. Add
   `credit` if the test has a rights notice and `restricted: true` if it cannot
   be distributed publicly.
2. Add its duration in `src/data/time.json`, its interpretation in
   `src/data/meanings.json`, a bilingual summary and FR/EN links in
   `src/data/summaries.json`, and a theme in `categories.json` if needed.
3. If scoring is not a simple sum of values (`values[i][answer]`), add a branch
   in `computeScore()` (`src/lib/scoring.ts`).
4. Run `bun run check`, `bun run docs`, then `bun run build` and `bun run smoke`.

Tests without items (`items: []`) are **information sheets**: they show the
description, limits and links, with no questionnaire.

## Summaries, links and the narcissism spectrum

Each test has a short FR/EN summary and further-reading links in each language
in `src/data/summaries.json` (Wikipedia, Inserm, Ameli, NHS, NIMH, WHO, official
sources…). They appear on the test sheet ("In brief" and "Further reading"),
are included in the catalogue export and are reproduced in
`docs/test-summaries.md`.

For the short NSS (9 items, Craig Malkin's official public test) and the full
NSS (30 items, public reference sheet without items, interactive locally), the
sheet also shows the narcissism spectrum guide (`src/data/nss-guide.json`):
three subscales — **ND** (narcissism deficits / echoism), **HN** (healthy
narcissism), **EN** (extreme narcissism) — and the 0–10 spectrum degrees
(abstinence, habit, moderation, habit, addiction).

## Rights notices and local tests

Every test with a rights or attribution notice has a bilingual `credit` field,
displayed on the sheet under **"Mentions and rights"** (©, license, required
citation, public domain, etc.).

Tests whose items cannot be distributed publicly (copyright, permission
required, research/clinical use only) carry `restricted: true`: **22 tests**
today, including the full NSS (30 items), AQ-10/AQ-50, EQ-10/EQ-40,
TEIQue-SF, BPAQ, PCS, TAI, SIR, etc. Each sheet also shows a **"Digitization"**
block: the tests do not belong to us; they are digitized only to make
self-assessment easier, for non-commercial use, with the original source.

In the public build, tests without permission remain **listed** as **reference
sheets** (description, summary, limits, rights notices, links to official
forms), with **no items reproduced**. A **"Take the test (official or free)"**
block provides a free official link in each language (online test or PDF); when
the test is paid or licensed, it points to the official information page and
flags it (the "Paid / licensed" badge). Links live in
`src/data/official-links.json`.

Three initially restricted tests were verified as publicly reusable with
attribution and are therefore interactive again: **SAS-SV** (Kwon et al. 2013,
PLOS ONE, CC BY 4.0), the **Decisional Procrastination scale** (Bratko &
Cetina 2021, CC BY-NC-SA 4.0) and **FTND** (reproduction permitted without
permission with citation, per the NIDA CTN Library).

Eleven other "almost" authorized tests remain interactive publicly with a
notice and for non-commercial use (`publicAllowed: true`): `aq10`, `aq50`,
`eq10`, `eq40`, `dar5`, `igds9sf`, `bsq8`, `eds21`, `mlq`, `zbi12`, `teiquesf`.

**Remaining public reference sheets (11, interactive locally)**: `nss`, `cfq11`,
`cpq`, `pdsssr`, `shai`, `crt`, `wleis`, `bpaq`, `pcs`, `sir`, `tai`. Locally,
`bun dev` shows the full interactive questionnaire for all of them.

### Activating a restricted test after permission

To make a restricted test interactive in the public build once written
permission is obtained: add `"publicAllowed": true` to its object in
`src/data/tests.json` (next to `"restricted": true`), update its `credit`, then
rerun `bun run check` and `bun run build`. The test becomes interactive with its
notice again, without touching any code. Without that field, it stays a public
reference sheet and is interactive locally only.

The `VITE_SHOW_RESTRICTED_TESTS` feature flag remains the global setting:

| Command | Restricted tests |
| --- | --- |
| `bun dev` | full interactive questionnaire (development default) |
| `bun run build` | public reference sheets, no items (production default) — except `publicAllowed: true` tests |
| `VITE_SHOW_RESTRICTED_TESTS=false bun dev` | reference sheets locally too |
| `VITE_SHOW_RESTRICTED_TESTS=true bun run build` | full questionnaire in a local test build |

The Vite plugin (`vite.config.ts`) rewrites `tests.json` at load time: in
production, items of restricted tests without `publicAllowed` are replaced with
empty arrays and are therefore absent from the `dist/` JavaScript bundle.
`bun run check`, `bun run docs` and the smoke test work on the full catalogue;
the smoke test checks that the public build contains **90 sheets** (69
interactive tests, 10 information sheets and 11 reference sheets) and that the
30-item NSS reproduces no items.

## Profiles and storage

Everything is stored in the browser's `localStorage`:

| Key | Content |
| --- | --- |
| `atp_profiles` | Profile list `{id, name, note?, createdAt}` |
| `atp_active_profile` | Selected profile |
| `atp_results` | Results `{id, profileId, testId, score, max, bandLabelFr/En, answers, date}` |
| `atp_lang` | `fr` or `en` |

A "Me" profile is created automatically on first launch. Deleting a profile
deletes its results. Clearing site data erases everything: **export first**.

## Exports

From the **Results** tab (with filters applied):

- **All tests + questions** (JSON or CSV): full catalogue, FR/EN summary and
  links, FR/EN options and scoring key.
- **Export PDF**: client-side PDF generated with `pdfmake` (selectable text,
  French accents, pagination, header/footer), without a server or print dialog
  — works on mobile too. The PDF contains the summary and per-test details
  (score, interpretation, reference).
- **Filtered results** (JSON or CSV): date, profile, test, score,
  interpretation.
- **Questions + answers + scores** (JSON or CSV): every answer given, question
  by question.

The results JSON can be imported again in **About → Import results**, including
on another machine.

### Complete backup (profiles + results)

In **Profiles → Complete backup**:

- **Export profiles + results** downloads one JSON file
  (`auto-test-psy-sauvegarde-YYYY-MM-DD.json`) with
  `format: auto-test-psy-backup`, `version: 1`, all profiles and all results
  (including history).
- **Import a backup** reads that file and shows name/profile-id conflicts for
  each profile: **merge into an existing profile**, **create a new profile**
  (name suffixed `(2)`, `(3)`… on collision) or **skip**. Results are
  deduplicated (id, or same profile + test + score + date) and attached to the
  right profile.
- The format and merge functions live in `src/lib/backup.ts`, tested by
  `scripts/test-backup.ts`.

## URL sharing, without a server

Each result can be shared as a link that contains the encoded result in the `#`
fragment (never sent to GitHub Pages):

```
https://<user>.github.io/auto-test-psy/#/r/<test-id>/<code>?name=Sophie%20Martinez
https://<user>.github.io/auto-test-psy/#/r/all/<code>?name=Sophie%20Martinez
```

- **Share button**: on a test result card, on each history attempt, on each
  result in **Results**, and at the top of **Results** for the global selection.
- **Selection in Results**: each test has an "Include this test" checkbox
  (checked by default) to share/export PDF only part of the tests; inside, the
  latest attempt is selected by default and an older attempt can be chosen
  manually with **Choose**. The **Share (N)** and **Export PDF (N)** buttons
  reflect the selection (one result per included test); a test with no included
  result is ignored. The modal summarises the tests included in the link.
- **Modal**: optional display name (empty = anonymous), "Include dates"
  checkbox (checked by default; the Unix timestamp is stored in seconds), URL
  generated live with a character count and a copy button.
- **Decoding page**: `#/r/...` shows a read-only page (name or "Anonymous
  result", date, score, band, interpretation, summary), with client-side PDF
  export (`pdfmake`) and import into local results. An invalid code shows a
  clean message. Notice: self-reported result, not certified.
- **Binary codec v3** (`src/lib/share-codec.ts`): 2-bit version (v2 links are
  still decoded), 2-bit mode (single / list / bitmap / all), optional date, 7-bit
  test index (80 shareable tests), integer scores over `ceil(log2(max+1))` bits
  (decimal scores for ten mean/ratio tests use a 10 or 100 scale), date as a
  32-bit Unix timestamp, base64url **without checksum** (reversible encoding,
  not a signature). The global mode automatically picks the shorter of list or
  bitmap. The ordering table for the 80 tests is frozen and checked by
  `scripts/test-share-codec.ts`.
- **History**: each save creates an attempt stored in `atp_results` (ISO date
  with seconds). A test sheet and the **Results** tab (grouped by test in
  accordions) show the latest result first and let you expand/select older
  attempts.

## UI, responsiveness and accessibility

- Sober teal/light-surface palette inspired by Material Design 3 (hierarchy,
  cards, tonal surfaces, visible active states), without decorative clutter.
- **Test cards**: two distinct actions — **Sheet** (dedicated page with summary,
  description, limits, notices, links and resources) and **Take the test**. For
  sheets without items: **Test online** (official/free link) or **Resource**
  (source link) instead of the test.
- **During a test**: a **?** button in the progress bar opens a dialog with the
  full test sheet, online tests, links and the NSS guide where relevant, plus a
  link to the full sheet.
- **Multi-select theme filters** on Home and Results: popover with checkboxes
  (several themes can be combined), counter, "Clear all" and "Apply", width
  limited to the screen, 2-column grid on desktop — no overflowing row of chips.
- **Mobile**: fixed bottom main navigation (4 labelled tabs), compact header
  (profile + language), 2-column filter grid, larger touch targets
  (`h-10`/`h-11`), accordion lists.
- **Tablet / desktop**: full top navigation, 2/3-column grids, results grouped
  by test with expandable history.
- **Taking a test**: sticky progress bar at the top and independently scrolling
  question pane (`max-height` fitted to the viewport), tactile options of at
  least 44 px.
- Accessibility: `aria-label` labels on icon controls, `aria-current` on
  navigation, `aria-expanded` on menus, labelled checkboxes, visible focus,
  reinforced contrast, document `lang` updated with the language, dynamic page
  titles, readable alert text, height-limited scrollable dialogs. No critical
  information relies on colour alone.

## GitHub Pages deployment

`base: './'` is configured in `vite.config.ts`, so the build works under a
subpath (`https://hadestructhor.github.io/auto-test-psy/`). The app uses no
router, so no 404 fallback is needed.

The workflow `.github/workflows/deploy.yml` builds and publishes the site to
GitHub Pages automatically on every push to `main` (or manually via
**Actions → Deploy to GitHub Pages → Run workflow**). The Pages source must be
set to **GitHub Actions**.

```bash
bun run check   # catalogue validation + codec/backup tests
bun run build   # type-check then build dist/
```

`dist/` and `node_modules/` are ignored by git. For a manual deployment from a
local build, `bunx gh-pages -d dist` and publishing the `gh-pages` branch is
still possible, but the Actions workflow is the recommended method.

> **Rights and public distribution**: 11 `restricted` tests without permission
> (`nss`, `cfq11`, `cpq`, `pdsssr`, `shai`, `crt`, `wleis`, `bpaq`, `pcs`, `sir`,
> `tai`) are automatically turned into reference sheets in the production build:
> no items are in `dist/`. The other 69 tests with items are interactive
> (including the 11 set to `publicAllowed: true` with a notice), and the 10
> sheets without items remain information sheets. All 90 tests are therefore
> publicly available, each with its `credit` notice. Sheets without items that
> cite protected instruments (BPI, PANAS, PG-13, CDS, MISS…) reproduce no items;
> their limit text states the conditions of use. Details are in
> `docs/test-summaries.md`.
>
> **Important note**: the short NSS (9 items, `nss9`) is Craig Malkin's official
> public test, but his site only states "© Dr. Craig Malkin" without an explicit
> reuse license. A copyright notice is not a permission: before public launch,
> asking the author (or switching `nss9` to a reference sheet) is recommended.
> Likewise, `credit` documents verified licenses (CC BY, CC BY-NC-SA,
> reproduction permitted with citation); this is not legal advice.

Profiles and results are stored per origin in `localStorage`: changing the
address (local → GitHub Pages) does not transfer them. Export them as JSON and
import them again from **About → Import results**.

## Provenance and limitations

- Catalogue frozen in `src/data/tests.json` (90 tests, 32 themes), with no
  runtime dependency on an external page.
- Questionnaires cite their authors and sources; 45 tests carry a `credit`
  notice and the others are free or in the public domain (see each sheet in the
  app).
- No data is transmitted: profiles and results stay on the machine.
