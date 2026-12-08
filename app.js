'use strict';
/* ---------- Utilidades y estado ---------- */
const K='gym.v1',$=s=>document.querySelector(s),DN=['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'];
const uid=()=>Math.random().toString(36).slice(2,9);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>{v=parseFloat(String(v).replace(',','.'));return isNaN(v)?0:v};
const fmt=s=>{s=Math.max(0,Math.ceil(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const rnd=v=>Math.round(v*10)/10,clone=o=>JSON.parse(JSON.stringify(o));
const e1=(k,r)=>r>0?k*(1+r/30):0; // Epley
let S=null,tab='home',vd=0,rd=0,px='',pm='kg',AC=null,WL=null,CP=[];
try{S=JSON.parse(localStorage.getItem(K))}catch(e){}
if(S&&!S.weeks)S=null;
const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(e){alert('No se pudieron guardar los datos. Exporta una copia cuanto antes.')}};
const W=()=>S.weeks[S.wk],D=()=>W().days[vd]||W().days[0];
const mk=()=>({id:uid(),name:'Nuevo ejercicio',sets:3,reps:10,kg:0,rest:S.cfg.rest,appr:0,note:'',log:[]});
const lg=e=>{while(e.log.length<e.sets)e.log.push({kg:e.kg,reps:e.reps,rir:'',done:false});return e.log.slice(0,e.sets)};
const ds=d=>{let t=0,n=0,v=0;d.ex.forEach(e=>lg(e).forEach(l=>{t++;if(l.done){n++;v+=num(l.kg)*num(l.reps)}}));return{t,n,v}};
const pct=s=>s.t?Math.round(100*s.n/s.t):0;
const el=r=>Math.floor(((r.pt||Date.now())-r.t0-r.pd)/1000);
const busy=()=>S.run?(alert('Termina el entrenamiento en curso antes de hacer este cambio.'),true):false;

/* ---------- Configuración inicial ---------- */
function setup(){
  $('#n').innerHTML='';
  $('#m').innerHTML=`<h1>Crea tu rutina</h1><p class=mu>Elige los días que entrenas y ponles nombre. Los ejercicios los añades después en Rutina.</p>`
  +DN.map((n,i)=>`<div class="c row"><label class=row style="flex:0 0 78px"><input type=checkbox id=ck${i} style="width:22px;min-height:22px;margin:0">${n}</label><input id=nm${i} placeholder="Ej: Pierna"></div>`).join('')
  +`<h2>Tiempos (segundos)</h2><div class="c g"><label class=mu>Calentamiento<input id=cw type=number inputmode=numeric value=300></label><label class=mu>Desplazamiento<input id=ct type=number inputmode=numeric value=60></label><label class=mu>Descanso<input id=cr type=number inputmode=numeric value=90></label></div><button class=p style="width:100%;min-height:56px" onclick="mkSetup()">Crear rutina</button>`;
}
function mkSetup(){
  const days=[];DN.forEach((n,i)=>{if($('#ck'+i).checked)days.push({id:uid(),name:$('#nm'+i).value.trim()||n,dow:i,ex:[]})});
  if(!days.length)return alert('Selecciona al menos un día de entrenamiento.');
  S={cfg:{warm:Math.round(num($('#cw').value)),travel:Math.round(num($('#ct').value)),rest:Math.round(num($('#cr').value))},weeks:[{days}],wk:0,run:null};
  save();tab='routine';R();
}

/* ---------- Inicio ---------- */
function home(){
  const w=W(),a=w.days.reduce((x,d)=>{const s=ds(d);return{n:x.n+s.n,t:x.t+s.t,v:x.v+s.v}},{n:0,t:0,v:0});
  const pv=S.weeks[S.wk-1],pvv=pv?pv.days.reduce((x,d)=>x+ds(d).v,0):0;
  let h=`<h1>Semana ${S.wk+1}</h1><div class=row><select onchange="S.wk=+this.value;save();R()">${S.weeks.map((_,i)=>`<option value=${i}${i==S.wk?' selected':''}>Semana ${i+1}</option>`).join('')}</select><button class=p onclick="newWeek()">+ Nueva semana</button></div>`;
  h+=`<h2>Resumen de la semana</h2><div class=c><div class=bar><i style="width:${pct(a)}%"></i></div><p>${a.n}/${a.t} series · ${pct(a)}% completado</p><p class=mu>Volumen ${Math.round(a.v)} kg${pvv?` (${a.v>=pvv?'+':''}${Math.round(100*(a.v-pvv)/pvv)}% vs semana anterior)`:''}</p></div>`;
  h+='<h2>Días</h2>'+w.days.map((d,i)=>{const s=ds(d);return `<div class=c onclick="vd=${i};tab='train';R()"><div class=row style="justify-content:space-between"><b>${esc(d.name)}</b><span class=mu style="flex:none">${DN[d.dow]}</span></div><div class=bar style="margin:10px 0"><i style="width:${pct(s)}%"></i></div><span class=mu>${s.n}/${s.t} series${d.time?' · '+Math.round(d.time/60)+' min':''}</span></div>`}).join('');
  if(!w.days.length)h+='<p class=mu>Esta semana no tiene días. Añádelos en Rutina.</p>';
  const hs=[];S.weeks.forEach((x,i)=>x.days.forEach(d=>{if(d.date)hs.push({d,i})}));
  hs.sort((a,b)=>b.d.date.localeCompare(a.d.date));
  if(hs.length)h+='<h2>Historial</h2>'+hs.slice(0,15).map(({d,i})=>{const s=ds(d),q=S.weeks[i-1]&&S.weeks[i-1].days.find(x=>x.name==d.name&&x.date),qv=q?ds(q).v:0;
    return `<div class=c><b>${esc(d.name)}</b> <span class=mu>S${i+1} · ${new Date(d.date).toLocaleDateString('es-ES')}</span><p class=mu>${Math.round(d.time/60)} min · ${s.n}/${s.t} series · ${Math.round(s.v)} kg${qv?` · ${s.v>=qv?'+':''}${Math.round(100*(s.v-qv)/qv)}% vs sesión anterior`:''}</p></div>`}).join('');
  if(S.weeks.length>1)h+=`<button class=dg style="width:100%;margin-top:14px" onclick="delWeek()">Eliminar semana ${S.wk+1}</button>`;
  return h;
}
function newWeek(){
  const c=clone(S.weeks[S.weeks.length-1]);
  c.days.forEach(d=>{delete d.time;delete d.date;d.ex.forEach(e=>{e.log=[]})});
  S.weeks.push(c);S.wk=S.weeks.length-1;save();R();
}
function delWeek(){
  if(busy())return;
  if(!confirm(`¿Eliminar la semana ${S.wk+1} y todos sus registros? No se puede deshacer.`))return;
  S.weeks.splice(S.wk,1);S.wk=Math.min(S.wk,S.weeks.length-1);save();R();
}

/* ---------- Rutina ---------- */
const E=i=>W().days[rd].ex[i];
function routine(){
  const w=W();if(rd>=w.days.length)rd=Math.max(0,w.days.length-1);const d=w.days[rd];
  let h=`<h1>Rutina</h1><p class=mu>Semana ${S.wk+1}. Los cambios no alteran las semanas anteriores.</p><div class=chips>${w.days.map((x,i)=>`<button class="${i==rd?'on':''}" onclick="rd=${i};R()">${esc(x.name)}</button>`).join('')}<button onclick="addDay()">+ Día</button></div>`;
  if(!d)return h;
  h+=`<div class=c><div class=row><input value="${esc(d.name)}" onchange="DX('name',this.value)"><select style="flex:0 0 90px" onchange="DX('dow',this.value)">${DN.map((n,i)=>`<option value=${i}${i==d.dow?' selected':''}>${n}</option>`).join('')}</select></div><div class=row style="margin-top:8px"><button onclick="dupDay()">Duplicar día</button><button class=dg onclick="delDay()">Eliminar día</button></div></div>`;
  h+=d.ex.map((e,i)=>`<div class=c><input value="${esc(e.name)}" onchange="X(${i},'name',this.value)"><div class=g style="margin:8px 0">${[['sets','Series'],['reps','Reps'],['kg','Kg'],['rest','Descanso s'],['appr','Aprox. s']].map(([k,t])=>`<label class=mu>${t}<input type=number inputmode=decimal step=any value="${e[k]}" onchange="X(${i},'${k}',this.value)"></label>`).join('')}</div><textarea rows=2 placeholder="Notas personales" onchange="X(${i},'note',this.value)">${esc(e.note)}</textarea><div class=row style="margin-top:8px"><button onclick="mv(${i},-1)" aria-label="Subir">↑</button><button onclick="mv(${i},1)" aria-label="Bajar">↓</button><button class=dg onclick="delEx(${i})" aria-label="Eliminar">✕</button></div><select style="margin-top:8px" onchange="cpEx(${i},this.value)"><option value="">Copiar a otro día…</option>${w.days.map((x,j)=>j==rd?'':`<option value=${j}>${esc(x.name)}</option>`).join('')}</select></div>`).join('');
  return h+`<button class=p style="width:100%" onclick="addEx()">+ Añadir ejercicio</button>`;
}
function X(i,k,v){
  const e=E(i);
  if(k=='name')e.name=v.trim()||'Ejercicio';
  else if(k=='note')e.note=v;
  else{v=Math.max(0,num(v));e[k]=k=='sets'?Math.max(1,Math.round(v)):v;if(k=='kg'||k=='reps')e.log.forEach(l=>{if(!l.done)l[k]=v})}
  save();if(k=='sets'||k=='name')R();
}
const DX=(k,v)=>{W().days[rd][k]=k=='dow'?+v:(v.trim()||'Día');save();R()};
function addEx(){W().days[rd].ex.push(mk());save();R()}
function delEx(i){if(busy())return;if(!confirm(`¿Eliminar "${E(i).name}" de esta semana y sus registros?`))return;W().days[rd].ex.splice(i,1);save();R()}
function mv(i,d){if(busy())return;const a=W().days[rd].ex,j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];save();R()}
function cpEx(i,j){if(j==='')return;const c=clone(E(i));c.id=uid();c.log=[];W().days[+j].ex.push(c);rd=+j;save();R()}
function addDay(){const w=W(),u=w.days.map(d=>d.dow),dow=[0,1,2,3,4,5,6].find(i=>!u.includes(i));w.days.push({id:uid(),name:'Nuevo día',dow:dow==null?0:dow,ex:[]});rd=w.days.length-1;save();R()}
function dupDay(){const w=W(),c=clone(w.days[rd]);c.id=uid();c.name+=' (copia)';delete c.time;delete c.date;c.ex.forEach(e=>{e.id=uid();e.log=[]});w.days.splice(rd+1,0,c);rd++;save();R()}
function delDay(){if(busy())return;const d=W().days[rd];if(!confirm(`¿Eliminar el día "${d.name}" de esta semana con todos sus registros?`))return;W().days.splice(rd,1);rd=0;save();R()}

/* ---------- Entrenar ---------- */
function prev(e){
  for(let i=S.wk-1;i>=0;i--){
    const x=S.weeks[i].days.flatMap(d=>d.ex).find(y=>y.name.toLowerCase()==e.name.toLowerCase()&&y.log.some(l=>l.done));
    if(x)return `Última (S${i+1}): `+x.log.filter(l=>l.done).map(l=>l.kg+'×'+l.reps).join(' · ');
  }
  return '';
}
function train(){
  if(S.run){S.wk=S.run.wk;vd=S.run.day}
  const w=W();if(!w.days.length)return '<h1>Entrenar</h1><p class=mu>Primero añade días en Rutina.</p>';
  if(vd>=w.days.length)vd=0;
  const d=w.days[vd],r=S.run,s=ds(d);
  let h=`<h1>${esc(d.name)} <span class=mu>S${S.wk+1}</span></h1>`;
  if(!r)h+=`<div class=chips>${w.days.map((x,i)=>`<button class="${i==vd?'on':''}" onclick="vd=${i};R()">${esc(x.name)}</button>`).join('')}</div>`;
  h+=r?tp():`<button class=p style="width:100%;min-height:60px;font-size:18px" onclick="start()">EMPEZAR ENTRENAMIENTO</button>`;
  h+=`<div class=bar style="margin:14px 0 4px"><i style="width:${pct(s)}%"></i></div><p class=mu>${s.n}/${s.t} series · ${pct(s)}% completado${d.time?` · última sesión ${Math.round(d.time/60)} min`:''}</p>`;
  if(!d.ex.length)h+='<p class=mu>Este día no tiene ejercicios. Añádelos en Rutina.</p>';
  h+=d.ex.map((e,i)=>{const p=prev(e);return `<div class="c${r&&r.ei==i?' cur':''}"><b>${esc(e.name)}</b>${p?`<div class=mu>${esc(p)}</div>`:''}${e.note?`<div class=mu>Nota: ${esc(e.note)}</div>`:''}<div class="set hd"><span></span><span>KG</span><span>REPS</span><span>RIR</span><span></span></div>${lg(e).map((l,j)=>`<div class="set${l.done?' d':''}${r&&r.ei==i&&r.si==j&&r.ph=='set'?' now':''}"><span class=mu>${j+1}</span><input type=number inputmode=decimal step=any value="${l.kg}" onchange="L(${i},${j},'kg',this.value)"><input type=number inputmode=numeric value="${l.reps}" onchange="L(${i},${j},'reps',this.value)"><input type=number inputmode=numeric min=0 value="${l.rir}" onchange="L(${i},${j},'rir',this.value)"><button class=ck onclick="tg(${i},${j})" aria-label="Completar serie">✓</button></div>`).join('')}</div>`}).join('');
  return h;
}
function L(i,j,k,v){const e=D().ex[i];lg(e);e.log[j][k]=(k=='rir'&&v==='')?'':num(v);save()}
function tg(i,j){
  const e=D().ex[i];lg(e);const l=e.log[j],r=S.run;
  if(r&&r.ph=='set'&&r.ei==i&&r.si==j&&!l.done)return cs();
  l.done=!l.done;save();R();
}
function tp(){
  const r=S.run,d=W().days[r.day],e=d.ex[r.ei]||{name:'',sets:1,log:[]},n=d.ex[r.ei+1],P=r.ph;
  const lb={warm:'Calentamiento general',appr:'Aproximación · '+e.name,set:`Serie ${r.si+1}/${e.sets} · ${e.name}`,rest:'Descanso · '+e.name,travel:'Desplazamiento'}[P];
  const nt={warm:'Siguiente: '+e.name,appr:'Siguiente: serie 1',rest:`Siguiente: serie ${r.si+1}`,travel:'Siguiente: '+(n?n.name:''),set:(n&&r.si>=e.sets-1)?'Después: '+n.name:''}[P];
  const l=lg(e)[r.si]||{},rem=r.pt?r.pa:(r.end?(r.end-Date.now())/1000:0);
  return `<div class="c tm" id=tp><div class=mu id=ph>${esc(lb)}</div>${P=='set'?`<div class="big sm">${l.kg} kg × ${l.reps}</div>`:`<div class=big id=tm>${fmt(rem)}</div>`}<div class=mu>${esc(nt)}</div><div class=bar style="margin:10px 0"><i id=pb></i></div><div class=row><button onclick="adj(-15)">−15 s</button><button onclick="pz()">${r.pt?'Reanudar':'Pausa'}</button><button onclick="adj(15)">+15 s</button></div><div class=row style="margin-top:8px">${P=='set'?'<button class=p style="min-height:56px" onclick="cs()">SERIE HECHA</button>':'<button class=p style="min-height:56px" onclick="sk()">Saltar</button>'}<button class=dg onclick="fin()">Terminar</button></div><p class=mu id=el style="text-align:center"></p></div>`;
}

/* ---------- Cronómetro (basado en marcas de tiempo reales) ---------- */
function setPh(ph,b){
  b=b||Date.now();
  const r=S.run,e=W().days[r.day].ex[r.ei]||{};r.ph=ph;
  const t=({warm:S.cfg.warm,appr:e.appr,rest:e.rest,travel:S.cfg.travel}[ph])||0;
  if(ph!='set'&&t<=0){r.end=b;r.tot=0;return nx()}
  r.tot=t;r.end=ph=='set'?0:b+t*1000;r.pa=0;
}
function nx(){
  const r=S.run,b=r.end||Date.now();
  ({warm:()=>{r.ei=0;r.si=0;setPh('appr',b)},appr:()=>setPh('set',b),rest:()=>setPh('set',b),travel:()=>{r.ei++;r.si=0;setPh('appr',b)}})[r.ph]();
}
function start(){
  const d=D();if(!d.ex.length)return alert('Añade ejercicios a este día en Rutina.');
  try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume()}catch(e){}
  S.run={wk:S.wk,day:vd,ei:0,si:0,ph:'warm',end:0,pa:0,pt:0,pd:0,t0:Date.now(),tot:0};
  d.ex.forEach(lg);setPh('warm');lock();save();R();
}
function cs(){
  const r=S.run,d=W().days[r.day],e=d.ex[r.ei];lg(e);e.log[r.si].done=true;
  if(r.si<e.sets-1){r.si++;setPh('rest')}
  else if(r.ei<d.ex.length-1)setPh('travel');
  else return fin(1);
  save();R();
}
function pz(){
  const r=S.run,n=Date.now();
  if(r.pt){r.pd+=n-r.pt;r.pt=0;if(r.pa){r.end=n+r.pa;r.pa=0}}
  else{r.pt=n;if(r.end)r.pa=Math.max(0,r.end-n)}
  save();R();
}
function adj(s){
  const r=S.run;if(!r.end&&!r.pt)return;if(r.ph=='set')return;
  if(r.pt)r.pa=Math.max(0,r.pa+s*1000);else r.end+=s*1000;
  r.tot=Math.max(1,r.tot+s);save();tick();
}
function sk(){
  const r=S.run;if(r.pt){r.pd+=Date.now()-r.pt;r.pt=0;r.pa=0}
  r.end=Date.now();nx();save();R();
}
function fin(a){
  if(!a&&!confirm('¿Terminar el entrenamiento? Las series marcadas se conservan.'))return;
  const r=S.run,d=W().days[r.day];d.time=el(r);d.date=new Date().toISOString();S.run=null;save();R();
}
function beep(){
  try{navigator.vibrate&&navigator.vibrate([300,120,300])}catch(e){}
  try{
    AC=AC||new(window.AudioContext||window.webkitAudioContext)();AC.resume();
    [0,.25,.5].forEach((t,i)=>{const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+t;o.frequency.value=i==2?1175:880;o.connect(g);g.connect(AC.destination);g.gain.setValueAtTime(.35,n);g.gain.exponentialRampToValueAtTime(.001,n+.2);o.start(n);o.stop(n+.22)});
  }catch(e){}
}
async function lock(){try{if(S&&S.run&&navigator.wakeLock&&!document.hidden)WL=await navigator.wakeLock.request('screen')}catch(e){}}
function upd(){
  const r=S.run;if(!r)return;
  const rem=r.pt?r.pa/1000:(r.end?(r.end-Date.now())/1000:0),t=$('#tm'),b=$('#pb'),e=$('#el');
  if(t)t.textContent=fmt(rem);
  if(b)b.style.width=(r.ph!='set'&&r.tot?Math.min(100,100*(1-rem/r.tot)):0)+'%';
  if(e)e.textContent='Sesión '+fmt(el(r))+(r.pt?' · en pausa':'');
}
function tick(){
  const r=S.run;if(!r)return;
  if(!r.pt&&r.end&&Date.now()>=r.end){
    let n=0;while(S.run.end&&Date.now()>=S.run.end&&n++<30)nx();
    beep();save();
    if(tab=='train'){const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName)){const p=$('#tp');if(p)p.outerHTML=tp()}else R()}
  }
  upd();
}

/* ---------- Progreso ---------- */
const same=(a,b)=>a.toLowerCase()==b.toLowerCase();
function names(){const m={};S.weeks.forEach(w=>w.days.forEach(d=>d.ex.forEach(e=>{if(e.log.some(l=>l.done))m[e.name.toLowerCase()]=e.name})));return Object.values(m)}
function ser(n){
  const o=[];
  S.weeks.forEach((w,i)=>{
    const Ls=w.days.flatMap(d=>d.ex.filter(e=>same(e.name,n)).flatMap(e=>e.log.filter(l=>l.done)));if(!Ls.length)return;
    const b=Ls.reduce((a,l)=>(num(l.kg)>num(a.kg)||(num(l.kg)==num(a.kg)&&num(l.reps)>num(a.reps)))?l:a);
    o.push({w:i+1,kg:Math.max(...Ls.map(l=>num(l.kg))),reps:Ls.reduce((a,l)=>a+num(l.reps),0)/Ls.length,vol:Ls.reduce((a,l)=>a+num(l.kg)*num(l.reps),0),rm:Math.max(...Ls.map(l=>e1(num(l.kg),num(l.reps)))),b:{kg:num(b.kg),reps:num(b.reps)}});
  });
  return o;
}
function chart(p){
  CP=p;const Wd=320,H=170,q=30,ys=p.map(x=>x.y),a=Math.min(...ys),z=Math.max(...ys),mn=a==z?a-1:a,mx=a==z?z+1:z;
  const X=i=>p.length>1?q+i*(Wd-2*q)/(p.length-1):Wd/2,Y=v=>H-q-(v-mn)/(mx-mn)*(H-2*q);
  return `<svg viewBox="0 0 ${Wd} ${H}" style="width:100%"><line x1=${q} x2=${Wd-q} y1=${H-q} y2=${H-q} stroke="#2a2a2e"/><text x=4 y=14 fill="#8b8b93" font-size=10>${rnd(z)}</text><text x=4 y=${H-q} fill="#8b8b93" font-size=10>${rnd(a)}</text><polyline fill=none stroke="#b6f23c" stroke-width=2.5 stroke-linejoin=round points="${p.map((x,i)=>X(i)+','+Y(x.y)).join(' ')}"/>${p.map((x,i)=>`<circle cx=${X(i)} cy=${Y(x.y)} r=5 fill="#b6f23c"/><circle cx=${X(i)} cy=${Y(x.y)} r=18 fill=transparent onclick="tip(${i})"/><text x=${X(i)} y=${H-10} fill="#8b8b93" font-size=10 text-anchor=middle>S${x.w}</text>`).join('')}</svg>`;
}
function tip(i){$('#tip').textContent=`Semana ${CP[i].w}: ${rnd(CP[i].y)}`}
function prog(){
  let h='<h1>Progreso</h1>';const ns=names();
  if(!ns.length)return h+'<p class=mu>Todavía no hay series completadas. Marca series en Entrenar y aquí verás tu evolución con datos reales.</p>';
  if(!ns.includes(px))px=ns[0];
  const s=ser(px),M={kg:'Peso máx.',reps:'Reps medias',vol:'Volumen',rm:'1RM estimado'};
  h+=`<select onchange="px=this.value;R()">${ns.map(n=>`<option${n==px?' selected':''}>${esc(n)}</option>`).join('')}</select><div class=chips style="margin-top:8px">${Object.keys(M).map(k=>`<button class="${k==pm?'on':''}" onclick="pm='${k}';R()">${M[k]}</button>`).join('')}</div>`;
  h+=`<div class=c>${chart(s.map(x=>({w:x.w,y:x[pm]})))}<p class=mu id=tip>Toca un punto para ver su valor</p></div>`;
  const bs=s.reduce((a,x)=>(!a||x.b.kg>a.kg||(x.b.kg==a.kg&&x.b.reps>a.reps))?{kg:x.b.kg,reps:x.b.reps}:a,null);
  h+=`<div class=g2><div class=c><span class=mu>Mejor serie</span><br><b>${bs.kg} kg × ${bs.reps}</b></div><div class=c><span class=mu>Mejor 1RM estimado</span><br><b>${rnd(Math.max(...s.map(x=>x.rm)))} kg</b></div></div>`;
  h+='<h2>Comparación por semanas</h2>'+s.map(x=>`<div class="c row"><b style="flex:0 0 40px">S${x.w}</b><span class=mu>${x.kg} kg · ${rnd(x.reps)} reps · vol. ${Math.round(x.vol)} · 1RM ${rnd(x.rm)}</span></div>`).join('');
  return h;
}

/* ---------- Ajustes y copias ---------- */
function sett(){
  const c=S.cfg,f=(k,t)=>`<label class=mu>${t}<input type=number inputmode=numeric value="${c[k]}" onchange="CF('${k}',this.value)"></label>`;
  return `<h1>Ajustes</h1><h2>Tiempos por defecto (segundos)</h2><div class=c><div class=g>${f('warm','Calentamiento')}${f('travel','Desplazamiento')}${f('rest','Descanso nuevo')}</div><p class=mu>El descanso y la aproximación de cada ejercicio se cambian en Rutina.</p></div>
  <h2>Datos</h2><div class=c><p class=mu>Todo se guarda automáticamente en este dispositivo. Exporta copias de vez en cuando.</p><div class=row style="flex-direction:column;align-items:stretch"><button class=p onclick="exp()">Exportar datos (JSON)</button><input type=file accept=".json,application/json" id=fi hidden onchange="imp(this.files[0])"><button onclick="$('#fi').click()">Importar copia</button><button onclick="rst()"${localStorage.getItem(K+'.bak')?'':' disabled'}>Restaurar copia anterior</button><button class=dg onclick="wipe()">Borrar todos los datos</button></div></div>
  <h2>Instalar</h2><p class=mu>En Chrome o Brave: menú ⋮ → «Instalar aplicación» o «Añadir a pantalla de inicio».</p>`;
}
const CF=(k,v)=>{S.cfg[k]=Math.max(0,Math.round(num(v)));save()};
function exp(){
  const b=new Blob([JSON.stringify({app:'gym',v:1,fecha:new Date().toISOString(),data:S},null,1)],{type:'application/json'}),a=document.createElement('a');
  a.href=URL.createObjectURL(b);a.download='gym-copia-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
function imp(f){
  if(!f)return;const fr=new FileReader();
  fr.onload=()=>{try{
    const j=JSON.parse(fr.result),d=j.data||j;if(!d.weeks||!d.cfg||!d.weeks.length)throw 0;
    if(!confirm('Se reemplazarán los datos actuales (se guarda una copia para poder restaurarla). ¿Continuar?'))return;
    localStorage.setItem(K+'.bak',JSON.stringify(S));S=d;S.run=null;S.wk=Math.min(S.wk||0,S.weeks.length-1);save();R();
  }catch(e){alert('El archivo no es una copia válida.')}};
  fr.readAsText(f);
}
function rst(){
  if(!confirm('¿Restaurar la copia anterior? Los datos actuales pasarán a ser la nueva copia.'))return;
  try{const b=JSON.parse(localStorage.getItem(K+'.bak'));localStorage.setItem(K+'.bak',JSON.stringify(S));S=b;S.run=null;S.wk=Math.min(S.wk||0,S.weeks.length-1);save();R()}catch(e){alert('No se pudo restaurar.')}
}
function wipe(){
  if(!confirm('¿Borrar TODOS los datos? Se guardará una copia para restaurarla.')||!confirm('Última confirmación: se eliminarán rutinas, semanas y registros.'))return;
  localStorage.setItem(K+'.bak',JSON.stringify(S));localStorage.removeItem(K);S=null;tab='home';R();
}

/* ---------- Render ---------- */
const IC={home:'M3 11l9-8 9 8v10h-6v-6H9v6H3z',routine:'M4 6h16M4 12h16M4 18h10',train:'M8 5v14l11-7z',prog:'M3 20h18M5 15l4-5 4 3 6-8',set:'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'};
const LB={home:'INICIO',routine:'RUTINA',train:'ENTRENAR',prog:'PROGRESO',set:'AJUSTES'};
function R(){
  if(!S)return setup();
  const V={home,routine,train,prog,set:sett};
  $('#n').innerHTML=Object.keys(IC).map(k=>`<button class="${tab==k?'on':''}" onclick="tab='${k}';R();scrollTo(0,0)"><svg viewBox="0 0 24 24"><path d="${IC[k]}"/></svg>${LB[k]}</button>`).join('');
  $('#m').innerHTML=V[tab]();upd();
}

/* ---------- Arranque ---------- */
if(S){const t=(new Date().getDay()+6)%7;vd=Math.max(0,W().days.findIndex(d=>d.dow==t));if(S.run)tab='train'}
R();
setInterval(tick,250);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){lock();tick()}});
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
