# Changelog

## 2.0.1 (2026-12-21)

- Every wait follows the webship-js steps standard (#3): the checks wait with webship-js's `eventually` instead of a
  loop with a pause, a read inside a wait no longer waits for an element, no error is swallowed, and every length
  comes from `waitBudget` (`worldParameters.timeouts.lookup`, `.step` and `.page`) instead of times written in the
  code. `WEBSHIP_APP_RUN_TIMEOUT` still wins for a run. Every step phrase is unchanged.

## 2.0.0

- First release: steps that wait for the run of a data app (on its own run state, stale parts and skeletons, with a
  watcher that sees a run start after an action), the busy message of a long task, running the app again, the error box
  of a failed script and the success, information, warning and error messages; widgets found by their labels (text
  boxes and areas, numbers, sliders, drop-downs, multi-selects, boxes, toggles, choices, dates, file uploaders, buttons,
  turned off or not); the sidebar, the pages of a multipage app, tabs, expandable sections, forms and the runs between
  two points; data grids (row count, columns, cells, rows with a value), plain tables, metrics and charts; a test app of
  our own with a DDEV build script (the app's own Python in the container, or this machine's), features, must-fail
  checks and CI on Node.js 24 and 26.
