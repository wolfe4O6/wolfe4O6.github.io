// Run after npm run build. Requires Playwright and a Chromium installation.
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const root = path.resolve(__dirname, '../dist');
  const server = http.createServer(async (request, response) => {
    try {
      let pathname = new URL(request.url, 'http://localhost').pathname;
      if (pathname.endsWith('/')) pathname += 'index.html';
      const file = path.resolve(root, '.' + pathname);
      if (!file.startsWith(root + path.sep)) throw new Error('Invalid path');
      const body = await fs.readFile(file);
      response.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : file.endsWith('.css') ? 'text/css' : 'text/html');
      response.end(body);
    } catch { response.writeHead(404); response.end(); }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({headless:true, ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH} : {}), args:['--no-sandbox']});
    const page = await browser.newPage();
    const origin = `http://127.0.0.1:${server.address().port}`;
    const live = 'https://omarchy.tail715766.ts.net:8443';
    let healthy = true, malformed = false, worldId = 'world-1', navigations = 0;
    const health = () => ({ready:true, worldId, maps:{world:{rendered:true}, world_the_nether:{rendered:false}, world_the_end:{rendered:false}}});
    await page.clock.install();
    await page.route('**/minecraft/viewer/**', route => route.fulfill({contentType:'text/html',body:'<p>Saved map fixture</p>'}));
    await page.route(`${live}/**`, route => {
      if (route.request().url().includes('/health.json')) {
        return route.fulfill({status:healthy?200:503, headers:{'Access-Control-Allow-Origin':origin}, json:malformed?{ready:true,maps:{world:{rendered:true}}}:health()});
      }
      navigations++;
      return route.fulfill({contentType:'text/html',body:`<p>Live player fixture: TestPlayer</p><script>addEventListener('hashchange',()=>parent.postMessage({type:'minecraft-map-view',hash:location.hash},${JSON.stringify(origin)}));</script>`});
    });
    await page.goto(origin+'/minecraft/');
    await page.locator('#connection-status').filter({hasText:'Live map'}).waitFor();
    assert.match(await page.locator('#world-map').getAttribute('src'), /^https:\/\/omarchy\.tail715766\.ts\.net:8443/);
    await page.frameLocator('#world-map').getByText('Live player fixture: TestPlayer').waitFor();
    await page.getByRole('button',{name:'Top-down',exact:true}).click();
    assert.match(await page.locator('#world-map').getAttribute('src'), /:flat$/);
    await page.getByRole('tab',{name:'Nether',exact:true}).click();
    assert.equal(await page.locator('#empty').isVisible(),true);
    await page.getByRole('tab',{name:'Overworld',exact:true}).click();
    await page.frameLocator('#world-map').getByText('Live player fixture: TestPlayer').waitFor();
    await page.evaluate(() => window.postMessage({type:'minecraft-map-view',hash:'#world_the_end:0:0:flat'},'*'));
    assert.equal(await page.getByRole('tab',{name:'Overworld',exact:true}).getAttribute('aria-selected'),'true');
    const before = navigations;
    await page.clock.fastForward(30001);
    await page.waitForTimeout(50);
    assert.equal(navigations,before,'Unchanged health must not reset the camera');
    healthy = false;
    await page.clock.fastForward(30001);
    await page.locator('#connection-status').filter({hasText:'players unavailable'}).waitFor();
    assert.match(await page.locator('#world-map').getAttribute('src'), /^\/minecraft\/viewer\//);
    await page.frameLocator('#world-map').getByText('Saved map fixture').waitFor();
    healthy=true; malformed=true;
    await page.clock.fastForward(30001);
    await page.waitForTimeout(50);
    assert.equal(await page.locator('#connection-status').getAttribute('data-live'),'false','Incomplete health must not enable live mode');
    malformed=false;
    await page.clock.fastForward(30001);
    await page.locator('#connection-status').filter({hasText:'Live map'}).waitFor();
    await page.frameLocator('#world-map').getByText('Live player fixture: TestPlayer').waitFor();
    const oldNavigations=navigations;
    worldId='world-2';
    await page.clock.fastForward(30001);
    await page.waitForTimeout(100);
    assert.ok(navigations>oldNavigations,'World change must refresh the live viewer');
    for(const width of [1440,390]) {
      await page.setViewportSize({width,height:900});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,'Toolbar must fit viewport');
    }
    console.log('Passed: live viewer/player fixture, view controls, unmapped dimensions, spoofed messages, stable camera, outage fallback, invalid health, recovery, world changes, desktop/mobile layout.');
  } finally {
    if(browser) await browser.close();
    await new Promise(resolve=>server.close(resolve));
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
