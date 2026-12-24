# Betting Activity Wrapped for SportyBet (unofficial)

A local, read-only financial-awareness report for historical betting activity. Version 0.2.0 is a substantive revision of the original 0.1.0 submission, recovered from the developer's CRX. It is not affiliated with SportyBet.

## Install for development

1. Open Chrome's Extensions page (`chrome://extensions`) and enable Developer mode.
2. Select **Load unpacked** and choose the `extension/` directory.
3. Pin the extension if desired. Clicking the toolbar icon on an already authenticated supported bet-history page initiates a data read. Clicking the toolbar elsewhere opens the local report/import screen.
4. Choose **View fictional demo** to preview without signing into a betting service.

The report also accepts JSON exported by the revised extension and compatible legacy exports (legacy odds and identifiers are discarded when imported). Data is stored only in browser session storage unless the user explicitly exports a file.

## Changes and policy rationale

- Removed team, sport, market, odds and win-rate rankings, betting strategy summaries, cash-out counterfactuals, win/near-miss highlights and underlying selection/odds collection.
- Preserved colourful, animated year-in-review slides, financial totals, monthly spending and returns, activity frequency, spending awareness, import/export and a fictional data preview.
- Removed persistent access to the SportyBet domain; temporary `activeTab` access and `scripting` are used only after a toolbar click on an existing supported history page. The extension does not launch or link to a gambling site.
- Only historical list GET requests are made. The former per-ticket detail requests are gone.
- Order identifiers are used in memory to deduplicate during acquisition, then discarded. Only timestamps, stakes, returns, currency and report metadata are retained.
- Partial imports and excluded records are disclosed. The source history endpoint and settled-status mapping are inherited from 0.1.0 and have not been verified live.

## Test and package

```sh
npm test
npm run package
```

The upload package contains only extension files with manifest.json at the ZIP root. It excludes Chrome Store signing metadata, tests and docs.

## Store review

See [STORE-LISTING.md](STORE-LISTING.md) for suggested accurate copy and [PRIVACY.md](PRIVACY.md) for the revised public privacy-policy draft. Update the privacy policy and actual listing screenshots to match the revised package before submitting it to Google. Approval is not guaranteed; ask for clarification if the historical integration is itself deemed impermissible. Do not bypass enforcement.

The original privacy website should not be updated until ready to submit this revision; it currently describes version 0.1.0.

## Offline HTML preview

Run `npm run preview` to generate `dist/betting-wrapped-preview.html`. The file embeds the report renderer, CSS and fictional preview data. Open it in a browser without an extension or network connection; use **Import JSON** to review a compatible file locally. The HTML itself does not connect to SportyBet and contains no personal records. If opened in a file viewer with JavaScript disabled, the pre-rendered fictional summary is still readable.

The version-specific privacy policy has also been committed to [the privacy repository](https://github.com/ukpokolo/betting-wrapped-privacy/blob/main/v0.2.0.html). Use the GitHub Pages URL in STORE-LISTING.md after checking that publication is complete.
