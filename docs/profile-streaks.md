# Profile practice streaks

## What changed

The student Profile page now includes a LeetCode-style practice activity calendar above the existing account details. The existing profile fields, appearance selector, and their order and behavior are unchanged.

The calendar covers the 365 days ending today, with each square representing one local calendar date aligned into seven weekday rows and week columns. Month labels align to the week containing each month's first day; a partial month at the far left is left unlabeled to avoid two labels colliding. A narrow blank column separates month groups at month boundaries, while dates remain aligned to their actual weekdays. A date with no completed rounds uses the empty level; dates with one, two or three, or four or more rounds use progressively stronger violet levels. Hovering a date shows its date and the number of tests completed that day. The calendar scrolls horizontally on narrow screens so its daily cells remain legible.

The summary above the calendar reports active days during the displayed year, the current streak, and the longest streak in the available attempt history. A current streak includes today when there is activity today; otherwise it continues from yesterday. Streaks count consecutive calendar days with at least one completed quiz round.

## Data flow

`StudentProfile` uses the existing authenticated `fetchSummary()` request. The quiz summary API now adds `activityDates`, containing the `createdAt` date of each attempt belonging to the authenticated user. This field is used only to construct the Profile calendar; the existing `recent` field remains limited to five attempts and keeps its prior shape. No database schema or attempt-writing behavior changed.

The calendar groups dates in the browser's local timezone. It does not invent activity for days without recorded quiz attempts. If the API request fails or the account has no attempts, the calendar displays an empty year and zero streak counts.

## Appearance and accessibility

The account details and activity streak appear as left and right cards on wide Profile layouts, and stack on narrow screens. The streak card presents activity totals in consistent slate statistic panels, with clear labels for active days and streak values. The activity levels use BrainBoost's existing violet color family. The panel, labels, empty cells, and borders use existing theme-aware white and slate styles, with the established dark-theme overrides in `frontend/src/index.css`, so the calendar follows both light and dark themes. The chart has a screen-reader summary; each cell exposes its date and test count through a tooltip. The calendar can be scrolled on small viewports.

## Files updated

- `frontend/src/pages/Home.jsx`: added the activity-calendar component and placed it in the Profile page.
- `backend/Controllers/QuizController.js`: added all attempt dates to the existing student summary response.
- `docs/profile-streaks.md`: documented the behavior, data source, streak rules, theme, accessibility, and implementation scope.
