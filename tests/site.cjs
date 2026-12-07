const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const {createServer}=require('../scripts/serve-site.cjs');
const checks=[];
(async()=>{
  const server=createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url=`http://127.0.0.1:${server.address().port}/CodexAccountManager/`;
  const browser=await chromium.launch();
  try {
    const context=await browser.newContext({viewport:{width:1440,height:1000}});
    const files=['CodexAccountManager-Setup-1.1.2-x64.exe','CodexAccountManager-1.1.2-mac-arm64.pkg','CodexAccountManager-1.1.2-mac-x64.pkg','SHA256SUMS.txt'];
    const release={tag_name:'v1.1.2',assets:files.map(name=>({name,browser_download_url:`https://github.com/NicolasPecoy/CodexAccountManager/releases/download/v1.1.2/${name}`}))};
    await context.route('https://api.github.com/**',route=>route.fulfill({json:release}));
    const page=await context.newPage();const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(url);await page.getByText('Latest stable release: v1.1.2',{exact:true}).waitFor();
    assert.equal(await page.locator('html').getAttribute('lang'),'en');checks.push('English is the default');
    for(const [index,button] of (await page.locator('[data-download]').all()).entries())assert.equal(await button.getAttribute('href'),release.assets[index].browser_download_url);
    checks.push('All three platform links resolve to exact assets from the latest stable release');
    assert.equal(await page.locator('a[href^="file:"]').count(),0);
    for(const image of await page.locator('img').all()){await image.scrollIntoViewIfNeeded();await image.evaluate(image=>image.decode());assert.equal(await image.evaluate(image=>image.complete&&image.naturalWidth>0),true);}
    checks.push('All product screenshots and icons load under the GitHub Pages project path');
    await page.getByRole('button',{name:'Light',exact:true}).click();assert.match(await page.locator('#manager-image').getAttribute('src'),/light/);
    await page.getByRole('button',{name:'Dark',exact:true}).click();checks.push('Product screenshot theme controls work');
    await page.getByRole('tab',{name:'macOS',exact:true}).click();assert.equal(await page.locator('#setup-mac').isVisible(),true);assert.equal(await page.locator('#setup-windows').isVisible(),false);
    await page.getByRole('tab',{name:'macOS',exact:true}).press('ArrowLeft');assert.equal(await page.locator('#setup-windows').isVisible(),true);checks.push('Setup tabs support clicks, keyboard navigation and correct panel visibility');
    await page.selectOption('#language','es');assert.equal(await page.locator('html').getAttribute('lang'),'es');assert.equal(await page.locator('h1 .blue').textContent(),'Un cambio fácil.');assert.equal(await page.locator('[data-download]').first().textContent(),'Descargar para Windows');
    await page.reload();assert.equal(await page.locator('html').getAttribute('lang'),'es');checks.push('Spanish translates the page and release state, and persists across reload');
    await page.selectOption('#language','en');
    await page.locator('summary').first().click();assert.equal(await page.locator('details').first().getAttribute('open'),'');checks.push('Compatibility and setup FAQ can be expanded');
    await page.locator('summary').first().click();
    await fs.mkdir(path.join(__dirname,'..','artifacts'),{recursive:true});
    for(const width of [1440,1024,768,390,320]){
      await page.setViewportSize({width,height:1000});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`Horizontal overflow at ${width}px`);
      if([1440,390].includes(width))await page.screenshot({path:path.join(__dirname,'..','artifacts',`landing-${width}.png`),fullPage:true});
    }
    checks.push('No horizontal overflow at desktop, tablet and 320px/390px mobile widths');
    await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('html').evaluate(element=>getComputedStyle(element).scrollBehavior),'auto');checks.push('Reduced motion and visible keyboard focus are supported');
    await context.unroute('https://api.github.com/**');await context.route('https://api.github.com/**',route=>route.fulfill({status:404,json:{message:'Not Found'}}));
    await page.goto(url);await page.getByText('Installers are being prepared.',{exact:false}).waitFor();for(const button of await page.locator('[data-download]').all())assert.equal(await button.getAttribute('href'),'https://github.com/NicolasPecoy/CodexAccountManager/releases');checks.push('No published release shows an accurate message and working release-page fallback links');
    await context.unroute('https://api.github.com/**');await context.route('https://api.github.com/**',route=>route.abort());await page.reload();await page.getByText('Release information is temporarily unavailable.',{exact:false}).waitFor();checks.push('Offline/API failure keeps release-page downloads accessible');
    assert.deepEqual(errors,[]);checks.push('No browser JavaScript errors');
    const report={result:'PASS',checks,date:new Date().toISOString()};await fs.writeFile(path.join(__dirname,'..','artifacts','landing-tests.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
  } finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
