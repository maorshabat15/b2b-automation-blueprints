// The 15 blueprint files, as data. `node scripts/build.mjs` writes them to blueprints/.
import crypto from 'node:crypto';

export const SITE = 'https://maorshabat15.github.io/b2b-automation-blueprints';
export const OWNER = 'maor-data-labs';
export const DATALABS = 'https://maor-datalabs.netlify.app';
export const CALC = 'https://roi-calc-il.netlify.app';
export const runUrl = (actor) => `https://api.apify.com/v2/acts/${OWNER}~${actor}/run-sync-get-dataset-items`;

// ---------- n8n ----------
const uuid = (s) => { const h = crypto.createHash('sha256').update(s).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };
const node = (slug, name, type, typeVersion, position, parameters, extra = {}) => ({ parameters, id: uuid(`${slug}/${name}`), name, type: `n8n-nodes-base.${type}`, typeVersion, position, ...extra });
const schedule = (slug, rule) => node(slug, 'Schedule', 'scheduleTrigger', 1.2, [0, 300], { rule: { interval: [rule] } });
const settings = (slug, values, position = [220, 300]) => node(slug, 'Settings', 'set', 3.4, position, {
  assignments: { assignments: Object.entries(values).map(([name, value]) => ({ id: uuid(`${slug}/set/${name}`), name, value, type: typeof value })) }, options: {},
});
/** One call to an Apify Actor. The token comes from the Bearer Auth credential that the user picks, so it is never in the file. */
const actorCall = (slug, name, actor, position, body, limits, extra = {}) => node(slug, name, 'httpRequest', 4.2, position, {
  method: 'POST', url: runUrl(actor), authentication: 'genericCredentialType', genericAuthType: 'httpBearerAuth',
  sendQuery: true, queryParameters: { parameters: [{ name: 'clean', value: 'true' }, { name: 'memory', value: '1024' }, { name: 'maxItems', value: limits.items }, { name: 'maxTotalChargeUsd', value: limits.usd }] },
  sendBody: true, specifyBody: 'json', jsonBody: body, options: { timeout: 330000 },
}, extra);
const code = (slug, name, position, jsCode, extra = {}) => node(slug, name, 'code', 2, position, { jsCode: jsCode.trim() }, extra);
const sheetRef = (tab) => ({ documentId: { __rl: true, mode: 'url', value: '' }, sheetName: { __rl: true, mode: 'name', value: tab } });
const sheetRead = (slug, name, tab, position, extra = {}) => node(slug, name, 'googleSheets', 4.5, position, { ...sheetRef(tab), options: {} }, extra);
const sheetWrite = (slug, name, tab, position, key) => node(slug, name, 'googleSheets', 4.5, position, {
  operation: key ? 'appendOrUpdate' : 'append', ...sheetRef(tab),
  columns: { mappingMode: 'autoMapInputData', value: {}, matchingColumns: key ? [key] : [], schema: [] }, options: { cellFormat: 'RAW' },
});
const slack = (slug, position) => node(slug, 'Send to Slack', 'slack', 2.3, position, {
  select: 'channel', channelId: { __rl: true, mode: 'name', value: '#price-alerts' }, text: '={{ $json.text }}', otherOptions: { includeLinkToWorkflow: false },
});
const telegram = (slug, position) => node(slug, 'Send to Telegram', 'telegram', 1.2, position, {
  chatId: 'YOUR_CHAT_ID', text: '={{ $json.text }}', additionalFields: { appendAttribution: false, parse_mode: 'HTML' },
}, { disabled: true });
const note = (slug, content, position = [0, -60], size = { width: 620, height: 300 }) => node(slug, 'Read me', 'stickyNote', 1, position, { content, ...size });
const chain = (...paths) => {
  const c = {};
  for (const p of paths) for (let i = 0; i + 1 < p.length; i += 1) { c[p[i]] ??= { main: [[]] }; if (!c[p[i]].main[0].some((x) => x.node === p[i + 1])) c[p[i]].main[0].push({ node: p[i + 1], type: 'main', index: 0 }); }
  return c;
};
const workflow = (name, nodes, connections) => ({ name, nodes, connections, active: false, settings: { executionOrder: 'v1' }, pinData: {}, tags: [] });
const LIST = (field) => `$json.${field}.split(/[\\n,]+/).map((s) => s.trim()).filter(Boolean)`;
const FROM_SETTINGS = { items: '={{ $json.max_results }}', usd: '={{ $json.max_charge_usd }}' };
const footer = (slug) => `\n\nGuide: ${SITE}/guides/${slug}/\nWhat it costs to run: ${CALC}`;

const shopifyAlert = (slug) => workflow('Shopify Competitor Price Alert to Slack / Telegram', [
  note(slug, `## Shopify competitor price alert\n1. Open **Settings** and list the stores to watch, one per line.\n2. In **Read Shopify catalogs**, create a *Bearer Auth* credential with your Apify token.\n3. Connect Slack and set the channel. For Telegram, enable that node and fill in the chat ID.\n4. Run it once. The first run only records prices, so it sends nothing.${footer(slug)}`),
  schedule(slug, { field: 'hours', hoursInterval: 12 }),
  settings(slug, { stores: 'https://www.allbirds.com\nhttps://kith.com', max_results: 50, max_charge_usd: 0.25, min_change_percent: 1 }),
  actorCall(slug, 'Read Shopify catalogs', 'shopify-b2b-catalog-monitor', [440, 300], `={{ JSON.stringify({ startUrls: ${LIST('stores')}.map((url) => ({ url })), maxItems: $json.max_results, outputMode: 'product', includeVariants: false, trackChanges: true }) }}`, FROM_SETTINGS),
  code(slug, 'Write the alert', [660, 300], `
// Keeps real price changes and builds one message. No change means no message.
const min = $('Settings').first().json.min_change_percent;
const safe = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const lines = [];
for (const { json: p } of $input.all()) {
  if (p.changeStatus !== 'price_up' && p.changeStatus !== 'price_down') continue;
  const now = p.minPrice;
  const before = p.previousMinPrice;
  const percent = before ? ((now - before) / before) * 100 : null;
  if (percent !== null && Math.abs(percent) < min) continue;
  const arrow = p.changeStatus === 'price_down' ? 'DOWN' : 'UP';
  const change = percent === null ? '' : ' from ' + before + ' (' + (percent > 0 ? '+' : '') + percent.toFixed(1) + '%)';
  lines.push(arrow + ' ' + safe(p.storeDomain) + ': ' + safe(p.title) + ' is now ' + now + ' ' + safe(p.currency) + change + '\\n' + safe(p.productUrl));
}
if (!lines.length) return [];
const shown = lines.slice(0, 15);
const more = lines.length > shown.length ? '\\n\\n...and ' + (lines.length - shown.length) + ' more' : '';
return [{ json: { changes: lines.length, text: lines.length + ' competitor price change(s)\\n\\n' + shown.join('\\n\\n') + more } }];`),
  slack(slug, [900, 200]), telegram(slug, [900, 400]),
], chain(['Schedule', 'Settings', 'Read Shopify catalogs', 'Write the alert', 'Send to Slack'], ['Write the alert', 'Send to Telegram']));

export const SNAPSHOT_COLUMNS = ['Key', 'Store', 'Product', 'Price', 'Regular price', 'Currency', 'On sale', 'In stock', 'Status', 'Previous price', 'URL', 'Checked at'];
const wooDiff = (slug) => workflow('WooCommerce Catalog Diff to Google Sheets', [
  note(slug, `## WooCommerce catalog diff\n1. Create a Google Sheet with two tabs, **Snapshot** and **Changes**. Paste the header row from the guide into both.\n2. Paste the sheet's address into the three Google Sheets nodes.\n3. In **Read WooCommerce catalogs**, create a *Bearer Auth* credential with your Apify token.\n4. The first run fills Snapshot. Later runs add rows to Changes.${footer(slug)}`),
  schedule(slug, { field: 'days', daysInterval: 1, triggerAtHour: 6 }),
  settings(slug, { stores: 'https://woocommerce.com', max_results: 100, max_charge_usd: 0.5 }),
  actorCall(slug, 'Read WooCommerce catalogs', 'woocommerce-store-api-extractor', [440, 300], `={{ JSON.stringify({ startUrls: ${LIST('stores')}.map((url) => ({ url })), maxItems: $json.max_results, includeOutOfStock: true }) }}`, FROM_SETTINGS),
  sheetRead(slug, 'Read last snapshot', 'Snapshot', [660, 300], { executeOnce: true, alwaysOutputData: true }),
  code(slug, 'Compare', [880, 300], `
// Compares today's catalog with the Snapshot tab and gives every product a status.
const previous = new Map($input.all().filter((i) => i.json.Key).map((i) => [String(i.json.Key), i.json]));
const yesNo = (v) => (v ? 'yes' : 'no');
const rows = new Map();
for (const { json: p } of $('Read WooCommerce catalogs').all()) {
  if (!p.productId) continue;
  const key = p.storeUrl + '#' + p.productId;
  const price = p.prices?.price ?? '';
  const old = previous.get(key);
  let status = 'unchanged';
  if (!previous.size) status = 'baseline';
  else if (!old) status = 'new';
  else if (price !== '' && old.Price !== '' && Number(price) < Number(old.Price)) status = 'price_down';
  else if (price !== '' && old.Price !== '' && Number(price) > Number(old.Price)) status = 'price_up';
  else if (yesNo(p.isInStock) !== old['In stock']) status = p.isInStock ? 'back_in_stock' : 'out_of_stock';
  rows.set(key, { json: {
    Key: key, Store: p.storeUrl, Product: p.name, Price: price, 'Regular price': p.prices?.regular_price ?? '', Currency: p.prices?.currency_code ?? '',
    'On sale': yesNo(p.onSale), 'In stock': yesNo(p.isInStock), Status: status, 'Previous price': old?.Price ?? '', URL: p.permalink, 'Checked at': p.scrapedAt,
  } });
}
return [...rows.values()];`),
  node(slug, 'Only changes', 'filter', 2.2, [1100, 200], { conditions: {
    options: { caseSensitive: true, leftValue: '', typeValidation: 'strict', version: 2 }, combinator: 'and',
    conditions: ['unchanged', 'baseline'].map((s) => ({ id: uuid(`${slug}/not/${s}`), leftValue: '={{ $json.Status }}', rightValue: s, operator: { type: 'string', operation: 'notEquals' } })),
  }, options: {} }),
  sheetWrite(slug, 'Add to Changes', 'Changes', [1320, 200]),
  sheetWrite(slug, 'Update Snapshot', 'Snapshot', [1100, 420], 'Key'),
], chain(['Schedule', 'Settings', 'Read WooCommerce catalogs', 'Read last snapshot', 'Compare', 'Only changes', 'Add to Changes'], ['Compare', 'Update Snapshot']));

const saasMonitor = (slug) => workflow('SaaS Competitor Pricing Change Monitor', [
  note(slug, `## SaaS pricing change monitor\n1. Open **Settings** and list the pricing pages, one per line.\n2. In **Read pricing pages**, create a *Bearer Auth* credential with your Apify token.\n3. Connect Slack and set the channel.\n4. **Activate the workflow.** n8n keeps the previous prices between scheduled runs only. Manual test runs always start from zero.${footer(slug)}`),
  schedule(slug, { field: 'days', daysInterval: 1, triggerAtHour: 8 }),
  settings(slug, { pricing_pages: 'https://linear.app/pricing\nhttps://resend.com/pricing', max_charge_usd: 0.1 }),
  actorCall(slug, 'Read pricing pages', 'saas-pricing-plan-monitor', [440, 300], `={{ JSON.stringify({ pricingUrls: ${LIST('pricing_pages')} }) }}`, { items: `={{ ${LIST('pricing_pages')}.length }}`, usd: FROM_SETTINGS.usd }),
  code(slug, 'Compare with last run', [660, 300], `
// Remembers each page's plans in the workflow's static data and reports what changed.
const memory = $getWorkflowStaticData('global');
memory.pages ??= {};
const safe = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const money = (p, currency) => (p.custom ? 'custom pricing' : p.price === null ? 'no price shown' : p.price + ' ' + (currency ?? '') + '/month');
const out = [];
for (const { json: page } of $input.all()) {
  // A page that could not be read has no plans. Keep the old record and skip it.
  if (!page.vendorUrl || !page.plans?.length) continue;
  const now = {};
  for (const p of page.plans) now[p.planName] = { price: p.monthlyPrice ?? null, custom: Boolean(p.isEnterpriseCustom) };
  const before = memory.pages[page.vendorUrl];
  memory.pages[page.vendorUrl] = now;
  if (!before) continue;
  const changes = [];
  for (const [name, p] of Object.entries(now)) {
    const old = before[name];
    if (!old) changes.push('New plan: ' + safe(name) + ', ' + money(p, page.detectedCurrency));
    else if (old.price !== p.price || old.custom !== p.custom) changes.push(safe(name) + ': ' + money(old, page.detectedCurrency) + ' is now ' + money(p, page.detectedCurrency));
  }
  for (const name of Object.keys(before)) if (!now[name]) changes.push('Plan removed: ' + safe(name));
  if (changes.length) out.push({ json: { page: page.vendorUrl, changes, text: 'Pricing changed: ' + safe(page.pageTitle) + '\\n' + changes.map((c) => '- ' + c).join('\\n') + '\\n' + safe(page.vendorUrl) } });
}
return out;`),
  slack(slug, [900, 200]), telegram(slug, [900, 400]),
], chain(['Schedule', 'Settings', 'Read pricing pages', 'Compare with last run', 'Send to Slack'], ['Compare with last run', 'Send to Telegram']));

export const VENDOR_COLUMNS = ['Developer', 'App', 'Rating', 'Reviews', 'Pricing', 'Website', 'Support email', 'Company name', 'Phone', 'City', 'Country', 'Social profiles', 'App page', 'Checked at'];
const HOST = "const host = (u) => String(u ?? '').toLowerCase().replace(/^https?:\\/\\//, '').replace(/^www\\./, '').split(/[/?#]/)[0];";
const vendorLeads = (slug) => workflow('Shopify App Store Vendor Lead Enricher', [
  note(slug, `## Shopify App Store vendor lead enricher\n1. Create a Google Sheet with a **Vendors** tab and paste the header row from the guide.\n2. Open **Settings** and choose search terms, one per line.\n3. In both HTTP nodes, pick a *Bearer Auth* credential with your Apify token.\n4. Paste the sheet's address into **Save vendors**.\n\nContact people lawfully: check the privacy and anti-spam rules that apply to you.${footer(slug)}`),
  schedule(slug, { field: 'weeks', weeksInterval: 1, triggerAtDay: [1], triggerAtHour: 7 }),
  settings(slug, { search_terms: 'product reviews', max_results: 20, max_charge_usd: 0.2 }),
  actorCall(slug, 'Find app vendors', 'shopify-app-store-vendor-leads', [440, 300], `={{ JSON.stringify({ categoryUrls: [], searchTerms: ${LIST('search_terms')}, maxItems: $json.max_results }) }}`, FROM_SETTINGS),
  code(slug, 'One row per vendor', [660, 300], `
// Several apps can share a developer. Keep each developer's most reviewed app and collect the websites to scan.
const best = new Map();
for (const { json: a } of $input.all()) {
  if (!a.developerName) continue;
  const old = best.get(a.developerName);
  if (!old || (a.reviewCount ?? 0) > (old.reviewCount ?? 0)) best.set(a.developerName, a);
}
const vendors = [...best.values()];
const websites = [...new Set(vendors.map((v) => v.developerWebsite).filter((u) => /^https?:/i.test(u ?? '')))];
// Without a website there is nothing to scan, and an empty list would make the Actor scan its example sites.
if (!websites.length) return [];
return [{ json: { vendors, websites } }];`),
  actorCall(slug, 'Read vendor websites', 'schema-org-business-lead-extractor', [880, 300], '={{ JSON.stringify({ startUrls: $json.websites.map((url) => ({ url })), maxItems: $json.websites.length * 2, maxPagesPerSite: 3 }) }}',
    { items: '={{ $json.websites.length * 2 }}', usd: "={{ $('Settings').first().json.max_charge_usd }}" }, { alwaysOutputData: true }),
  code(slug, 'Merge', [1100, 300], `
// Adds what each vendor's own website publishes. Vendors whose site publishes nothing are kept with empty cells.
${HOST}
const found = new Map();
for (const { json: b } of $input.all()) {
  if (!b.sourceUrl) continue;
  const key = host(b.sourceUrl);
  const score = (x) => ['telephone', 'address', 'sameAs', 'email'].filter((k) => x[k]).length;
  if (!found.has(key) || score(b) > score(found.get(key))) found.set(key, b);
}
return $('One row per vendor').first().json.vendors.map((v) => {
  const b = found.get(host(v.developerWebsite)) ?? {};
  return { json: {
    Developer: v.developerName, App: v.name, Rating: v.rating ?? '', Reviews: v.reviewCount ?? '', Pricing: v.pricingSummary ?? '', Website: v.developerWebsite ?? '',
    'Support email': v.supportEmail ?? '', 'Company name': b.name ?? '', Phone: b.telephone ?? '', City: b.address?.city ?? '', Country: b.address?.country ?? '',
    'Social profiles': (b.sameAs ?? []).join(' '), 'App page': v.appUrl, 'Checked at': v.scrapedAt,
  } };
});`),
  sheetWrite(slug, 'Save vendors', 'Vendors', [1320, 300], 'Developer'),
], chain(['Schedule', 'Settings', 'Find app vendors', 'One row per vendor', 'Read vendor websites', 'Merge', 'Save vendors']));

export const LEAD_COLUMNS = ['Key', 'Business', 'Type', 'Phone', 'Email', 'Street', 'City', 'Region', 'Postal code', 'Country', 'Rating', 'Reviews', 'Price range', 'Website', 'Source page', 'Checked at'];
const localLeads = (slug) => workflow('Schema.org Local Business Lead Pipeline', [
  note(slug, `## Schema.org local business pipeline\n1. Create a Google Sheet with a **Websites** tab (one column named Website) and a **Leads** tab with the header row from the guide.\n2. Paste the sheet's address into both Google Sheets nodes.\n3. In **Read business details**, create a *Bearer Auth* credential with your Apify token.\n4. Add company homepages to Websites and run it.\n\nContact people lawfully: check the privacy and anti-spam rules that apply to you.${footer(slug)}`),
  schedule(slug, { field: 'weeks', weeksInterval: 1, triggerAtDay: [1], triggerAtHour: 6 }),
  settings(slug, { max_results: 50, pages_per_site: 10, sites_per_run: 25, max_charge_usd: 0.25 }),
  sheetRead(slug, 'Read website list', 'Websites', [440, 300]),
  code(slug, 'Prepare the list', [660, 300], `
// Turns the sheet into one clean list of homepages. An empty list stops here, so nothing is charged.
const s = $('Settings').first().json;
const seen = new Set();
for (const { json } of $input.all()) {
  const raw = String(json.Website ?? '').trim();
  const m = /^(?:https?:\\/\\/)?([a-z0-9-]+(?:\\.[a-z0-9-]+)+)/i.exec(raw);
  if (m) seen.add('https://' + m[1].toLowerCase());
}
if (!seen.size) return [];
if (seen.size > s.sites_per_run) console.log('Only the first ' + s.sites_per_run + ' of ' + seen.size + ' websites are read in this run.');
return [{ json: { ...s, websites: [...seen].slice(0, s.sites_per_run) } }];`),
  actorCall(slug, 'Read business details', 'schema-org-business-lead-extractor', [880, 300], '={{ JSON.stringify({ startUrls: $json.websites.map((url) => ({ url })), maxItems: $json.max_results, maxPagesPerSite: $json.pages_per_site }) }}', FROM_SETTINGS),
  code(slug, 'Clean the leads', [1100, 300], `
// Keeps records with a phone, an email or a street address, once each.
const rows = new Map();
for (const { json: b } of $input.all()) {
  const a = b.address ?? {};
  if (!b.name || !(b.telephone || b.email || a.street)) continue;
  const key = [b.name, b.telephone ?? '', a.street ?? '', a.city ?? ''].join('|').toLowerCase();
  if (rows.has(key)) continue;
  rows.set(key, { json: {
    Key: key, Business: b.name, Type: b.entityType ?? '', Phone: b.telephone ?? '', Email: b.email ?? '', Street: a.street ?? '', City: a.city ?? '', Region: a.region ?? '',
    'Postal code': a.postalCode ?? '', Country: a.country ?? '', Rating: b.aggregateRating?.ratingValue ?? '', Reviews: b.aggregateRating?.reviewCount ?? '',
    'Price range': b.priceRange ?? '', Website: b.url ?? '', 'Source page': b.sourceUrl ?? '', 'Checked at': b.scrapedAt ?? '',
  } });
}
return [...rows.values()];`),
  sheetWrite(slug, 'Save leads', 'Leads', [1320, 300], 'Key'),
], chain(['Schedule', 'Settings', 'Read website list', 'Prepare the list', 'Read business details', 'Clean the leads', 'Save leads']));

// ---------- Make ----------
// Values that come from the web travel as query parameters, which Make encodes. Putting them inside a raw JSON body breaks on the first quotation mark.
const http = (id, name, x, mapper, filter) => ({
  id, module: 'http:ActionSendData', version: 3, parameters: { handleErrors: true, useNewZLibDeCompress: true }, ...(filter ? { filter } : {}),
  mapper: { serializeUrl: false, method: 'post', headers: [], qs: [], bodyType: '', parseResponse: true, authUser: '', authPass: '', timeout: '', shareCookies: false, ca: '', rejectUnauthorized: true, followRedirect: true, useQuerystring: false, gzip: true, useMtls: false, followAllRedirects: false, ...mapper },
  metadata: { designer: { x, y: 0, name }, restore: {}, parameters: [{ name: 'handleErrors', type: 'boolean', label: 'Evaluate all states as errors (except for 2xx and 3xx )', required: true }, { name: 'useNewZLibDeCompress', type: 'hidden' }] },
});
const pairs = (o) => Object.entries(o).map(([name, value]) => ({ name, value: String(value) }));
const makeActor = (actor, input, items, usd) => http(1, 'Run the Actor', 0, {
  url: runUrl(actor), headers: pairs({ Authorization: 'Bearer YOUR_APIFY_TOKEN' }), qs: pairs({ clean: 'true', memory: 1024, maxItems: items, maxTotalChargeUsd: usd }),
  bodyType: 'raw', contentType: 'application/json', data: JSON.stringify(input, null, 2), timeout: '300',
});
const feeder = (id, name, x, array, filter) => ({ id, module: 'builtin:BasicFeeder', version: 1, parameters: {}, ...(filter ? { filter } : {}), mapper: { array }, metadata: { designer: { x, y: 0, name }, restore: {} } });
const scenario = (name, flow) => ({ name, flow, metadata: { instant: false, version: 1, scenario: { roundtrips: 1, maxErrors: 3, autoCommit: true, autoCommitTriggerLast: true, sequential: false, slots: null, confidential: false, dataloss: false, dlq: false, freshVariables: false }, designer: { orphans: [] }, zone: 'eu2.make.com' } });
const is = (a, b) => ({ a, b, o: 'text:equal' });
const toSheet = (id, x, tab, fields, filter) => http(id, 'Add a row to Google Sheets', x, { url: 'YOUR_APPS_SCRIPT_URL', method: 'post', qs: pairs({ secret: 'YOUR_SHEET_SECRET', tab, ...fields }), followAllRedirects: true }, filter);

const make = {
  shopify: () => scenario('Shopify price changes to Slack', [
    makeActor('shopify-b2b-catalog-monitor', { startUrls: [{ url: 'https://www.allbirds.com' }], maxItems: 50, outputMode: 'product', includeVariants: false, trackChanges: true }, 50, 0.25),
    feeder(2, 'Each product', 300, '{{1.data}}'),
    http(3, 'Post to Slack', 600, { url: 'https://slack.com/api/chat.postMessage', headers: pairs({ Authorization: 'Bearer YOUR_SLACK_BOT_TOKEN' }), qs: pairs({ channel: '#price-alerts', text: '{{2.changeStatus}}: {{2.title}} at {{2.storeDomain}} is now {{2.minPrice}} {{2.currency}}\n{{2.productUrl}}' }) },
      { name: 'Price went up or down', conditions: [[is('{{2.changeStatus}}', 'price_down')], [is('{{2.changeStatus}}', 'price_up')]] }),
  ]),
  woo: () => scenario('WooCommerce sale items to Telegram', [
    makeActor('woocommerce-store-api-extractor', { startUrls: [{ url: 'https://woocommerce.com' }], maxItems: 50, includeOutOfStock: false }, 50, 0.25),
    feeder(2, 'Each product', 300, '{{1.data}}'),
    http(3, 'Send to Telegram', 600, { url: 'https://api.telegram.org/botYOUR_TELEGRAM_BOT_TOKEN/sendMessage', qs: pairs({ chat_id: 'YOUR_CHAT_ID', text: 'On sale: {{2.name}}\n{{2.prices.price}} {{2.prices.currency_code}}, regular price {{2.prices.regular_price}}\n{{2.permalink}}' }) },
      { name: 'On sale now', conditions: [[is('{{2.onSale}}', 'true')]] }),
  ]),
  saas: () => scenario('SaaS pricing history to Google Sheets', [
    makeActor('saas-pricing-plan-monitor', { pricingUrls: ['https://linear.app/pricing', 'https://resend.com/pricing'] }, 2, 0.05),
    feeder(2, 'Each pricing page', 300, '{{1.data}}'),
    feeder(3, 'Each plan', 600, '{{2.plans}}'),
    toSheet(4, 900, 'Pricing', { Date: '{{2.capturedAtIso}}', Page: '{{2.vendorUrl}}', Plan: '{{3.planName}}', 'Monthly price': '{{3.monthlyPrice}}', Currency: '{{2.detectedCurrency}}', 'Custom pricing': '{{3.isEnterpriseCustom}}', 'Free trial days': '{{3.freeTrialDays}}' }),
  ]),
  vendors: () => scenario('Shopify app vendors to Trello cards', [
    makeActor('shopify-app-store-vendor-leads', { categoryUrls: [], searchTerms: ['email marketing'], maxItems: 20 }, 20, 0.15),
    feeder(2, 'Each app', 300, '{{1.data}}'),
    http(3, 'Create a Trello card', 600, { url: 'https://api.trello.com/1/cards', headers: pairs({ Authorization: 'OAuth oauth_consumer_key="YOUR_TRELLO_KEY", oauth_token="YOUR_TRELLO_TOKEN"' }), qs: pairs({ idList: 'YOUR_TRELLO_LIST_ID', name: '{{2.developerName}} - {{2.name}}', desc: 'Rating {{2.rating}} from {{2.reviewCount}} reviews\nPricing: {{2.pricingSummary}}\nWebsite: {{2.developerWebsite}}\nSupport: {{2.supportEmail}}\nApp page: {{2.appUrl}}' }) },
      { name: 'At least 100 reviews', conditions: [[{ a: '{{2.reviewCount}}', b: '100', o: 'number:greaterorequal' }]] }),
  ]),
  leads: () => scenario('Company websites to a Google Sheets lead list', [
    makeActor('schema-org-business-lead-extractor', { startUrls: [{ url: 'https://www.sweetgreen.com' }], maxItems: 25, maxPagesPerSite: 10 }, 25, 0.15),
    feeder(2, 'Each business', 300, '{{1.data}}'),
    toSheet(3, 600, 'Leads', { Business: '{{2.name}}', Type: '{{2.entityType}}', Phone: '{{2.telephone}}', Email: '{{2.email}}', Street: '{{2.address.street}}', City: '{{2.address.city}}', Country: '{{2.address.country}}', Website: '{{2.url}}', 'Source page': '{{2.sourceUrl}}' },
      { name: 'Has a phone number', conditions: [[{ a: '{{2.telephone}}', o: 'exist' }]] }),
  ]),
};

/** A small Google Apps Script that the two Google Sheets scenarios call. It is shown in their guides. */
export const APPS_SCRIPT = `const SECRET = 'YOUR_SHEET_SECRET'; // use a long random value

function doPost(e) {
  const p = e.parameter;
  if (p.secret !== SECRET) return ContentService.createTextOutput('wrong secret');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const book = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = book.getSheetByName(p.tab) || book.insertSheet(p.tab);
    if (!sheet.getLastColumn()) {
      const names = Object.keys(p).filter((k) => k !== 'secret' && k !== 'tab');
      sheet.getRange(1, 1, 1, names.length).setValues([names]);
    }
    const header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
    // Text format keeps phone numbers as they are and stops a value that starts with = from running as a formula.
    const row = sheet.getRange(sheet.getLastRow() + 1, 1, 1, header.length);
    row.setNumberFormat('@').setValues([header.map((h) => p[h] || '')]);
    return ContentService.createTextOutput('ok');
  } finally {
    lock.releaseLock();
  }
}`;

// ---------- MCP ----------
const PACKAGE = 'github:maorshabat15/maor-datalabs-mcp';
const mcp = (env, windows) => ({ mcpServers: { 'maor-datalabs': { command: windows ? 'cmd' : 'npx', args: [...(windows ? ['/c', 'npx'] : []), '-y', PACKAGE], env } } });

export const FILES = {
  'n8n-shopify-competitor-price-alert': shopifyAlert,
  'n8n-woocommerce-catalog-diff-google-sheets': wooDiff,
  'n8n-saas-pricing-change-monitor': saasMonitor,
  'n8n-shopify-app-store-vendor-leads': vendorLeads,
  'n8n-schema-org-local-business-leads': localLeads,
  'make-shopify-price-changes-slack': make.shopify,
  'make-woocommerce-sale-alerts-telegram': make.woo,
  'make-saas-pricing-history-google-sheets': make.saas,
  'make-shopify-app-vendors-trello': make.vendors,
  'make-company-website-leads-google-sheets': make.leads,
  'claude-desktop-mcp-competitor-pricing': () => mcp({ APIFY_TOKEN: 'YOUR_APIFY_TOKEN' }),
  'claude-desktop-mcp-windows-lead-research': () => mcp({ APIFY_TOKEN: 'YOUR_APIFY_TOKEN' }, true),
  'cursor-mcp-ecommerce-catalog-data': () => mcp({ APIFY_TOKEN: 'YOUR_APIFY_TOKEN', APIFY_MAX_CHARGE_USD: '0.25' }),
  'cursor-mcp-team-project-env-token': () => mcp({ APIFY_TOKEN: '${env:APIFY_TOKEN}', APIFY_MAX_CHARGE_USD: '0.25' }),
  'claude-code-mcp-low-budget': () => mcp({ APIFY_TOKEN: '${APIFY_TOKEN}', APIFY_MAX_CHARGE_USD: '0.10' }),
};
export const buildAll = () => Object.fromEntries(Object.entries(FILES).map(([slug, make_]) => [slug, make_(slug)]));
