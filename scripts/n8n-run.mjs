// Imports the five n8n files into a real n8n and runs them there, with a pretend Apify API and pretend Google Sheets.
// Needs the `n8n` command. Uses its own empty n8n folder and never sends anything out.
//   node scripts/n8n-run.mjs
import assert from 'node:assert/strict';
import { spawnSync, execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import * as fx from '../test/fixtures.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'n8n-check-')); const env = { ...process.env, N8N_USER_FOLDER: tmp, N8N_DIAGNOSTICS_ENABLED: 'false', N8N_VERSION_NOTIFICATIONS_ENABLED: 'false', N8N_RUNNERS_BROKER_PORT: '5699' };
const calls = [];
const server = http.createServer((req, res) => {
  let body = ''; req.on('data', (d) => { body += d; }).on('end', () => {
    const u = new URL(req.url, 'http://x'); const actor = /maor-data-labs~([\w-]+)/.exec(u.pathname)?.[1]; calls.push({ actor, query: Object.fromEntries(u.searchParams), body: body ? JSON.parse(body) : null });
    const data = { 'shopify-b2b-catalog-monitor': fx.shopify, 'woocommerce-store-api-extractor': fx.woocommerce, 'saas-pricing-plan-monitor': fx.saas, 'shopify-app-store-vendor-leads': fx.vendors, 'schema-org-business-lead-extractor': fx.business }[actor] ?? { '/Snapshot': fx.snapshot, '/Websites': fx.websites }[u.pathname];
    res.writeHead(data ? 201 : 404, { 'content-type': 'application/json' }).end(JSON.stringify(data ?? { error: 'unknown' }));
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${server.address().port}`;
const n8n = (...args) => { const r = spawnSync('n8n', args, { env, encoding: 'utf8', timeout: 300000, maxBuffer: 1 << 28 }); assert.equal(r.status, 0, `n8n ${args[0]}: ${r.stdout}\n${r.stderr}`); return r.stdout; };

const slugs = fs.readdirSync('blueprints').filter((f) => f.startsWith('n8n-')).map((f) => f.slice(0, -5)); assert.equal(slugs.length, 5);
// 1. The published files, exactly as they are, go in and come back with the same nodes.
fs.mkdirSync(path.join(tmp, 'plain')); slugs.forEach((s, i) => fs.writeFileSync(path.join(tmp, 'plain', `${s}.json`), JSON.stringify({ ...read(s), id: `plain${i}` })));
n8n('import:workflow', '--separate', `--input=${path.join(tmp, 'plain')}`);
n8n('export:workflow', '--all', `--output=${path.join(tmp, 'out.json')}`);
const back = JSON.parse(fs.readFileSync(path.join(tmp, 'out.json'), 'utf8'));
for (const s of slugs) { const w = read(s); const got = back.find((b) => b.name === w.name); assert.ok(got, s); assert.deepEqual(got.nodes, w.nodes); assert.deepEqual(got.connections, w.connections); }
console.log('import and export: 5 files unchanged');

// 2. The same files with only the outside world swapped, run in n8n.
fs.mkdirSync(path.join(tmp, 'mock')); slugs.forEach((s, i) => fs.writeFileSync(path.join(tmp, 'mock', `${s}.json`), JSON.stringify(mock(read(s), `mock${i}`))));
n8n('import:workflow', '--separate', `--input=${path.join(tmp, 'mock')}`);
const results = {};
for (const [i, s] of slugs.entries()) results[s] = await run(`mock${i}`);
const out = (s, name) => (results[s][name]?.at(-1)?.data?.main?.[0] ?? []).map((x) => x.json);

const alert = out('n8n-shopify-competitor-price-alert', 'Send to Slack'); assert.equal(alert.length, 1);
assert.match(alert[0].text, /^2 competitor price change/); assert.match(alert[0].text, /DOWN allbirds\.com: Men's Wool Cruiser is now 84 USD from 120 \(-30\.0%\)/); assert.match(alert[0].text, /UP .*Socks &amp; &lt;Laces&gt; is now 22 USD from 20 \(\+10\.0%\)/); assert.doesNotMatch(alert[0].text, /Tiny|Same|Fresh/);
assert.deepEqual(out('n8n-woocommerce-catalog-diff-google-sheets', 'Add to Changes').map((r) => r.Status), ['price_down', 'price_up', 'out_of_stock', 'new']);
assert.equal(out('n8n-woocommerce-catalog-diff-google-sheets', 'Update Snapshot').length, 5);
const saas = out('n8n-saas-pricing-change-monitor', 'Send to Slack'); assert.equal(saas.length, 1);
assert.deepEqual(saas[0].changes, ['Basic: 10 USD/month is now 12 USD/month', 'New plan: Enterprise, custom pricing', 'Plan removed: Business']);
const vendors = out('n8n-shopify-app-store-vendor-leads', 'Save vendors'); assert.deepEqual(vendors.map((v) => [v.Developer, v.App, v.Phone, v.City]), [['Acme', 'Loyalty', '+13055550100', 'Miami'], ['Beta', 'Popups', '', '']]);
const leads = out('n8n-schema-org-local-business-leads', 'Save leads'); assert.deepEqual(leads.map((l) => [l.Business, l.Phone]), [['Acme Miami', '+13055550100']]);

const sent = (actor) => calls.filter((c) => c.actor === actor);
assert.deepEqual(sent('shopify-b2b-catalog-monitor')[0].body, { startUrls: [{ url: 'https://www.allbirds.com' }, { url: 'https://kith.com' }], maxItems: 50, outputMode: 'product', includeVariants: false, trackChanges: true });
assert.deepEqual(sent('saas-pricing-plan-monitor')[0].query, { clean: 'true', memory: '1024', maxItems: '2', maxTotalChargeUsd: '0.1' });
assert.deepEqual(sent('schema-org-business-lead-extractor').map((c) => c.body.startUrls.map((x) => x.url)).sort(), [['https://www.acme.example'], ['https://www.acme.example', 'https://acme-two.example']].sort());
console.log(`ran in n8n: 5 workflows, ${calls.length} pretend calls, all results as expected`); server.close(); fs.rmSync(tmp, { recursive: true, force: true });

function read(s) { return JSON.parse(fs.readFileSync(`blueprints/${s}.json`, 'utf8')); }
function mock(w, id) {
  const nodes = w.nodes.map((n) => {
    const same = { id: n.id, name: n.name, position: n.position, ...(n.executeOnce ? { executeOnce: true } : {}), ...(n.alwaysOutputData ? { alwaysOutputData: true } : {}) };
    if (n.type.endsWith('.scheduleTrigger')) return { ...same, type: 'n8n-nodes-base.manualTrigger', typeVersion: 1, parameters: {} };
    if (n.type.endsWith('.httpRequest')) return { ...n, parameters: { ...n.parameters, url: n.parameters.url.replace('https://api.apify.com', base), authentication: 'none' } };
    if (n.type.endsWith('.googleSheets') && !n.parameters.operation) return { ...same, type: 'n8n-nodes-base.httpRequest', typeVersion: 4.2, parameters: { url: `${base}/${n.parameters.sheetName.value}`, options: {} } };
    if (/\.(googleSheets|slack|telegram)$/.test(n.type)) return { ...same, type: 'n8n-nodes-base.noOp', typeVersion: 1, parameters: {} };
    return n;
  });
  return { ...w, id, nodes, ...(w.name.startsWith('SaaS') ? { staticData: { global: fx.saasMemory } } : {}) };
}
function run(id) {
  return new Promise((resolve, reject) => execFile('n8n', ['execute', `--id=${id}`, '--rawOutput'], { env, timeout: 300000, maxBuffer: 1 << 28 }, (e, stdout, stderr) => {
    const text = stdout.slice(stdout.indexOf('{')); try { const d = JSON.parse(text.slice(0, text.lastIndexOf('}') + 1)); if (d.data.resultData.error) throw new Error(JSON.stringify(d.data.resultData.error).slice(0, 1500)); resolve(d.data.resultData.runData); } catch (x) { reject(new Error(`${id}: ${x.message}\n${stdout.slice(0, 1500)}\n${stderr.slice(-1500)}`)); }
  }));
}
