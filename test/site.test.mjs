import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { OWNER, SITE } from '../src/blueprints.mjs';
import { ACTORS, GUIDES } from '../src/guides.mjs';

const names = fs.readdirSync('blueprints').sort(); const read = (f) => JSON.parse(fs.readFileSync(`blueprints/${f}`, 'utf8')); const kind = (k) => names.filter((f) => f.startsWith(k));
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
// Input fields that each public Actor accepts, from its published input schema.
const INPUT = {
  'shopify-b2b-catalog-monitor': ['startUrls', 'maxItems', 'maxItemsPerStore', 'outputMode', 'includeVariants', 'onlyDiscounted', 'onlyAvailable', 'trackChanges', 'proxyConfiguration'],
  'woocommerce-store-api-extractor': ['startUrls', 'maxItems', 'includeOutOfStock', 'proxyConfiguration'],
  'schema-org-business-lead-extractor': ['startUrls', 'maxPagesPerSite', 'maxItems', 'entityTypes', 'proxyConfiguration'],
  'saas-pricing-plan-monitor': ['pricingUrls', 'useApifyProxy', 'maxConcurrency'],
  'shopify-app-store-vendor-leads': ['categoryUrls', 'searchTerms', 'maxItems', 'proxyConfiguration'],
};
const actorOf = (url) => new RegExp(`^https://api\\.apify\\.com/v2/acts/${OWNER}~([\\w-]+)/run-sync-get-dataset-items$`).exec(url)?.[1];

test('15 files: 5 n8n, 5 Make, 5 MCP, one guide each', () => {
  assert.equal(names.length, 15); assert.equal(kind('n8n-').length, 5); assert.equal(kind('make-').length, 5); assert.equal(names.filter((f) => f.includes('-mcp-')).length, 5);
  assert.deepEqual(GUIDES.map((g) => `${g.slug}.json`).sort(), names);
});
test('n8n: every node is reachable, connections point at real nodes, code parses, no credential is included', () => {
  for (const f of kind('n8n-')) {
    const w = read(f); const by = new Map(w.nodes.map((n) => [n.name, n])); assert.equal(by.size, w.nodes.length, f); assert.equal(new Set(w.nodes.map((n) => n.id)).size, w.nodes.length); assert.equal(w.active, false);
    const seen = new Set(); const go = (n) => { assert.ok(by.has(n), `${f}: ${n}`); if (seen.has(n)) return; seen.add(n); (w.connections[n]?.main ?? []).flat().forEach((c) => go(c.node)); }; go('Schedule');
    assert.deepEqual(w.nodes.filter((n) => !n.type.endsWith('.stickyNote') && !seen.has(n.name)), []);
    for (const n of w.nodes) {
      assert.equal(n.credentials, undefined);
      if (n.type.endsWith('.code')) { new Function('$input', '$', '$getWorkflowStaticData', n.parameters.jsCode); for (const [, ref] of n.parameters.jsCode.matchAll(/\$\('([^']+)'\)/g)) assert.ok(by.has(ref), `${f}: ${ref}`); }
      if (n.type.endsWith('.httpRequest')) { const a = actorOf(n.parameters.url); assert.ok(ACTORS[a], n.parameters.url); assert.equal(n.parameters.genericAuthType, 'httpBearerAuth'); for (const [, k] of n.parameters.jsonBody.matchAll(/[{,] (\w+): /g)) assert.ok(INPUT[a].includes(k), `${a}: ${k}`); assert.ok(n.parameters.queryParameters.parameters.some((q) => q.name === 'maxTotalChargeUsd' && q.value)); }
    }
  }
});
test('Make: modules in order, references go backwards, inputs match the Actor', () => {
  for (const f of kind('make-')) {
    const s = read(f); const ids = s.flow.map((m) => m.id); assert.equal(new Set(ids).size, ids.length);
    s.flow.forEach((m, i) => { for (const [, id] of JSON.stringify([m.mapper, m.filter]).matchAll(/\{\{(\d+)\./g)) assert.ok(ids.slice(0, i).includes(Number(id)), `${f}: module ${m.id} reads ${id}`); });
    const [first] = s.flow; const a = actorOf(first.mapper.url); const input = JSON.parse(first.mapper.data); for (const k of Object.keys(input)) assert.ok(INPUT[a].includes(k), `${a}: ${k}`);
    const q = Object.fromEntries(first.mapper.qs.map((x) => [x.name, x.value])); assert.equal(Number(q.maxItems), input.maxItems ?? input.pricingUrls.length); assert.ok(Number(q.maxTotalChargeUsd) >= Number(q.maxItems) * ACTORS[a].price);
    for (const m of s.flow.slice(1)) if (m.mapper.data) assert.doesNotMatch(m.mapper.data, /\{\{/, 'web text must not go into a raw JSON body');
  }
});
test('MCP: one server, no real token', () => {
  for (const f of names.filter((x) => x.includes('-mcp-'))) { const s = read(f).mcpServers; assert.deepEqual(Object.keys(s), ['maor-datalabs']); assert.equal(s['maor-datalabs'].args.at(-1), 'github:maorshabat15/maor-datalabs-mcp'); assert.match(s['maor-datalabs'].env.APIFY_TOKEN, /^(YOUR_APIFY_TOKEN|\$\{(env:)?APIFY_TOKEN\})$/); }
});
test('pages: titles, descriptions, structured data, buttons and links', () => {
  const pages = walk('dist').filter((f) => f.endsWith('index.html')); assert.equal(pages.length, 16); const titles = new Set();
  for (const f of pages) {
    const h = fs.readFileSync(f, 'utf8'); const t = /<title>(.*?)<\/title>/.exec(h)[1]; const d = /name="description" content="(.*?)"/.exec(h)[1]; titles.add(t); assert.ok(t.length <= 65, `${t.length} ${t}`); assert.ok(d.length >= 90 && d.length <= 160, `${d.length} ${f}`); assert.equal(h.match(/<h1/g).length, 1);
    assert.match(h, /Copy MCP Config/); assert.doesNotMatch(h, /undefined|NaN|\[object/); const ids = [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); assert.equal(new Set(ids).size, ids.length, f);
    for (const [, id] of h.matchAll(/data-copy="([^"]+)"/g)) assert.ok(ids.includes(id), `${f}: ${id}`);
    for (const [, href] of h.matchAll(/(?:href|src)="([^"]+)"/g)) { if (/^https?:/.test(href)) { if (href.startsWith(`${SITE}/`)) assert.ok(fs.existsSync(path.join('dist', href.slice(SITE.length), 'index.html')), href); continue; } const [p, hash] = href.split('#'); let to = p ? path.join(path.dirname(f), p) : f; if (p.endsWith('/')) to = path.join(to, 'index.html'); assert.ok(fs.existsSync(to), `${f} -> ${href}`); if (hash) assert.ok(fs.readFileSync(to, 'utf8').includes(`id="${hash}"`), `${f} -> ${href}`); }
    const ld = JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/.exec(h)[1]);
    if (f.includes('guides')) { assert.match(h, /Download \.json Blueprint/); const types = ld['@graph'].map((x) => x['@type']); assert.ok(types.includes('SoftwareSourceCode') && types.includes('HowTo')); assert.ok(ld['@graph'][1].step.every((s) => s.text && !/[<]/.test(s.text))); }
  }
  assert.equal(titles.size, 16); assert.equal(fs.readFileSync('dist/sitemap.xml', 'utf8').match(/<loc>/g).length, 16);
});
