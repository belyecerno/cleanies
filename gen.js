/* Генератор учебного журнала. Все имена, адреса и события вымышлены. */
const fs=require('fs');let S=+(process.env.SEED||20261222);const OUT=process.env.OUT||'.';
const R=()=>{S|=0;S=S+0x6D2B79F5|0;let t=Math.imul(S^S>>>15,1|S);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pick=a=>a[ri(0,a.length-1)],ch=p=>R()<p;
const G=()=>Math.sqrt(-2*Math.log(1-R()))*Math.cos(6.2831853*R());
const MIN=6e4,H=36e5,D=864e5,T0=Date.UTC(2026,10,2),DAYS=49,LEARN=21; // пн 2 ноября - вс 20 декабря
const at=(d,h,m=0,s=ri(0,59))=>T0+d*D+h*H+m*MIN+s*1000;
const rows=[],acc={},people=[],scen=[];
const log=(t,user,ok,ip,dev,sc='')=>rows.push({t,user,ok,ip,dev,sc});
const sur='antonov belov vlasov gromov danilov egorov zhukov zaytsev isaev kalinin lebedev makarov nikolaev orlov pavlov romanov sokolov tarasov ustinov fedorov kharitonov tsvetkov chernov shubin yudin yakovlev baranov vinogradov golubev demidov efimov zimin ignatov kozlov larin melnikov novikov osipov petukhov ryabov savin titov uvarov filatov khokhlov shilov'.split(' ');
const used=new Set(),name=()=>{for(;;){const n=pick(sur)+(ch(.5)?'a':'')+'.'+pick([...'abvgdeiklmnoprst']);if(!used.has(n)){used.add(n);return n}}};
const PC='ПК Windows',NB='Ноутбук Windows',TSD='Терминал сбора данных',AND='Смартфон Android',IOS='Смартфон iPhone',LNX='ПК Linux',PAN='Панель оператора';
const mk=(n,dept,role,o)=>{for(let i=0;i<n;i++){const u=(o.pre||'')+name();const p={u,dept,role,...o,ip:o.nets.map(x=>x+'.'+ri(10,240)),dev:o.devs,base:o.hour+G()*.25,shift:i%4,off:new Set()};
  acc[u]={dept,role};people.push(p)}};
mk(84,'Производство','Оператор линии',{nets:['10.20.1'],devs:[PAN],hour:7.7,sched:'shift',share:14});
mk(42,'Склад','Кладовщик',{nets:['10.30.1'],devs:[TSD],hour:7.9,sched:'day',share:6});
mk(18,'Бухгалтерия','Бухгалтер',{nets:['10.40.1'],devs:[PC],hour:8.9,sched:'day'});
mk(40,'Инженеры','Инженер',{nets:['10.50.1'],devs:[PC],hour:8.3,sched:'day',vpn:.12});
mk(40,'Офис','Менеджер',{nets:['10.60.1'],devs:[NB],hour:9.1,sched:'day',vpn:.2});
mk(8,'ИТ-служба','Администратор',{nets:['10.70.1'],devs:[NB],hour:9,sched:'day',vpn:.25});
mk(6,'ИТ-служба','Дежурный ИТ',{nets:['10.70.1'],devs:[PC],hour:7.8,sched:'shift'});
mk(24,'Подрядчики','Подрядчик',{pre:'ext.',nets:['10.80.1'],devs:[NB],hour:9.4,sched:'day'});
const share={};for(const p of people)if(p.share){const g=ri(1,p.share);p.ip=[p.nets[0]+'.'+(10+g)]}
for(const p of people)if(p.vpn){p.homeIp='100.'+ri(64,127)+'.'+ri(1,250)+'.'+ri(5,250);p.homeDev=NB}
const by=d=>people.filter(p=>p.dept===d),free=new Set(people);
const take=(d,f=()=>1)=>{const p=pick(by(d).filter(x=>free.has(x)&&f(x)));free.delete(p);return p};
const inShift=(p,d)=>{const k=(d+p.shift*2)%8;return k<2?'D':k<4?'N':''};
const wd=d=>(d%7);// 0 = пн
// --- обычная жизнь
const vac=people.filter(p=>p.sched==='day'&&p.dept!=='Подрядчики');for(let i=0;i<20;i++){const p=pick(vac),s=ri(5,38);for(let d=s;d<s+pick([7,9,14]);d++)p.off.add(d)}
const newbies=[];for(let i=0;i<6;i++){const p=take(pick(['Склад','Офис','Инженеры']));p.from=ri(23,38);newbies.push(p)}
// штатно отключённые подрядчики
const contr=[];for(let i=0;i<9;i++){const p=take('Подрядчики');const d=pick([26,33,40]);p.till=d;acc[p.u].disabledAt=T0+(d-1)*D+18*H;contr.push(p)} // пятница 18:00
const sleepers=[];for(let i=0;i<5;i++){const p=take(pick(['Инженеры','Офис','Бухгалтерия']));for(let d=16;d<49;d++)p.off.add(d);sleepers.push(p)}
const login=(p,t,ip,dev)=>{if(ch(.075)){let n=ch(.88)?ri(1,2):ri(3,4),x=t-n*ri(12,40)*1000;for(let k=0;k<n;k++)log(x+k*ri(8,14)*1000,p.u,0,ip,dev)}log(t,p.u,1,ip,dev)};
for(let d=0;d<DAYS;d++)for(const p of people){
  if(p.off.has(d)||(p.from&&d<p.from)||(p.till&&d>=p.till)||ch(.035))continue;
  if(p.sched==='shift'){const s=inShift(p,d);if(!s)continue;const b=s==='D'?p.base:p.base+12;login(p,at(d,0)+(b+G()*.12)*H,p.ip[0],p.dev[0]);if(ch(.22)&&s==='N')login(p,at(d,0)+(b+ri(3,10)+R())*H,p.ip[0],p.dev[0]);else if(ch(.2))login(p,at(d,0)+(b+ri(3,8)+R())*H,p.ip[0],p.dev[0]);continue}
  if(wd(d)>4||d===2)continue;
  let ip=p.ip[0],dev=p.dev[0];if(p.vpn&&ch(p.vpn)){ip=p.homeIp;dev=p.homeDev}
  login(p,at(d,0)+(p.base+G()*.3)*H,ip,dev);if(ch(.3))login(p,at(d,0)+(12.8+G()*.4)*H,ip,dev);if(ch(.12))login(p,at(d,0)+(16+G()*.7)*H,ip,dev)}
// --- обычные, но непривычные ситуации: система имеет право на них ошибиться
const day=()=>{let d;do d=ri(LEARN+1,DAYS-2);while(wd(d)>4);return d};
for(let i=0;i<7;i++){const p=take('Офис'),d=day(),ip='100.'+ri(64,127)+'.'+ri(1,250)+'.'+ri(5,250);log(at(d,ri(9,17),ri(0,59)),p.u,1,ip,NB)} // командировка днём
for(let i=0;i<3;i++){const p=take('Офис'),d=day();log(at(d,ri(21,22),ri(0,59)),p.u,1,'100.'+ri(64,127)+'.'+ri(1,250)+'.'+ri(5,250),pick([AND,NB]))} // вечером из гостиницы
for(let i=0;i<12;i++){const p=take(pick(['Инженеры','Бухгалтерия','Склад']));log(at(day(),ri(18,21),ri(0,59)),p.u,1,p.ip[0],p.dev[0])} // переработка
for(let i=0;i<6;i++){const p=take('Инженеры');log(at(day(),ri(9,15),ri(0,59)),p.u,1,p.ip[0],NB)} // выдали ноутбук
for(let i=0;i<4;i++){const p=pick(by('ИТ-служба').filter(x=>x.role==='Администратор'));log(at(day(),ri(1,4),ri(0,59)),p.u,1,p.homeIp,NB)} // ночной вызов админа
for(let i=0;i<5;i++){const p=take(pick(['Склад','Бухгалтерия','Производство'])),t=at(day(),10,ri(0,59)),n=ri(5,7);for(let k=0;k<n;k++)log(t+k*25e3,p.u,0,p.ip[0],p.dev[0]);if(i<3)log(t+n*25e3+40e3,p.u,1,p.ip[0],p.dev[0])} // забыл пароль
// --- размеченные сценарии
let q=0;const SC=(type,title,p,note)=>{const id='S'+String(++q).padStart(2,'0');scen.push({id,type,title,user:p?p.u:'',note});return id};
const bad=()=>pick(['203.0.113.','198.51.100.','192.0.2.'])+ri(3,250);
for(let i=0;i<5;i++){const p=take(i%2?'Бухгалтерия':'Инженеры'),t=at(day(),ri(10,16),ri(0,50)),ip=i<3?bad():p.nets[0]+'.'+ri(241,250),n=i===0?20:ri(12,26),id=SC('brute','Подбор пароля с успехом',p,n+(n%10===1&&n!==11?' ошибка':n%10>1&&n%10<5&&(n<10||n>20)?' ошибки':' ошибок')+' подряд, затем вход');for(let k=0;k<n;k++)log(t+k*12e3,p.u,0,ip,i<3?LNX:p.dev[0],id);log(t+n*12e3+2e3,p.u,1,ip,i<3?LNX:p.dev[0],id)}
for(let i=0;i<6;i++){const p=take(i<3?'Склад':pick(['Бухгалтерия','Инженеры'])),id=SC('night','Ночной вход из чужой сети',p,'Запись работает днём, вход ночью');log(at(ri(23,47),ri(1,4),ri(0,59)),p.u,1,i%3===2?'10.60.1.'+ri(10,240):bad(),i%2?p.dev[0]:pick([PC,LNX]),id)}
for(let i=0;i<5;i++){const p=contr[i],ok=i<3,id=SC('contractor','Подрядчик после отключения доступа',p,ok?'Доступ снят в пятницу, вход удался':'Доступ снят, попытки отклонены');const t=at(p.till+ri(0,1),ri(10,20),ri(0,59));if(ok)log(t,p.u,1,i?bad():p.ip[0],NB,id);else for(let k=0;k<3;k++)log(t+k*3e4,p.u,0,p.ip[0],NB,id)}
for(let i=0;i<3;i++){const ip=bad(),t=at(day(),[13,3,19][i],10),id=SC('spray','Распыление пароля',null,'Один пароль на десятки записей');const us=people.filter(p=>!p.off.size&&!p.from&&!p.till).sort(()=>R()-.5).slice(0,[34,22,28][i]);us.forEach((p,k)=>log(t+k*35e3,p.u,0,ip,LNX,id));if(i<2){const p=us[7];log(t+us.length*35e3+9e4,p.u,1,ip,LNX,id)}}
sleepers.forEach((p,i)=>{const id=SC('sleeper','Ожила спящая запись',p,'Около трёх недель или дольше без входов');log(at(day(),ri(10,16),ri(0,59)),p.u,1,i<3?bad():p.ip[0],i%2?pick([LNX,AND]):p.dev[0],id)});
for(let i=0;i<5;i++){const p=take(pick(['Офис','Инженеры','Бухгалтерия'])),id=SC('stolen','Украденный пароль днём',p,'Рабочее время, чужая сеть и устройство');log(at(day(),ri(9,15),ri(0,59)),p.u,1,bad(),pick([LNX,AND,IOS]),id)}
for(let i=0;i<3;i++){const p=take(pick(['Инженеры','Бухгалтерия'])),id=SC('slow','Медленный перебор',p,'Попытки растянуты на часы, без серий'),t=at(day(),7,ri(0,30)),ip=bad(),n=[14,16,8][i];for(let k=0;k<n;k++)log(t+k*ri(42,55)*MIN,p.u,0,ip,LNX,id)}
for(let i=0;i<4;i++){const p=take(pick(['Производство','Склад'])),id=SC('failed','Подбор без успеха',p,'Серия ошибок, войти не удалось'),t=at(day(),ri(0,23),ri(0,50)),ip=bad(),n=ri(9,30);for(let k=0;k<n;k++)log(t+k*9e3,p.u,0,ip,LNX,id)}
for(let i=0;i<4;i++){const p=take(pick(['Склад','Офис'])),d=day(),id=SC('quiet','Чужие руки на своём месте',p,'Пароль знает коллега: то же место, время и устройство');log(at(d,Math.floor(p.base)+3,ri(0,59)),p.u,1,p.ip[0],p.dev[0],id)}
rows.sort((a,b)=>a.t-b.t);
const iso=t=>new Date(t).toISOString().slice(0,19).replace('T',' ');
fs.mkdirSync(OUT+'/dist',{recursive:true});
fs.writeFileSync(OUT+'/dist/journal.csv','\uFEFFtime;user;result;ip;device\n'+rows.map(r=>[iso(r.t),r.user,r.ok?'success':'fail',r.ip,r.dev].join(';')).join('\n'));
fs.writeFileSync(OUT+'/dist/journal_marked.csv','\uFEFFtime;user;result;ip;device;scenario\n'+rows.map(r=>[iso(r.t),r.user,r.ok?'success':'fail',r.ip,r.dev,r.sc].join(';')).join('\n'));
const U=[...new Set(rows.map(r=>r.user))],I=[...new Set(rows.map(r=>r.ip))],V=[...new Set(rows.map(r=>r.dev))];
let pv=T0;const pack=rows.map(r=>{const d=Math.round((r.t-pv)/1000);pv+=d*1000;return[d,U.indexOf(r.user),r.ok?1:0,I.indexOf(r.ip),V.indexOf(r.dev),r.sc?+r.sc.slice(1):0].join(',')}).join(';');
fs.writeFileSync(OUT+'/data.js','/* Учебный журнал, сжатый: сдвиг времени в секундах, запись, результат, адрес, устройство, номер сценария */\nconst DATA='+JSON.stringify({t0:T0,U,I,V,acc,scen,pack})+';\nif(typeof module!=="undefined")module.exports=DATA;');
console.log(rows.length,'строк',U.length,'записей',scen.length,'сценариев');
