<p align="center"><img src="https://raw.githubusercontent.com/webship/streamlit-steps/2.0.x/assets/logo.svg" alt="Streamlit logo" width="160"></p>

# streamlit-steps

[![Test](https://github.com/webship/streamlit-steps/actions/workflows/test.yml/badge.svg)](https://github.com/webship/streamlit-steps/actions/workflows/test.yml)

<!-- links:start -->
**Links:** [npm](https://www.npmjs.com/package/@webship-js/streamlit-steps) · [GitHub](https://github.com/webship/streamlit-steps) · [Issues](https://github.com/webship/streamlit-steps/issues) · [Changelog](https://github.com/webship/streamlit-steps/blob/2.0.x/CHANGELOG.md) · [Webship-js](https://webship.co/docs/webship-js/2.0.x)
<!-- links:end -->

Cucumber step definitions for testing data apps built with Streamlit, with
[webship-js](https://webship.co/docs/webship-js/2.0.x), a BDD browser automation harness built on Playwright and
Cucumber-js. Every app of the framework is drawn from the same parts, whatever it does, so the pack covers them:

- **the run of the app**: the app runs its whole script again after almost every action; every step waits for that
  run to end, and a step says when a long task is still running, its busy message, or the error box of a script that
  failed;
- **widgets**, each found by its label: text boxes and text areas, numbers (typed, or stepped with + and -), sliders,
  drop-downs, multi-selects, boxes to tick, toggles, choices (radio buttons), dates and file uploaders (a file taken
  or refused), and the app's buttons;
- **layout**: the sidebar (open, closed, what it shows), the pages of a multipage app (the navigation, the current
  page), tabs and expandable sections;
- **forms**: their widgets start no run until the form is sent; a step counts the runs between two points;
- **session state**: what a session keeps across runs and pages, and loses in a new session;
- **data**: data grids (row count, columns, the value of a cell, a row with a value), plain tables, metrics (value,
  change and its way) and charts (shown and drawn);
- **messages**: success, information, warning and error.

No step waits on the clock, and none waits for the network to go quiet (the app talks over a socket that never goes
quiet). Each waits on the app's own signals: the state of its run on its root element, the parts not drawn again yet,
the parts still loading. See [How the steps wait](#how-the-steps-wait).

No step phrase names the framework: a scenario reads `When I pick "Blue" in the "Colour" drop-down` and
`Then row 1 of the "Sales" data grid should show "1200" in "Revenue"`.

Streamlit is under the Apache-2.0 licence. The pack's test app (in [`app/`](app)) is our own: a small sales desk with
made-up data on five pages (Overview, Widgets, New order, Visit counter, Reports).

CI builds that app with [DDEV](https://ddev.com) on the runner, the app's own Python in the web container, with the
suite on Node.js 24 and 26; it runs the whole suite twice and checks that the app is the same after each run, then runs
the assertions that must fail. See [The test app](#the-test-app) and
[`.github/workflows/test.yml`](.github/workflows/test.yml).

## The first page

A data app has no sign-in of its own (the pack adds none). A scenario starts on a page of the app with webship-js's own
step, then waits for the app's first run:

| Step | What it does |
| --- | --- |
| `Given I am on "/"` | Opens the app's first page (an address under `launchUrl`) |
| `And the app has finished running` | Waits until the first run is over and every part is drawn |
| `When I go to the "Widgets" page of the app` | Another page, through the app's navigation, the way a person goes there |

```gherkin
Scenario: The app opens on its first page
  Given I am on "/"
  And the app has finished running
  Then the current page of the app should be "Overview"
  And the "Orders" metric should be "333"
  When I go to the "New order" page of the app
  Then I should see "Fill in the order and send it."
```

## From nothing to a green run

What the machine needs: git and Node.js 24 or later with npm; for the container way, Docker and
[DDEV](https://ddev.com) too; for the way without containers, Python 3.11 or later (or [uv](https://docs.astral.sh/uv/)).
The app runs in one DDEV project (one web container, capped at 1 GB; the app takes about 150 MB), or on this machine's
Python.

**1. The app.** Each way makes the same app: the test app of the pack on the framework 1.68.0. There are no accounts.

The pack's own build script (the one CI runs) makes it in a DDEV project. The app brings its own language: uv, put in
the project folder, fetches a standalone Python into the project and installs the app's packages there, so no image is
built:

```bash
git clone https://github.com/webship/streamlit-steps.git
SITE_DIR="$PWD/app" streamlit-steps/.github/scripts/build-ddev-site.sh
```

The app answers at `https://streamlitsteps.ddev.site`. Without containers, the same script runs it with this machine's
Python (the app keeps running; its process id is in `app/app.pid`):

```bash
SITE_DIR="$PWD/app" SERVE=host PORT=8650 streamlit-steps/.github/scripts/build-ddev-site.sh
```

That app answers at `http://127.0.0.1:8650`.

In the [Webship Workspace](https://github.com/webship/workspace) (container-based, DDEV by default), its plugin for
this framework builds the same app in a sites folder and wires this pack into the testing setup of the site. A new
workspace has the `dev/` sites folder:

```bash
bash core/scripts/plugins.sh --require @webship.co/workspace-streamlit --with-needs
bash core/scripts/plugins.sh --activate streamlit --with-needs
bash core/scripts/plugins.sh --install streamlit
bash dev/cmd-streamlit-project.sh streamlitsite --install
bash dev/cmd-tools-testing.sh streamlitsite --run
```

That app answers at `https://streamlitsite.ddev.site`.

**2. A test project.**

```bash
mkdir app-tests && cd app-tests
npm init -y
npm install --save-dev webship-js @webship-js/streamlit-steps
npx init-webship-js
```

**3. `cucumber.js`.** Add the pack's step definitions after webship-js's own, give the world its address, and leave out
the one piece of browser console noise that is not the app's fault:

```javascript
requireModule: ['tsx/cjs'],
require: [
  'node_modules/webship-js/tests/step-definitions/**/*.js',
  'node_modules/@webship-js/streamlit-steps/tests/step-definitions/**/*.js',
],
tags: process.env.CUCUMBER_TAGS || 'not @wip and not @must-fail',
worldParameters: {
  launchUrl: process.env.LAUNCH_URL || 'https://streamlitsteps.ddev.site',
  // The test app has no accounts.
  users: {},
  javascript: {
    mode: process.env.WEBSHIP_JS_ERROR_MODE || 'warn',
    levels: ['error'],
    // A page opened by its own address (/widgets) first asks for /widgets/_stcore/health and host-config; the browser
    // logs their 404 as "Failed to load resource", then the app finds its right address by itself.
    ignore: 'Failed to load resource: the server responded with a status of 404.* @ .*/_stcore/(health|host-config)',
    beforeScenario: false,
    afterScenario: true,
  },
  // The ceilings of the waits, in ms (webship-js's waitBudget; WEBSHIP_WAIT_LOOKUP, _STEP and _PAGE win).
  timeouts: { lookup: 5000, step: 10000, page: 30000 },
  // … webship-js's own parameters (minWaitTime, screenshot …)
},
```

Nothing else is left out. This repository's own [`cucumber.js`](cucumber.js) is a whole example.

**4. A feature.** Copy one of the pack's features (they ship in
`node_modules/@webship-js/streamlit-steps/tests/features/`) into your `tests/features/`, or write one:

```gherkin
Feature: The order form
  Scenario: A form sends its values once
    Given I am on "/new-order"
    And the app has finished running
    When I enter "Acme" in the "Customer" text box
    And I pick "Notebook" in the "Product" drop-down
    And I send the form with its "Place order" button
    Then the app should show the success message "Order placed: 1 x Notebook for Acme."
```

The upload steps look for a file at its path, then in your `tests/fixtures/`, then in the pack's own (`orders.csv`,
`report.pdf`, `picture.png`): the pack's features run as they are.

**5. Run.** Set `LAUNCH_URL` to the app's address (the default is the build script's), and run:

```bash
LAUNCH_URL=https://streamlitsteps.ddev.site npx cucumber-js
LAUNCH_URL=http://127.0.0.1:8650 npx cucumber-js                  # the app run without containers
LAUNCH_URL=https://streamlitsite.ddev.site npx cucumber-js         # the Workspace's app
npx cucumber-js tests/features/widgets.feature                    # one feature
CUCUMBER_TAGS=@data npx cucumber-js                               # one tag
```

The pack's features are written for its test app (its pages, labels and data). For your own app, write the same steps
with your labels, headings and data.

## Install

```bash
npm install --save-dev webship-js @webship-js/streamlit-steps
```

Then add its steps to `cucumber.js`, after those of webship-js, as in [From nothing to a green run](#from-nothing-to-a-green-run).

In the [Webship Workspace](https://webship.co/docs/webship-workspace/1.0.x) (container-based, DDEV by default), the
[`@webship.co/workspace-streamlit`](https://github.com/webship/workspace-streamlit) plugin builds the test app and
wires this pack into its tests: see [its Install section](https://github.com/webship/workspace-streamlit#install).

## Steps

`I` and `we` both work where a step starts with a person. Every step waits for the app to finish running before it
reads or changes the page.

### The run of the app and its messages

| Step | |
| --- | --- |
| `Then the app should have finished running` / `When I wait for the app to finish running` / `Given the app has finished running` | Waits for the run the last action started |
| `Then the app should be running` / `Then the app should still be running` | A long task is under way (straight after its action) |
| `Then the busy message "Building the report..." should be shown` | The busy message of a long task |
| `When I run the app again` | As the "r" key: a new run with the same session |
| `When I press the "Say hello" button of the app` | A button, then the run it starts |
| `Then the app should show no error box` / `Then the app should show the error box "ZeroDivisionError: division by zero"` | The box a failed script shows |
| `Then the app should show the success message "…"` (`information`, `info`, `warning`, `error`) | A message of that kind holding the text |
| `Then the app should not show the error message "…"` / `Then the app should show no warning message` | None of that kind (with that text) |

### Widgets

| Step | |
| --- | --- |
| `When I enter "Mona" in the "Your name" text box` (`text area`) | Typed and sent (Enter; in a form, the field is left: Enter would send the form) |
| `Then the "Your name" text box should hold "Mona"` | |
| `When I set the "Quantity" number to "7"` / `When I increase the "Quantity" number` / `When I decrease …` | Typed, or stepped with its + and - buttons |
| `Then the "Quantity" number should be "7"` | |
| `When I set the "Discount" slider to "12"` / `Then the "Discount" slider should be at "12"` | With the arrow keys, one step per key |
| `When I pick "Blue" in the "Colour" drop-down` / `Then the "Colour" drop-down should show "Blue"` | |
| `Then the "Colour" drop-down should offer "Red, Green, Blue"` (`multi-select`) | The options, in order |
| `When I add "Large" to the "Sizes" multi-select` / `When I take "Medium" out of …` / `When I clear the "Sizes" multi-select` | |
| `Then the "Sizes" multi-select should hold "Medium, Large"` / `… should hold nothing` | Its chips, in order |
| `When I tick the "Gift wrap" box` / `When I untick …` / `Then the "Gift wrap" box should (not) be ticked` | |
| `When I switch on the "Express delivery" toggle` / `switch off` / `Then the "Express delivery" toggle should be on` (`off`) | |
| `When I mark "Next day" in the "Shipping" choice` / `Then the "Shipping" choice should be on "Next day"` | A choice of radio buttons |
| `When I type the date "2026-03-07" into the "Delivery date" date field` / `Then the "Delivery date" date field should hold "2026-03-07"` | YYYY-MM-DD, typed part by part |
| `When I upload "orders.csv" with the "Attach a file" uploader` | Through the file chooser, as a person does |
| `Then the "Attach a file" uploader should list "orders.csv"` / `… should refuse "report.pdf" with "files are not allowed"` / `… should list no file` | |
| `When I take "orders.csv" out of the "Attach a file" uploader` | |
| `Then the "Colour" drop-down should (not) be turned off` (every kind above) | Disabled or not |

### Layout, pages and forms

| Step | |
| --- | --- |
| `When I open the sidebar` / `When I close the sidebar` / `Then the sidebar should be open` (`closed`) | |
| `Then the sidebar should (not) show "Filters"` | |
| `When I go to the "New order" page of the app` / `Then the current page of the app should be "New order"` | The navigation of a multipage app |
| `Then the app should list the pages "Overview, Widgets, New order, Visit counter, Reports"` | In order |
| `When I show the "Data" tab of the app` / `Then the "Data" tab of the app should be selected` / `… should show "Sales"` | |
| `When I expand the "About this data" section` / `collapse` / `Then the "About this data" section should be expanded` (`collapsed`) / `… should show "…"` | |
| `When I send the form with its "Place order" button` | The form's submit button, then the run it starts |
| `Given I note how many times the app has run` / `Then the app should not have run since then` / `… should have run 1 time since then` | Runs counted between two points |

### Data

| Step | |
| --- | --- |
| `Then the "Sales" data grid should have 24 rows` | All rows, not only those in view |
| `Then the "Sales" data grid should have the columns "Region, Month, Orders, Revenue"` | |
| `Then row 3 of the "Sales" data grid should show "East" in "Region"` | Row 1 is the first row of data |
| `Then the "Sales" data grid should (not) have a row with "West" in "Region"` | |
| `Then the "Products" table should show "14" for "Desk lamp" in "In stock"` / `Then the "Products" table should have 5 rows` | A plain table; a row is named by its first cell |
| `Then the "Orders" metric should be "333"` / `Then the "Orders" metric should go up by "+12%"` (`down`) | |
| `Then the "Revenue by month" chart should be shown` / `Then the app should show 2 charts` (`no charts`) | Drawn: an svg with marks or a canvas with a size |

A data grid, a table or a chart is named by the heading just above it ("Sales", "Revenue by month"): give each one a
heading, as a person reading the page would expect.

## How the steps wait

- The app's root element (`data-testid="stApp"`) says whether its script runs: `data-test-script-state` goes
  `running`, then `notRunning`. Its `data-test-connection-state` says whether it is `CONNECTED`. Parts not drawn again
  yet carry `data-stale="true"`; parts still loading show a skeleton.
- A run starts a moment after the action that asks for it (the change goes over the app's socket first). A check made
  at once would see the app idle before its run begins. So the pack puts a small watcher in every page (a Before hook
  adds it to the browser context): it counts the runs that start and notes the last click, key press or change. The
  app has finished running when it is idle, connected, nothing is stale, no skeleton is left, **and** the last action
  was followed by a run, or none came within a short grace (600 ms; `WEBSHIP_APP_RUN_GRACE` changes it). Actions that
  start no run (typing in a form, clicking a tab) only wait for that grace.
- A run may take at most `worldParameters.timeouts.page` (30 seconds by default; `WEBSHIP_APP_RUN_TIMEOUT` wins), below
  webship-js's 45 second step timeout. A check waits up to `timeouts.step` (10 seconds), a look up to `timeouts.lookup` (5).
- The steps of webship-js (`I press "…"`, `I am on "…"`) do not wait for a run: put `the app has finished running`
  after them, or use the pack's own steps (`I press the "…" button of the app`).

## What the framework does that a suite meets

- Enter in a text box inside a form sends the whole form: the text box step leaves the field there instead.
- A data grid is drawn on a canvas; the pack reads the grid it keeps for screen readers, which holds the row count of
  every row but only the rows drawn (a long grid draws the rows in view).
- A box and a toggle hide their real input under their label: the steps click the label, as a person does.
- A multi-select does not offer the options it already holds; it offers "Select all" first (the pack leaves it out of
  the list it compares).
- The date field is typed part by part (year, month, day) in the order the field shows them, then closed (Escape) for
  the app to get it.
- An uploader that refuses a file lists it with an error beside it ("application/pdf files are not allowed").
- A failed script's error box shows the error, the traceback with the server's file paths, and links to search sites.
  For an app in production, turn the details off (`client.showErrorDetails`).

## Rules of a suite

- **Find things the way a person does**: by the label of a widget, the heading over a table or a chart, the name of a
  tab, a page, a button or a section.
- **A suite makes nothing the app keeps** unless the app is yours to reset: the test app writes nothing to disk, and a
  new page load is a new session.
- **Waits are the app's own**: see [How the steps wait](#how-the-steps-wait).

## The test app

The build script [`.github/scripts/build-ddev-site.sh`](.github/scripts/build-ddev-site.sh) makes the app in a DDEV
project of type `generic`, with no database container, the web container capped at 1 GB; or, with `SERVE=host`, on
this machine's Python:

1. the test app of [`app/`](app) (our own code, made-up data) with the framework pinned to one release
   (`STREAMLIT_VERSION`, 1.68.0 by default): the pages Overview (metrics, two charts, a data grid, a table, a warning,
   an expandable section, three tabs, a region filter in the sidebar), Widgets (one of each widget, each writing what
   it holds), New order (a form), Visit counter (session state) and Reports (a long task with a busy message, an error
   message and a script that fails on purpose);
2. in DDEV, uv (in the project folder) fetches Python 3.12 into the project and installs the app's packages in
   `.venv`; the app runs as a daemon of the web container on port 8501 (the router sends the project's address to it).
   The overlay `.ddev/config.streamlit.yaml` holds the daemon, the port and uv's folders.

The test app ships in the npm package too (`app/`): the Webship Workspace's builder takes it from there.

Settings: `PROJECT_NAME`, `SITE_DIR`, `STREAMLIT_VERSION`, `PYTHON_VERSION`, `SERVE`, `PORT`, `MEMORY_LIMIT`,
`START_LOCK`; `COUNTS_ONLY=1` prints what the app holds.

## Not covered

- Chat elements (chat input and messages), the camera and audio inputs, the colour picker, time and date-time inputs,
  date ranges, select sliders, pills and segmented buttons, feedback widgets.
- Editing a data grid (`data_editor`), selecting its rows or sorting it, and grids longer than their view.
- The content of charts (their values); dialogs, popovers and the status container; the app's sign-in (OIDC).
- The app served under a path prefix (`server.baseUrlPath`), static hosting and the app embedded in another page.

## Licence

MIT, see [LICENSE](LICENSE). The test app is our own code under the same licence; Streamlit is Apache-2.0.

---

Logo: the Streamlit icon from [Simple Icons](https://simpleicons.org) 16.37.0 (CC0-1.0), filled with the brand colour
the set lists (#FF4B4B).
