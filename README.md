# Betting Activity Wrapped for SportyBet (unofficial)

A local, read-only financial-awareness report for historical betting activity. Version 0.3.0 restores retrospective storytelling and aggregate match appearances without linking teams, leagues or sports to financial outcomes. It is not affiliated with SportyBet.

## Install for development

1. Open Chrome's Extensions page (`chrome://extensions`) and enable Developer mode.
2. Select **Load unpacked** and choose the `extension/` directory.
3. Pin the extension if desired. Clicking the toolbar icon on an already authenticated supported bet-history page initiates a data read. Clicking the toolbar elsewhere opens the local report/import screen.
4. Choose **View fictional demo** to preview without signing into a betting service.

The report also accepts JSON exported by the revised extension and compatible legacy exports (legacy odds and identifiers are discarded when imported). Data is stored only in browser session storage unless the user explicitly exports a file.

## Changes and policy rationale

- Restored historical sport, league and team appearance counts, neutral financial outcome breakdown and extreme recorded amounts and sequences. Appearance counts are aggregated independently of stakes and results; no odds, picks, market rankings, future predictions or cash-out counterfactuals.
- Preserved colourful, animated year-in-review slides, financial totals, monthly spending and returns, activity frequency, spending awareness, import/export and a fictional data preview.
- Removed persistent access to the SportyBet domain; temporary `activeTab` access and `scripting` are used only after a toolbar click on an existing supported history page. The extension does not launch or link to a gambling site.
- Only historical list GET requests are made. The former per-ticket detail requests are gone.
- Order identifiers are used in memory to deduplicate during acquisition, then discarded. Retains timestamps, stakes, returns, currency, report metadata and separate aggregate appearance counts (top ten categories); individual match labels are not attached to records.
- Partial imports and excluded records are disclosed. The history response was inspected live in December 2026; the extension itself still needs a live installed-Chrome integration test.

## Test and package

```sh
npm test
npm run package
```

The upload package contains only extension files with manifest.json at the ZIP root. It excludes Chrome Store signing metadata, tests and docs.

## Store review

See [STORE-LISTING.md](STORE-LISTING.md) for suggested accurate copy and [PRIVACY.md](PRIVACY.md) for the revised public privacy-policy draft. Update the privacy policy and actual listing screenshots to match the revised package before submitting it to Google. Approval is not guaranteed; ask for clarification if the historical integration is itself deemed impermissible. Do not bypass enforcement.

Publish the updated version-specific privacy policy before submitting this revision.

## Offline HTML preview

Run `npm run preview` to generate `dist/betting-wrapped-preview.html`. The file embeds the report renderer, CSS and fictional preview data. Open it in a browser without an extension or network connection; use **Import JSON** to review a compatible file locally. The HTML itself does not connect to SportyBet and contains no personal records. If opened in a file viewer with JavaScript disabled, the pre-rendered fictional summary is still readable.

The current privacy draft is in PRIVACY.md. Confirm a published version-specific policy URL before submission.
