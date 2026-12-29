/* 計算核心：不碰畫面。計分、弱單元、題單代碼、匯入檔檢查都在這裡 */
var CORE=(function(){
'use strict';
var KIND={'單選':'s','多選':'m','選填':'f','手寫':'w'},MIN=3;
function str(v){return v===undefined||v===null?'':String(v).replace(/[\uFF01-\uFF5E]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-65248);}).replace(/^\s+|\s+$/g,'');}
/* 答案統一寫法：全形轉半形、去空白和逗號、英文大寫；多選依序排好 */
function norm(k,v){var s=str(v).toUpperCase().replace(/[\s,、，]/g,'').replace(/[\u2212\u2013\u2014]/g,'-');if(k==='m'||k==='s')s=s.replace(/[()\-.、]/g,'');return k==='m'?s.split('').sort().filter(function(c,i,a){return !i||c!==a[i-1];}).join(''):s;}
/* 選填去掉前面多的 0 再比，避免 Excel 把 05 變成 5 */
function bare(s){return s.replace(/^(-?)0+(?=\d)/,'$1');}
/* 給分比例：單選、選填全對才給；多選照學測規則，錯 k 個選項得 (5-2k)/5，整題沒作答 0 分；手寫直接用得分 */
function frac(q,a){
  if(q.free)return 1;
  if(q.k==='w'){var g=parseFloat(str(a));return isNaN(g)?0:Math.max(0,Math.min(1,g/q.p));}
  a=norm(q.k,a);if(!a)return 0;
  if(q.k==='f'&&a!==q.a&&bare(a)===bare(q.a))return 1;
  if(q.k!=='m')return a===q.a?1:0;
  if(q.o&&q.o.length>5)return a===q.a?1:0;
  var o=/[A-Z]/.test(q.a)?'ABCDE':'12345',k=0,i,c;
  for(i=0;i<o.length;i++){c=o.charAt(i);if((q.a.indexOf(c)>=0)!==(a.indexOf(c)>=0))k++;}
  return Math.max(0,(5-2*k)/5);
}
/* 一位學生在幾次考試裡的每一題：[{u 單元,p 配分,f 給分比例}] */
function marks(exams,id){
  var o=[],i,j,r,e;
  for(i=0;i<exams.length;i++){e=exams[i];r=e.by[id];if(!r)continue;for(j=0;j<e.items.length;j++)o.push({u:e.items[j].u,p:e.items[j].p,f:frac(e.items[j],r[j])});}
  return o;
}
/* 依單元加總：n 題數、c 全對題數、lost 掉的分數。滿 3 題的才排名；掉分多的在前，一樣多時答對率低的在前 */
function units(ms){
  var o={},a=[],i,k,m;
  for(i=0;i<ms.length;i++){m=ms[i];k=o[m.u];if(!k){k=o[m.u]={u:m.u,n:0,c:0,lost:0};a.push(k);}k.n++;if(m.f>=1)k.c++;k.lost+=m.p*(1-m.f);}
  for(i=0;i<a.length;i++){a[i].lost=Math.round(a[i].lost*10)/10;a[i].ok=a[i].n>=MIN;}
  a.sort(function(x,y){return (y.ok-x.ok)||(y.lost-x.lost)||(x.c/x.n-y.c/y.n)||(x.u<y.u?-1:1);});
  return a;
}
/* 弱單元：最多三個，沒掉分的不列。滿 3 題的單元湊不滿三個時（多半是只考過一次），改成全部依掉分排，題數不滿 3 的標 few */
function weak(ms){
  var a=units(ms).filter(function(k){return k.lost>=.5;}),b=a.filter(function(k){return k.ok;});
  if(b.length<3){b=a;b.sort(function(x,y){return (y.lost-x.lost)||(x.c/x.n-y.c/y.n)||(x.u<y.u?-1:1);});}
  return b.slice(0,3).map(function(k){return {u:k.u,n:k.n,c:k.c,lost:k.lost,few:!k.ok};});
}
/* 一群學生的各單元答對率＝全對題數÷題數；不滿 3 題的單元另外列；滿 3 題的單元不到三個時（多半只考過一次）全部一起排，標 few */
function group(exams,ids){
  var o={},a=[],i,j,l,e,r,k,q,N=0,C=0,seen={};
  for(i=0;i<exams.length;i++){e=exams[i];for(l=0;l<ids.length;l++){r=e.by[ids[l]];if(!r)continue;seen[ids[l]]=1;for(j=0;j<e.items.length;j++){q=e.items[j];k=o[q.u];if(!k){k=o[q.u]={u:q.u,n:0,c:0,per:0};a.push(k);}k.n++;N++;if(frac(q,r[j])>=1){k.c++;C++;}}}}
  var cnt={};for(i=0;i<exams.length;i++)for(j=0;j<exams[i].items.length;j++){q=exams[i].items[j];cnt[q.u]=(cnt[q.u]||0)+1;}
  for(i=0;i<a.length;i++){a[i].rate=a[i].c/a[i].n;a[i].per=cnt[a[i].u];a[i].few=cnt[a[i].u]<MIN;}
  var some=a.filter(function(k){return !k.few;}).length<3;for(i=0;i<a.length;i++)a[i].ok=some||!a[i].few;
  a.sort(function(x,y){return (y.ok-x.ok)||(x.rate-y.rate)||(x.u<y.u?-1:1);});
  return {units:a,rate:N?C/N:0,n:N,people:Object.keys(seen).length};
}
/* 題單代碼：只裝科目、考過幾次、最多三個弱單元的題數／答對數／掉分。沒有姓名、學號、班級。
   檢查碼連單元清單一起算：單元清單改過，舊代碼會被擋下，不會認成別的單元。
   假資料的代碼用另一種檢查碼，真資料的代碼不會被認成假資料 */
var B32='0123456789ABCDEFGHJKMNPQRSTVWXYZ',LEN=20;
function sum(b,salt){var c=hash(salt)%8191,i;for(i=0;i<b.length;i++)c=(c*33+b[i]*7+i+1)%8191;return c;}
function fmt(s){return s.replace(/(.{5})(?=.)/g,'$1-');}
function encode(si,ne,w,un,demo){
  var b=[],i,x,s='';
  function put(v,n){v=Math.max(0,Math.min(Math.pow(2,n)-1,Math.round(v)));for(var j=n-1;j>=0;j--)b.push(Math.floor(v/Math.pow(2,j))%2);}
  put(si,3);put(ne,3);
  for(i=0;i<3;i++){x=w[i];put(x?x.ui+1:0,4);put(x?x.n:0,7);put(x?x.c:0,7);put(x?x.lost:0,9);}
  put(sum(b,un.join('|')+(demo?'#demo':'')),13);
  for(i=0;i<b.length;i+=5)s+=B32.charAt(b[i]*16+b[i+1]*8+b[i+2]*4+b[i+3]*2+b[i+4]);
  return fmt(s);
}
function clean(t){return str(t).toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,'');}
function decode(t,subs){
  t=clean(t);var b=[],i,j,v,p=0,w=[];
  function get(n){for(var r=0,j=0;j<n;j++)r=r*2+b[p++];return r;}
  if(t.length!==LEN)return null;
  for(i=0;i<t.length;i++){v=B32.indexOf(t.charAt(i));if(v<0)return null;for(j=4;j>=0;j--)b.push(Math.floor(v/Math.pow(2,j))%2);}
  var o={si:get(3),ne:get(3),w:w},s=subs[o.si];if(!s)return null;
  for(i=0;i<3;i++){var u=get(4),n=get(7),k=get(7),l=get(9);if(u)w.push({ui:u-1,u:s.units[u-1],n:n,c:k,lost:l,few:n<MIN});}
  v=get(13);u=s.units.join('|');if(v===sum(b.slice(0,87),u))return o;if(v===sum(b.slice(0,87),u+'#demo')){o.demo=true;return o;}return null;
}
/* 題單順序：每份題單的題目順序不同（用代碼算），同一份每次打開都一樣 */
function hash(s){var h=2166136261,i;for(i=0;i<s.length;i++){h^=s.charCodeAt(i);h=(h+((h<<1)+(h<<4)+(h<<7)+(h<<8)+(h<<24)))>>>0;}h^=h>>>13;h=(h+(h<<3))>>>0;return h;}
function order(bank,u,code){
  var m=[],v=[],i,q;for(i=0;i<bank.length;i++){q=bank[i];if(q.u===u)m.push(q);else if(q.v&&q.v.indexOf(u)>=0)v.push(q);}
  function by(x,y){return hash('s586'+clean(code)+x.id)-hash('s586'+clean(code)+y.id);}
  return m.sort(by).concat(v.sort(by));
}
/* 匯入：sheets 是 {工作表名稱:[[儲存格…]…]}。回傳 {exam 或 bank, err, warn} */
function head(rows,names){var i,j,h,m,x;for(i=0;i<Math.min(rows.length,6);i++){h=(rows[i]||[]).map(str);m={};x=0;for(j=0;j<names.length;j++){m[names[j]]=h.indexOf(names[j]);if(m[names[j]]>=0)x++;}if(x===names.length)return {r:i,c:m,h:h};}return null;}
function answerOK(k,a){return k==='s'?/^([1-5]|[A-J])$/.test(a):k==='m'?/^([1-5]{1,5}|[A-E]{1,5})$/.test(a):k==='f'?/^[0-9\-]{1,8}$/.test(a):true;}
/* mode：a 作答欄填的是答案；r 對錯；s 得分。後兩種不需要題型和答案 */
function readItems(rows,nm,err,extra,mode){
  var need=mode&&mode!=='a'?nm.filter(function(x){return x!=='題型'&&x!=='答案';}):nm,H=head(rows,need),o=[],i,r,q,seen={},any=0;
  if(!H){err.push('找不到標題列，需要這幾欄：'+need.join('、'));return o;}
  function at(r,n){return H.h.indexOf(n)<0?'':str(r[H.h.indexOf(n)]);}
  for(i=H.r+1;i<rows.length;i++)if(H.h.some(function(h,j){return h&&h!=='題號'&&str((rows[i]||[])[j]);}))any++;
  if(!any){err.push('題目表還沒有填');return o;}
  for(i=H.r+1;i<rows.length;i++){r=rows[i]||[];var no=at(r,'題號');if(!at(r,'答案')&&!at(r,'單元')&&!at(r,'題型')&&!at(r,'配分'))continue;
    var w='第 '+(i+1)+' 列（題號 '+(no||'空白')+'）';if(!no){err.push(w+'沒有題號');continue;}
    var kn=at(r,'題型'),k=KIND[kn],raw=at(r,'答案');
    if(need!==nm)k='w';
    if(!k){err.push(w+'題型「'+kn+'」看不懂，請填單選、多選、選填或手寫');continue;}
    q={no:no,k:k,a:k==='w'?'':norm(k,raw),u:at(r,'單元')};
    if(raw==='送分'&&k!=='w'){q.free=1;q.a='';}
    else if(k!=='w'&&!answerOK(k,q.a))err.push(w+'答案「'+raw+'」不合題型');
    if(!q.u)err.push(w+'沒有填單元');
    extra(q,r,H,w,seen);o.push(q);}
  return o;
}
var MODE={'':'a','答案':'a','對錯':'r','得分':'s'},YES=/^(○|◯|〇|O|V|✓|✔|√|對|1|T|TRUE|Y)$/i,NO=/^(×|✕|✗|X|錯|0|F|FALSE|N)$/i;
function day(v){var m=/(\d{2,4})\D+(\d{1,2})\D+(\d{1,2})/.exec(v),y;if(!m)return '';y=+m[1];if(y<1911)y+=1911;return y+'-'+(m[2].length<2?'0':'')+m[2]+'-'+(m[3].length<2?'0':'')+m[3];}
/* 檔案裡的「單元清單」和系統不同時，用檔案的 */
function readUnits(rows,sub,err){
  var h=(rows&&rows[0]||[]).map(str),j=h.indexOf(sub.name),o=[],i,v;if(j<0)return sub.units;
  for(i=1;i<rows.length;i++){v=str((rows[i]||[])[j]);if(v&&o.indexOf(v)<0)o.push(v);}
  if(!o.length)return sub.units;if(o.length>15)err.push('「單元清單」'+sub.name+'有 '+o.length+' 個單元，最多 15 個');
  return o;
}
function readExam(S,subs){
  var err=[],warn=[],info={},i,j,r,q,sub=null,un,mode;
  (S['考試']||[]).forEach(function(r){info[str(r[0])]=str(r[1]);});
  for(i=0;i<subs.length;i++)if(subs[i].name===info['科別'])sub=subs[i];
  mode=MODE[info['作答欄填的是']||''];
  if(!info['考試名稱'])err.push('「考試」工作表沒有填考試名稱');
  if(!sub)err.push('「考試」工作表的科別「'+(info['科別']||'空白')+'」不在清單裡，請填：'+subs.map(function(s){return s.name;}).join('、'));
  if(!mode){err.push('「作答欄填的是」請填答案、對錯或得分');mode='a';}
  un=sub?readUnits(S['單元清單'],sub,err):[];
  var rows=S['作答'],H=head(rows,['學號','班級','座號']),by={},st=[],blank=0,skip=0;
  /* 沒寫明、但作答幾乎都是 ○×，就當作對錯 */
  if(mode==='a'&&H){var y=0,n=0;for(i=H.r+1;i<rows.length;i++)for(j=0;j<H.h.length;j++)if(H.h[j]&&!/^(學號|班級|座號|姓名)$/.test(H.h[j])){r=str((rows[i]||[])[j]);if(r){n++;if(/^([○◯〇×✕✗✓✔√對錯OXV]|TRUE|FALSE)$/i.test(r))y++;}}if(n&&y/n>.8){mode='r';warn.push('作答欄都是對錯記號，已改用對錯計算');}}
  var items=readItems(S['題目'],['題號','題型','答案','配分','單元'],err,function(q,r,H,at,seen){
    q.p=parseFloat(str(r[H.h.indexOf('配分')]));if(!(q.p>0))err.push(at+'配分要大於 0');if(seen[q.no])err.push(at+'題號重複');seen[q.no]=1;
    if(sub&&q.u&&un.indexOf(q.u)<0)err.push(at+'單元「'+q.u+'」不在'+sub.name+'的單元清單裡');},mode);
  if(!H)err.push('「作答」工作表找不到標題列：學號、班級、座號');
  else if(items.length){
    var col=items.map(function(q){return H.h.indexOf(q.no);}),miss=items.filter(function(q,i){return col[i]<0;}).map(function(q){return q.no;}),dup=items.filter(function(q,i){return col[i]>=0&&H.h.indexOf(q.no,col[i]+1)>=0;}).map(function(q){return q.no;});
    if(miss.length)err.push('「作答」工作表少了這些題號的欄位：'+miss.join('、'));
    if(dup.length)err.push('「作答」工作表有重複的題號欄位：'+dup.join('、'));
    var known={'學號':1,'班級':1,'座號':1,'姓名':1};items.forEach(function(q){known[q.no]=1;});
    var more=H.h.filter(function(x){return x&&!known[x];});if(more.length)warn.push('「作答」有題目表沒有的欄位，沒有採用：'+more.join('、'));
    var odd=[],gone={},cells=0,zero=0,nocls=0,lost=[],over={};
    if(!miss.length&&!dup.length)for(i=H.r+1;i<rows.length;i++){r=rows[i]||[];var id=str(r[H.h.indexOf('學號')]),cl=str(r[H.h.indexOf('班級')]).replace(/\s*班$/,''),no=str(r[H.h.indexOf('座號')]);
      if(!id&&!cl&&!no)continue;
      if(id&&!cl&&!no){skip++;continue;}
      if(!id){err.push('「作答」第 '+(i+1)+' 列沒有學號');continue;}
      if(by[id]){err.push('「作答」學號 '+id+' 出現兩次');continue;}
      var a=[],fill=0,good=0,o2=[];
      for(j=0;j<items.length;j++){q=items[j];var v=str(r[col[j]]),t=v;if(v){fill++;
        if(mode==='r')t=YES.test(v)?String(q.p):NO.test(v)?'0':null;
        else if(q.k==='w'){t=v.replace(/分$/,'');if(!/^\d+(\.\d+)?$/.test(t)||parseFloat(t)>q.p)t=null;}
        else if(!q.free){t=norm(q.k,v);if(q.k==='f'?!/^[0-9\-]+$/.test(t):q.k==='s'?!/^([1-9]|[A-J])$/.test(t):!/^([1-5]+|[A-E]+)$/.test(t))t=null;else if(q.k==='f'&&t!==q.a&&bare(t)===bare(q.a))zero++;}
        if(t===null){o2.push({j:j,t:'第 '+(i+1)+' 列第 '+q.no+' 題「'+v+'」'});if(parseFloat(v)>q.p)over[j]=(over[j]||0)+1;t='';}else good++;}
        a.push(t);}
      if(!fill||!good){blank++;if(fill)lost=lost.concat(o2);continue;}
      cells+=fill;odd=odd.concat(o2);if(!cl)nocls++;
      by[id]=a;st.push({id:id,cls:cl||'沒填班級',no:no});}
    if(blank)warn.push(blank+' 位學生沒有可以用的作答，當作缺考，沒有列入');
    if(skip)warn.push('有 '+skip+' 列沒有班級和座號（像是合計列），沒有列入');
    if(nocls)warn.push(nocls+' 位學生沒填班級');
    if(odd.length&&odd.length>cells*.05)err.push('有 '+odd.length+' 格作答看不懂，太多了，先不匯入。如果檔案裡是對錯或得分，請在「考試」工作表的「作答欄填的是」改成對錯或得分。例如：'+odd.slice(0,3).map(function(x){return x.t;}).join('；'));
    for(j in over)if(over[j]>=3&&over[j]>st.length*.05)err.push('第 '+items[j].no+' 題有 '+over[j]+' 位學生的得分超過配分 '+items[j].p+'，請檢查配分');
    if(!st.length&&!err.length)err.push(lost.length?'作答都看不懂，請確認「考試」工作表的「作答欄填的是」有沒有填對。例如：'+lost.slice(0,3).map(function(x){return x.t;}).join('；'):'「作答」工作表沒有學生');
    if(!err.length)audit();
    if(!err.length){odd=odd.filter(function(x){return !gone[x.j];});if(odd.length)warn.push('有 '+odd.length+' 格作答看不懂，以 0 分計算：'+odd.slice(0,5).map(function(x){return x.t;}).join('；')+(odd.length>5?'…':''));}
  }
  /* 匯入前再看一次每一題：整題空白、全體答錯、英文數字混用 */
  function audit(){
    var none=[],bad=[],mix=[],odd1=[],low=[],k,l,c,f,r,x;
    for(j=0;j<items.length;j++){q=items[j];if(q.free)continue;c=0;f=0;l=0;for(k=0;k<st.length;k++){r=by[st[k].id][j];if(r){f++;if(frac(q,r)>0)c++;if((q.k==='s'||q.k==='m')&&/[A-Z]/.test(q.a)!==/[A-Z]/.test(r))l++;}}
      if(!f)none.push(j);else if(l>f/2)mix.push(q.no);else if(!c&&f>=5)bad.push(q.no);
      if((q.k==='s'||q.k==='m')&&f>=10){var m={},t='';for(k=0;k<st.length;k++){r=norm(q.k,by[st[k].id][j]);if(r){m[r]=(m[r]||0)+1;if(!t||m[r]>m[t])t=r;}}if(t!==q.a&&m[t]>=f*.3&&m[t]>=2*(m[q.a]||0))odd1.push('第 '+q.no+' 題答案是 '+q.a+'，但最多人填 '+t+'（'+Math.round(m[t]/f*100)+'%）');}
      if(q.k==='w'&&mode!=='r'&&f>=10){x=0;for(k=0;k<st.length;k++)x=Math.max(x,parseFloat(by[st[k].id][j])||0);if(x&&x<q.p)low.push('第 '+q.no+' 題最高 '+x+' 分、配分 '+q.p);}}
    if(mode==='s'&&low.length>items.length/4)err.push('配分和得分對不起來，有 '+low.length+' 題沒有人拿到滿分。請檢查配分，或這份其實是對錯：'+low.slice(0,5).join('；'));
    else if(low.length)warn.push('沒有人拿到滿分，請確認配分：'+low.join('；'));
    if(mix.length)err.push('這幾題的答案和作答，一邊是英文、一邊是數字：第 '+mix.join('、')+' 題');
    else if(bad.length>items.length/4)err.push('有 '+bad.length+' 題全體都沒拿到分，先不匯入。請檢查答案有沒有對錯行，或作答欄填的其實是得分：第 '+bad.join('、')+' 題');
    else if(bad.length)warn.push('全體都沒拿到分，請確認答案有沒有打錯：第 '+bad.join('、')+' 題');
    if(odd1.length)warn.push('請確認答案有沒有打錯：'+odd1.join('；'));
    if(zero)warn.push('有 '+zero+' 格選填答案只差前面的 0（例如 05 和 5），當作答對');
    if(none.length){if(none.length===items.length){err.push('作答都是空白');return;}warn.push('整題都沒有人作答，沒有列入計算：第 '+none.map(function(x){return items[x].no;}).join('、')+' 題');
      none.forEach(function(x){gone[x]=1;});
      items=items.filter(function(q,i){return none.indexOf(i)<0;});for(k in by)by[k]=by[k].filter(function(x,i){return none.indexOf(i)<0;});}
  }
  if(err.length)return {err:err,warn:warn};
  var tot=0;items.forEach(function(q){tot+=q.p;});
  return {exam:{name:info['考試名稱'],date:day(info['日期']||''),sub:sub.id,items:items,by:by,students:st,total:Math.round(tot*100)/100},units:un,err:err,warn:warn};
}
function readBank(S,subs){
  var err=[],warn=[],o=readItems(S['練習題'],['科別','出處','題號','題型','答案','單元'],err,function(q,r,H,at,seen){
    var n=str(r[H.h.indexOf('科別')]),sub=null;subs.forEach(function(s){if(s.name===n)sub=s;});
    if(!sub){err.push(at+'科別「'+n+'」不在清單裡');return;}
    q.s=sub.id;q.src=str(r[H.h.indexOf('出處')]);if(!q.src)err.push(at+'沒有填出處');q.id=q.s+'|'+q.src+'|'+q.no;
    if(seen[q.id])err.push(at+'和前面的題目重複');seen[q.id]=1;
    if(q.k==='w'||q.free)err.push(at+'手寫題或送分題不能自動對答案，請拿掉');
    if(q.u&&sub.units.indexOf(q.u)<0)err.push(at+'單元「'+q.u+'」不在'+sub.name+'的單元清單裡');});
  return err.length?{err:err,warn:warn}:{bank:o,err:err,warn:warn};
}
function read(S,subs){
  if(S['練習題'])return readBank(S,subs);
  var miss=['考試','題目','作答'].filter(function(n){return !S[n];});
  if(miss.length)return {err:['檔案裡少了工作表：'+miss.join('、')],warn:[]};
  return readExam(S,subs);
}
return {MIN:MIN,norm:norm,frac:frac,marks:marks,units:units,weak:weak,group:group,encode:encode,decode:decode,clean:clean,fmt:fmt,order:order,read:read,str:str};
})();
if(typeof module!=='undefined')module.exports=CORE;
