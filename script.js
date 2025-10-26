// Departments default
const defaultDepts = [
  {name: 'CSE', color: '#ef4444', count: 6},
  {name: 'ECE', color: '#f97316', count: 6},
  {name: 'IT', color: '#eab308', count: 6},
  {name: 'MECH', color: '#10b981', count: 6},
  {name: 'CIVIL', color: '#3b82f6', count: 6},
];

function $(sel){return document.querySelector(sel);}
function $all(sel){return Array.from(document.querySelectorAll(sel));}

let departments = [];

function initDeptInputs(){
  const container = $('#deptInputs');
  container.innerHTML = '';
  departments.forEach((d, i) => {
    const row = document.createElement('div');
    row.className = 'dept-row';
    row.innerHTML = `
      <input type="text" class="dept-name" value="${d.name}" data-i="${i}" />
      <input type="color" class="dept-color" value="${d.color}" data-i="${i}" />
      <input type="number" class="dept-count" value="${d.count}" min="0" data-i="${i}" />
      <button class="remove" data-i="${i}">Remove</button>
    `;
    container.appendChild(row);
  });
  attachDeptEvents();
  renderLegend();
}

function attachDeptEvents(){
  $all('.dept-name').forEach(inp=> inp.oninput = (e)=> departments[+e.target.dataset.i].name = e.target.value);
  $all('.dept-color').forEach(inp=> inp.oninput = (e)=> departments[+e.target.dataset.i].color = e.target.value);
  $all('.dept-count').forEach(inp=> inp.oninput = (e)=> departments[+e.target.dataset.i].count = +e.target.value);
  $all('.remove').forEach(btn=> btn.onclick = (e)=> { departments.splice(+e.target.dataset.i,1); initDeptInputs(); });
}

function renderLegend(){
  const seatingArea = $('#seatingArea');
  const legend = document.createElement('div');
  legend.className = 'legend';
  departments.forEach(d => {
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.innerHTML = `<div class="color-box" style="background:${d.color}"></div><div>${d.name} — ${d.count}</div>`;
    legend.appendChild(item);
  });
  const oldLegend = seatingArea.querySelector('.legend');
  if(oldLegend) seatingArea.replaceChild(legend, oldLegend);
  else seatingArea.appendChild(legend);
}

function createDefaultIfEmpty(){
  if(departments.length === 0){
    departments = JSON.parse(JSON.stringify(defaultDepts));
  }
}

document.addEventListener('DOMContentLoaded', ()=>{
  departments = JSON.parse(JSON.stringify(defaultDepts));
  initDeptInputs();
  $('#addDept').onclick = ()=> { departments.push({name:'NEW', color:'#9ca3af', count:1}); initDeptInputs(); };
  $('#generate').onclick = generateSeating;
  $('#shuffle').onclick = ()=> { shuffleAndGenerate(true); };
  $('#download').onclick = downloadImage;
});

function downloadImage(){
  const area = $('#seatingArea');
  html2canvas(area).then(canvas=>{
    const link = document.createElement('a');
    link.download = 'seating-chart.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  });
}

function shuffleAndGenerate(randomize=false){
  departments.sort(()=> Math.random()-0.5);
  if(randomize){ departments.forEach(d=> d.count = Math.max(0, d.count)); }
  generateSeating();
}

function generateSeating(){
  const rows = +$('#rows').value;
  const cols = +$('#cols').value;
  createDefaultIfEmpty();
  const totalSeats = rows*cols;
  const sumCounts = departments.reduce((s,d)=> s + (parseInt(d.count)||0),0);
  const seatingArea = $('#seatingArea');
  seatingArea.innerHTML = '';
  if(sumCounts !== totalSeats){
    const alert = document.createElement('div');
    alert.className = 'alert';
    alert.textContent = `Total students (${sumCounts}) does not match grid capacity (${totalSeats}).`;
    seatingArea.appendChild(alert);
    renderLegend();
    return;
  }

  const grid = Array(rows).fill(null).map(()=> Array(cols).fill(null));
  const counts = {};
  departments.forEach(d=> counts[d.name] = d.count);

  function neighbors(r,c){
    const n = [];
    if(r>0) n.push(grid[r-1][c]);
    if(c>0) n.push(grid[r][c-1]);
    if(r<rows-1) n.push(grid[r+1][c]);
    if(c<cols-1) n.push(grid[r][c+1]);
    return n.filter(Boolean).map(x=> x.name);
  }

  const cells = [];
  for(let r=0;r<rows;r++) for(let c=0;c<cols;c++) cells.push([r,c]);
  let attempts = 0;
  const maxAttempts = 200000;

  function backtrack(idx){
    if(attempts++ > maxAttempts) return false;
    if(idx === cells.length) return true;
    const [r,c] = cells[idx];
    const cand = Object.keys(counts).filter(k=> counts[k] > 0 && !neighbors(r,c).includes(k))
      .sort((a,b)=> counts[b]-counts[a]);
    for(const name of cand){
      grid[r][c] = {name, color: departments.find(d=>d.name===name).color};
      counts[name]--;
      if(backtrack(idx+1)) return true;
      counts[name]++;
      grid[r][c] = null;
    }
    return false;
  }

  const possible = backtrack(0);
  if(!possible){
    const alert = document.createElement('div');
    alert.className = 'alert';
    alert.textContent = 'Rearrangement not possible for given input.';
    seatingArea.appendChild(alert);
    renderLegend();
    return;
  }

  const table = document.createElement('table');
  table.className = 'seating-grid';
  for(let r=0;r<rows;r++){
    const tr = document.createElement('tr');
    for(let c=0;c<cols;c++){
      const td = document.createElement('td');
      td.className = 'seat';
      const cell = grid[r][c];
      const roll = `R${String(r+1).padStart(2,'0')}${String(c+1).padStart(2,'0')}`;
      td.innerHTML = `<div class="roll">${roll}</div><div class="dept" style="background:${cell.color}">${cell.name}</div>`;
      tr.appendChild(td);
    }
    table.appendChild(tr);
  }
  seatingArea.appendChild(table);
  renderLegend();
}
