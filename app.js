const $=id=>document.getElementById(id);
const KEY='basmaty_v1';
let db=JSON.parse(localStorage.getItem(KEY)||'{"days":{},"rate":15,"employer":"" ,"open":null,"audit":[]}');
const save=()=>localStorage.setItem(KEY,JSON.stringify(db));
const pad=n=>String(n).padStart(2,'0');
const dateKey=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseDate=s=>new Date(s+'T12:00:00');
const today=dateKey(new Date());
$('todayLabel').textContent=new Intl.DateTimeFormat('ar-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'}).format(new Date());
$('entryDate').value=today;
$('rate').value=db.rate??15;$('employerHours').value=db.employer??'';
function minsBetween(a,b){let [ah,am]=a.split(':').map(Number),[bh,bm]=b.split(':').map(Number);let x=bh*60+bm-(ah*60+am);return x<0?x+1440:x}
function duration(day){return (day.sessions||[]).reduce((s,x)=>s+(x.start&&x.end?minsBetween(x.start,x.end):0),0)}
function fmt(m){return `${Math.floor(m/60)}:${pad(m%60)}`}
function money(m){return '$'+(m/60*Number(db.rate||0)).toFixed(2)}
function dayObj(k){return db.days[k]||{status:'unrecorded',sessions:[],audit:[]}}
function totals(from,to){let n=0;for(let k in db.days)if(k>=from&&k<=to)n+=duration(db.days[k]);return n}
function render(){
 let d=dayObj(today),tm=duration(d);
 $('todayHours').textContent=fmt(tm);$('todayPay').textContent=money(tm);
 let now=new Date(),y=now.getFullYear(),mo=pad(now.getMonth()+1),last=new Date(y,now.getMonth()+1,0).getDate();
 let a=`${y}-${mo}-01`,mid=`${y}-${mo}-15`,b=`${y}-${mo}-${pad(last)}`,c=`${y}-${mo}-16`;
 let t1=totals(a,mid),t2=totals(c,b),t=t1+t2;
 $('firstHours').textContent=fmt(t1);$('firstPay').textContent=money(t1);
 $('secondHours').textContent=fmt(t2);$('secondPay').textContent=money(t2);
 $('monthHours').textContent=fmt(t);$('monthPay').textContent=money(t);
 let eh=Number(db.employer||0),diff=t/60-eh;
 $('comparison').textContent=db.employer!==''?`حسابك ${fmt(t)} ساعة (${(t/60).toFixed(2)} ساعة عشرية)، وحساب صاحب المحل ${eh} ساعة. الفرق: ${Math.abs(diff).toFixed(2)} ساعة ${diff>0?'زيادة في سجلك':diff<0?'أقل في سجلك':'لا يوجد فرق'}.`:'أدخل ساعات صاحب المحل للمقارنة.';
 $('status').textContent=db.open?`بصمة دخول مفتوحة منذ ${db.open.date} الساعة ${db.open.time}.`:'لا توجد بصمة مفتوحة حالياً.';
 $('clockIn').disabled=!!db.open;$('clockOut').disabled=!db.open;
 let keys=Object.keys(db.days).sort().reverse();$('records').innerHTML='';
 if(!keys.length){$('records').textContent='لا توجد سجلات بعد.';return}
 keys.forEach(k=>{let x=db.days[k],m=duration(x),label=x.status==='holiday'?'عطلة':x.status==='worked'?'دوام':'لم يُسجّل';
 let sessions=(x.sessions||[]).map(s=>`${s.start||'—'} – ${s.end||'مفتوح'}`).join('، ');
 let div=document.createElement('div');div.className='entry';
 div.innerHTML=`<div class="row"><strong>${k}</strong><span class="pill">${label}</span><strong>${fmt(m)}</strong></div><div class="muted small">${sessions||'لا توجد بصمات'}</div><div class="row" style="margin-top:7px"><button class="secondary" data-edit="${k}">تعديل</button><button class="secondary" data-holiday="${k}">تحديد عطلة</button></div>`;
 $('records').appendChild(div);
 });
}
$('clockIn').onclick=()=>{let now=new Date(),k=dateKey(now),time=`${pad(now.getHours())}:${pad(now.getMinutes())}`;db.open={date:k,time};let d=dayObj(k);d.status='worked';d.sessions.push({start:time,end:''});db.days[k]=d;save();render()};
$('clockOut').onclick=()=>{if(!db.open)return;let now=new Date(),k=db.open.date,time=`${pad(now.getHours())}:${pad(now.getMinutes())}`;let d=dayObj(k),s=d.sessions[d.sessions.length-1];if(s&&!s.end)s.end=time;db.days[k]=d;db.open=null;save();render()};
$('rate').onchange=()=>{db.rate=Math.max(0,Number($('rate').value||0));save();render()};
$('employerHours').onchange=()=>{db.employer=$('employerHours').value;save();render()};
$('saveEntry').onclick=()=>{
 let k=$('entryDate').value;if(!k){alert('اختر التاريخ');return}
 let old=dayObj(k),status=$('dayStatus').value,start=$('startTime').value,end=$('endTime').value,reason=$('editReason').value.trim();
 if(status==='worked'&&(!start||!end)){alert('أدخل وقت الدخول والخروج، أو استخدم زر البصمة المباشر.');return}
 if(old.sessions.length||old.status!=='unrecorded'){old.audit=old.audit||[];old.audit.push({at:new Date().toISOString(),before:JSON.stringify(old),reason:reason||'تعديل يدوي'})}
 old.status=status;old.sessions=status==='worked'?[{start,end}]:[];db.days[k]=old;save();$('editReason').value='';render();alert('تم حفظ السجل');
};
$('records').onclick=e=>{
 let k=e.target.dataset.edit||e.target.dataset.holiday;if(!k)return;
 let d=dayObj(k);
 if(e.target.dataset.holiday){if(!confirm(`تحديد ${k} عطلة؟`))return;d.status='holiday';d.sessions=[];d.audit=d.audit||[];d.audit.push({at:new Date().toISOString(),reason:'تحديد عطلة'});db.days[k]=d;save();render();return}
 $('entryDate').value=k;$('dayStatus').value=d.status;
 if(d.sessions[0]){$('startTime').value=d.sessions[0].start||'';$('endTime').value=d.sessions[0].end||''}
 $('editReason').focus();
};
$('backup').onclick=()=>download('basmaty-backup.json',JSON.stringify(db,null,2),'application/json');
$('restoreBtn').onclick=()=>$('restoreFile').click();
$('restoreFile').onchange=async e=>{let f=e.target.files[0];if(!f)return;try{let x=JSON.parse(await f.text());if(!x.days)throw Error();db=x;save();render();alert('تمت الاستعادة')}catch{alert('ملف النسخة الاحتياطية غير صالح')}};
function download(name,data,type){let a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type}));a.href=u;a.download=name;a.click();URL.revokeObjectURL(u)}
$('exportCsv').onclick=()=>{let rows=[['التاريخ','الحالة','الدخول','الخروج','الساعات','الأجر التقديري']];Object.keys(db.days).sort().forEach(k=>{let d=db.days[k],s=d.sessions||[];rows.push([k,d.status,s.map(x=>x.start).join('|'),s.map(x=>x.end).join('|'),(duration(d)/60).toFixed(2),(duration(d)/60*Number(db.rate||0)).toFixed(2)])});download('basmaty-records.csv','\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\n'),'text/csv;charset=utf-8')};
$('print').onclick=()=>window.print();
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
render();