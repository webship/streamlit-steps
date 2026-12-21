'use strict';

// Shared helpers for the step files of this pack.
//
// Not a step file: it registers no step definitions and no hooks. It holds the
// plumbing the steps use and that a project can require for its own steps.
//
// A data app runs its whole script again (a "run") after almost every action:
// a click, a changed widget, a submitted form. While it runs, the app's root
// element says so (`data-test-script-state="running"`), the parts it has not
// drawn again yet are marked stale (`data-stale="true"`), and parts still
// loading show a skeleton. Every step of this pack waits for the run an action
// started to finish, on those signals and never on a fixed sleep:
//
// - a small watcher is put into the page the first time a step looks at it: it
//   counts the runs that start and notes the time of the last click, key press
//   or change made in the page;
// - the app has finished running when its root says notRunning, it is
//   connected, nothing is stale and no skeleton is left, AND the last action
//   was followed by a run, or none came within a short grace period (an action
//   that starts no run, such as typing in a field of a form, or clicking a tab).
//
// The grace period exists because a run starts a moment after the click that
// asks for it (the browser sends the change over the app's socket first): a
// check made at once would see the app idle before its run has even begun.
//
// Everything builds on webship-js's own helpers (`friendly`) so the steps fail
// the way the core webship-js steps do.

const fs = require('fs');
const path = require('path');
const webship = require('webship-js/tests/step-definitions/webship');

const { friendly, waitBudget } = webship;

/** How long an action may take to start a run before the app counts as idle (ms). WEBSHIP_APP_RUN_GRACE changes it. */
const GRACE = Number(process.env.WEBSHIP_APP_RUN_GRACE || 600);

/**
 * The per-assertion wait budget: `minWaitTime.page` from cucumber.js, at least
 * webship-js's `waitBudget(world, 'step')` (`WEBSHIP_WAIT_STEP`, then
 * `worldParameters.timeouts.step`, 10 seconds by default). Kept below
 * webship-js's 45 second step timeout.
 */
function budget(world) {
  return Math.max((world && world.minWaitTime && world.minWaitTime.page) || 0, waitBudget(world, 'step'));
}

/**
 * How long a look for something that is there at once or not at all may take
 * (ms): webship-js's `waitBudget(world, 'lookup')` (`WEBSHIP_WAIT_LOOKUP`, then
 * `worldParameters.timeouts.lookup`, 5 seconds by default).
 */
function lookup(world) {
  return waitBudget(world, 'lookup');
}

/**
 * How long a run may take (ms): WEBSHIP_APP_RUN_TIMEOUT, else webship-js's
 * `waitBudget(world, 'page')` (`WEBSHIP_WAIT_PAGE`, then
 * `worldParameters.timeouts.page`, 30 seconds by default). Kept below the step
 * timeout.
 */
function runBudget(world) {
  return Number(process.env.WEBSHIP_APP_RUN_TIMEOUT) || waitBudget(world, 'page');
}

/** White space collapsed and trimmed. */
function clean(text) {
  return String(text === null || text === undefined ? '' : text).replace(/\s+/g, ' ').trim();
}

/** A list for an error message: `"a", "b", "c"` or `(none)`. */
function listed(values) {
  const items = [...new Set((values || []).map(clean).filter(Boolean))];
  return items.length ? items.map((item) => `"${item}"`).join(', ') : '(none)';
}

/** The same text, letter case and white space aside. */
function same(a, b) {
  return clean(a).toLowerCase() === clean(b).toLowerCase();
}

/** Whether `text` holds `part`, letter case and white space aside. */
function holds(text, part) {
  return clean(text).toLowerCase().includes(clean(part).toLowerCase());
}

/** A comma-separated list of a step ("Small, Large") as its items. */
function items(text) {
  return String(text || '').split(',').map(clean).filter(Boolean);
}

/** A regular expression that matches exactly this text (white space aside), for Playwright filters. */
function exactly(text) {
  const escaped = clean(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
  return new RegExp(`^\\s*${escaped}\\s*$`, 'i');
}

/** A whole number of a step: "3", or "no" for 0. */
function count(text) {
  return text === 'no' ? 0 : Number(text);
}

/**
 * Read `read` until `check` accepts its value, at most `timeout` ms (the
 * budget by default), with webship-js's `eventually`; then throw the friendly
 * error `explain` builds from the last value read, in the step's own words.
 * (webship-js's `eventually` reads an error of `read` as "not yet", so what it
 * throws is the wait running out.) A read must not wait for an element: it
 * runs inside the wait.
 */
async function eventually(world, read, check, explain, timeout) {
  let value;
  try {
    return await webship.eventually(world, async () => { value = await read(); return value; },
      (v) => v !== undefined && check(v), { timeout: timeout || budget(world) });
  } catch (error) {
    throw friendly(await explain(value));
  }
}

/** The visible elements of a locator, as a new locator. */
function visible(locator) {
  return locator.filter({ visible: true });
}

/**
 * Wait until a locator has at least one visible element, and give the first.
 * When there is none in time, fail with `explain()` (a message and a hint).
 */
async function one(world, locator, explain, timeout) {
  const shown = visible(locator);
  await eventually(world, () => shown.count(), (n) => n > 0, () => explain(), timeout);
  return shown.first();
}

// ---------------------------------------------------------------------------
// The run of the app
// ---------------------------------------------------------------------------

/**
 * The watcher a page gets: it counts the runs that start (the root's script
 * state turning to "running") and notes when the last click, key press or
 * change was made. Runs in the page, so it uses nothing from here.
 */
function watcher() {
  if (window.__webshipAppRuns) return;
  const state = { runs: 0, lastRunStart: 0, lastAction: 0, watching: false };
  window.__webshipAppRuns = state;
  const note = () => { state.lastAction = performance.now(); };
  ['pointerup', 'keyup', 'change', 'input', 'drop'].forEach((type) => document.addEventListener(type, note, true));
  const attach = () => {
    const root = document.querySelector('[data-testid="stApp"]');
    if (!root || state.watching) return !!root;
    state.watching = true;
    if (root.getAttribute('data-test-script-state') === 'running') { state.runs += 1; state.lastRunStart = performance.now(); }
    new MutationObserver(() => {
      if (root.getAttribute('data-test-script-state') === 'running') {
        state.runs += 1;
        state.lastRunStart = performance.now();
      }
    }).observe(root, { attributes: true, attributeFilter: ['data-test-script-state'] });
    return true;
  };
  if (!attach()) {
    const timer = setInterval(() => { if (attach()) clearInterval(timer); }, 50);
  }
}

/**
 * Put the watcher into the page if it is not there yet (the pack's Before hook
 * adds it to every page the browser context opens; a page of a context a step
 * opened later gets it here).
 */
async function watch(world) {
  // The page may be leaving for another one as it is asked; the init script of the context puts the watcher into the
  // next page, so only that error is let go.
  await world.page.evaluate(watcher).catch((error) => {
    if (!/context was destroyed|navigat/i.test(String(error && error.message))) throw error;
  });
}

/** What the page says about its run: the script state, the connection, stale parts, skeletons, the last action. */
async function runState(world) {
  return world.page.evaluate((grace) => {
    const root = document.querySelector('[data-testid="stApp"]');
    const state = window.__webshipAppRuns || { runs: 0, lastRunStart: 0, lastAction: 0 };
    const now = performance.now();
    const pending = state.lastAction > state.lastRunStart && now - state.lastAction < grace;
    return {
      found: !!root,
      script: root ? root.getAttribute('data-test-script-state') : null,
      connection: root ? root.getAttribute('data-test-connection-state') : null,
      stale: document.querySelectorAll('[data-stale="true"]').length,
      skeletons: document.querySelectorAll('[data-testid="stSkeleton"]').length,
      spinner: [...document.querySelectorAll('[data-testid="stSpinner"]')].map((e) => e.innerText.trim()).filter(Boolean),
      pending,
      runs: state.runs,
    };
  }, GRACE);
}

/** Whether a run state is "finished": not running, connected, nothing stale, no skeleton, no action still waiting for its run. */
function idle(s) {
  return s.found && s.script === 'notRunning' && s.connection === 'CONNECTED' && !s.stale && !s.skeletons && !s.pending;
}

/** The state of a run in words, for a failure message. */
function described(s) {
  if (!s) return 'the page did not answer';
  if (!s.found) return 'the page shows no app (no element data-testid="stApp")';
  const parts = [`script state "${s.script}"`, `connection "${s.connection}"`];
  if (s.stale) parts.push(`${s.stale} part(s) not drawn again yet`);
  if (s.skeletons) parts.push(`${s.skeletons} part(s) still loading`);
  if (s.spinner.length) parts.push(`the busy message ${listed(s.spinner)}`);
  return parts.join(', ');
}

/**
 * Wait until the app has finished running: the run the last action started
 * (if any) is over and every part of the page is drawn. Every step of the pack
 * calls it before it reads or changes the page.
 */
async function settle(world, timeout) {
  await watch(world);
  return eventually(world, () => runState(world), idle, (s) => ({
    message: `The app did not finish running in ${Math.round((timeout || runBudget(world)) / 1000)} s: ${described(s)}.`,
    hint: 'A run ends when the app\'s root element (data-testid="stApp") says data-test-script-state="notRunning" and no part is stale. A long task can take longer: WEBSHIP_APP_RUN_TIMEOUT=<milliseconds> gives it more time.',
  }), timeout || runBudget(world));
}

// ---------------------------------------------------------------------------
// Widgets: found by their label, as a person reads it
// ---------------------------------------------------------------------------

/** The kinds of widget a step names, with the element that holds each and the words for messages. */
const WIDGETS = {
  'text box': { testid: 'stTextInput', role: 'textbox' },
  'text area': { testid: 'stTextArea', role: 'textbox' },
  number: { testid: 'stNumberInput', role: 'spinbutton' },
  slider: { testid: 'stSlider', role: 'slider' },
  'drop-down': { testid: 'stSelectbox', role: 'combobox' },
  'multi-select': { testid: 'stMultiSelect', role: 'combobox' },
  box: { testid: 'stCheckbox', role: 'checkbox' },
  toggle: { testid: 'stCheckbox', role: 'switch' },
  choice: { testid: 'stRadio', role: 'radiogroup' },
  date: { testid: 'stDateInput', role: 'group' },
  uploader: { testid: 'stFileUploader', role: 'region' },
};

/** The labels of the visible widgets of one kind, for an error message. */
async function widgetLabels(world, kind) {
  const spec = WIDGETS[kind];
  return world.page.locator(`[data-testid="${spec.testid}"]`).evaluateAll((all, role) => all
    .filter((el) => el.offsetParent !== null && (!role || el.querySelector(`[role="${role}"], input[type="checkbox"]`)))
    .filter((el) => role !== 'switch' || el.querySelector('[role="switch"]'))
    .filter((el) => role !== 'checkbox' || el.querySelector('input[type="checkbox"]:not([role="switch"])'))
    .map((el) => {
      const label = el.querySelector('[data-testid="stWidgetLabel"]');
      return label ? label.textContent : el.textContent;
    }), spec.role).catch(() => []);
}

/**
 * The visible widget of a kind whose label reads `label` (letter case and
 * white space aside). Its label is the widget's own label element; a box or a
 * toggle carries its label beside it.
 */
async function widget(world, kind, label) {
  await settle(world);
  const spec = WIDGETS[kind];
  const page = world.page;
  let found = page.locator(`[data-testid="${spec.testid}"]`).filter({
    has: page.locator('[data-testid="stWidgetLabel"]', { hasText: exactly(label) }),
  });
  if (kind === 'box') found = found.filter({ has: page.locator('input[type="checkbox"]:not([role="switch"])') });
  if (kind === 'toggle') found = found.filter({ has: page.locator('[role="switch"]') });
  return one(world, found, async () => ({
    message: `The app shows no ${kind} "${label}".`,
    hint: `A ${kind} is found by its label. The app shows the ${kind === 'box' ? 'boxe' : kind}s ${listed(await widgetLabels(world, kind))}.`,
  }));
}

/** The control a person types in, picks or presses in a widget (its role). */
function control(kind, element) {
  const spec = WIDGETS[kind];
  if (kind === 'box' || kind === 'toggle') return element.locator('input[type="checkbox"]').first();
  if (kind === 'uploader') return element.locator('input[type="file"]').first();
  return element.getByRole(spec.role).first();
}

/** Do an action, then wait for the run it starts to end. */
async function act(world, action) {
  await action();
  await settle(world);
}

// ---------------------------------------------------------------------------
// Parts of the page found by the heading above them
// ---------------------------------------------------------------------------

/**
 * The elements with `testid` that a heading reading `name` comes just before
 * (the nearest heading above the element, in the order of the page). The
 * caption of a chart, a table or a data grid is usually a heading such as
 * "Revenue by month".
 */
async function underHeading(world, testid, name) {
  await settle(world);
  const page = world.page;
  const index = await page.evaluate(({ testid: id, name: wanted }) => {
    const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const all = [...document.querySelectorAll(`[data-testid="${id}"]`)].filter((el) => el.offsetParent !== null);
    const headings = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((h) => h.offsetParent !== null);
    const titles = [];
    let found = -1;
    all.forEach((el, i) => {
      let title = '';
      for (const h of headings) {
        if (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) title = h.textContent;
      }
      titles.push(title);
      if (found < 0 && norm(title) === norm(wanted)) found = i;
    });
    return { found, titles };
  }, { testid, name });
  return index;
}

/** One element with `testid` under the heading `name`, or a friendly failure that lists the headings found. */
async function partUnder(world, testid, name, what) {
  let last;
  await eventually(world, async () => (last = await underHeading(world, testid, name)), (r) => r.found >= 0, (r) => ({
    message: `The app shows no ${what} under the heading "${name}".`,
    hint: `A ${what} is found by the heading just above it. The ${what}s shown sit under ${listed((r || last || { titles: [] }).titles.map((t) => t || '(no heading)'))}.`,
  }));
  return visible(world.page.locator(`[data-testid="${testid}"]`)).nth(last.found);
}

// ---------------------------------------------------------------------------
// Files
// ---------------------------------------------------------------------------

/**
 * The path of a file a step names: as given if it exists (absolute, or from
 * the project folder), else in the folders of webship-js's `filesPath`
 * world parameter, tests/fixtures/ of the project and of this pack.
 */
function fixture(world, name) {
  const params = (world && world.parameters) || {};
  const places = [
    name,
    params.filesPath && path.join(params.filesPath, name),
    path.join(process.cwd(), 'tests', 'fixtures', name),
    path.join(__dirname, '..', 'fixtures', name),
  ].filter(Boolean);
  const found = places.find((p) => fs.existsSync(p));
  if (!found) {
    throw friendly({
      message: `The file "${name}" was not found.`,
      hint: `It was looked for in ${listed(places.map((p) => path.relative(process.cwd(), p) || p))}.`,
    });
  }
  return path.resolve(found);
}

module.exports = {
  GRACE,
  budget,
  lookup,
  runBudget,
  clean,
  listed,
  same,
  holds,
  items,
  exactly,
  count,
  eventually,
  visible,
  one,
  watcher,
  watch,
  runState,
  idle,
  described,
  settle,
  WIDGETS,
  widgetLabels,
  widget,
  control,
  act,
  underHeading,
  partUnder,
  fixture,
};
