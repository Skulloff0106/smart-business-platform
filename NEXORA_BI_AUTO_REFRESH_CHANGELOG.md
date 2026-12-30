# NEXORA BI fixes

- Fixed the feature guard so a missing role verification cannot remain on an indefinite loading screen. A failed verification now displays the actual error and a Retry action.
- Added silent 10-minute automatic data refresh to pages using `useAsync` (dashboard, inventory, billing, expenses, reports, and AI).
- Refresh pauses while the browser tab is hidden and checks when the tab becomes visible again.
- This refreshes page data, not the browser itself, so it does not interrupt forms or navigation.

Replace the two files at their matching paths. No database changes are included.
