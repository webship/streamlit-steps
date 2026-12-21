'use strict';

// The widgets of a data app, each found by its label: text boxes and text
// areas, numbers, sliders, drop-downs, multi-selects, boxes to tick, toggles,
// choices (radio buttons), dates and file uploaders. Every change waits for
// the run it starts to end; inside a form, where a change starts no run, the
// wait ends after the short grace period (app-helpers.js).

const { When, Then } = require('@cucumber/cucumber');
const { friendly } = require('webship-js/tests/step-definitions/webship');
const {
  lookup,
  clean,
  listed,
  same,
  items,
  exactly,
  eventually,
  visible,
  one,
  settle,
  widget,
  control,
  act,
  fixture,
} = require('./app-helpers');

// ---------------------------------------------------------------------------
// Text boxes, text areas and numbers
// ---------------------------------------------------------------------------

/**
 * Type a value into a text box or a text area (what it held is replaced) and
 * send it to the app, as a person does with Enter (a text box) or by leaving
 * the field (a text area, or any field of a form: there Enter would send the
 * whole form).
 *
 * Example #1: When I enter "Mona" in the "Your name" text box
 * Example #2: And I enter "Leave it at the door" in the "Notes" text area
 * Example #3: When we enter "Acme" in the "Customer" text box
 * Example #4: And I enter "" in the "Your name" text box
 * Example #5: And we enter "Mona" in the "Your name" text box
 */
When(/^(?:I |we )?enter "([^"]*)" in the "([^"]*)" (text box|text area)$/, async function (value, label, kind) {
  const element = await widget(this, kind, label);
  const field = control(kind, element);
  // Enter sends a text box to the app; inside a form it would send the whole form, so there the field is left instead.
  const inForm = await element.evaluate((e) => !!e.closest('[data-testid="stForm"]'));
  await act(this, async () => {
    await field.fill(value);
    if (kind === 'text box' && !inForm) await field.press('Enter');
    else await field.blur();
  });
});

/**
 * A text box or a text area holds a value (exactly, white space aside).
 *
 * Example #1: Then the "Your name" text box should hold "Mona"
 * Example #2: And the "Notes" text area should hold ""
 * Example #3: Then the "Customer" text box should hold "Acme"
 * Example #4: And the "Customer" text box should hold "Mona"
 * Example #5: But the "Customer" text box should hold "Mona"
 */
Then(/^the "([^"]*)" (text box|text area) should hold "([^"]*)"$/, async function (label, kind, value) {
  const element = await widget(this, kind, label);
  const field = control(kind, element);
  await eventually(this, () => field.inputValue(), (v) => clean(v) === clean(value), (v) => ({
    message: `Expected the ${kind} "${label}" to hold "${value}", but it holds "${clean(v)}".`,
    hint: 'A value typed but not sent (no Enter, the field not left) is in the field, but not in the app yet.',
  }));
});

/** The number a number widget holds, as text. */
async function numberValue(field) {
  return clean(await field.inputValue());
}

/**
 * Set a number widget to a value, or step it up or down with its + and -
 * buttons.
 *
 * Example #1: When I set the "Quantity" number to "7"
 * Example #2: And I increase the "Quantity" number
 * Example #3: When I decrease the "Amount" number
 * Example #4: And we set the "Amount" number to "2"
 * Example #5: And we set the "Quantity" number to "7"
 */
When(/^(?:I |we )?(?:set the "([^"]*)" number to "([^"]*)"|(increase|decrease) the "([^"]*)" number)$/, async function (labelA, value, way, labelB) {
  const label = labelA || labelB;
  const element = await widget(this, 'number', label);
  const field = control('number', element);
  if (way) {
    const name = way === 'increase' ? 'Increment' : 'Decrement';
    const button = element.getByRole('button', { name });
    if (await button.isDisabled()) {
      throw friendly({
        message: `The number "${label}" cannot ${way}: its ${way === 'increase' ? '+' : '-'} button is turned off at ${await numberValue(field)}.`,
        hint: 'A number widget turns its buttons off at its lowest and highest value.',
      });
    }
    await act(this, () => button.click());
    return;
  }
  const inForm = await element.evaluate((e) => !!e.closest('[data-testid="stForm"]'));
  await act(this, async () => {
    await field.fill(value);
    if (inForm) await field.blur();
    else await field.press('Enter');
  });
});

/**
 * A number widget holds a value.
 *
 * Example #1: Then the "Quantity" number should be "7"
 * Example #2: And the "Amount" number should be "1"
 * Example #3: Then the "Quantity" number should be "2"
 * Example #4: And the "Amount" number should be "7"
 * Example #5: But the "Amount" number should be "7"
 */
Then(/^the "([^"]*)" number should be "([^"]*)"$/, async function (label, value) {
  const field = control('number', await widget(this, 'number', label));
  await eventually(this, () => numberValue(field), (v) => Number(v) === Number(value) || v === clean(value), (v) => ({
    message: `Expected the number "${label}" to be "${value}", but it is "${v}".`,
    hint: 'A number typed but not sent (no Enter, the field not left) is in the field, but not in the app yet.',
  }));
});

// ---------------------------------------------------------------------------
// Sliders
// ---------------------------------------------------------------------------

/** The value a slider's handle says it has (its aria-valuetext, else its value). */
async function sliderValue(handle) {
  return clean(await handle.evaluate((e) => e.getAttribute('aria-valuetext') || e.getAttribute('aria-valuenow') || e.value));
}

/**
 * Move a slider to a value with the arrow keys, as a person does with the
 * keyboard (one step per key).
 *
 * Example #1: When I set the "Discount" slider to "12"
 * Example #2: And we set the "Discount" slider to "0"
 * Example #3: When I set the "Discount" slider to "30"
 * Example #4: And we set the "Discount" slider to "12"
 * Example #5: When we set the "Discount" slider to "12"
 */
When(/^(?:I |we )?set the "([^"]*)" slider to "([^"]*)"$/, async function (label, value) {
  const handle = control('slider', await widget(this, 'slider', label));
  const target = Number(value);
  const bounds = await handle.evaluate((e) => ({ min: Number(e.getAttribute('min') ?? e.getAttribute('aria-valuemin')), max: Number(e.getAttribute('max') ?? e.getAttribute('aria-valuemax')) }));
  if (Number.isNaN(target) || target < bounds.min || target > bounds.max) {
    throw friendly({
      message: `The slider "${label}" cannot be set to "${value}": it goes from ${bounds.min} to ${bounds.max}.`,
      hint: 'The step takes a number between the slider\'s two ends.',
    });
  }
  await handle.focus();
  for (let i = 0; i < 500; i += 1) {
    const now = Number(await handle.evaluate((e) => e.getAttribute('aria-valuenow') || e.value));
    if (now === target) break;
    await handle.press(now < target ? 'ArrowRight' : 'ArrowLeft');
  }
  await settle(this);
});

/**
 * A slider is at a value (what its handle says).
 *
 * Example #1: Then the "Discount" slider should be at "12"
 * Example #2: And the "Discount" slider should be at "5"
 * Example #3: Then the "Discount" slider should be at "30"
 * Example #4: And the "Price limit" slider should be at "12"
 * Example #5: But the "Price limit" slider should be at "12"
 */
Then(/^the "([^"]*)" slider should be at "([^"]*)"$/, async function (label, value) {
  const handle = control('slider', await widget(this, 'slider', label));
  await eventually(this, () => sliderValue(handle), (v) => same(v, value), (v) => ({
    message: `Expected the slider "${label}" to be at "${value}", but it is at "${v}".`,
    hint: 'The value is the one the slider\'s handle tells a screen reader.',
  }));
});

// ---------------------------------------------------------------------------
// Drop-downs and multi-selects
// ---------------------------------------------------------------------------

/** The open list of options of a drop-down or a multi-select (role listbox). */
function optionList(world) {
  return visible(world.page.getByRole('listbox'));
}

/** Open the list of a drop-down or a multi-select, and pick an option in it. */
async function pick(world, kind, label, option) {
  const element = await widget(world, kind, label);
  const box = control(kind, element);
  await box.click();
  const list = optionList(world);
  const wanted = list.getByRole('option', { name: exactly(option) });
  await one(world, wanted, async () => ({
    message: `The ${kind} "${label}" offers no option "${option}".`,
    hint: `It offers ${listed(await list.getByRole('option').allTextContents())}.`,
  }), lookup(world)).catch(async (error) => {
    await world.page.keyboard.press('Escape');
    throw error;
  });
  await act(world, () => wanted.first().click());
  if (kind === 'multi-select' && await optionList(world).count()) {
    await world.page.keyboard.press('Escape');
    await settle(world);
  }
}

/**
 * Pick an option in a drop-down.
 *
 * Example #1: When I pick "Blue" in the "Colour" drop-down
 * Example #2: And I pick "East" in the "Region" drop-down
 * Example #3: When we pick "Notebook" in the "Product" drop-down
 * Example #4: And we pick "Blue" in the "Colour" drop-down
 * Example #5: When we pick "Blue" in the "Colour" drop-down
 */
When(/^(?:I |we )?pick "([^"]*)" in the "([^"]*)" drop-down$/, async function (option, label) {
  await pick(this, 'drop-down', label, option);
});

/**
 * A drop-down shows the option it holds.
 *
 * Example #1: Then the "Colour" drop-down should show "Blue"
 * Example #2: And the "Region" drop-down should show "All regions"
 * Example #3: Then the "Product" drop-down should show "Desk lamp"
 * Example #4: And the "Product" drop-down should show "Blue"
 * Example #5: But the "Product" drop-down should show "Blue"
 */
Then(/^the "([^"]*)" drop-down should show "([^"]*)"$/, async function (label, option) {
  const box = control('drop-down', await widget(this, 'drop-down', label));
  await eventually(this, async () => clean(await box.inputValue().catch(() => box.textContent())), (v) => same(v, option), (v) => ({
    message: `Expected the drop-down "${label}" to show "${option}", but it shows "${v}".`,
    hint: 'A drop-down shows the option it holds in its box.',
  }));
});

/**
 * The options a drop-down or a multi-select offers when it is opened (the
 * options already chosen in a multi-select are not offered again). Closes the
 * list after.
 *
 * Example #1: Then the "Colour" drop-down should offer "Red, Green, Blue"
 * Example #2: And the "Sizes" multi-select should offer "Small, Large, Extra large"
 * Example #3: Then the "Region" drop-down should offer "All regions, North, South, East, West"
 * Example #4: And the "Product" drop-down should offer "Red, Green, Blue"
 * Example #5: But the "Product" drop-down should offer "Red, Green, Blue"
 */
Then(/^the "([^"]*)" (drop-down|multi-select) should offer "([^"]*)"$/, async function (label, kind, list) {
  const box = control(kind, await widget(this, kind, label));
  await box.click();
  const wanted = items(list);
  const offered = async () => (await optionList(this).getByRole('option').allTextContents()).map(clean).filter((t) => !same(t, 'Select all'));
  try {
    await eventually(this, offered, (got) => got.length === wanted.length && got.every((t, i) => same(t, wanted[i])), (got) => ({
      message: `Expected the ${kind} "${label}" to offer ${listed(wanted)}, but it offers ${listed(got)}.`,
      hint: 'The options are compared in their order; a multi-select does not offer what it holds already.',
    }), lookup(this));
  } finally {
    await this.page.keyboard.press('Escape');
  }
});

/** The options a multi-select holds (its chips). */
async function chips(element) {
  const tags = element.locator('[data-testid="stMultiSelectTagsContainer"] [role="group"] span, [data-testid="stMultiSelectTag"]');
  const texts = await element.getByRole('group', { name: 'Selected values' }).locator('> *').evaluateAll((all) => all
    .map((e) => e.textContent.replace(/\s+/g, ' ').trim())
    .filter(Boolean)).catch(() => null);
  if (texts) return texts;
  return (await tags.allTextContents()).map(clean).filter(Boolean);
}

/**
 * Add an option to a multi-select, take one out (its chip's remove button), or
 * clear it.
 *
 * Example #1: When I add "Large" to the "Sizes" multi-select
 * Example #2: And I take "Medium" out of the "Sizes" multi-select
 * Example #3: When I clear the "Sizes" multi-select
 * Example #4: And we add "Small" to the "Sizes" multi-select
 * Example #5: And we add "Large" to the "Sizes" multi-select
 */
When(/^(?:I |we )?(?:add "([^"]*)" to|take "([^"]*)" out of|(clear)) the "([^"]*)" multi-select$/, async function (add, remove, clear, label) {
  if (add != null) {
    await pick(this, 'multi-select', label, add);
    return;
  }
  const element = await widget(this, 'multi-select', label);
  const name = clear ? 'Clear all' : `Remove ${remove}`;
  const button = element.getByRole('button', { name, exact: true });
  if (!(await button.count())) {
    throw friendly({
      message: clear ? `The multi-select "${label}" holds nothing to clear.` : `The multi-select "${label}" does not hold "${remove}".`,
      hint: `It holds ${listed(await chips(element))}.`,
    });
  }
  await act(this, () => button.first().click());
});

/**
 * The options a multi-select holds, in order, or that it holds none.
 *
 * Example #1: Then the "Sizes" multi-select should hold "Medium, Large"
 * Example #2: And the "Sizes" multi-select should hold nothing
 * Example #3: Then the "Sizes" multi-select should hold "Medium"
 * Example #4: And the "Tags" multi-select should hold "Medium, Large"
 * Example #5: But the "Tags" multi-select should hold "Medium, Large"
 */
Then(/^the "([^"]*)" multi-select should hold (?:"([^"]*)"|nothing)$/, async function (label, list) {
  const element = await widget(this, 'multi-select', label);
  const wanted = list == null ? [] : items(list);
  await eventually(this, () => chips(element), (got) => got.length === wanted.length && got.every((t, i) => same(t, wanted[i])), (got) => ({
    message: `Expected the multi-select "${label}" to hold ${listed(wanted)}, but it holds ${listed(got)}.`,
    hint: 'The options a multi-select holds are its chips, in the order they were added.',
  }));
});

// ---------------------------------------------------------------------------
// Boxes to tick, toggles and choices
// ---------------------------------------------------------------------------

/**
 * Tick or untick a box, or switch a toggle on or off, by clicking its label as
 * a person does. Nothing happens when it is already so.
 *
 * Example #1: When I tick the "Gift wrap" box
 * Example #2: And I untick the "Gift wrap" box
 * Example #3: When I switch on the "Express delivery" toggle
 * Example #4: And I switch off the "Express delivery" toggle
 * Example #5: When we tick the "Rush order" box
 */
When(/^(?:I |we )?(?:(tick|untick) the "([^"]*)" box|switch (on|off) the "([^"]*)" toggle)$/, async function (tick, boxLabel, way, toggleLabel) {
  const kind = tick ? 'box' : 'toggle';
  const label = boxLabel || toggleLabel;
  const element = await widget(this, kind, label);
  const input = control(kind, element);
  const wantOn = tick ? tick === 'tick' : way === 'on';
  if ((await input.isChecked()) === wantOn) return;
  await act(this, () => element.locator('label').first().click());
  await eventually(this, () => input.isChecked(), (on) => on === wantOn, () => ({
    message: `The ${kind} "${label}" did not turn ${wantOn ? 'on' : 'off'} when its label was clicked.`,
    hint: 'A box or a toggle that is turned off (disabled) does not change.',
  }), lookup(this));
});

/**
 * A box is ticked or not, a toggle is on or off.
 *
 * Example #1: Then the "Gift wrap" box should be ticked
 * Example #2: And the "Gift wrap" box should not be ticked
 * Example #3: Then the "Express delivery" toggle should be on
 * Example #4: And the "Express delivery" toggle should be off
 * Example #5: And the "Rush order" box should be ticked
 */
Then(/^the "([^"]*)" (?:box should (be|not be) ticked|toggle should be (on|off))$/, async function (label, be, onOff) {
  const kind = be ? 'box' : 'toggle';
  const input = control(kind, await widget(this, kind, label));
  const wantOn = be ? be === 'be' : onOff === 'on';
  const word = (on) => (kind === 'box' ? (on ? 'ticked' : 'not ticked') : (on ? 'on' : 'off'));
  await eventually(this, () => input.isChecked(), (on) => on === wantOn, (on) => ({
    message: `Expected the ${kind} "${label}" to be ${word(wantOn)}, but it is ${word(on)}.`,
    hint: `The state is the one the ${kind} tells a screen reader (checked or not).`,
  }));
});

/**
 * Mark an option of a choice (a group of radio buttons), by clicking its text.
 *
 * Example #1: When I mark "Next day" in the "Shipping" choice
 * Example #2: And I mark "Pick up" in the "Shipping" choice
 * Example #3: When we mark "Standard" in the "Shipping" choice
 * Example #4: And we mark "Next day" in the "Shipping" choice
 * Example #5: When we mark "Next day" in the "Shipping" choice
 */
When(/^(?:I |we )?mark "([^"]*)" in the "([^"]*)" choice$/, async function (option, label) {
  const element = await widget(this, 'choice', label);
  const options = element.locator('[data-testid="stRadioOption"], label').filter({ hasText: exactly(option) });
  if (!(await options.count())) {
    throw friendly({
      message: `The choice "${label}" has no option "${option}".`,
      hint: `It has ${listed(await element.getByRole('radio').evaluateAll((all) => all.map((e) => e.getAttribute('aria-label') || e.closest('label').textContent)))}.`,
    });
  }
  await act(this, () => options.first().click());
});

/** The option of a choice that is picked. */
async function picked(element) {
  return element.getByRole('radio').evaluateAll((all) => {
    const on = all.find((e) => e.checked || e.getAttribute('aria-checked') === 'true');
    if (!on) return '';
    const label = on.closest('label');
    return (on.getAttribute('aria-label') || (label ? label.textContent : '')).replace(/\s+/g, ' ').trim();
  });
}

/**
 * The option a choice has picked.
 *
 * Example #1: Then the "Shipping" choice should be on "Next day"
 * Example #2: And the "Shipping" choice should be on "Standard"
 * Example #3: Then the "Shipping" choice should be on "Pick up"
 * Example #4: And the "Payment" choice should be on "Next day"
 * Example #5: But the "Payment" choice should be on "Next day"
 */
Then(/^the "([^"]*)" choice should be on "([^"]*)"$/, async function (label, option) {
  const element = await widget(this, 'choice', label);
  await eventually(this, () => picked(element), (v) => same(v, option), (v) => ({
    message: `Expected the choice "${label}" to be on "${option}", but it is on ${v ? `"${v}"` : 'nothing'}.`,
    hint: 'The chosen option is the radio button that is checked.',
  }));
});

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------

/**
 * Set a date with its parts (year, month, day) typed one by one, in whatever
 * order the field shows them, and close the field so the app gets it. The date
 * is given as YYYY-MM-DD.
 *
 * Example #1: When I type the date "2026-03-07" into the "Delivery date" date field
 * Example #2: And we type the date "2026-12-31" into the "Delivery date" date field
 * Example #3: When I type the date "2027-01-02" into the "Delivery date" date field
 * Example #4: And we type the date "2026-03-07" into the "Delivery date" date field
 * Example #5: When we type the date "2026-03-07" into the "Delivery date" date field
 */
When(/^(?:I |we )?type the date "([^"]*)" into the "([^"]*)" date field$/, async function (value, label) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean(value));
  if (!match) {
    throw friendly({ message: `"${value}" is not a date of the form YYYY-MM-DD.`, hint: 'For example "2026-03-07".' });
  }
  const parts = { year: match[1], month: match[2], day: match[3] };
  const element = await widget(this, 'date', label);
  const segments = element.getByRole('spinbutton');
  const types = await segments.evaluateAll((all) => all.map((e) => e.getAttribute('data-type')));
  if (!types.includes('year') || !types.includes('month') || !types.includes('day')) {
    throw friendly({
      message: `The date "${label}" has no year, month and day parts to type in: it has ${listed(types)}.`,
      hint: 'The step types into the parts of a date field one by one.',
    });
  }
  await act(this, async () => {
    for (let i = 0; i < types.length; i += 1) {
      if (!parts[types[i]]) continue;
      await segments.nth(i).click();
      await segments.nth(i).pressSequentially(parts[types[i]]);
    }
    await this.page.keyboard.press('Escape');
  });
});

/** The date a date field holds, as YYYY-MM-DD (from its parts). */
async function dateValue(element) {
  return element.getByRole('spinbutton').evaluateAll((all) => {
    const by = {};
    all.forEach((e) => { by[e.getAttribute('data-type')] = e.getAttribute('aria-valuenow') || ''; });
    if (!by.year || !by.month || !by.day) return '';
    return `${by.year.padStart(4, '0')}-${by.month.padStart(2, '0')}-${by.day.padStart(2, '0')}`;
  });
}

/**
 * A date field holds a date (YYYY-MM-DD).
 *
 * Example #1: Then the "Delivery date" date field should hold "2026-03-07"
 * Example #2: And the "Delivery date" date field should hold "2026-01-15"
 * Example #3: Then the "Delivery date" date field should hold "2026-12-31"
 * Example #4: And the "Start date" date field should hold "2026-03-07"
 * Example #5: But the "Start date" date field should hold "2026-03-07"
 */
Then(/^the "([^"]*)" date field should hold "([^"]*)"$/, async function (label, value) {
  const element = await widget(this, 'date', label);
  await eventually(this, () => dateValue(element), (v) => v === clean(value), (v) => ({
    message: `Expected the date field "${label}" to hold "${value}", but it holds "${v || '(empty)'}".`,
    hint: 'The date is read from the parts of the field (year, month, day).',
  }));
});

// ---------------------------------------------------------------------------
// File uploaders
// ---------------------------------------------------------------------------

/** The files an uploader lists: their names, and the error shown beside a refused one. */
async function listedFiles(element) {
  return element.locator('[data-testid="stFileChip"]').evaluateAll((all) => all.map((chip) => {
    const name = chip.querySelector('[data-testid="stFileChipName"]');
    const text = chip.textContent.replace(/\s+/g, ' ').trim();
    const error = /Error:\s*(.*?)(?:$|\s*Remove)/.exec(text);
    return { name: name ? name.textContent.trim() : text, error: error ? error[1].trim() : '' };
  }));
}

/**
 * Send a file (or several, comma-separated) to a file uploader, as a person
 * does through the file chooser. A file is looked for as given, then in the
 * tests/fixtures/ folders.
 *
 * Example #1: When I upload "orders.csv" with the "Attach a file" uploader
 * Example #2: And we upload "notes.pdf" with the "Attach a file" uploader
 * Example #3: When I upload "tests/fixtures/orders.csv" with the "Attach a file" uploader
 * Example #4: And we upload "orders.csv" with the "Attach a file" uploader
 * Example #5: When we upload "orders.csv" with the "Attach a file" uploader
 */
When(/^(?:I |we )?upload "([^"]*)" with the "([^"]*)" uploader$/, async function (files, label) {
  const element = await widget(this, 'uploader', label);
  const paths = items(files).map((name) => fixture(this, name));
  await act(this, () => control('uploader', element).setInputFiles(paths.length === 1 ? paths[0] : paths));
  const names = items(files).map((f) => f.split('/').pop());
  await eventually(this, () => listedFiles(element), (got) => names.every((n) => got.some((g) => g.name === n)), (got) => ({
    message: `The uploader "${label}" does not list ${listed(names)} after the upload: it lists ${listed(got.map((g) => g.name))}.`,
    hint: 'A file the uploader takes is listed under it with its size; one it refuses is listed with an error.',
  }));
});

/**
 * An uploader lists a file it took (no error beside it), or a file it refused
 * with an error (the error's text, or part of it).
 *
 * Example #1: Then the "Attach a file" uploader should list "orders.csv"
 * Example #2: And the "Attach a file" uploader should refuse "notes.pdf" with "files are not allowed"
 * Example #3: Then the "Attach a file" uploader should list "picture.png"
 * Example #4: And the "Upload a report" uploader should list "orders.csv"
 * Example #5: But the "Upload a report" uploader should list "orders.csv"
 */
Then(/^the "([^"]*)" uploader should (?:list "([^"]*)"|refuse "([^"]*)" with "([^"]*)")$/, async function (label, taken, refused, error) {
  const element = await widget(this, 'uploader', label);
  const name = taken || refused;
  await eventually(this, () => listedFiles(element), (got) => got.some((g) => g.name === name && (taken ? !g.error : g.error.toLowerCase().includes(error.toLowerCase()))), (got) => {
    const file = (got || []).find((g) => g.name === name);
    let found;
    if (!file) found = `it lists ${listed((got || []).map((g) => g.name))}`;
    else if (file.error) found = `it refused it: "${file.error}"`;
    else found = 'it took it';
    return {
      message: taken ? `Expected the uploader "${label}" to list "${name}", but ${found}.` : `Expected the uploader "${label}" to refuse "${name}" with "${error}", but ${found}.`,
      hint: 'An uploader refuses a file of a type it does not take, or one that is too big, with an error beside it.',
    };
  });
});

/**
 * Take a file out of an uploader (its remove button).
 *
 * Example #1: When I take "orders.csv" out of the "Attach a file" uploader
 * Example #2: And we take "notes.pdf" out of the "Attach a file" uploader
 * Example #3: When I take "picture.png" out of the "Attach a file" uploader
 * Example #4: And we take "orders.csv" out of the "Attach a file" uploader
 * Example #5: When we take "orders.csv" out of the "Attach a file" uploader
 */
When(/^(?:I |we )?take "([^"]*)" out of the "([^"]*)" uploader$/, async function (name, label) {
  const element = await widget(this, 'uploader', label);
  const button = element.getByRole('button', { name: `Remove ${name}`, exact: true });
  if (!(await button.count())) {
    throw friendly({
      message: `The uploader "${label}" does not list "${name}".`,
      hint: `It lists ${listed((await listedFiles(element)).map((g) => g.name))}.`,
    });
  }
  await act(this, () => button.first().click());
});

/**
 * An uploader lists no file.
 *
 * Example #1: Then the "Attach a file" uploader should list no file
 * Example #2: And the "Attach a file" uploader should list no file
 * Example #3: And the "Upload a report" uploader should list no file
 * Example #4: But the "Upload a report" uploader should list no file
 * Example #5: Then the "Upload a report" uploader should list no file
 */
Then(/^the "([^"]*)" uploader should list no file$/, async function (label) {
  const element = await widget(this, 'uploader', label);
  await eventually(this, () => listedFiles(element), (got) => got.length === 0, (got) => ({
    message: `Expected the uploader "${label}" to list no file, but it lists ${listed(got.map((g) => g.name))}.`,
    hint: 'A file is taken out of an uploader with the remove button beside it.',
  }));
});

// ---------------------------------------------------------------------------
// Turned off
// ---------------------------------------------------------------------------

/**
 * A widget is turned off (disabled), or not.
 *
 * Example #1: Then the "Customer" text box should be turned off
 * Example #2: And the "Quantity" number should not be turned off
 * Example #3: Then the "Colour" drop-down should not be turned off
 * Example #4: When the "Amount" number should not be turned off
 * Example #5: Then the "Amount" number should not be turned off
 */
Then(/^the "([^"]*)" (text box|text area|number|slider|drop-down|multi-select|box|toggle|choice|date|uploader) should (not )?be turned off$/, async function (label, kind, not) {
  const element = await widget(this, kind, label);
  const off = async () => element.evaluate((e) => !!e.querySelector('input:disabled, textarea:disabled, [aria-disabled="true"], [data-disabled="true"], [disabled]'));
  const wanted = !not;
  await eventually(this, off, (v) => v === wanted, (v) => ({
    message: `Expected the ${kind} "${label}" ${wanted ? 'to be turned off' : 'not to be turned off'}, but it is ${v ? 'turned off' : 'not turned off'}.`,
    hint: 'A widget the app turns off (disabled) takes no input.',
  }));
});
