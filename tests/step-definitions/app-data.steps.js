'use strict';

// The data a data app shows: data grids (the interactive table drawn on a
// canvas, read through the grid it keeps for screen readers), plain tables,
// metrics (a label, a value and a change) and charts. Each one is named by
// the heading just above it ("Sales", "Revenue by month"), the way a person
// tells them apart.

const { Then } = require('@cucumber/cucumber');
const { friendly } = require('webship-js/tests/step-definitions/webship');
const {
  clean,
  listed,
  same,
  items,
  eventually,
  visible,
  one,
  settle,
  partUnder,
} = require('./app-helpers');

// ---------------------------------------------------------------------------
// Data grids
// ---------------------------------------------------------------------------

/**
 * What a data grid holds, read from the grid it keeps for screen readers:
 * its row count (all rows, not only those drawn), its column names and the
 * rows it has drawn (a long grid draws only the rows in view).
 */
async function gridData(grid) {
  return grid.evaluate((element) => {
    const table = element.querySelector('table[role="grid"]');
    if (!table) return null;
    const columns = [...table.querySelectorAll('thead [role="columnheader"]')].map((th) => th.textContent.replace(/\s+/g, ' ').trim());
    const rows = [...table.querySelectorAll('tbody [role="row"]')].map((tr) => ({
      index: Number(tr.getAttribute('aria-rowindex')) - 1,
      cells: [...tr.querySelectorAll('[role="gridcell"], [role="rowheader"]')].map((td) => td.textContent.replace(/\s+/g, ' ').trim()),
    }));
    const total = Number(table.getAttribute('aria-rowcount'));
    return { columns, rows, total: Number.isFinite(total) ? total - 1 : rows.length };
  });
}

/** The data grid under the heading `name`, once its screen-reader grid is there. */
async function grid(world, name) {
  const element = await partUnder(world, 'stDataFrame', name, 'data grid');
  await eventually(world, () => gridData(element), (d) => d !== null, () => ({
    message: `The data grid under "${name}" has not drawn its data.`,
    hint: 'A data grid on a tab that is not selected, or in a collapsed section, is not drawn.',
  }));
  return element;
}

/**
 * The number of rows a data grid holds (all of them, not only those in view).
 *
 * Example #1: Then the "Sales" data grid should have 24 rows
 * Example #2: And the "Sales" data grid should have 6 rows
 * Example #3: Then the "Sales" data grid should have 1 row
 * Example #4: And the "Orders" data grid should have 24 rows
 * Example #5: But the "Orders" data grid should have 24 rows
 */
Then(/^the "([^"]*)" data grid should have (\d+) rows?$/, async function (name, n) {
  const element = await grid(this, name);
  await eventually(this, () => gridData(element), (d) => d.total === Number(n), (d) => ({
    message: `Expected the data grid "${name}" to have ${n} row(s), but it has ${d ? d.total : 'none'}.`,
    hint: 'The count is the one the grid tells a screen reader (aria-rowcount, its header row aside).',
  }));
});

/**
 * The columns of a data grid, in order (the index column, when it is shown, is
 * the first).
 *
 * Example #1: Then the "Sales" data grid should have the columns "Region, Month, Orders, Revenue"
 * Example #2: And the "Sales" data grid should have the columns "Region, Month, Orders, Revenue"
 * Example #3: And the "Orders" data grid should have the columns "Region, Month, Orders, Revenue"
 * Example #4: But the "Orders" data grid should have the columns "Region, Month, Orders, Revenue"
 * Example #5: Then the "Orders" data grid should have the columns "Region, Month, Orders, Revenue"
 */
Then(/^the "([^"]*)" data grid should have the columns "([^"]*)"$/, async function (name, list) {
  const element = await grid(this, name);
  const wanted = items(list);
  await eventually(this, () => gridData(element), (d) => d.columns.length === wanted.length && d.columns.every((c, i) => same(c, wanted[i])), (d) => ({
    message: `Expected the data grid "${name}" to have the columns ${listed(wanted)}, but it has ${listed(d ? d.columns : [])}.`,
    hint: 'The columns are compared in their order.',
  }));
});

/**
 * The value of a cell of a data grid: by its row number (1 is the first row
 * of data) and its column name.
 *
 * Example #1: Then row 1 of the "Sales" data grid should show "1200" in "Revenue"
 * Example #2: And row 3 of the "Sales" data grid should show "East" in "Region"
 * Example #3: Then row 2 of the "Sales" data grid should show "Jan" in "Month"
 * Example #4: And row 1 of the "Orders" data grid should show "1200" in "Revenue"
 * Example #5: But row 1 of the "Orders" data grid should show "1200" in "Revenue"
 */
Then(/^row (\d+) of the "([^"]*)" data grid should show "([^"]*)" in "([^"]*)"$/, async function (row, name, value, column) {
  const element = await grid(this, name);
  const read = async () => {
    const d = await gridData(element);
    const col = d.columns.findIndex((c) => same(c, column));
    const r = d.rows.find((x) => x.index === Number(row));
    return { d, col, cell: col >= 0 && r ? r.cells[col] : undefined };
  };
  await eventually(this, read, (x) => x.cell != null && same(x.cell, value), (x) => {
    if (!x) return { message: `The data grid "${name}" could not be read.`, hint: 'Is it shown?' };
    if (x.col < 0) return { message: `The data grid "${name}" has no column "${column}".`, hint: `It has ${listed(x.d.columns)}.` };
    if (x.cell == null) return { message: `The data grid "${name}" shows no row ${row}: it has ${x.d.total} row(s), ${x.d.rows.length} of them drawn.`, hint: 'A long grid draws only the rows in view; scroll it, or check a row near the top.' };
    return { message: `Expected row ${row} of the data grid "${name}" to show "${value}" in "${column}", but it shows "${x.cell}".`, hint: 'The cell is read as the grid tells a screen reader.' };
  });
});

/**
 * A data grid has a drawn row with a value in a column, or none.
 *
 * Example #1: Then the "Sales" data grid should have a row with "West" in "Region"
 * Example #2: And the "Sales" data grid should not have a row with "Central" in "Region"
 * Example #3: Then the "Sales" data grid should have a row with "1500" in "Revenue"
 * Example #4: And the "Orders" data grid should have a row with "West" in "Region"
 * Example #5: But the "Orders" data grid should have a row with "West" in "Region"
 */
Then(/^the "([^"]*)" data grid should (not )?have a row with "([^"]*)" in "([^"]*)"$/, async function (name, not, value, column) {
  const element = await grid(this, name);
  const read = async () => {
    const d = await gridData(element);
    const col = d.columns.findIndex((c) => same(c, column));
    return { d, col, values: col >= 0 ? d.rows.map((r) => r.cells[col]) : [] };
  };
  const has = (x) => x.values.some((v) => same(v, value));
  const now = await read();
  if (now.col < 0) throw friendly({ message: `The data grid "${name}" has no column "${column}".`, hint: `It has ${listed(now.d.columns)}.` });
  if (not) {
    if (has(now)) throw friendly({ message: `Expected the data grid "${name}" to have no row with "${value}" in "${column}", but it has one.`, hint: 'Only the rows the grid has drawn are read.' });
    return;
  }
  await eventually(this, read, has, (x) => ({
    message: `Expected the data grid "${name}" to have a row with "${value}" in "${column}"; the column holds ${listed(x ? x.values : [])}.`,
    hint: 'Only the rows the grid has drawn are read: a long grid draws the rows in view.',
  }));
});

// ---------------------------------------------------------------------------
// Plain tables
// ---------------------------------------------------------------------------

/** What a plain table holds: its column names and rows (the index column is the first cell of each row). */
async function tableData(element) {
  return element.evaluate((e) => {
    const t = e.querySelector('table');
    const text = (n) => n.textContent.replace(/\s+/g, ' ').trim();
    const columns = [...t.querySelectorAll('thead th')].map(text);
    const rows = [...t.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('th, td')].map(text));
    return { columns, rows };
  });
}

/**
 * The value in a plain table at a row (named by its first cell, the row's
 * label) and a column.
 *
 * Example #1: Then the "Products" table should show "14" for "Desk lamp" in "In stock"
 * Example #2: And the "Products" table should show "0" for "Backpack" in "In stock"
 * Example #3: Then the "Products" table should show "24.5000" for "Desk lamp" in "Price"
 * Example #4: And the "Stock" table should show "14" for "Desk lamp" in "In stock"
 * Example #5: But the "Stock" table should show "14" for "Desk lamp" in "In stock"
 */
Then(/^the "([^"]*)" table should show "([^"]*)" for "([^"]*)" in "([^"]*)"$/, async function (name, value, rowName, column) {
  const element = await partUnder(this, 'stTable', name, 'table');
  const read = async () => {
    const d = await tableData(element);
    const col = d.columns.findIndex((c) => same(c, column));
    const row = d.rows.find((r) => same(r[0], rowName));
    return { d, col, row, cell: col >= 0 && row ? row[col] : undefined };
  };
  await eventually(this, read, (x) => x.cell != null && same(x.cell, value), (x) => {
    if (x.col < 0) return { message: `The table "${name}" has no column "${column}".`, hint: `It has ${listed(x.d.columns)}.` };
    if (!x.row) return { message: `The table "${name}" has no row "${rowName}".`, hint: `Its rows: ${listed(x.d.rows.map((r) => r[0]))}.` };
    return { message: `Expected the table "${name}" to show "${value}" for "${rowName}" in "${column}", but it shows "${x.cell}".`, hint: 'A row is named by its first cell.' };
  });
});

/**
 * The number of rows of a plain table (its header aside).
 *
 * Example #1: Then the "Products" table should have 5 rows
 * Example #2: And the "Products" table should have 1 row
 * Example #3: And the "Stock" table should have 5 rows
 * Example #4: But the "Stock" table should have 5 rows
 * Example #5: Then the "Stock" table should have 5 rows
 */
Then(/^the "([^"]*)" table should have (\d+) rows?$/, async function (name, n) {
  const element = await partUnder(this, 'stTable', name, 'table');
  await eventually(this, async () => (await tableData(element)).rows.length, (c) => c === Number(n), (c) => ({
    message: `Expected the table "${name}" to have ${n} row(s), but it has ${c}.`,
    hint: 'The header row is not counted.',
  }));
});

// ---------------------------------------------------------------------------
// Metrics
// ---------------------------------------------------------------------------

/** The visible metrics: label, value, change and its way (up, down or none). */
async function metrics(world) {
  return world.page.locator('[data-testid="stMetric"]').evaluateAll((all) => all.filter((m) => m.offsetParent !== null).map((m) => {
    const t = (id) => { const e = m.querySelector(`[data-testid="${id}"]`); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; };
    let way = 'none';
    if (m.querySelector('[data-testid="stMetricDeltaIcon-Up"]')) way = 'up';
    if (m.querySelector('[data-testid="stMetricDeltaIcon-Down"]')) way = 'down';
    return { label: t('stMetricLabel'), value: t('stMetricValue'), delta: t('stMetricDelta'), way };
  }));
}

/** The metric labelled `label`, or a friendly failure. */
async function metric(world, label) {
  await settle(world);
  let last = [];
  await eventually(world, async () => (last = await metrics(world)), (all) => all.some((m) => same(m.label, label)), () => ({
    message: `The app shows no metric "${label}".`,
    hint: `The metrics shown: ${listed(last.map((m) => m.label))}.`,
  }));
  return label;
}

/**
 * The value a metric shows.
 *
 * Example #1: Then the "Orders" metric should be "333"
 * Example #2: And the "Revenue" metric should be "$33,300"
 * Example #3: Then the "Count" metric should be "3"
 * Example #4: And the "Revenue" metric should be "333"
 * Example #5: But the "Revenue" metric should be "333"
 */
Then(/^the "([^"]*)" metric should be "([^"]*)"$/, async function (label, value) {
  await metric(this, label);
  await eventually(this, async () => (await metrics(this)).find((m) => same(m.label, label)), (m) => m && same(m.value, value), (m) => ({
    message: `Expected the metric "${label}" to be "${value}", but it is "${m ? m.value : '(gone)'}".`,
    hint: 'The value is the large figure under the metric\'s label.',
  }));
});

/**
 * The change a metric shows, and which way it goes (up or down, by its arrow).
 *
 * Example #1: Then the "Orders" metric should go up by "+12%"
 * Example #2: And the "Returns" metric should go down by "-2"
 * Example #3: Then the "Revenue" metric should go up by "+8%"
 * Example #4: And the "Revenue" metric should go up by "+12%"
 * Example #5: But the "Revenue" metric should go up by "+12%"
 */
Then(/^the "([^"]*)" metric should go (up|down) by "([^"]*)"$/, async function (label, way, delta) {
  await metric(this, label);
  await eventually(this, async () => (await metrics(this)).find((m) => same(m.label, label)), (m) => m && m.way === way && same(m.delta, delta), (m) => ({
    message: `Expected the metric "${label}" to go ${way} by "${delta}", but it ${m.way === 'none' ? 'shows no change' : `goes ${m.way} by "${m.delta}"`}.`,
    hint: 'The change is the small figure under the value; its arrow says the way.',
  }));
});

// ---------------------------------------------------------------------------
// Charts
// ---------------------------------------------------------------------------

/** The kinds of chart element of the app. */
const CHARTS = '[data-testid="stVegaLiteChart"], [data-testid="stPlotlyChart"], [data-testid="stDeckGlJsonChart"], [data-testid="stGraphVizChart"], [data-testid="stImage"] img[alt*="chart" i], [data-testid="stPyplot"]';

/** Whether a chart has drawn something: an svg with marks, or a canvas with a size. */
async function drawn(element) {
  return element.evaluate((e) => {
    const svg = e.querySelector('svg.marks, svg.main-svg, svg');
    if (svg && svg.querySelectorAll('path, rect, circle, line, text').length > 3) return true;
    const canvas = e.querySelector('canvas');
    return !!(canvas && canvas.width > 0 && canvas.height > 0);
  }).catch(() => false);
}

/**
 * A chart under a heading is shown and has drawn its marks.
 *
 * Example #1: Then the "Revenue by month" chart should be shown
 * Example #2: And the "Orders by month" chart should be shown
 * Example #3: And the "Revenue by month" chart should be shown
 * Example #4: But the "Revenue by month" chart should be shown
 * Example #5: But the "Orders by month" chart should be shown
 */
Then(/^the "([^"]*)" chart should be shown$/, async function (name) {
  await settle(this);
  const page = this.page;
  const all = page.locator(CHARTS);
  let index = -1;
  let titles = [];
  await eventually(this, async () => {
    const r = await page.evaluate(({ sel, wanted }) => {
      const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
      const charts = [...document.querySelectorAll(sel)].filter((el) => el.offsetParent !== null);
      const heads = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((h) => h.offsetParent !== null);
      const names = charts.map((el) => { let t = ''; for (const h of heads) if (h.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) t = h.textContent; return t; });
      return { names, found: names.findIndex((n) => norm(n) === norm(wanted)) };
    }, { sel: CHARTS, wanted: name });
    titles = r.names;
    index = r.found;
    return r;
  }, (r) => r.found >= 0, () => ({
    message: `The app shows no chart under the heading "${name}".`,
    hint: `The charts shown sit under ${listed(titles.map((t) => t || '(no heading)'))}.`,
  }));
  const chart = visible(all).nth(index);
  await eventually(this, () => drawn(chart), (v) => v === true, () => ({
    message: `The chart "${name}" is on the page but has drawn nothing.`,
    hint: 'A chart is drawn when its svg holds marks or its canvas has a size.',
  }));
});

/**
 * The number of charts the page shows (on the selected tab and in open
 * sections).
 *
 * Example #1: Then the app should show 2 charts
 * Example #2: And the app should show no charts
 * Example #3: Then the app should show 1 chart
 * Example #4: And the app should show 2 charts
 * Example #5: But the app should show 2 charts
 */
Then(/^the app should show (\d+|no) charts?$/, async function (n) {
  await settle(this);
  const wanted = n === 'no' ? 0 : Number(n);
  await eventually(this, () => visible(this.page.locator(CHARTS)).count(), (c) => c === wanted, (c) => ({
    message: `Expected the app to show ${wanted} chart(s), but it shows ${c}.`,
    hint: 'Charts on a tab that is not selected, or in a collapsed section, are not counted.',
  }));
});

/** Unused here; kept for projects that require the helpers of this file. */
module.exports = { gridData, tableData, metrics, one, clean };
