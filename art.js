/* Canvas renderer. The koi is drawn from its spine in local cross sections.
   Paper fins, whiskers and the caudal fan have separate beats. */
window.SkyArt = canvas => {
  'use strict';
  const c=canvas.getContext('2d',{alpha:false});
  const {sin,cos,PI,random,min,max}=Math, tau=PI*2;
  const sky=new Image();sky.src='assets/sky.png';
  const gold='#ffe59c',ivory='#fffdec',coral='#ff411b',ink='#132443';
  let W,H,t,sx,sy,bg,stage;
  const dust=Array.from({length:155},()=>[random(),random(),random(),random()]);
  const shapeCache=new Map();
  function start(x,y,a=0,z=1){c.save();c.translate(x,y);if(a)c.rotate(a);if(z!==1)c.scale(z,z)}
  function end(){c.restore()}
  function paint(fill,stroke,width=1,p=null){
    if(fill){c.fillStyle=fill;p?c.fill(p):c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;p?c.stroke(p):c.stroke()}
  }
  function path(d,fill,stroke,width){
    if(!shapeCache.has(d))shapeCache.set(d,new Path2D(d));
    paint(fill,stroke,width,shapeCache.get(d));
  }
  function ring(x,y,r,fill,line,width=1,a=0,b=tau){
    c.beginPath();c.arc(x,y,r,a,b);paint(fill,line,width);
  }
  function smooth(pts,fill,line,width=1,close=false) {
    c.beginPath();c.moveTo(pts[0].x,pts[0].y);
    for(let i=1;i<pts.length-1;i++){
      const p=pts[i],q=pts[i+1];
      c.quadraticCurveTo(p.x,p.y,(p.x+q.x)*.5,(p.y+q.y)*.5);
    }
    c.lineTo(pts[pts.length-1].x,pts[pts.length-1].y);
    if(close)c.closePath();
    paint(fill,line,width);
  }
  function grad(x,y,X,Y,...colors){
    const g=c.createLinearGradient(x,y,X,Y);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g;
  }
  const halos={};
  function halo(x,y,r,col,strength=1){
    if(!halos[col]){
      const a=document.createElement('canvas');a.width=a.height=192;
      const b=a.getContext('2d'),g=b.createRadialGradient(96,96,0,96,96,96);
      for(let [z,alpha] of [[0,'ff'],[.18,'a5'],[.5,'38'],[.75,'0d'],[1,'00']])g.addColorStop(z,col+alpha);
      b.fillStyle=g;b.fillRect(0,0,192,192);halos[col]=a;
    }
    c.save();c.globalAlpha*=strength;c.drawImage(halos[col],x-r,y-r,r*2,r*2);end();
  }
  function glint(x,y,r,color=ivory,a=0){
    start(x,y,a,r);path('M0 -1 Q.09 -.08 .86 0 Q.08 .1 0 1 Q-.08 .1 -.86 0 Q-.08 -.08 0 -1',color);end()
  }
  function resize(w) {
    const scale=min(devicePixelRatio||1,2,2250/innerWidth);
    canvas.width=Math.round(innerWidth*scale);canvas.height=Math.round(innerHeight*scale);
    W=w.W;H=w.H;sx=canvas.width/W;sy=canvas.height/H;bg=null;
    c.lineCap='round';c.lineJoin='round';
  }
  function heavens(level) {
    const night=level===4, ember=level===3;
    if(level===3||night||level===5){
      const x=W*(night?.29:ember?.69:.5), y=H*(night?.32:ember?.75:.87);
      const R=min(W,H)*(night?.112:ember?.157:.235);
      start(x,y);
      c.globalCompositeOperation='screen';
      if(night){
        halo(0,0,R*3.5,'#6ca1ff',.64);
        c.globalAlpha=.38;
        c.beginPath();c.arc(0,0,R,-1.4,2.35);
        c.bezierCurveTo(-.17*R,.73*R,.68*R,-.61*R,cos(-1.4)*R,sin(-1.4)*R);
        paint('#c5edff');
      } else {
        halo(0,0,R*3.8,ember?'#ff805e':'#ffbf64',.72);
        c.globalAlpha=ember?.44:.27;
        ring(0,0,R,grad(0,-R,0,R,'#ffffdb',ember?'#ff4f1e':'#ffb01d','#ff803b00'));
        start(0,0,t*.014);
        for(let i=0;i<52;i++){
          c.rotate(tau/52);c.globalAlpha=.065+.047*sin(i*4+t*.6);
          c.beginPath();c.moveTo(0,-R);c.lineTo(-R*.13,-R*6);c.lineTo(R*.13,-R*6);c.closePath();
          paint(grad(0,-R,0,-R*6,'#ffe98c','#fff2ac00'));
        }end();
      }
      c.globalAlpha=.33;
      ring(0,0,R*1.12,null,ivory,1.2);
      ring(0,0,R*1.17,null,ivory,.7,t*.1,t*.1+4);
      for(let i=0;i<8;i++){
        const a=t*.04+i*PI/4;
        glint(cos(a)*R*1.12,sin(a)*R*1.12,i%2===0?9:4,gold);
      }
      end();
    }
    if(night){
      for(let i=0;i<3;i++){
        const p=(t*.24+i*.33)%1;
        if(p>.45)continue;
        start(W*(.4+i*.22-p),H*(-.15+p*2.4),2.43);
        c.globalAlpha=.66*sin(p*PI/.45);
        path('M-280 0 L0 -1.6 L0 1.6Z',grad(-280,0,0,0,'#b4faff00','#c0ffff'));
        glint(0,0,8);end();
      }
    }
  }
  function backdrop(level){
    if(!sky.naturalWidth){c.fillStyle='#075190';c.fillRect(0,0,W,H);return}
    if(!bg||stage!==level){
      stage=level;
      bg=document.createElement('canvas');bg.width=sky.width;bg.height=sky.height;
      const b=bg.getContext('2d');
      b.filter=['none','hue-rotate(-27deg) saturate(.95)','hue-rotate(55deg) saturate(.85)','hue-rotate(37deg) brightness(.48)','hue-rotate(2deg) saturate(1.35)'][level-1];
      b.drawImage(sky,0,0);b.filter='none';
      const g=b.createLinearGradient(0,0,0,bg.height);
      g.addColorStop(0,'#011a46ac');g.addColorStop(.18,'#072e5b00');
      g.addColorStop(.85,['#1d4fb600','#29dcc812','#ff734199','#bf4cfa24','#ffcc5240'][level-1]);
      g.addColorStop(1,'#072b5c61');b.fillStyle=g;b.fillRect(0,0,bg.width,bg.height);
    }
    const bh=H*1.035,bw=max(W*1.028,bh*1.29);
    c.drawImage(bg,(W-bw)*(.5+.42*sin(t*.09)),(H-bh)*(.5+.42*cos(t*.095)),bw,bh);
    heavens(level);
    // Distant cranes banking across the valley.
    for(let i=0;i<9;i++){
      const h=i%2?1:-1,sz=1-.043*i;
      start((t*38+W*.12)%(W+430)-i*30,H*.65+h*i*12-78*sin(.19*t+i*.12),-.14,sz);
      const flap=sin(t*4-i*1.2);
      c.globalAlpha=.38;
      path('M-11 -2 Q0 -1 7 -1 L13 0 L4 1 Q-2 3 -11 -2','#fff9d9');
      for(let j of [-1,1]){
        start(0,0);c.scale(1,j*(.68+.31*flap));
        path('M-4 0 Q-5 -7 -13 -20 Q1 -12 3 0','#fffde1');
        path('M-13 -20 L-10 -11 -5 -12Z','#092b57');end();
      }end();
    }
    for(let i=0;i<dust.length;i++){
      const [u,v,z,ph]=dust[i],k=t*(.2+ph)+z*29;
      const x=(u*W+t*(8+z*19))%(W+60)-30,y=v*H+sin(k)*18;
      c.globalAlpha=.22+.33*(.5+.5*cos(k*3));
      if(i%11===0)glint(x,y,2+z*5,gold);
      else if(i%(stage===3?3:7)===0){
        start(x,y,k*2,.45+.45*z);c.scale(1,.67+.36*cos(k*3));
        path('M-8 0Q-3 -6 6 -2L4 0L7 1Q0 6 -8 0',stage===2?'#bbffdc':stage===3?'#ffc9df':'#ffd2b8');end();
      }else ring(x,y,.4+z*1.25,ivory);
    }
    c.globalAlpha=1;
    for(let i=0;i<9;i++){
      const q=(t*.145+i*.377)%1;
      start(q*(W+460)-250,((i*.32+.15)%1)*H,-.26,.7+sin(i)*.28);
      c.globalAlpha=.23*sin(q*PI)**4;
      path('M-240 15 Q-81 -2 0 4 Q-80 .5 245 18 Q23 -9 -240 15','#afe9ff');end();
    }
  }
  function star(e) {
    let phase=t*2.6+e.seed;
    start(e.x,e.y+3*sin(phase),0,min(1,e.age*3.5)*(.99+.06*sin(phase)));
    halo(0,1,85,'#ffae21',.75);halo(0,0,54,'#fff8ad',.85);
    ring(0,0,27,null,'#ffec957d',1.25);
    for(let j of [-1,1]) {
      let a=phase*.49+j*PI/2;
      ring(0,0,31,null,gold,1.25,a,a+1.35);
      glint(cos(a)*31,sin(a)*31,4.6,ivory);
      glint(cos(a+.46)*38,sin(a+.46)*38,2.8,gold);
    }
    start(0,0,.095*cos(phase));
    const d='M0 -28 Q4 -6 22 0 Q4 5 0 28 Q-4 6 -22 0 Q-4 -6 0 -28Z';
    path(d,'#ffcc2f','#bc6717',3.2);
    path('M0 -28 L0 0 L-22 0 Q-4 -6 0 -28 M22 0 Q5 5 0 28 L0 0Z','#fff6ab');
    path('M-22 0 L0 0 L0 28Q-4 6 -22 0','#ff9410');
    path(d,null,'#fffac6',1.8);
    glint(0,0,14,'#fffef3');end();
    for(let i=0;i<7;i++){
      let a=phase+i*5;
      c.globalAlpha=.65+.35*sin(a);ring(28*sin(a*1.2),-13-31*cos(a),.9+.55*cos(a*2),gold)
    }end();
  }
  function mine(e) {
    const a=t*2+e.seed,z=min(1,e.age*1.9);
    start(e.x,e.y,0,z*(1+sin(a*2)*.036));
    if(e.age<1)ring(0,0,35+45*(1-e.age),null,'#ffb2a3',2);
    halo(0,0,84,'#fd102d',.82);
    for(let i=0;i<3;i++){
      const q=i*tau/3-a*.5;
      ring(0,0,35,null,'#ff7e67',1.4,q,q+1.07);
      glint(35*cos(q),35*sin(q),3.5,'#ffcd9e');
    }
    start(0,0,sin(a*.75)*.34);
    for(let i=0;i<8;i++){
      c.rotate(PI/4);
      path('M-9 -16L0 -36L9 -16Z','#6e1733','#ff9972',1.4);
      path('M0 -36L0 -15L8 -15Z','#ff332a');
      path('M0 -36L-3 -27L0 -25L3 -27Z','#ffe5ac');
    }
    end();
    ring(0,0,24,grad(0,-22,0,23,'#dd2034','#591233','#180d2b'),'#ffab79',2);
    ring(0,0,20,'#260d29','#ff4843',2);
    start(0,0,.09*sin(a));
    for(let h of [-1,1]){
      start(0,0);c.scale(h,1);
      path('M2 -3 Q15 -5 17 -14 L15 0 L9 10 L6 6 L2 9 L1 4Z','#b71835');
      path('M2 2 L15 -5 Q11 10 2 2','#ff7143','#f63a24',2.7);
      path('M2 2 L14 -4 Q10 8 2 2','#fffed0');end();
    }
    path('M0 -16L4 -11L0 -5L-4 -11Z M0 7L4 11L0 17L-4 11Z','#ff5440');
    end();
    for(let i=0;i<9;i++){
      const phase=(a*.4+i*.48)%1;
      c.globalAlpha=1-phase;glint(sin(i*5+phase)*36,-phase*55,3,'#ff9e79',a);
    }end();
  }
  function glass(e){
    start(e.x,e.y,.16*sin(2*t),min(1,e.age*3));
    halo(0,0,80,'#06ffee',.85);ring(0,0,26,'#007aab','#91fff2',2);
    for(let i=0;i<4;i++){c.rotate(PI/2);glint(0,30,6,ivory)}
    path('M-12 -14H12M-12 14H12M-9 -13 C-9 3 9 -3 9 13H-9C-9 -3 9 3 9 -13',null,ivory,2.5);
    path('M-7 -8L7 -8L0 0ZM-7 12 L0 6 L7 12Z','#94fff2');end();
  }
  function thread(w) {
    let pts=w.trail,f=w.fish;
    if(pts.length<2)return;
    const a=pts[0],b=pts[pts.length-1],boost=f.burst>0;
    smooth(pts,null,'#0837784a',15);
    smooth(pts,null,boost?'#63edff33':'#ffca3826',21);
    smooth(pts,null,boost?'#46f7ff88':'#ffaf29a1',10);
    smooth(pts,null,boost?'#88fffa':'#ffca4f',6);
    smooth(pts,null,ivory,3);
    for(let i=0;i<pts.length;i+=3){
      const p=pts[i],u=p.d*.076;
      const k=sin(t*6-u);
      ring(p.x+cos(u)*10,p.y+sin(u)*10,.85+.75*k,gold);
      if(i%15===0)glint(p.x,p.y,5+3*sin(t*5+u),ivory);
    }
    halo(a.x,a.y,27,'#ffb629',.85);glint(a.x,a.y,13,ivory);
    if(w.s.started&&f.distance-a.d>170&&Math.hypot(a.x-b.x,a.y-b.y)<90)
      ring(a.x,a.y,21+3*sin(t*7),null,gold,1.5);
  }
  function koi(f){
    let bones=[f,...f.spine];
    const section=(i,dist=0)=>{
      const b=bones[i];return {x:b.x-sin(b.a)*dist,y:b.y+cos(b.a)*dist}
    };
    let r=[15,17.6,18,17.5,16,14.5,13,11,9.5,8,6.5,5,4,3];
    function stripe(a,b,l,h,col,stroke,width) {
      let pts=[];
      for(let i=a;i<=b;i++)pts.push(section(i,l(i)*r[i]));
      for(let i=b;i>=a;i--)pts.push(section(i,h(i)*r[i]));
      smooth(pts,col,stroke,width,true);
    }
    halo(f.x,f.y,88,f.immune?'#64ffff':'#4cc7ff',.45);
    if(f.immune>0) {
      ring(f.x,f.y,41+sin(t*10)*3,'#a2fffc1f','#bcffffca',2);
      glint(f.x+40*cos(t*6),f.y+40*sin(t*6),9);
    }
    let tail=bones[11];
    start(tail.x,tail.y,tail.a+.16*sin(f.swim-4));
    for(let j of [-1,1]){
      start(0,0,.14*j*cos(f.swim-3.4));c.scale(1,j);
      path('M4 -4 C-20 -2 -21 21 -67 25 Q-54 20 -50 14 Q-67 18 -78 11 C-50 14 -40 -10 -16 -4 L4 -4',
        grad(-62,14,-5,0,'#fff8e4c9','#fffbef','#ffb787'),gold,1.45);
      path('M-58 12 Q-40 10 -28 0 Q-20 -6 -6 1 C-26 -1 -31 13 -58 12','#ff5c30');
      path('M-9 3Q-31 14 -57 19 M-23 -2Q-39 11 -71 12',null,'#e89f55',1);
      end();
    }end();
    for(let j of [-1,1]) {
      let b=bones[2];
      start(b.x,b.y,b.a+j*.18*sin(f.swim));c.scale(1,j);
      path('M2 9 C-3 42 -27 31 -49 46 L-41 38 Q-53 41 -63 40 C-36 33 -44 17 -23 14 L0 8',
        grad(-29,12,-24,42,'#ff9464','#fffefa','#fff1ceb5'),'#ffe5ac',1.25);
      path('M0 13 C-14 34 -26 24 -42 37Q-24 18 0 13',coral);
      path('M-3 12Q-27 17 -52 38 M-8 17 Q-17 28 -40 38',null,'#eeb266',1);
      end();
    }
    stripe(0,13,()=>-1,()=>1,'#fffbec','#bc7336',2);
    for(let j of [-1,1]){
      stripe(0,12,()=>j,()=>j*.76,'#abaac655');
    }
    stripe(2,6,i=>[-1,-1,-.24,-.96,-.85,-.58,-.09][i],
      i=>[0,0,.25,.65,.32,.87,.15][i],coral);
    stripe(7,11,i=>-.46+.43*sin(i*3),i=>.76+.18*sin(i*7),'#f63c14');
    for(let i=3;i<11;i++) {
      const b=bones[i];start(b.x,b.y,b.a);
      for(let j=-1;j<2;j++)ring(0,j*r[i]*.52,r[i]*.25,null,'#efb146a1',.95,2,4.2);
      end();
    }
    stripe(3,10,()=>-.075,i=>.21*sin(i*.56),'#ffffffc9','#ffd78a',.8);
    start(f.x,f.y,f.a);
    for(let j of [-1,1]) {
      c.beginPath();c.moveTo(18,j*6);c.bezierCurveTo(34,j*22,4,j*(32+7*sin(f.swim*.6)), -34,j*23);
      paint(null,'#eda435',2.2);paint(null,ivory,.95);
    }
    path('M-7 -17 C9 -18 26 -9 25 0 C26 9 9 18 -7 17',
      grad(0,-17,0,18,'#ffd59f','#fffdf0','#fffef9','#ffdfab'),'#f9bc6b',1.45);
    ring(8,0,8.4,coral);ring(8,-1,6.9,'#ff411b');
    for(let j of [-1,1]){
      start(0,0);c.scale(1,j);
      path('M-2 13 Q7 18 13 10 Q4 10 -2 13',ink);
      ring(7,13,3.25,'#542319','#ffa037',.8);ring(8,12,1.35,'white');
      ring(19,5,1,'#9a471c');end();
    }
    path('M22 -4Q26 0 22 4',null,'#b35427',1.1);end();
  }
  function feedback(w){
    for(let p of w.sparks){
      c.globalAlpha=1-p.t/p.life;
      glint(p.x,p.y,p.r*(1+.3*sin(p.t*12)),p.color,p.t*4);
    }
    for(let e of w.waves){
      const q=e.t/.65;
      if(e.flight) {
        c.globalAlpha=min(1,(1-q)*8,q*12);
        let u=q*q, x=e.x+(W*.5-84-e.x)*u+sin(u*PI)*e.bend;
        let y=e.y+(.066*H-e.y)*u-68*sin(PI*u);
        halo(x,y,37,'#ffbd21',.84);glint(x,y,14,gold,u*PI);glint(x,y,8,ivory);
        for(let i=1;i<=8;i++){
          const v=max(0,q-i*.011)**2;
          ring(e.x+(W*.5-84-e.x)*v+sin(v*PI)*e.bend,e.y+(.066*H-e.y)*v-68*sin(PI*v),3-i*.32,gold);
        }
      } else if(e.sun) {
        const r=e.r*(1-(1-q)**3);
        c.globalAlpha=(1-q)**1.4;
        ring(e.x,e.y,r,'#ffb93628',gold,5);
        ring(e.x,e.y,r*.95,null,ivory,2);
        start(e.x,e.y,q*.46);
        for(let i=0;i<32;i++){
          c.rotate(PI/16);
          glint(0,r,i%4===0?52:14,ivory);
          ring(0,r*.87,3,gold);
        }end();
      } else {
        c.globalAlpha=(1-q)**2;ring(e.x,e.y,e.r*(1-(1-q)**3),null,e.color,4-3*q);
      }
    }
    c.globalAlpha=1;
    for(let e of w.words){
      start(e.x,e.y-e.t*64,0,min(1,e.t*14+.3));
      c.globalAlpha=min(1,(1.16-e.t)*2.7);
      c.font='600 '+e.size+'px Outfit, sans-serif';c.textAlign='center';
      c.strokeStyle='#092f58';c.lineWidth=6;c.strokeText(e.text,0,0);c.fillStyle=e.color;c.fillText(e.text,0,0);
      end();
    }
  }
  function draw(w) {
    t=w.s.clock;
    c.setTransform(sx,0,0,sy,0,0);
    backdrop(w.s.stage);
    if(w.shake)c.translate(w.shake*20*sin(t*176),w.shake*19*cos(t*132));
    if(w.guide&&!w.s.count&&w.s.elapsed<12){
      const g=w.guide,r=min(146,W*.16),a=t*1.77+PI;
      start(g.x,g.y);
      c.globalAlpha=min(.86,(12-w.s.elapsed)*.45);
      c.setLineDash([4,10]);ring(0,0,r,null,ivory,2.3);c.setLineDash([]);
      ring(0,0,r,null,gold,2.6,a-.68,a);
      start(cos(a)*r,sin(a)*r,a);path('M0 12L-7 -6L0 -3L7 -6Z',ivory);end();end();
    }
    for(let e of w.loops){
      c.globalAlpha=(1-e.t/.68)**2;
      smooth(e.points,e.success?'#ffefab77':'#bcffff28',e.success?ivory:'#99eaff',5,true);
      c.globalAlpha=1;
    }
    // Neighbouring stars form a loose constellation, suggesting a single loop.
    const stars=w.things.filter(e=>e.type==='star');
    for(let i=0;i<stars.length;i++){
      for(let j=0;j<i;j++){
        let a=stars[i],b=stars[j],d=Math.hypot(a.x-b.x,a.y-b.y);
        if(d>188)continue;
        c.globalAlpha=min(1,(188-d)/65,a.age*3,b.age*3);
        c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);paint(null,'#fff4a48f',1.6);
        glint((a.x+b.x)*.5,(a.y+b.y)*.5,3.5+sin(4*t),gold);
        c.globalAlpha=1;
      }
    }
    for(let e of w.things)if(e.type==='star')star(e);else if(e.type==='glass')glass(e);
    thread(w);
    for(let e of w.things)if(e.type==='mine')mine(e);
    koi(w.fish);feedback(w);
    if(w.glow||w.flash){
      c.globalAlpha=w.flash*.6+w.glow*.7;c.fillStyle=w.flash?'#ff4c38':ivory;
      c.fillRect(0,0,W,H);c.globalAlpha=1;
    }
    if(w.aim){
      let {x,y}=w.aim;
      c.globalAlpha=min(1,max(0,(Math.hypot(x-w.fish.x,y-w.fish.y)-18)/30));
      ring(x,y,10,null,'#1539639c',3.5);ring(x,y,10,null,ivory,1.65);
      glint(x,y,6,ivory);
      c.globalAlpha=1;
    }
  }
  return {draw,resize};
};
