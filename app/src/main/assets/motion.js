/* ClassGrid · 动效升级（移植自 Lucian UX/UI Prompt，MIT License）
 * Lucian UX/UI Prompt #416 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#416
 * Lucian UX/UI Prompt #435 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#435
 * Lucian UX/UI Prompt #013 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#013
 */
(function(){
  'use strict';
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const instant=()=>reducedMotion.matches||document.documentElement.classList.contains('keyboard-action');

  /* #416 Tabs → 分段选择器：前缘先行、后缘跟进，再弹性归位 */
  function syncSegment(el,animate,force){
    if(!el||!el.isConnected)return;
    if(!animate&&!force&&el.dataset.segReady==='1')return;
    const labels=[...el.children].filter(n=>n.tagName==='LABEL');
    const checked=el.querySelector('input:checked');
    if(!labels.length||!checked)return;
    const idx=labels.findIndex(label=>label.contains(checked));
    if(idx<0)return;
    let thumb=el.querySelector(':scope > .seg-thumb');
    if(!thumb){
      thumb=document.createElement('span');
      thumb.className='seg-thumb';
      thumb.setAttribute('aria-hidden','true');
      el.prepend(thumb);
      el.classList.add('has-seg-thumb');
    }
    const width=el.clientWidth;
    if(!width)return;
    const label=labels[idx];
    const left=label.offsetLeft,right=Math.max(0,width-left-label.offsetWidth);
    const prev=Number(el.dataset.segIdx);
    if(animate&&el.dataset.segReady==='1'&&Number.isInteger(prev)&&prev!==idx&&!instant()){
      const dir=idx>prev?1:-1;
      thumb.style.setProperty('--tl',dir>0?'.62s':'.38s');
      thumb.style.setProperty('--tr',dir>0?'.38s':'.62s');
    }else{
      thumb.style.setProperty('--tl','0s');
      thumb.style.setProperty('--tr','0s');
    }
    thumb.style.setProperty('--l',left+'px');
    thumb.style.setProperty('--r',right+'px');
    el.dataset.segIdx=String(idx);
    el.dataset.segReady='1';
    if(!animate&&!instant()){
      thumb.style.transition='none';void thumb.offsetWidth;thumb.style.transition='';
    }
  }
  function syncSegments(force){document.querySelectorAll('.segmented').forEach(el=>syncSegment(el,false,force));}
  document.addEventListener('change',e=>{
    const input=e.target&&e.target.closest?e.target.closest('.segmented input'):null;
    if(input)syncSegment(input.closest('.segmented'),true);
  });
  let syncFrame=0,layoutFrame=0;
  function scheduleSync(){
    if(syncFrame)return;
    syncFrame=requestAnimationFrame(()=>{syncFrame=0;syncSegments(false);});
  }
  function scheduleLayout(){
    if(layoutFrame)return;
    layoutFrame=requestAnimationFrame(()=>{layoutFrame=0;syncSegments(true);});
  }
  new MutationObserver(scheduleSync).observe(document.documentElement,{childList:true,subtree:true});
  window.addEventListener('resize',scheduleLayout);
  window.addEventListener('load',scheduleLayout);
  syncSegments(true);

  /* #013 Stretchy switch → 提醒开关：旋钮移动时拉伸，到位后回弹 */
  function pulseSwitch(input){
    if(!input||instant())return;
    input.classList.remove('switch-pop-on','switch-pop-off');
    void input.offsetWidth;
    input.classList.add(input.checked?'switch-pop-on':'switch-pop-off');
    clearTimeout(input._cgPopTimer);
    input._cgPopTimer=setTimeout(()=>input.classList.remove('switch-pop-on','switch-pop-off'),340);
  }

  /* #435 Toast notifications → 提示条：弹性上浮、状态图标描线、停留时间条、最多三条叠放 */
  const TOAST_LIFE=2800;
  const toastState={items:[],max:3};
  const OK_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 12.5 4 4 8-9"/></svg>';
  const WARN_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v6"/><path d="M12 17h.01"/></svg>';
  const WARN_PATTERN=/失败|无法|请|错误|不能|最多|应在|无效|不可用|没有|已是最新/;
  function layoutToasts(){
    const live=toastState.items.filter(t=>!t.gone),n=live.length;
    live.forEach((t,k)=>{
      const i=n-1-k;
      t.el.style.setProperty('--y',(-i*11)+'px');
      t.el.style.setProperty('--s',(1-i*.055).toFixed(3));
      t.el.style.setProperty('--o','1');
      t.el.style.zIndex=String(20-i);
    });
  }
  function dismissToast(t){
    if(!t||t.gone)return;
    t.gone=true;clearTimeout(t.timer);
    const el=t.el;
    const done=()=>{
      el.remove();
      const i=toastState.items.indexOf(t);if(i>=0)toastState.items.splice(i,1);
    };
    layoutToasts();
    if(instant()||!el.animate){done();return;}
    el.style.pointerEvents='none';
    const y=el.style.getPropertyValue('--y')||'0px',s=el.style.getPropertyValue('--s')||'1';
    const anim=el.animate([
      {opacity:1,transform:'translate3d(0,'+y+',0) scale('+s+')'},
      {opacity:0,transform:'translate3d(0,calc('+y+' + 14px),0) scale('+(Number(s)*.94)+')'}
    ],{duration:260,easing:'cubic-bezier(.4,0,.6,1)',fill:'forwards'});
    anim.onfinish=done;anim.oncancel=done;
  }
  function toast(message){
    const region=document.getElementById('toast');
    if(!region)return;
    const warning=WARN_PATTERN.test(String(message));
    const el=document.createElement('div');
    el.className='toast-item';
    el.innerHTML='<span class="toast-ic '+(warning?'is-warn':'ok')+'" aria-hidden="true"><i>'+(warning?WARN_ICON:OK_ICON)+'</i></span><span class="toast-msg"></span><span class="toast-progress" aria-hidden="true"><i></i></span>';
    el.querySelector('.toast-msg').textContent=message;
    const t={el,timer:0,gone:false};
    toastState.items.push(t);
    const rm=instant();
    if(!rm){
      el.classList.add('is-in');
      el.style.setProperty('--y','84px');
      el.style.setProperty('--s','.9');
      el.style.setProperty('--o','0');
      el.style.transition='none';
      region.appendChild(el);
      void el.offsetWidth;
      el.style.transition='';
    }else{
      region.appendChild(el);
    }
    layoutToasts();
    const bar=el.querySelector('.toast-progress i');
    if(bar)bar.style.animationDuration=TOAST_LIFE+'ms';
    t.timer=setTimeout(()=>dismissToast(t),TOAST_LIFE);
    const live=toastState.items.filter(x=>!x.gone);
    if(live.length>toastState.max)dismissToast(live[0]);
    return t;
  }

  window.CGMotion={syncSegments,pulseSwitch,toast};
  const region=document.getElementById('toast');
  if(region&&region.textContent.trim()){
    const pending=region.textContent.trim();region.textContent='';region.classList.remove('show');toast(pending);
  }
})();
