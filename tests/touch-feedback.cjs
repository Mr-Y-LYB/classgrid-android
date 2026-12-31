// Runs inside browser.test.js: real Chromium touch input on the packaged entry
// point; a controlled Android bridge supplies delayed/latest/new/error responses.
const assert=require('node:assert/strict');
module.exports=async function({command,evaluate,wait,appUrl,recordOnly=false}){
  const state=require('../app/src/main/assets/model.js').defaultState();
  const observe=[],issues=[];
  const verify=(ok,msg)=>{if(!ok)issues.push(msg);};
  await command('Page.addScriptToEvaluateOnNewDocument',{source:`
    window.calls=0;window.feedbackWidthReads={toast:0,switch:0};
    const width=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'offsetWidth');
    Object.defineProperty(HTMLElement.prototype,'offsetWidth',{...width,get(){
      if(this.matches('.toast-item'))window.feedbackWidthReads.toast++;
      if(this.matches('#reminder-enabled'))window.feedbackWidthReads.switch++;
      return width.get.call(this);
    }});
    window.Native={loadState(){return ${JSON.stringify(JSON.stringify(state))}},saveState(){return true},
      setTheme(){},haptic(){},syncReminders(){},requestReminderPermission(){},openExactAlarmSettings(){},
      checkForUpdates(){window.calls++;},appVersion(){return '2.8.0'}};
  `});
  await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await command('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
  const media=async(theme,motion='no-preference')=>command('Emulation.setEmulatedMedia',{features:[
    {name:'prefers-color-scheme',value:theme},{name:'prefers-reduced-motion',value:motion}
  ]});
  await media('light');
  const nav=await command('Page.navigate',{url:appUrl});assert.ok(!nav.errorText,nav.errorText);
  for(let n=0;n<60&&!await evaluate("!!document.querySelector('[data-action=settings]')");n++)await wait(100);
  assert.ok(await evaluate("!!document.querySelector('[data-action=settings]')"),await evaluate("location.href+' '+document.body?.innerText?.slice(0,400)"));
  async function tap(sel,cancel=false){
    const pt=await evaluate(`(async()=>{const el=document.querySelector(${JSON.stringify(sel)});if(!el)throw Error('No target: '+${JSON.stringify(sel)});
      el.scrollIntoView({block:'center'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
      const b=el.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2};
    })()`);
    await command('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt]});
    await command('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});
  }
  const checked=(name,val)=>evaluate(`document.querySelector('input[name="${name}"][value="${val}"]').checked`);
  const isTransparent=css=>css==='rgba(0, 0, 0, 0)'||css==='transparent';
  const pixels=str=>(str.match(/[\d.]+/g)||[]).slice(0,3).map(Number);
  const lum=str=>{const a=pixels(str).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});return a[0]*.2126+a[1]*.7152+a[2]*.0722};
  const contrast=(x,y)=>(Math.max(lum(x),lum(y))+.05)/(Math.min(lum(x),lum(y))+.05);
  const colors=()=>evaluate(`(()=>{const root=document.querySelector('#toast .toast-item');const el=root?.querySelector('.toast-card')||root;if(!el)return null;
    const s=getComputedStyle(el);return {bg:s.backgroundColor,fg:s.color,entry:s.animationDuration,stack:getComputedStyle(root).transitionDuration};})()`);
  const btn='[data-action=check-update]';
  await tap('[data-action=settings]');await wait(190);
  for(const [theme,system,motion] of [['light','dark'],['dark','light'],['auto','light','reduce'],['auto','dark','reduce']]){
    await media(system,motion);
    await tap('[data-tab=appearance]');await wait(180);
    const label='.appearance-card label:has(input[value="'+theme+'"])';
    await tap(label);verify(await checked('appearance',theme),'Touch selects '+theme);
    const effective=await evaluate('document.documentElement.dataset.theme');
    verify(effective===(theme==='auto'?system:theme),'Resolved theme '+theme+' '+system);
    const hit=await evaluate(`(()=>{const l=document.querySelector(${JSON.stringify(label)}),i=l.querySelector('input');return [getComputedStyle(l).webkitTapHighlightColor,getComputedStyle(i).webkitTapHighlightColor]})()`);
    verify(hit.every(isTransparent),'Label and radio native highlight '+hit);
    await tap('[data-tab=overview]');await wait(180);
    await tap(btn);
    const pending=await evaluate("document.querySelector('#toast').textContent");
    verify(pending.includes('正在检查更新'),'Manual check acknowledges before delayed bridge callback');
    await tap(btn);
    verify((await evaluate("document.querySelectorAll('#toast .toast-item.is-pending').length"))===1,'Rapid taps share one pending notice');
    await evaluate("window.oldCard=document.querySelector('#toast .toast-item');window.onUpdateCheck({manual:true,available:false})",false);
    const snapshot=await colors();
    verify(snapshot&&((lum(snapshot.bg)>.5)===(effective==='light')),'Toast surface follows '+effective);
    verify(snapshot&&contrast(snapshot.bg,snapshot.fg)>4.5,'Toast text contrast '+effective);
    verify(await evaluate("window.oldCard===document.querySelector('#toast .toast-item')&&!document.querySelector('#toast .is-pending')"),'Result replaces pending in the same card');
    if(motion==='reduce')verify(await evaluate("!document.querySelector('#toast .toast-item')?.getAnimations({subtree:true}).some(a=>a.playState==='running')"),'Reduced-motion result has no animation');
    await tap(btn);await evaluate("window.onUpdateCheck({manual:true,error:'无法连接更新服务'})",false);
    verify(await evaluate("document.querySelector('#toast').textContent.includes('无法连接更新服务')"),'Error still delivered');
    await tap(btn);await evaluate("window.onUpdateCheck({manual:true,available:true,version:'9.9.9',notes:'- 合成测试',size:1234})",false);
    const sheet=await evaluate(`(()=>{const el=document.querySelector('.sheet'),s=getComputedStyle(el);return {bg:s.backgroundColor,fg:s.color,role:el.getAttribute('role'),hidden:el.hidden};})()`);
    verify((lum(sheet.bg)>.5)===(effective==='light')&&contrast(sheet.bg,sheet.fg)>4.5&&sheet.role==='dialog','Available-version sheet theme and accessibility');
    verify(await evaluate("document.querySelector('#toast').children.length===0"),'Pending notice removed before modal');
    await wait(240);await tap('[data-action=close]');await wait(230);
    observe.push({theme,system,motion:motion||'normal',effective,pending,hit,snapshot,sheet});
  }
  await media('light');
  await tap('[data-tab=reminder]');await wait(220);
  const sw='#reminder-enabled',row='label.reminder-switch',seg='.reminder-mode .segmented';
  const before=await evaluate("document.querySelector('#reminder-enabled').checked");
  for(const s of [sw,row,sw,row])await tap(s);
  await tap(sw,true);
  verify(await evaluate("document.querySelector('#reminder-enabled').checked")===before,'Four taps and a cancelled tap preserve checked state');
  verify((await evaluate(`[${JSON.stringify(sw)},${JSON.stringify(row)}].map(s=>getComputedStyle(document.querySelector(s)).webkitTapHighlightColor)`)).every(isTransparent),'Reminder switch + row suppress native touch paint');
  for(const v of ['on','off','on','off'])await tap(seg+' label:has(input[value="'+v+'"])');
  await wait(700);
  verify(await checked('reminder-status','off'),'Fast radio taps settle on the last option');
  const geometry=await evaluate(`(()=>{const g=document.querySelector(${JSON.stringify(seg)}),l=g.querySelector('label:has(input:checked)'),th=g.querySelector('.seg-thumb'),i=l.querySelector('input');
    const a=l.getBoundingClientRect(),b=th.getBoundingClientRect(),r=i.getBoundingClientRect();
    return {delta:Math.max(Math.abs(a.left-b.left),Math.abs(a.right-b.right)),input:[r.width,r.height],labelPaint:getComputedStyle(l).backgroundColor};})()`);
  verify(geometry.delta<1&&isTransparent(geometry.labelPaint),'One aligned selected capsule');
  verify(geometry.input[0]<=1.01&&geometry.input[1]<=1.01,'Hidden radio cannot paint a large settings-row hit target');
  await tap('[data-tab=overview]');await wait(150);await tap('[data-tab=reminder]');await wait(200);
  verify(await checked('reminder-status','off'),'Selection persists when revisiting settings');
  await evaluate("document.querySelector('#reminder-enabled').focus()");
  await command('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  await command('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  await command('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  await command('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  const visible=await evaluate("document.activeElement.matches('input[name=reminder-status]:focus-visible')&&getComputedStyle(document.activeElement.closest('.segmented label')||document.activeElement).outlineStyle!=='none'");
  verify(visible,'Keyboard navigation retains a visible focus ring');
  await command('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37});
  await command('Input.dispatchKeyEvent',{type:'keyUp',key:'ArrowLeft',code:'ArrowLeft',windowsVirtualKeyCode:37});
  verify(await checked('reminder-status','on'),'Arrow key still changes selection');
  const widthReads=await evaluate('window.feedbackWidthReads');
  verify(!widthReads.toast&&!widthReads.switch,'Motion setup does not synchronously flush layout via offsetWidth');
  const info={checks:observe,geometry,focus:visible,calls:await evaluate('window.calls'),widthReads,issues};
  console.log('Touch feedback '+JSON.stringify(info));
  if(!recordOnly)assert.deepEqual(issues,[]);return info;
};
