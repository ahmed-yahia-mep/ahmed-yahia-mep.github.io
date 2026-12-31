/* ============================================================
   محاكاة حيّة — كل رقم محسوب من معادلات الشرح نفسها
   ============================================================ */
(function(){
var G=9.81, RHO=1000, GAM=RHO*G;

function fmt(v,d){ if(!isFinite(v)) return '—'; d=(d===undefined)?2:d;
  var s=v.toFixed(d); if(Math.abs(v)>=1000) s=v.toFixed(0);
  return s.replace(/\.0+$/,''); }

/* ---------- canvas chart ---------- */
function chart(cv, series, o){
  o=o||{};
  var dpr=Math.min(window.devicePixelRatio||1,2);
  var W=cv.clientWidth||320, H=o.h||210;
  cv.width=W*dpr; cv.height=H*dpr; cv.style.height=H+'px';
  var c=cv.getContext('2d'); c.setTransform(dpr,0,0,dpr,0,0); c.clearRect(0,0,W,H);
  var padL=o.padL||42, padR=10, padT=12, padB=26;
  var xs=(o.xmin!==undefined)?o.xmin:Infinity, xe=(o.xmax!==undefined)?o.xmax:-Infinity;
  var ys=(o.ymin!==undefined)?o.ymin:Infinity, ye=(o.ymax!==undefined)?o.ymax:-Infinity;
  series.forEach(function(s){ s.pts.forEach(function(p){
    if(p[0]<xs)xs=p[0]; if(p[0]>xe)xe=p[0];
    if(p[1]<ys)ys=p[1]; if(p[1]>ye)ye=p[1]; }); });
  if(xs===xe) xe=xs+1; if(ys===ye) ye=ys+1;
  var pad=(ye-ys)*0.08; ys-=pad; ye+=pad;
  var X=function(x){ return padL+(x-xs)/(xe-xs)*(W-padL-padR); };
  var Y=function(y){ return H-padB-(y-ys)/(ye-ys)*(H-padT-padB); };
  // grid
  c.strokeStyle='#22334f'; c.lineWidth=1; c.font='10px Cairo,sans-serif'; c.fillStyle='#8fa3c0';
  var ny=4, i, v;
  for(i=0;i<=ny;i++){ v=ys+(ye-ys)*i/ny; var y=Y(v);
    c.beginPath(); c.moveTo(padL,y); c.lineTo(W-padR,y); c.stroke();
    c.textAlign='right'; c.fillText(fmt(v,Math.abs(v)<10?1:0),padL-4,y+3); }
  var nx=4;
  for(i=0;i<=nx;i++){ v=xs+(xe-xs)*i/nx; var x=X(v);
    c.strokeStyle='#1b2b46'; c.beginPath(); c.moveTo(x,padT); c.lineTo(x,H-padB); c.stroke();
    c.fillStyle='#8fa3c0'; c.textAlign='center'; c.fillText(fmt(v,0),x,H-padB+13); }
  // zero line
  if(ys<0&&ye>0){ c.strokeStyle='#3a5378'; c.beginPath(); c.moveTo(padL,Y(0)); c.lineTo(W-padR,Y(0)); c.stroke(); }
  // hlines
  (o.hlines||[]).forEach(function(hl){
    c.strokeStyle=hl.color||'#ff8b8b'; c.setLineDash([4,3]); c.lineWidth=1;
    c.beginPath(); c.moveTo(padL,Y(hl.y)); c.lineTo(W-padR,Y(hl.y)); c.stroke(); c.setLineDash([]);
    if(hl.label){ c.fillStyle=hl.color||'#ff8b8b'; c.font='9px Cairo,sans-serif'; c.textAlign='left';
      c.fillText(hl.label,padL+3,Y(hl.y)-3); }
  });
  // series
  series.forEach(function(s){
    c.strokeStyle=s.color||'#5b96ff'; c.lineWidth=s.w||2; c.setLineDash(s.dash||[]);
    c.beginPath(); var started=false;
    s.pts.forEach(function(p){ var x=X(p[0]),y=Y(p[1]);
      if(!started){c.moveTo(x,y);started=true;} else c.lineTo(x,y); });
    c.stroke(); c.setLineDash([]);
    if(s.fill){ c.fillStyle=s.fill; c.lineTo(X(s.pts[s.pts.length-1][0]),Y(ys)); c.lineTo(X(s.pts[0][0]),Y(ys)); c.closePath(); c.fill(); }
  });
  if(o.dot){ var dx=X(o.dot[0]), dy=Y(o.dot[1]);
    c.strokeStyle='rgba(255,212,121,.6)'; c.lineWidth=1; c.setLineDash([3,3]);
    c.beginPath(); c.moveTo(dx,padT); c.lineTo(dx,H-padB); c.stroke(); c.setLineDash([]);
    c.beginPath(); c.arc(dx,dy,6.5,0,Math.PI*2); c.fillStyle=o.dotColor||'#ffd479'; c.fill();
    c.strokeStyle='#081428'; c.lineWidth=2.5; c.stroke();
  }
  // axis labels
  c.fillStyle='#8fa3c0'; c.font='11px Cairo,sans-serif'; c.textAlign='center';
  if(o.xlabel) c.fillText(o.xlabel, (padL+W-padR)/2, H-4);
  if(o.ylabel){ c.save(); c.translate(11,(padT+H-padB)/2); c.rotate(-Math.PI/2); c.fillText(o.ylabel,0,0); c.restore(); }
}

function slider(id,label,min,max,step,val,unit){
  return '<div class="simrow"><label for="'+id+'"><span class="slb">'+label+'</span><b class="sres" id="'+id+'r" dir="ltr"></b></label>'+
   '<input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'">'+
   '<output id="'+id+'o">'+val+'</output><span class="u">'+unit+'</span></div>';
}

function sres(id,txt){ var e=document.getElementById(id+'r'); if(e) e.textContent=txt; }
function live(arr){ return arr.map(function(a){ return '<div class="lv"><span class="lk">'+a[0]+
  '</span><span class="lvv">'+a[1]+'<i>'+(a[2]||'')+'</i></span></div>'; }).join(''); }

/* ============================================================
   1) مضخة ترددية: N, S, D, H  →  Q, slip, ΔP, T, P
   ============================================================ */
function simPump(el){
  el.innerHTML=
   '<div class="simhead">محاكاة المضخة — غيّر السرعة أو الشوط أو القطر وشوف التصرف والانزلاق والقدرة</div>'+
   '<div class="simlive" id="pLive"></div>'+
   slider('pN','سرعة المضخة <span class="sy" dir="ltr">N</span>',120,1200,20,600,'rpm')+
   slider('pS','طول الشوط <span class="sy" dir="ltr">S</span>',20,200,5,100,'mm')+
   slider('pD','قطر البستم <span class="sy" dir="ltr">D</span>',40,200,5,100,'mm')+
   slider('pH','هيد الشبكة <span class="sy" dir="ltr">H</span>',5,120,1,30,'m')+
   '<canvas id="pCv" class="simcv"></canvas>'+
   '<div class="simout" id="pOut"></div>'+
   '<div class="simmath" id="pMath"></div>'+
   '<div class="simbts"><button class="btn ghost sm" data-reset="1">إرجاع القيم</button>'+
   '<button class="btn sm" data-example="1">مثال الملف (Vg=50 cm³، 20 rev/s، 100 bar)</button></div>';
  var C={c:0.05e-3, mu:1e-3, Lp:0.05, eta:0.90}; // خلوص 0.05 mm، ماء، طول الخلوص، كفاءة ميكانيكية
  var base={N:600,S:100,D:100,H:30};
  function calc(N,S,D,H){
    var A=Math.PI*D*D/4, Vg=A*S, w=2*Math.PI*N/60;
    var Qth=Vg*N/60, dP=RHO*G*H;
    var QL=Math.PI*D*Math.pow(C.c,3)*dP/(12*C.mu*C.Lp);
    var Qa=Math.max(Qth-QL,0), slip=Qth-Qa, ev=Qth>0?Qa/Qth:0;
    var Tt=Vg*dP/(2*Math.PI), Pap=GAM*Qa*H, Pin=ev>0? Pap/(C.eta*ev):0;
    return {A:A,Vg:Vg,w:w,Qth:Qth,dP:dP,QL:QL,Qa:Qa,slip:slip,ev:ev,Tt:Tt,Pap:Pap,Pin:Pin};
  }
  function draw(){
    var N=+S('pN').value, Sm=+S('pS').value/1000, D=+S('pD').value/1000, H=+S('pH').value;
    ['pN','pS','pD','pH'].forEach(function(k){ S(k+'o').textContent=S(k).value; });
    var r=calc(N,Sm,D,H);
    sres('pN','→ Qact '+fmt(r.Qa*1000,2)+' L/s');
    sres('pS','→ Vg '+fmt(r.Vg*1e6,1)+' cm³');
    sres('pD','→ A '+fmt(r.A*1e4,1)+' cm²');
    sres('pH','→ ΔP '+fmt(r.dP/1e5,1)+' bar');
    S('pLive').innerHTML=live([['التصرف الفعلي Qact',fmt(r.Qa*1000,2),'L/s'],
      ['الانزلاق',fmt(100*(1-r.ev),1),'%'],['قدرة الدخل Pin',fmt(r.Pin/1000,2),'kW']]);
    var pts=[], p2=[];
    for(var n=100;n<=1200;n+=20){
      var x=calc(n,Sm,D,H); pts.push([n,x.Qa*1000]); p2.push([n,x.Qth*1000]);
    }
    chart(S('pCv'),[{pts:p2,color:'#7e93b4',dash:[5,4],w:1.6},{pts:pts,color:'#5b96ff',w:2.4}],
      {xlabel:'N (rpm)',ylabel:'Q (L/s)',xmin:100,xmax:1200,h:200,dot:[N,r.Qa*1000]});
    S('pOut').innerHTML=
      out('التصرف النظري Qth', fmt(r.Qth*1000,2),'L/s')+
      out('التصرف الفعلي Qact', fmt(r.Qa*1000,2),'L/s','g')+
      out('الانزلاق QL', fmt(r.slip*1000,3),'L/s ('+fmt(100*(1-r.ev),1)+'%)','r')+
      out('فرق الضغط ΔP', fmt(r.dP/1e5,1),'bar')+
      out('العزم النظري Tt', fmt(r.Tt,1),'N·m')+
      out('قدرة الماء Pap', fmt(r.Pap/1000,2),'kW')+
      out('قدرة الدخل Pin', fmt(r.Pin/1000,2),'kW')+
      out('الإزاحة Vg', fmt(r.Vg*1e6,1),'cm³/rev');
    S('pMath').innerHTML=
      '<div class="mt">المعادلات بالتعويض:</div>'+
      eq2('A = πD²/4','π×'+fmt(D*1000,0)+'²/4 = '+fmt(r.A*1e4,1)+' cm²')+
      eq2('Vg = A·S',''+fmt(r.A*1e4,1)+' × '+fmt(Sm*1000,0)+' = '+fmt(r.Vg*1e6,1)+' cm³/rev')+
      eq2('Qth = Vg·N/60',''+fmt(r.Vg*1e6,1)+' cm³ × '+N+' rpm / 60 = '+fmt(r.Qth*1000,2)+' L/s')+
      eq2('ΔP = ρgH','1000×9.81×'+H+' = '+fmt(r.dP/1e5,2)+' bar')+
      eq2('QL = πDc³ΔP/(12μL)','π×'+fmt(D*1000,0)+'×(0.05mm)³×ΔP / (12×0.001×0.05) = '+fmt(r.QL*1000,4)+' L/s')+
      eq2('Qact = Qth − QL',''+fmt(r.Qth*1000,2)+' − '+fmt(r.QL*1000,4)+' = '+fmt(r.Qa*1000,2)+' L/s')+
      eq2('Tt = Vg·ΔP/2π',''+fmt(r.Vg*1e6,1)+' cm³ × '+fmt(r.dP/1e5,1)+' bar / 2π = '+fmt(r.Tt,1)+' N·m')+
      eq2('Pap = γ·Qact·H','9810 × '+fmt(r.Qa,5)+' × '+H+' = '+fmt(r.Pap/1000,2)+' kW')+
      '<div class="mnote">الخلوص c = 0.05 mm، اللزوجة μ = 0.001 Pa·s (ماء)، طول الخلوص L = 50 mm، والكفاءة الميكانيكية ηm = 0.90. القدرة الداخلة Pin = Pap/(ηm·ηv).</div>';
  }
  bind(el,draw);
  el.querySelector('[data-reset]').onclick=function(){ set({pN:600,pS:100,pD:100,pH:30}); draw(); };
  el.querySelector('[data-example]').onclick=function(){ set({pN:1200,pS:100,pD:25.2,pH:1019}); draw(); };
  function set(o){ for(var k in o){ var e=S(k); if(e) e.value=o[k]; } }
  draw();
  // تحقق من مثال الملف
  var ex=calc(1200,0.100,0.02523,1019.4);
  var chk='<div class="simchk">تحقق من مثال الشرح: Vg = '+fmt(ex.Vg*1e6,1)+' cm³/rev و N = 20 rev/s ← Qth = '+fmt(ex.Qth*1000,2)+' L/s (المطلوب 1.00) — و ΔP = '+fmt(ex.dP/1e5,0)+' bar ← Tt = '+fmt(ex.Tt,1)+' N·m (المطلوب 79.6)</div>';
  el.insertAdjacentHTML('beforeend',chk);
}

/* ============================================================
   2) عدد الأسطوانات → منحنى التصرف و Qmax/Qmin/δ
   ============================================================ */
function simCyl(el){
  el.innerHTML=
   '<div class="simhead">محاكاة عدد الأسطوانات — شوف منحنى التصرف بيتغير إزاي</div>'+
   '<div class="simlive" id="cLive"></div>'+
   slider('cN','عدد الأسطوانات',1,4,1,1,'')+
   slider('cRpm','السرعة <span class="sy" dir="ltr">N</span>',100,900,20,300,'rpm')+
   '<div class="simtog"><label><input type="checkbox" id="cDbl"> مزدوجة الفعل</label></div>'+
   '<canvas id="cCv" class="simcv"></canvas>'+
   '<div class="simout" id="cOut"></div>'+
   '<div class="simmath" id="cMath"></div>';
  function calc(n,dbl,rpm){
    var D=0.1, ST=0.1, A=Math.PI*D*D/4, r=ST/2, w=2*Math.PI*rpm/60, Qm1=A*w*r; // Qmax لأسطوانة واحدة
    var pts=[], sum=0, mx=0, mn=Infinity;
    for(var th=0; th<=360; th+=2){
      var q=0;
      for(var i=0;i<n;i++){
        var ph=th-(360/n)*i, a=ph*Math.PI/180;
        if(dbl){ q+=Qm1*Math.abs(Math.sin(a)); }
        else { var s=Math.sin(a); if(s>0) q+=Qm1*s; }
      }
      pts.push([th,q*1000]); sum+=q; if(q>mx)mx=q; if(q<mn)mn=q;
    }
    var Qmean=(dbl?2:1)*n*Qm1/Math.PI;   // متوسط نظري
    return {pts:pts,Qmean:Qmean*1000,Qmax:mx*1000,Qmin:mn*1000,delta:(mx-mn)/Qmean};
  }
  function draw(){
    var n=+S('cN').value, rpm=+S('cRpm').value, dbl=S('cDbl').checked;
    S('cNo').textContent=n; S('cRpmo').textContent=rpm;
    var r=calc(n,dbl,rpm);
    sres('cN','→ Qmax '+fmt(r.Qmax,2)+' L/s');
    sres('cRpm','→ Qmean '+fmt(r.Qmean,2)+' L/s');
    S('cLive').innerHTML=live([['Qmax',fmt(r.Qmax,2),'L/s'],['Qmin',fmt(r.Qmin,2),'L/s'],
      ['عدم الانتظام δ',fmt(100*r.delta,1),'%']]);
    var pk=r.pts.reduce(function(a,b){return b[1]>a[1]?b:a;},r.pts[0]);
    chart(S('cCv'),[{pts:r.pts,color:'#5b96ff',w:2.4,fill:'rgba(91,150,255,.14)'}],
      {xlabel:'زاوية الكرنك θ (°)',ylabel:'Q (L/s)',xmin:0,xmax:360,h:210,
       hlines:[{y:r.Qmean,color:'#5fd39b',label:'Qmean'}],dot:pk});
    S('cOut').innerHTML=
      out('Qmax', fmt(r.Qmax,2),'L/s')+out('Qmin', fmt(r.Qmin,2),'L/s')+
      out('Qmean', fmt(r.Qmean,2),'L/s')+out('δ = (Qmax−Qmin)/Qmean', fmt(100*r.delta,1),'%','r')+
      out('Qmean/Qmax', fmt(r.Qmean/r.Qmax,3),'','g');
    var pdf = n===1&&!dbl ? '0.318' : (n===2&&!dbl ? '0.637' : (n===3&&!dbl ? '0.955' : (n===4&&dbl ? '0.955' : '—')));
    S('cMath').innerHTML=
      '<div class="mt">المعادلات:</div>'+
      eq2('Q(θ) = Σ A·ω·r·sin θᵢ','مجموع أسطوانات مزحزحة بطور '+(360/n).toFixed(0)+'°'+(dbl?'، وكل أسطوانة بتطرد في الوشين':''))+
      eq2('Qmean = '+(dbl?'2':'1')+' n Aωr/π','= '+fmt(r.Qmean,2)+' L/s')+
      eq2('δ = (Qmax − Qmin)/Qmean','('+fmt(r.Qmax,2)+' − '+fmt(r.Qmin,2)+') / '+fmt(r.Qmean,2)+' = '+fmt(100*r.delta,1)+'%')+
      '<div class="mnote">D = 100 mm و S = 100 mm ثابتين. النسبة Qmean/Qmax المحسوبة = '+fmt(r.Qmean/r.Qmax,3)+
      (pdf!=='—' ? ' والمطلوب في جدول الشرح '+pdf+' → '+(Math.abs(r.Qmean/r.Qmax-parseFloat(pdf))<0.006?'مطابق':'راجع') : '')+
      '</div>';
  }
  bind(el,draw); draw();
}

/* ============================================================
   3) الرسم البياني الحقيقي: العجلة والاحتكاك مع السرعة
   ============================================================ */
function simInd(el){
  el.innerHTML=
   '<div class="simhead">محاكاة الرسم البياني — زوّد السرعة وشوف المستطيل بيتكسّر إزاي</div>'+
   '<div class="simlive" id="iLive"></div>'+
   slider('iN','سرعة المضخة <span class="sy" dir="ltr">N</span>',30,600,10,60,'rpm')+
   slider('iLs','طول ماسورة السحب <span class="sy" dir="ltr">Ls</span>',1,12,0.5,2,'m')+
   slider('iDs','قطر ماسورة السحب <span class="sy" dir="ltr">ds</span>',50,200,10,150,'mm')+
   '<canvas id="iCv" class="simcv"></canvas>'+
   '<div class="simout" id="iOut"></div>'+
   '<div class="simmath" id="iMath"></div>';
  var D=0.15, ST=0.2, Hss=4, Hsd=20, f=0.02, HATM=10.33, HVAP=0.24;
  function calc(N,Ls,ds){
    var A=Math.PI*D*D/4, as=Math.PI*ds*ds/4, r=ST/2, w=2*Math.PI*N/60;
    var kIn=(Ls/G)*(A/as)*r*w*w;         // معامل هيد العجلة (أقصاه)
    var kFr=f*(Ls/ds)*(1/(2*G))*Math.pow(A/as,2)*w*w*r*r; // أقصى احتكاك
    var sup=[], del=[], ideal=[];
    for(var th=0;th<=180;th+=2){
      var a=th*Math.PI/180;
      sup.push([th, Hss - kIn*Math.cos(a) - kFr*Math.sin(a)*Math.sin(a)]);
    }
    for(var th2=180;th2<=360;th2+=2){
      var b=(th2-180)*Math.PI/180;
      del.push([th2, Hsd + kIn*Math.cos(b) + kFr*Math.sin(b)*Math.sin(b)]);
    }
    return {kIn:kIn,kFr:kFr,sup:sup,del:del,pmin:HATM-(Hss+kIn)};
  }
  function draw(){
    var N=+S('iN').value, Ls=+S('iLs').value, ds=+S('iDs').value/1000;
    S('iNo').textContent=N; S('iLso').textContent=Ls; S('iDso').textContent=+S('iDs').value;
    var r=calc(N,Ls,ds);
    sres('iN','→ His,max '+fmt(r.kIn,2)+' m');
    sres('iLs','→ His,max '+fmt(r.kIn,2)+' m');
    sres('iDs','→ hfs,max '+fmt(r.kFr,2)+' m');
    S('iLive').innerHTML=live([['His,max',fmt(r.kIn,2),'m'],['أقل ضغط مطلق',fmt(r.pmin,2),'m'],
      ['حالة السحب', r.pmin>=HVAP?'سليم':'خطر انفصال','']]);
    var ideal=[[0,Hss],[180,Hss],[180,Hsd],[360,Hsd]];
    chart(S('iCv'),[
        {pts:[[0,Hss],[360,Hss]],color:'#7e93b4',dash:[5,4],w:1.4},
        {pts:[[0,Hsd],[360,Hsd]],color:'#7e93b4',dash:[5,4],w:1.4},
        {pts:[[0,Hss],[180,Hss],[180,Hsd],[360,Hsd]],color:'#4a6a94',dash:[2,3],w:1.6},
        {pts:r.sup,color:'#ff8b8b',w:2.4},
        {pts:r.del,color:'#5fd39b',w:2.4}
      ],{xlabel:'زاوية الكرنك θ (°)',ylabel:'الهيد (m)',xmin:0,xmax:360,h:230,
         hlines:[{y:Hss,color:'#8fa3c0',label:'Hss'},{y:Hsd,color:'#8fa3c0',label:'Hsd'}],
         dot:[0,r.sup[0][1]]});
    S('iOut').innerHTML=
      out('هيد العجلة His,max', fmt(r.kIn,2),'m','r')+
      out('أقصى احتكاك hfs,max', fmt(r.kFr,2),'m')+
      out('الضغط المطلق الأدنى', fmt(r.pmin,2),'m')+
      out('حالة السحب', r.pmin>=HVAP?'سليم':'خطر انفصال', '', r.pmin>=HVAP?'g':'r');
    S('iMath').innerHTML=
      '<div class="mt">المعادلات بالتعويض (عند θ = 0 و 90 و 180):</div>'+
      eq2('His = (Ls/g)(A/as)rω²cosθ','('+fmt(Ls,1)+'/9.81)×(A/as)×'+fmt(ST/2,2)+'×ω²×cosθ = أقصاه '+fmt(r.kIn,2)+' m')+
      eq2('hfs = f(Ls/ds)(1/2g)(A/as)²ω²r²sin²θ','أقصاه '+fmt(r.kFr,2)+' m عند θ = 90°')+
      eq2('Hscp = Hatm − (Hst,s + His)','10.33 − ('+Hss+' + '+fmt(r.kIn,2)+') = '+fmt(r.pmin,2)+' m')+
      '<div class="mnote">D = 150 mm، S = 200 mm، f = 0.02، Hss = 4 m، Hsd = 20 m، وضغط البخار 0.24 m. كل ما N زادت، ω² زادت، فالهيد العجلة والاحتكاك كبروا والخطين مالوا أكتر — ولو الضغط المطلق نزل تحت 0.24 m يبقى فيه انفصال.</div>';
  }
  bind(el,draw); draw();
}

/* ============================================================
   4) وعاء الهواء: تقليل النبض والشغل المفقود
   ============================================================ */
function simVessel(el){
  el.innerHTML=
   '<div class="simhead">محاكاة وعاء الهواء — شوف الاحتكاك بيرجع ثابت إزاي</div>'+
   '<div class="simlive" id="vLive"></div>'+
   slider('vN','السرعة <span class="sy" dir="ltr">N</span>',100,900,20,300,'rpm')+
   slider('vL','طول الماسورة <span class="sy" dir="ltr">L</span>',5,100,5,30,'m')+
   slider('vD','قطر الماسورة <span class="sy" dir="ltr">d</span>',40,150,5,80,'mm')+
   '<div class="simtog"><label><input type="checkbox" id="vDbl"> مضخة مزدوجة الفعل</label></div>'+
   '<canvas id="vCv" class="simcv"></canvas>'+
   '<div class="simout" id="vOut"></div>'+
   '<div class="simmath" id="vMath"></div>';
  var Dp=0.1, ST=0.1, f=0.02;
  function calc(N,L,d,dbl){
    var A=Math.PI*Dp*Dp/4, as=Math.PI*d*d/4, r=ST/2, w=2*Math.PI*N/60;
    var Vmax=(A/as)*w*r, Vm=Vmax/(dbl?2/Math.PI*2/Math.PI*Math.PI/2:Math.PI); // مضبوطة تحت
    Vm=(dbl?2:1)*Vmax/Math.PI;
    var hfMax=f*(L/d)*Vmax*Vmax/(2*G);
    var hfVes=f*(L/d)*Vm*Vm/(2*G);
    var saved=1-(Vm*Vm/(Vmax*Vmax))/(2/3);
    var pts=[], pts2=[];
    for(var th=0;th<=360;th+=2){
      var a=th*Math.PI/180, s=Math.abs(Math.sin(a));
      var v=(dbl?Vmax*Math.abs(Math.sin(a)):Math.max(0,Vmax*Math.sin(a)));
      pts.push([th, f*(L/d)*v*v/(2*G)]);
      pts2.push([th, hfVes]);
    }
    return {Vmax:Vmax,Vm:Vm,hfMax:hfMax,hfVes:hfVes,saved:saved,pts:pts,pts2:pts2};
  }
  function draw(){
    var N=+S('vN').value, L=+S('vL').value, d=+S('vD').value/1000, dbl=S('vDbl').checked;
    S('vNo').textContent=N; S('vLo').textContent=L; S('vDo').textContent=+S('vD').value;
    var r=calc(N,L,d,dbl);
    sres('vN','→ Vmax '+fmt(r.Vmax,2)+' m/s');
    sres('vL','→ hf '+fmt(r.hfMax,2)+' m');
    sres('vD','→ hf مع الوعاء '+fmt(r.hfVes,2)+' m');
    S('vLive').innerHTML=live([['Vmax',fmt(r.Vmax,2),'m/s'],['بدون وعاء',fmt(r.hfMax,2),'m'],
      ['مع الوعاء',fmt(r.hfVes,2),'m']]);
    chart(S('vCv'),[
        {pts:r.pts,color:'#ff8b8b',w:2.2,fill:'rgba(255,139,139,.10)'},
        {pts:r.pts2,color:'#5fd39b',w:2.4,dash:[6,3]}
      ],{xlabel:'زاوية الكرنك θ (°)',ylabel:'hف (m)',xmin:0,xmax:360,h:215,dot:[90,r.pts[45][1]],
         hlines:[{y:r.hfVes,color:'#5fd39b',label:'مع الوعاء'},{y:r.hfMax,color:'#ff8b8b',label:'أقصى بدون وعاء'}]});
    S('vOut').innerHTML=
      out('أقصى سرعة في الماسورة Vmax', fmt(r.Vmax,2),'m/s')+
      out('سرعة مع الوعاء Vm', fmt(r.Vm,2),'m/s','g')+
      out('أقصى احتكاك بدون وعاء', fmt(r.hfMax,2),'m','r')+
      out('احتكاك ثابت مع الوعاء', fmt(r.hfVes,2),'m','g')+
      out('الشغل المتوفّر', fmt(100*r.saved,1),'%','g');
    var pdfNum = dbl?39.2:84.8;
    S('vMath').innerHTML=
      '<div class="mt">المعادلات بالتعويض:</div>'+
      eq2('Vmax = (A/as)·ω·r','(A/as)×ω×'+fmt(ST/2,2)+' = '+fmt(r.Vmax,2)+' m/s')+
      eq2('Vm = '+(dbl?'2':'1')+'Vmax/π',''+fmt(r.Vm,2)+' m/s')+
      eq2('hf = f(L/d)V²/2g','بدون وعاء: '+fmt(r.hfMax,2)+' m — مع الوعاء: '+fmt(r.hfVes,2)+' m')+
      eq2('% الوفر = 1 − (Vm²/Vmax²)/(⅔)','1 − '+fmt(r.Vm*r.Vm/(r.Vmax*r.Vmax),3)+'/0.667 = '+fmt(100*r.saved,1)+'%')+
      '<div class="mnote">D = 100 mm، S = 100 mm، f = 0.02. النسبة المحسوبة '+fmt(100*r.saved,1)+'% والمطلوب في الشرح '+
      (dbl?'39.2% للمزدوجة':'84.8% للمفردة')+' → '+(Math.abs(100*r.saved-pdfNum)<0.5?'مطابق':'راجع')+'</div>';
  }
  bind(el,draw); draw();
}

/* ---------- helpers ---------- */
function S(id){ return document.getElementById(id); }
function out(k,v,u,cls){ return '<div class="o '+(cls||'')+'"><span class="ok">'+k+'</span><span class="ov">'+v+'</span><span class="ou">'+(u||'')+'</span></div>'; }
function eq2(l,r){ return '<div class="eqrow"><span class="eqf" dir="ltr">'+l+'</span><span class="eqr" dir="ltr">'+r+'</span></div>'; }
function bind(el,draw){
  el.querySelectorAll('input').forEach(function(inp){ inp.addEventListener('input',draw); inp.addEventListener('change',draw); });
}

window.SIMS={
  7:[{id:'sim-pump',build:simPump,title:'محاكاة المضخة'}],
  9:[{id:'sim-cyl',build:simCyl,title:'محاكاة عدد الأسطوانات'}],
  15:[{id:'sim-ind',build:simInd,title:'محاكاة الرسم البياني'}],
  22:[{id:'sim-vessel',build:simVessel,title:'محاكاة وعاء الهواء'}]
};
window.buildSims=function(n,host){
  (window.SIMS[n]||[]).forEach(function(s){
    var d=document.createElement('div'); d.className='simcard'; d.id=s.id; host.appendChild(d);
    s.build(d);
  });
};
})();
