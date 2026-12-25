# Proposed Chrome Web Store listing — version 0.3.0

**Name:** Betting Activity Wrapped for SportyBet (unofficial)

**Short description:** Reflect on your historical stakes, returns and activity. Read-only, user-initiated, and processed on your device. Unofficial.

**Description:**

Review your historical betting expenditure and activity through a colourful, private year-in-review report. View recorded stakes and returns, net results, monthly spending, active days, financial outcome sequences, largest recorded returns and losses, and aggregate historical sport, competition and team appearances. No sport, competition or team is ranked by success, profit or odds. These summaries describe past records, not advice about future bets.

When you are already signed in on a supported bet-history page, clicking the extension toolbar icon initiates a read-only import. You can also choose a compatible local JSON file or preview a fictional report. All report processing is local. You may download report data as JSON or clear the temporary session data.

This extension does not provide bet placement, deposits, cash-outs, live odds, predictions, strategy rankings or affiliate links. It does not direct users to gambling sites. It is independent and not affiliated with or endorsed by SportyBet. History may be incomplete; figures are historical stakes and returns, not a full account statement.

**Single purpose:** Local retrospective financial and activity reporting for a user's own historical records.

**Permission justifications:**
- activeTab: temporary access only when the user invokes the extension; confirms current URL is a supported history page.
- scripting: invokes the read-only history importer after a user action.
- storage: keeps minimized report data in browser session storage; user may clear it.

**Screenshots:** Capture the fictional demo's financial overview, monthly spending, historical appearance counts, activity frequency, and reflection screen. Clearly disclose fictional data. Do not use screenshots from 0.1.0 or screenshots containing real user data, gambling calls to action or old strategy rankings.

**Review test instructions:** Load the extension, click its toolbar icon on a non-history page to open the report, then choose View fictional demo. Demonstrate local JSON import/export and clear controls. A live history import requires an existing authorized account; do not supply personal credentials or gambling account details in public assets. Explain that the developer can provide a safe, authorized testing method if the reviewer needs to test the live integration.

**Version-specific privacy URL:** Publish the v0.3.0 privacy policy and verify its public URL before submitting.
