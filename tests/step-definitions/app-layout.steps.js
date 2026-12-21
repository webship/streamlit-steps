'use strict';

// The layout of a data app: the sidebar (open, closed, what it shows), the
// navigation between the pages of a multipage app, tabs, expandable sections
// and forms (whose widgets start no run until the form is sent).

const { Given, When, Then } = require('@cucumber/cucumber');
const { friendly } = require('webship-js/tests/step-definitions/webship');
const {
  budget,
  lookup,
  clean,
  listed,
  same,
  holds,
  items,
  exactly,
  eventually,
  visible,
  one,
  settle,
  act,
  runState,
} = require('./app-helpers');

// ---------------------------------------------------------------------------
// The sidebar
// ---------------------------------------------------------------------------

/** The sidebar (region "Sidebar"). */
function sidebar(world) {
  return world.page.locator('[data-testid="stSidebar"]');
}

/** Whether the sidebar is open: present and not collapsed. */
async function sidebarOpen(world) {
  const bar = sidebar(world);
  if (!(await bar.count())) return null;
  return (await bar.first().getAttribute('data-collapsed')) !== 'true';
}

/**
 * Open or close the sidebar with its own buttons ("Expand sidebar" in the
 * header, "Collapse sidebar" in the sidebar). Nothing happens when it is
 * already so.
 *
 * Example #1: When I close the sidebar
 * Example #2: And I open the sidebar
 * Example #3: When we close the sidebar
 * Example #4: When we open the sidebar
 * Example #5: Then we open the sidebar
 */
When(/^(?:I |we )?(open|close) the sidebar$/, async function (way) {
  await settle(this);
  const open = await sidebarOpen(this);
  if (open === null) {
    throw friendly({ message: 'The app has no sidebar.', hint: 'A page shows a sidebar when it puts something in it, or when the app has more than one page.' });
  }
  if (open === (way === 'open')) return;
  const page = this.page;
  if (way === 'close') {
    await sidebar(this).first().hover();
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
  } else {
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
  }
  await eventually(this, () => sidebarOpen(this), (v) => v === (way === 'open'), () => ({
    message: `The sidebar did not ${way}.`,
    hint: 'The sidebar opens with the "Expand sidebar" button of the header and closes with its "Collapse sidebar" button.',
  }), lookup(this));
});

/**
 * The sidebar is open or closed.
 *
 * Example #1: Then the sidebar should be open
 * Example #2: And the sidebar should be closed
 * Example #3: Then the sidebar should be open
 * Example #4: And the sidebar should be open
 * Example #5: But the sidebar should be open
 */
Then(/^the sidebar should be (open|closed)$/, async function (way) {
  await settle(this);
  await eventually(this, () => sidebarOpen(this), (v) => v === (way === 'open'), (v) => ({
    message: `Expected the sidebar to be ${way}, but ${v === null ? 'the app has no sidebar' : `it is ${v ? 'open' : 'closed'}`}.`,
    hint: 'The sidebar says whether it is collapsed (data-collapsed).',
  }));
});

/**
 * The sidebar shows a text, or not.
 *
 * Example #1: Then the sidebar should show "Filters"
 * Example #2: And the sidebar should not show "Delete everything"
 * Example #3: Then the sidebar should show "The filter applies to the Overview page."
 * Example #4: And the sidebar should show "Region"
 * Example #5: But the sidebar should show "Region"
 */
Then(/^the sidebar should (not )?show "([^"]*)"$/, async function (not, text) {
  await settle(this);
  const read = async () => clean(await sidebar(this).first().innerText().catch(() => ''));
  if (not) {
    const now = await read();
    if (holds(now, text)) throw friendly({ message: `Expected the sidebar not to show "${text}", but it does.`, hint: 'The text was found anywhere in the sidebar.' });
    return;
  }
  await eventually(this, read, (t) => holds(t, text), (t) => ({
    message: `Expected the sidebar to show "${text}", but it does not.`,
    hint: `The sidebar shows: "${(t || '').slice(0, 200)}".`,
  }));
});

// ---------------------------------------------------------------------------
// The pages of a multipage app
// ---------------------------------------------------------------------------

/** The navigation of the app's pages (in the sidebar or the top bar). */
function navigation(world) {
  return world.page.getByRole('navigation', { name: 'App pages' })
    .or(world.page.locator('[data-testid="stSidebarNav"], [data-testid="stTopNavLinkContainer"]').locator('xpath=ancestor-or-self::nav'))
    .first();
}

/** The names of the pages the navigation lists, and the current one. */
async function pageLinks(world) {
  return navigation(world).locator('a').evaluateAll((all) => all.map((a) => ({
    name: a.textContent.replace(/\s+/g, ' ').trim(),
    current: a.getAttribute('aria-current') === 'page',
  }))).catch(() => []);
}

/**
 * Go to a page of the app with its link in the navigation, and wait for it.
 *
 * Example #1: When I go to the "New order" page of the app
 * Example #2: And we go to the "Visit counter" page of the app
 * Example #3: When I go to the "Overview" page of the app
 * Example #4: And we go to the "New order" page of the app
 * Example #5: When we go to the "New order" page of the app
 */
When(/^(?:I |we )?go to the "([^"]*)" page of the app$/, async function (name) {
  await settle(this);
  const link = await one(this, navigation(this).getByRole('link', { name: exactly(name) }), async () => ({
    message: `The navigation of the app lists no page "${name}".`,
    hint: `It lists ${listed((await pageLinks(this)).map((p) => p.name))}. On a narrow screen the sidebar may be closed: open it first.`,
  }));
  await link.click();
  await eventually(this, () => pageLinks(this), (all) => all.some((p) => p.current && same(p.name, name)), (all) => ({
    message: `The page "${name}" did not become the current page; the current page is ${listed((all || []).filter((p) => p.current).map((p) => p.name))}.`,
    hint: 'The navigation marks the current page (aria-current="page").',
  }));
  await settle(this);
});

/**
 * The current page of the app, as its navigation marks it.
 *
 * Example #1: Then the current page of the app should be "New order"
 * Example #2: And the current page of the app should be "Overview"
 * Example #3: Then the current page of the app should be "Visit counter"
 * Example #4: And the current page of the app should be "Reports"
 * Example #5: But the current page of the app should be "Reports"
 */
Then(/^the current page of the app should be "([^"]*)"$/, async function (name) {
  await settle(this);
  await eventually(this, () => pageLinks(this), (all) => all.some((p) => p.current && same(p.name, name)), (all) => ({
    message: `Expected the current page of the app to be "${name}", but it is ${listed((all || []).filter((p) => p.current).map((p) => p.name))}.`,
    hint: `The navigation lists ${listed((all || []).map((p) => p.name))}; it marks the current page (aria-current="page").`,
  }));
});

/**
 * The pages the navigation lists, in order.
 *
 * Example #1: Then the app should list the pages "Overview, Widgets, New order, Visit counter, Reports"
 * Example #2: And the app should list the pages "Overview, Reports"
 * Example #3: And the app should list the pages "Overview, Widgets, New order, Visit counter, Reports"
 * Example #4: But the app should list the pages "Overview, Widgets, New order, Visit counter, Reports"
 * Example #5: When the app should list the pages "Overview, Reports"
 */
Then(/^the app should list the pages "([^"]*)"$/, async function (list) {
  await settle(this);
  const wanted = items(list);
  await eventually(this, () => pageLinks(this), (all) => all.length === wanted.length && all.every((p, i) => same(p.name, wanted[i])), (all) => ({
    message: `Expected the app to list the pages ${listed(wanted)}, but it lists ${listed((all || []).map((p) => p.name))}.`,
    hint: 'The pages are compared in their order in the navigation.',
  }));
});

// ---------------------------------------------------------------------------
// Tabs
// ---------------------------------------------------------------------------

/** The visible tabs of the app (role tab), with their selected state. */
async function tabs(world) {
  return visible(world.page.locator('[data-testid="stTabs"]').getByRole('tab')).evaluateAll((all) => all.map((t) => ({
    name: t.textContent.replace(/\s+/g, ' ').trim(),
    selected: t.getAttribute('aria-selected') === 'true',
  })));
}

/**
 * Show a tab of the app (click it).
 *
 * Example #1: When I show the "Data" tab of the app
 * Example #2: And we show the "Stock" tab of the app
 * Example #3: When I show the "Charts" tab of the app
 * Example #4: And we show the "Data" tab of the app
 * Example #5: When we show the "Data" tab of the app
 */
When(/^(?:I |we )?show the "([^"]*)" tab of the app$/, async function (name) {
  await settle(this);
  const tab = await one(this, this.page.locator('[data-testid="stTabs"]').getByRole('tab', { name: exactly(name) }), async () => ({
    message: `The app shows no tab "${name}".`,
    hint: `The tabs shown: ${listed((await tabs(this)).map((t) => t.name))}.`,
  }));
  await act(this, () => tab.click());
  await eventually(this, () => tabs(this), (all) => all.some((t) => t.selected && same(t.name, name)), () => ({
    message: `The tab "${name}" was clicked but is not the selected one.`,
    hint: 'A tab says it is selected with aria-selected="true".',
  }), lookup(this));
});

/**
 * A tab is the selected one.
 *
 * Example #1: Then the "Data" tab of the app should be selected
 * Example #2: And the "Charts" tab of the app should be selected
 * Example #3: And the "Stock" tab of the app should be selected
 * Example #4: But the "Stock" tab of the app should be selected
 * Example #5: Then the "Stock" tab of the app should be selected
 */
Then(/^the "([^"]*)" tab of the app should be selected$/, async function (name) {
  await settle(this);
  await eventually(this, () => tabs(this), (all) => all.some((t) => t.selected && same(t.name, name)), (all) => ({
    message: `Expected the tab "${name}" to be selected, but ${listed((all || []).filter((t) => t.selected).map((t) => t.name))} is.`,
    hint: `The tabs shown: ${listed((all || []).map((t) => t.name))}.`,
  }));
});

/**
 * The panel of a tab (when it is the selected one) shows a text.
 *
 * Example #1: Then the "Data" tab of the app should show "Sales"
 * Example #2: And the "Stock" tab of the app should show "Out of stock: Backpack"
 * Example #3: And the "Stock" tab of the app should show "Sales"
 * Example #4: But the "Stock" tab of the app should show "Sales"
 * Example #5: Then the "Stock" tab of the app should show "Sales"
 */
Then(/^the "([^"]*)" tab of the app should show "([^"]*)"$/, async function (name, text) {
  await settle(this);
  const panel = this.page.getByRole('tabpanel', { name: exactly(name) });
  const read = async () => clean((await visible(panel).allInnerTexts())[0]); // a read inside the wait: it does not wait
  await eventually(this, read, (t) => holds(t, text), async (t) => ({
    message: `Expected the tab "${name}" to show "${text}", but ${t ? `it shows "${t.slice(0, 160)}"` : 'its panel is not shown (is it the selected tab?)'}.`,
    hint: `The selected tab: ${listed((await tabs(this)).filter((x) => x.selected).map((x) => x.name))}.`,
  }));
});

// ---------------------------------------------------------------------------
// Expandable sections
// ---------------------------------------------------------------------------

/** The visible expandable sections, by their title, open or not. */
async function sections(world) {
  return world.page.locator('[data-testid="stExpander"] details').evaluateAll((all) => all
    .filter((d) => d.offsetParent !== null)
    .map((d) => ({ name: (d.querySelector('summary') || d).textContent.replace(/\s+/g, ' ').trim().replace(/^(keyboard_arrow_(right|down|up))\s*/, ''), open: d.open })));
}

/** The expandable section titled `name`. */
async function section(world, name) {
  await settle(world);
  const found = world.page.locator('[data-testid="stExpander"]').filter({ has: world.page.locator('summary', { hasText: name }) });
  return one(world, found, async () => ({
    message: `The app shows no expandable section "${name}".`,
    hint: `The sections shown: ${listed((await sections(world)).map((s) => s.name))}.`,
  }));
}

/**
 * Expand or collapse an expandable section by its title. Nothing happens when
 * it is already so.
 *
 * Example #1: When I expand the "About this data" section
 * Example #2: And I collapse the "About this data" section
 * Example #3: When we expand the "About this data" section
 * Example #4: And I expand the "Details" section
 * Example #5: When I expand the "Details" section
 */
When(/^(?:I |we )?(expand|collapse) the "([^"]*)" section$/, async function (way, name) {
  const element = await section(this, name);
  const details = element.locator('details').first();
  const open = await details.evaluate((d) => d.open);
  if (open === (way === 'expand')) return;
  await act(this, () => element.locator('summary').first().click());
  await eventually(this, () => details.evaluate((d) => d.open), (v) => v === (way === 'expand'), () => ({
    message: `The section "${name}" did not ${way}.`,
    hint: 'A section opens and closes with a click on its title.',
  }), lookup(this));
});

/**
 * An expandable section is expanded or collapsed; or, expanded, it shows a
 * text.
 *
 * Example #1: Then the "About this data" section should be collapsed
 * Example #2: And the "About this data" section should be expanded
 * Example #3: Then the "About this data" section should show "made up"
 * Example #4: And the "Details" section should be collapsed
 * Example #5: But the "Details" section should be collapsed
 */
Then(/^the "([^"]*)" section should (?:be (expanded|collapsed)|show "([^"]*)")$/, async function (name, state, text) {
  const element = await section(this, name);
  const details = element.locator('details').first();
  if (state) {
    await eventually(this, () => details.evaluate((d) => d.open), (v) => v === (state === 'expanded'), (v) => ({
      message: `Expected the section "${name}" to be ${state}, but it is ${v ? 'expanded' : 'collapsed'}.`,
      hint: 'A section opens and closes with a click on its title.',
    }));
    return;
  }
  const body = element.locator('[data-testid="stExpanderDetails"]').first();
  const read = async () => ({ open: await details.evaluate((d) => d.open), text: clean(await body.innerText().catch(() => '')) });
  await eventually(this, read, (r) => r.open && holds(r.text, text), (r) => ({
    message: r && !r.open ? `Expected the section "${name}" to show "${text}", but it is collapsed.` : `Expected the section "${name}" to show "${text}", but it shows "${((r && r.text) || '').slice(0, 160)}".`,
    hint: 'A collapsed section hides what it holds: expand it first.',
  }));
});

// ---------------------------------------------------------------------------
// Forms
// ---------------------------------------------------------------------------

/**
 * Send a form with its submit button (the app runs once, with every value of
 * the form).
 *
 * Example #1: When I send the form with its "Place order" button
 * Example #2: And we send the form with its "Place order" button
 * Example #3: And I send the form with its "Save" button
 * Example #4: When I send the form with its "Save" button
 * Example #5: When we send the form with its "Save" button
 */
When(/^(?:I |we )?send the form with its "([^"]*)" button$/, async function (label) {
  await settle(this);
  const forms = this.page.locator('[data-testid="stForm"]');
  const button = await one(this, forms.getByRole('button', { name: exactly(label) }), async () => ({
    message: `The app shows no form with a button "${label}".`,
    hint: `The buttons of the forms shown: ${listed(await visible(forms.getByRole('button')).allTextContents())}.`,
  }));
  const before = (await runState(this)).runs;
  await button.click();
  await eventually(this, () => runState(this), (s) => s.runs > before, () => ({
    message: `The form was sent with "${label}", but the app did not run.`,
    hint: 'A form sends its values when its submit button is pressed; a button turned off sends nothing.',
  }), budget(this));
  await settle(this);
});

/**
 * Note how many times the app has run so far, for the step that counts the
 * runs since then (for example between filling a form and sending it: the
 * widgets of a form start no run).
 *
 * Example #1: Given I note how many times the app has run
 * Example #2: And we note how many times the app has run
 * Example #3: When I note how many times the app has run
 * Example #4: And I note how many times the app has run
 * Example #5: Given we note how many times the app has run
 */
Given(/^(?:I |we )?note how many times the app has run$/, async function () {
  await settle(this);
  this.appRunsNoted = (await runState(this)).runs;
});

/**
 * The number of runs since the step that noted them: none, or a number.
 *
 * Example #1: Then the app should not have run since then
 * Example #2: And the app should have run 1 time since then
 * Example #3: Then the app should have run 2 times since then
 * Example #4: And the app should not have run since then
 * Example #5: But the app should not have run since then
 */
Then(/^the app should (?:not have run|have run (\d+) times?) since then$/, async function (times) {
  await settle(this);
  if (this.appRunsNoted == null) {
    throw friendly({ message: 'No count of runs was noted.', hint: 'Note it first: "I note how many times the app has run".' });
  }
  const wanted = times == null ? 0 : Number(times);
  const ran = (await runState(this)).runs - this.appRunsNoted;
  if (ran !== wanted) {
    throw friendly({
      message: `Expected the app to have run ${wanted} time(s) since the count was noted, but it ran ${ran} time(s).`,
      hint: 'Widgets inside a form start no run until the form is sent; any other widget, or a button, starts one. A new page load counts from zero again.',
    });
  }
});
