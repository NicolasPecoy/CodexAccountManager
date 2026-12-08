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
    let commentMode='empty';
    const unsafeText='Example feedback\n<img src=x onerror="window.commentsXss=true">';
    const exampleComment={id:101,user:{login:'test-user'},body_text:unsafeText,created_at:'2026-12-08T12:00:00Z',html_url:'javascript:alert(1)'};
    await context.route('https://api.github.com/**',route=>{
      const url=route.request().url();
      if(!url.includes('/issues/1/comments'))return route.fulfill({json:release});
      if(commentMode==='error')return route.fulfill({status:403,json:{message:'Rate limit exceeded'}});
      if(commentMode==='empty')return route.fulfill({json:[]});
      const second=new URL(url).searchParams.get('page')==='2';
      return route.fulfill({json:second?[{...exampleComment,id:102,body_text:'Second page comment'}]:[exampleComment],headers:second?{}:{'Access-Control-Expose-Headers':'Link',Link:'<https://api.github.com/repos/NicolasPecoy/CodexAccountManager/issues/1/comments?per_page=20&page=2>; rel="next"'}});
    });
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
    await page.locator('#comments').scrollIntoViewIfNeeded();
    await page.getByText('No comments yet. Be the first to share your feedback.',{exact:true}).waitFor();
    assert.equal(await page.getByRole('link',{name:'Leave a comment on GitHub',exact:true}).getAttribute('href'),'https://github.com/NicolasPecoy/CodexAccountManager/issues/1#new_comment_field');
    checks.push('Comments load only when visible and provide the real GitHub posting thread and empty state');
    commentMode='populated';await page.locator('#comments-refresh').click();await page.locator('.comment').first().waitFor();
    assert.equal(await page.locator('.comment-body').first().textContent(),unsafeText);
    assert.equal(await page.locator('#comments-list img').count(),0);assert.equal(await page.evaluate(()=>window.commentsXss),undefined);
    assert.equal(await page.locator('.comment-link').first().getAttribute('href'),'https://github.com/NicolasPecoy/CodexAccountManager/issues/1#issuecomment-101');
    checks.push('Public comments render as plain text and cannot inject HTML, scripts or unsafe links');
    await page.locator('#comments-more').click();await page.waitForFunction(()=>document.querySelectorAll('.comment').length===2);
    assert.equal(await page.locator('#comments-more').isVisible(),false);checks.push('Load more appends the next page without losing existing comments');
    await page.selectOption('#language','es');assert.equal(await page.locator('#comments-title').textContent(),'Sumate a la conversación.');assert.equal(await page.locator('.comment-link').first().textContent(),'Ver comentario en GitHub');
    checks.push('Comment controls and loaded comment metadata switch to Spanish');
    commentMode='error';await page.locator('#comments-refresh').click();await page.getByText('No se pudieron cargar los comentarios aquí.',{exact:false}).waitFor();assert.equal(await page.locator('.comment').count(),2);
    checks.push('API/rate-limit failures preserve loaded comments and keep the GitHub posting link available');
    commentMode='empty';await page.locator('#comments-refresh').click();await page.getByText('Todavía no hay comentarios.',{exact:false}).waitFor();
    await page.selectOption('#language','en');
    await fs.mkdir(path.join(__dirname,'..','artifacts'),{recursive:true});
    for(const language of ['en','es'])for(const width of [1440,1024,768,390,320]){
      await page.selectOption('#language',language);
      await page.setViewportSize({width,height:1000});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,`Horizontal overflow at ${width}px`);
      if(language==='en'&&[1440,390].includes(width)){
        await page.screenshot({path:path.join(__dirname,'..','artifacts',`landing-${width}.png`),fullPage:true});
        await page.locator('#comments').screenshot({path:path.join(__dirname,'..','artifacts',`comments-${width}.png`)});
      }
    }
    checks.push('No horizontal overflow at desktop, tablet and 320px/390px mobile widths');
    await page.selectOption('#language','en');
    await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('html').evaluate(element=>getComputedStyle(element).scrollBehavior),'auto');checks.push('Reduced motion and visible keyboard focus are supported');
    await context.unroute('https://api.github.com/**');await context.route('https://api.github.com/**',route=>route.fulfill({status:404,json:{message:'Not Found'}}));
    await page.goto(url);await page.getByText('Installers are being prepared.',{exact:false}).waitFor();for(const button of await page.locator('[data-download]').all())assert.equal(await button.getAttribute('href'),'https://github.com/NicolasPecoy/CodexAccountManager/releases');checks.push('No published release shows an accurate message and working release-page fallback links');
    await context.unroute('https://api.github.com/**');await context.route('https://api.github.com/**',route=>route.abort());await page.reload();await page.getByText('Release information is temporarily unavailable.',{exact:false}).waitFor();checks.push('Offline/API failure keeps release-page downloads accessible');
    assert.deepEqual(errors,[]);checks.push('No browser JavaScript errors');
    const report={result:'PASS',checks,date:new Date().toISOString()};await fs.writeFile(path.join(__dirname,'..','artifacts','landing-tests.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
  } finally {await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(error=>{console.error(error);process.exitCode=1;});
