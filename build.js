/* Собирает один файл dist/Cleanies_offline.html, который работает без интернета */
const fs=require('fs');let h=fs.readFileSync('index.html','utf8');
for(const f of['engine.js','data.js','app.js'])h=h.replace(`<script src="${f}"></script>`,()=>'<script>'+fs.readFileSync(f,'utf8')+'</script>');
h=h.replace(/url\((fonts\/[\w-]+\.woff2)\)/g,(m,f)=>'url(data:font/woff2;base64,'+fs.readFileSync(f).toString('base64')+')');
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/Cleanies_offline.html',h);console.log('dist/Cleanies_offline.html готов');
