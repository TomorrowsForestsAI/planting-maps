// Run from a clone containing the original public pilot commit.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const http = require('node:http');
const serve = require('./serve.cjs');

const oldPilot = '149caf3ddb7075d1c6246e2a62124432db3e5b2c';
const prefix = '/planting-maps/';

async function run() {
  const names = execFileSync('git', ['ls-tree', '--name-only', oldPilot], {cwd: __dirname, encoding: 'utf8'}).trim().split('\n');
  const oldFiles = new Map();
  for (const name of names.filter(name => /\.(?:m?js|css|html|ttf|webmanifest|pdf|png)$/.test(name))) {
    oldFiles.set(name, execFileSync('git', ['show', oldPilot + ':' + name], {cwd: __dirname, maxBuffer: 16000000}));
  }
  const current = serve();
  let published = false;
  const server = http.createServer((req, res) => {
    if (!req.url.startsWith(prefix)) return res.writeHead(404).end();
    req.url = '/' + req.url.slice(prefix.length);
    if (published) return current.emit('request', req, res);
    const name = req.url.slice(1) || 'index.html';
    const bytes = oldFiles.get(name);
    if (!bytes) return res.writeHead(404).end();
    const types = {js:'text/javascript', mjs:'text/javascript', html:'text/html', css:'text/css'};
    res.writeHead(200, {'Content-Type': types[name.split('.').pop()] || 'application/octet-stream'}).end(bytes);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const home = 'http://127.0.0.1:' + server.address().port + prefix;
  let browser;
  try {
    browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH});
    const context = await browser.newContext({permissions:['geolocation'],geolocation:{latitude:50.75, longitude:-2.35, accuracy:4}});
    const old = await context.newPage();
    await old.goto(home);
    await old.locator('#offline[data-ready=true]').waitFor();
    await old.locator('#demo').click();
    await old.locator('#gps').click();
    await old.locator('.live').waitFor();
    await old.locator('#name').fill('Legacy gate');
    await old.locator('#save').click();
    await old.locator('#pins li').filter({hasText:'Legacy gate'}).waitFor();
    assert.equal(await old.locator('#field-tools').count(), 0);
    const sheetName = await old.locator('#title').innerText();
    published = true;
    const crew = await context.newPage();
    await crew.goto(home + 'crew.html');
    await crew.waitForURL(home);
    await crew.getByText('Close older tabs of this app to finish updating your library.').waitFor();
    await old.close();
    const verifyMap = async () => {
      await crew.getByRole('heading', {name:sheetName, exact:true}).waitFor();
      for (const tool of ['Pin', 'Distance', 'Area', 'Circle', 'Track']) {
        await crew.getByRole('button', {name:tool, exact:true}).waitFor();
      }
      await crew.locator('#pins li').filter({hasText:'Legacy gate'}).waitFor();
      assert.equal(await crew.locator('#pins li').count(), 1);
    };
    await verifyMap();
    await crew.goto(home + 'crew.html');
    await crew.waitForURL(home);
    await verifyMap();
    await context.setOffline(true);
    await crew.goto(home + 'crew.html');
    await crew.waitForURL(home);
    await verifyMap();
    const fresh = await browser.newContext();
    const newUser = await fresh.newPage();
    await newUser.goto(home + 'crew.html');
    await newUser.waitForURL(home);
    await newUser.getByRole('heading', {name:'Library', exact:true}).waitFor();
    await newUser.locator('#offline[data-ready=true]').waitFor();
    console.log('PASS old pin-only pilot to current viewer, existing practice sheet and named pin, second tab, repeat opening, offline reopening and fresh install.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
run().catch(error => {console.error(error); process.exitCode = 1;});
