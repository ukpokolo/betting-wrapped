# Privacy policy — Betting Activity Wrapped for SportyBet (unofficial), version 0.2.0

**Purpose.** This extension lets you review recorded historical stakes, returns and activity. It does not place bets or provide predictions, odds recommendations or gambling strategies.

**Access and data.** When you click the extension toolbar icon while already signed in on a supported bet-history page, the extension makes read-only requests to that site's historical records endpoint using your browser's existing session. Responses may contain additional account-history fields or older records; the extension processes them in memory and retains only supported settled records for the current calendar year (timestamps, stakes, returns and currency), plus report metadata and counts of skipped records. Order IDs are used transiently to deduplicate records but are not retained. The extension does not read or store your password or session cookie values and does not collect team, market, selection or odds information into the report.

**Files.** You may also choose to import a JSON file. It is read locally, validated and reduced to the same financial record fields. Compatible older exports have betting-selection and identifier fields discarded. Exports are initiated by you and contain the report's financial records, currency and metadata. Saved JSON files remain on your device until you delete them; clearing the extension's session data does not delete exported copies or close reports already open in other tabs.

**Storage and sharing.** The extension keeps acquired reports in Chrome session storage and displays them locally. Imported files are held in the report page's memory. The extension has no external server, advertising, tracking or analytics. It does not send report data to a third party or sell it. The only data-acquisition network requests are to the supported history service. The browser supplies its existing login session in the normal way.

**Permissions.** Temporary `activeTab` access and `scripting` enable a user-initiated import only on the supported history page. `storage` holds the report in session storage. There are no persistent website host permissions. Click Clear session data in the report to remove the stored report. Session storage is also cleared when the browser restarts or the extension is reloaded, disabled or updated.

**Contact and affiliation.** Use the support contact on the Chrome Web Store listing. This is an unofficial independent extension; not endorsed by SportyBet.
