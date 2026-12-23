const TMP=require('path').join(require('os').tmpdir(),'cleanies-');const E=require('./engine.js'),{execSync}=require('child_process'),fs=require('fs');const o=[];let fail=0;
for(let s=1;s<=30;s++){fs.mkdirSync(TMP+s,{recursive:true});try{execSync('node gen.js',{env:{...process.env,SEED:s*7919,OUT:TMP+s},stdio:'pipe'})}catch(e){fail++;continue}
const D=require(TMP+s+'/data.js');let t=D.t0;const rows=D.pack.split(';').map(x=>{const[a,u,k,i,v,q]=x.split(',').map(Number);t+=a*1000;return{t,user:D.U[u],ok:!!k,ip:D.I[i],dev:D.V[v],sc:q?'S'+String(q).padStart(2,'0'):''}});
const m=E.evaluate(E.analyze(rows,D.acc),D.scen);o.push(m)}
const st=k=>{const a=o.map(m=>m[k]).sort((x,y)=>x-y);return[k,a[0],a[a.length>>1],a.at(-1)]};console.log('ok',o.length,'gen fail',fail);['total','found','high','fpHigh','fpMed','normal','night','nightFlagged'].forEach(k=>console.log(...st(k)))
