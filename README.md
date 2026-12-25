# Betting Wrapped for SportyBet (unofficial)

The original version 0.1.0, recovered from the developer's Chrome extension package. This restores the original interface, insights, data model, historical import and demo, rather than the redesigned 0.2.0 and 0.3.0 reports. Chrome's package-generated update URL and signing metadata are excluded from the developer source/ZIP.

## Install locally

1. Open `chrome://extensions` and enable Developer mode.
2. Choose **Load unpacked** and select the `extension/` directory.
3. Click the extension icon to open the report. Use its fictional demo or import a compatible JSON file.
4. On the supported, already signed-in SportyBet bet-history page, the original **Make my Wrapped** button initiates the historical import.

## Build and test

```sh
npm test
npm run package
```

The ZIP is written to `dist/betting-wrapped-original-v0.1.0.zip`. Only extension sources and icons are packaged.

## Version history and limitations

The original Store rejection applies to this restored version. The rollback is not a claim of policy compliance or approval. The original manifest injects a content script on SportyBet URLs; the script conditionally presents its history action. It reads historical list and selected ticket detail endpoints, stores report data in browser session storage, and offers JSON import/export. The report includes historical team/league/market and odds statistics and cash-out comparisons. It does not place bets or initiate account transactions.

The original application is restored without functional changes. In particular, the original timestamp parser expects numeric timestamps, whereas a live response inspected in December 2026 used ISO timestamps. Installed-Chrome live import has not been tested as part of this rollback.

The revised versions remain in Git history:
- v0.2.0: `7f422fed131bf55a8da8872a8020ff6f8468f86c`
- v0.3.0: `cb07e3d29aede13e780cfc9231673c126200cd4a`

See PRIVACY.md for current data handling and STORE-LISTING.md for the factual review notes. No private account records or credentials are included.
