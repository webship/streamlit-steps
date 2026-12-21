'use strict';

// The run of the app (it runs its script again after almost every action), its
// busy message, the error box it shows when its script fails, and the
// messages it writes (success, information, warning, error).

const { Before, When, Then } = require('@cucumber/cucumber');
const { friendly } = require('webship-js/tests/step-definitions/webship');
const {
  lookup,
  clean,
  listed,
  holds,
  eventually,
  visible,
  watcher,
  runState,
  described,
  settle,
  one,
} = require('./app-helpers');

// Every page of the scenario's browser context gets the watcher of the run
// (app-helpers.js) before its own scripts start, so the first action of a
// scenario is seen too. Runs after webship-js's own Before hook, which opens
// the context.
Before(async function () {
  if (this.context) await this.context.addInitScript(watcher);
});

/**
 * Wait until the app has finished running: the run the last action started is
 * over and every part of the page is drawn again. The other steps of the pack
 * wait for it themselves; this step is for after a step of webship-js
 * (`I am on "/widgets"`, `I press "Say hello"`), before one that reads the page.
 *
 * Example #1: Then the app should have finished running
 * Example #2: When I wait for the app to finish running
 * Example #3: And we wait for the app to finish running
 * Example #4: Given the app has finished running
 * Example #5: Then the app has finished running
 */
Then(/^(?:the app should have finished running|(?:I |we )?wait for the app to finish running|the app has finished running)$/, async function () {
  await settle(this);
});

/**
 * The app is running right now: a long task is under way (its busy message,
 * if it shows one, is on the page). Checked as soon as the step starts, so it
 * goes straight after the action that starts the task.
 *
 * Example #1: Then the app should be running
 * Example #2: And the app should still be running
 * Example #3: Then the app should be running
 * Example #4: And the app should be running
 * Example #5: But the app should be running
 */
Then(/^the app should (?:still )?be running$/, async function () {
  await eventually(this, () => runState(this), (s) => s.found && s.script === 'running', (s) => ({
    message: `Expected the app to be running, but it is not: ${described(s)}.`,
    hint: 'The step must come straight after the action that starts a long task: a short run is over before the step looks.',
  }), lookup(this));
});

/**
 * The busy message of a long task (shown while it runs) is on the page.
 *
 * Example #1: Then the busy message "Building the report..." should be shown
 * Example #2: And the busy message "Loading" should be shown
 * Example #3: Then the busy message "Building the report" should be shown
 * Example #4: And the busy message "Building the report..." should be shown
 * Example #5: But the busy message "Building the report..." should be shown
 */
Then(/^the busy message "([^"]*)" should be shown$/, async function (text) {
  await eventually(this, () => runState(this), (s) => s.spinner.some((t) => holds(t, text)), (s) => ({
    message: `Expected the busy message "${text}", but the app shows ${s && s.spinner.length ? `the busy message ${listed(s.spinner)}` : 'no busy message'}.`,
    hint: 'A busy message shows only while its task runs: the step must come straight after the action that starts it.',
  }), lookup(this));
});

/**
 * Run the app again, as the "r" key does (it keeps what the session holds).
 *
 * Example #1: When I run the app again
 * Example #2: And we run the app again
 * Example #3: When I run the app again
 * Example #4: And I run the app again
 * Example #5: When we run the app again
 */
When(/^(?:I |we )?run the app again$/, async function () {
  await settle(this);
  const page = this.page;
  const root = page.locator('[data-testid="stApp"]');
  const before = (await runState(this)).runs;
  // Away from any field: a key typed in a field would be typed into it.
  await root.click({ position: { x: 1, y: 1 } });
  await page.keyboard.press('r');
  await eventually(this, () => runState(this), (s) => s.runs > before, () => ({
    message: 'The app did not run again after the "r" key.',
    hint: 'The app runs again with the "r" key when the focus is on no field; an app whose settings turn the key off cannot be run again this way.',
  }), lookup(this));
  await settle(this);
});

/**
 * The app shows no error box (its script did not fail), or shows one with this
 * text (the error's first line).
 *
 * Example #1: Then the app should show no error box
 * Example #2: Then the app should show the error box "ZeroDivisionError: division by zero"
 * Example #3: And the app should show the error box "division by zero"
 * Example #4: But the app should show no error box
 * Example #5: And the app should show no error box
 */
Then(/^the app should show (?:no error box|the error box "([^"]*)")$/, async function (text) {
  await settle(this);
  const boxes = visible(this.page.locator('[data-testid="stException"]'));
  const firstLines = async () => (await boxes.allInnerTexts()).map((t) => clean(String(t).split('\n')[0]));
  if (text == null) {
    const shown = await firstLines();
    if (shown.length) {
      throw friendly({
        message: `Expected no error box, but the app shows ${listed(shown)}.`,
        hint: 'The script of the page failed: its error box shows the error and where it happened.',
      });
    }
    return;
  }
  await eventually(this, firstLines, (all) => all.some((t) => holds(t, text)), (all) => ({
    message: `Expected the error box "${text}", but the app shows ${all && all.length ? listed(all) : 'no error box'}.`,
    hint: 'An error box (data-testid="stException") shows when the script of the page fails.',
  }));
});

const KINDS = { success: 'Success', information: 'Info', info: 'Info', warning: 'Warning', error: 'Error' };

/** The visible messages of a kind, their texts. */
async function messages(world, kind) {
  const id = KINDS[kind];
  return world.page.locator(`[data-testid="stAlertContent${id}"]`).evaluateAll((all) => all
    .filter((e) => e.offsetParent !== null)
    .map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
}

/** Every visible message, as "kind: text". */
async function everyMessage(world) {
  const all = [];
  for (const kind of ['success', 'information', 'warning', 'error']) {
    for (const text of await messages(world, kind)) all.push(`${kind}: ${text}`);
  }
  return all;
}

/**
 * The app shows a message of a kind (success, information, warning or error)
 * that holds the text.
 *
 * Example #1: Then the app should show the success message "Order placed: 1 x Notebook for Acme."
 * Example #2: And the app should show the information message "Rush order: it ships today."
 * Example #3: Then the app should show the warning message "Out of stock: Backpack"
 * Example #4: Then the app should show the error message "Customer is required."
 * Example #5: And the app should show the info message "Hello, Mona!"
 */
Then(/^the app should show the (success|information|info|warning|error) message "([^"]*)"$/, async function (kind, text) {
  await settle(this);
  await eventually(this, () => messages(this, kind), (all) => all.some((t) => holds(t, text)), async () => ({
    message: `Expected the ${kind} message "${text}". The app shows ${listed(await everyMessage(this))}.`,
    hint: 'A message is read by its kind (its colour and icon) and its text.',
  }));
});

/**
 * The app shows no message of a kind with that text, or no message of that
 * kind at all.
 *
 * Example #1: Then the app should not show the error message "Customer is required."
 * Example #2: And the app should show no error message
 * Example #3: Then the app should show no warning message
 * Example #4: But the app should not show the success message "Order placed"
 * Example #5: And the app should not show the error message "Customer is required."
 */
Then(/^the app should (?:not show the (success|information|info|warning|error) message "([^"]*)"|show no (success|information|info|warning|error) message)$/, async function (kindA, text, kindB) {
  await settle(this);
  const kind = kindA || kindB;
  const all = await messages(this, kind);
  const hits = text == null ? all : all.filter((t) => holds(t, text));
  if (hits.length) {
    throw friendly({
      message: `Expected no ${kind} message${text == null ? '' : ` "${text}"`}, but the app shows ${listed(hits)}.`,
      hint: 'A message is read by its kind (its colour and icon) and its text.',
    });
  }
});

/**
 * Press a button of the app and wait for the run it starts to end.
 *
 * Example #1: When I press the "Say hello" button of the app
 * Example #2: And I press the "Add one" button of the app
 * Example #3: When we press the "Build the report" button of the app
 * Example #4: And we press the "Say hello" button of the app
 * Example #5: When we press the "Say hello" button of the app
 */
When(/^(?:I |we )?press the "([^"]*)" button of the app$/, async function (label) {
  await settle(this);
  const page = this.page;
  const main = page.locator('[data-testid="stMain"], [data-testid="stSidebar"]');
  const button = await one(this, main.getByRole('button', { name: label, exact: true }), async () => ({
    message: `The app shows no button "${label}".`,
    hint: `The buttons shown: ${listed(await visible(main.getByRole('button')).allTextContents())}.`,
  }));
  await button.click();
  await settle(this);
});
