/* 畫面。資料只放在這個分頁的記憶體，重新整理就回到假資料；學生的練題紀錄存在他自己的瀏覽器 */
(function(){
'use strict';
var Z=false,KIOSK=false,KN={s:'單選',m:'多選',f:'選填',g:'題組'},app=document.getElementById('app');
var UNITS=SUBS.map(function(s){return s.units.slice();}),EX=SAMPLE.make(),FAKE=true,EXTRA=[],MSG=[];
var T={sub:'ma',cls:'',ex:'',open:''},S={code:'',err:'',q:-1,pre:null,back:''},Q={pick:[],done:false},P=null;
var framed=false;try{framed=window.top!==window;}catch(e){framed=true;}

function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function subOf(id){for(var i=0;i<SUBS.length;i++)if(SUBS[i].id===id)return SUBS[i];}
function bankOf(id){return BANK.concat(EXTRA).filter(function(q){return q.s===id;});}
function playable(id){return bankOf(id).filter(function(q){return q.k!=='g';});}
function pct(r){return Math.round(r*100);}
function pts(x){return Math.round(x);}
function num(a,b){a=a+'';b=b+'';return (parseFloat(a)-parseFloat(b))||(a<b?-1:a>b?1:0);}
function pic(f){return '<img src="'+(window.IMG?IMG[f[0]]:'img/'+f[0]+'.png')+'" width="'+f[1]+'" height="'+f[2]+'" alt="題目圖 '+f[0]+'" draggable="false">';}

/* 練題紀錄：{codes:[題單代碼], lists:{代碼:[題目]}, done:{題目:得分比例}} */
var KEY='whsh-review-practice',mem={codes:[],lists:{},done:{},set:[]};
function store(){if(S.pre)return S.pre;try{var d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&d.codes)mem=d;}catch(e){}return mem;}
function keep(d){if(S.pre)return;mem=d;try{localStorage.setItem(KEY,JSON.stringify(d));}catch(e){}}

/* 考試與學生 */
function exams(sub){return EX.filter(function(e){return e.sub===sub;});}
function subsWith(){return SUBS.filter(function(s){return exams(s.id).length;});}
function roster(es){var o={},a=[],i;es.forEach(function(e){e.students.forEach(function(s){if(!o[s.id]){o[s.id]={};a.push(o[s.id]);}for(i in s)o[s.id][i]=s[i];});});return a.sort(function(x,y){return num(x.cls,y.cls)||num(x.no,y.no);});}
function classes(es){var o={};roster(es).forEach(function(s){o[s.cls]=1;});return Object.keys(o).sort(num);}
function codeOf(sub,es,id){
  var n=0,i,s=subOf(sub),w=CORE.weak(CORE.marks(es,id));for(i=0;i<es.length;i++)if(es[i].by[id])n++;
  w.forEach(function(k){k.ui=s.units.indexOf(k.u);});
  return {w:w,code:n?CORE.encode(SUBS.indexOf(s),Math.min(7,n),w,s.units,FAKE):''};
}
function open(code){var d=CORE.decode(code,SUBS);if(!d)return null;d.sub=SUBS[d.si];return d;}


/* 題單：三個單元輪流各拿一題，沒練過的在前；同一份題單每次打開都一樣 */
function listFor(code,d,more){
  var st=store(),L=st.lists[code]?st.lists[code].slice():[],bank=playable(d.sub.id),want=L.length?(more?L.length+3:L.length):6,seen={},pool,i,k,any;
  L.forEach(function(x){seen[x]=1;});
  if(L.length<want){
    pool=d.w.map(function(k){var o=CORE.order(bank,k.u,code);return o.filter(function(q){return st.done[q.id]===undefined;}).concat(o.filter(function(q){return st.done[q.id]!==undefined;})).filter(function(q){return !seen[q.id];});});
    for(any=true;any&&L.length<want;){any=false;for(i=0;i<pool.length&&L.length<want;i++)while(pool[i].length){k=pool[i].shift();if(!seen[k.id]){seen[k.id]=1;L.push(k.id);any=true;break;}}}
    if(L.length){st.lists[code]=L;keep(st);}
  }
  return L.map(function(x){for(i=0;i<bank.length;i++)if(bank[i].id===x)return bank[i];}).filter(Boolean);
}
function unitFor(q,d){for(var i=0;i<d.w.length;i++)if(d.w[i].u===q.u||(q.v||[]).indexOf(d.w[i].u)>=0)return d.w[i].u;return q.u;}

/* ---------- 學生 ---------- */
function squares(k){
  var h='',i;if(k.n<=8)for(i=0;i<k.n;i++)h+='<i'+(i<k.c?' class="ok"':'')+'></i>';else h='<u><s style="width:'+(k.c/k.n*100).toFixed(1)+'%"></s></u>';
  return '<div class="sq">'+h+'<span>'+k.n+' 題對 '+k.c+' 題</span></div>';
}
function vStudent(){
  if(!S.code)return vCode();
  var d=open(S.code),L=listFor(S.code,d),st=store(),h,i,q,r,few=d.w.some(function(k){return k.few;});
  if(S.q>=0&&L[S.q])return vQ(d,L);
  h=tabs()+'<h1>'+d.sub.name+'　'+(d.w.length?'先練'+(d.w.length>1?'這幾個':'這個')+'單元':'沒有掉分的單元')+'</h1><p class="lead">'+d.ne+' 次複習考合計，掉分最多的排前面'+(few?'。題數還少的單元先當參考，多考幾次會更準':'')+'</p><ul class="weak">';
  d.w.forEach(function(k){h+='<li><div class="u">'+esc(k.u)+(k.few?'<span class="few">只考過 '+k.n+' 題，先當參考</span>':'')+'</div>'+squares(k)+'<div class="lost"><small>掉</small> <span class="n">'+pts(k.lost)+'</span> <small>分</small></div></li>';});
  h+='</ul>';
  if(L.length){
    var dn=L.filter(function(q){return st.done[q.id]!==undefined;}).length,next=-1;
    for(i=0;i<L.length;i++)if(st.done[L[i].id]===undefined){next=i;break;}
    h+='<div class="part"><h2>你的題單　練了 '+dn+'／'+L.length+' 題</h2><div class="list">';
    for(i=0;i<L.length;i++){q=L[i];r=st.done[q.id];h+='<button data-go="'+i+'"><b>'+esc(q.src)+' 第 '+esc(q.no)+' 題</b><span>'+esc(unitFor(q,d))+'</span><em class="'+(r!==undefined&&r<1?'no':'')+'">'+(r===undefined?'開始練':r>=1?'答對':r>0?'部分對':'再練一次')+'</em></button>';}
    h+='</div><div class="acts">'+(next>=0?'<button class="btn go big" data-go="'+next+'">'+(dn?'繼續練':'開始練第一題')+'</button>':'<button class="btn go big" data-more="1">再加幾題</button>')+(next>=0?'<button class="btn big" data-more="1">再加幾題</button>':'')+'</div>'+(S.full?'<p class="lead">這幾個單元的題目都在題單裡了。</p>':'')+'</div>';
  }else if(d.w.length)h+='<div class="part"><h2>練習題還沒放進來</h2><p class="lead">'+d.sub.name+'的弱單元已經算出來了，練習題要等科內老師整理好題號、單元和答案。</p></div>';
  h+='<p class="foot">'+(S.pre?'這是老師預覽，練習不會留下紀錄。':'練習紀錄只存在這台裝置的瀏覽器。')+'<br>題單代碼　<b class="n">'+S.code+'</b>'+'</p><button class="link" data-leave="1">'+(S.pre?'回老師畫面':'換一份題單')+'</button>';
  return h;
}
/* 同一位學生的各科題單，切換用 */
function tabs(){
  var L=(store().set||[]);if(L.length<2||L.indexOf(S.code)<0)return '';
  return '<div class="seg subs">'+L.map(function(c){var d=open(c);return d?'<button data-tab="'+c+'" class="'+(c===S.code?'on':'')+'" aria-pressed="'+(c===S.code)+'">'+d.sub.name+'</button>':'';}).join('')+'</div>';
}
/* 一位學生全部科目的代碼 */
function allCodes(id,sub,code){return subsWith().map(function(s){return s.id===sub?code:codeOf(s.id,exams(s.id),id).code;}).filter(Boolean);}
function vCode(){
  var st=store(),h='<h1>考完複習考，接著練哪幾題？</h1><p class="lead">輸入老師發的題單代碼，裡面沒有姓名和學號</p><form class="code" id="cf"><input type="text" id="code" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="例如 '+demoCode().slice(0,5)+'-…" aria-label="題單代碼" value="'+esc(S.typed||'')+'"><button class="btn go big" type="submit">看我的題單</button></form>';
  if(S.err)h+='<p class="bad" role="alert">'+S.err+'</p>';
  if(FAKE&&!KIOSK)h+='<div class="acts"><button class="btn" data-demo="1">沒有代碼，先看示範學生（全科）</button></div>';
  if(st.codes.length){
    h+='<div class="mine"><h2>這台裝置用過的題單</h2>';
    st.codes.forEach(function(c){var d=open(c);if(d)h+='<div class="row"><b>'+d.sub.name+'</b><span>'+d.w.map(function(k){return '<span class="k">'+esc(k.u)+'</span>';}).join('')+'</span><button class="btn" data-code="'+c+'">打開</button></div>';});
    h+='<button class="link" data-clear="1">'+(S.sure?'確定清掉？再按一次':'清掉這台裝置的紀錄')+'</button></div>';
  }
  return h;
}
function demoCode(){var es=exams('ma');return FAKE&&es.length?codeOf('ma',es,'D20131').code:'9R308';}
function enter(c,pre){
  var d=open(c),st;if(!d){S.err=CORE.clean(c)?'這個代碼對不起來，請再檢查一次有沒有打錯。':'請輸入代碼。';S.typed=c;return false;}
  c=CORE.fmt(CORE.clean(c));S.err='';S.typed='';S.code=c;S.q=-1;S.full=false;S.pre=pre?{codes:[],lists:{},done:{},set:pre}:null;
  if(!pre){st=store();if(st.codes.indexOf(c)<0)st.codes=[c].concat(st.codes).slice(0,18);if((st.set||[]).indexOf(c)<0)st.set=[];keep(st);}
  return true;
}
function vQ(d,L){
  var q=L[S.q],i,h,o,r,a=Q.pick;
  h='<div class="q"><div class="bar"><h1>'+esc(q.src)+'　第 '+esc(q.no)+' 題</h1><button class="link" data-list="1">回題單</button></div><p class="lead">'+esc(unitFor(q,d))+'　'+KN[q.k]+'　題單第 '+(S.q+1)+'／'+L.length+' 題</p>';
  h+=q.img?'<div class="swipe"><span>'+(Z?'':'題目可以左右滑動')+'</span><button class="link" data-zoom="1">'+(Z?'放大看字':'縮小看整題')+'</button></div><div class="pic'+(Z?' fit':'')+'">'+q.img.map(pic).join('')+'</div>':paper(q);
  if(q.k==='f'){
    h+='<p class="how">照題目的圈號，一格填一個數字或負號</p><div class="box">';
    for(i=0;i<q.a.length;i++)h+='<label>'+(q.a.length>1?esc(q.no)+'-'+(i+1):'第 '+esc(q.no)+' 題')+'<input type="text" inputmode="text" maxlength="1" autocomplete="off" data-b="'+i+'" value="'+esc(a[i]||'')+'"'+(Q.done?' disabled':'')+'></label>';
    h+='</div>';
  }else{
    o=choices(q);
    h+='<p class="how">'+(q.k==='m'?'可以選好幾個':'選一個')+'</p><div class="opts">';
    for(i=0;i<o.length;i++){r=o.charAt(i);h+='<button data-o="'+r+'" aria-pressed="'+(a.indexOf(r)>=0)+'" class="'+(a.indexOf(r)>=0?'on':'')+(Q.done&&q.a.indexOf(r)>=0?' ans':'')+'"'+(Q.done?' disabled':'')+'>'+r+'</button>';}
    h+='</div>';
  }
  if(!Q.done)return h+'<div class="acts"><button class="btn go big" data-check="1" id="chk"'+(ready(q)?'':' disabled')+'>對答案</button></div></div>';
  r=CORE.frac(q,a.join(''));
  h+='<p class="res'+(r>=1?'':' no')+'" role="status">'+(r>=1?'答對了':(r>0?'部分對，這題拿 '+Math.round(r*100)+'% 的分數。':'這題沒拿到分。')+'<span class="nw">答案是 '+(q.k==='s'||q.k==='m'?q.a.split('').join('、'):q.a.split('').join('　'))+'</span>')+'</p><div class="acts">';
  h+=(S.q+1<L.length?'<button class="btn go big" data-go="'+(S.q+1)+'">下一題</button>':'<button class="btn go big" data-list="1">練完了，回題單</button>')+(r<1?'<button class="btn big" data-again="1">這題再試一次</button>':'')+'</div></div>';
  return h;
}
/* 國英社自的題目不放在網站上，連到大考中心原卷的那一頁。印在卷上的頁碼比 PDF 少 1（封面沒有編號） */
function sheetURL(q){return PAPER[q.src]+'#page='+q.pg;}
function paper(q){
  if(!q.pg)return '<div class="paper">題目請看紙本：<b>'+esc(q.src)+' 第 '+esc(q.no)+' 題</b></div>';
  return '<div class="paper"><a class="btn go big" href="'+esc(sheetURL(q))+'" target="_blank" rel="noopener">看題目（大考中心原卷）</a><p>從卷上印的第 '+(q.pg-1)+' 頁看起，找第 '+esc(q.no)+' 題</p></div>';
}
/* 選項個數看同出處、同單元的其他題，不會因為這題的答案是 E 才多出一個 */
function choices(q){
  if(q.o)return q.o;
  if(!/[A-Z]/.test(q.a))return '12345';if(q.u==='文意選填')return 'ABCDEFGHIJ';if(q.k==='m'||q.s==='sci'||q.u==='篇章結構')return 'ABCDE';
  var m='D';bankOf(q.s).forEach(function(x){if(x.src===q.src&&x.u===q.u&&x.k==='s'&&/^[A-Z]$/.test(x.a)&&x.a>m)m=x.a;});return m>'E'?'ABCDEFGHIJ':m>'D'?'ABCDE':'ABCD';
}
function ready(q){if(q.k!=='f')return Q.pick.length>0;for(var i=0;i<q.a.length;i++)if(!Q.pick[i])return false;return true;}

/* ---------- 老師 ---------- */
function opt(v,t,s){return '<option value="'+esc(v)+'"'+(v===s?' selected':'')+'>'+esc(t)+'</option>';}
function chosen(){var a=exams(T.sub);return T.ex===''?a:a.filter(function(e,i){return String(i)===T.ex;});}
function vTeacher(){
  var ss=subsWith();if(!ss.length)return '<h1>還沒有考試資料</h1><p class="lead">先到「資料」匯入。</p>';
  if(!exams(T.sub).length)T.sub=ss[0].id;
  var all=exams(T.sub),es=chosen(),cl,ids,g,h,i,k,st,low=0,few=[];if(!es.length){T.ex='';es=all;}
  cl=classes(es);if(T.want&&cl.indexOf(T.want)>=0)T.cls=T.want;if(T.cls!=='*'&&cl.indexOf(T.cls)<0)T.cls=cl[0];
  st=roster(es).filter(function(s){return T.cls==='*'||s.cls===T.cls;});ids=st.map(function(s){return s.id;});g=CORE.group(es,ids);
  var who={};st.forEach(function(s){s.r=codeOf(T.sub,es,s.id);s.r.w.forEach(function(k){(who[k.u]=who[k.u]||[]).push(s);});});
  h='<h1>這個班先補哪個單元？</h1><div class="seg" style="margin-top:14px">'+ss.map(function(s){return '<button data-sub="'+s.id+'" class="'+(s.id===T.sub?'on':'')+'" aria-pressed="'+(s.id===T.sub)+'">'+s.name+'</button>';}).join('')+'</div>';
  h+='<div class="pick"><label>班級<select id="cls">'+cl.map(function(c){return opt(c,c,T.cls);}).join('')+opt('*','全部班級',T.cls)+'</select></label><label>考試<select id="exs">'+opt('','全部合計（'+all.length+' 次）',T.ex)+all.map(function(e,i){return opt(String(i),e.name,T.ex);}).join('')+'</select></label></div>';
  h+='<div class="cols"><section><h2>各單元答對率，低的在前</h2><p class="lead">'+g.people+' 人，'+es.length+' 次考試'+(es.length>1?'合計':'')+'。點單元看名單'+(/^m/.test(T.sub)?'':'。單元是 AI 先擬，待科內確認')+'</p><div class="rate">';
  g.units.forEach(function(k){
    if(!k.ok){few.push(k);return;}low++;
    h+='<button data-unit="'+esc(k.u)+'" aria-expanded="'+(T.open===k.u)+'" class="'+(low<=3?'low':'')+'"><div class="t"><b>'+esc(k.u)+(k.few?'<span class="few">只考 '+k.per+' 題，先當參考</span>':'')+'</b><strong class="n">'+pct(k.rate)+'%</strong></div><div class="b"><i style="width:'+(k.rate*100).toFixed(1)+'%"></i></div></button>';
    if(T.open===k.u)h+=unitBox(k,who[k.u]||[]);
  });
  h+='</div>'+(few.length?'<p class="foot">只考了 1 到 2 題，先不排名：'+few.map(function(k){return esc(k.u);}).join('；')+'</p>':'')+'</section><section><h2>每位學生的弱單元</h2>';
  if(T.cls==='*')h+='<p class="lead">選一個班級，就會列出每位學生。</p>';
  else{
    h+='<p class="lead">「看題單」是學生看到的畫面。全班看答對率，這裡看每個人掉的分數，所以順序會不同</p><div class="acts">'+(framed?'<p class="lead">這裡不能列印。要印題單，請用單一檔案版打開。</p>':'<button class="btn go" data-print="all">列印全科題單</button><button class="btn" data-print="one">只印'+subOf(T.sub).name+'</button>'+(T.ex!==''?'<p class="lead">全科題單一律用全部考試合計</p>':''))+'</div><div><table class="stu"><thead><tr><th>座號</th><th>弱單元，數字是掉的分數</th><th></th></tr></thead><tbody>';
    st.forEach(function(s){h+='<tr><td class="n">'+esc(s.no)+'</td><td>'+(s.r.w.map(function(k){return '<span class="k">'+esc(k.u)+'<b class="n">'+pts(k.lost)+'</b></span>';}).join('')||'沒有掉分')+'</td><td class="r"><button class="link" data-id="'+esc(s.id)+'" data-see="'+s.r.code+'">看題單</button></td></tr>';});
    h+='</tbody></table></div>';
  }
  return h+'</section></div>';
}
function unitBox(k,w){
  var n=bankOf(T.sub).filter(function(q){return q.u===k.u&&q.img;}).length;
  return '<div class="open"><p>有 <b>'+w.length+'</b> 人的弱單元包含這個單元'+(w.length&&T.cls!=='*'?'，座號：':'')+'</p>'+(T.cls!=='*'&&w.length?'<p>'+w.map(function(s){return '<span class="seat n">'+esc(s.no)+'</span>';}).join('')+'</p>':'')+(n?'<button class="btn go" data-proj="'+esc(k.u)+'">帶全班練這個單元（'+n+' 則學測題）</button>':refs(k.u))+'</div>';
}
/* 沒有題目圖的科目：列出同單元的學測題，點了開原卷 */
function refs(u){
  var L=playable(T.sub).filter(function(q){return q.u===u;});if(!L.length)return '<p>這個單元還沒有練習題。</p>';
  return '<p>同單元的學測題，點了會開大考中心原卷</p><p class="refs">'+L.map(function(q){var t=esc(q.src.replace(/學測.*/,'學測'))+' 第 '+esc(q.no)+' 題'+(T.ans?'　<b>'+q.a+'</b>':'');return q.pg?'<a href="'+esc(sheetURL(q))+'" target="_blank" rel="noopener">'+t+'</a>':'<span>'+t+'</span>';}).join('')+'</p><button class="btn" data-ans="1">'+(T.ans?'收起答案':'顯示答案')+'</button>';
}
/* 投影：同單元學測題，新的年份在前 */
function vProj(){
  var q=P.list[P.i];
  return '<div class="proj" role="dialog" aria-label="投影"><div class="stage">'+q.img.map(pic).join('')+(P.ans?'<p class="a">'+(q.a?'答案　'+q.a.split('').join(q.k==='f'?'　':'、'):'題組含手寫題，請看大考中心公布的參考答案')+'</p>':'')+'</div><div class="ctl"><button class="btn" data-px="1">離開</button><div class="mid"><span id="more"></span>'+esc(P.u)+'　'+esc(q.src)+' 第 '+esc(q.no)+' 題　'+(P.i+1)+'／'+P.list.length+'</div><button class="btn" data-pa="1">'+(P.ans?'收起答案':'看答案')+'</button><button class="btn" data-pg="-1"'+(P.i?'':' disabled')+'>上一題</button><button class="btn go" data-pg="1"'+(P.i+1<P.list.length?'':' disabled')+'>下一題</button></div></div>';
}
function site(){return /^https?:$/.test(location.protocol)?location.href.replace(/#.*/,''):'';}
function qr(t){var c=qrcode(0,'M');c.addData(t);c.make();return '<div class="qr"><img src="'+c.createDataURL(4,16)+'" alt=""></div>';}
function paperOut(h){document.getElementById('print').innerHTML=h;document.body.className='p';if(document.querySelector('#print img'))setTimeout(function(){window.print();},150);else window.print();}
/* 全科題單：一位學生一張 A4，各科合計全部考試 */
function printAll(){
  var url=site(),ss=subsWith(),st=roster([].concat.apply([],ss.map(function(s){return exams(s.id);}))).filter(function(s){return s.cls===T.cls;}),h='';
  st.forEach(function(s){
    var cs=allCodes(s.id);
    h+='<div class="page">'+(url?qr(url+'#c-'+cs.join('_')):'')+'<h3>'+esc(s.cls)+' 班　'+esc(s.no)+' 號　複習考題單</h3><p>每科先練掉分最多的三個單元'+(FAKE?'（假資料）':'')+'</p><p>'+'題號都是學測歷屆試題，前面的數字是年度，例如 115 是 115 學測。'+(url?'掃 QR code 可以直接練、對答案':'答案查大考中心網站')+'</p><div class="grid">';
    cs.forEach(function(c){
      var d=open(c),bank=playable(d.sub.id);h+='<div class="blk"><h4>'+d.sub.name+'<small>'+d.ne+' 次合計</small></h4>'+(url?'<div class="cd">代碼 '+c+'</div>':'');
      if(!d.w.length)h+='<div>沒有掉分的單元</div>';
      d.w.forEach(function(k){var o=CORE.order(bank,k.u,c).slice(0,2);h+='<div class="w">'+esc(k.u)+'<small>'+k.n+' 題對 '+k.c+' 題，掉 '+pts(k.lost)+' 分'+(k.few?'（題數少）':'')+'</small></div><div>'+(o.length?o.map(function(q){return esc(q.src.replace(/ 學測.*/,''))+' 第 '+esc(q.no)+' 題';}).join('、'):'練習題整理中')+'</div>';});
      h+='</div>';});
    h+='</div></div>';
  });
  paperOut(h);
}
/* 列印單科：一張 A4 四份。放上網站後才會有 QR code */
function printSlips(){
  var es=chosen(),st=roster(es).filter(function(s){return s.cls===T.cls;}),sub=subOf(T.sub),url=site(),h='';
  st.forEach(function(s){
    var r=codeOf(T.sub,es,s.id),d=open(r.code),bank=playable(T.sub),n=d.ne;
    h+='<div class="slip">';
    if(url)h+=qr(url+'#c-'+r.code);
    h+='<h3>'+esc(s.cls)+' 班　'+esc(s.no)+' 號</h3><div>'+sub.name+'　'+n+' 次合計'+(FAKE?'（假資料）':'')+'</div>';
    if(!r.w.length)h+='<div class="w">沒有掉分的單元</div>';
    r.w.forEach(function(k){
      var o=CORE.order(bank,k.u,r.code).slice(0,2);
      h+='<div class="w">'+esc(k.u)+'<small>'+k.n+' 題對 '+k.c+' 題，掉 '+pts(k.lost)+' 分'+(k.few?'（題數少，先參考）':'')+'</small></div>'+(o.length?'<div>'+o.map(function(q){return esc(q.src)+' 第 '+esc(q.no)+' 題';}).join('<br>')+'</div>':'<div>練習題整理中</div>');
    });
    h+='<div class="c">'+(url?'掃 QR code 直接練，或輸入題單代碼<br><b>'+r.code+'</b>':bank.length?'題目看學測歷屆試題，答案查大考中心網站':'')+'</div></div>';
  });
  paperOut(h);
}

/* ---------- 全校 ---------- */
function vSchool(){
  var ss=subsWith(),h='<h1>各科目前的狀況</h1><p class="lead">全校合計。各科難度不同，不互相比較</p><div class="sch">';
  if(!ss.length)return '<h1>還沒有考試資料</h1><p class="lead">先到「資料」匯入。</p>';
  ss.forEach(function(s){
    var es=exams(s.id),ids=roster(es).map(function(x){return x.id;}),g=CORE.group(es,ids),low=g.units.filter(function(k){return k.ok;}).slice(0,3);
    h+='<section><div class="in2"><div class="hd"><h2>'+s.name+'</h2><b class="n">'+pct(g.rate)+'<small>%</small></b></div><p class="lead" style="margin:0">'+g.people+' 人，'+es.length+' 次合計答對率</p><h3 style="font-size:17px">最需要補的單元</h3><ul class="three">'+low.map(function(k){return '<li><span>'+esc(k.u)+(k.few?'<span class="few">只考 '+k.per+' 題，先當參考</span>':'')+'</span><b class="n">'+pct(k.rate)+'%</b></li>';}).join('')+'</ul></div></section>';
  });
  return h+'</div>';
}

/* ---------- 資料 ---------- */
function vData(){
  var h='<h1>放進複習考資料</h1><p class="lead">只在這台電腦計算，不上傳，關掉就清空</p>';
  h+='<ul class="steps"><li><h2>下載空白檔</h2><p>一科一次考試一個檔，裡面有考試、題目、作答三張表。作答可以填學生的答案，也可以只填對錯或得分</p>'+(framed?'<p class="lead">這裡不能下載，請用另外附的 Excel 檔。</p>':'<button class="btn" data-tpl="exam">考試空白檔</button><button class="btn" data-tpl="bank">練習題空白檔</button>'+(FAKE?'<p style="margin-top:14px">想先試試，可以下載數A 的假資料再匯入</p>'+exams('ma').map(function(e,i){return '<button class="btn" data-tpl="'+i+'">假資料　'+esc(e.name)+'</button>';}).join(''):''))+'</li>';
  h+='<li><h2>選檔案匯入</h2><p>可以一次選好幾個檔，假資料會自動清掉</p><label><input type="file" id="file" accept=".xlsx" multiple><span class="btn go">選 Excel 檔</span></label>';
  MSG.forEach(function(m){h+='<div class="msg '+m.t+'" role="status"><b>'+esc(m.h)+'</b>'+(m.l.length?'<ul>'+m.l.slice(0,12).map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+(m.l.length>12?'<li>還有 '+(m.l.length-12)+' 項</li>':'')+'</ul>':'')+'</div>';});
  h+='</li><li><h2>目前的資料'+(FAKE?'：假資料':'')+'</h2><table class="ex"><thead><tr><th>科別</th><th>考試</th><th>題數</th><th>總分</th><th>人數</th></tr></thead><tbody>'+EX.map(function(e){return '<tr><td>'+subOf(e.sub).name+'</td><td>'+esc(e.name)+(e.date?'　'+esc(e.date):'')+'</td><td class="n">'+e.items.length+'</td><td class="n">'+(e.total||total(e))+'</td><td class="n">'+e.students.length+'</td></tr>';}).join('')+'</tbody></table>'+(FAKE?'':'<button class="btn" data-reset="1">清掉匯入的資料，換回假資料</button>')+'</li>';
  h+='<li><h2>練習題</h2><table class="ex"><thead><tr><th>科別</th><th>可以對答案的題數</th><th>內容</th></tr></thead><tbody>'+SUBS.map(function(s){var n=playable(s.id).length;return '<tr><td>'+s.name+'</td><td class="n">'+n+'</td><td>'+(n?(s.id==='ma'||s.id==='mb'?'111–115 學測，直接看題目':s.id==='chi'?'113–115 學測，連到大考中心原卷':'114、115 學測，連到大考中心原卷'):'還沒有，等科內老師整理')+'</td></tr>';}).join('')+'</tbody></table></li>';
  h+='<li><h2>怎麼算的</h2><ul class="rule"><li>掉分：每題配分減掉拿到的分數，同單元加起來。</li><li>單選、選填全對才給分。多選照學測規則，錯一個選項拿六成，錯兩個拿兩成，錯三個以上或沒作答 0 分。手寫題用老師打的分數。只有對錯檔時，算不出多選的部分分數，掉分會偏高。</li><li>一個單元考滿 3 題才排名，掉分一樣多時，答對率低的排前面。滿 3 題的單元不到三個時（多半是只考過一次），先全部列出，並註明題數還少。</li><li>答對率：全對的題數除以總題數。</li><li>國文、英文、社會、自然只收選擇題，不含國寫、英文翻譯和作文、各科非選擇題。每題的單元是 AI 先擬的，正式使用前要由各科老師確認。</li></ul></li></ul>';
  return h;
}
function total(e){var t=0;e.items.forEach(function(q){t+=q.p;});return Math.round(t*100)/100;}
/* 讀儲存格的原值，不讀顯示出來的樣子（2.5 顯示成 3 時要讀 2.5）；日期格式的標成日期，免得 3-9 變成一串數字 */
function toSheets(wb){
  var o={};wb.SheetNames.forEach(function(n){
    var s=wb.Sheets[n],R=s['!ref']?XLSX.utils.decode_range(s['!ref']):null,rows=[],i,j,c,r;
    if(R)for(i=0;i<=Math.min(R.e.r,5000);i++){r=[];for(j=0;j<=Math.min(R.e.c,200);j++){c=s[XLSX.utils.encode_cell({r:i,c:j})];r.push(!c||c.v===undefined||c.t==='e'?'':c.t==='n'?(c.z&&XLSX.SSF.is_date(c.z)?(n==='考試'?XLSX.SSF.format('yyyy-mm-dd',c.v):'日期格式 '+(c.w||c.v)):String(Math.round(c.v*1e6)/1e6)):String(c.v));}rows.push(r);}
    o[n]=rows;});
  return o;
}
function take(name,r){
  if(r.err.length){MSG.push({t:'err',h:name+'：沒有匯入，請先改好這 '+r.err.length+' 項',l:r.err});return;}
  if(r.exam){
    var e=r.exam,s=subOf(e.sub),same=r.units.join('|')===s.units.join('|'),rest=FAKE?[]:EX.filter(function(x){return x.sub===e.sub&&x.name!==e.name;}),cl={},seat={},twin=[];
    if(!same&&rest.length){MSG.push({t:'err',h:name+'：沒有匯入',l:['這份檔案的'+s.name+'單元清單，和已經匯入的考試不同。請用同一份單元清單']});return;}
    if(!same){s.units=r.units;r.warn.push('這份檔案的'+s.name+'單元清單和系統原本的不同，已改用檔案裡的。題單可以照印；以後要讓學生用代碼上線練，網站上的清單也要一起更新');}
    if(FAKE){EX=[];FAKE=false;T={sub:e.sub,cls:'',ex:'',open:''};}
    var old=EX.filter(function(x){return x.sub===e.sub&&x.name===e.name;}).length;
    EX=EX.filter(function(x){return !(x.sub===e.sub&&x.name===e.name);});EX.push(e);
    EX.sort(function(a,b){return SUBS.indexOf(subOf(a.sub))-SUBS.indexOf(subOf(b.sub))||(a.date&&b.date&&a.date!==b.date?(a.date<b.date?-1:1):0)||(a.name<b.name?-1:1);});
    e.students.forEach(function(x){cl[x.cls]=(cl[x.cls]||0)+1;});
    roster(exams(e.sub)).forEach(function(x){var k=x.cls+' 班 '+x.no+' 號';if(x.no&&seat[k])twin.push(k);seat[k]=1;});
    rest.forEach(function(x){if(x.items.length===e.items.length&&JSON.stringify(x.by)===JSON.stringify(e.by))r.warn.push('作答和「'+x.name+'」完全一樣，是不是同一次考試匯入兩遍？');});
    if(twin.length)r.warn.push('同班同座號有兩個不同的學號，會被當成兩個人：'+twin.slice(0,5).join('、')+(twin.length>5?'…':'')+'。請檢查幾次考試的學號寫法');
    MSG.push({t:'',h:name+'：'+s.name+' '+e.name+(old?'（取代先前同名的考試）':''),l:[e.items.length+' 題，總分 '+e.total+' 分',e.students.length+' 人：'+Object.keys(cl).sort(num).map(function(c){return c+'（'+cl[c]+'）';}).join('、')]});
  }else{
    r.bank.forEach(function(q){EXTRA=EXTRA.filter(function(x){return x.id!==q.id;});EXTRA.push(q);});
    MSG.push({t:'',h:name+'：放進 '+r.bank.length+' 題練習題',l:[]});
  }
  if(r.warn.length)MSG.push({t:'warn',h:name+'：有幾件事請看一下',l:r.warn});
}
function load(files){
  var L=[].slice.call(files),i=0;MSG=[];
  (function next(){
    if(i>=L.length){draw();return;}
    var f=L[i++],R=new FileReader();
    R.onload=function(){var r;try{r=CORE.read(toSheets(XLSX.read(new Uint8Array(R.result),{type:'array',cellNF:true})),SUBS);}catch(e){r={err:['檔案打不開，請確認是 .xlsx'],warn:[]};}take(f.name,r);next();};
    R.onerror=function(){take(f.name,{err:['檔案讀不到'],warn:[]});next();};
    R.readAsArrayBuffer(f);
  })();
}
/* 產生 Excel：所有格子都設成文字，避免 3-9 被改成日期、05 變成 5 */
function sheet(rows,w){var s=XLSX.utils.aoa_to_sheet(rows.map(function(r){return r.map(String);})),k;for(k in s)if(k.charAt(0)!=='!'){s[k].t='s';s[k].z='@';}s['!cols']=w.map(function(x){return {wch:x};});return s;}
function unitSheet(){var n=0,o=[SUBS.map(function(s){n=Math.max(n,s.units.length);return s.name;})],i;for(i=0;i<n;i++)o.push(SUBS.map(function(s){return s.units[i]||'';}));return sheet(o,SUBS.map(function(){return 24;}));}
function book(e){
  var wb=XLSX.utils.book_new(),k={s:'單選',m:'多選',f:'選填',w:'手寫'},nos=[],i,q,a;
  if(!e)for(i=1;i<=20;i++)nos.push(String(i));else nos=e.items.map(function(q){return q.no;});
  XLSX.utils.book_append_sheet(wb,sheet([['考試名稱',e?e.name:''],['日期',e?e.date:''],['科別',e?subOf(e.sub).name:'數A'],['作答欄填的是','答案']],[14,24]),'考試');
  q=[['題號','題型','答案','配分','單元']].concat(e?e.items.map(function(q){return [q.no,k[q.k],q.a,q.p,q.u];}):nos.map(function(n){return [n,'','','',''];}));
  XLSX.utils.book_append_sheet(wb,sheet(q,[8,8,12,8,28]),'題目');
  a=[['學號','班級','座號'].concat(nos)].concat(e?e.students.map(function(s){return [s.id,s.cls,s.no].concat(e.by[s.id]);}):blankRows(nos.length+3));
  XLSX.utils.book_append_sheet(wb,sheet(a,[12,8,8].concat(nos.map(function(){return 7;}))),'作答');
  XLSX.utils.book_append_sheet(wb,unitSheet(),'單元清單');
  XLSX.utils.book_append_sheet(wb,sheet(HELP,[70]),'填寫說明');
  return wb;
}
function blankRows(n){var o=[],i,j,r;for(i=0;i<50;i++){for(r=[],j=0;j<n;j++)r.push('');o.push(r);}return o;}
var HELP=[['考試：填考試名稱、日期（例如 2027-02-25）、科別。科別照「單元清單」第一列的寫法。'],['考試：「作答欄填的是」填答案、對錯或得分，看學校拿得到哪一種。'],['　答案：作答填學生選的答案，題目表要填題型和答案。'],['　對錯：作答填 ○ 或 ×（也可以 1 或 0），題型和答案可以空白。'],['　得分：作答填每題得到的分數，題型和答案可以空白。'],['題目：題型填單選、多選、選填、手寫。答案直接連著寫，例如 135、-63、ABD。手寫題的答案留空白，送分題的答案寫「送分」。'],['題目：單元從「單元清單」複製。科內要用別的分類，直接改「單元清單」那一欄就好，一科最多 15 個單元。'],['題目超過 20 題就往下加列，「作答」也往右加欄。學生人數沒有限制。'],['作答：每位學生一列，不需要姓名。沒作答留空白，手寫題填得分。缺考的學生整列題目留空白。'],['貼上資料時請選「只貼上值」。匯入後請再看一次各單元答對率合不合理。']];
function bankBook(){var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,sheet([['科別','出處','題號','題型','答案','單元']].concat(blankRows(6)),[8,24,8,8,12,28]),'練習題');XLSX.utils.book_append_sheet(wb,unitSheet(),'單元清單');return wb;}
window.BOOKS={exam:book,bank:bankBook};

/* ---------- 換頁與事件 ---------- */
var TAB=[['s','學生'],['t','老師'],['a','全校'],['d','資料']],V='s';
function draw(top){
  var body=V==='s'?vStudent():V==='t'?vTeacher():V==='a'?vSchool():vData(),fake=FAKE&&(V!=='s'||(S.code?S.demo:!KIOSK));
  app.innerHTML='<header class="top"><div class="in"><span class="name">複習考練習系統</span>'+(fake?'<span class="fake">假資料</span>':'')+(KIOSK?'<div class="gap"></div>':'<nav>'+TAB.map(function(t){return '<button data-v="'+t[0]+'" class="'+(t[0]===V?'on':'')+'"'+(t[0]===V?' aria-current="page"':'')+'>'+t[1]+'</button>';}).join('')+'</nav>')+'</div></header><main class="in">'+body+'</main>'+(P?vProj():'');
  document.body.style.overflow=P?'hidden':'';if(P)setTimeout(below,60);
  if(top)window.scrollTo(0,0);
}
/* 投影時，畫面下方還有內容就提示 */
function below(){var s=app.querySelector('.stage'),m=document.getElementById('more');if(!s||!m)return;function f(){m.textContent=s.scrollHeight-s.clientHeight-s.scrollTop>24?'往下還有　':'';}s.onscroll=f;f();}
function go(h,swap){if(location.hash===h||(h==='#s'&&!location.hash)){route();return;}if(swap)location.replace(location.href.replace(/#.*/,'')+h);else location.hash=h;}
function listHash(){return S.pre?'#p':'#c-'+S.code;}
/* 網址：#s 學生 #t 老師 #a 全校 #d 資料；#c-代碼 是題單，後面加 -q3 是第 3 題；#p 老師預覽；#t-show 投影。按上一頁都回到前一層 */
function route(){
  var h=location.hash.replace('#',''),m=/^(.*?)-q(\d+)$/.exec(h),n=m?+m[2]-1:-1;if(m)h=m[1];
  if(h==='t-show'&&P){V='t';draw();return;}
  P=null;if(h==='t-show'||(h==='p'&&!S.pre&&!KIOSK)){location.replace(location.href.replace(/#.*/,'')+'#t');return;}
  if(/^c-.*_/.test(h)){var cs=h.slice(2).split('_').filter(function(c){return open(c);}).map(function(c){return CORE.fmt(CORE.clean(c));});S.pre=null;if(cs.length){var st=store();st.set=cs;st.codes=cs.concat(st.codes.filter(function(x){return cs.indexOf(x)<0;})).slice(0,18);keep(st);for(var ci=0,fi=0;ci<cs.length;ci++)if(open(cs[ci]).sub.id.charAt(0)==='m'){fi=ci;break;}location.replace(location.href.replace(/#.*/,'')+'#c-'+cs[fi]);return;}}
  if(/^c-/.test(h)){V='s';if(!S.code||S.pre||CORE.clean(h.slice(2))!==CORE.clean(S.code)){S.pre=null;if(!enter(h.slice(2)))S.code='';}}
  else if(h==='p'&&S.pre)V='s';
  else{V=KIOSK||!/^[tad]$/.test(h)?'s':h;S.code='';S.pre=null;n=-1;}
  if(S.code){if(n!==S.q)Q={pick:[],done:false};S.q=n;S.demo=open(S.code).demo;}
  draw(true);
}
function near(t,a){while(t&&t!==document){if(t.getAttribute&&t.getAttribute(a)!==null)return t;t=t.parentNode;}return null;}
app.addEventListener('click',function(e){
  var t=e.target,b,x,st,d,q;while(t&&t!==app&&t.tagName!=='BUTTON')t=t.parentNode;if(!t||t===app||t.disabled)return;
  function g(n){return t.getAttribute('data-'+n);}
  if(g('v')){T.ans=false;go('#'+g('v'));}
  else if(g('demo')){go('#c-'+allCodes('D20131').join('_'));}
  else if(g('tab')){if(S.pre){S.code=g('tab');S.q=-1;Q={pick:[],done:false};go('#p');}else go('#c-'+g('tab'),true);}
  else if(g('code')){go('#c-'+g('code'));}
  else if(g('leave')){go(S.pre?'#t':'#s');}
  else if(g('zoom')){Z=!Z;draw();}
  else if(g('clear')){if(!S.sure){S.sure=true;draw();}else{S.sure=false;mem={codes:[],lists:{},done:{},set:[]};keep(mem);draw();}}
  else if(g('more')){d=open(S.code);x=listFor(S.code,d).length;S.full=listFor(S.code,d,true).length===x;draw();}
  else if(g('go')){if(S.q<0)S.deep=true;go(listHash()+'-q'+(+g('go')+1),S.q>=0);}
  else if(g('again')){Q={pick:[],done:false};draw();}
  else if(g('list')){if(S.deep){S.deep=false;history.back();}else go(listHash(),true);}
  else if(g('o')){q=now();x=Q.pick.indexOf(g('o'));if(q.k==='m'){if(x>=0)Q.pick.splice(x,1);else Q.pick.push(g('o'));}else Q.pick=[g('o')];x=g('o');b=app.querySelector('.pic');st=b?b.scrollLeft:0;draw();b=app.querySelector('.pic');if(b)b.scrollLeft=st;b=app.querySelector('[data-o="'+x+'"]');if(b)b.focus();}
  else if(g('check')){q=now();if(!ready(q))return;Q.done=true;st=store();st.done[q.id]=CORE.frac(q,Q.pick.join(''));keep(st);b=app.querySelector('.pic');x=b?b.scrollLeft:0;draw();b=app.querySelector('.pic');if(b)b.scrollLeft=x;b=app.querySelector('.res');if(b&&b.scrollIntoView)b.scrollIntoView({block:'nearest'});}
  else if(g('sub')){T.sub=g('sub');T.ex='';T.open='';T.ans=false;draw();}
  else if(g('unit')){T.ans=false;T.open=T.open===g('unit')?'':g('unit');draw();}
  else if(g('ans')){T.ans=!T.ans;draw();}
  else if(g('see')){T.ans=false;enter(g('see'),allCodes(g('id'),T.sub,g('see')));location.hash='#p';}
  else if(g('proj')){P={u:g('proj'),i:0,ans:false,list:bankOf(T.sub).filter(function(q){return q.u===g('proj')&&q.img;})};go('#t-show');}
  else if(g('px')){location.hash='#t';}
  else if(g('pa')){P.ans=!P.ans;draw();if(P.ans){b=app.querySelector('.proj .a');if(b.scrollIntoView)b.scrollIntoView();}}
  else if(g('pg')){P.i+=+g('pg');P.ans=false;draw();}
  else if(g('print')){if(g('print')==='all')printAll();else printSlips();}
  else if(g('tpl')){x=g('tpl');if(x==='exam')XLSX.writeFile(book(),'考試空白檔.xlsx');else if(x==='bank')XLSX.writeFile(bankBook(),'練習題空白檔.xlsx');else{d=exams('ma')[+x];XLSX.writeFile(book(d),'假資料 數A '+d.name.replace(/\s/g,'')+'.xlsx');}}
  else if(g('reset')){SUBS.forEach(function(s,i){s.units=UNITS[i].slice();});EX=SAMPLE.make();EXTRA=[];FAKE=true;MSG=[];T={sub:'ma',cls:'',ex:'',open:''};draw(true);}
});
function now(){return listFor(S.code,open(S.code))[S.q];}
app.addEventListener('submit',function(e){e.preventDefault();var v=document.getElementById('code').value;if(enter(v))go('#c-'+S.code);else draw();});
app.addEventListener('change',function(e){var t=e.target;
  if(t.id==='cls'){T.ans=false;T.cls=T.want=t.value;draw();}else if(t.id==='exs'){T.ans=false;T.ex=t.value;T.open='';draw();}
  else if(t.id==='file'&&t.files.length)load(t.files);});
app.addEventListener('input',function(e){var i=e.target.getAttribute('data-b'),v,c,n;if(i===null)return;
  v=CORE.norm('f',e.target.value).replace(/[^0-9\-]/g,'').slice(-1);e.target.value=v;Q.pick[+i]=v;c=document.getElementById('chk');if(c)c.disabled=!ready(now());
  if(v&&(n=app.querySelector('[data-b="'+(+i+1)+'"]')))n.focus();});
app.addEventListener('keydown',function(e){var i=e.target.getAttribute&&e.target.getAttribute('data-b'),n;if(i===null||i===undefined)return;
  if(e.key==='Backspace'&&!e.target.value&&(n=app.querySelector('[data-b="'+(+i-1)+'"]'))){n.focus();}
  if(e.key==='Enter'&&(n=document.getElementById('chk'))&&!n.disabled)n.click();});
document.addEventListener('keydown',function(e){if(!P)return;if(e.key==='Escape')location.hash='#t';else if(e.key==='ArrowRight'&&P.i+1<P.list.length){P.i++;P.ans=false;draw();}else if(e.key==='ArrowLeft'&&P.i){P.i--;P.ans=false;draw();}});
window.addEventListener('afterprint',function(){document.body.className='';});
window.addEventListener('hashchange',route);
/* 從題單的 QR code 進來的學生，只看得到自己的題單 */
var C0=/^#c-(.+?)(-q\d+)?$/.exec(location.hash);if(C0)C0[1].split('_').forEach(function(c){var d=open(c);if(d&&!d.demo)KIOSK=true;});
route();
})();
