(function(){
  'use strict';
  const M=window.CGModel,I=window.CGImport;
  const $=s=>document.querySelector(s);
  const native=window.Native||null;
  const days=['一','二','三','四','五','六','日'];
  const icons={
    home:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    add:'<path d="M12 4v16M4 12h16"/>',
    import:'<path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v3h16v-3"/>',
    settings:'<path d="M4 7h8m4 0h4M4 17h4m4 0h8"/><circle cx="14" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>'
  };
  const navIcon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
  // M3 navigation bar：选中项换成实心图标。两套图标叠在同一指示器里，由 CSS 按 .selected 切换。
  const iconsOn={
    home:'<path d="M3 3h7.5v7.5H3zM13.5 3H21v7.5h-7.5zM3 13.5h7.5V21H3zM13.5 13.5H21V21h-7.5z"/>',
    import:'<path d="M11 3h2v9.1l3.05-3.05 1.42 1.42L12 16l-5.47-5.53 1.42-1.42L11 12.1z"/><path d="M4.5 16.5h15V21h-15z"/>',
    settings:'<path d="M3.5 6.5h17v1h-17zM3.5 16.5h17v1h-17z"/><circle cx="14" cy="7" r="2.5"/><circle cx="10" cy="17" r="2.5"/>'
  };
  const navGlyph=(name,filled)=>`<svg viewBox="0 0 24 24" aria-hidden="true" class="nav-icon-${filled?'on':'off'}" fill="${filled?'currentColor':'none'}" stroke="currentColor" stroke-width="${filled?1.1:1.8}" stroke-linecap="round" stroke-linejoin="round">${filled?iconsOn[name]:icons[name]}</svg>`;
  const navItem=(name,label)=>`<span class="nav-icon-wrap">${navGlyph(name,false)}${navGlyph(name,true)}</span><span>${label}</span>`;
  const panelIcons={
    timetable:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h3m4-3h2"/>',
    alarm:'<circle cx="12" cy="12.5" r="7.5"/><path d="M12 9v3.5l3 2M5.5 3 2.5 6M18.5 3l3 3M7 18.5 5 21m12-2.5 2 2.5"/>',
    data:'<path d="M4 8h16v12H4zM7 4h10v4m-7 5 2 2 2-2"/>',
    app:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 10v6m0-9v.5"/>',
    school:'<path d="M3 10 12 4l9 6v10H3V10Zm3 3h12m-9 0v7m6-7v7"/>',
    file:'<path d="M6 3h8l4 4v14H6zM14 3v5h4M9 13h6m-6 4h6"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    update:'<path d="M20 7v5h-5M4 17v-5h5M5 9a8 8 0 0 1 13-2l2 5M4 12l2 5a8 8 0 0 0 13-2"/>',
    message:'<path d="M4 5h16v12H8l-4 3zM8 10h8m-8 3h5"/>',
    pin:'<path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
    person:'<circle cx="12" cy="7" r="3"/><path d="M5 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/>',
    edit:'<path d="m4 16 11-11 4 4L8 20H4v-4Zm9-9 4 4"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    image:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-4 3 2 4-5 5 6"/>',
    palette:'<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.9 1.8-1.9 0-.6-.3-1.1-.6-1.5-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H16a5 5 0 0 0 5-5c0-3.9-4-7.5-9-7.5Z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7.2" r="1.2"/><circle cx="15" cy="8" r="1.2"/>'
  };
  const panelIcon=name=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${panelIcons[name]}</svg>`;
  const themeIcon=dark=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${dark?'<path d="M20.5 14.1A8.5 8.5 0 0 1 9.9 3.5 8.5 8.5 0 1 0 20.5 14.1Z"/>':'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'}</svg>`;
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // 这两个值只在界面展示用，读不到也不能让整个脚本中断（否则就是白屏）
  let appVersion='2.8.1',androidVersion='';
  try{if(native&&typeof native.appVersion==='function')appVersion=native.appVersion()||appVersion;}catch(e){}
  try{if(native&&typeof native.androidVersion==='function')androidVersion=native.androidVersion()||'';}catch(e){}
  let page='home',settingsTab='overview',dirtyTarget=null,dirtyInitial='',pendingLeave=null;
  const draftBaselines=new WeakMap();
  const darkQuery=window.matchMedia('(prefers-color-scheme: dark)');
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const instantAction=()=>reducedMotion.matches||document.documentElement.classList.contains('keyboard-action');
  darkQuery.addEventListener('change',()=>{
    if(state.settings.theme==='auto')applyTheme();
  });
  let lastRenderedTable=null,followedWeek=null,fittedGrid=null;
  let state,week=1,eventsById=new Map(),markersById=new Map(),selectedEvent=null,selectedMarker=null,pendingImport=null,pendingUpdate=null,reminderStatus={notifications:false,exact:false,alarmClock:false,watchdog:false,battery:true,persistent:true,scheduled:0,nextAt:0,error:''};
  try{state=M.validateState(JSON.parse(native?native.loadState():localStorage.getItem('classgrid-state')||'null'));}
  catch(e){state=M.defaultState();}
  let table=M.activeTable(state);week=Math.max(1,Math.min(table.totalWeeks,M.weekOf(table,M.todayDate())));

  function toast(message,options){
    if(window.CGMotion)return window.CGMotion.toast(message,options);
    const el=$('#toast');el.textContent=message;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),2800);
  }
  window.cgToast=toast;
  function releaseItems(notes){
    const clean=line=>line.replace(/^[-*•]\s*/, '').replace(/\[([^\]]+)\]\([^)]*\)/g,'$1')
      .replace(/[`*_]/g,'').trim();
    const lines=String(notes||'').split(/\r?\n/).map(x=>x.trim()).filter(x=>x&&!/^#{1,6}\s/.test(x)&&!/^APK SHA-?256/i.test(x)&&x!=='更新说明');
    const bullets=lines.filter(x=>/^[-*•]\s/.test(x)).map(clean);
    const items=bullets.length?bullets:lines.flatMap(x=>clean(x).split(/[；;]/).map(y=>y.trim()).filter(Boolean));
    return (items.length?items:['新版本已发布']).slice(0,6).map(x=>x.slice(0,140));
  }
  function changelogHtml(){
    const entries=String(window.CG_CHANGELOG||'').split(/^##\s+/m).slice(1).map(section=>{
      const lines=section.split(/\r?\n/),head=lines.shift().trim();
      const match=/^v(\d+\.\d+\.\d+)\s*·\s*(\d{4}-\d{2}-\d{2})$/.exec(head);
      return match?{version:match[1],date:match[2],items:lines.map(x=>x.trim()).filter(x=>x.startsWith('- ')).map(x=>x.slice(2))}:null;
    }).filter(Boolean);
    return entries.length?entries.map(entry=>`<section class="changelog-entry"><div class="listrow"><div><strong>v${esc(entry.version)}</strong><small>${esc(entry.date)}</small></div></div><ul class="update-list">${entry.items.map(item=>`<li>${esc(item)}</li>`).join('')}</ul></section>`).join(''):
      '<p class="muted">更新说明暂不可用</p>';
  }
  // 实际生效的明暗：auto 跟随系统，其余按用户选择
  function isDark(){
    const t=state.settings.theme;
    return t==='dark'||(t==='auto'&&darkQuery.matches);
  }
  // 把选定强调色写进 :root 的自定义属性。M3 的角色名保持原样，
  // 只是 primary 这一组换掉，surface / outline 等中性色继续用 material.css 的。
  function applyAccent(){
    const root=document.documentElement;
    const p=M.accentPalette(state.settings.accent);
    const set=isDark()?p.dark:p.light;
    root.style.setProperty('--md-sys-color-primary',set.primary);
    root.style.setProperty('--md-sys-color-on-primary',set.onPrimary);
    root.style.setProperty('--md-sys-color-primary-container',set.container);
    root.style.setProperty('--md-sys-color-on-primary-container',set.onContainer);
    root.style.setProperty('--md-sys-color-secondary',set.secondary);
    root.style.setProperty('--md-sys-color-secondary-container',set.secondaryContainer);
    root.style.setProperty('--md-sys-color-surface-tint',set.primary);
    root.dataset.accent=p.id;
  }
  const appearanceLabel=()=>({auto:'跟随系统',light:'浅色',dark:'深色'})[state.settings.theme];
  function applyTheme(){
    const dark=isDark();
    const root=document.documentElement;
    // Capture the new snapshot with its final colors instead of interpolating individual components.
    root.classList.add('theme-commit');
    root.dataset.theme=dark?'dark':'light';
    applyAccent();
    $('meta[name="theme-color"]').content=getComputedStyle(root).getPropertyValue('--md-sys-color-surface').trim();
    document.querySelectorAll('[data-action="theme"]').forEach(syncThemeButton);
    const appearance=$('.settings-page [data-tab="appearance"] small');
    if(appearance)appearance.textContent=appearanceLabel();
    native?.setTheme(dark);
    if($('#table-background'))applyBackground(table);
    document.querySelectorAll('.course-card[data-color]').forEach(paintCourse);
    document.querySelectorAll('.accent-chip').forEach(chip=>{
      const palette=M.accentPalette(chip.dataset.accent);
      const tone=dark?palette.dark:palette.light;
      chip.style.setProperty('--swatch-primary',tone.primary);
      chip.style.setProperty('--swatch-container',tone.container);
    });
    void root.offsetWidth;
    root.classList.remove('theme-commit');
  }

  let themeTransition=null;
  function revealTheme(button,event){
    if(typeof document.startViewTransition!=='function'||instantAction()){
      applyTheme();
      return;
    }
    const root=document.documentElement;
    const bounds=button.getBoundingClientRect();
    const x=event.detail===0?bounds.left+bounds.width/2:event.clientX;
    const y=event.detail===0?bounds.top+bounds.height/2:event.clientY;
    const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
    const properties={'--theme-x':x,'--theme-y':y,'--theme-radius':radius};
    for(const [key,value] of Object.entries(properties))root.style.setProperty(key,value+'px');
    root.classList.add('theme-reveal');
    const cleanup=()=>{
      root.classList.remove('theme-reveal');
      for(const key of Object.keys(properties))root.style.removeProperty(key);
      themeTransition=null;
    };
    try{
      themeTransition=document.startViewTransition(applyTheme);
    }catch(error){
      cleanup();
      applyTheme();
      return;
    }
    // Skipping rejects ready, but still runs the update callback.
    themeTransition.ready.catch(()=>{});
    themeTransition.updateCallbackDone.catch(()=>{});
    themeTransition.finished.then(cleanup,()=>{
      cleanup();
      applyTheme();
    });
  }
  function save(syncReminders=true){
    try{
      M.validateState(state);const json=JSON.stringify(state);
      if(native){if(!native.saveState(json))throw Error('保存失败');if(syncReminders)native.syncReminders(JSON.stringify(M.reminderPayload(state)));}
      else localStorage.setItem('classgrid-state',json);
      return true;
    }catch(e){toast('保存失败：'+e.message);return false;}
  }
  function dateLabel(date){const d=new Date(date+'T12:00:00');return `${d.getMonth()+1}/${d.getDate()}`;}
  function currentWeek(){table=M.activeTable(state);return Math.max(1,Math.min(table.totalWeeks,M.weekOf(table,M.todayDate())));}
  const haptic=kind=>native?.haptic(kind);
  function iconPath(path){
    return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
  }
  function syncThemeButton(button){
    const dark=isDark();
    button.innerHTML=themeIcon(!dark);
    button.setAttribute('aria-label',dark?'切换到白天模式':'切换到夜间模式');
    button.title=dark?'白天模式':'夜间模式';
  }
  const chevron=iconPath('<path d="m9 6 6 6-6 6"/>');
  function initShell(){
    $('#app').innerHTML=`<main class="shell" data-page="home">
      <section class="home-content" aria-label="课表">
        <header class="schedule-bar">
          <div class="page-intro">
            <div class="heading-copy"><div class="page-caption" id="current-date"></div>
              <div class="title-line"><h1>课表</h1>
                <button class="schedule-title" data-action="manage" aria-haspopup="dialog">
                  <span class="table-name"></span>${iconPath('<path d="m7 10 5 5 5-5"/>')}
                </button>
              </div>
            </div>
            <button id="theme-switch" class="schedule-icon quick-theme" data-action="theme" aria-label="切换主题"></button>
            <button class="fab" data-action="add" aria-label="添加课程">${navIcon('add')}</button>
          </div>
          <div class="schedule-actions">
            <button class="schedule-icon" data-action="prev" aria-label="上一周">${iconPath('<path d="m15 6-6 6 6 6"/>')}</button>
            <button class="schedule-week" data-action="week" aria-haspopup="dialog"></button>
            <button class="schedule-icon" data-action="next" aria-label="下一周">${chevron}</button>
            <button class="schedule-today" data-action="today" aria-label="回到本周">本周</button>
          </div>
        </header>
        <div class="weekday-row"></div>
        <div class="grid-scroll"><div class="timetable" id="timetable"></div></div>
      </section>
      <section id="page-root" class="main-page" hidden></section>
      <nav class="bottom" aria-label="主导航">
        <button class="navbtn" data-action="home">${navItem('home','课表')}</button>
        <button class="navbtn" data-action="import">${navItem('import','导入')}</button>
        <button class="navbtn" data-action="settings">${navItem('settings','设置')}</button>
      </nav>
    </main>`;
    const scroller=$('.grid-scroll');
    scroller.addEventListener('scroll',()=>$('.home-content').classList.toggle('scrolled',scroller.scrollTop>0),{passive:true});
    let touch=null;
    scroller.addEventListener('touchstart',e=>{
      touch=e.touches.length===1?e.touches[0]:null;
    },{passive:true});
    scroller.addEventListener('touchmove',e=>{
      if(!touch)return;
      const finger=e.touches[0],dx=finger.clientX-touch.clientX,dy=finger.clientY-touch.clientY;
      if(e.touches.length!==1||(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)))touch=null;
    },{passive:true});
    scroller.addEventListener('touchcancel',()=>{touch=null;},{passive:true});
    scroller.addEventListener('touchend',e=>{
      if(!touch||e.changedTouches[0].identifier!==touch.identifier)return;
      const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
      touch=null;
      if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.35)changeWeek(week+(dx<0?1:-1));
    },{passive:true});
  }
  function changeWeek(next){
    if(next<1||next>table.totalWeeks||next===week)return;
    haptic('tick');
    const direction=next>week?'week-next':'week-prev';
    week=next;
    renderSchedule();
    fitVisibleCards();
    $('#timetable').classList.add(direction);
    updateCurrentTime(true);
  }
  function render(){
    renderSchedule();
    showPage();
  }
  function renderSchedule(){
    table=M.activeTable(state);if(!table){state=M.defaultState();table=M.activeTable(state);save();}
    week=Math.max(1,Math.min(table.totalWeeks,week));
    if(lastRenderedTable!==table.id){
      $('.grid-scroll').scrollTop=0;
      followedWeek=null;
    }
    const today=M.todayDate();
    const dates=days.map((_,i)=>M.dateFor(table,week,i+1));
    const occurrences=M.occurrences(table,week),markers=M.changeMarkers(table,week),conflicts=M.conflicts(occurrences);
    eventsById=new Map(occurrences.map(x=>[x.id,x]));
    markersById=new Map(markers.map(x=>[x.id,x]));
    $('.table-name').textContent=table.name;
    $('.schedule-title').title=table.name;
    const date=new Date();
    $('#current-date').dataset.date=today;
    $('#current-date').textContent=`${date.getMonth()+1}月${date.getDate()}日  星期${days[(date.getDay()+6)%7]}`;
    $('.schedule-week').innerHTML=`<strong>第 ${week} 周</strong><small>${dateLabel(dates[0])} – ${dateLabel(dates[6])}</small>`;
    $('[data-action=prev]').disabled=week===1;
    $('[data-action=next]').disabled=week===table.totalWeeks;
    $('[data-action=today]').disabled=week===currentWeek();
    $('.weekday-row').innerHTML=`<span class="month-label">${Number(dates[0].slice(5,7))}月</span>${days.map((d,i)=>
      `<div class="day ${dates[i]===today?'today':''}" aria-label="${dates[i]} 周${d}"${dates[i]===today?' aria-current="date"':''}><b>周${d}</b><span>${Number(dates[i].slice(-2))}</span></div>`).join('')}`;
    const grid=$('#timetable');
    grid.innerHTML=`<img class="timetable-background" id="table-background" alt="" hidden><div class="timetable-background-veil" id="table-background-veil" hidden></div>${table.periods.map((p,n)=>
      `<div class="period-label" style="grid-row:${n+1};grid-column:1"><b>${n+1}</b><small>${esc(p.start)}</small><small class="period-end">${esc(p.end)}</small></div>`+
      days.map((_,i)=>`<div class="slot${dates[i]===today?' todaycol':''}${n===4||n===8?' period-break':''}" style="grid-row:${n+1};grid-column:${i+2}"></div>`).join('')).join('')}
      ${occurrences.length||markers.length?'':`<div class="empty-tip"><span class="empty-title">本周暂无课程</span><span class="empty-sub">点「＋」添加课程，或从底部「导入」获取课表</span></div>`}`;
    fittedGrid=null;
    grid.classList.remove('week-next','week-prev');
    positionCards(occurrences,markers,conflicts);
    applyBackground(table);
    lastRenderedTable=table.id;
  }
  const minutesOf=value=>Number(value.slice(0,2))*60+Number(value.slice(3));
  function updateCurrentTime(follow=false){
    const now=new Date(),today=M.todayDate();
    if($('#current-date').dataset.date!==today){renderSchedule();fitVisibleCards();}
    const minute=now.getHours()*60+now.getMinutes();
    const key=table.id+':'+week+':'+today;
    if(follow&&followedWeek!==key&&M.weekOf(table,today)===week){
      followedWeek=key;
      const period=table.periods.findIndex(p=>minute<minutesOf(p.end));
      if(period>0){
        const scroll=$('.grid-scroll'),top=scroll.querySelectorAll('.period-label')[period].offsetTop;
        if(top>scroll.scrollTop+scroll.clientHeight*.78)
          scroll.scrollTo({top:Math.max(0,top-scroll.clientHeight*.42),behavior:instantAction()?'instant':'smooth'});
      }
    }
    $('#timetable').querySelectorAll('.course-card[data-color]').forEach(card=>{
      const event=eventsById.get(card.dataset.id);
      card.classList.toggle('current-course',event.date===today&&table.periods.slice(event.start-1,event.end)
        .some(p=>minute>=minutesOf(p.start)&&minute<minutesOf(p.end)));
    });
  }
  function fitVisibleCards(){
    if(page!=='home')return;
    const scroll=$('.grid-scroll'),width=scroll.clientWidth,height=scroll.clientHeight;
    if(!width||!height||(fittedGrid?.width===width&&fittedGrid.height===height))return;
    fittedGrid={width,height};
    fitCardText();
  }
  function gridOffset(fraction,inset){
    return `calc(${fraction*100}% + var(--grid-axis) * ${1-fraction} + var(--grid-gutter) * ${1-2*fraction} + ${inset}px)`;
  }
  function gridWidth(fraction,insets){
    return `calc(${fraction*100}% - (var(--grid-axis) + 2 * var(--grid-gutter)) * ${fraction} - ${insets}px)`;
  }
  function paintCourse(button){
    const tone=courseTone(button.dataset.color);
    button.style.setProperty('--card-bg',tone.bg);
    button.style.setProperty('--card-fg',tone.fg);
  }
  function applyBackground(t,fade=Number(t.backgroundFade??35)){
    const scroll=$('.grid-scroll'),image=$('#table-background'),veil=$('#table-background-veil');
    if(!scroll||!image||!veil)return;
    const active=!!t.background;
    scroll.classList.toggle('has-background',active);
    image.hidden=veil.hidden=!active;
    if(active){if(image.src!==t.background)image.src=t.background;veil.style.backgroundColor=isDark()?`rgba(9,18,28,${Math.min(.65,fade/100+.18)})`:`rgba(255,255,255,${fade/100})`;}
    else image.removeAttribute('src');
  }
  function applyBackgroundPreview(t,fade=Number(t.backgroundFade??35)){
    const preview=$('#background-preview'),image=$('#background-preview-image'),veil=$('#background-preview-veil');
    if(!preview||!image||!veil)return;
    const active=!!t.background;
    preview.classList.toggle('has-background',active);
    image.hidden=veil.hidden=!active;
    if(active){if(image.src!==t.background)image.src=t.background;veil.style.backgroundColor=`rgba(255,255,255,${fade/100})`;}
    else image.removeAttribute('src');
  }
  function positionCards(events,markers,conflicts){
    const grid=$('#timetable');if(!grid)return;
    const entries=[...events,...markers];
    for(const entry of entries){
      const overlapping=entries.filter(x=>x.day===entry.day&&x.start<=entry.end&&entry.start<=x.end);
      const count=overlapping.length,index=overlapping.findIndex(x=>x.id===entry.id);
      const marker=!!entry.exceptionId;
      const button=document.createElement('button');button.className='course-card'+(marker?' change-marker':'')+(conflicts.has(entry.id)?' conflict':'')+(entry.moved?' moved':'');
      if(!marker){button.dataset.color=entry.color;paintCourse(button);}
      else button.style.setProperty('--course-color',entry.color);
      button.style.gridRow=`${entry.start} / ${entry.end+1}`;
      // Use the grid width in CSS so cards stay inside their day column during a viewport change.
      const start=(entry.day-1+index/count)/7;
      const span=1/(7*count);
      button.style.left=gridOffset(start,2);
      button.style.width=gridWidth(span,4);
      button.dataset.day=String(entry.day);
      button.dataset.action=marker?'marker':'detail';button.dataset.id=entry.id;
      const session=marker||entry.moved?null:table.courses.find(c=>c.id===entry.courseId)?.sessions.find(s=>s.id===entry.sessionId);
      const pattern=session?M.weekPattern(session.weeks).mode:'custom';
      const badge=pattern==='odd'?'单周':pattern==='even'?'双周':'';
      button.setAttribute('aria-label',marker?`${entry.name}，${entry.type==='cancel'?'本次停课':`已调至${entry.targetDate}第${entry.targetStart}至${entry.targetEnd}节`}`:
        `${entry.name}${badge?'，'+badge:''}`);
      // 同一节课可能有多个教室：卡片显示第一个，其余用「+N」标记，详情里全部列出。
      const rooms=M.roomList(entry.room,entry.rooms);
      const roomName=esc(rooms[0]||'').replace(/(\d{2,4})$/,'<span class="room-number">$1</span>');
      const roomMarkup=rooms.length>1?`${roomName}<em class="room-more">+${rooms.length-1}</em>`:roomName;
      button.innerHTML=marker?`<strong>${esc(entry.name)}</strong><span>${entry.type==='cancel'?'本次停课':`已调至<br>${esc(dateLabel(entry.targetDate))} ${entry.targetStart}-${entry.targetEnd}节`}</span>`:
        `<strong>${esc(entry.name)}</strong><span class="course-room">${roomMarkup}</span>${badge?`<em class="week-badge">${badge}</em>`:''}`;
      grid.appendChild(button);
    }
  }
  // 保留用户设置的原色，仅调整课表上的亮度，让白色小字在浅底色上也能读清。
  function courseTone(hex){
    const hsv=hexToHsv(hex);
    let bg=hex;
    while(M.contrastText(bg)!=='#fff'){
      hsv.v-=.03;
      bg=hsvToHex(hsv);
    }
    if(isDark())bg=hsvToHex({...hsv,v:hsv.v*.85});
    return {bg,fg:'#fff'};
  }
  // 同一轮先写所有字号，再一起读高度，避免每张卡片都强制浏览器重新排版。
  function fitCardText(){
    const gap=3;
    let pending=Array.from($('#timetable').querySelectorAll('.course-card'),card=>{
      const style=getComputedStyle(card);
      const width=card.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight);
      const height=card.clientHeight;
      const preferred=Math.min(13,Math.max(11,Math.floor((width-.5)/3)));
      return {title:card.querySelector('strong'),room:card.querySelector('span'),badge:card.querySelector('.week-badge'),
        height,space:height-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom),preferred,size:preferred,hideBadge:false};
    });
    for(const {title,room,badge} of pending){
      title.style.display='block';
      title.style.webkitLineClamp='none';
      room.hidden=false;
      room.style.maxHeight='';
      if(badge)badge.style.display='';
    }
    const crowded=[];
    while(pending.length){
      for(const item of pending){
        const {title,room,size,badge}=item;
        const roomSize=Math.max(9,Math.min(10,size-2));
        item.titleLine=Math.round(size*1.25);
        item.roomLine=Math.round(roomSize*1.3);
        title.style.fontSize=size+'px';
        title.style.lineHeight=item.titleLine+'px';
        room.style.fontSize=roomSize+'px';
        room.style.lineHeight=item.roomLine+'px';
        room.style.marginTop='0';
        room.style.marginBottom=badge&&!item.hideBadge?'19px':'0';
        if(item.hideBadge)badge.style.display='none';
      }
      pending=pending.filter(item=>{
        const available=Math.max(24,item.space-(item.badge&&!item.hideBadge?19:0));
        const roomHeight=item.room.scrollHeight;
        if(item.title.scrollHeight+gap+roomHeight<=available+.5)return false;
        if(item.size>9){item.size--;return true;}
        // 单节课优先显示课名和教室，多节课保留单双周标记。
        if(item.badge&&!item.hideBadge&&item.height<120){
          item.hideBadge=true;
          item.size=item.preferred;
          return true;
        }
        crowded.push({...item,available,roomHeight});
        return false;
      });
    }
    for(const {room,title,roomLine,titleLine,available,roomHeight} of crowded){
      let limit=Math.min(roomHeight,roomLine*3);
      if(available-gap-limit<2*titleLine)limit=Math.min(roomHeight,roomLine*2);
      const lines=Math.floor((available-gap-limit)/titleLine);
      room.style.maxHeight=limit+'px';
      room.hidden=lines<1;
      title.style.display='-webkit-box';
      title.style.webkitBoxOrient='vertical';
      title.style.webkitLineClamp=String(lines>0?lines:Math.max(1,Math.floor(available/titleLine)));
    }
  }
  function fingerprint(root){
    if(!root)return '';
    return JSON.stringify([...root.querySelectorAll('input,select,textarea')].filter(x=>!x.closest('#color-picker')&&x.id!=='background-fade').map(x=>[x.id||x.className,x.type==='checkbox'||x.type==='radio'?x.checked:x.value]))+'|'+(root.querySelector('#color-choice')?.dataset.color||'');
  }
  // 填充式输入框：值为空时 label 居中显示，有值或聚焦时浮到顶部（M3 filled field 规范）
  function syncFieldState(field){
    const control=field.querySelector('input,select,textarea');
    if(!control)return;
    const empty=control.tagName!=='SELECT'&&!control.placeholder&&!control.value.trim()&&!field.contains(document.activeElement);
    field.classList.toggle('is-empty',empty);
  }
  document.addEventListener('focusin',e=>e.target.closest('.field')?.classList.remove('is-empty'));
  document.addEventListener('focusout',e=>{
    const field=e.target.closest('#course-form .field');
    if(field)syncFieldState(field);
  });
  function watchDraft(root){dirtyTarget=root;dirtyInitial=fingerprint(root);draftBaselines.set(root,dirtyInitial);queueMicrotask(()=>{if(dirtyTarget===root){dirtyInitial=fingerprint(root);draftBaselines.set(root,dirtyInitial);}});}
  function isDirty(){const sheet=$('#modal-root .sheet');return !!sheet&&draftBaselines.has(sheet)&&fingerprint(sheet)!==draftBaselines.get(sheet);}
  function confirmChange(title,message,accept,cancel,after){
    if($('#discard-confirm'))return;
    pendingLeave=after;
    const dialog=document.createElement('div');
    dialog.id='discard-confirm';dialog.className='confirm-overlay';
    dialog.innerHTML=`<section class="discard-dialog" role="alertdialog" aria-modal="true" aria-labelledby="discard-title" aria-describedby="discard-message">
      <h2 id="discard-title">${esc(title)}</h2><p id="discard-message">${esc(message)}</p>
      <div class="row"><button class="md-dialog-button" data-action="keep-editing">${cancel}</button>
      <button class="md-dialog-button destructive" data-action="discard-changes">${accept}</button></div></section>`;
    document.body.appendChild(dialog);
    $('#modal-root').inert=true;
    dialog.querySelector('button').focus({preventScroll:true});
  }
  function leave(after){
    if(!isDirty()){after();return;}
    confirmChange('放弃更改？','未保存的内容将丢失。','放弃更改','继续编辑',after);
  }
  function navigation(to){
    if(page===to&&!$('#modal-root').firstElementChild){
      if(to==='settings'&&settingsTab!=='overview')selectSettingsTab('overview');
      return;
    }
    leave(()=>{
      close();
      if(page===to)return;
      haptic('tap');
      settingsTab='overview';
      page=to;dirtyTarget=null;showPage();
    });
  }
  function showPage(){
    const shell=$('.shell'),home=page==='home',root=$('#page-root');
    shell.dataset.page=page;
    if(!home)$('#timetable').classList.remove('week-next','week-prev');
    $('.home-content').hidden=!home;
    $('.fab').tabIndex=home?0:-1;
    root.hidden=home;
    if(page==='import'&&root.dataset.page!==page)openImport();
    if(page==='settings')openSettings();
    document.querySelectorAll('.bottom .navbtn').forEach(button=>{
      const active=button.dataset.action===page;
      button.classList.toggle('selected',active);
      if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
    });
    moveNavIndicator();
    if(home){root.replaceChildren();delete root.dataset.page;fitVisibleCards();updateCurrentTime(true);}
  }
  function moveNavIndicator(){
    const nav=$('.bottom'),wrap=nav.querySelector('.navbtn.selected .nav-icon-wrap');
    let indicator=nav.querySelector('.nav-indicator');
    if(!indicator){
      indicator=document.createElement('span');
      indicator.className='nav-indicator';
      indicator.setAttribute('aria-hidden','true');
      nav.prepend(indicator);
    }
    const navBox=nav.getBoundingClientRect(),wrapBox=wrap.getBoundingClientRect();
    indicator.style.width=wrapBox.width+'px';
    indicator.style.height=wrapBox.height+'px';
    indicator.style.transform=`translate(${wrapBox.left-navBox.left}px,${wrapBox.top-navBox.top}px)`;
  }
  function pagePanel(title,body){
    const root=$('#page-root');
    root.dataset.page=page;
    const subpage=page==='settings'&&settingsTab!=='overview';
    const heading=subpage
      ?`<button class="schedule-icon back-to-settings" data-action="settings-tab" data-tab="overview" aria-label="返回设置">${iconPath('<path d="M20 12H4m7-7-7 7 7 7"/>')}</button><h1>${esc(title)}</h1>`
      :`<div class="heading-copy"><div class="page-caption">ClassGrid</div><h1>${esc(title)}</h1></div>
        <button class="schedule-icon quick-theme" data-action="theme"></button>`;
    root.innerHTML=`<div class="sheet-body page-body"><header class="page-heading page-intro${subpage?' subpage':''}">${heading}</header>${body}</div>`;
    if(!subpage)syncThemeButton(root.querySelector('.quick-theme'));
    const scroller=root.firstElementChild;
    scroller.addEventListener('scroll',()=>scroller.classList.toggle('scrolled',scroller.scrollTop>12),{passive:true});
  }
  function modal(title,body,actions='',heading=''){
    const replacing=!!$('#modal-root .overlay');
    $('#toast').classList.remove('show');document.body.classList.add('dialog-open');
    $('#app').inert=true;
    $('#modal-root').innerHTML=`<div class="overlay" data-action="close-overlay"><div class="sheet-scrim" aria-hidden="true"></div><section class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sheet-head"><span class="sheet-handle" aria-hidden="true"></span>${heading||`<h2>${esc(title)}</h2>`}<button class="iconbtn sheet-back" data-action="color-cancel" aria-label="返回课程编辑" hidden>‹</button></div>
      <div class="sheet-body">${body}</div>${actions?`<div class="sheet-actions">${actions}</div>`:''}</section></div>`;
    const overlay=$('#modal-root .overlay');
    if(replacing)overlay.classList.add('replacing');
    const sheet=overlay.querySelector('.sheet'),scrim=overlay.querySelector('.sheet-scrim');
    const head=sheet.querySelector('.sheet-head'),content=sheet.querySelector('.sheet-body');
    const controls='button,input,textarea,select,a,#color-field,#color-hue';
    let drag=null;

    const finish=(e,cancelled=false)=>{
      if(drag?.id!==e.pointerId)return;
      const flick=drag.distance>24&&drag.velocity>.6&&e.timeStamp-drag.lastTime<90;
      const dismiss=drag.tracking&&!cancelled&&(drag.distance>65||flick);
      const tracking=drag.tracking;
      drag=null;
      if(!tracking)return;
      if(dismiss)requestDismiss();
      if(overlay.classList.contains('closing'))return;
      overlay.classList.remove('dragging');
      sheet.style.transform='';
      scrim.style.opacity='';
    };

    for(const area of [head,content]){
      area.addEventListener('pointerdown',e=>{
        if(!e.isPrimary||drag||e.button!==0||e.target.closest(controls)||(area===content&&content.scrollTop>0))return;
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,lastY:e.clientY,lastTime:e.timeStamp,
          distance:0,velocity:0,offset:0,tracking:false};
        if(area===head)area.setPointerCapture(e.pointerId);
      });
      area.addEventListener('pointermove',e=>{
        if(drag?.id!==e.pointerId)return;
        const dy=e.clientY-drag.y,dx=e.clientX-drag.x;
        if(!drag.tracking){
          if(Math.max(Math.abs(dx),Math.abs(dy))<8)return;
          if(Math.abs(dx)>Math.abs(dy)||(area===content&&(dy<0||content.scrollTop>0))){drag=null;return;}
          const transform=getComputedStyle(sheet).transform;
          drag.origin=transform==='none'?0:new DOMMatrixReadOnly(transform).m42;
          drag.scrimOrigin=Number(getComputedStyle(scrim).opacity);
          drag.height=sheet.offsetHeight;
          drag.tracking=true;
          area.setPointerCapture(e.pointerId);
          overlay.classList.add('dragging');
          sheet.style.animation='none';
          scrim.style.animation='none';
        }
        e.preventDefault();
        drag.distance=dy;
        const offset=drag.origin+dy;
        drag.offset=offset<0?-Math.min(10,Math.sqrt(-offset)):offset;
        const elapsed=e.timeStamp-drag.lastTime;
        drag.velocity=(e.clientY-drag.lastY)/Math.max(1,elapsed);
        drag.lastY=e.clientY;
        drag.lastTime=e.timeStamp;
        sheet.style.transform=`translateY(${drag.offset}px)`;
        const scrimOpacity=drag.scrimOrigin-(drag.offset-drag.origin)/drag.height;
        scrim.style.opacity=String(Math.max(0,Math.min(1,scrimOpacity)));
      },{passive:false});
      area.addEventListener('pointerup',e=>finish(e));
      area.addEventListener('pointercancel',e=>finish(e,true));
      area.addEventListener('lostpointercapture',e=>finish(e,true));
      if(area===content){
        area.addEventListener('touchmove',e=>{
          if(!drag||e.touches.length!==1)return;
          const finger=e.touches[0],dy=finger.clientY-drag.y,dx=finger.clientX-drag.x;
          if(drag.tracking||(dy>8&&dy>Math.abs(dx)))e.preventDefault();
        },{passive:false});
      }
    }
    sheet.querySelectorAll('.field input,.field textarea').forEach(input=>{
      if(!input.hasAttribute('aria-label'))input.setAttribute('aria-label',input.closest('.field').querySelector('label').textContent);
    });
    watchDraft(sheet);sheet.querySelectorAll('.field').forEach(syncFieldState);
  }
  function requestDismiss(){
    if($('#color-picker')&&!$('#color-picker').hidden){closeColorPicker();return;}
    leave(()=>{close();dirtyTarget=null;});
  }
  function close(){
    const root=$('#modal-root'),overlay=root.firstElementChild;
    if(!overlay||overlay.classList.contains('closing'))return;
    const sheet=overlay.querySelector('.sheet'),scrim=overlay.querySelector('.sheet-scrim');
    const transform=getComputedStyle(sheet).transform;
    sheet.style.setProperty('--dismiss-start',transform==='none'?'translateY(0)':transform);
    scrim.style.setProperty('--scrim-start',getComputedStyle(scrim).opacity);
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
    overlay.classList.remove('dragging');
    overlay.classList.add('closing');
    sheet.style.animation='';
    sheet.style.transform='';
    scrim.style.animation='';
    scrim.style.opacity='';
    const remove=()=>{
      if(root.firstElementChild===overlay){
        root.innerHTML='';
        document.body.classList.remove('dialog-open');
        $('#app').inert=false;
      }
    };
    if(document.hidden||instantAction())remove();
    else{
      const exit=sheet.getAnimations().find(a=>a.animationName==='sheetOut');
      if(exit)exit.finished.then(remove,remove);else remove();
    }
  }
  window.onBackRequested=()=>{
    if($('#discard-confirm')){handleAction('keep-editing');return true;}
    if($('#modal-root').firstElementChild){requestDismiss();return true;}
    if(page==='settings'&&settingsTab!=='overview'){selectSettingsTab('overview');return true;}
    if(page!=='home'){navigation('home');return true;}return false;
  };
  function field(label,input){return `<div class="field"><label>${label}</label>${input}</div>`;}
  function openWeek(){
    const current=M.weekOf(table,M.todayDate());
    const items=Array.from({length:table.totalWeeks},(_,i)=>{
      const n=i+1;
      return `<button class="week-option" data-action="set-week" data-week="${n}" aria-pressed="${week===n}" aria-label="第 ${n} 周"${n===current?' aria-current="date"':''}><strong>${n}</strong><small>${n===current?'本周':dateLabel(M.dateFor(table,n,1))}</small></button>`;
    });
    modal('选择周次',`<div class="week-grid">${items.join('')}</div>`);
    $('.week-option[aria-pressed=true]').scrollIntoView({block:'nearest'});
  }
  function backgroundControls(){
    return `<div class="background-preview" id="background-preview"><img id="background-preview-image" alt="" hidden><div id="background-preview-veil" hidden></div><span>${table.background?'':'尚未设置'}</span></div>
      <div class="row background-actions"><button class="button fill" data-action="pick-background">选择 JPG</button>
      <button class="button fill" data-action="clear-background" ${table.background?'':'disabled'}>移除背景</button></div>
      ${table.background?`<label class="fade-label" for="background-fade">背景淡化 <output id="background-fade-value">${table.backgroundFade??35}%</output></label>
      <input id="background-fade" type="range" min="0" max="85" value="${table.backgroundFade??35}">`:''}`;
  }
  function openManage(){
    modal('课表',`<div>${state.tables.map(t=>`<div class="listrow"><div><strong>${esc(t.name)}</strong><small>${esc(t.startDate)} · ${t.totalWeeks} 周 · ${t.courses.length} 门课</small></div>
      <div class="row">${t.id===state.activeId?'<span class="current-chip">当前</span>':`<button class="button small" data-action="switch-table" data-id="${esc(t.id)}">打开</button>`}${state.tables.length>1?`<button class="button small danger" data-action="delete-table" data-id="${esc(t.id)}">删除</button>`:''}</div></div>`).join('')}</div>
      <div class="section-title">当前课表背景</div>${backgroundControls()}
      <div class="section-title">新建课表</div>${field('名称','<input id="new-table-name" placeholder="例如 2026 秋季学期" maxlength="50">')}`,
      '<button class="button fill" data-action="close">取消</button><button class="button primary fill" data-action="new-table">新建</button>');
    applyBackgroundPreview(table);
  }
  function sessionMarkup(s={},index=0,fallbackRoom=''){
    const pattern=s.weeks?M.weekPattern(s.weeks):{mode:'all',start:1,end:table.totalWeeks};
    const custom=pattern.mode==='custom';
    return `<div class="session" data-id="${esc(s.id||'')}"><div class="session-head"><span>时段 ${index+1}</span><div class="session-controls"><button class="button small" type="button" data-action="copy-session">复制</button><button class="button small" type="button" data-action="remove-session">移除</button></div></div>
    <div class="row"><div class="field"><label>星期</label><select class="s-day">${days.map((d,i)=>`<option value="${i+1}" ${Number(s.day||1)===i+1?'selected':''}>周${d}</option>`).join('')}</select></div>
    <div class="field"><label>开始节</label><input class="s-start" type="number" min="1" max="${table.periods.length}" value="${s.start||1}"></div>
    <div class="field"><label>结束节</label><input class="s-end" type="number" min="1" max="${table.periods.length}" value="${s.end||Math.min(2,table.periods.length)}"></div></div>
    <div class="row week-fields">${field('周次',`<select class="s-week-mode" aria-label="周次类型">
      <option value="all" ${pattern.mode==='all'?'selected':''}>全部周数</option><option value="odd" ${pattern.mode==='odd'?'selected':''}>单周</option>
      <option value="even" ${pattern.mode==='even'?'selected':''}>双周</option><option value="custom" ${custom?'selected':''}>自选周次</option></select>`)}
    <div class="row s-week-range" ${custom?'hidden':''}>${field('起始周',`<input class="s-week-start" type="number" min="1" max="${table.totalWeeks}" value="${pattern.start}">`)}
    ${field('结束周',`<input class="s-week-end" type="number" min="1" max="${table.totalWeeks}" value="${pattern.end}">`)}</div>
    <div class="s-week-custom" ${custom?'':'hidden'}>${field('自选周次',`<input class="s-weeks" placeholder="例如 1,3,6-8" value="${esc(s.weeks?M.weeksLabel(s.weeks):`1-${table.totalWeeks}`)}">`)}</div></div>
    ${field('教室',`<input class="s-room" maxlength="100" placeholder="多个教室用 / 分隔" value="${esc(s.room??fallbackRoom)}">`)}
    </div>`;}
  function hexToHsv(hex){
    const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
    let h=0;if(d){if(max===r)h=((g-b)/d)%6;else if(max===g)h=(b-r)/d+2;else h=(r-g)/d+4;h=(h*60+360)%360;}
    return {h,s:max?d/max:0,v:max};
  }
  function hsvToHex({h,s,v}){
    const chroma=v*s,x=chroma*(1-Math.abs((h/60)%2-1)),m=v-chroma;
    const rgb=h<60?[chroma,x,0]:h<120?[x,chroma,0]:h<180?[0,chroma,x]:h<240?[0,x,chroma]:h<300?[x,0,chroma]:[chroma,0,x];
    return '#'+rgb.map(n=>Math.round((n+m)*255).toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  let pickerHsv={h:180,s:.6,v:.6};
  function updatePicker(syncHex=true){
    const field=$('#color-field');if(!field)return;
    const hex=hsvToHex(pickerHsv);
    field.style.setProperty('--picker-hue',`hsl(${Math.round(pickerHsv.h)} 100% 50%)`);
    $('#color-point').style.left=`${pickerHsv.s*100}%`;$('#color-point').style.top=`${(1-pickerHsv.v)*100}%`;
    $('#color-preview').style.background=hex;$('#color-preview').style.color='#fff';
    $('#color-hue').value=Math.round(pickerHsv.h);
    if(syncHex)$('#color-hex').value=hex;
  }
  function setCourseColor(hex){
    if(!/^#[0-9a-f]{6}$/i.test(hex))return;
    const choice=$('#color-choice');choice.dataset.color=hex.toUpperCase();
    $('#current-color').style.background=hex;
    choice.setAttribute('aria-label',`选择课程颜色，当前 ${hex.toUpperCase()}`);
  }
  let editorScrollTop=0,editorActions='';
  function closeColorPicker(){
    $('#color-picker').hidden=true;$('#course-form').hidden=false;
    $('.sheet-head h2').textContent=$('#course-form').dataset.id?'编辑课程':'添加课程';
    const back=$('#modal-root .sheet-back');back.hidden=true;
    $('.sheet-actions').innerHTML=editorActions;
    $('#modal-root .sheet-body').scrollTop=editorScrollTop;
  }
  function openColorPicker(){
    pickerHsv=hexToHsv($('#color-choice').dataset.color);
    editorScrollTop=$('#modal-root .sheet-body').scrollTop;
    editorActions=$('.sheet-actions').innerHTML;
    $('#course-form').hidden=true;$('#color-picker').hidden=false;
    $('.sheet-head h2').textContent='选择颜色';
    const back=$('#modal-root .sheet-back');back.hidden=false;
    $('.sheet-actions').innerHTML='<button class="button fill" data-action="color-cancel">返回</button><button class="button primary fill" data-action="color-apply">选用颜色</button>';
    $('#modal-root .sheet-body').scrollTop=0;$('#color-error').textContent='';updatePicker();
  }
  function pickColorAt(x,y){
    const rect=$('#color-field').getBoundingClientRect();
    pickerHsv.s=Math.max(0,Math.min(1,(x-rect.left)/rect.width));
    pickerHsv.v=1-Math.max(0,Math.min(1,(y-rect.top)/rect.height));
    updatePicker();
  }
  function openEditor(courseId){
    const course=table.courses.find(x=>x.id===courseId);
    const chosenColor=course?.color||M.nextCourseColor(table.courses);
    modal(course?'编辑课程':'添加课程',`<div id="course-form" data-id="${course?esc(course.id):''}">
      <div class="group-title">课程信息</div>
      <section class="course-basics" aria-label="课程信息"><div class="course-name-row">${field('课程名称',`<input id="c-name" maxlength="100" value="${esc(course?.name||'')}" autocomplete="off">`)}
      <button type="button" class="color-ring" id="color-choice" data-color="${esc(chosenColor)}" data-auto="${course?'false':'true'}" data-action="color-custom" aria-label="选择课程颜色，当前 ${esc(chosenColor.toUpperCase())}" title="自定义颜色"><span id="current-color" style="background:${esc(chosenColor)}"></span></button></div>
      ${field('教师',`<input id="c-teacher" maxlength="60" value="${esc(course?.teacher||'')}">`)}</section>
      <div id="sessions">${(course?.sessions.length?course.sessions:[{}]).map((s,i)=>sessionMarkup(s,i,course?.room||'')).join('')}</div>
      ${course&&table.exceptions.some(x=>x.courseId===course.id)?`<div class="section-title">临时变更</div>${table.exceptions.filter(x=>x.courseId===course.id).map(x=>
        `<div class="listrow"><small>${esc(x.sourceDate)} · ${x.type==='cancel'?'停课':`调至 ${esc(x.targetDate)}`}</small><button class="button small" data-action="remove-exception" data-id="${esc(x.id)}">恢复</button></div>`).join('')}`:''}
      <button class="button add-session-button" data-action="add-session">${navIcon('add')}<span>添加上课时段</span></button><p class="error" id="editor-error"></p></div>
      <div class="color-picker color-picker-page" id="color-picker" hidden><div class="color-picker-title">拖动选色，或输入 HEX 色值</div>
      <div class="color-picker-controls"><div class="color-field" id="color-field"><span id="color-point"></span></div><input id="color-hue" type="range" min="0" max="359" value="180" aria-label="色相"></div>
      <div class="color-picker-value"><div class="color-sample" id="color-preview">Aa</div>${field('HEX',`<input id="color-hex" maxlength="7" inputmode="text" value="${esc(chosenColor)}" aria-label="十六进制颜色">`)}</div>
      <p class="error" id="color-error"></p></div>`,
      `${course?'<button class="button danger" data-action="delete-course">删除</button>':''}<button class="button fill" data-action="close">取消</button><button class="button primary fill" id="save-course" data-action="save-course">保存</button>`);
    $('#modal-root .sheet').classList.add('course-editor-sheet');
    renumberSessions();
  }
  function renumberSessions(){
    const sessions=[...document.querySelectorAll('#sessions .session')];
    sessions.forEach((box,i)=>{box.querySelector('.session-head>span').textContent=`时段 ${i+1}`;box.querySelector('[data-action="remove-session"]').hidden=sessions.length===1;});
  }
  function readSessions(){
    return [...document.querySelectorAll('#sessions .session')].map((box,index)=>{
      const day=Number(box.querySelector('.s-day').value),start=Number(box.querySelector('.s-start').value),end=Number(box.querySelector('.s-end').value);
      if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end<start||end>table.periods.length)throw Error(`时段 ${index+1} 的节次无效`);
      const mode=box.querySelector('.s-week-mode').value;
      const weeks=mode==='custom'?M.parseWeeks(box.querySelector('.s-weeks').value,table.totalWeeks):
        M.selectWeeks(mode,box.querySelector('.s-week-start').value,box.querySelector('.s-week-end').value,table.totalWeeks);
      const roomText=box.querySelector('.s-room').value.trim();
      const rooms=roomText.split(/[、,，;；\/|｜＋+]/).map(x=>x.trim()).filter(Boolean).slice(0,8);
      return {id:box.dataset.id||M.uid(),day,start,end,weeks,room:rooms.join(' / '),rooms};
    });
  }
  function saveCourse(){
    const form=$('#course-form'),id=form.dataset.id,name=$('#c-name').value.trim();
    try{
      if(!name)throw Error('请填写课程名称');
      const old=table.courses.find(x=>x.id===id);
      const sessions=readSessions();
      const course={id:id||M.uid(),name,teacher:$('#c-teacher').value.trim(),room:sessions[0]?.room||'',
        color:$('#color-choice').dataset.color||M.COLORS[0],sessions};
      const next=table.courses.filter(x=>x.id!==id).concat(course);
      const trial={...table,courses:next};let count=0;
      for(let w=1;w<=trial.totalWeeks;w++)count+=M.conflicts(M.occurrences(trial,w)).size;
      if(count&&!$('#save-course').dataset.confirmed){
        $('#editor-error').textContent=`检测到 ${count} 次重叠课程。再次点击“保存”继续。`;
        $('#save-course').dataset.confirmed='yes';return;
      }
      table.courses=next;
      if(old)table.exceptions=table.exceptions.filter(x=>!old.sessions.some(s=>s.id===x.sessionId) ||
        course.sessions.some(s=>s.id===x.sessionId));
      if(save()){close();render();toast('课程已保存');}
    }catch(e){$('#editor-error').textContent=e.message;}
  }
  function detail(eventId){
    const event=eventsById.get(eventId);if(!event)return;selectedEvent=event;selectedMarker=null;
    const course=table.courses.find(x=>x.id===event.courseId);if(!course)return;
    const scheduledWeeks=course.sessions.find(s=>s.id===event.sessionId)?.weeks||[];
    const parity=M.weekPattern(scheduledWeeks).mode;
    const weeksText=parity==='odd'||parity==='even'?`第 ${[...new Set(scheduledWeeks)].sort((a,b)=>a-b).join('、')} 周`:`第 ${M.weeksLabel(scheduledWeeks)} 周`;
    if(event.moved){
      const change=table.exceptions.find(x=>x.id===event.id),session=course.sessions.find(x=>x.id===event.sessionId);
      if(change&&session)selectedMarker={exceptionId:change.id,courseId:course.id,sessionId:session.id,date:change.sourceDate,
        start:session.start,end:session.end,room:session.room??course.room??'',type:'move'};
    }
    const detailRooms=M.roomList(event.room,event.rooms);
    const period=event.start===event.end?event.start:`${event.start}–${event.end}`;
    const date=`周${days[event.day-1]} · 第 ${period} 节 · ${event.date.replaceAll('-','/')}`;
    const time=`${table.periods[event.start-1].start}–${table.periods[event.end-1].end}`;
    const info=`<dl class="event-meta">
      <div>${panelIcon('clock')}<dt>上课时间</dt><dd>${esc(date)}<br><span>${time}</span></dd></div>
      <div>${panelIcon('pin')}<dt>教室</dt><dd>${detailRooms.length?detailRooms.map(esc).join('<br>'):'未填写教室'}</dd></div>
      ${event.teacher?`<div>${panelIcon('person')}<dt>教师</dt><dd>${esc(event.teacher)}</dd></div>`:''}
      <div>${panelIcon('update')}<dt>${event.moved?'课程变更':'常规周次'}</dt><dd class="muted">${event.moved?'本次课程已调课':esc(weeksText)}</dd></div>
    </dl>`;
    const heading=`<span class="event-color" style="--event-color:${esc(event.color)}" aria-hidden="true"></span><h2>${esc(course.name)}</h2>
      <button class="schedule-icon event-edit" data-action="edit-selected" aria-label="编辑整门课" title="编辑整门课">${panelIcon('edit')}</button>`;
    const actions=event.moved
      ?(selectedMarker?'<button class="button fill" data-action="move-occurrence">修改调课</button>':'')+'<button class="button fill" data-action="restore-occurrence">恢复本次</button>'
      :'<button class="button fill" data-action="move-occurrence">本次调课</button><button class="button fill" data-action="cancel-occurrence">本次停课</button>';
    modal('课程详情',info,actions,heading);
    $('#modal-root .sheet').classList.add('event-sheet');
  }
  function detailMarker(markerId){
    const marker=markersById.get(markerId);if(!marker)return;
    selectedMarker=marker;selectedEvent=null;
    const destination=marker.type==='move'?`<br>调至 ${esc(marker.targetDate)} · 第 ${marker.targetStart}-${marker.targetEnd} 节`:'';
    modal(marker.type==='cancel'?'本次停课':'本次调课',`<div class="note" style="border-left:5px solid ${esc(marker.color)}"><strong>${esc(marker.name)}</strong><br>
      原定 ${esc(marker.date)} · 第 ${marker.start}-${marker.end} 节${destination}</div>`,
      `<button class="button fill" data-action="move-occurrence">${marker.type==='cancel'?'改为调课':'修改调课'}</button>
      <button class="button primary fill" data-action="restore-occurrence">恢复原安排</button>`);
  }
  function openMove(){
    const source=selectedMarker||selectedEvent;if(!source)return;
    const old=selectedMarker&&table.exceptions.find(x=>x.id===selectedMarker.exceptionId);
    modal(old?.type==='move'?'修改调课':'本次调课',`<div class="note">原课：${esc(source.date)} 第 ${source.start}-${source.end} 节</div>
      ${field('新日期',`<input id="move-date" type="date" min="${table.startDate}" max="${M.dateFor(table,table.totalWeeks,7)}" value="${old?.targetDate||source.date}">`)}
      <div class="row">${field('开始节',`<input id="move-start" type="number" min="1" max="${table.periods.length}" value="${old?.start||source.start}">`)}
      ${field('结束节',`<input id="move-end" type="number" min="1" max="${table.periods.length}" value="${old?.end||source.end}">`)}</div>
      ${field('教室',`<input id="move-room" value="${esc(old?.room??source.room)}">`)}<p class="error" id="move-error"></p>`,
      '<button class="button fill" data-action="close">取消</button><button class="button primary fill" data-action="save-move">保存</button>');
  }
  function openImport(){
    pagePanel('导入课表',`<div class="import-page">
      <h2 class="group-title">教务系统</h2>
      <div class="import-sources grouped-list">
        <button type="button" class="import-source list-option" data-action="school">
          <span class="tile-icon" data-icon="school">${panelIcon('school')}</span>
          <span class="source-copy"><strong>沈阳化工大学</strong><small>登录后提取个人课表</small></span>${chevron}
        </button>
      </div>
      <p class="group-footnote">打开「学生个人课表」，选择学期后点「提取」。</p>
      <h2 class="group-title">本地导入</h2>
      <div class="import-files grouped-list">
        <button type="button" class="import-source list-option" data-action="pick-file">
          <span class="tile-icon" data-icon="file">${panelIcon('file')}</span>
          <span class="source-copy"><strong>选择课表文件</strong><small>CSV、Excel 或 JSON 备份</small></span>${chevron}
        </button>
        <button type="button" class="import-template list-option" data-action="template" aria-label="下载 CSV 课程模板">
          <span class="tile-icon" data-icon="timetable">${panelIcon('timetable')}</span>
          <span class="template-copy"><strong>CSV 模板</strong><small>填写课程、教室和周次</small></span>
          <span class="template-download" aria-hidden="true">${navIcon('import')}下载</span>
        </button>
      </div>
      <p class="group-footnote">保存前可以核对课程、周次和冲突。</p>
    </div>`);
  }
  function previewImport(result,source){
    pendingImport={...result,source};
    const suggestedWeeks=result.courses.reduce((max,c)=>c.sessions.reduce((n,s)=>Math.max(n,...s.weeks),max),table.totalWeeks);
    modal('核对导入',`<div class="import-summary" id="import-summary" aria-live="polite"></div>
      ${result.issues?.length?`<div class="note warn">${result.issues.slice(0,5).map(esc).join('<br>')}</div>`:''}
      <div class="segmented"><label><input type="radio" name="import-mode" value="new" checked>新课表</label><label><input type="radio" name="import-mode" value="append">追加</label><label><input type="radio" name="import-mode" value="replace">替换</label></div>
      <div class="row import-term">${field('第一周周一',`<input id="import-date" type="date" value="${esc(table.startDate)}">`)}
      ${field('总周数',`<input id="import-weeks" type="number" min="1" max="30" value="${suggestedWeeks}">`)}</div>
      ${field('导入周次',`<select id="import-week-mode"><option value="source">保留原周次</option><option value="all">全部周数</option><option value="odd">单周</option><option value="even">双周</option></select>`)}
      <p class="error" id="import-error" role="alert"></p><div class="course-preview" id="import-course-preview"></div>`,
      '<button class="button fill" data-action="close">取消</button><button class="button primary fill" data-action="commit-import">导入</button>');
    updateImportPreview();
  }
  function importSelection(){
    const mode=$('input[name="import-mode"]:checked')?.value||'new';
    const weeks=mode==='new'?Number($('#import-weeks').value):table.totalWeeks;
    if(!Number.isInteger(weeks)||weeks<1||weeks>30)throw Error('总周数应在 1-30 周内');
    const weekMode=$('#import-week-mode').value;
    const scheduled=weekMode==='source'?pendingImport.courses:pendingImport.courses.map(c=>({...c,sessions:c.sessions.map(s=>
      ({...s,weeks:M.selectWeeks(weekMode,1,weeks,weeks)}))}));
    const courses=M.assignCourseColors(scheduled,mode==='append'?table.courses:[]);
    if(courses.some(c=>c.sessions.some(s=>s.weeks.some(w=>w>weeks))))throw Error('课程周次超出课表总周数');
    return {mode,weeks,courses};
  }
  function updateImportPreview(){
    if(!pendingImport?.courses||!$('#import-course-preview'))return;
    $('.import-term').hidden=$('input[name="import-mode"]:checked').value!=='new';
    try{
      const {mode,weeks,courses}=importSelection();
      const trial={...table,totalWeeks:weeks,courses:mode==='append'?table.courses.concat(courses):courses,
        exceptions:mode==='append'?table.exceptions:[]};
      let conflicts=0;for(let w=1;w<=weeks;w++)conflicts+=M.conflicts(M.occurrences(trial,w)).size;
      const arrangements=courses.reduce((n,c)=>n+c.sessions.length,0);
      $('#import-summary').innerHTML=`<span class="import-source-name">${esc(pendingImport.source)}</span>
        <div class="import-chips"><span>${courses.length} 门课</span><span>${arrangements} 个时段</span>
        <span${conflicts?' class="has-conflicts"':''}>${conflicts?`${conflicts} 次时间重叠`:'无时间冲突'}</span></div>
        ${conflicts?'<p class="note warn">部分课程在同一时间上课，请核对安排。</p>':''}`;
      $('#import-course-preview').innerHTML=courses.map(c=>`<div class="preview-item" style="--course-color:${esc(c.color)}">
        <strong>${esc(c.name)}</strong><small>${esc(c.teacher)}</small>
        ${c.sessions.map(s=>{
          const weeks=M.weeksLabel(s.weeks).replace(/-/g,'–').replace(/([单双]?)$/, ' $1周');
          const period=s.start===s.end?s.start:`${s.start}–${s.end}`;
          return `<span>周${days[s.day-1]} ${period} 节 · ${esc(weeks)} · ${esc(M.roomText(s.room??c.room,s.rooms)||'未填写教室')}</span>`;
        }).join('')}</div>`).join('');
      $('#import-error').textContent='';$('#import-summary').hidden=false;
    }catch(e){$('#import-error').textContent=e.message;$('#import-summary').hidden=true;$('#import-course-preview').innerHTML='';}
  }
  function settingsRow(icon,label,action,value=''){
    const [name,tab]=action.split('/');
    return `<button type="button" class="list-option" data-action="${name}"${tab?` data-tab="${tab}"`:''}>
      <span class="tile-icon" data-icon="${icon}">${panelIcon(icon)}</span><span class="row-label">${label}</span>
      ${value?`<small>${esc(value)}</small>`:''}${chevron}</button>`;
  }
  function openSettings(){
    const {remindersEnabled,reminderMinutes}=state.settings;
    const current=M.weekOf(table,M.todayDate());
    const term=current<1?'未开学':current>table.totalWeeks?'学期已结束':`第 ${current} 周`;
    const panel=(title,body)=>pagePanel(title,`<div class="settings-page" data-section="${settingsTab}">${body}</div>`);
    if(settingsTab==='overview'){
      panel('设置',`<div class="grouped-list">
        <button class="list-option table-summary" data-action="settings-tab" data-tab="table">
          <span class="tile-icon" data-icon="timetable">${panelIcon('timetable')}</span>
          <span class="source-copy"><strong>${esc(table.name)}</strong><small>${term} · 共 ${table.totalWeeks} 周 · ${table.courses.length} 门课</small></span>${chevron}
        </button>
      </div>
      <h2 class="group-title">课表</h2>
      <div class="grouped-list">
        ${settingsRow('clock','节次时间','periods',table.periods.length+' 节')}
        ${settingsRow('image','背景与外观','settings-tab/appearance',appearanceLabel())}
        ${settingsRow('alarm','课前提醒','settings-tab/reminder',remindersEnabled?`提前 ${reminderMinutes??15} 分钟`:'关闭')}
      </div>
      <h2 class="group-title">数据与应用</h2>
      <div class="grouped-list">
        ${settingsRow('data','备份与导出','settings-tab/data')}
        ${settingsRow('update','检查更新','check-update','v'+appVersion)}
        ${settingsRow('file','更新说明','changelog')}
        ${settingsRow('message','反馈问题','feedback')}
      </div>`);
    }else if(settingsTab==='table'){
      panel('课表信息',`<div class="settings-group"><div class="settings-row">${field('课表名称',`<input id="setting-name" enterkeyhint="done" aria-label="课表名称" value="${esc(table.name)}" maxlength="50">`)}</div>
      <div class="row settings-row">${field('第一周周一',`<input id="setting-date" type="date" value="${table.startDate}">`)}
      ${field('总周数',`<input id="setting-weeks" enterkeyhint="done" aria-label="总周数" type="number" min="1" max="30" value="${table.totalWeeks}">`)}</div>
</div>
        <p class="group-footnote">学期从第一周的周一开始计算。</p>`);
    }else if(settingsTab==='appearance'){
      panel('背景与外观',`<h2 class="group-title">外观模式</h2>
        <div class="panel-card appearance-card"><div class="segmented" role="radiogroup" aria-label="外观模式">
      <label><input type="radio" name="appearance" value="auto" ${state.settings.theme==='auto'?'checked':''}>跟随系统</label>
      <label><input type="radio" name="appearance" value="light" ${state.settings.theme==='light'?'checked':''}>浅色</label>
      <label><input type="radio" name="appearance" value="dark" ${state.settings.theme==='dark'?'checked':''}>深色</label></div>
      </div>
      <h2 class="group-title">主题颜色</h2>
      <div class="panel-card accent-card">
      <div class="accent-grid" role="radiogroup" aria-label="主题颜色">
      ${M.ACCENTS.map(a=>{const tone=isDark()?a.dark:a.light;return `<button type="button" class="accent-chip${state.settings.accent===a.id?' selected':''}" data-action="accent" data-accent="${a.id}" role="radio" aria-checked="${state.settings.accent===a.id}" aria-label="${esc(a.label)}" title="${esc(a.label)}">
        <span class="accent-dot" style="--swatch-primary:${tone.primary};--swatch-container:${tone.container}"></span><span class="accent-name">${esc(a.label)}</span></button>`;}).join('')}
      </div>
      </div>
        <h2 class="group-title">课表背景</h2><div class="panel-card wallpaper-card">${backgroundControls()}</div>`);
      applyBackgroundPreview(table);
    }else if(settingsTab==='reminder'){
      if(native?.reminderStatus)reminderStatus=JSON.parse(native.reminderStatus());
      panel('课前提醒',`<div class="settings-group"><label class="reminder-switch settings-row"><span>开启提醒</span><input id="reminder-enabled" type="checkbox" ${state.settings.remindersEnabled?'checked':''}></label>
      <div class="settings-row">${field('提前分钟',`<input id="reminder-minutes" enterkeyhint="done" aria-label="提前分钟" type="number" min="0" max="240" value="${state.settings.reminderMinutes??15}">`)}</div>
      <div class="reminder-mode settings-row"><span class="label">通知栏显示方式</span>
      <div class="segmented" role="radiogroup" aria-label="通知栏显示方式">
      <label><input type="radio" name="reminder-status" value="on" ${state.settings.reminderStatusBar!==false?'checked':''}>一直显示</label>
      <label><input type="radio" name="reminder-status" value="off" ${state.settings.reminderStatusBar===false?'checked':''}>需要时提醒</label></div>
      <p class="muted reminder-hint">一直显示下次提醒时间，或只在上课前发送通知。</p></div>
      </div><div class="panel-card reminder-diagnostics"><div class="reminder-check" id="reminder-check">${reminderCheckHtml()}</div>
      <div class="permission-status" id="permission-status">${esc(statusText())}</div>
      <div class="permission-actions"><button class="button small" data-action="notification-permission">通知权限</button>
      <button class="button small" data-action="exact-permission">精确提醒</button>
      <button class="button small" data-action="battery-permission">允许后台运行</button>
      <button class="button small" data-action="autostart">自启动</button></div>
      <button class="button small reminder-test" data-action="test-reminder">测试提醒（1 分钟后）</button><p class="muted reminder-test-status" id="reminder-test-status" role="status"></p>
      </div>`);
    }else if(settingsTab==='data'){
      panel('备份与导出',`<h2 class="group-title">全部课表</h2>
        <div class="grouped-list">
          ${settingsRow('data','导出 JSON 备份','backup')}
          ${settingsRow('file','从备份恢复','pick-file')}
        </div>
        <p class="group-footnote">备份包含课程、设置和课表背景。</p>
        <h2 class="group-title">当前课表</h2>
        <div class="grouped-list">${settingsRow('timetable','导出日历','ics','ICS')}</div>`);
    }
  }
  function selectSettingsTab(selected){
    settingsTab=selected;
    openSettings();
  }
  function openFeedback(){
    modal('反馈问题',`${field('问题描述','<textarea id="feedback-text" maxlength="1200" rows="5" placeholder="发生了什么？如何复现？"></textarea>')}
      <p class="muted">仅附带应用和安卓版本。GitHub 反馈公开可见，提交前请检查文字和截图；提交需要登录。</p><p class="error" id="feedback-error"></p>`,
      '<button class="button fill" data-action="feedback-share">分享文本</button><button class="button primary fill" data-action="feedback-github">打开 GitHub</button>');
  }
  function feedbackReport(){
    const description=$('#feedback-text')?.value.trim();
    if(!description){$('#feedback-error').textContent='请先填写问题描述';return null;}
    return `## 问题\n${description}\n\n## 环境\nClassGrid v${appVersion}${androidVersion?`\nAndroid ${androidVersion}`:''}`;
  }
  // 提醒自检：把「为什么没提醒」拆成可核对的几项，任何一项不满足都能直接看到。
  function reminderCheckHtml(){
    const r=reminderStatus||{};
    const persist=r.persistent!==false;
    const rows=[
      {label:'通知权限',ok:!!r.notifications,yes:'已开启',no:'未开启'},
      {label:'精确提醒',ok:!!r.exact,yes:'已允许',no:'需要授权'},
      {label:'后台守护',ok:persist?!!r.watchdog:true,yes:persist?'运行中':'按需模式（不常驻）',no:'已被系统结束'},
      {label:'后台运行',ok:!!r.battery,yes:'已允许',no:'可能被系统限制'},
      {label:'通知栏常驻',ok:true,yes:persist?'一直显示':'需要时提醒',no:''}
    ];
    if(!state.settings.remindersEnabled)return '<div class="check-row note-row"><span>提醒已关闭，开启后会在此显示自检结果</span></div>';
    const tick=r.watchdog&&r.watchdogAt?`<div class="check-row note-row"><span>守护最近一次检查 ${new Date(r.watchdogAt).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'})}，每分钟一次</span></div>`:'';
    return rows.map(x=>`<div class="check-row ${x.ok?'ok':'warn'}"><i>${x.ok?'✓':'!'}</i><span>${x.label}</span><b>${x.ok?x.yes:x.no}</b></div>`).join('')+tick;
  }
  function statusText(){
    const last=reminderStatus.lastAt?`\n最近发送 ${new Date(reminderStatus.lastAt).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})} · ${reminderStatus.lastTitle||'课程提醒'}`:'';
    if(!state.settings.remindersEnabled)return '提醒已关闭';
    if(!reminderStatus.notifications)return '通知权限未开启，课程提醒无法显示';
    if(reminderStatus.persistent===false){
      if(!reminderStatus.error&&reminderStatus.scheduled>0&&reminderStatus.nextAt)return `按需提醒：已设置 ${reminderStatus.scheduled} 条\n下次 ${new Date(reminderStatus.nextAt).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}${reminderStatus.nextTitle?' · '+reminderStatus.nextTitle:''}${last}`;
      if(reminderStatus.error)return reminderStatus.error;
      return '按需提醒：未来 21 天暂无待发送的课程提醒'+last;
    }
    if(!reminderStatus.watchdog)return '后台守护已被系统结束：系统闹钟仍会按时提醒；点「允许后台运行」「自启动」可让它常驻';
    if(!reminderStatus.error&&reminderStatus.scheduled>0&&reminderStatus.nextAt)return `已设置 ${reminderStatus.scheduled} 条提醒\n下次 ${new Date(reminderStatus.nextAt).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}${reminderStatus.nextTitle?' · '+reminderStatus.nextTitle:''}${last}`;
    if(reminderStatus.error)return reminderStatus.error;
    return '未来 21 天暂无待发送的课程提醒'+last;
  }
  function periodRow(p,index){return `<div class="period-row"><span class="period-number">${index+1}</span>
    <input class="period-start" type="time" value="${esc(p.start)}" aria-label="第 ${index+1} 节开始时间">
    <span class="period-dash">—</span><input class="period-end" type="time" value="${esc(p.end)}" aria-label="第 ${index+1} 节结束时间"></div>`;}
  function openPeriods(){
    modal('节次时间',`<div class="period-column-head"><span>节</span><span>开始</span><span></span><span>结束</span></div>
      <div id="period-rows">${table.periods.map(periodRow).join('')}</div>
      <div class="period-editor-actions"><button class="button small" data-action="add-period" ${table.periods.length>=20?'disabled':''}>＋ 添加节次</button>
      <button class="button small" data-action="remove-period" ${table.periods.length<=1?'disabled':''}>删除末节</button></div><p class="error" id="period-error" role="alert"></p>`,
      '<button class="button fill" data-action="close">取消</button><button class="button primary fill" data-action="save-periods">保存</button>');
  }
  async function pickBackgroundInBrowser(){
    const input=document.createElement('input');input.type='file';input.accept='image/jpeg,.jpg,.jpeg';
    input.onchange=async()=>{
      const file=input.files?.[0];if(!file)return;
      try{
        if(file.type!=='image/jpeg')throw Error('请选择 JPG 图片');
        const image=await createImageBitmap(file);
        const scale=Math.min(1,1600/Math.max(image.width,image.height));
        const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
        const context=canvas.getContext('2d');context.drawImage(image,0,0,canvas.width,canvas.height);image.close();
        let background='';
        for(let round=0;round<5;round++){
          for(let quality=.82;quality>=.42;quality-=.1){
            background=canvas.toDataURL('image/jpeg',quality);
            if(background.length<=220000)break;
          }
          if(background.length<=220000)break;
          const copy=document.createElement('canvas');copy.width=Math.max(1,Math.round(canvas.width*.8));copy.height=Math.max(1,Math.round(canvas.height*.8));
          copy.getContext('2d').drawImage(canvas,0,0,copy.width,copy.height);canvas.width=copy.width;canvas.height=copy.height;context.drawImage(copy,0,0);
        }
        if(background.length>220000)throw Error('图片内容过于复杂，请换一张 JPG');
        window.onBackgroundPicked({tableId:table.id,background});
      }catch(e){toast(e.message||'无法读取 JPG 图片');}
    };
    input.click();
  }
  function changeAppearance(key,value,button,event){
    if(button&&themeTransition)return;
    const old=state.settings[key];
    if(old===value)return;
    state.settings[key]=value;
    if(!save(false)){
      state.settings[key]=old;
      if(key==='theme'&&page==='settings'&&settingsTab==='appearance')$(`[name=appearance][value=${old}]`).checked=true;
      return;
    }
    haptic('tick');
    if(button)revealTheme(button,event);
    else{
      themeTransition?.skipTransition();
      applyTheme();
    }
    document.querySelectorAll('.accent-chip').forEach(chip=>{
      const active=chip.dataset.accent===state.settings.accent;
      chip.classList.toggle('selected',active);
      chip.setAttribute('aria-checked',String(active));
    });
  }
  function updateTableSetting(input){
    const key={'setting-name':'name','setting-date':'startDate','setting-weeks':'totalWeeks'}[input.id];
    const old=table[key],value=key==='totalWeeks'?input.valueAsNumber:input.value.trim();
    let error='';
    if(key==='name'&&!value)error='请填写课表名称';
    if(key==='startDate'&&(!/^\d{4}-\d\d-\d\d$/.test(value)||M.monday(value)!==value))error='第一周日期必须是周一';
    if(key==='totalWeeks'){
      if(!Number.isInteger(value)||value<1||value>30)error='总周数应在 1–30 周内';
      else if(table.courses.some(c=>c.sessions.some(s=>s.weeks.some(w=>w>value))))error='现有课程超出新的总周数';
    }
    if(error){input.value=old;toast(error);return;}
    if(old===value){input.value=old;return;}
    table[key]=value;
    if(!save()){table[key]=old;input.value=old;return;}
    input.value=value;
    if(key==='startDate')week=currentWeek();
    renderSchedule();
    toast('课表已更新');
  }
  function updateReminderSetting(input){
    const key=input.id==='reminder-minutes'?'reminderMinutes':input.id==='reminder-enabled'?'remindersEnabled':'reminderStatusBar';
    const old=state.settings[key];
    const value=key==='reminderMinutes'?input.valueAsNumber:key==='remindersEnabled'?input.checked:input.value==='on';
    if(key==='reminderMinutes'&&(!Number.isInteger(value)||value<0||value>240)){
      input.value=old??15;toast('提前时间应在 0–240 分钟内');return;
    }
    if(old===value)return;
    state.settings[key]=value;
    if(!save()){
      state.settings[key]=old;
      if(key==='reminderMinutes')input.value=old??15;
      else if(key==='remindersEnabled')input.checked=Boolean(old);
      else document.querySelector(`[name=reminder-status][value=${old===false?'off':'on'}]`).checked=true;
      return;
    }
    haptic('tick');
    if(key==='remindersEnabled')window.CGMotion?.pulseSwitch(input);
    $('#permission-status').textContent=statusText();
    $('#reminder-check').innerHTML=reminderCheckHtml();
    if(key==='remindersEnabled'&&value&&native){
      if(!reminderStatus.notifications)native.requestReminderPermission();
      else if(!reminderStatus.exact)native.openExactAlarmSettings();
    }
  }
  function handleAction(action,button,event){
    if(action==='keep-editing'||action==='discard-changes'){
      const after=pendingLeave;
      pendingLeave=null;
      $('#discard-confirm')?.remove();
      $('#modal-root').inert=false;
      if(action==='discard-changes'&&after){dirtyTarget=null;after();}
      return;
    }
    if(action==='close'||action==='close-overlay'){requestDismiss();return;}
    if(action==='theme'){changeAppearance('theme',isDark()?'light':'dark',button,event);return;}
    if(action==='accent'){changeAppearance('accent',button.dataset.accent);return;}
    if(action==='prev'||action==='next'){changeWeek(week+(action==='prev'?-1:1));return;}
    if(action==='home'){navigation('home');return;}
    if(action==='today'){followedWeek=null;changeWeek(currentWeek());return;}
    if(action==='week'){openWeek();return;}
    if(action==='set-week'){close();changeWeek(Number(button.dataset.week));return;}
    if(action==='manage'){openManage();return;}
    if(action==='pick-background'){if(native)native.pickBackground(table.id);else pickBackgroundInBrowser();return;}
    if(action==='clear-background'){
      const old=table.background;table.background='';
      if(!save()){table.background=old;return;}
      render();if(page==='home')openManage();return;
    }
    if(action==='switch-table'){state.activeId=button.dataset.id;table=M.activeTable(state);week=currentWeek();save();close();render();return;}
    if(action==='new-table'){
      const name=$('#new-table-name').value.trim();if(!name)return toast('请填写名称');
      const t=M.defaultTable();t.name=name;state.tables.push(t);state.activeId=t.id;table=t;week=1;
      save();close();render();return;
    }
    if(action==='delete-table'){
      const t=state.tables.find(x=>x.id===button.dataset.id);if(!t)return;
      confirmChange('删除课表？',`将删除“${t.name}”及其中的所有课程。`,'删除','取消',()=>{
        state.tables=state.tables.filter(item=>item.id!==t.id);
        if(state.activeId===t.id)state.activeId=state.tables[0].id;
        table=M.activeTable(state);week=currentWeek();save();close();render();
      });return;
    }
    if(action==='add'){haptic('tap');openEditor();return;}
    if(action==='detail'){haptic('tap');detail(button.dataset.id);return;}
    if(action==='marker'){haptic('tap');detailMarker(button.dataset.id);return;}
    if(action==='edit-selected'){const id=selectedEvent?.courseId;openEditor(id);return;}
    if(action==='add-session'||action==='copy-session'){
      const list=$('#sessions'),source=button.closest('.session');
      if(list.children.length>=30){toast('每门课最多 30 个时段');return;}
      list.insertAdjacentHTML('beforeend',sessionMarkup({},list.children.length,$('#sessions .s-room')?.value||''));
      const added=list.lastElementChild;
      if(source){
        for(const input of source.querySelectorAll('input,select'))added.querySelector('.'+input.className).value=input.value;
        for(const key of ['.s-week-range','.s-week-custom'])added.querySelector(key).hidden=source.querySelector(key).hidden;
      }
      renumberSessions();
      added.scrollIntoView({block:'nearest',behavior:instantAction()?'instant':'smooth'});
      return;
    }
    if(action==='remove-session'){if($('#sessions').children.length>1)button.closest('.session').remove();renumberSessions();return;}
    if(action==='color-custom'){openColorPicker();return;}
    if(action==='color-cancel'){closeColorPicker();return;}
    if(action==='color-apply'){
      const hex=$('#color-hex').value.trim().toUpperCase();
      if(!/^#[0-9A-F]{6}$/.test(hex)){$('#color-error').textContent='请输入 #RRGGBB 格式的颜色';return;}
      $('#color-choice').dataset.auto='false';setCourseColor(hex);closeColorPicker();return;
    }
    if(action==='save-course'){saveCourse();return;}
    if(action==='delete-course'){
      const id=$('#course-form').dataset.id,c=table.courses.find(x=>x.id===id);
      confirmChange('删除课程？',`将删除“${c.name}”及其全部上课安排。`,'删除','取消',()=>{
        table.courses=table.courses.filter(x=>x.id!==id);
        table.exceptions=table.exceptions.filter(x=>x.courseId!==id);save();close();render();
      });return;
    }
    if(action==='remove-exception'){
      table.exceptions=table.exceptions.filter(x=>x.id!==button.dataset.id);save();openEditor($('#course-form').dataset.id);render();return;
    }
    if(action==='cancel-occurrence'){
      if(!selectedEvent)return;
      table.exceptions=table.exceptions.filter(x=>x.sessionId!==selectedEvent.sessionId||x.sourceDate!==selectedEvent.date);
      table.exceptions.push({id:M.uid(),type:'cancel',courseId:selectedEvent.courseId,sessionId:selectedEvent.sessionId,sourceDate:selectedEvent.date});
      save();close();render();toast('本次课程已标记停课');return;
    }
    if(action==='move-occurrence'){openMove();return;}
    if(action==='restore-occurrence'){
      const id=selectedMarker?.exceptionId||selectedEvent?.id;
      table.exceptions=table.exceptions.filter(x=>x.id!==id);save();close();render();toast('已恢复');return;
    }
    if(action==='save-move'){
      const date=$('#move-date').value,start=Number($('#move-start').value),end=Number($('#move-end').value);
      if(!date||date<table.startDate||date>M.dateFor(table,table.totalWeeks,7)||start<1||end<start||end>table.periods.length){$('#move-error').textContent='请检查日期和节次';return;}
      const source=selectedMarker||selectedEvent,room=$('#move-room').value.trim();if(!source)return;
      if(date===source.date&&start===source.start&&end===source.end&&room===source.room){$('#move-error').textContent='新安排与原安排相同';return;}
      const change={id:M.uid(),type:'move',courseId:source.courseId,sessionId:source.sessionId,sourceDate:source.date,
        targetDate:date,start,end,room};
      table.exceptions=table.exceptions.filter(x=>x.sessionId!==source.sessionId||x.sourceDate!==source.date);
      table.exceptions.push(change);save();close();render();toast(`已调至 ${date} 第 ${start}-${end} 节`);return;
    }
    if(action==='import'){navigation('import');return;}
    if(action==='school'){if(native)native.openPortal('https://jws.syuct.edu.cn/');else toast('请在安卓应用中打开');return;}
    if(action==='pick-file'){if(native)native.pickImport();else toast('请在安卓应用中选择文件');return;}
    if(action==='template'){exportFile('ClassGrid-课程模板.csv','text/csv','\uFEFF'+I.TEMPLATE);return;}
    if(action==='commit-import'){
      if(!pendingImport)return;
      let selection;try{selection=importSelection();}catch(e){$('#import-error').textContent=e.message;return;}
      const {mode,courses}=selection;
      if(mode==='new'){
        const date=$('#import-date').value,weeks=Number($('#import-weeks').value);
        if(!date||M.monday(date)!==date||weeks<1||weeks>30){
          toast('请检查第一周周一和总周数');return;
        }
        const t=M.defaultTable();t.name=pendingImport.source+'课表';t.startDate=date;t.totalWeeks=weeks;
        t.courses=courses;state.tables.push(t);state.activeId=t.id;table=t;week=1;
      }
      else if(mode==='replace'){table.courses=courses;table.exceptions=[];}
      else table.courses.push(...courses);
      pendingImport=null;save();close();page='home';render();toast('导入完成');return;
    }
    if(action==='settings'){navigation('settings');return;}
    if(action==='settings-tab'){selectSettingsTab(button.dataset.tab);return;}
    if(action==='periods'){openPeriods();return;}
    if(action==='add-period'){
      const rows=$('#period-rows');if(rows.children.length>=20)return;
      const last=rows.lastElementChild.querySelector('.period-end').value;
      const minutes=Number(last.slice(0,2))*60+Number(last.slice(3));
      if(minutes>23*60+4){$('#period-error').textContent='已到当天末尾，无法自动添加节次';return;}
      const start=minutes+10,end=Math.min(start+45,23*60+59);
      const format=n=>`${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
      rows.insertAdjacentHTML('beforeend',periodRow({start:format(start),end:format(end)},rows.children.length));
      $('[data-action="add-period"]').disabled=rows.children.length>=20;
      $('[data-action="remove-period"]').disabled=false;return;
    }
    if(action==='remove-period'){
      const rows=$('#period-rows');if(rows.children.length<=1)return;
      if(table.courses.some(c=>c.sessions.some(s=>s.end>=rows.children.length))){$('#period-error').textContent='末节已有课程，不能删除';return;}
      rows.lastElementChild.remove();$('[data-action="remove-period"]').disabled=rows.children.length<=1;
      $('[data-action="add-period"]').disabled=false;$('#period-error').textContent='';return;
    }
    if(action==='save-periods'){
      try{
        const periods=[...document.querySelectorAll('#period-rows .period-row')].map((row,index)=>{
          const start=row.querySelector('.period-start').value,end=row.querySelector('.period-end').value;
          if(!/^\d\d:\d\d$/.test(start)||!/^\d\d:\d\d$/.test(end)||start>=end)throw Error(`第 ${index+1} 节时间无效`);
          return {start,end};
        });
        if(periods.length<1||periods.length>20||table.courses.some(c=>c.sessions.some(s=>s.end>periods.length)))throw Error('节次数量与课程不匹配');
        if(periods.some((p,i)=>i>0&&p.start<periods[i-1].end))throw Error('相邻节次时间不能重叠');
        const old=table.periods;table.periods=periods;
        if(!save()){table.periods=old;throw Error('保存失败');}
        close();render();toast('节次时间已保存');
      }catch(e){$('#period-error').textContent=e.message;}return;
    }
    if(action==='notification-permission'){if(native)native.requestReminderPermission();return;}
    if(action==='exact-permission'){if(native)native.openExactAlarmSettings();return;}
    if(action==='test-reminder'){if(native?.testReminder)native.testReminder();else toast('请在安卓应用中测试提醒');return;}
    if(action==='battery-permission'){if(native?.requestIgnoreBatteryOptimizations)native.requestIgnoreBatteryOptimizations();else toast('请在安卓应用中设置');return;}
    if(action==='autostart'){if(native?.openAutoStartSettings)native.openAutoStartSettings();else toast('请在安卓应用中设置');return;}
    if(action==='backup'){exportFile('ClassGrid-backup.json','application/json',JSON.stringify(state));return;}
    if(action==='ics'){exportFile('ClassGrid-'+table.name+'.ics','text/calendar',M.toIcs(table));return;}
    if(action==='check-update'){
      if(native){
        toast('正在检查更新…',{key:'update-check',pending:true});
        try{native.checkForUpdates(true);}
        catch(e){window.onUpdateCheck({manual:true,error:'无法开始检查更新，请稍后重试'});}
      }else toast('请在安卓应用中检查更新');
      return;
    }
    if(action==='feedback'){openFeedback();return;}
    if(action==='feedback-github'||action==='feedback-share'){
      const report=feedbackReport();if(!report)return;
      if(native){
        if(action==='feedback-github')native.openFeedback('问题反馈',report);
        else native.shareFeedback(report);
      }else if(action==='feedback-github')window.open('https://github.com/Mr-Y-LYB/classgrid-android/issues/new?title='+encodeURIComponent('问题反馈')+'&body='+encodeURIComponent(report),'_blank');
      else if(navigator.share)navigator.share({text:report}).catch(()=>{});
      else toast('请在安卓应用中分享');
      return;
    }
    if(action==='changelog'){modal('更新说明',changelogHtml());return;}
    if(action==='download-update'){
      if(pendingUpdate&&native){
        const action=$('[data-action="download-update"]');if(action){action.disabled=true;action.textContent='正在下载';}
        const progress=$('#update-progress');if(progress){progress.classList.remove('error');progress.textContent='正在连接下载源…';}
        const track=$('#update-track');if(track){track.hidden=false;track.classList.add('loading');$('#update-fill').style.width='35%';}
        try{native.downloadUpdate(pendingUpdate.url,pendingUpdate.digest,pendingUpdate.version);}
        catch(e){window.onUpdateDownload({ok:false,message:'无法开始下载，请在浏览器下载'});}
      }return;
    }
    if(action==='browser-update'){
      if(pendingUpdate&&native){
        try{native.openUpdateInBrowser(pendingUpdate.url);}
        catch(e){window.onUpdateDownload({ok:false,message:'无法打开浏览器'});}
      }return;
    }
    if(action==='restore-backup'){
      if(!pendingImport?.backup)return;
      const previous=state;
      state=pendingImport.backup;
      if(!save()){state=previous;return;}
      week=currentWeek();pendingImport=null;
      applyTheme();close();render();toast('备份已恢复');return;
    }
  }
  const $$=s=>[...document.querySelectorAll(s)];
  document.addEventListener('click',e=>{
    if($('.overlay.closing')){e.preventDefault();return;}
    if(e.target.id==='discard-confirm'){handleAction('keep-editing');return;}
    if($('#discard-confirm')&&!e.target.closest('#discard-confirm')){e.preventDefault();return;}
    const target=e.target.closest('[data-action]');
    if(target&&!(target.classList.contains('overlay')&&target!==e.target))handleAction(target.dataset.action,target,e);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&window.onBackRequested())e.preventDefault();
    if(e.key==='Enter'&&!e.isComposing&&e.target.matches('#setting-name,#setting-weeks,#reminder-minutes')){
      e.preventDefault();
      e.target.blur();
    }
  });
  // 按压只属于当前手指，松手时先清除，不能让它延续到新页面或弹窗。
  let press=null;
  function releasePress(){
    if(!press)return;
    press.button.classList.remove('is-pressed');
    press=null;
  }
  document.addEventListener('keydown',e=>{
    if(['Enter',' ','Escape'].includes(e.key)&&!e.isComposing)
      document.documentElement.classList.add('keyboard-action');
  },true);
  document.addEventListener('pointerdown',e=>{
    document.documentElement.classList.remove('keyboard-action');
    releasePress();
    const button=e.target.closest('button:not(:disabled)');
    if(!button||!e.isPrimary||e.button!==0||button.closest('.closing,.picker-closing,[inert]'))return;
    press={button,id:e.pointerId,x:e.clientX,y:e.clientY};
    button.classList.add('is-pressed');
  },true);
  document.addEventListener('pointermove',e=>{
    if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)releasePress();
  },{passive:true});
  for(const name of ['pointerup','pointercancel','lostpointercapture']){
    document.addEventListener(name,e=>{if(press?.id===e.pointerId)releasePress();},true);
  }
  window.addEventListener('blur',releasePress);
  document.addEventListener('visibilitychange',releasePress);
  document.addEventListener('pointerdown',e=>{
    const field=e.target.closest('#color-field');if(!field||$('#color-picker')?.hidden)return;
    field.setPointerCapture(e.pointerId);pickColorAt(e.clientX,e.clientY);
  });
  document.addEventListener('pointermove',e=>{
    const field=$('#color-field');if(field?.hasPointerCapture(e.pointerId))pickColorAt(e.clientX,e.clientY);
  });
  document.addEventListener('input',e=>{
    if(e.target.id==='c-name'||e.target.id==='c-teacher'){
      if($('#color-choice')?.dataset.auto==='true')setCourseColor(M.nextCourseColor(table.courses,$('#c-name').value.trim(),$('#c-teacher').value.trim()));
      return;
    }
    if(e.target.id==='import-weeks'){updateImportPreview();return;}
    if(e.target.id==='color-hue'){
      pickerHsv.h=Number(e.target.value);updatePicker();return;
    }
    if(e.target.id==='color-hex'){
      const hex=e.target.value.trim();$('#color-error').textContent='';
      if(/^#[0-9a-f]{6}$/i.test(hex)){pickerHsv=hexToHsv(hex);updatePicker(false);}
      return;
    }
    if(e.target.id!=='background-fade')return;
    const fade=Number(e.target.value);
    $('#background-fade-value').textContent=`${fade}%`;
    applyBackgroundPreview(table,fade);
    applyBackground(table,fade);
  });
  document.addEventListener('change',e=>{
    const input=e.target;
    if(input.name==='appearance'){changeAppearance('theme',input.value);return;}
    if(input.matches('#setting-name,#setting-date,#setting-weeks')){updateTableSetting(input);return;}
    if(input.matches('#reminder-enabled,#reminder-minutes,[name=reminder-status]')){updateReminderSetting(input);return;}
    if(input.classList.contains('s-week-mode')){
      const box=e.target.closest('.session'),custom=e.target.value==='custom';
      box.querySelector('.s-week-range').hidden=custom;box.querySelector('.s-week-custom').hidden=!custom;return;
    }
    if(e.target.id==='import-week-mode'||e.target.name==='import-mode'){updateImportPreview();return;}
    if(e.target.id!=='background-fade')return;
    const old=table.backgroundFade;table.backgroundFade=Number(e.target.value);
    if(!save()){table.backgroundFade=old;applyBackground(table);applyBackgroundPreview(table);}
  });
  function exportFile(name,mime,content){if(native)native.exportFile(name,mime,content);else toast('请在安卓应用中导出');}
  window.onFileImported=data=>{
    if(data.error){toast(data.error);return;}
    try{
      if(/\.json$/i.test(data.name)){
        const backup=M.validateState(JSON.parse(data.text));pendingImport={backup};
        modal('恢复备份',`<div class="note">${backup.tables.length} 张课表，共 ${backup.tables.reduce((n,t)=>n+t.courses.length,0)} 门课。恢复将替换当前全部数据。</div>`,
          '<button class="button fill" data-action="close">取消</button><button class="button danger fill" data-action="restore-backup">恢复</button>');
      }else previewImport(I.parseCsvCourses(data.text,30),data.name);
    }catch(e){toast('导入失败：'+e.message);}
  };
  window.onPortalData=data=>{try{previewImport(I.parsePortal(data,30),data.source||'教务系统');}catch(e){toast(e.message);}};
  window.onBackgroundPicked=data=>{
    if(data.error){toast(data.error);return;}
    const target=state.tables.find(t=>t.id===data.tableId);if(!target)return;
    let background=data.background;
    try{
      if(data.token){
        if(!native||!Number.isInteger(data.length)||data.length<24||data.length>220000)throw Error('图片传输失败');
        const chunks=[];
        for(let offset=0;offset<data.length;offset+=12000){
          const chunk=native.readBackgroundChunk(data.token,offset,Math.min(12000,data.length-offset));
          if(typeof chunk!=='string'||chunk.length!==Math.min(12000,data.length-offset))throw Error('图片传输不完整');
          chunks.push(chunk);
        }
        background=chunks.join('');
        native.clearPendingBackground(data.token);
      }
      if(typeof background!=='string'||background.length>220000||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(background))throw Error('JPG 图片无效');
    }catch(e){if(data.token&&native)native.clearPendingBackground(data.token);toast(e.message||'图片传输失败');return;}
    const preview=new Image();
    preview.onload=()=>{
      const old=target.background,oldFade=target.backgroundFade;
      target.background=background;
      if(!old&&oldFade===58)target.backgroundFade=35;
      if(!save()){target.background=old;target.backgroundFade=oldFade;return;}
      render();if(page==='home'&&target.id===state.activeId)openManage();toast('背景已更新');
    };
    preview.onerror=()=>toast('JPG 图片无法显示，请重新选择');
    preview.src=background;
  };
  window.onExportDone=data=>toast(data.ok?'文件已保存':'导出失败');
  window.onFeedbackResult=data=>{if(data?.error)toast(data.error);};
  window.onReminderAction=data=>{if(data.message)toast(data.message);};
  window.onReminderStatus=data=>{
    reminderStatus=data||reminderStatus;
    const el=$('#permission-status');if(el)el.textContent=statusText();
    const check=$('#reminder-check');if(check)check.innerHTML=reminderCheckHtml();
  };
  window.onReminderTest=data=>{
    const message=data?.ok?(data.exact?'测试提醒已设置，约 1 分钟后查看通知':'测试提醒已设置，系统可能延迟显示'):data?.error||'测试提醒设置失败';
    const el=$('#reminder-test-status');if(el)el.textContent=message;else toast(message);
  };
  window.onUpdateCheck=data=>{
    if(data.error){if(data.manual)toast(data.error,{key:'update-check'});return;}
    if(!data.available){if(data.manual)toast('已是最新版本',{key:'update-check'});return;}
    window.CGMotion?.clearToast('update-check');
    pendingUpdate=data;
    modal('发现新版本',`<div class="update-head"><span class="update-badge">v${esc(data.version)}</span>
      ${data.size?`<span class="muted">${Math.max(1,Math.round(data.size/1024))} KB</span>`:''}</div>
      <div class="update-title">更新内容</div><ul class="update-list">${releaseItems(data.notes).map(item=>`<li>${esc(item)}</li>`).join('')}</ul>
      <p class="muted update-progress" id="update-progress" aria-live="polite"></p>
      <div class="update-track" id="update-track" hidden><div id="update-fill"></div></div>
      <button class="update-browser" data-action="browser-update">在浏览器下载 APK</button>`,
      '<button class="button fill" data-action="close">稍后</button><button class="button primary fill" data-action="download-update">更新</button>');
  };
  window.onUpdateProgress=data=>{
    const el=$('#update-progress');if(el){el.classList.remove('error');el.textContent=data.message||`下载中 ${data.percent}%`;}
    const track=$('#update-track'),fill=$('#update-fill');
    if(track&&fill&&Number.isFinite(data.percent)){
      track.hidden=false;track.classList.remove('loading');fill.style.width=`${Math.max(0,Math.min(100,data.percent))}%`;
    }else if(track&&data.message){track.hidden=false;track.classList.add('loading');if(fill)fill.style.width='35%';}
  };
  window.onUpdateDownload=data=>{
    const action=$('[data-action="download-update"]');
    if(!data.ok&&action){action.disabled=false;action.textContent='重试';}
    const progress=$('#update-progress');if(progress){progress.classList.toggle('error',!data.ok);progress.textContent=data.message||'更新结束';}
    const track=$('#update-track');if(track){track.classList.remove('loading');track.hidden=!data.ok;}
    else toast(data.message||'更新结束');
  };
  let resizeTimer;
  window.addEventListener('resize',()=>{
    clearTimeout(resizeTimer);
    resizeTimer=setTimeout(()=>{moveNavIndicator();fitVisibleCards();},80);
  });
  initShell();
  window.onSystemInsets=(top,bottom,left,right,keyboard)=>{
    const style=document.documentElement.style;
    for(const [edge,value] of Object.entries({top,bottom,left,right,keyboard}))style.setProperty('--sa-'+edge,value+'px');
    moveNavIndicator();
    fitVisibleCards();
  };
  applyTheme();
  render();
  setInterval(()=>{if(page==='home'&&!document.hidden)updateCurrentTime();},15000);
  document.addEventListener('visibilitychange',()=>{if(page==='home'&&!document.hidden)updateCurrentTime();});
  if(native)native.syncReminders(JSON.stringify(M.reminderPayload(state)));
})();
