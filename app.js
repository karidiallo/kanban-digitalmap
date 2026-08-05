/* ============================================================
   DANE WYJŚCIOWE (SEED) — z Twojego briefu
   ============================================================ */
const COLS = [
  {key:'backlog', name:'Backlog', cls:'col-backlog'},
  {key:'ready', name:'Ready', cls:'col-ready'},
  {key:'inprogress', name:'In Progress', cls:'col-inprogress'},
  {key:'blocked', name:'Blocked', cls:'col-blocked'},
  {key:'done', name:'Done', cls:'col-done'},
];
const WIP_LIMIT = 3; // ostrzeżenie gdy In Progress > limit

const STATUS = {
  todo:{cls:'status-todo', label:'To do'},
  doing:{cls:'status-doing', label:'W toku'},
  done:{cls:'status-done', label:'Zrobione'},
  blocked:{cls:'status-blocked', label:'Zablokowane'},
  parked:{cls:'status-parked', label:'Parked'},
};

let uid = 1;
let TS = 0;                       // monotoniczny licznik "świeżości" karty
const nextTs = () => ++TS;
const c = (title, owner, opts={}) => ({id:'c'+(uid++), title, owner:owner||'', next:opts.next||'', tags:opts.tags||[], ts:nextTs()});

// podstawowa checklista dla nowego klienta (ląduje w Backlog)
const DEFAULT_CLIENT_TASKS = () => ({
  backlog:[
    c('Discovery call'), c('Audyt obecnego stanu'), c('Analiza konkurencji'),
    c('Ustalenie celów i KPI'), c('Propozycja strategii'), c('Oferta i wycena')
  ],
  ready:[], inprogress:[], blocked:[], done:[]
});

const SEED = {
  kpi:{ revenue:'0 PLN', customers:'0 / 5', projects:'3', blocked:'1', focus:'🔥 Sales' },
  weekFocus:[
    {id:'w1', title:'Pierwsze 10 maili sprzedażowych', owner:'Leo', status:'doing'},
    {id:'w2', title:'Finalizacja MiniMapy', owner:'Ty', status:'doing'},
    {id:'w3', title:'Instagram credibility', owner:'Maya + Ty', status:'doing'},
    {id:'w4', title:'GSC + tracking', owner:'Paul', status:'done'},
  ],
  general:{
    backlog:[c('Uporządkować dokumentację'), c('Poprawić onboarding'), c('Przygotować template raportów')],
    ready:[], inprogress:[c('CRM cleanup','Ty')], blocked:[], done:[]
  },
  blockers:[
    {id:'b1', problem:'Brak case study', owner:'Ty', waiting:'pierwszego klienta'},
    {id:'b2', problem:'Adam brand', owner:'Ty', waiting:'discovery'},
  ],
  boards:{
    sales:{
      name:'Sales', icon:'🚀',
      goal:'Cel: Zdobyć pierwszych 5 klientów.',
      flow:[{step:'50', label:'leadów'},{step:'10', label:'rozmów'},{step:'5', label:'płatnych Map'}],
      columns:{
        backlog:[c('FAQ objections'), c('Automatyzacja follow-up'), c('LinkedIn outreach',null,{tags:['exp']})],
        ready:[c('Pierwsze MiniMapy'), c('Discovery script')],
        inprogress:[c('Outreach pilot','Leo',{next:'Wysłać pierwsze 10 maili',tags:['pilot']}), c('MiniMapa sprzedażowa','Ty',{next:'Uproszczenie + poprawki'})],
        blocked:[],
        done:[c('HubSpot'), c('CRM'), c('Dashboard sprzedaży'), c('Domena outbound')]
      }
    },
    marketing:{
      name:'Marketing', icon:'📣',
      goal:'„Klient trafia i ufa, że jesteśmy prawdziwą firmą."',
      flow:null,
      columns:{
        backlog:[],
        ready:[c('LinkedIn'), c('Portfolio'), c('Case study format')],
        inprogress:[c('Instagram Foundation',null,{next:'bio · avatar · pierwszy post · 3 rolki'})],
        blocked:[c('Social proof',null,{next:'brak klientów'})],
        done:[]
      }
    },
    operations:{
      name:'Operations', icon:'⚙️',
      goal:'Budowanie maszyny.',
      flow:null,
      columns:{
        backlog:[c('SOP sprzedaży'), c('SOP MiniMapy'), c('Automatyzacje'), c('AI workflows')],
        ready:[], inprogress:[], blocked:[], done:[]
      }
    }
  },
  clients:[
    {id:'cl1', name:'Psycholog', status:'parked', columns:DEFAULT_CLIENT_TASKS()},
    {id:'cl2', name:'Adam Travel', status:'parked', columns:DEFAULT_CLIENT_TASKS()},
    {id:'cl3', name:'Gymwrld', status:'doing', columns:{
      backlog:[c('SEO'), c('Ads'), c('Social media'), c('AI visibility')],
      ready:[],
      inprogress:[c('Audyt strony'), c('Tracking'), c('Lista rekomendacji')],
      blocked:[], done:[]
    }},
  ],
  // roster zespołu — definiuje kto istnieje (podsumowanie u góry + wybór ownera)
  team:[
    {id:'t1', name:'Jack', role:'CEO'},
    {id:'t2', name:'Zach', role:'Project Manager'},
    {id:'t3', name:'Maya', role:'CMO · Marketing'},
    {id:'t4', name:'Leo', role:'Sales Manager'},
    {id:'t5', name:'Anna', role:'Social Media Manager'},
    {id:'t6', name:'Alex', role:'Growth Analyst'},
    {id:'t7', name:'Edward', role:'QA Manager'},
    {id:'t8', name:'Paul', role:'CTO'},
    {id:'t9', name:'Victor', role:'CFO'},
  ],
  // wspólny Kanban zespołu — karty mają ownera = imię z rostera
  agents:{
    backlog:[c('KPI finansowe','Victor'), c('Content framework','Maya'), c('Follow-up sekwencja','Leo')],
    ready:[c('Kalendarz publikacji','Anna')],
    inprogress:[c('Uporządkować Kanban','Zach'), c('Strategia Insta','Maya'), c('Outreach pilot','Leo',{next:'Wysłać pierwsze 10 maili'})],
    blocked:[],
    done:[c('Tracking','Paul')]
  }
};

const TABS = [
  {key:'home', label:'🏠 Home'},
  {key:'sales', label:'🚀 Sales'},
  {key:'marketing', label:'📣 Marketing'},
  {key:'clients', label:'👥 Klienci'},
  {key:'agents', label:'🤖 Agents'},
  {key:'operations', label:'⚙️ Operations'},
];

/* ============================================================
   STAN + PERSYSTENCJA
   ============================================================ */
const STORE_KEY = 'digitalmap_dashboard_v2';
const CFG = window.DASHBOARD_CONFIG || {};
const USE_SUPABASE = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY);
const WORKSPACE = CFG.WORKSPACE_ID || 'main';
let state, activeTab = 'home';

function clone(o){ return JSON.parse(JSON.stringify(o)); }
function seedUid(){ // odtwórz liczniki id/ts po wczytaniu
  let maxId = 0, maxTs = 0;
  JSON.stringify(state).replace(/"c(\d+)"/g,(m,n)=>{maxId=Math.max(maxId,+n);return m;});
  const walk = o => { if(!o||typeof o!=='object') return; if(typeof o.ts==='number') maxTs=Math.max(maxTs,o.ts); Object.values(o).forEach(walk); };
  walk(state);
  uid = maxId + 1; TS = maxTs;
}

/* ---- Warstwa zapisu: localStorage albo Supabase (wg config.js) ---- */
const sbHeaders = () => ({
  'apikey': CFG.SUPABASE_ANON_KEY,
  'Authorization': 'Bearer ' + CFG.SUPABASE_ANON_KEY,
  'Content-Type': 'application/json',
});
const Store = {
  mode: USE_SUPABASE ? 'supabase' : 'local',
  async load(){
    if(USE_SUPABASE){
      try{
        const url = `${CFG.SUPABASE_URL}/rest/v1/dashboard?id=eq.${encodeURIComponent(WORKSPACE)}&select=data`;
        const r = await fetch(url, {headers: sbHeaders()});
        if(!r.ok) throw new Error('HTTP '+r.status);
        const rows = await r.json();
        return rows[0] ? rows[0].data : null;
      }catch(e){ console.error('Supabase load:', e); toast('⚠ Błąd wczytywania z chmury — sprawdź config.js'); return null; }
    }
    try{ const raw = localStorage.getItem(STORE_KEY); if(raw) return JSON.parse(raw); }catch(e){}
    return null;
  },
  _t:null,
  save(data){
    if(USE_SUPABASE){
      clearTimeout(this._t);                       // debounce zapisu do chmury
      this._t = setTimeout(()=>this._push(data), 700);
      return;
    }
    try{ localStorage.setItem(STORE_KEY, JSON.stringify(data)); }catch(e){}
  },
  async _push(data){
    try{
      const url = `${CFG.SUPABASE_URL}/rest/v1/dashboard?on_conflict=id`;
      const r = await fetch(url, {
        method:'POST',
        headers:{...sbHeaders(), 'Prefer':'resolution=merge-duplicates'},
        body: JSON.stringify({id: WORKSPACE, data, updated_at: new Date().toISOString()}),
      });
      if(!r.ok) throw new Error('HTTP '+r.status);
    }catch(e){ console.error('Supabase save:', e); toast('⚠ Nie zapisano w chmurze'); }
  }
};
function save(){ Store.save(state); }

/* ============================================================
   HELPERY
   ============================================================ */
const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e=document.createElement(tag); if(cls)e.className=cls; if(html!=null)e.innerHTML=html; return e; };
const esc = s => (s||'').replace(/[&<>"]/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[ch]));
const initials = name => (name||'?').trim().split(/[\s+]+/).map(w=>w[0]).slice(0,2).join('').toUpperCase();
function statusChip(st){ const s=STATUS[st]||STATUS.todo; return `<span class="status-chip ${s.cls}">${s.label}</span>`; }
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(t._t); t._t=setTimeout(()=>t.classList.remove('show'),2200); }

// metadane kolumn (do badge'y najnowszych tasków)
const COL_META = {
  backlog:{n:'Backlog', c:'#8a8285'}, ready:{n:'Ready', c:'var(--gold)'},
  inprogress:{n:'In Progress', c:'var(--wine-bright)'}, blocked:{n:'Blocked', c:'var(--red)'}, done:{n:'Done', c:'var(--green)'},
};
function colBadge(k){ const m=COL_META[k]||COL_META.backlog; return `<span class="col-badge" style="--cbc:${m.c}">${m.n}</span>`; }
// najnowszy task danej osoby (po ts) w Kanbanie zespołu
function latestTaskFor(name){
  let best=null;
  COLS.forEach(col=>{ (state.agents[col.key]||[]).forEach(card=>{
    if(card.owner===name && (!best || (card.ts||0)>(best.card.ts||0))) best={card, col:col.key};
  }); });
  return best;
}

/* ============================================================
   RENDER: TABS
   ============================================================ */
function renderTabs(){
  const wrap = $('#tabs'); wrap.innerHTML='';
  TABS.forEach(t=>{
    const isActive = (t.key===activeTab) || (t.key==='clients' && activeTab.indexOf('client:')===0);
    const b = el('button','tab'+(isActive?' active':''));
    let count='';
    if(state.boards[t.key]){
      const n = Object.values(state.boards[t.key].columns).reduce((a,col)=>a+col.length,0);
      count = `<span class="count">${n}</span>`;
    } else if(t.key==='clients'){ count=`<span class="count">${state.clients.length}</span>`; }
    else if(t.key==='agents'){ const n=Object.values(state.agents).reduce((a,col)=>a+col.length,0); count=`<span class="count">${n}</span>`; }
    b.innerHTML = t.label + count;
    b.onclick = ()=>{ activeTab=t.key; render(); };
    wrap.appendChild(b);
  });
}

/* ============================================================
   RENDER: HOME
   ============================================================ */
function renderHome(){
  const v = $('#view'); v.innerHTML='';
  v.appendChild(el('div','view-head',`
    <div>
      <span class="mono">DigitalMap · Overview</span>
      <h1>Centrum Dowodzenia</h1>
      <p class="goal">Ogólny przegląd zadań firmy.</p>
    </div>`));

  // KPI
  const kpiDefs = [
    {k:'revenue', label:'Revenue', cls:'wine'},
    {k:'customers', label:'Customers', cls:'gold'},
    {k:'projects', label:'Active Projects', cls:''},
    {k:'blocked', label:'Blocked', cls:'wine'},
    {k:'focus', label:'Current Focus', cls:'gold small'},
  ];
  const grid = el('div','kpi-grid');
  kpiDefs.forEach(d=>{
    const box = el('div','kpi',`
      <div class="kpi-label">${d.label}</div>
      <div class="kpi-value ${d.cls} editable" contenteditable="true" data-kpi="${d.k}">${esc(state.kpi[d.k])}</div>`);
    grid.appendChild(box);
  });
  v.appendChild(grid);

  // This Week Focus (w sekcji, dla równych odstępów)
  const focusSection = el('div','section');
  focusSection.appendChild(sectionTitle('🔥 This Week Focus','Tylko 3–5 rzeczy.', ()=>openFocusModal()));
  const focus = el('div','focus-table');
  focus.appendChild(el('div','focus-row header',`<span>Priorytet</span><span class="h-owner">Owner</span><span>Status</span><span></span>`));
  state.weekFocus.forEach(f=>{
    const r = el('div','focus-row');
    r.innerHTML = `
      <span class="f-title">${esc(f.title)}</span>
      <span class="f-owner f-owner-cell">${esc(f.owner)}</span>
      <span>${statusChip(f.status)}</span>
      <button class="row-del" data-del-focus="${f.id}">✕</button>`;
    r.querySelector('.f-title').onclick = ()=>openFocusModal(f);
    r.querySelector('.f-owner').onclick = ()=>openFocusModal(f);
    focus.appendChild(r);
  });
  if(!state.weekFocus.length) focus.appendChild(el('div','empty','Brak zadań na ten tydzień.'));
  focusSection.appendChild(focus);
  v.appendChild(focusSection);

  // General Tasks (mini kanban)
  const gt = el('div','section');
  gt.appendChild(sectionTitle('📌 General Tasks','Administracja firmowa'));
  gt.appendChild(renderBoard('general', state.general));
  v.appendChild(gt);

  // Blockers
  const blSection = el('div','section');
  blSection.appendChild(sectionTitle('🚨 Blockers', null, ()=>openBlockerModal()));
  const bl = el('div','focus-table');
  bl.appendChild(el('div','focus-row blocker-row header',`<span>Problem</span><span>Owner</span><span class="h-wait">Czeka na</span><span></span>`));
  state.blockers.forEach(b=>{
    const r = el('div','focus-row blocker-row');
    r.innerHTML = `
      <span class="f-title">${esc(b.problem)}</span>
      <span class="f-owner">${esc(b.owner)}</span>
      <span class="f-owner b-wait">${esc(b.waiting)}</span>
      <button class="row-del" data-del-blocker="${b.id}">✕</button>`;
    r.querySelector('.f-title').onclick = ()=>openBlockerModal(b);
    bl.appendChild(r);
  });
  if(!state.blockers.length) bl.appendChild(el('div','empty','Brak blokerów. 🎉'));
  blSection.appendChild(bl);
  v.appendChild(blSection);

  // wire up
  v.querySelectorAll('[data-kpi]').forEach(node=>{
    node.addEventListener('blur',()=>{ state.kpi[node.dataset.kpi]=node.textContent.trim(); save(); });
    node.addEventListener('keydown',e=>{ if(e.key==='Enter'){e.preventDefault();node.blur();} });
  });
  v.querySelectorAll('[data-del-focus]').forEach(b=>b.onclick=()=>{ state.weekFocus=state.weekFocus.filter(x=>x.id!==b.dataset.delFocus); save(); render(); });
  v.querySelectorAll('[data-del-blocker]').forEach(b=>b.onclick=()=>{ state.blockers=state.blockers.filter(x=>x.id!==b.dataset.delBlocker); save(); render(); });
}

function section(title, hint, onAdd){
  const s = el('div','section');
  s.appendChild(sectionTitle(title, hint, onAdd));
  return s;
}
function sectionTitle(title, hint, onAdd){
  const t = el('div','section-title');
  t.innerHTML = `<h2>${title} ${hint?`<span class="hint">${hint}</span>`:''}</h2>`;
  if(onAdd){
    const btn = el('button','btn-add',`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg> Dodaj`);
    btn.onclick = onAdd; t.appendChild(btn);
  }
  return t;
}

/* ============================================================
   RENDER: KANBAN BOARD (generyczny)
   scope = 'general' | 'sales' | 'marketing' | 'client:ID' | ...
   ============================================================ */
function renderBoard(scope, data){
  const board = el('div','board');
  COLS.forEach(col=>{
    const cards = data[col.key] || [];
    const column = el('div','column '+col.cls);
    column.dataset.col = col.key;
    column.dataset.scope = scope;
    const wipWarn = (col.key==='inprogress' && cards.length>WIP_LIMIT) ? ' wip-warn' : '';
    column.appendChild(el('div','col-head',`
      <span class="col-name"><span class="col-dot"></span>${col.name}</span>
      <span class="col-count${wipWarn}">${cards.length}</span>`));
    cards.forEach(card=>column.appendChild(renderCard(card, scope, col.key)));
    const add = el('button','col-add',`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" style="width:12px;height:12px"><path d="M12 5v14M5 12h14"/></svg> Karta`);
    add.onclick = ()=>openCardModal(scope, col.key);
    column.appendChild(add);

    // drag targets
    column.addEventListener('dragover', e=>{ e.preventDefault(); column.classList.add('drag-over'); });
    column.addEventListener('dragleave', ()=>column.classList.remove('drag-over'));
    column.addEventListener('drop', e=>{ e.preventDefault(); column.classList.remove('drag-over'); handleDrop(scope, col.key); });
    board.appendChild(column);
  });
  return board;
}

let dragData = null;
function renderCard(card, scope, colKey){
  const c = el('div','card');
  c.draggable = true;
  const tags = (card.tags||[]).map(t=>{
    if(t==='exp') return `<span class="tag exp">Experiment</span>`;
    return `<span class="tag">${esc(t)}</span>`;
  }).join('');
  c.innerHTML = `
    <button class="card-edit">✎</button>
    <div class="card-title">${esc(card.title)}</div>
    ${card.next?`<div class="card-next">${esc(card.next)}</div>`:''}
    <div class="card-foot">
      ${card.owner?`<span class="card-owner"><span class="avatar">${initials(card.owner)}</span>${esc(card.owner)}</span>`:'<span></span>'}
    </div>
    ${tags?`<div class="card-tags">${tags}</div>`:''}`;
  c.querySelector('.card-edit').onclick = e=>{ e.stopPropagation(); openCardModal(scope, colKey, card); };
  c.addEventListener('dragstart', ()=>{ dragData={scope, colKey, id:card.id}; c.classList.add('dragging'); });
  c.addEventListener('dragend', ()=>c.classList.remove('dragging'));
  return c;
}
function handleDrop(scope, targetCol){
  if(!dragData || dragData.scope!==scope) return;
  const src = getColumns(scope);
  const arr = src[dragData.colKey];
  const idx = arr.findIndex(x=>x.id===dragData.id);
  if(idx<0) return;
  const [card] = arr.splice(idx,1);
  src[targetCol].push(card);
  dragData = null;
  save(); render();
}
function getColumns(scope){
  if(scope==='general') return state.general;
  if(scope==='agents') return state.agents;
  if(scope.indexOf('client:')===0){
    const cl = state.clients.find(x=>x.id===scope.slice(7));
    return cl ? cl.columns : null;
  }
  return state.boards[scope].columns;
}

/* ============================================================
   RENDER: BOARD VIEW (zakładka projektu)
   ============================================================ */
function renderBoardView(scope){
  const b = state.boards[scope];
  const v = $('#view'); v.innerHTML='';
  v.appendChild(el('div','view-head',`
    <div>
      <span class="mono">${b.icon} Project Board</span>
      <h1>${esc(b.name)}</h1>
      <p class="goal">${b.goal}</p>
    </div>`));

  if(b.flow){
    const meta = el('div','kanban-meta');
    const flow = el('div','kpi-flow');
    b.flow.forEach((f,i)=>{
      if(i>0) flow.appendChild(el('span','arrow','↓'.replace('↓','→')));
      flow.appendChild(el('div','step',`${esc(f.step)}${f.label?`<small>${esc(f.label)}</small>`:''}`));
    });
    meta.appendChild(flow);
    v.appendChild(meta);
  }
  v.appendChild(renderBoard(scope, b.columns));
}

/* ============================================================
   RENDER: CLIENTS
   ============================================================ */
function renderClients(){
  const v = $('#view'); v.innerHTML='';
  const head = el('div','view-head',`
    <div>
      <span class="mono">👥 Client Projects</span>
      <h1>Klienci</h1>
    </div>`);
  const addBtn = el('button','btn btn-solid',`+ Klient`);
  addBtn.onclick = ()=>openClientModal();
  head.appendChild(addBtn);
  v.appendChild(head);

  const grid = el('div','client-grid');
  state.clients.forEach(cl=>{
    const k = cl.columns;
    const card = el('div','client-card client-card-clickable');
    card.innerHTML = `
      <button class="card-edit-abs">✎</button>
      <h3>${esc(cl.name)}</h3>
      <div class="client-meta">
        <div class="client-meta-row"><span class="lbl">Status</span><span class="val">${statusChip(cl.status)}</span></div>
      </div>
      <div class="client-note client-stats">
        <span><b>B</b> ${k.backlog.length}</span>
        <span><b>R</b> ${k.ready.length}</span>
        <span><b>IP</b> ${k.inprogress.length}</span>
        <span><b>BL</b> ${k.blocked.length}</span>
        <span><b>D</b> ${k.done.length}</span>
      </div>`;
    card.onclick = ()=>{ activeTab='client:'+cl.id; render(); };
    card.querySelector('.card-edit-abs').onclick = e=>{ e.stopPropagation(); openClientModal(cl); };
    grid.appendChild(card);
  });
  if(!state.clients.length) grid.appendChild(el('div','empty','Brak klientów jeszcze.'));
  v.appendChild(grid);
}

function renderClientBoard(id){
  const cl = state.clients.find(x=>x.id===id);
  if(!cl){ activeTab='clients'; return render(); }
  const v = $('#view'); v.innerHTML='';
  const head = el('div','view-head');
  head.innerHTML = `
    <div>
      <button class="back-btn">← Klienci</button>
      <span class="mono">👥 Klient · Kanban</span>
      <h1>${esc(cl.name)}</h1>
      <p class="goal">Co jest do zrobienia dla tego klienta.</p>
    </div>
    <span>${statusChip(cl.status)}</span>`;
  head.querySelector('.back-btn').onclick = ()=>{ activeTab='clients'; render(); };
  v.appendChild(head);
  v.appendChild(renderBoard('client:'+id, cl.columns));
}

/* ============================================================
   RENDER: AGENTS
   ============================================================ */
function renderAgents(){
  const v = $('#view'); v.innerHTML='';
  const head = el('div','view-head',`
    <div>
      <span class="mono">🤖 Agent Board</span>
      <h1>Agents</h1>
      <p class="goal">Najnowszy task każdej osoby u góry, wszystko razem w jednym Kanbanie.</p>
    </div>`);
  const addTask = el('button','btn btn-solid',`+ Zadanie`);
  addTask.onclick = ()=>openCardModal('agents','backlog');
  head.appendChild(addTask);
  v.appendChild(head);

  // ---- GÓRA: najnowszy task każdej osoby ----
  const teamSection = el('div','section');
  const tt = el('div','section-title');
  tt.innerHTML = `<h2>👥 Zespół <span class="hint">najnowszy task każdej osoby</span></h2>`;
  const addPerson = el('button','btn-add',`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 5v14M5 12h14"/></svg> Osoba`);
  addPerson.onclick = ()=>openTeamModal();
  tt.appendChild(addPerson);
  teamSection.appendChild(tt);

  const board = el('div','agent-board');
  board.appendChild(el('div','agent-row header',`<span>Osoba</span><span class="h-area">Rola</span><span class="h-task">Najnowszy task</span><span>Gdzie</span><span></span>`));
  state.team.forEach(m=>{
    const latest = latestTaskFor(m.name);
    const r = el('div','agent-row');
    r.innerHTML = `
      <span class="agent-name"><span class="avatar">${initials(m.name)}</span>${esc(m.name)}</span>
      <span class="agent-area">${esc(m.role)}</span>
      <span class="agent-task">${latest?esc(latest.card.title):'<span style="opacity:.4">—</span>'}</span>
      <span>${latest?colBadge(latest.col):''}</span>
      <span style="display:flex;gap:4px;justify-content:flex-end">
        <button class="row-icon" data-add="${esc(m.name)}" title="Dodaj task dla ${esc(m.name)}">＋</button>
        <button class="row-icon" data-edit="${m.id}" title="Edytuj osobę">✎</button>
      </span>`;
    r.querySelector('[data-add]').onclick = ()=>openCardModal('agents','backlog', null, m.name);
    r.querySelector('[data-edit]').onclick = ()=>openTeamModal(m);
    board.appendChild(r);
  });
  if(!state.team.length) board.appendChild(el('div','empty','Brak osób w zespole.'));
  teamSection.appendChild(board);
  v.appendChild(teamSection);

  // ---- DÓŁ: wspólny Kanban ----
  const kb = el('div','section');
  kb.appendChild(sectionTitle('🗂️ Wspólny Kanban','wszystkie taski zespołu'));
  kb.appendChild(renderBoard('agents', state.agents));
  v.appendChild(kb);
}

/* ============================================================
   MODALE
   ============================================================ */
const overlay = $('#modalOverlay');
const modal = $('#modal');
function closeModal(){ overlay.classList.remove('open'); modal.innerHTML=''; }
overlay.addEventListener('click', e=>{ if(e.target===overlay) closeModal(); });
document.addEventListener('keydown', e=>{ if(e.key==='Escape') closeModal(); });

function statusPicker(current){
  return `<div class="status-picker" data-status="${current||'todo'}">${
    Object.entries(STATUS).map(([k,s])=>`<button type="button" class="status-opt${k===(current||'todo')?' sel':''}" data-st="${k}">${s.label}</button>`).join('')
  }</div>`;
}
function wireStatusPicker(){
  modal.querySelectorAll('.status-opt').forEach(b=>b.onclick=()=>{
    const p = b.closest('.status-picker');
    p.querySelectorAll('.status-opt').forEach(x=>x.classList.remove('sel'));
    b.classList.add('sel'); p.dataset.status = b.dataset.st;
  });
}

// KANBAN CARD
function openCardModal(scope, colKey, card, presetOwner){
  const isEdit = !!card;
  const tags = (card?.tags||[]).filter(t=>t!=='exp');
  const isExp = (card?.tags||[]).includes('exp');
  const ownerVal = card?.owner || presetOwner || '';
  // dla Kanbanu zespołu owner = wybór z rostera
  const ownerField = (scope==='agents')
    ? `<div class="field"><label>Owner</label><select id="m-owner"><option value="">— nikt —</option>${state.team.map(m=>`<option value="${esc(m.name)}"${m.name===ownerVal?' selected':''}>${esc(m.name)}</option>`).join('')}</select></div>`
    : `<div class="field"><label>Owner</label><input id="m-owner" value="${esc(ownerVal)}" placeholder="Kto?"></div>`;
  modal.innerHTML = `
    <h3>${isEdit?'Edytuj kartę':'Nowa karta'}<button class="modal-close">×</button></h3>
    <div class="field"><label>Tytuł</label><input id="m-title" value="${esc(card?.title||'')}" placeholder="Co trzeba zrobić?"></div>
    <div class="field-2">
      ${ownerField}
      <div class="field"><label>Kolumna</label><select id="m-col">${COLS.map(x=>`<option value="${x.key}"${x.key===colKey?' selected':''}>${x.name}</option>`).join('')}</select></div>
    </div>
    <div class="field"><label>Next step</label><input id="m-next" value="${esc(card?.next||'')}" placeholder="Najbliższy konkretny krok"></div>
    <div class="field"><label>Tagi <span style="text-transform:none;letter-spacing:0;opacity:.6">(oddziel przecinkiem)</span></label><input id="m-tags" value="${esc(tags.join(', '))}" placeholder="np. pilot, A/B"></div>
    <div class="field"><label><input type="checkbox" id="m-exp" ${isExp?'checked':''} style="width:auto;vertical-align:-1px;margin-right:6px"> Oznacz jako Experiment</label></div>
    <div class="modal-actions">
      ${isEdit?'<button class="btn btn-danger" id="m-del">Usuń</button>':''}
      <button class="btn" id="m-cancel">Anuluj</button>
      <button class="btn-solid" id="m-save">${isEdit?'Zapisz':'Dodaj'}</button>
    </div>`;
  overlay.classList.add('open');
  $('#m-title').focus();
  modal.querySelector('.modal-close').onclick = closeModal;
  $('#m-cancel').onclick = closeModal;
  $('#m-save').onclick = ()=>{
    const title = $('#m-title').value.trim(); if(!title) return $('#m-title').focus();
    let tg = $('#m-tags').value.split(',').map(s=>s.trim()).filter(Boolean);
    if($('#m-exp').checked) tg.push('exp');
    const newCol = $('#m-col').value;
    const cols = getColumns(scope);
    if(isEdit){
      // remove from old col
      Object.values(cols).forEach(arr=>{ const i=arr.findIndex(x=>x.id===card.id); if(i>=0)arr.splice(i,1); });
      Object.assign(card,{title, owner:$('#m-owner').value.trim(), next:$('#m-next').value.trim(), tags:tg});
      cols[newCol].push(card);
    } else {
      cols[newCol].push({id:'c'+(uid++), title, owner:$('#m-owner').value.trim(), next:$('#m-next').value.trim(), tags:tg, ts:nextTs()});
    }
    save(); closeModal(); render(); toast(isEdit?'Zapisano':'Dodano kartę');
  };
  if(isEdit) $('#m-del').onclick = ()=>{
    const cols=getColumns(scope);
    Object.values(cols).forEach(arr=>{ const i=arr.findIndex(x=>x.id===card.id); if(i>=0)arr.splice(i,1); });
    save(); closeModal(); render(); toast('Usunięto');
  };
}

// WEEK FOCUS
function openFocusModal(item){
  const isEdit=!!item;
  modal.innerHTML = `
    <h3>${isEdit?'Edytuj priorytet':'Nowy priorytet'}<button class="modal-close">×</button></h3>
    <div class="field"><label>Priorytet</label><input id="m-title" value="${esc(item?.title||'')}" placeholder="Co jest ważne w tym tygodniu?"></div>
    <div class="field"><label>Owner</label><input id="m-owner" value="${esc(item?.owner||'')}" placeholder="Kto?"></div>
    <div class="field"><label>Status</label>${statusPicker(item?.status)}</div>
    <div class="modal-actions">
      ${isEdit?'<button class="btn btn-danger" id="m-del">Usuń</button>':''}
      <button class="btn" id="m-cancel">Anuluj</button>
      <button class="btn-solid" id="m-save">${isEdit?'Zapisz':'Dodaj'}</button>
    </div>`;
  overlay.classList.add('open'); $('#m-title').focus(); wireStatusPicker();
  modal.querySelector('.modal-close').onclick=closeModal; $('#m-cancel').onclick=closeModal;
  $('#m-save').onclick=()=>{
    const title=$('#m-title').value.trim(); if(!title)return $('#m-title').focus();
    const st=modal.querySelector('.status-picker').dataset.status;
    if(isEdit) Object.assign(item,{title,owner:$('#m-owner').value.trim(),status:st});
    else state.weekFocus.push({id:'w'+Date.now(),title,owner:$('#m-owner').value.trim(),status:st});
    save(); closeModal(); render();
  };
  if(isEdit) $('#m-del').onclick=()=>{ state.weekFocus=state.weekFocus.filter(x=>x.id!==item.id); save(); closeModal(); render(); };
}

// BLOCKER
function openBlockerModal(item){
  const isEdit=!!item;
  modal.innerHTML=`
    <h3>${isEdit?'Edytuj blocker':'Nowy blocker'}<button class="modal-close">×</button></h3>
    <div class="field"><label>Problem</label><input id="m-title" value="${esc(item?.problem||'')}" placeholder="Co blokuje?"></div>
    <div class="field-2">
      <div class="field"><label>Owner</label><input id="m-owner" value="${esc(item?.owner||'')}"></div>
      <div class="field"><label>Czeka na</label><input id="m-wait" value="${esc(item?.waiting||'')}"></div>
    </div>
    <div class="modal-actions">
      ${isEdit?'<button class="btn btn-danger" id="m-del">Usuń</button>':''}
      <button class="btn" id="m-cancel">Anuluj</button>
      <button class="btn-solid" id="m-save">${isEdit?'Zapisz':'Dodaj'}</button>
    </div>`;
  overlay.classList.add('open'); $('#m-title').focus();
  modal.querySelector('.modal-close').onclick=closeModal; $('#m-cancel').onclick=closeModal;
  $('#m-save').onclick=()=>{
    const problem=$('#m-title').value.trim(); if(!problem)return $('#m-title').focus();
    if(isEdit) Object.assign(item,{problem,owner:$('#m-owner').value.trim(),waiting:$('#m-wait').value.trim()});
    else state.blockers.push({id:'b'+Date.now(),problem,owner:$('#m-owner').value.trim(),waiting:$('#m-wait').value.trim()});
    save(); closeModal(); render();
  };
  if(isEdit) $('#m-del').onclick=()=>{ state.blockers=state.blockers.filter(x=>x.id!==item.id); save(); closeModal(); render(); };
}

// CLIENT
function openClientModal(cl){
  const isEdit=!!cl;
  modal.innerHTML=`
    <h3>${isEdit?'Edytuj klienta':'Nowy klient'}<button class="modal-close">×</button></h3>
    <div class="field"><label>Nazwa</label><input id="m-name" value="${esc(cl?.name||'')}"></div>
    <div class="field"><label>Status</label>${statusPicker(cl?.status||'parked')}</div>
    ${isEdit?'':'<p style="font-size:0.82rem;color:var(--text-dim);margin-top:-4px">Nowy klient dostanie podstawową checklistę w Backlogu.</p>'}
    <div class="modal-actions">
      ${isEdit?'<button class="btn btn-danger" id="m-del">Usuń</button>':''}
      <button class="btn" id="m-cancel">Anuluj</button>
      <button class="btn-solid" id="m-save">${isEdit?'Zapisz':'Dodaj'}</button>
    </div>`;
  overlay.classList.add('open'); $('#m-name').focus(); wireStatusPicker();
  modal.querySelector('.modal-close').onclick=closeModal; $('#m-cancel').onclick=closeModal;
  $('#m-save').onclick=()=>{
    const name=$('#m-name').value.trim(); if(!name)return $('#m-name').focus();
    const st=modal.querySelector('.status-picker').dataset.status;
    if(isEdit){ Object.assign(cl,{name,status:st}); }
    else { state.clients.push({id:'cl'+Date.now(),name,status:st,columns:DEFAULT_CLIENT_TASKS()}); }
    save(); closeModal(); render();
  };
  if(isEdit) $('#m-del').onclick=()=>{ state.clients=state.clients.filter(x=>x.id!==cl.id); save(); closeModal(); render(); };
}

// TEAM (osoba w rosterze)
function openTeamModal(m){
  const isEdit=!!m;
  modal.innerHTML=`
    <h3>${isEdit?'Edytuj osobę':'Nowa osoba'}<button class="modal-close">×</button></h3>
    <div class="field"><label>Imię</label><input id="m-name" value="${esc(m?.name||'')}"></div>
    <div class="field"><label>Rola</label><input id="m-role" value="${esc(m?.role||'')}" placeholder="np. Sales Manager"></div>
    <div class="modal-actions">
      ${isEdit?'<button class="btn btn-danger" id="m-del">Usuń</button>':''}
      <button class="btn" id="m-cancel">Anuluj</button>
      <button class="btn-solid" id="m-save">${isEdit?'Zapisz':'Dodaj'}</button>
    </div>`;
  overlay.classList.add('open'); $('#m-name').focus();
  modal.querySelector('.modal-close').onclick=closeModal; $('#m-cancel').onclick=closeModal;
  $('#m-save').onclick=()=>{
    const name=$('#m-name').value.trim(); if(!name)return $('#m-name').focus();
    const role=$('#m-role').value.trim();
    if(isEdit){
      const old=m.name;
      Object.assign(m,{name,role});
      // przepnij ownera na istniejących kartach, jeśli zmieniono imię
      if(old!==name) COLS.forEach(col=>state.agents[col.key].forEach(cd=>{ if(cd.owner===old) cd.owner=name; }));
    } else {
      state.team.push({id:'t'+Date.now(),name,role});
    }
    save(); closeModal(); render();
  };
  if(isEdit) $('#m-del').onclick=()=>{
    if(confirm(`Usunąć ${m.name} z zespołu? Jej taski zostaną (bez przypisania).`)){
      state.team=state.team.filter(x=>x.id!==m.id);
      save(); closeModal(); render();
    }
  };
}

/* ============================================================
   EKSPORT / IMPORT / RESET
   ============================================================ */
$('#exportBtn').onclick = ()=>{
  const blob = new Blob([JSON.stringify(state,null,2)],{type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'digitalmap-'+new Date().toISOString().slice(0,10)+'.json';
  a.click(); URL.revokeObjectURL(a.href);
  toast('Pobrano kopię');
};
$('#importBtn').onclick = ()=>$('#importFile').click();
$('#importFile').onchange = e=>{
  const file = e.target.files[0]; if(!file) return;
  const r = new FileReader();
  r.onload = ()=>{ try{ state = migrate(JSON.parse(r.result)); seedUid(); save(); render(); toast('Wczytano dane'); }catch(err){ toast('Błędny plik'); } };
  r.readAsText(file); e.target.value='';
};
$('#resetBtn').onclick = ()=>{
  if(confirm('Przywrócić dane wyjściowe? Twoje zmiany zostaną nadpisane.')){
    state = clone(SEED); seedUid(); save(); render(); toast('Zresetowano');
  }
};

/* ============================================================
   GŁÓWNY RENDER
   ============================================================ */
function render(){
  renderTabs();
  if(activeTab==='home') renderHome();
  else if(activeTab==='clients') renderClients();
  else if(activeTab.indexOf('client:')===0) renderClientBoard(activeTab.slice(7));
  else if(activeTab==='agents') renderAgents();
  else if(state.boards[activeTab]) renderBoardView(activeTab);
  else { activeTab='home'; renderHome(); }
  window.scrollTo({top:0});
}

/* ============================================================
   START
   ============================================================ */
function migrate(s){
  // zabezpieczenia na wypadek starszej/niepełnej struktury danych
  if(!s.team) s.team = clone(SEED.team);
  if(Array.isArray(s.agents)) s.agents = clone(SEED.agents);   // stary format (lista) -> Kanban
  if(!s.agents || typeof s.agents!=='object') s.agents = clone(SEED.agents);
  COLS.forEach(col=>{ if(!Array.isArray(s.agents[col.key])) s.agents[col.key]=[]; });
  return s;
}
function setSyncBadge(){
  const b = $('#syncBadge');
  if(Store.mode==='supabase'){ b.textContent='☁ Chmura'; b.classList.add('cloud'); b.title='Dane zapisują się w Supabase'; }
  else { b.textContent='● Lokalnie'; b.title='Dane w tej przeglądarce (localStorage). Podłącz Supabase w config.js.'; }
}
async function boot(){
  setSyncBadge();
  const loaded = await Store.load();
  state = loaded ? migrate(loaded) : clone(SEED);
  seedUid();
  render();
}
boot();
