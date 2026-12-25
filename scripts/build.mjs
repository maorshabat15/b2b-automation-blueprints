// Writes blueprints/*.json and the static site in dist/. No dependencies.
//   node scripts/build.mjs [--check]   --check fails when a committed blueprint differs from its source
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAll, CALC, DATALABS, OWNER, SITE } from '../src/blueprints.mjs';
import { ACTORS, GUIDES } from '../src/guides.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'); const DIST = path.join(ROOT, 'dist');
const REPO = 'https://github.com/maorshabat15/b2b-automation-blueprints'; const MCP_REPO = 'https://github.com/maorshabat15/maor-datalabs-mcp';
const UPDATED = '2026-12-25'; const PRICES_CHECKED = '24 December 2026';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/&gt;/g, '>'); const html = (s) => s.replace(/ > /g, ' &gt; ');
const write = (f, s) => { const p = path.join(DIST, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const text = (o) => `${JSON.stringify(o, null, 2)}\n`;

const files = buildAll(); const check = process.argv.includes('--check'); fs.mkdirSync(path.join(ROOT, 'blueprints'), { recursive: true });
for (const [slug, o] of Object.entries(files)) {
  const f = path.join(ROOT, 'blueprints', `${slug}.json`);
  if (check) { if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n') !== text(o)) { console.error(`blueprints/${slug}.json is out of date. Run npm run build.`); process.exit(1); } } else fs.writeFileSync(f, text(o));
}

fs.rmSync(DIST, { recursive: true, force: true }); fs.mkdirSync(DIST, { recursive: true });
const asset = (name) => { const s = fs.readFileSync(path.join(ROOT, 'src', name), 'utf8'); const out = name.replace('.', `.${crypto.createHash('sha256').update(s).digest('hex').slice(0, 10)}.`); write(`assets/${out}`, s); return out; };
const css = asset('site.css'); const js = asset('site.js');
const KEY = fs.readFileSync(path.join(ROOT, 'src/indexnow-key.txt'), 'utf8').trim();

const page = ({ url, title, desc, body, ld, depth, index = true }) => { const up = depth === null ? '/b2b-automation-blueprints/' : '../'.repeat(depth) || './'; return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}">${index ? `<link rel="canonical" href="${url}">` : '<meta name="robots" content="noindex">'}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta name="twitter:card" content="summary">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; script-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'">
<link rel="icon" href="${up}favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="${up}assets/${css}">
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>` : ''}</head>
<body><a class="skip" href="#main">Skip to content</a>
<header class="bar"><a class="brand" href="${up}">B2B Automation Blueprints</a><nav aria-label="Main"><a href="${up}#n8n">n8n</a><a href="${up}#make">Make</a><a href="${up}#mcp">MCP</a><a href="${REPO}">GitHub</a></nav></header>
<main id="main">${body}</main>
<footer><p>Built by <a href="https://apify.com/${OWNER}">Maor Data Labs</a>. Free to use under the <a href="${REPO}/blob/main/LICENSE">MIT license</a>.</p><p>Not affiliated with n8n, Make, Anthropic, Cursor, Shopify, WooCommerce, Apify, Slack, Telegram, Trello or Google. Names belong to their owners.</p></footer>
<script src="${up}assets/${js}" defer></script></body></html>`; };

const mcpText = text(files['claude-desktop-mcp-competitor-pricing']).trim(); const isMcp = (g) => g.slug.includes('-mcp-');
const group = (g) => (g.tool === 'n8n' ? 'n8n' : g.tool === 'Make' ? 'Make' : 'MCP');
const codeBlock = (id, label, code) => `<figure class="code"><figcaption><span>${esc(label)}</span><button type="button" data-copy="${id}">Copy</button></figcaption><pre id="${id}" tabindex="0">${esc(code)}</pre></figure>`;
const actorLink = (a) => `https://apify.com/${OWNER}/${a}`;

const urls = [`${SITE}/`];
for (const g of GUIDES) {
  const url = `${SITE}/guides/${g.slug}/`; urls.push(url); const file = `${g.slug}.json`; const own = text(files[g.slug]).trim(); const mcp = isMcp(g);
  const sampleCode = g.sample.body ? files[g.slug].flow[0].mapper.data : g.sample.code;
  const related = [...GUIDES.filter((o) => o !== g && group(o) !== group(g) && o.actors.some((a) => g.actors.includes(a))), ...GUIDES.filter((o) => o !== g && group(o) === group(g))].slice(0, 4);
  const start = g.tool === 'n8n' ? 'Download the workflow, import it and add your own Apify token.' : g.tool === 'Make' ? 'Download the blueprint, import it and add your own Apify token.' : 'Copy the configuration, add your own Apify token and restart the app.';
  const body = `<p class="crumb"><a href="../../">Blueprints</a> / ${esc(group(g))}</p>
<h1>${esc(g.title)}</h1><p class="lead">${html(g.lead)}</p>
<div class="actions"><a class="btn" href="../../blueprints/${file}" download="${file}">Download .json Blueprint</a><button type="button" class="btn alt" data-copy="mcp-json">Copy MCP Config</button></div>
<p class="hint">${start}</p>
<p class="status" role="status" aria-live="polite"></p>
<section><h2>What it is for</h2>${g.why.map((p) => `<p>${html(p)}</p>`).join('')}</section>
<section><h2>${mcp ? 'What Claude or Cursor can use'.replace('Claude or Cursor', g.tool === 'Cursor' ? 'Cursor' : 'Claude') : 'How it works'}</h2><${mcp ? 'ul' : 'ol'} class="flow">${g.flow.map(([n, d]) => `<li><b>${esc(n)}</b><span>${html(d)}</span></li>`).join('')}</${mcp ? 'ul' : 'ol'}></section>
<section><h2>Set it up</h2><ol class="steps">${g.setup.map(([n, d], i) => `<li id="step-${i + 1}"><h3>${esc(n)}</h3><p>${html(d)}</p></li>`).join('')}</ol></section>
<section>${codeBlock('sample', g.sample.label, sampleCode)}</section>
<section><h2>What it costs</h2><p>${html(g.cost)}</p><div class="scroll"><table><thead><tr><th scope="col">Apify Actor</th><th scope="col">Price per result</th></tr></thead><tbody>${g.actors.map((a) => `<tr><td><a href="${actorLink(a)}">${esc(ACTORS[a].name)}</a></td><td>$${ACTORS[a].price} per ${ACTORS[a].unit}</td></tr>`).join('')}</tbody></table></div>
<p class="fine">Prices checked on ${PRICES_CHECKED}. The Actor's page has the current price, and some Actors add a start fee far below one cent. ${g.tool === 'n8n' ? 'Your n8n hosting is separate.' : g.tool === 'Make' ? 'Make also counts operations: one for the Actor call and more for each item it handles.' : 'Your Claude or Cursor plan is separate.'}</p>
<p>To compare the full monthly cost of n8n, Make and other tools for your volume, use the <a href="${CALC}">B2B automation cost calculator</a>.</p></section>
<section><h2>Good to know</h2><ul>${g.limits.map((l) => `<li>${html(l)}</li>`).join('')}</ul></section>
<section id="mcp-config"><h2>${mcp ? 'The configuration' : 'Ask the same question in Claude or Cursor'}</h2><p>${mcp ? `It runs <a href="${MCP_REPO}">maor-datalabs-mcp</a>, an open-source MCP server with six tools.` : `The same data is available to AI assistants through <a href="${MCP_REPO}">maor-datalabs-mcp</a>, an open-source MCP server. Paste this into the Claude Desktop or Cursor configuration and add your token.`}</p>${codeBlock('mcp-json', 'MCP configuration', mcp ? own : mcpText)}</section>
${mcp ? '' : `<section><h2>The file</h2><details><summary>Show ${esc(file)}</summary>${codeBlock('blueprint', file, own)}</details></section>`}
<section><h2>Prefer finished data?</h2><p>Maor DataLabs sells B2B lists built from official and public sources. ${g.list ? `See the <a href="${g.list[1]}">${esc(g.list[0])}</a>.` : `<a href="${DATALABS}">See the available lists</a>.`}</p></section>
<section><h2>Related blueprints</h2><ul class="cards">${related.map((o) => card(o, '../')).join('')}</ul></section>`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'SoftwareSourceCode', '@id': `${url}#code`, name: g.title, description: g.desc, url, codeRepository: REPO, programmingLanguage: 'JSON', runtimePlatform: g.tool, codeSampleType: mcp ? 'configuration' : 'full solution', license: 'https://opensource.org/license/mit', isAccessibleForFree: true, dateModified: UPDATED, author: { '@type': 'Organization', name: 'Maor Data Labs', url: `https://apify.com/${OWNER}` }, encoding: { '@type': 'MediaObject', contentUrl: `${SITE}/blueprints/${file}`, encodingFormat: 'application/json' } },
    { '@type': 'HowTo', '@id': `${url}#howto`, name: `How to set up: ${g.title}`, description: g.desc, tool: [{ '@type': 'HowToTool', name: g.tool }, { '@type': 'HowToTool', name: 'Apify account' }], step: g.setup.map(([name, d], i) => ({ '@type': 'HowToStep', position: i + 1, name, text: strip(d), url: `${url}#step-${i + 1}` })) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Blueprints', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: g.title, item: url }] },
  ] };
  write(`guides/${g.slug}/index.html`, page({ url, title: g.title, desc: g.desc, body, ld, depth: 2 }));
  write(`blueprints/${file}`, text(files[g.slug]));
}
function card(g, base) { return `<li><a href="${base}${g.slug}/"><b>${esc(g.title)}</b><span>${html(g.lead)}</span></a></li>`; }

const sections = [['n8n', 'n8n workflows', 'Import the file and connect your accounts. All five run in a real n8n in our automated tests before each release, with test data in place of the outside services.'], ['Make', 'Make.com blueprints', 'Small scenarios built only from HTTP modules and iterators. Run each one by hand once before you schedule it.'], ['MCP', 'Claude and Cursor MCP configs', 'Configurations for maor-datalabs-mcp, ready to paste. Ask for prices, catalogs and business details in plain language.']];
const homeDesc = 'Free n8n workflows, Make.com blueprints and Claude and Cursor MCP configs for competitor prices, SaaS pricing and B2B leads. Download the JSON.';
write('index.html', page({ url: `${SITE}/`, title: 'Free n8n, Make and MCP Blueprints for B2B Data', desc: homeDesc, depth: 0,
  body: `<h1>Automation blueprints for B2B data</h1><p class="lead">15 free JSON files for developers and automation agencies: competitor prices, SaaS pricing changes and business leads, for n8n, Make, Claude and Cursor.</p>
<div class="actions"><a class="btn" href="#n8n">Browse blueprints</a><button type="button" class="btn alt" data-copy="mcp-json">Copy MCP Config</button></div><p class="hint">Every file uses your own Apify token. You pay Apify for the results you collect, from $0.002 each.</p><p class="status" role="status" aria-live="polite"></p>
${sections.map(([k, h, p]) => `<section id="${k.toLowerCase()}"><h2>${h}</h2><p>${p}</p><ul class="cards">${GUIDES.filter((g) => group(g) === k).map((g) => card(g, 'guides/')).join('')}</ul></section>`).join('')}
<section><h2>The data behind them</h2><p>The blueprints call five public Apify Actors. Prices were checked on ${PRICES_CHECKED}.</p><div class="scroll"><table><thead><tr><th scope="col">Actor</th><th scope="col">Price per result</th></tr></thead><tbody>${Object.entries(ACTORS).map(([a, v]) => `<tr><td><a href="${actorLink(a)}">${esc(v.name)}</a></td><td>$${v.price} per ${v.unit}</td></tr>`).join('')}</tbody></table></div></section>
<section><h2>Work out the cost first</h2><p>The <a href="${CALC}">B2B automation cost calculator</a> compares monthly tool costs for your volume. If you would rather buy finished lists, see <a href="${DATALABS}">Maor DataLabs</a>.</p></section>
<section id="config"><h2>MCP configuration</h2><p>For Claude Desktop and Cursor on a Mac or Linux. Windows users should take the <a href="guides/claude-desktop-mcp-windows-lead-research/">Windows version</a>.</p>${codeBlock('mcp-json', 'MCP configuration', mcpText)}</section>`,
  ld: { '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'B2B Automation Blueprints', url: `${SITE}/`, description: homeDesc, mainEntity: { '@type': 'ItemList', itemListElement: GUIDES.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.title, url: `${SITE}/guides/${g.slug}/` })) } } }));
write('404.html', page({ url: `${SITE}/404.html`, title: 'Page not found', desc: 'This page does not exist.', depth: null, index: false, body: '<h1>Page not found</h1><p>The address may be old or mistyped. <a href="/b2b-automation-blueprints/">See all blueprints</a>.</p>' }));
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${u}</loc><lastmod>${UPDATED}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`); write(`${KEY}.txt`, KEY); write('.nojekyll', '');
write('favicon.svg', '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0b5d4e"/><path d="M8 10h6v5h4v-3h6v8h-6v-3h-4v5H8z" fill="#fff"/></svg>');
console.log(`${Object.keys(files).length} blueprints, ${urls.length} pages`);
