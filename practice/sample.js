/* 假資料：六個班各 40 人、三次複習考，全部由程式亂數產生，沒有任何真實學生。
   產生出來的是「每位學生每一題填的答案」，和匯入檔走同一套計算 */
var SAMPLE=(function(){
var OFF={"chi":0.947,"eng":0.713,"ma":-0.223,"mb":-0.122,"soc":0.618,"sci":-0.097};/*OFF*/
function rng(s){return function(){s=(s*1103515245+12345)%2147483648;return s/2147483648;};}
function gauss(R){return Math.sqrt(-2*Math.log(R()+1e-9))*Math.cos(6.2832*R());}
function two(n){return n<10?'0'+n:''+n;}
function sub(id){for(var i=0;i<SUBS.length;i++)if(SUBS[i].id===id)return SUBS[i];}
/* 三份考卷的題目表：數學的題數、題型、單元照 113–115 學測；其他科也照學測的題數和單元 */
function papers(id,R){
  var s=sub(id),o=[],e,i,k,n,L,a,j;
  for(e=0;e<3;e++){
    L=[];
    if(SHAPE[id])for(i=0;i<20;i++){k=SHAPE[id][e][i];L.push({no:k[0],k:k[1],p:5,u:s.units[k[2]]});}
    else if(id==='eng')for(i=0;i<46;i++)L.push({no:String(i+1),k:'s',p:i<30?1:2,u:s.units[i<10?0:i<20?1:i<30?2:i<34?3:4]});
    else{/* 國文、社會、自然：各單元題數照 115、114（國文另有 113）學測的選擇題 */
      var y=[115,114,id==='chi'?113:115][e];BANK.forEach(function(q){if(q.s===id&&q.id.indexOf(y)===0)L.push({no:String(L.length+1),k:q.k,p:id==='chi'&&q.k==='m'?4:2,u:q.u});});}
    for(i=0;i<L.length;i++){a='';
      if(L[i].k==='s')a=id==='ma'||id==='mb'?String(1+Math.floor(R()*5)):'ABCD'.charAt(Math.floor(R()*4));
      else if(L[i].k==='m'){while(a.length<2)for(a='',j=0;j<5;j++)if(R()<.5)a+=id==='ma'||id==='mb'?j+1:'ABCDE'.charAt(j);}
      else if(L[i].k==='f')a=String(10+Math.floor(R()*89));
      L[i].a=a;}
    o.push(L);
  }
  return o;
}
function wrong(q,r,all){
  var o=/[A-Z]/.test(q.a)?'ABCDE':'12345',i,s='',c;
  if(q.k==='w')return '0';
  if(q.k==='f')return String(10+(+q.a-10+1+Math.floor(r*88))%89);
  if(q.k==='s'){c=/[A-Z]/.test(q.a)?'ABCD':'12345';i=(c.indexOf(q.a)+1+Math.floor(r*(c.length-1)))%c.length;return c.charAt(i);}
  if(!all&&r<.6){c=o.charAt(Math.floor(r/.6*5));for(i=0;i<5;i++)if((q.a.indexOf(o.charAt(i))>=0)!==(o.charAt(i)===c))s+=o.charAt(i);if(s)return s;}
  for(i=0;i<5;i++)if(q.a.indexOf(o.charAt(i))<0)s+=o.charAt(i);
  return s;
}
var SEED={chi:182,eng:65,soc:468,sci:429};/*SEED*/
function make(off){
  off=off||OFF;var ex=[],si,id,cl=['201','202','203','204','205','206'],i,j,c,k,n;
  for(si=0;si<SUBS.length;si++){
    id=SUBS[si].id;var R=rng(7001+si*977+(SEED[id]||0)),P=papers(id,R),base={},S=[],cs=id==='ma'?cl.slice(0,3):id==='mb'?cl.slice(3):cl;
    for(i=0;i<SUBS[si].units.length;i++)base[SUBS[si].units[i]]=gauss(R)*.55;
    for(j=0;j<3;j++)S.push({name:'第 '+(j+1)+' 次複習考',date:'',sub:id,items:P[j],by:{},students:[]});
    /* 201 班的數A 和簡報第 3 頁用同一批數字 */
    var F=null;if(id==='ma'){F=rng(20261226);var B=[.9,.55,.35,.3,.4,.6,.1,0,-.55,-.2,.15,-.35,-.75,.3],un=SUBS[si].units;for(i=0;i<14;i++)base[un[i]]=B[i];}
    for(c=0;c<cs.length;c++)for(n=1;n<=40;n++){
      var sid='D'+cs[c]+two(n),deck=F&&c===0,G=deck?F:R,ab=gauss(G)*.8+(deck?0:off[id]),pr={},u,q,r1,r2,row;
      for(i=0;i<SUBS[si].units.length;i++){u=SUBS[si].units[i];pr[u]=1/(1+Math.exp(-(base[u]+ab+gauss(G)*(deck?.7:.4))));}
      for(j=0;j<3;j++){row=[];for(k=0;k<P[j].length;k++){q=P[j][k];r1=G();r2=R();row.push(r1<pr[q.u]?(q.k==='w'?String(q.p):q.a):wrong(q,r2,deck));}
        S[j].by[sid]=row;S[j].students.push({id:sid,cls:cs[c],no:String(n)});}
    }
    ex=ex.concat(S);
  }
  return ex;
}
return {make:make};
})();
if(typeof module!=='undefined')module.exports=SAMPLE;
