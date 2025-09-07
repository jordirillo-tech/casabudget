// CasaBudget mensual con header/logo + footer azul
const KEY = 'casabudget.mensual.v1';
const LOGO_KEY = 'casabudget.logo';
const VERSION = 'v1.0.0';

const monthNames = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

const defaultState = {
  categories: [
    { name: 'Hipoteca', budget: [-1600,-1600,-1600,-1600,-1600,-1600,-1600,-1600,-1600,-1600,-1600,-1600] },
    { name: 'Autònoms', budget: [-720,-720,-720,-720,-720,-720,-720,-720,-720,-720,-720,-720] },
    { name: 'Cole', budget: [-250,-250,-250,-250,-250,-250,-250,-250,-250,-250,-250,-250] },
    { name: 'Nóminas', budget: [3000,3000,3000,3000,3000,3000,3000,3000,3000,3000,3000,3000] },
    { name: 'Otros', budget: [0,0,0,0,0,0,0,0,0,0,0,0] }
  ],
  movements: []
};

let state = load();

function load(){
  try{
    const raw = localStorage.getItem(KEY);
    if(!raw){ return defaultState; }
    return JSON.parse(raw);
  }catch(e){
    console.error('Load error', e);
    return defaultState;
  }
}

function save(){
  localStorage.setItem(KEY, JSON.stringify(state));
  renderAll();
}

function fmtMoney(v){
  if (v === 0) return '0,00';
  const sign = v < 0 ? '-' : '';
  const abs = Math.abs(v);
  return sign + abs.toFixed(2).replace('.', ',');
}

function monthIndexFromDate(dateStr){
  const d = new Date(dateStr);
  return d.getMonth(); // 0..11
}

function currentYear(){ return new Date().getFullYear(); }
function currentMonth(){ return new Date().getMonth(); } // 0..11

// Header utils
function setToday(){
  const d = new Date();
  const dd = String(d.getDate()).padStart(2,'0');
  const mm = String(d.getMonth()+1).padStart(2,'0');
  const yy = d.getFullYear();
  document.getElementById('todaySpan').textContent = `${dd}/${mm}/${yy}`;
}
function initLogo(){
  const dataUrl = localStorage.getItem(LOGO_KEY);
  const img = document.getElementById('logoImg');
  if(dataUrl){ img.src = dataUrl; }
  document.getElementById('btnLogo').addEventListener('click', ()=> document.getElementById('logoFile').click());
  document.getElementById('logoFile').addEventListener('change', (e)=>{
    const file = e.target.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = ()=>{
      const dataUrl = reader.result;
      localStorage.setItem(LOGO_KEY, dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

// UI hooks
const catTbody = document.querySelector('#catTable tbody');
const movTbody = document.querySelector('#movTable tbody');
const movCat = document.querySelector('#movCat');
const addCatBtn = document.querySelector('#addCat');
const newCatInput = document.querySelector('#newCat');
const addMovBtn = document.querySelector('#addMov');
const movDate = document.querySelector('#movDate');
const movDesc = document.querySelector('#movDesc');
const movAmt = document.querySelector('#movAmt');
const movNotes = document.querySelector('#movNotes');
const yearSel = document.querySelector('#yearSel');
const monthSel = document.querySelector('#monthSel');

function initYM(){
  const yNow = currentYear();
  yearSel.innerHTML = '';
  for(let y=yNow-2;y<=yNow+1;y++){
    const opt = document.createElement('option'); opt.value=y; opt.textContent=y;
    if(y===yNow) opt.selected=true;
    yearSel.appendChild(opt);
  }
  monthSel.innerHTML='';
  monthNames.forEach((m,idx)=>{
    const opt = document.createElement('option'); opt.value=idx; opt.textContent=m;
    if(idx===currentMonth()) opt.selected=true;
    monthSel.appendChild(opt);
  });
  yearSel.addEventListener('change', renderAll);
  monthSel.addEventListener('change', renderAll);
}

// Tabs
document.querySelectorAll('.tab').forEach(btn => {
  btn.addEventListener('click', e => {
    document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c=>c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab).classList.add('active');
  });
});

// Backup/Restore
document.getElementById('btnBackup').addEventListener('click', ()=>{
  const blob = new Blob([JSON.stringify(state, null, 2)], {type: 'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'casabudget_mensual_backup.json';
  a.click();
});

document.getElementById('btnRestore').addEventListener('click', ()=>{
  document.getElementById('restoreFile').click();
});
document.getElementById('restoreFile').addEventListener('change', (e)=>{
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = ()=>{
    try{
      const data = JSON.parse(reader.result);
      if(!data.categories || !data.movements) throw new Error('Formato inválido');
      state = data;
      save();
      alert('Datos importados');
    }catch(err){
      alert('Error al importar: ' + err.message);
    }
  };
  reader.readAsText(file);
});

// Template CSV
document.getElementById('btnExportTemplate').addEventListener('click', ()=>{
  const header = ['Data','Tipo','Descripción','Import','Comentaris','Mes'];
  const csv = header.join(',') + '\n' + '2025-01-05,Hipoteca,Recibo enero,-1600,,1\n';
  const blob = new Blob([csv], {type:'text/csv'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'Detall_template.csv';
  a.click();
});

// Categories CRUD
function renderCategories(){
  catTbody.innerHTML = '';
  movCat.innerHTML = '';
  state.categories.forEach((c, idx)=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${c.name}<br/><button class="month-copy" data-idx="${idx}">⇄ copiar a todos</button></td>
      ${c.budget.map((v,i)=>`<td><input type="number" step="0.01" value="${v}" data-idx="${idx}" data-month="${i}" class="budget-input"/></td>`).join('')}
      <td><button data-idx="${idx}" class="del-cat">Eliminar</button></td>
    `;
    catTbody.appendChild(tr);

    const opt = document.createElement('option');
    opt.value = c.name;
    opt.textContent = c.name;
    movCat.appendChild(opt);
  });

  // handlers
  catTbody.querySelectorAll('.budget-input').forEach(inp=>{
    inp.addEventListener('change', e=>{
      const i = +e.target.dataset.idx;
      const m = +e.target.dataset.month;
      state.categories[i].budget[m] = parseFloat(e.target.value || '0');
      save();
    });
  });
  catTbody.querySelectorAll('.del-cat').forEach(btn=>{
    btn.addEventListener('click', e=>{
      const i = +e.target.dataset.idx;
      const name = state.categories[i].name;
      if(!confirm(`Eliminar categoría "${name}"?`)) return;
      state.movements.forEach(m=>{ if(m.cat === name) m.cat = 'Otros'; });
      state.categories.splice(i,1);
      save();
    });
  });
  catTbody.querySelectorAll('.month-copy').forEach(btn=>{
    btn.addEventListener('click', e=>{
      const i = +e.target.dataset.idx;
      const first = state.categories[i].budget[0] || 0;
      state.categories[i].budget = Array(12).fill(first);
      save();
    });
  });
}

addCatBtn.addEventListener('click', ()=>{
  const name = newCatInput.value.trim();
  if(!name) return;
  if(state.categories.find(c=>c.name.toLowerCase()===name.toLowerCase())){
    alert('La categoría ya existe');
    return;
  }
  state.categories.push({name, budget: Array(12).fill(0)});
  newCatInput.value='';
  save();
});

// Movements
function renderMovements(){
  movTbody.innerHTML = '';
  const sorted = [...state.movements].sort((a,b)=> new Date(b.date) - new Date(a.date));
  sorted.forEach(m=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${m.date}</td>
      <td><span class="badge">${m.cat}</span></td>
      <td>${m.desc||''}</td>
      <td class="${m.amt<0?'negative':'positive'}">${fmtMoney(m.amt)}</td>
      <td>${m.notes||''}</td>
      <td><button data-id="${m.id}" class="del-mov">🗑</button></td>
    `;
    movTbody.appendChild(tr);
  });
  movTbody.querySelectorAll('.del-mov').forEach(btn=>{
    btn.addEventListener('click', e=>{
      const id = e.target.dataset.id;
      const i = state.movements.findIndex(x=>x.id===id);
      if(i>=0){
        state.movements.splice(i,1);
        save();
      }
    });
  });
}

addMovBtn.addEventListener('click', ()=>{
  const date = movDate.value;
  const cat = movCat.value;
  const desc = movDesc.value.trim();
  const notes = movNotes.value.trim();
  const amt = parseFloat(movAmt.value||'0');
  if(!date || !cat || isNaN(amt)){
    alert('Completa fecha, categoría e importe');
    return;
  }
  state.movements.push({ id: crypto.randomUUID(), date, cat, desc, amt, notes });
  movDesc.value=''; movAmt.value=''; movNotes.value='';
  save();
});

// CSV import (Detall)
document.getElementById('csvFile').addEventListener('change', (e)=>{
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = ()=>{
    const text = reader.result;
    const rows = parseCSV(text);
    showCSVPreview(rows);
  };
  reader.readAsText(file);
});

function parseCSV(text){
  const sep = text.indexOf(';')>-1 && (text.indexOf(',')===-1 || text.indexOf(';')<text.indexOf(',')) ? ';' : ',';
  const lines = text.split(/\r?\n/).filter(l=>l.trim().length>0);
  const rows = lines.map(line=>{
    const out = [];
    let cur='', inQ=false;
    for(let i=0;i<line.length;i++){
      const ch=line[i];
      if(ch==='\"'){ inQ=!inQ; continue; }
      if(ch===sep && !inQ){ out.push(cur); cur=''; } else { cur+=ch; }
    }
    out.push(cur);
    return out.map(x=>x.trim());
  });
  return rows;
}

function headerIndexMap(header){
  const find = (alts)=>{
    for(const a of alts){
      const idx = header.findIndex(h=> (h||'').toString().toLowerCase().includes(a));
      if(idx>=0) return idx;
    }
    return -1;
  };
  return {
    dateIdx: find(['data','fecha','date']),
    typeIdx: find(['tipo','category','categoría']),
    descIdx: find(['descr','descrip','concepto','descripcion','descripción']),
    amtIdx: find(['import','importe','amount']),
    notesIdx: find(['coment','notes']),
    mesIdx: find(['mes','month'])
  };
}

function normalizeDate(dstr){
  if(/^\d{2}\/\d{2}\/\d{4}$/.test(dstr)){
    const [dd,mm,yy]=dstr.split('/');
    return `${yy}-${mm}-${dd}`;
  }
  if(/^\d{4}-\d{2}-\d{2}$/.test(dstr)) return dstr;
  const d = new Date(dstr);
  if(!isNaN(d)) return d.toISOString().slice(0,10);
  return dstr;
}

function showCSVPreview(rows){
  const div = document.getElementById('csvPreview');
  if(rows.length===0){ div.innerHTML=''; return; }
  const header = rows[0];
  const map = headerIndexMap(header.map(h=> (h||'')+'' ));
  const previewRows = rows.slice(1, Math.min(rows.length, 11));
  let html = '<table><thead><tr>';
  header.forEach(h=> html += `<th>${h}</th>`);
  html += '</tr></thead><tbody>';
  previewRows.forEach(r=>{ html += '<tr>' + r.map(c=>`<td>${c}</td>`).join('') + '</tr>'; });
  html += '</tbody></table>';
  html += `<p class="small">Detectado → Fecha:${map.dateIdx+1}, Tipo:${map.typeIdx+1}, Descripción:${map.descIdx+1}, Importe:${map.amtIdx+1}, Comentarios:${map.notesIdx+1}, Mes:${map.mesIdx+1}</p>`;
  html += `<button id="btnDoImport">Importar ${rows.length-1} movimientos</button>`;
  div.innerHTML = html;

  document.getElementById('btnDoImport').addEventListener('click', ()=>{
    let imported = 0;
    for(let i=1;i<rows.length;i++){
      const r = rows[i];
      if(!r || r.length===0) continue;
      const date = normalizeDate(r[map.dateIdx]||'');
      const cat = (r[map.typeIdx]||'Otros').trim() || 'Otros';
      const desc = (r[map.descIdx]||'').slice(0,200);
      let raw = (r[map.amtIdx]||'').replace(/\./g,'').replace(',','.');
      let amt = parseFloat(raw);
      const notes = r[map.notesIdx]||'';
      if(isNaN(amt)) continue;
      if(!state.categories.find(c=>c.name.toLowerCase()===cat.toLowerCase())){
        state.categories.push({name:cat, budget:Array(12).fill(0)});
      }
      state.movements.push({ id: crypto.randomUUID(), date, cat, desc, amt, notes });
      imported++;
    }
    save();
    alert(`Importados ${imported} movimientos.`);
  });
}

// Summary
function renderSummary(){
  const y = +yearSel.value;
  const m = +monthSel.value; // 0..11

  const sumMonth = state.movements.filter(x=> {
      const d = new Date(x.date);
      return d.getFullYear()===y && d.getMonth()===m;
    }).reduce((acc,x)=> acc + x.amt, 0);

  const presMes = state.categories.reduce((acc,c)=> acc + (c.budget[m]||0), 0);
  const diff = sumMonth - presMes;

  document.getElementById('kpiMes').textContent = fmtMoney(sumMonth);
  document.getElementById('kpiPresMes').textContent = fmtMoney(presMes);
  const elDiff = document.getElementById('kpiDiff');
  elDiff.textContent = fmtMoney(diff);
  elDiff.className = 'kpi-value ' + (diff>0?'positive':'negative');

  // por categoría (mes)
  const tbody = document.querySelector('#catMonthTable tbody');
  tbody.innerHTML='';
  state.categories.forEach(c=>{
    const real = state.movements
      .filter(x=> {
        const d = new Date(x.date);
        return x.cat===c.name && d.getFullYear()===y && d.getMonth()===m;
      })
      .reduce((a,x)=> a+x.amt, 0);
    const objetivo = c.budget[m]||0;
    const pct = objetivo!==0 ? (real/objetivo)*100 : 0;
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${c.name}</td><td>${fmtMoney(real)}</td><td>${fmtMoney(objetivo)}</td><td>${pct.toFixed(0)}%</td>`;
    tbody.appendChild(tr);
  });

  // Chart: total real vs presupuesto por mes del año
  const months = Array.from({length:12}, (_,i)=>i);
  const realSeries = months.map(mm=> state.movements
    .filter(x=>{ const d=new Date(x.date); return d.getFullYear()===y && d.getMonth()===mm; })
    .reduce((a,x)=> a+x.amt,0));
  const presSeries = months.map(mm=> state.categories.reduce((a,c)=> a+(c.budget[mm]||0),0));

  const ctx = document.getElementById('yearChart').getContext('2d');
  if(window._chart) window._chart.destroy();
  window._chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: monthNames,
      datasets: [
        { label: `Real ${y}`, data: realSeries },
        { label: `Presupuesto ${y}`, data: presSeries }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false }
  });
}

function renderAll(){
  renderCategories();
  renderMovements();
  renderSummary();
}

// init
(function(){
  // header
  setToday();
  initLogo();
  // version in footer (already set in HTML as v1.0.0, but ensure const exists)
  // selectors
  initYM();
  renderAll();
})();
