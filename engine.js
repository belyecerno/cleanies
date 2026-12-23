/* Движок оценки входов. Чистые функции без зависимостей: одинаково работает в браузере и в Node.
   Разметка сценариев в расчёт НЕ попадает: она нужна только функции evaluate(). */
(function(root){
const MIN=6e4,H=36e5,D=864e5;
const DEFAULTS={w:{series:30,seriesOk:35,time:25,subnet:25,external:10,device:15,idle:15,disabled:70,spray:70,sprayOk:45,slow:35,parallel:25,known:45},
  high:60,medium:35,seriesMin:5,idleDays:7,sprayMin:8,slowMin:10,learnDays:21,noEntryCap:59,parallelMin:30};
const SIGNS={
 series:{name:'Серия неуспешных попыток',short:'Серия ошибок'},
 seriesOk:{name:'Успешный вход сразу после серии ошибок',short:'Вход после серии'},
 time:{name:'Необычное для этой записи время',short:'Необычное время'},
 subnet:{name:'Новая для этой записи подсеть',short:'Новая подсеть'},
 external:{name:'Адрес вне сетей предприятия',short:'Внешний адрес'},
 device:{name:'Новый для этой записи тип устройства',short:'Новое устройство'},
 idle:{name:'Вход после нескольких дней без активности',short:'После простоя'},
 disabled:{name:'Доступ этой записи уже отключён',short:'Доступ отключён'},
 spray:{name:'С одного адреса перебирают много записей',short:'Распыление'},
 sprayOk:{name:'Вход с адреса, замеченного в распылении',short:'Вход с адреса атаки'},
 slow:{name:'Медленный перебор: много ошибок за сутки',short:'Медленный перебор'},
 parallel:{name:'Почти одновременный вход из двух разных сетей',short:'Две сети сразу'},
 known:{name:'Адрес из внутреннего списка подтверждённых угроз',short:'Адрес из списка угроз'}};
/* Откуда взят признак. od: приложение к приказу Банка России от 05.11.2025 № ОД-2506,
   gost: ГОСТ Р 57580.1-2017. Документы написаны для финансовых организаций, здесь это методическая основа.
   Баллы и пороги наши. */
const BASIS={
 series:{ref:'ГОСТ Р 57580.1, РД.11 и РД.39',why:'ряд неуспешных попыток аутентификации регистрируют, запись временно блокируют'},
 seriesOk:{ref:'ГОСТ Р 57580.1, РД.11 и РД.39',why:'по мере РД.11 такую запись нужно было временно заблокировать'},
 slow:{ref:'ГОСТ Р 57580.1, РД.39',why:'ряд неуспешных попыток аутентификации регистрируют'},
 time:{ref:'Банк России, ОД-2506, п. 1.6',why:'нехарактерное для клиента время или день операции'},
 subnet:{ref:'Банк России, ОД-2506, п. 1.6',why:'нехарактерное для клиента место операции'},
 external:{ref:'Банк России, ОД-2506, п. 1.10',why:'нетипичные параметры сессии: необычный провайдер связи'},
 device:{ref:'Банк России, ОД-2506, п. 1.6 и 1.10',why:'нехарактерное устройство, необычная операционная система'},
 idle:{ref:'ГОСТ Р 57580.1, УЗП.3 и УЗП.14',why:'контроль неиспользуемого доступа. В ГОСТе срок 90 дней, у нас 7 по условию кейса'},
 disabled:{ref:'ГОСТ Р 57580.1, УЗП.3 и УЗП.13',why:'контроль записей уволенных и подрядчиков, блокировка по окончании срока доступа'},
 spray:{ref:'ГОСТ Р 57580.1, РД.39 и ВСА.5',why:'ряды неуспешных попыток и аномальная сетевая активность'},
 sprayOk:{ref:'По аналогии с ОД-2506, п. 1.5',why:'в приказе сверяют устройство с базой случаев мошенничества, у нас адрес с замеченной атакой'},
 parallel:{ref:'ГОСТ Р 57580.1, РД.12',why:'запрет одновременных сессий одной записи с разных рабочих мест'},
 known:{ref:'По аналогии с ОД-2506, п. 1.5 и 1.7',why:'сверка с базой и внутренними перечнями, у нас со списком подтверждённых угроз'}};
const net=ip=>ip.slice(0,ip.lastIndexOf('.'))+'.0/24';
const internal=ip=>ip.startsWith('10.');
const p2=n=>String(n).padStart(2,'0');
const fT=t=>{const d=new Date(t);return p2(d.getUTCHours())+':'+p2(d.getUTCMinutes())};
const fD=t=>{const d=new Date(t);return p2(d.getUTCDate())+'.'+p2(d.getUTCMonth()+1)};
const plural=(n,a,b,c)=>{const x=n%100,y=n%10;return n+' '+(x>10&&x<20?c:y===1?a:y>1&&y<5?b:c)};
const halfHour=t=>Math.floor((t%D)/(30*MIN));

/* rows: [{t,user,ok,ip,dev,sc?}]  accounts: {user:{role,dept,disabledAt?}} */
/* known: Map адрес -> время, когда дежурный подтвердил угрозу с этого адреса */
function analyze(rows,accounts,cfg,known){
  cfg=cfg||DEFAULTS;const W=cfg.w;
  rows=rows.map((r,i)=>({...r,i})).sort((a,b)=>a.t-b.t||a.i-b.i);
  if(!rows.length)return{events:[],rows,start:0,learnEnd:0,end:0};
  const start=Math.floor(rows[0].t/D)*D,learnEnd=start+cfg.learnDays*D;
  // 1. эпизоды: попытки одной записи с одного адреса с паузой не больше 10 минут
  const eps=[],open=new Map();
  for(const r of rows){const k=r.user+'|'+r.ip;let e=open.get(k);
    if(!e||r.t-e.end>10*MIN){e={user:r.user,ip:r.ip,start:r.t,end:r.t,rows:[]};open.set(k,e);eps.push(e)}
    e.rows.push(r);e.end=r.t}
  // 2. распыление: один адрес, много разных записей, в основном ошибки, окно 30 минут
  const byIp=new Map();for(const r of rows){if(!byIp.has(r.ip))byIp.set(r.ip,[]);byIp.get(r.ip).push(r)}
  const sprays=[];
  for(const [ip,rs] of byIp){let a=0,cur=null;
    for(let b=0;b<rs.length;b++){while(rs[b].t-rs[a].t>30*MIN)a++;
      if(b-a+1<cfg.sprayMin)continue;
      const w=rs.slice(a,b+1),bad=w.filter(r=>!r.ok),u=new Set(bad.map(r=>r.user));
      if(u.size>=cfg.sprayMin&&bad.length/w.length>.6){
        if(cur&&rs[a].t<=cur.end+30*MIN)cur.end=rs[b].t;else{cur={ip,start:rs[a].t,end:rs[b].t};sprays.push(cur)}}}}
  for(const s of sprays)s.rows=byIp.get(s.ip).filter(r=>r.t>=s.start&&r.t<=s.end);
  // 3. последовательный проход: запись сравнивается только со своим прошлым
  const prof=new Map(),dept=new Map(),events=[],fails=new Map(),slowAt=new Map();
  const mk=()=>({n:0,half:new Array(48).fill(0),we:0,nets:new Map(),devs:new Map(),last:0});
  const get=(m,k)=>{if(!m.has(k))m.set(k,mk());return m.get(k)};
  const near=(p,hh)=>{let s=0;for(let k=-3;k<=3;k++)s+=p.half[(hh+k+48)%48];return s};
  for(const e of eps){
    const acc=accounts[e.user]||{},P=get(prof,e.user),G=get(dept,acc.dept||'—');
    const bad=e.rows.filter(r=>!r.ok),good=e.rows.filter(r=>r.ok),okRow=good[0],at=okRow?okRow.t:e.start,s=[];
    const add=(k,text,d)=>s.push({k,pts:W[k],text,d:d||{}});
    const off=acc.disabledAt&&at>=acc.disabledAt;
    if(off)add('disabled','Доступ отключён '+fD(acc.disabledAt)+' в '+fT(acc.disabledAt)+', попытка '+fD(at)+' в '+fT(at));
    if(bad.length>=cfg.seriesMin){const m=Math.max(1,Math.round((bad[bad.length-1].t-bad[0].t)/MIN));
      add('series',plural(bad.length,'неуспешная попытка','неуспешные попытки','неуспешных попыток')+' за '+m+' мин',{n:bad.length,m});
      if(okRow&&okRow.t>bad[cfg.seriesMin-1].t)add('seriesOk','После серии ошибок вход удался в '+fT(okRow.t))}
    // счётчик ошибок за сутки
    if(bad.length){let f=(fails.get(e.user)||[]).filter(t=>t>e.end-D);f=f.concat(bad.map(r=>r.t));fails.set(e.user,f);
      if(bad.length<cfg.seriesMin&&f.length>=cfg.slowMin&&e.end-(slowAt.get(e.user)||0)>D){slowAt.set(e.user,e.end);
        add('slow',plural(f.length,'ошибка','ошибки','ошибок')+' за сутки с большими паузами между попытками',{n:f.length})}}
    const thin=P.n<8,B=thin?G:P,hh=halfHour(at),wd=new Date(at).getUTCDay(),isWe=wd===0||wd===6;
    if(B.n>=8){const c=near(B,hh);
      if(c/B.n<.02)add('time',(thin?'У отдела':'У записи')+' входов около '+fT(at)+': '+c+' из '+B.n,{c,n:B.n,thin});
      else if(isWe&&!B.we&&B.n>=15)add('time','Выходной день, а раньше '+(thin?'отдел':'запись')+' в выходные не входил'+(thin?'':'а'),{we:1,n:B.n,thin})}
    if(P.n>=3){
      if(!P.nets.has(net(e.ip)))add('subnet',net(e.ip)+' не встречалась ни разу за '+plural(P.n,'вход','входа','входов'));
      if(!P.nets.has(net(e.ip))&&!internal(e.ip))add('external','Адрес '+e.ip+' не относится к сетям 10.0.0.0/8');
      const dv=(okRow||e.rows[0]).dev;
      if(!P.devs.has(dv))add('device',dv+', раньше: '+[...P.devs.keys()].join(', '));
      const gap=(e.start-P.last)/D;if(okRow&&gap>=cfg.idleDays)add('idle',plural(Math.floor(gap),'день','дня','дней')+' без входов, последний был '+fD(P.last),{days:Math.floor(gap)})}
    if(okRow&&P.lastNet&&P.lastNet!==net(e.ip)&&at>=P.last&&at-P.last<=cfg.parallelMin*MIN)
      add('parallel',P.lastNet+' и '+net(e.ip)+' с разницей '+Math.max(1,Math.round((at-P.last)/MIN))+' мин');
    if(known&&known.has(e.ip)&&e.start>known.get(e.ip))add('known','С '+e.ip+' дежурный уже подтверждал угрозу '+fD(known.get(e.ip)));
    const sp=sprays.find(x=>x.ip===e.ip&&at>=x.start&&at<=x.end+2*H);
    if(sp&&okRow)add('sprayOk','С '+e.ip+' в это же время перебирали другие записи');
    let score=s.reduce((a,x)=>a+x.pts,0);
    let capped=false;const cap=Math.min(cfg.noEntryCap,cfg.high-1);if(!okRow&&score>cap){score=cap;capped=true}
    score=Math.min(100,score);
    const lv=score>=cfg.high?'high':score>=cfg.medium?'medium':'low';
    // ошибки внутри распыления показываем одним событием по адресу, а не десятками строк
    const hidden=sp&&!okRow;
    if(s.length&&e.start>=learnEnd&&!hidden)events.push({id:e.user+'|'+e.ip+'|'+e.start,kind:'login',user:e.user,ip:e.ip,dev:(okRow||e.rows[0]).dev,t:at,start:e.start,end:e.end,entered:!!okRow,signs:s,score,level:lv,capped,thin,rows:e.rows,
      snap:{n:P.n,half:P.half.slice(),nets:[...P.nets],devs:[...P.devs],last:P.last}});
    // 4. профиль учим только на входах без высокого риска, чтобы атакующий не «приучил» систему
    if(okRow&&!off&&(lv!=='high'||!s.length))for(const q of[P,G])for(const r of good){q.n++;q.half[halfHour(r.t)]++;const w=new Date(r.t).getUTCDay();if(w===0||w===6)q.we++;
      q.nets.set(net(r.ip),(q.nets.get(net(r.ip))||0)+1);q.devs.set(r.dev,(q.devs.get(r.dev)||0)+1);q.last=r.t;q.lastNet=net(r.ip)}
  }
  for(const s of sprays){if(s.start<learnEnd)continue;const bad=s.rows.filter(r=>!r.ok),u=new Set(bad.map(r=>r.user));
    const score=Math.min(100,W.spray);
    events.push({id:'spray|'+s.ip+'|'+s.start,kind:'spray',user:'',ip:s.ip,dev:s.rows[0].dev,t:s.start,start:s.start,end:s.end,entered:s.rows.some(r=>r.ok),
      signs:[{k:'spray',pts:W.spray,text:plural(u.size,'запись','записи','записей')+' с одного адреса за '+Math.max(1,Math.round((s.end-s.start)/MIN))+' мин, '+plural(bad.length,'ошибка','ошибки','ошибок'),d:{n:u.size,m:Math.max(1,Math.round((s.end-s.start)/MIN))}}],
      score,level:score>=cfg.high?'high':score>=cfg.medium?'medium':'low',users:[...u],rows:s.rows})}
  // 5. неудачные попытки одной записи с одного адреса в пределах суток показываем одной карточкой
  const lastFail=new Map(),drop=new Set();events.sort((a,b)=>a.start-b.start);
  for(const e of events){if(e.kind!=='login'||e.entered)continue;const k=e.user+'|'+e.ip,p=lastFail.get(k);
    if(p&&e.start-p.end<D){p.rows=p.rows.concat(e.rows);p.end=e.end;drop.add(e);
      if(e.score>p.score){p.score=e.score;p.level=e.level;p.signs=e.signs;p.capped=e.capped;p.t=e.t}}else lastFail.set(k,e)}
  for(let i=events.length;i--;)if(drop.has(events[i]))events.splice(i,1);
  events.sort((a,b)=>b.t-a.t);
  return{events,rows,start,learnEnd,end:rows[rows.length-1].t}
}
/* Сверка с разметкой */
function evaluate(res,scenarios){
  const lvl={low:1,medium:2,high:3},best={};let fpHigh=new Set(),fpMed=new Set();
  for(const e of res.events)for(const r of e.rows){
    if(r.sc){if(!best[r.sc]||e.score>best[r.sc].score)best[r.sc]=e}
    else if(r.ok){if(e.level==='high')fpHigh.add(r.i);if(e.level==='medium')fpMed.add(r.i)}}
  const list=scenarios.map(s=>({...s,ev:best[s.id]||null,level:best[s.id]?best[s.id].level:'none'}));
  const chk=res.rows.filter(r=>r.t>=res.learnEnd&&r.ok&&!r.sc);
  const night=chk.filter(r=>{const h=new Date(r.t).getUTCHours();return h>=20||h<6});
  const nightSc=scenarios.filter(s=>res.rows.some(r=>r.sc===s.id&&r.ok&&(h=>h>=20||h<6)(new Date(r.t).getUTCHours()))).length;
  return{list,total:list.length,found:list.filter(s=>s.level==='high'||s.level==='medium').length,high:list.filter(s=>s.level==='high').length,
    normal:chk.length,fpHigh:fpHigh.size,fpMed:fpMed.size,night:night.length,nightFlagged:night.filter(r=>fpHigh.has(r.i)).length,nightSc}
}
/* 2026-12-20 08:15:00 или 20.12.2026 8:15 (так сохраняет Excel) */
function parseTime(s){let m=/^(\d{4})-(\d\d?)-(\d\d?)[ T](\d\d?):(\d\d)(?::(\d\d))?/.exec(s),p;
  if(m)p=[+m[1],+m[2],+m[3],+m[4],+m[5],+(m[6]||0)];else{m=/^(\d\d?)\.(\d\d?)\.(\d{4})[ T](\d\d?):(\d\d)(?::(\d\d))?/.exec(s);if(!m)return null;p=[+m[3],+m[2],+m[1],+m[4],+m[5],+(m[6]||0)]}
  if(p[1]<1||p[1]>12||p[2]<1||p[2]>31||p[3]>23||p[4]>59||p[5]>59)return null;return Date.UTC(p[0],p[1]-1,p[2],p[3],p[4],p[5])}
function parseCSV(text){
  const L=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim());if(L.length<2)throw Error('В файле нет строк с данными');
  const sep=L[0].includes(';')?';':L[0].includes('\t')?'\t':',';const hd=L[0].split(sep).map(x=>x.trim().replace(/"/g,'').toLowerCase());
  const f=(...n)=>hd.findIndex(h=>n.includes(h));
  const c={t:f('time','timestamp','время','дата'),u:f('user','account','login','запись','учётная запись','учетная запись'),r:f('result','status','результат'),ip:f('ip','ip-адрес','address','адрес'),d:f('device','устройство','тип устройства')};
  const miss=Object.entries({t:'time',u:'user',r:'result',ip:'ip',d:'device'}).filter(([k])=>c[k]<0).map(x=>x[1]);
  if(miss.length)throw Error('Не найдены столбцы: '+miss.join(', '));
  const rows=[];let skipped=0;
  for(const l of L.slice(1)){const v=l.split(sep).map(x=>x.trim().replace(/^"|"$/g,''));
    const tm=parseTime(v[c.t]||'');
    if(tm===null||!v[c.u]||!/^\d+\.\d+\.\d+\.\d+$/.test(v[c.ip]||'')){skipped++;continue}
    rows.push({t:tm,user:v[c.u],ok:/^(success|ok|1|true|успех|успешно)$/i.test(v[c.r]),ip:v[c.ip],dev:v[c.d]||'неизвестно'})}
  if(!rows.length)throw Error('Не удалось прочитать ни одной строки. Время нужно в виде 2026-12-20 08:15:00 или 20.12.2026 8:15');
  return{rows,skipped}
}
const api={DEFAULTS,SIGNS,BASIS,internal,analyze,evaluate,parseCSV,net,plural,fT,fD};
if(typeof module!=='undefined')module.exports=api;else root.Engine=api;
})(typeof self!=='undefined'?self:this);
