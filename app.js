// Local-only budgeting app (PWA-ready)
const KEY = 'casabudget.v1';

const defaultState = {
  categories: [
    { name: 'Agua', budgetYear: 200 },
    { name: 'Luz', budgetYear: 600 },
    { name: 'Gas', budgetYear: 400 },
    { name: 'Supermercado', budgetYear: 3600 },
    { name: 'Alquiler/Hipoteca', budgetYear: 8400 },
    { name: 'Nóminas', budgetYear: 30000 },
    { name: 'Transporte', budgetYear: 1200 },
    { name: 'Internet/Móvil', budgetYear: 600 },
    { name: 'Ocio', budgetYear: 1200 },
    { name: 'Salud', budgetYear: 500 },
    { name: 'Educación', budgetYear: 800 },
    { name: 'Otros', budgetYear: 500 }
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

function byMonth(dateStr){
  const d = new Date(dateStr);
  return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0');
}

function currentYear(){ return new Date().getFullYear(); }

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
  a.download = 'casabudget_backup.json';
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

// Categories CRUD
function renderCategories(){
  catTbody.innerHTML = '';
  movCat.innerHTML = '';
  state.categories.forEach((c, idx)=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${c.name}</td>
      <td><input type="number" step="0.01" value="${c.budgetYear}" data-idx="${idx}" class="budget-input"/></td>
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
      state.categories[i].budgetYear = parseFloat(e.target.value || '0');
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
}

addCatBtn.addEventListener('click', ()=>{
  const name = newCatInput.value.trim();
  if(!name) return;
  if(state.categories.find(c=>c.name.toLowerCase()===name.toLowerCase())){
    alert('La categoría ya existe');
    return;
  }
  state.categories.push({name, budgetYear: 0});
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
  const amt = parseFloat(movAmt.value||'0');
  if(!date || !cat || isNaN(amt)){
    alert('Completa fecha, categoría e importe');
    return;
  }
  state.movements.push({ id: crypto.randomUUID(), date, cat, desc, amt });
  movDesc.value=''; movAmt.value='';
  save();
});

// CSV import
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

function guessColumns(header){
  const map = {dateIdx: -1, descIdx: -1, amtIdx: -1};
  header.forEach((h, i)=>{
    const t = h.toLowerCase();
    if(map.dateIdx===-1 && (t.includes('fecha') || t.includes('date') || t.includes('valor') || t.includes('operation'))){ map.dateIdx=i; }
    if(map.descIdx===-1 && (t.includes('concepto') || t.includes('desc') || t.includes('description') || t.includes('detalle'))){ map.descIdx=i; }
    if(map.amtIdx===-1 && (t.includes('importe') || t.includes('amount') || t.includes('cargo') || t.includes('abono') || t.includes('valor'))){ map.amtIdx=i; }
  });
  if(map.dateIdx===-1) map.dateIdx = 0;
  if(map.descIdx===-1) map.descIdx = 1;
  if(map.amtIdx===-1) map.amtIdx = 2;
  return map;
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
  const map = guessColumns(header);
  const previewRows = rows.slice(1, Math.min(rows.length, 11));
  let html = '<table><thead><tr>';
  header.forEach(h=> html += `<th>${h}</th>`);
  html += '</tr></thead><tbody>';
  previewRows.forEach(r=>{
    html += '<tr>' + r.map(c=>`<td>${c}</td>`).join('') + '</tr>';
  });
  html += '</tbody></table>';
  html += `<p>Detectado: Fecha = columna ${map.dateIdx+1}, Descripción = ${map.descIdx+1}, Importe = ${map.amtIdx+1}</p>`;
  html += `<button id="btnDoImport">Importar ${rows.length-1} movimientos</button>`;
  div.innerHTML = html;

  document.getElementById('btnDoImport').addEventListener('click', ()=>{
    let imported = 0;
    for(let i=1;i<rows.length;i++){
      const r = rows[i];
      if(!r || r.length===0) continue;
      const date = normalizeDate(r[map.dateIdx]||'');
      const desc = (r[map.descIdx]||'').slice(0,200);
      let raw = (r[map.amtIdx]||'').replace(/\./g,'').replace(',','.');
      let amt = parseFloat(raw);
      if(isNaN(amt)) continue;
      state.movements.push({ id: crypto.randomUUID(), date, cat: 'Otros', desc, amt });
      imported++;
    }
    save();
    alert(`Importados ${imported} movimientos. Categoría asignada: "Otros" (puedes editar luego).`);
  });
}

// Summary
function renderSummary(){
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth()+1;
  const ym = y + '-' + String(m).padStart(2,'0');

  const sumMonth = state.movements.filter(x=> byMonth(x.date)===ym)
    .reduce((acc,x)=> acc + x.amt, 0);
  const sumYear = state.movements.filter(x=> new Date(x.date).getFullYear()===y)
    .reduce((acc,x)=> acc + x.amt, 0);
  const budgetYear = state.categories.reduce((acc,c)=> acc + (c.budgetYear||0), 0);
  const vs = sumYear - budgetYear;

  document.getElementById('kpiMes').textContent = fmtMoney(sumMonth);
  document.getElementById('kpiAnio').textContent = fmtMoney(sumYear);
  const elVs = document.getElementById('kpiVsPres');
  elVs.textContent = fmtMoney(vs);
  elVs.className = 'kpi-value ' + (vs>0?'positive':'negative');

  const tbody = document.querySelector('#catMonthTable tbody');
  tbody.innerHTML='';
  state.categories.forEach(c=>{
    const real = state.movements
      .filter(x=> x.cat===c.name && byMonth(x.date)===ym)
      .reduce((a,x)=> a+x.amt, 0);
    const objetivo = (c.budgetYear||0)/12;
    const pct = objetivo!==0 ? (real/objetivo)*100 : 0;
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${c.name}</td><td>${fmtMoney(real)}</td><td>${fmtMoney(objetivo)}</td><td>${pct.toFixed(0)}%</td>`;
    tbody.appendChild(tr);
  });

  const months = Array.from({length:12}, (_,i)=>String(i+1).padStart(2,'0'));
  const seriesThis = months.map(mm=>{
    const key = y + '-' + mm;
    return state.movements.filter(x=> byMonth(x.date)===key).reduce((a,x)=> a+x.amt, 0);
  });
  const seriesPrev = months.map(mm=>{
    const key = (y-1) + '-' + mm;
    return state.movements.filter(x=> byMonth(x.date)===key).reduce((a,x)=> a+x.amt, 0);
  });

  const ctx = document.getElementById('yearChart').getContext('2d');
  if(window._chart) window._chart.destroy();
  window._chart = new Chart(ctx, {
    type: 'line',
    data: {
      labels: months.map(m=> `${m}/${String(y).slice(2)}`),
      datasets: [
        { label: `Año ${y}`, data: seriesThis },
        { label: `Año ${y-1}`, data: seriesPrev }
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

renderAll();
