const E=require('./engine.js'),D=require('./data.js');let t=D.t0;
const rows=D.pack.split(';').map(x=>{const[a,u,o,i,v,s]=x.split(',').map(Number);t+=a*1000;return{t,user:D.U[u],ok:!!o,ip:D.I[i],dev:D.V[v],sc:s?'S'+String(s).padStart(2,'0'):''}});
console.time('analyze');const r=E.analyze(rows,D.acc);console.timeEnd('analyze');const m=E.evaluate(r,D.scen);
const c={};r.events.forEach(e=>c[e.level]=(c[e.level]||0)+1);console.log('events',r.events.length,c);
console.log({...m,list:0});m.list.forEach(s=>console.log(s.id,s.type,s.level,s.ev?s.ev.score+' '+s.ev.signs.map(x=>x.k).join('+'):''));
console.log('FP high:');r.events.filter(e=>e.level==='high'&&!e.rows.some(x=>x.sc)).forEach(e=>console.log(e.user,E.fD(e.t),E.fT(e.t),e.score,e.signs.map(x=>x.k).join('+')));
const k={};r.events.filter(e=>e.level!=='high'&&!e.rows.some(x=>x.sc)).forEach(e=>{const z=e.level+':'+e.signs.map(x=>x.k).join('+');k[z]=(k[z]||0)+1});console.log(k);
