const fs=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
const edge=process.env.CLASSGRID_BROWSER||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const root=path.resolve(__dirname,'..');
const profile=path.join(root,'build',`browser-profile-${process.pid}-${Date.now()}`);
const browser=spawn(edge,['--headless=new','--disable-gpu','--disable-extensions','--disable-sync','--no-first-run','--no-default-browser-check',
  '--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let socket,id=0,pending=new Map(),errors=[];
async function command(method,params={}){
  const key=++id;
  socket.send(JSON.stringify({id:key,method,params}));
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error('Browser time-out: '+method+' '+(params.expression||params.url||'').slice(0,80))),15000);
    pending.set(key,{resolve:result=>{clearTimeout(timer);resolve(result);},reject:error=>{clearTimeout(timer);reject(error);}});
  });
}
async function evaluate(expression,settle=true){
  // User actions wait for a dismissing sheet; dedicated rapid-tap tests bypass this.
  if(settle&&expression.includes('.click()'))await command('Runtime.evaluate',{
    expression:'new Promise(resolve=>{if(document.querySelector(".overlay.closing"))setTimeout(resolve,240);else resolve()})',
    awaitPromise:true
  });
  const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value;}
async function checkCardAlignment(){
  const cards=await evaluate(`Array.from(document.querySelectorAll('.course-card')).map(card=>{
    const slot=Array.from(document.querySelectorAll('.slot')).find(s=>Number(s.style.gridColumn)===Number(card.dataset.day)+1);
    const c=card.getBoundingClientRect(),s=slot.getBoundingClientRect();
    return {day:card.dataset.day,left:c.left-s.left,right:s.right-c.right,width:c.width,slotWidth:s.width};
  })`);
  assert.ok(cards.length>0);
  for(const card of cards)assert.ok(card.left>=1&&card.right>=1&&card.width<=card.slotWidth-2,`Course card misaligned: ${JSON.stringify(card)}`);
}
async function checkIcons(count){
  const icons=await evaluate(`Array.from(document.querySelectorAll('.tile-icon,.schedule-icon,.fab,.nav-icon-wrap')).filter(e=>e.offsetWidth).map(el=>{
    const box=el.getBoundingClientRect(),svg=el.querySelector('svg'),r=svg.getBoundingClientRect();
    return {name:el.dataset.icon||el.className,tile:el.classList.contains('tile-icon'),width:box.width,
      size:el.closest('.table-summary')?46:34,hasShape:svg.getBBox().width>0,
      x:r.left+r.width/2-box.left-box.width/2,y:r.top+r.height/2-box.top-box.height/2};
  })`);
  assert.equal(icons.filter(i=>i.tile).length,count);
  for(const i of icons)assert.ok(i.hasShape&&Math.abs(i.x)<.5&&Math.abs(i.y)<.5&&(!i.tile||i.size===i.width),JSON.stringify(i));
}
async function main(){
  let port;for(let n=0;n<60;n++){
    try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split('\n')[0]);if(port)break;}catch(e){}await wait(200);
  }
  if(!port)throw Error('Edge CDP did not start');
  const pages=await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const page=pages.find(x=>x.type==='page'&&x.url==='about:blank');if(!page)throw Error('No blank test page');
  socket=new WebSocket(page.webSocketDebuggerUrl);
  socket.addEventListener('message',ev=>{
    const msg=JSON.parse(ev.data);
    if(msg.id){const p=pending.get(msg.id);if(p){pending.delete(msg.id);msg.error?p.reject(Error(msg.error.message)):p.resolve(msg.result);}}
    if(msg.method==='Runtime.exceptionThrown'){
      const d=msg.params.exceptionDetails;
      errors.push(`${d.text} @${(d.url||'').split('/').pop()}:${d.lineNumber}:${d.columnNumber} ${(d.exception?.description||'').split('\n')[0]}`);
    }
  });
  await new Promise((resolve,reject)=>{socket.addEventListener('open',resolve,{once:true});socket.addEventListener('error',reject,{once:true});});
  await command('Runtime.enable');await command('Page.enable');await command('Page.bringToFront');
  await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});

  await command('Page.addScriptToEvaluateOnNewDocument',{source:`
    const BrowserDate=Date;
    const fixtureTime=new BrowserDate(2026,11,8,8,20).getTime();
    window.Date=class extends BrowserDate{
      constructor(...args){super(...(args.length?args:[fixtureTime]));}
      static now(){return fixtureTime;}
    };`});
  const appUrl=require('node:url').pathToFileURL(path.join(process.env.CLASSGRID_WEB_ASSETS||path.join(root,'app/src/main/assets'),'index.html')).href;
  const feedback=()=>require('./touch-feedback.cjs')({command,evaluate,wait,appUrl,recordOnly:process.argv.includes('--feedback-probe')});
  if(process.argv.includes('--feedback-only')||process.argv.includes('--feedback-probe')){await feedback();return;}
  const M=require('../app/src/main/assets/model.js'),I=require('../app/src/main/assets/import.js');
  const screenshots=path.join(root,'build','ui-test-shots');
  fs.mkdirSync(screenshots,{recursive:true});
  const click=async selector=>{await evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);await wait(selector==='#theme-switch'?520:230);};
  const back=async()=>{await evaluate('window.onBackRequested()');await wait(230);};
  const shot=async name=>{await wait(250);fs.writeFileSync(path.join(screenshots,name+'.png'),Buffer.from((await command('Page.captureScreenshot',{format:'png'})).data,'base64'));};
  await command('Page.navigate',{url:appUrl});await wait(700);
  const state=M.defaultState(),t=state.tables[0];t.name='大三上课表';t.startDate='2026-12-07';
  t.courses=[['习近平新时代中国特色社会主义思想概论','通明楼234',1,3,'#5269ab'],['电力系统分析基础','应星楼403',2,1,'#287c88'],['现代控制理论','通明楼132',4,3,'#8b67a2'],['电机拖动基础','应星楼106',5,7,'#b76f4b'],['工程实训','工程中心',3,9,'#467e64']].map(([name,room,day,start,color],i)=>({id:'sample-'+i,name,room,teacher:i===1?'李老师':'',color,sessions:[{id:'s-'+i,day,start,end:start+1,weeks:i===1?[1,3,5,7,9,11]:Array.from({length:16},(_,j)=>j+1),room,...(i===1?{rooms:[room,'应星楼405']}:{} )}]}));
  await evaluate('localStorage.setItem("classgrid-state",'+JSON.stringify(JSON.stringify(state))+');location.reload()');await wait(500);
  assert.equal(await evaluate('document.querySelectorAll(".bottom .navbtn").length'),3);
  assert.equal(await evaluate('document.querySelectorAll(".sheet-close").length'),0);
  assert.equal(await evaluate('document.querySelectorAll(".fab").length'),1);
  await checkCardAlignment();
  assert.equal(await evaluate('document.querySelector(".now-line")'),null);
  assert.equal(await evaluate('document.querySelector(".current-course").dataset.day'),'2');
  assert.ok(await evaluate(`(()=>{
    const bottom=el=>el.getBoundingClientRect().bottom;
    const rows=document.querySelectorAll('.period-label');
    const last=document.querySelector('.course-card[data-day="5"]');
    return Math.abs(bottom(rows[7])-bottom(last)-2)<1 &&
      bottom(last)<document.querySelector('.bottom').getBoundingClientRect().top;
  })()`),'The eighth period ends above the navigation bar');
  await shot('v211-home-light');
  const readNav=()=>evaluate(`(()=>{
    const nav=document.querySelector('.bottom'),css=getComputedStyle(nav);
    const pill=document.querySelector('.nav-indicator');
    const active=nav.querySelector('[aria-current=page]');
    const view=document.querySelector('.main-page:not([hidden]) .page-body,.home-content:not([hidden])');
    return {filter:css.backdropFilter,surface:css.backgroundColor,tab:active.dataset.action,
      slide:getComputedStyle(pill).transitionDuration,fade:getComputedStyle(view).animationDuration,
      top:nav.getBoundingClientRect().top};
  })()`);
  const nav=await readNav();
  assert.match(nav.filter,/blur\(10px\)/);
  assert.equal(nav.slide,'0.18s');
  assert.equal(nav.fade,'0.12s');
  const behind=await evaluate(`(()=>{
    const bar=document.querySelector('.bottom').getBoundingClientRect();
    return document.querySelector('.grid-scroll').getBoundingClientRect().bottom>bar.top&&
      [...document.querySelectorAll('.course-card')].some(card=>card.getBoundingClientRect().bottom>bar.top);
  })()`);
  assert.equal(behind,true,'Timetable content can scroll behind the glass');
  await shot('m3-glass-home-light');

  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'},{name:'prefers-reduced-transparency',value:'reduce'}]});
  const solid=await readNav();
  assert.equal(solid.filter,'none');
  assert.notEqual(solid.surface,nav.surface);
  assert.equal(solid.top,nav.top);
  await shot('m3-solid-home-light');
  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'}]});

  // A second destination selected mid-slide takes over without restarting from the first tab.
  await evaluate('document.querySelector(".bottom [data-action=import]").click()');
  assert.equal((await readNav()).tab,'import');
  await evaluate('document.querySelector(".bottom [data-action=settings]").click()');
  assert.equal((await readNav()).tab,'settings');
  await wait(205);
  assert.ok(await evaluate(`(()=>{
    const a=document.querySelector('.nav-indicator').getBoundingClientRect();
    const b=document.querySelector('.navbtn.selected .nav-icon-wrap').getBoundingClientRect();
    return Math.abs(a.left-b.left)<1;
  })()`));
  await click('[data-action=home]');
  const lastRow=await evaluate(`(()=>{
    const area=document.querySelector('.grid-scroll');
    area.scrollTop=area.scrollHeight;
    const end=[...document.querySelectorAll('.slot')].at(-1).getBoundingClientRect().bottom;
    const top=document.querySelector('.bottom').getBoundingClientRect().top;
    area.scrollTop=0;
    return {end,top};
  })()`);
  assert.ok(lastRow.end<=lastRow.top,JSON.stringify(lastRow));
  const lightCard=await evaluate('getComputedStyle(document.querySelector(".course-card")).backgroundColor');
  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'}]});
  await click('[data-action=settings]');await click('[data-tab=appearance]');
  await click('input[name=appearance][value=auto]');
  await click('[data-action=home]');
  assert.equal(await evaluate('document.documentElement.dataset.theme'),'dark');
  assert.notEqual(await evaluate('getComputedStyle(document.querySelector(".course-card")).backgroundColor'),lightCard,'Auto theme repaints course cards');
  await shot('v211-home-dark');
  await shot('m3-glass-home-dark');
  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'}]});
  await wait(250);
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".course-card")).backgroundColor'),lightCard);

  // Capture and inspect the real View Transition at the same point in both directions.
  async function captureReveal(theme,point,anchor){
    const reveal=await evaluate(`new Promise(resolve=>{
      const deadline=performance.now()+800;
      function inspect(){
        const animation=document.getAnimations().find(a=>a.animationName==='themeReveal');
        if(!animation){if(performance.now()<deadline)requestAnimationFrame(inspect);else resolve(null);return;}
        window.testReveal=animation;
        animation.pause();
        animation.currentTime=120;
        requestAnimationFrame(()=>{
          const root=document.documentElement,style=getComputedStyle(root);
          const incoming=getComputedStyle(root,'::view-transition-new(root)');
          const outgoing=getComputedStyle(root,'::view-transition-old(root)');
          const anchor=document.querySelector('.course-card').getBoundingClientRect();
          resolve({theme:root.dataset.theme,x:parseFloat(style.getPropertyValue('--theme-x')),
            y:parseFloat(style.getPropertyValue('--theme-y')),radius:parseFloat(style.getPropertyValue('--theme-radius')),
            width:innerWidth,height:innerHeight,scroll:root.scrollWidth,anchor:[anchor.x,anchor.y],
            duration:incoming.animationDuration,easing:incoming.animationTimingFunction,clip:incoming.clipPath,
            newZ:Number(incoming.zIndex),oldZ:Number(outgoing.zIndex),oldAnimation:outgoing.animationName,
            blend:[incoming.mixBlendMode,outgoing.mixBlendMode],
            move:[incoming.transform,outgoing.transform]});
        });
      }
      inspect();
    })`);
    assert.ok(reveal,'Expected a circular View Transition');
    assert.equal(reveal.theme,theme);
    assert.ok(Math.abs(reveal.x-point.x)<1&&Math.abs(reveal.y-point.y)<1,JSON.stringify(reveal));
    const farthest=Math.max(...[[0,0],[reveal.width,0],[0,reveal.height],[reveal.width,reveal.height]]
      .map(([x,y])=>Math.hypot(x-reveal.x,y-reveal.y)));
    assert.ok(Math.abs(reveal.radius-farthest)<.01);
    assert.equal(reveal.duration,'0.26s');
    assert.equal(reveal.easing,'cubic-bezier(0.2, 0, 0, 1)');
    assert.match(reveal.clip,/^circle\(/);
    assert.ok(reveal.newZ>reveal.oldZ);
    assert.equal(reveal.oldAnimation,'none');
    assert.deepEqual(reveal.blend,['normal','normal']);
    assert.deepEqual(reveal.move,['none','none']);
    assert.deepEqual(reveal.anchor,anchor);
    assert.ok(reveal.scroll<=reveal.width);
    await shot('m3-reveal-to-'+theme);
  }
  const themeStatus=()=>evaluate(`(()=>{
    const root=document.documentElement;
    return {theme:root.dataset.theme,persisted:JSON.parse(localStorage.getItem('classgrid-state')).settings.theme,
      active:root.classList.contains('theme-reveal'),radius:root.style.getPropertyValue('--theme-radius'),
      button:document.querySelector('#theme-switch').getAttribute('aria-label')};
  })()`);
  const finishReveal=async()=>{
    await evaluate('window.testReveal.finish()');
    await wait(140);
    const status=await themeStatus();
    assert.equal(status.active,false);
    assert.equal(status.radius,'');
    assert.equal(status.persisted,status.theme);
    assert.equal(status.button,status.theme==='dark'?'切换到白天模式':'切换到夜间模式');
  };
  const buttonRect=()=>evaluate('document.querySelector("#theme-switch").getBoundingClientRect().toJSON()');
  const anchorAt=()=>evaluate('(()=>{const card=document.querySelector(".course-card").getBoundingClientRect();return [card.x,card.y]})()');
  await command('Emulation.setDeviceMetricsOverride',{width:320,height:844,deviceScaleFactor:1,mobile:true});
  await wait(140);
  const rect=await buttonRect(),clickPoint={x:rect.left+11,y:rect.top+10};
  let anchor=await anchorAt();
  await command('Input.dispatchMouseEvent',{type:'mousePressed',...clickPoint,button:'left',clickCount:1});
  await command('Input.dispatchMouseEvent',{type:'mouseReleased',...clickPoint,button:'left',clickCount:1});
  await captureReveal('dark',clickPoint,anchor);
  await evaluate('document.querySelector("#theme-switch").click();document.querySelector("#theme-switch").click()');
  assert.equal((await themeStatus()).persisted,'dark','Repeated clicks must not change the active transition');
  await finishReveal();
  await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await wait(140);
  const lightRect=await buttonRect(),lightPoint={x:lightRect.x+lightRect.width/2,y:lightRect.y+lightRect.height/2};
  anchor=await anchorAt();
  await command('Input.dispatchMouseEvent',{type:'mousePressed',...lightPoint,button:'left',clickCount:1});
  await command('Input.dispatchMouseEvent',{type:'mouseReleased',...lightPoint,button:'left',clickCount:1});
  await captureReveal('light',lightPoint,anchor);
  await finishReveal();
  assert.equal(await evaluate('document.querySelector("#theme-switch").focus();document.activeElement.id'),'theme-switch');
  await command('Input.dispatchKeyEvent',{type:'keyDown',key:' ',code:'Space',text:' ',windowsVirtualKeyCode:32});
  await command('Input.dispatchKeyEvent',{type:'keyUp',key:' ',code:'Space',windowsVirtualKeyCode:32});
  assert.equal((await themeStatus()).active,false,'Keyboard changes are immediate');
  assert.equal((await themeStatus()).theme,'dark');
  await evaluate('document.querySelector("#theme-switch").blur()');
  await command('Input.dispatchMouseEvent',{type:'mousePressed',...lightPoint,button:'left',clickCount:1});
  await command('Input.dispatchMouseEvent',{type:'mouseReleased',...lightPoint,button:'left',clickCount:1});
  await wait(420);
  assert.equal((await themeStatus()).theme,'light');

  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  assert.equal(await evaluate('document.querySelector("#theme-switch").click();document.documentElement.dataset.theme'),'dark');
  assert.equal((await themeStatus()).active,false);
  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'}]});
  assert.equal(await evaluate(`(()=>{
    Object.defineProperty(document,'startViewTransition',{value:undefined,configurable:true});
    document.querySelector('#theme-switch').click();
    delete document.startViewTransition;
    return document.documentElement.dataset.theme;
  })()`),'light');
  assert.equal((await themeStatus()).active,false);
  assert.equal(await evaluate(`(()=>{
    Object.defineProperty(document,'startViewTransition',{value:()=>{throw Error('Test failure');},configurable:true});
    document.querySelector('#theme-switch').click();
    delete document.startViewTransition;
    return document.documentElement.dataset.theme;
  })()`),'dark');
  assert.equal((await themeStatus()).radius,'');
  await evaluate(`(()=>{
    const start=document.startViewTransition.bind(document);
    Object.defineProperty(document,'startViewTransition',{value:update=>{
      const transition=start(update);
      transition.skipTransition();
      return transition;
    },configurable:true});
    document.querySelector('#theme-switch').click();
    delete document.startViewTransition;
  })()`);
  await wait(180);
  assert.deepEqual(await themeStatus(),{theme:'light',persisted:'light',active:false,radius:'',button:'切换到夜间模式'});
  const weekPoint=await evaluate(`(()=>{const r=document.querySelector('.schedule-week').getBoundingClientRect();return {x:r.x+20,y:r.y+20}})()`);
  await command('Input.dispatchMouseEvent',{type:'mousePressed',...weekPoint,button:'left',buttons:1,clickCount:1});
  await wait(60);
  assert.ok(await evaluate(`!!document.querySelector('.schedule-week.is-pressed')`));
  await command('Input.dispatchMouseEvent',{type:'mouseReleased',...weekPoint,button:'left',buttons:0,clickCount:1});
  assert.deepEqual(await evaluate(`(()=>{
    const button=document.querySelector('.schedule-week'),s=getComputedStyle(button);
    return [button.closest('#app').inert,s.transform,s.opacity,getComputedStyle(button,'::before').content,
      document.querySelector('.is-pressed'),button.getAnimations().length];
  })()`),[true,'none','1','none',null,0],'No active button or ripple from the first frame of a sheet');
  await wait(240);
  assert.equal(await evaluate('document.querySelectorAll(".week-option").length'),t.totalWeeks);
  await click('[data-week="3"]');
  assert.match(await evaluate('document.querySelector(".schedule-week").textContent'),/第 3 周/);
  await click('[data-action=today]');
  await click('[data-action=next]');
  assert.equal(await evaluate('document.querySelector(".current-course")'),null);
  await click('[data-action=today]');
  assert.equal(await evaluate('document.querySelector(".current-course").dataset.day'),'2');
  assert.equal(await evaluate('document.querySelector(".now-line")'),null);
  await click('.course-card:has(.week-badge)');
  assert.match(await evaluate('document.querySelector("#modal-root .muted").textContent'),/第 1、3、5、7、9、11 周/);
  assert.match(await evaluate('document.querySelector(".event-meta").textContent'),/08:00–09:40[\s\S]*应星楼403[\s\S]*应星楼405[\s\S]*李老师/);
  assert.equal(await evaluate('document.querySelector(".event-edit").getAttribute("aria-label")'),'编辑整门课');
  await shot('v211-course-detail');
  const drawer=()=>evaluate(`(()=>{
    const sheet=document.querySelector('.overlay .sheet');
    const transform=getComputedStyle(sheet).transform;
    return {top:sheet.getBoundingClientRect().top,y:transform==='none'?0:new DOMMatrixReadOnly(transform).m42,
      opacity:Number(getComputedStyle(document.querySelector('.sheet-scrim')).opacity)};
  })()`);
  const shown=await drawer();
  const grip=await evaluate(`(()=>{
    const rect=document.querySelector('.sheet-head').getBoundingClientRect();
    return {x:rect.left+110,y:rect.top+15};
  })()`);
  const move=(dy,timestamp)=>command('Input.dispatchMouseEvent',{type:'mouseMoved',x:grip.x,y:grip.y+dy,button:'left',buttons:1,timestamp});
  const press=timestamp=>command('Input.dispatchMouseEvent',{type:'mousePressed',...grip,button:'left',clickCount:1,timestamp});
  const release=(dy,timestamp)=>command('Input.dispatchMouseEvent',{type:'mouseReleased',x:grip.x,y:grip.y+dy,button:'left',clickCount:1,timestamp});
  await press();
  await move(48);
  const pulled=await drawer();
  assert.ok(Math.abs(pulled.top-shown.top-48)<1&&pulled.opacity<shown.opacity,JSON.stringify(pulled));
  await shot('m3-drawer-drag-light');
  await release(48);
  await wait(270);
  assert.deepEqual(await drawer(),shown,'A slow short drag returns both sheet and scrim');

  // Use input timestamps to distinguish a short flick from a slow drag at the same distance.
  const flickTime=Date.now()/1000;
  await press(flickTime);
  await move(44,flickTime+.04);
  await release(44,flickTime+.05);
  assert.ok(await evaluate('!!document.querySelector(".overlay.closing")'));
  assert.equal(await evaluate('document.querySelector(".sheet").getAnimations().find(a=>a.animationName==="sheetOut").effect.getKeyframes()[0].transform'),'matrix(1, 0, 0, 1, 0, 44)');
  await wait(250);
  assert.equal(await evaluate('document.querySelector(".sheet")'),null);

  // Run a real touch gesture and a cancellation on a narrow dark viewport.
  await command('Emulation.setDeviceMetricsOverride',{width:320,height:844,deviceScaleFactor:1,mobile:true});
  await command('Emulation.setTouchEmulationEnabled',{enabled:true});
  await click('#theme-switch');
  await click('.course-card:has(.week-badge)');
  // Wait for the actual first paint and entrance, not a wall-clock delay:
  // an active drawer intentionally measures drags from its animated position.
  await evaluate("new Promise(r=>requestAnimationFrame(r)).then(()=>Promise.all(document.querySelector('.sheet').getAnimations().map(a=>a.finished)))");
  const touch=await evaluate(`(()=>{
    const rect=document.querySelector('.sheet-head').getBoundingClientRect();
    return {x:rect.left+100,y:rect.top+18};
  })()`);
  await command('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch]});
  await command('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:touch.x,y:touch.y+62}]});
  const moved=await drawer();
  assert.ok(Math.abs(moved.y-62)<1&&moved.opacity<1,JSON.stringify(moved));
  await shot('m3-drawer-drag-dark-320');
  await command('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
  await wait(270);
  assert.equal((await drawer()).y,0);
  assert.equal((await drawer()).opacity,1);
  await back();
  const swipe=(type,...points)=>command('Input.dispatchTouchEvent',{type,touchPoints:points});
  const finger={x:243,y:405,id:1},left={...finger,x:101};
  const weekText=()=>evaluate('document.querySelector(".schedule-week strong").textContent');
  const firstWeek=await weekText();
  await swipe('touchStart',finger);await swipe('touchMove',left);await swipe('touchCancel');
  assert.equal(await weekText(),firstWeek);
  const other={x:195,y:470,id:2};
  await swipe('touchStart',finger,other);await swipe('touchMove',left,other);await swipe('touchEnd');
  assert.equal(await weekText(),firstWeek,'Two-finger touches never change weeks');
  await swipe('touchStart',finger);await swipe('touchMove',left);await swipe('touchEnd');
  assert.match(await weekText(),/第 2 周/);
  await swipe('touchStart',left);await swipe('touchMove',finger);await swipe('touchEnd');
  assert.equal(await weekText(),firstWeek);
  assert.equal(await evaluate('document.querySelector(".is-pressed,.overlay")'),null);
  await command('Emulation.setDeviceMetricsOverride',{width:360,height:800,deviceScaleFactor:1,mobile:true});
  await click('[data-action=settings]');await checkIcons(8);
  const periodsPoint=await evaluate(`(()=>{
    const r=document.querySelector('[data-action=periods]').getBoundingClientRect();
    return {x:r.x+r.width/2,y:r.y+r.height/2};
  })()`);
  await swipe('touchStart',periodsPoint);
  assert.ok(await evaluate('!!document.querySelector("[data-action=periods].is-pressed")'));
  await swipe('touchCancel');
  assert.equal(await evaluate('document.querySelector(".is-pressed,.overlay")'),null);
  await swipe('touchStart',periodsPoint);await wait(80);await swipe('touchEnd');
  assert.deepEqual(await evaluate(`(()=>{
    const b=document.querySelector('[data-action=periods]'),s=getComputedStyle(b);
    return [!!document.querySelector('#period-rows'),s.opacity,s.transform,s.boxShadow,b.getAnimations().length,
      document.querySelector('.is-pressed')];
  })()`),[true,'1','none','none',0,null],'No residual press on opening periods by touch');
  await back();await click('[data-action=home]');
  assert.equal(await evaluate('getComputedStyle(document.querySelector("#timetable")).animationName'),'none','Changing tabs must not replay a swipe');
  await command('Emulation.setTouchEmulationEnabled',{enabled:false});
  await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await click('#theme-switch');
  await evaluate('window.homeGrid=document.querySelector("#timetable");window.bottomNav=document.querySelector(".bottom");document.querySelector(".grid-scroll").scrollTop=96');
  await click('[data-action=import]');
  assert.equal(await evaluate('document.querySelector("#page-root").hidden'),false);
  assert.ok(await evaluate('document.querySelector(".home-content").hidden&&getComputedStyle(document.querySelector(".fab")).visibility==="hidden"'));
  assert.equal(await evaluate('document.querySelector(".overlay")'),null);
  assert.deepEqual(await evaluate('Array.from(document.querySelectorAll(".import-page .source-copy strong")).map(x=>x.textContent)'),['沈阳化工大学','选择课表文件']);
  await shot('v211-import-light');
  await checkIcons(3);
  assert.ok(await evaluate('document.querySelector(".template-download").getBoundingClientRect().height>=44'));
  assert.equal(await evaluate('document.querySelector(".template-copy strong").textContent'),'CSV 模板');
  // Only SYUCT portal import remains: no "other school" entry, and no portal-url field anywhere.
  assert.equal(await evaluate('!!document.querySelector("[data-action=other-school]")'),false,'Other-school import entry must be gone');
  await click('[data-action=settings]');await shot('v211-settings-light');
  await checkIcons(8);
  await click('[data-tab=data]');await checkIcons(3);await shot('v270-backup-light');await back();
  assert.ok(await evaluate('document.querySelector(".home-content").hidden&&getComputedStyle(document.querySelector(".fab")).visibility==="hidden"'));
  assert.equal(await evaluate('document.querySelectorAll(".page-actions").length'),0);
  await click('[data-action=home]');
  assert.ok(await evaluate('window.homeGrid===document.querySelector("#timetable")&&window.bottomNav===document.querySelector(".bottom")'));
  assert.equal(await evaluate('document.querySelector(".grid-scroll").scrollTop'),96);
  await evaluate('document.querySelector(".grid-scroll").scrollTop=0');
  await click('[data-action=settings]');
  await click('[data-tab=appearance]');
  // --- Accent colour setting -------------------------------------------------
  const accentChips = await evaluate('document.querySelectorAll(".accent-chip").length');
  assert.ok(accentChips >= 6, 'Expected an accent palette of at least 6 choices, got ' + accentChips);
  assert.equal(await evaluate('document.querySelectorAll(".accent-chip.selected").length'),1,'Exactly one accent is selected');
  const basePrimary = await evaluate('getComputedStyle(document.documentElement).getPropertyValue("--md-sys-color-primary").trim()');
  await click('.accent-chip[data-accent=purple]');
  const accentPrimary = await evaluate('getComputedStyle(document.documentElement).getPropertyValue("--md-sys-color-primary").trim()');
  assert.notEqual(accentPrimary, basePrimary, 'Choosing an accent must change --md-sys-color-primary');
  assert.equal(await evaluate('document.documentElement.dataset.accent'),'purple');
  assert.ok(await evaluate('document.querySelector(".accent-chip[data-accent=purple]").classList.contains("selected")'));
  assert.equal(await evaluate('document.querySelectorAll(".accent-chip.selected").length'),1,'Selection is exclusive');
  assert.equal(await evaluate('JSON.parse(localStorage.getItem("classgrid-state")).settings.accent'),'purple','Accent saves on selection');
  await click('.accent-chip[data-accent=teal]');
  assert.equal(await evaluate('JSON.parse(localStorage.getItem("classgrid-state")).settings.accent'),'teal','Accent persists immediately');
  await command('Page.navigate',{url:appUrl});await wait(800);
  assert.equal(await evaluate('document.documentElement.dataset.accent'),'teal');
  await click('[data-action=settings]');
  await click('[data-tab=appearance]');
  assert.ok(await evaluate('document.querySelector(".accent-chip[data-accent=teal]").classList.contains("selected")'));
  await back();await click('[data-tab=table]');
  await evaluate('{const name=document.querySelector("#setting-name");name.value="实验课表";name.dispatchEvent(new Event("change",{bubbles:true}))}');
  assert.equal(await evaluate('JSON.parse(localStorage.getItem("classgrid-state")).tables[0].name'),'实验课表');
  await evaluate('const weeks=document.querySelector("#setting-weeks");weeks.value="3";weeks.dispatchEvent(new Event("change",{bubbles:true}))');
  assert.equal(await evaluate('document.querySelector("#setting-weeks").value'),String(t.totalWeeks),'Reducing weeks cannot discard existing sessions');
  await back();await click('[data-tab=data]');
  assert.ok(await evaluate('!!document.querySelector("[data-action=backup]")&&!!document.querySelector("[data-action=ics]")'));
  await click('.back-to-settings');await click('[data-action=changelog]');await back();
  assert.equal(await evaluate('!!document.querySelector("#discard-confirm")'),false,'Closing a read-only subpage returns to settings');
  await click('[data-action=import]');
  assert.equal(await evaluate('!!document.querySelector("#discard-confirm")'),false,'Settings persist before leaving');
  await click('[data-action=home]');await click('[data-action=add]');
  for(const width of [320,390,430]){
    await command('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
    const layout=await evaluate('(()=>{const a=document.querySelector("#c-name").getBoundingClientRect(),b=document.querySelector("#color-choice").getBoundingClientRect(),fab=document.querySelector(".fab"),sheet=document.querySelector(".sheet"),body=document.querySelector("#modal-root .sheet-body");return {centers:Math.abs((a.top+a.height/2)-(b.top+b.height/2)),ring:b.width,input:a.height,behindSheet:fab.closest("#app").inert,overflow:body.scrollWidth>body.clientWidth,width:body.clientWidth,topmost:sheet.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))}})()');
    assert.ok(layout.centers<=1&&layout.ring===48&&layout.input===56&&!layout.overflow&&layout.topmost&&layout.behindSheet,JSON.stringify(layout));
    assert.ok(await evaluate(`['start','end'].every(k=>Math.abs(document.querySelector('.s-'+k).getBoundingClientRect().x-document.querySelector('.s-week-'+k).getBoundingClientRect().x)<1)`),'Period and week columns align');
  }
  await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await shot('v211-editor-material-light');
  assert.equal(await evaluate('document.querySelector(".sheet-head .sheet-back").hidden'),true);
  await evaluate('document.querySelector("#c-name").value="双教室课程";document.querySelector(".s-room").value="A106"');
  await click('[data-action=copy-session]');
  assert.equal(await evaluate('document.querySelectorAll(".s-room")[1].value'),'A106');
  await click('.session:last-child [data-action=remove-session]');
  await click('[data-action=add-session]');await evaluate('document.querySelectorAll(".s-room")[1].value="B403";document.querySelectorAll(".s-day")[1].value="7";document.querySelectorAll(".s-start")[1].value="9";document.querySelectorAll(".s-end")[1].value="10"');
  await click('[data-action=color-custom]');await shot('v211-color');
  const alignment=await evaluate('(()=>{const a=document.querySelector("#color-preview").getBoundingClientRect(),b=document.querySelector("#color-hex").getBoundingClientRect();return Math.abs(a.bottom-b.bottom)})()');assert.ok(alignment<1);
  await back();assert.equal(await evaluate('document.querySelector("#c-name").value'),'双教室课程');
  await back();await click('[data-action=keep-editing]');await shot('v211-editor');
  await click('[data-action=save-course]');
  const saved=await evaluate('JSON.parse(localStorage.getItem("classgrid-state")).tables[0].courses.find(c=>c.name==="双教室课程")');
  assert.ok(saved,JSON.stringify(await evaluate('({toast:document.querySelector("#toast").textContent,error:document.querySelector("#course-error")?.textContent,title:document.querySelector(".sheet-head h2")?.textContent,name:document.querySelector("#c-name")?.value})')));assert.deepEqual(saved.sessions.map(s=>s.room),['A106','B403']);
  await click('.course-card[aria-label="双教室课程"]');await click('.event-edit');
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".sheet-scrim")).animationName'),'none','An editor replacing the detail sheet keeps the scrim');
  await evaluate('document.querySelector("#c-name").value="删除前草稿"');
  await click('[data-action=delete-course]');await back();
  assert.equal(await evaluate('document.querySelector("#c-name").value'),'删除前草稿');
  await back();await click('[data-action=discard-changes]');
  // Draft dismissal via the drag header, then retaining the exact DOM inputs.
  await click('[data-action=add]');await evaluate('document.querySelector("#c-name").value="手势草稿"');
  const point=await evaluate('(()=>{const r=document.querySelector(".sheet-head").getBoundingClientRect();return {x:r.x+100,y:r.y+22}})()');
  await command('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});
  await command('Input.dispatchMouseEvent',{type:'mouseMoved',x:point.x,y:point.y+100,button:'left',buttons:1});
  await command('Input.dispatchMouseEvent',{type:'mouseReleased',x:point.x,y:point.y+100,button:'left',clickCount:1});
  assert.ok(await evaluate('!!document.querySelector("#discard-confirm")'));await click('[data-action=keep-editing]');
  assert.equal(await evaluate('document.querySelector("#c-name").value'),'手势草稿');await back();await click('[data-action=discard-changes]');
  await click('[data-action=settings]');await click('[data-tab=reminder]');
  await click('#reminder-enabled');
  assert.equal(await evaluate('JSON.parse(localStorage.getItem("classgrid-state")).settings.remindersEnabled'),true);
  await click('input[name=reminder-status][value=off]');
  assert.equal(await evaluate('JSON.parse(localStorage.getItem("classgrid-state")).settings.reminderStatusBar'),false);
  await evaluate('window.onReminderStatus({notifications:true,exact:true,watchdog:false,battery:true,persistent:false,scheduled:3,nextAt:Date.now()+60000,nextTitle:"电力系统分析基础",lastAt:Date.now()-60000,lastTitle:"大学英语",error:""})');
  await shot('v211-reminder');assert.match(await evaluate('document.querySelector("#permission-status").textContent'),/下次.*电力系统分析基础\n最近发送/);
  await back();await click('[data-action=periods]');
  await evaluate('document.querySelector(".period-row .period-end").value="08:50"');
  await back();assert.ok(await evaluate('!!document.querySelector("#discard-confirm")'));await click('[data-action=keep-editing]');
  await click('[data-action=save-periods]');assert.equal(await evaluate('JSON.parse(localStorage.getItem("classgrid-state")).tables[0].periods[0].end'),'08:50');
  await click('[data-action=changelog]');assert.match(await evaluate('document.querySelector(".changelog-entry strong").textContent'),/^v\d+\.\d+\.\d+$/);await back();
  await click('[data-action=home]');
  await click('#theme-switch');
  await click('[data-action=add]');await shot('v211-editor-material-dark');await back();
  await click('[data-action=import]');await shot('v211-import-dark');await click('[data-action=settings]');await shot('v211-settings-dark');
  for(const label of ['浅色','深色']){
    await click('.page-heading .quick-theme');await wait(300);
    assert.equal(await evaluate('document.querySelector("[data-tab=appearance] small").textContent'),label);
  }
  for(const width of [320,390,430]){
    await command('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
    for(const action of ['home','import','settings']){
      await click('[data-action='+action+']');
      await checkIcons({home:0,import:3,settings:8}[action]);
      if(action==='settings'){
        await click('[data-tab=data]');await checkIcons(3);await back();
      }
      const box=await evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth,nav:document.querySelector(".bottom").getBoundingClientRect().bottom})');
      assert.ok(box.scroll<=box.width&&box.nav<=844,JSON.stringify({width,action,box}));
      const centers=await evaluate('Array.from(document.querySelectorAll(".bottom .navbtn")).map(b=>{const r=b.getBoundingClientRect();return r.left+r.width/2})');
      assert.ok(Math.abs(centers[1]-width/2)<1,'Middle navigation item must be centered');
      assert.ok(Math.abs(centers[0]-(width-centers[2]))<1,'Navigation items must be symmetric');
      if(action==='home'&&width!==390){
        await checkCardAlignment();
        if(width===320){
          const card=await evaluate(`(()=>{
            const title=[...document.querySelectorAll('.course-card strong')].find(el=>el.textContent==='双教室课程');
            const css=getComputedStyle(title);
            return {lines:Math.round(title.scrollHeight/parseFloat(css.lineHeight)),weight:Number(css.fontWeight)};
          })()`);
          assert.ok(card.lines<=3&&card.weight>=600,JSON.stringify(card));
          await shot('m3-timetable-after-320');
        }
        await shot('m3-home-'+width+'px');
      }
    }
  }
  await command('Emulation.setDeviceMetricsOverride',{width:390,height:560,deviceScaleFactor:1,mobile:true});
  await evaluate('document.documentElement.style.fontSize="18px"');
  await evaluate('const area=document.querySelector(".page-body");area.scrollTop=area.scrollHeight');await wait(250);
  assert.ok(await evaluate('document.querySelector(".page-heading").getBoundingClientRect().bottom<120&&document.querySelector(".bottom").getBoundingClientRect().bottom<=560'));
  await evaluate('document.documentElement.style.fontSize=""');await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await click('[data-action=home]');await click('#theme-switch');
  await click('[data-action=add]');
  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".sheet")).animationName'),'none');await back();
  await command('Emulation.setEmulatedMedia',{features:[]});
  // All local control popups use the same Material layer and preserve parent drafts.
  await click('[data-action=add]');
  await click('.s-day + .md-control-trigger');assert.equal(await evaluate('document.querySelectorAll("#control-picker .md-choice").length'),7);
  assert.ok(await evaluate('document.querySelector("#modal-root").inert'));
  await click('#control-picker [data-choice="4"]');assert.equal(await evaluate('document.querySelector(".s-day").value'),'5');
  assert.equal(await evaluate('document.querySelector("#modal-root").inert'),false);
  await click('.s-week-mode + .md-control-trigger');await shot('v211-picker-course-weeks-light');
  await evaluate('window.onBackRequested()');await wait(200);
  assert.ok(await evaluate('!!document.querySelector("#course-form")'));
  await back();await click('[data-action=discard-changes]');
  await click('[data-action=settings]');await click('[data-tab=table]');await click('#setting-date + .md-control-trigger');await shot('v211-picker-date-light');
  assert.deepEqual(await evaluate(`(()=>{
    const dialog=document.querySelector('.md-picker-dialog'),next='[data-picker=next-month]';
    const y=dialog.querySelector(next).getBoundingClientRect().top;
    for(let i=0;i<3;i++){
      dialog.querySelector(next).click();
      if(Math.abs(dialog.querySelector(next).getBoundingClientRect().top-y)>.5)return ['month button moved'];
    }
    dialog.querySelector('button[data-date]:not(:disabled)').click();
    return [dialog===document.querySelector('.md-picker-dialog'),dialog.getAnimations().length,
      dialog.querySelectorAll('[data-date][aria-pressed=true]').length];
  })()`),[true,0,1],'Fast month and date changes keep the same settled dialog');
  await click('[data-picker=months]');assert.equal(await evaluate('document.querySelectorAll(".md-month-grid button").length'),12);
  await click('#control-picker [data-month="10"]');await evaluate('window.onBackRequested()');await wait(200);
  await back();await click('[data-action=periods]');await click('#period-rows .period-start + .md-control-trigger');await shot('v211-picker-time-light');
  await evaluate('document.querySelector("#md-time-hour").value="25"');await click('[data-picker=apply-time]');
  assert.match(await evaluate('document.querySelector("#md-time-error").textContent'),/0–23/);
  await evaluate('document.querySelector("#md-time-hour").value="07";document.querySelector("#md-time-minute").value="55";document.querySelector("#md-time-hour").focus()');
  await command('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  assert.equal(await evaluate('document.activeElement.id'),'md-time-minute');
  await command('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await wait(180);
  assert.equal(await evaluate('document.querySelector("#period-rows .period-start").value'),'07:55');
  await click('[data-action=save-periods]');
  assert.equal(await evaluate('JSON.parse(localStorage.getItem("classgrid-state")).tables.find(t=>t.id===JSON.parse(localStorage.getItem("classgrid-state")).activeId).periods[0].start'),'07:55');
  await click('[data-action=home]');
  await click('[data-action=settings]');await click('[data-tab=appearance]');
  await click('input[name=appearance][value=auto]');
  assert.equal(await evaluate('JSON.parse(localStorage.getItem("classgrid-state")).settings.theme'),'auto');
  await click('[data-action=home]');
  // Exercise the exact extraction script shipped to Android against real DOM/iframe fixtures.
  const extractor=fs.readFileSync(path.join(root,'app/src/main/assets/portal-extract.js'),'utf8');
  const cell='电机拖动基础<br>必修<br>２节／单周（１－１２）<br>李老师<br>应星楼106';
  const html='<table><tr><th>时间</th><th>周一</th><th>礼拜二</th><th>星期三</th></tr><tr><th>第１－２节</th><td rowspan="2">'+cell+'</td><td>高等数学<br>选修<br>2节/周(1-12)<br>王老师<br>B202</td><td>未识别格式</td></tr><tr><th>第3节</th><td></td><td></td></tr></table>';
  await command('Page.navigate',{url:'about:blank'});await wait(100);
  await evaluate('document.body.innerHTML='+JSON.stringify('<iframe id="nested"></iframe><iframe src="https://example.invalid/timetable"></iframe>')+';document.querySelector("#nested").srcdoc='+JSON.stringify(html));await wait(700);
  const payload=JSON.parse(await evaluate(extractor));assert.equal(payload.tables.length,1);
  assert.equal(payload.diagnostics.documents,2);assert.equal(payload.diagnostics.frames.length,1);
  const parsed=I.parsePortal(payload,16);assert.equal(parsed.courses.length,2);
  assert.deepEqual(parsed.courses.find(c=>c.name==='电机拖动基础').sessions[0].weeks,[1,3,5,7,9,11]);
  assert.ok(parsed.issues.some(x=>x.includes('未识别内容')));assert.ok(parsed.issues.some(x=>x.includes('嵌套页面')));
  const currentHtml=fs.readFileSync(path.join(root,'tests/fixtures/syuct-current.html'),'utf8');
  await evaluate('document.body.innerHTML='+JSON.stringify(currentHtml));
  const currentPayload=JSON.parse(await evaluate(extractor)),currentParsed=I.parsePortal(currentPayload,30);
  assert.equal(currentParsed.courses.length,5);
  assert.deepEqual(currentParsed.courses.find(c=>c.name==='电力系统分析基础').sessions[0].weeks,[1,2,3,4,5,6,7,8,9,10,11]);
  assert.equal(currentParsed.courses.find(c=>c.name==='现代控制理论').sessions[0].day,4,'Offscreen Thursday course must be collected');
  assert.equal(currentParsed.courses.find(c=>c.name==='大学英语').sessions[0].room,'B202');
  await evaluate('document.body.innerHTML="<input type=password>"');assert.equal(JSON.parse(await evaluate(extractor)).diagnostics.status,'login');
  await command('Page.navigate',{url:appUrl});await wait(500);await click('[data-action=import]');
  await evaluate('window.onPortalData('+JSON.stringify(currentPayload)+')');await wait(250);
  assert.equal(await evaluate('document.querySelector(".sheet-head h2").textContent'),'核对导入');
  assert.equal(await evaluate('document.querySelectorAll(".preview-item").length'),5);await shot('v211-import-preview');
  await click('#import-week-mode + .md-control-trigger');await shot('v211-picker-import-weeks-light');
  assert.equal(await evaluate('document.querySelector("#import-week-mode").hidden'),true);
  await click('#control-picker [data-choice="2"]');assert.equal(await evaluate('document.querySelector("#import-week-mode").value'),'odd');
  assert.match(await evaluate('document.querySelector("#import-course-preview").textContent'),/1–19 单周/);
  await click('input[name=import-mode][value=append]');
  assert.equal(await evaluate('document.querySelector(".import-term").hidden'),true);
  await click('input[name=import-mode][value=new]');
  assert.equal(await evaluate('document.querySelector(".import-term").hidden'),false);
  await click('#import-week-mode + .md-control-trigger');await click('#control-picker [data-choice="0"]');
  // Theme change while the preview is open tests the popup's independent semantic colors.
  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'dark'}]});
  await wait(260);
  const previewTheme=await evaluate('({theme:document.documentElement.dataset.theme,system:matchMedia("(prefers-color-scheme: dark)").matches,setting:JSON.parse(localStorage.getItem("classgrid-state")).settings.theme})');
  assert.deepEqual(previewTheme,{theme:'dark',system:true,setting:'auto'});
  await click('#import-week-mode + .md-control-trigger');await shot('v211-picker-import-weeks-dark');
  // Pickers are their own surface layer; assert it resolves to an opaque rgb colour
  // rather than pinning one palette value (the palette evolved past v2.1.1).
  assert.match(await evaluate('getComputedStyle(document.querySelector(".md-picker-dialog")).backgroundColor'),/^rgba?\(\d+,\s*\d+,\s*\d+/);
  for(const width of [320,430]){await command('Emulation.setDeviceMetricsOverride',{width,height:640,deviceScaleFactor:1,mobile:true});
    assert.ok(await evaluate('(()=>{const r=document.querySelector(".md-picker-dialog").getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight})()'));
  }
  await evaluate('window.onBackRequested()');await wait(200);await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await command('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:'light'}]});
  await wait(260);
  await click('[data-action=commit-import]');assert.ok(await evaluate('document.querySelectorAll(".course-card").length')>0);
  await checkCardAlignment();
  await evaluate('window.onSystemInsets(24,28,0,0,0)');
  assert.equal(await evaluate('document.querySelector(".shell").getBoundingClientRect().top + parseFloat(getComputedStyle(document.querySelector(".shell")).paddingTop)'),24);
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".bottom")).paddingBottom'),'28px');
  await evaluate('window.onSystemInsets(0,0,0,0,0)');
  const backup=await evaluate('localStorage.getItem("classgrid-state")');
  await evaluate('window.onFileImported({name:"backup.json",text:'+JSON.stringify(backup)+'})');await click('[data-action=restore-backup]');
  assert.deepEqual(JSON.parse(await evaluate('localStorage.getItem("classgrid-state")')),JSON.parse(backup));
  await evaluate('window.onUpdateCheck({available:true,version:"2.1.2",notes:"- 测试公告",size:1040000,url:"https://github.com/Mr-Y-LYB/classgrid-android/releases/download/v2.1.2/ClassGrid-v2.1.2.apk",digest:"sha256:'+ 'a'.repeat(64)+'"})');await wait(250);await shot('v211-update');
  assert.equal(await evaluate('document.querySelectorAll(".sheet-close").length'),0);
  // ---- v2.8.0 motion additions (ported from Lucian UX/UI Prompt) ----
  await click('[data-action=settings]');await click('[data-tab=appearance]');
  const segAligned=await evaluate(`(()=>{const seg=document.querySelector('.appearance-card .segmented'),th=seg.querySelector('.seg-thumb'),lab=seg.querySelector('label:has(input:checked)');if(!th||!lab)return null;const a=th.getBoundingClientRect(),b=lab.getBoundingClientRect();return {dl:Math.abs(a.left-b.left),dw:Math.abs(a.width-b.width),dh:Math.abs(a.height-b.height)}})()`);
  assert.ok(segAligned&&segAligned.dl<1&&segAligned.dw<1&&segAligned.dh<1,JSON.stringify(segAligned));
  await click('input[name=appearance][value=dark]');
  const segMove=await evaluate(`(()=>{const th=document.querySelector('.appearance-card .segmented .seg-thumb');return [th.style.getPropertyValue('--tl'),th.style.getPropertyValue('--tr')]})()`);
  assert.deepEqual(segMove,['.62s','.38s']);
  await wait(700);
  assert.ok(await evaluate(`(()=>{const seg=document.querySelector('.appearance-card .segmented'),th=seg.querySelector('.seg-thumb'),lab=seg.querySelector('label:has(input:checked)');const a=th.getBoundingClientRect(),b=lab.getBoundingClientRect();return Math.abs(a.left-b.left)<1&&Math.abs(a.right-b.right)<1})()`),'Segmented thumb settles on the selected option');
  await click('input[name=appearance][value=light]');await wait(700);
  await click('[data-action=home]');
  await wait(3200);
  await evaluate(`(()=>{['一','二','三','四'].forEach((x,i)=>window.cgToast('动效测试'+x));})()`);
  await wait(420);
  const toastState=await evaluate(`(()=>{const region=document.querySelector('#toast'),items=[...region.querySelectorAll('.toast-item')];return {count:items.length,text:region.textContent,icons:items.filter(i=>i.querySelector('.toast-ic svg')).length,prog:getComputedStyle(items.at(-1).querySelector('.toast-progress i')).animationName,stacked:items.some(i=>parseFloat(i.style.getPropertyValue('--s'))<1)}})()`);
  assert.equal(toastState.count,3,JSON.stringify(toastState));
  assert.equal(toastState.icons,3);assert.equal(toastState.prog,'toast-pb');assert.equal(toastState.stacked,true);
  assert.match(toastState.text,/动效测试四/);assert.doesNotMatch(toastState.text,/动效测试一/);
  await shot('v280-toast-stack');
  await wait(3000);assert.equal(await evaluate('document.querySelectorAll("#toast .toast-item").length'),0);
  await click('[data-action=settings]');await click('[data-tab=reminder]');
  const swOn=await evaluate(`(()=>{const i=document.querySelector('#reminder-enabled');const before=i.checked;i.click();return {before,after:i.checked,cls:i.className}})()`);
  assert.equal(swOn.after,!swOn.before);assert.match(swOn.cls,swOn.after?/switch-pop-on/:/switch-pop-off/);
  await wait(380);assert.doesNotMatch(await evaluate('document.querySelector("#reminder-enabled").className'),/switch-pop/);
  const swOff=await evaluate(`(()=>{const i=document.querySelector('#reminder-enabled');i.click();return {after:i.checked,cls:i.className}})()`);
  assert.equal(swOff.after,swOn.before);assert.match(swOff.cls,swOff.after?/switch-pop-on/:/switch-pop-off/);
  await wait(380);
  await click('[data-action=home]');
  await feedback();
  assert.deepEqual(errors,[]);console.log('ClassGrid Material UI and portal extraction tests passed');
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{if(socket)socket.close();browser.kill();});
