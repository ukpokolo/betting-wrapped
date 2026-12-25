# Privacy notice — original Betting Wrapped for SportyBet, v0.1.0

This independent, unofficial extension displays a historical report based on the user's own betting history or a locally imported JSON file. It is not affiliated with or endorsed by SportyBet.

When invoked from the supported history page, the content script uses the browser's existing signed-in session to request the historical list and, for selected records, ticket details. The historical report retains order identifiers, timestamps, stakes, returns, status, currency, match/team/league/sport labels, market and pick labels, odds and applicable cash-out fields. It retains the report in Chrome session storage and also supports user-initiated JSON download or local import.

There is no extension-operated backend, third-party analytics service or advertising integration in the recovered source. The original extension does not read password or cookie values directly. Downloaded files can contain sensitive betting history; they remain on the device until deleted. Clearing session storage does not delete downloaded files.

The recovered manifest requests storage and declares a content script matching all `https://www.sportybet.com/*` pages, which checks for the history route before showing its import control. This notice describes the restored version rather than the minimized data model of later revisions.
