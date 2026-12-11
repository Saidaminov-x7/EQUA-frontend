// Run with Playwright MCP browser_run_code_unsafe against the local Vite app.
// All backend calls are intercepted; no live data is read or modified.
async (page) => {
  const fs = await import('node:fs/promises');
  const origin = 'http://127.0.0.1:5173';
  const routes = [
    '/', '/login', '/products/new', '/products/edit/fixture', '/products', '/categories',
    '/imports', '/orders', '/reviews', '/finance', '/commerce/promo-codes', '/media',
    '/users', '/users/fixture', '/audit-log', '/knowledge', '/visual-search/audit',
    '/notifications', '/analytics', '/error-logs', '/profile', '/settings/general',
    '/settings/announcements', '/settings/devices', '/settings/staff', '/system/health',
    '/system/security', '/system/integrations', '/not-found-audit',
  ];
  const order = { orderNumber:'QA-001',status:'PENDING',currency:'UZS',subtotal:100,discount:0,deliveryCost:0,totalRevenue:100,contact:{name:'QA'},deliveryAddress:{city:'Test',address:'Test'},items:[],statusHistory:[],shipments:[],delivery:null,createdAt:'2026-01-01T00:00:00Z',updatedAt:'2026-01-01T00:00:00Z' };
  const pagination = { page:1,limit:15,total:0,pages:0 };
  await page.route('**/api/backend/**', async route => {
    const request = route.request();
    const path = new URL(request.url()).pathname.replace('/api/backend','');
    if (path === '/auth/refresh') return route.fulfill({json:{accessToken:'qa-fixture'}});
    if (path === '/auth/me') return route.fulfill({json:{id:'qa-admin',name:'QA Fixture',role:'ADMIN',adminRole:'SUPER_ADMIN'}});
    if (path.endsWith('/dashboard')) return route.fulfill({json:{products:{published:2,pendingReview:1,rejected:0},orders:{total:3},users:{total:4},finance:{revenue:1000,netProfit:700,expenses:300}}});
    if (path.endsWith('/categories')) return route.fulfill({json:[{id:'c1',slug:'fixture',name:{ru:'Категория',uz:'Kategoriya',en:'Category'},active:true,_count:{products:2}},{id:'c2',slug:'fixture-2',name:{ru:'Вторая категория',uz:'Ikkinchi kategoriya',en:'Second category'},active:true,_count:{products:1}}]});
    if (path.endsWith('/products')) return route.fulfill({json:{items:[],pagination}});
    if (path.endsWith('/imports')) return route.fulfill({json:{items:[{id:'fixture-import',originalTitle:'Fixture import',source:'MANUAL',sourceUrl:'https://example.invalid',status:'PENDING_REVIEW',createdAt:'2026-01-01T00:00:00Z',normalizedPayload:{}}],pagination:{...pagination,total:1,pages:1}}});
    if (path.endsWith('/orders')) return route.fulfill({json:[order]});
    if (path.endsWith('/reviews')) return route.fulfill({json:{items:[{id:'fixture-review',product:{slug:'fixture',translations:[]},orderNumber:'QA-001',status:'PENDING',rating:4,title:'Fixture review',comment:'Local QA fixture',customer:{name:'QA'},verifiedPurchase:false,fitFeedback:null,media:[],createdAt:'2026-01-01T00:00:00Z',moderatedAt:null}],pagination:{...pagination,total:1,pages:1}}});
    if (path.endsWith('/admin/users/fixture')) return route.fulfill({json:{id:'fixture',name:'QA Fixture',email:'qa@example.test',phone:'',role:'USER',adminRole:null,verified:true,isBlocked:false,blockedAt:null,blockedReason:null,createdAt:'2026-01-01T00:00:00Z',avatar:null,lastLoginAt:null,updatedAt:'2026-01-01T00:00:00Z'}});
    if (path.endsWith('/staff') || path.endsWith('/integration-diagnostics')) return route.fulfill({json:[]});
    if (path.endsWith('/system/health')) return route.fulfill({json:{status:'HEALTHY',uptimeSeconds:60,backend:{status:'UP',latencyMs:1},database:{status:'UP',latencyMs:1},redis:{status:'UP',latencyMs:1},memory:{rssMb:1,heapUsedMb:1,heapTotalMb:2,heapUsagePercent:50},nodeVersion:'fixture',timestamp:'2026-01-01T00:00:00Z'}});
    return route.fulfill({json:{items:[],data:[],total:0,page:1,limit:20,totalPages:0,meta:{total:0,page:1,limit:20,totalPages:0}}});
  });
  await fs.mkdir('artifacts/card-grid-audit', {recursive:true});
  const results = [];
  const samples = new Set(['/','/categories','/system/health']);
  for (const width of [375,1440]) for (const theme of ['light','dark']) for (const path of routes) {
    await page.setViewportSize({width,height:900});
    await page.addInitScript(value=>localStorage.setItem('lomfini-admin-theme',value),theme);
    await page.goto(`${origin}${path}`,{waitUntil:'domcontentloaded',timeout:10000});
    await page.waitForFunction(() => {
      const text = document.body?.innerText?.trim() ?? '';
      return text.length > 40 && !text.includes('Загружаем панель управления');
    }, {timeout:5000}).catch(()=>{});
    const report = await page.evaluate(() => {
      const visible = element => element.getClientRects().length && getComputedStyle(element).display !== 'none' && getComputedStyle(element).visibility !== 'hidden';
      const cards = [...document.querySelectorAll('main *')].filter(element => visible(element) && typeof element.className === 'string' && element.className.includes('rounded-[var(--radius-card)]'));
      const gridIds = new WeakMap(); let nextGridId = 1;
      const data = cards.map((element,index) => {
        const rect=element.getBoundingClientRect(), style=getComputedStyle(element);
        let grid=element.parentElement;
        while(grid && !['grid','inline-grid'].includes(getComputedStyle(grid).display)) grid=grid.parentElement;
        const gridRect=grid?.getBoundingClientRect();
        if(grid && !gridIds.has(grid)) gridIds.set(grid,nextGridId++);
        const overflowX=style.overflowX;
        const scrollableOverflow=element.scrollWidth>element.clientWidth+1 && ['auto','scroll'].includes(overflowX);
        return {index,tag:element.tagName,top:rect.top,bottom:rect.bottom,left:rect.left,right:rect.right,width:rect.width,height:rect.height,gridId:grid?gridIds.get(grid):null,gridDisplay:grid?getComputedStyle(grid).display:null,gridAlign:grid?getComputedStyle(grid).alignItems:null,gridColumns:grid?getComputedStyle(grid).gridTemplateColumns:null,gridTop:gridRect?.top,gridWidth:gridRect?.width,parentTag:element.parentElement?.tagName,classes:element.className.split(/\\s+/).slice(0,8),text:(element.innerText||'').trim().slice(0,72),overflow:element.scrollWidth>element.clientWidth+1,scrollableOverflow,scrollWidth:element.scrollWidth,clientWidth:element.clientWidth};
      });
      const rows=[];
      for(const card of data){let row=rows.find(r=>r.gridId===card.gridId && card.gridId!==null && Math.abs(r.top-card.top)<=3);if(!row)rows.push(row={gridId:card.gridId,top:card.top,cards:[]});row.cards.push(card);}
      const multiRows=rows.filter(row=>row.cards.length>1).map(row=>({top:row.top,count:row.cards.length,minHeight:Math.min(...row.cards.map(c=>c.height)),maxHeight:Math.max(...row.cards.map(c=>c.height)),heightDelta:Math.max(...row.cards.map(c=>c.height))-Math.min(...row.cards.map(c=>c.height)),cards:row.cards.map(c=>({index:c.index,height:c.height,width:c.width,text:c.text,gridColumns:c.gridColumns,gridAlign:c.gridAlign}))}));
      const main=document.querySelector('main');
      const mainText=(main?.innerText||'').trim();
      const bodyText=(document.body?.innerText||'').trim();
      const routeReady=Boolean(main && mainText.length>20 && !bodyText.includes('Не удалось открыть раздел'));
      return {routeReady,mainText:mainText.slice(0,120),cards:data.length,rows:multiRows,cardOverflow:data.filter(card=>card.overflow&&!card.scrollableOverflow).map(({index,text,scrollWidth,clientWidth,left,right})=>({index,text,scrollWidth,clientWidth,left,right})),intentionalScrollCards:data.filter(card=>card.scrollableOverflow).map(({index,text,scrollWidth,clientWidth})=>({index,text,scrollWidth,clientWidth})),horizontalOverflow:document.documentElement.scrollWidth>innerWidth,cardBounds:data.map(({left,right,top,bottom,index})=>({index,left,right,top,bottom})).filter(b=>b.left < -1 || b.right > innerWidth+1)};
    });
    const status = report.cardOverflow.length || report.horizontalOverflow || report.cardBounds.length ? 'FAIL' : !report.routeReady ? 'NOT_TESTED' : report.cards ? 'TESTED' : 'NO_CARDS';
    results.push({path,width,theme,status,...report});
    if((samples.has(path) && (width===375 || width===1440)) || status==='FAIL') await page.screenshot({path:`artifacts/card-grid-audit/${path==='/'?'dashboard':path.slice(1).replaceAll('/','-')}-${width}-${theme}${status==='FAIL'?'-fail':''}.png`,fullPage:true}).catch(()=>{});
  }
  const summary={routeCount:routes.length,stateCount:results.length,testedStates:results.filter(r=>r.status==='TESTED').length,noCardStates:results.filter(r=>r.status==='NO_CARDS').length,notTestedStates:results.filter(r=>r.status==='NOT_TESTED').length,failures:results.filter(r=>r.status==='FAIL'),rowHeightVariances:results.filter(r=>r.rows.some(row=>row.heightDelta>3)).map(r=>({path:r.path,width:r.width,theme:r.theme,rows:r.rows.filter(row=>row.heightDelta>3)})),results};
  await fs.writeFile('artifacts/card-grid-audit/results.json',JSON.stringify(summary,null,2));
  const md=['# Card grid geometry audit','',`Routes: ${summary.routeCount}; route/theme/viewport states: ${summary.stateCount}; Card-rendered TESTED states: ${summary.testedStates}; NO_CARDS states: ${summary.noCardStates}; NOT_TESTED states: ${summary.notTestedStates}.`,'','Geometry rule: compare cards only within a common nearest CSS grid ancestor and with top edges within 3 CSS px. Height variance is recorded, not treated as a defect by itself, because cards may contain intentionally different content. Horizontal overflow is excluded from defects only when the Card itself has computed overflow-x auto/scroll (intentional scroll area).','', '| Route | Viewport | Theme | Status | Cards | Same-grid-row height variance |','|---|---:|---|---|---:|---|',...results.map(r=>`| ${r.path} | ${r.width} | ${r.theme} | ${r.status} | ${r.cards} | ${r.rows.filter(row=>row.heightDelta>3).map(row=>`${row.heightDelta.toFixed(1)}px (${row.count} cards)`).join(', ')||'—'} |`),'','## Findings','',summary.failures.length?summary.failures.map(f=>`- FAIL ${f.path} ${f.width}px ${f.theme}: card overflow=${f.cardOverflow.length}, viewport overflow=${f.horizontalOverflow}, out-of-viewport cards=${f.cardBounds.length}; details: ${JSON.stringify(f.cardOverflow)}`).join('\n'):'- No unintentional card or viewport overflow detected in observed Card states.','- `NO_CARDS` means the route loaded but rendered no shared Card primitive in the local fixture. Login and not-found are not counted as grid passes.','- `NOT_TESTED` means authenticated main content did not load or an error boundary was shown.','- Same-grid-row differences are reported with labels/dimensions; nested cards in separate grids are not compared.',''];
  await fs.writeFile('artifacts/card-grid-audit/QA_REPORT.md',md.join('\n'));
  return {routeCount:summary.routeCount,stateCount:summary.stateCount,testedStates:summary.testedStates,noCardStates:summary.noCardStates,notTestedStates:summary.notTestedStates,failures:summary.failures.length,rowHeightVarianceCases:summary.rowHeightVariances.length,artifacts:'artifacts/card-grid-audit'};
};
