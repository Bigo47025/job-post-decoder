// Browser test on desktop and phone sizes. Usage: node tests/e2e.cjs [baseUrl]   (SHOTS=dir saves screenshots)
const path = require('path'), fs = require('fs'), http = require('http');
const puppeteer = require('puppeteer-core');
const ROOT = path.join(__dirname, '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

function serve() {
  return new Promise((resolve) => {
    const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
    const s = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
      const f = path.join(ROOT, path.normalize(p));
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
    }).listen(0, '127.0.0.1', () => resolve({ base: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() }));
  });
}

(async () => {
  const srv = process.argv[2] ? { base: process.argv[2], close() {} } : await serve();
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-gpu', '--hide-scrollbars'] });
  for (const [mode, w, h, mobile] of [['desktop', 1280, 800, false], ['phone', 390, 844, true]]) {
    const ctx = await browser.createBrowserContext();
    const p = await ctx.newPage();
    const errs = [], outside = [];
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
    p.on('request', (r) => { if (!r.url().startsWith(srv.base) && !r.url().startsWith('data:')) outside.push(r.url()); });
    await p.setViewport({ width: w, height: h, deviceScaleFactor: process.env.SHOTS ? 2 : 1, isMobile: mobile, hasTouch: mobile });
    const res = await p.goto(srv.base, { waitUntil: 'networkidle0' });
    ok(res.status() === 200, `${mode}: page loads (${res.status()})`);
    ok(await p.$eval('#emptyState', (e) => !e.hidden), `${mode}: empty state shows first`);
    await p.select('#sample', 'analyst');
    await sleep(300);
    ok((await p.$$eval('#reqSplit > div:first-child li', (l) => l.length)) === 5, `${mode}: 5 must-haves`);
    ok((await p.$eval('#tiles', (e) => e.textContent)).includes('$68,000–$82,000'), `${mode}: pay tile`);
    ok((await p.$$eval('#keywords li', (l) => l.length)) >= 8, `${mode}: keywords listed`);
    ok((await p.$$eval('#highlighted mark', (l) => l.length)) > 5, `${mode}: posting highlighted`);
    if (process.env.SHOTS) {
      fs.mkdirSync(process.env.SHOTS, { recursive: true });
      await p.screenshot({ path: path.join(process.env.SHOTS, mode === 'desktop' ? 'decoded.png' : 'mobile-decoded.png') });
    }
    await p.select('#sample', 'sales');
    await sleep(300);
    const flags = await p.$$eval('#flags .flag h4', (l) => l.map((x) => x.textContent));
    ok(flags.length >= 10 && flags.some((f) => /Commission/.test(f)), `${mode}: ${flags.length} things worth a look on the sales sample`);
    if (process.env.SHOTS) {
      await p.evaluate(() => document.querySelector('#flags').closest('.card').scrollIntoView());
      await sleep(200);
      await p.screenshot({ path: path.join(process.env.SHOTS, mode === 'desktop' ? 'flags.png' : 'mobile-flags.png') });
      await p.evaluate(() => scrollTo(0, 0));
    }
    // live update while typing
    await p.click('#clearBtn');
    await p.type('#jobText', 'Line Cook\nRequirements:\n- 2+ years of experience in a busy kitchen\n- ServSafe certification\n- Must be available evenings and weekends\nPay: $17 - $20 per hour', { delay: 0 });
    await p.click('#decodeBtn');
    await sleep(300);
    ok((await p.$eval('#tiles', (e) => e.textContent)).includes('$17–$20'), `${mode}: typed posting decoded`);
    ok((await p.$$eval('.skill', (l) => l.map((x) => x.textContent))).some((t) => t.startsWith('ServSafe')), `${mode}: ServSafe chip`);
    // persists after reload
    await p.reload({ waitUntil: 'networkidle0' });
    ok((await p.$eval('#jobText', (e) => e.value)).startsWith('Line Cook'), `${mode}: text kept after reload`);
    ok(!(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)), `${mode}: no sideways scrolling`);
    ok(outside.length === 0, `${mode}: no outside requests ${outside.join(' ')}`);
    ok(errs.length === 0, `${mode}: no console errors ${errs.join(' | ')}`);
    if (process.env.SHOTS && mode === 'desktop') {
      await p.click('#clearBtn'); await sleep(200);
      await p.screenshot({ path: path.join(process.env.SHOTS, 'empty.png') });
    }
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(fails ? `\n${fails} failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})();
