// Starts the MCP server exactly as each of the five configurations says and asks it for its tools. Makes no Apify call.
//   node scripts/mcp-run.mjs [name part]
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const files = fs.readdirSync('blueprints').filter((f) => f.includes('mcp') && f.includes(process.argv[2] ?? ''));
for (const f of files) {
  const { command, args, env } = JSON.parse(fs.readFileSync(`blueprints/${f}`, 'utf8')).mcpServers['maor-datalabs'];
  if (command === 'cmd' && process.platform !== 'win32') { console.log(`${f}: Windows only, skipped here`); continue; }
  const child = spawn(command, args, { env: { ...process.env, ...env, APIFY_TOKEN: 'test-only' }, shell: process.platform === 'win32' && command !== 'cmd', stdio: ['pipe', 'pipe', 'inherit'] });
  const tools = await new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`${f}: no answer in 3 minutes`)), 180000); let buf = '';
    child.on('exit', (c) => reject(new Error(`${f}: stopped with ${c}`)));
    child.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!line) continue; const m = JSON.parse(line);
      if (m.id === 1) { send({ jsonrpc: '2.0', method: 'notifications/initialized' }); send({ jsonrpc: '2.0', id: 2, method: 'tools/list' }); } if (m.id === 2) { clearTimeout(t); resolve(m.result.tools.map((x) => x.name)); } } });
    const send = (m) => child.stdin.write(`${JSON.stringify(m)}\n`);
    send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'blueprint-check', version: '1.0.0' } } });
  });
  child.removeAllListeners('exit'); child.stdin.end(); assert.equal(tools.length, 6, f); console.log(`${f}: ${tools.length} tools`);
}
