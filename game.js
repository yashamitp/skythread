/* Skythread — simulation in logical sky units, independent of device pixels. */
(() => {
  'use strict';
  const canvas=document.querySelector('#world'), sky=SkyArt(canvas);
  const {sin,cos,atan2,hypot,PI,random}=Math, TAU=PI*2;
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
  const between=(a,b)=>a+(b-a)*random();
  const sq=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
  const read=(key,alt)=>{try{return JSON.parse(localStorage.getItem('skythread.'+key))??alt}catch{return alt}};
  const save=key=>{try{localStorage.setItem('skythread.'+key,JSON.stringify(s[key]))}catch{}};
  const levels=[
    // Name, stars, seconds, simultaneous mines, motion, stars in view.
    ['First Light',5,40,1,0,5],
    ['Jade Sea',8,42,3,1,6],
    ['Ember Isles',10,42,4,2,7],
    ['Night Bloom',12,43,5,3,7],
    ['Sunspire',15,46,6,4,8]
  ];
  const s={stage:1,score:0,best:read('best',0),music:read('music',true),sound:read('sound',true),
    combo:0,hearts:3,mode:'menu',clock:0,started:false};
  const w={s,W:1600,H:900,fish:null,things:[],trail:[],waves:[],sparks:[],loops:[],words:[],
    aim:null,shake:0,flash:0,glow:0,guide:null};
  const keys=new Set();
  let mineTimer,starTimer,glassTimer,endDelay,accum=0,last=0,tick=0;
  function resize(){
    const W=w.W,H=w.H;
    w.H=Math.max(900,735*innerHeight/innerWidth);
    w.W=w.H*innerWidth/innerHeight;
    if(w.fish) {
      const points=new Set([w.fish,w.aim,w.guide,...w.fish.spine,...w.trail,...w.things,...w.waves,...w.words,...w.loops.flatMap(a=>a.points)]);
      for(let a of points) {
        if(a){a.x*=w.W/W;a.y*=w.H/H}
      }
    }
    sky.resize(w);
  }
  function show(mode) {
    s.mode=mode; keys.clear();w.aim=null;
    if(mode!=='playing') canvas.style.cursor='default';
    else canvas.style.cursor='none';
    UI.show(mode,s); Wind.set(s,mode);
  }
  function reward(points) {
    s.score+=points;
    if(s.score>s.best){s.best=s.score;save('best')}
  }
  function begin(stage) {
    let [stageName,goal,time]=levels[stage-1];
    Object.assign(s,{stage,stageName,goal,time,count:0,dash:1,started:false,elapsed:0,reason:''});
    if(stage===1) Object.assign(s,{score:0,combo:0,hearts:3});
    else s.hearts=Math.min(3,s.hearts+1);
    const W=w.W,H=w.H;
    const x=W*.50,y=H*.56;
    let fish={x,y,a:-.76,v:0,swim:0,immune:0,burst:0,spine:[],distance:0};
    for(let i=0;i<18;i++) fish.spine.push({x:x-i*7*cos(fish.a),y:y-i*7*sin(fish.a),a:fish.a});
    Object.assign(w,{fish,things:[],trail:[{x,y,d:0}],waves:[],sparks:[],loops:[],words:[],
      glow:.2,shake:0,flash:0,guide:null});
    endDelay=0;mineTimer=4.2;starTimer=0;glassTimer=stage===1?Infinity:8;
    if(stage===1) {
      // A live example of a loop, plus two groups to discover.
      w.guide={x:x+Math.min(146,W*.16),y};
      item('star',w.guide.x,y);
      item('star',.255*W,.395*H);item('star',.255*W+85,.395*H+63);
      item('star',.74*W,.30*H);item('star',.755*W,.30*H+105);
      item('mine',.36*W,.755*H);
    } else {
      replenish();
      for(let i=0;i<levels[stage-1][3];i++) spawn('mine',true);
    }
    Wind.play('launch');show('playing');
  }
  function item(type,x,y){
    const a=between(0,TAU), speed=type==='mine'?[0,29,48,63,79][s.stage-1]:
        type==='glass'?22:[0,7,10,16,22][s.stage-1];
    let e={type,x,y,vx:cos(a)*speed,vy:sin(a)*speed,seed:a,age:0,speed};
    w.things.push(e);return e;
  }
  function spawn(type,initial=false,near=null) {
    const mine=type==='mine',W=w.W,H=w.H;
    // Choose a clear patch. Progressive relaxation also supports narrow windows.
    for(let i=0;i<100;i++){
      let x=between(Math.max(118,W*.12),Math.min(W*.88,W-118)),y=between(H*.255,H*.81);
      if(near) {
        const a=between(0,TAU);x=near.x+cos(a)*105;y=near.y+sin(a)*105;
        if(x<110||y<.23*H||x>W-110||y>H-110)continue;
      }
      let p={x,y},factor=i<60?1:.74;
      if(sq(p,w.fish)<(mine?(initial?240:265):105)**2 *factor) continue;
      if(w.things.some(t=>sq(p,t)<((mine||t.type==='mine'?152:91)*factor)**2)) continue;
      return item(type,x,y);
    }
  }
  function count(type){return w.things.filter(t=>t.type===type).length}
  function replenish(){
    let needed=Math.min(s.goal-s.count,levels[s.stage-1][5])-count('star');
    while(needed>0){
      let a=spawn('star');if(!a)break;
      needed--;
      if(needed&&random()<.82&&spawn('star',false,a))needed--;
    }
  }
  function wave(q,color,r=95){
    w.waves.push({x:q.x,y:q.y,color,r,t:0});
  }
  function spray(q,n,color,speed=230) {
    for(let i=0;i<n;i++) {
      const a=between(0,TAU),v=between(.15,1)*speed;
      w.sparks.push({x:q.x,y:q.y,vx:cos(a)*v,vy:sin(a)*v,t:0,life:between(.27,.96),
        r:between(1.2,5),color:i%4===0?'#fffdf3':color});
    }
  }
  function say(p,text,color='#fff3b0',size=30) {
    w.words.push({x:clamp(p.x,116,w.W-116),y:Math.max(.22*w.H,p.y-34),text,color,size,t:0});
  }
  function inside(p,points) {
    let result=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++) {
      const a=points[i],b=points[j];
      if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x) result=!result;
    }
    return result;
  }
  function bind(points,targets) {
    const n=targets.filter(e=>e.type==='star').length;
    let m=targets.filter(e=>e.type==='mine').length;
    let center={x:0,y:0};
    for(const e of targets) {
      center.x+=e.x/targets.length;center.y+=e.y/targets.length;
      const color=e.type==='star'?'#ffd35c':e.type==='glass'?'#6bfffb':'#ff7049';
      wave(e,color);spray(e,27,color);
      if(e.type==='star')w.waves.push({x:e.x,y:e.y,t:0,flight:true,bend:between(-115,115)});
      if(e.type==='glass'){s.time+=5;say({x:e.x,y:e.y-34},'+5 s','#9bfff4')}
    }
    // Mixing a mine with a star cleanses a wider patch of sky. Count each
    // neighbour once, even if there are multiple mines inside the loop.
    if(n&&m) {
      const radius=350;
      w.waves.push({x:center.x,y:center.y,r:radius,sun:true,t:0});
      spray(center,58,'#ffe48d',620);
      for(let mine of w.things){
        if(mine.type!=='mine'||targets.includes(mine)||sq(mine,center)>radius*radius)continue;
        wave(mine,'#ffcc75');spray(mine,28,'#ffb865',335);
        targets.push(mine);m++;
      }
      Wind.play('launch');
    }
    let pointsEarned=n*(100+50*(n-1))+75*m+(n&&m?100:0);
    if(n||m){
      say(center,(m&&n?'Sunburst   ':n>1?n+' Stars   ':m?'Cleared   ':'')+'+'+pointsEarned);
      reward(pointsEarned);
    }
    s.combo=Math.max(s.combo,n);s.count+=n;
    if(n||targets.length>m)Wind.play('catch',n);
    if(m){Wind.play('crack');w.shake=.13}
    w.loops.push({points,t:0,success:true});
    w.glow=.11;
    w.things=w.things.filter(e=>!targets.includes(e));
    starTimer=.55;
    if(s.count>=s.goal) {
      reward(Math.ceil(s.time)*10);
      finish(true);
    }
  }
  // Intersect with older segments, allowing a small gap for hand-drawn loops.
  // Keep an open line on near misses so the player can correct their stroke.
  function weave(f) {
    const trail=w.trail, maxLength=1250;
    const newest=trail[trail.length-1];
    if(sq(newest,f)<5*5) return;
    trail.push({x:f.x,y:f.y,d:f.distance});
    while(f.distance-trail[0].d>maxLength)trail.shift();
    let empty;
    for(let i=trail.length-3;i>=0;i--) {
      const a=trail[i],b=trail[i+1];
      if(f.distance-b.d<110)continue;
      const dx=b.x-a.x,dy=b.y-a.y;
      const h=clamp(((f.x-a.x)*dx+(f.y-a.y)*dy)/(dx*dx+dy*dy),0,1);
      const d2=(a.x+dx*h-f.x)**2+(a.y+dy*h-f.y)**2;
      if(d2>24**2)continue;
      const pts=trail.slice(i);
      const targets=w.things.filter(e=>e.age>.15&&inside(e,pts));
      if(!targets.length){
        if(d2<5**2&&!empty)empty=pts;
        continue;
      }
      bind(pts,targets);w.trail=trail.slice(-1);return;
    }
    if(empty&&empty.length>28&&empty.length*6>180){
      let area=0;
      for(let j=0;j<empty.length;j++){let a=empty[j],b=empty[(j+1)%empty.length];area+=a.x*b.y-a.y*b.x}
      if(Math.abs(area)>3300){w.loops.push({points:empty,t:0,success:false});w.trail=trail.slice(-1)}
    }
  }
  function finish(won) {
    endDelay=won?1.04:.65;
    s.result=won?(s.stage===5?'won':'clear'):'lost';
    if(won){Wind.play('clear');spray(w.fish,74,'#ffe394',490);wave(w.fish,'#ffe59b',530)}
    else{s.reason=s.hearts?'Time ran out':'No hearts left';Wind.play('lost')}
  }
  function direction(){
    const has=(a,b)=>+(keys.has(a)||keys.has(b));
    return [has('ArrowRight','KeyD')-has('ArrowLeft','KeyA'),has('ArrowDown','KeyS')-has('ArrowUp','KeyW')];
  }
  function dash(){
    if(s.mode!=='playing'||s.dash<1||endDelay)return;
    const f=w.fish;
    s.dash=0;s.started=true;f.burst=.208;f.immune=Math.max(f.immune,.36);
    wave(f,'#c4ffff',110);spray(f,19,'#95fcff');Wind.play('dash');
  }
  function swim(dt){
    const f=w.fish,aim=w.aim;
    let [dx,dy]=direction(),speed=440;
    if(!dx&&!dy) {
      if(aim) {
        dx=aim.x-f.x;dy=aim.y-f.y;
        const dist=hypot(dx,dy);
        // Catch up on fast pointer arcs, then settle cleanly at the cursor.
        speed=Math.min(810,dist*17);
        if(dist<1.8)dx=dy=0;
      }
      if(!dx&&!dy)speed=0;
    }
    if(dx||dy){
      s.started=true;
      const diff=atan2(dy,dx)-f.a;
      const turn=dt*(aim&&f.burst<=0?22:15);
      f.a+=clamp(atan2(sin(diff),cos(diff)),-turn,turn);
    }
    if(f.burst>0) speed=1110;
    f.v+=(speed-f.v)*(1-Math.exp(-43*dt));
    const x=f.x,y=f.y;
    f.x=clamp(x+cos(f.a)*f.v*dt,16,w.W-16);
    f.y=clamp(y+sin(f.a)*f.v*dt,.112*w.H,w.H-19);
    const ds=hypot(f.x-x,f.y-y);
    f.distance+=ds;f.swim+=dt*3+ds*.016;
    f.burst=Math.max(0,f.burst-dt);f.immune=Math.max(0,f.immune-dt);
    s.dash=Math.min(1,s.dash+dt/3);
    // A constrained spine with a travelling lateral wave. Tail lags the head.
    let parent=f;
    for(let i=0;i<f.spine.length;i++){
      const b=f.spine[i],angle=atan2(parent.y-b.y,parent.x-b.x);
      let offset=angle-parent.a;
      offset=clamp(atan2(sin(offset),cos(offset)),-.275,.275);
      const wave=sin(f.swim-i*.46)*(.04+i*.011);
      b.a=i?parent.a+offset*(1-.13)+wave*.31:f.a;
      b.x=parent.x-7*cos(b.a);b.y=parent.y-7*sin(b.a);
      parent=b;
    }
    if(ds>.1 && random()<ds*.042)spray(parent,1,f.burst?'#88faff':'#ffe38b',64);
    if(ds>.01)weave(f);
  }
  // Leave a readable gap around every collectible, including when a mine
  // changes course. Reflect approaching velocities along the contact normal.
  function separate(){
    for(let i=1;i<w.things.length;i++){
      const a=w.things[i];
      for(let j=0;j<i;j++){
        const b=w.things[j],d2=sq(a,b);
        if(d2>=78*78||d2===0)continue;
        const d=Math.sqrt(d2),nx=(a.x-b.x)/d,ny=(a.y-b.y)/d;
        for(let [e,sign] of [[a,1],[b,-1]]){
          e.x+=nx*sign*(78-d)*.5;e.y+=ny*sign*(78-d)*.5;
          const approach=e.vx*nx+e.vy*ny;
          if(approach*sign<0){e.vx-=2*approach*nx;e.vy-=2*approach*ny}
        }
      }
    }
  }
  function moveThings(dt) {
    let f=w.fish;
    if(s.started&&s.stage>1)separate();
    for(let e of w.things){
      e.age+=dt;
      if(!s.started)continue;
      let mine=e.type==='mine';
      if(mine&&s.stage>=4) {
        // Late storms drift toward the player, with limited turning speed.
        let a=atan2(e.vy,e.vx),diff=atan2(f.y-e.y,f.x-e.x)-a;
        a+=clamp(atan2(sin(diff),cos(diff)),-.54*dt,.54*dt);
        e.vx=cos(a)*e.speed;e.vy=sin(a)*e.speed;
      }
      e.x+=e.vx*dt;e.y+=e.vy*dt;
      const margin=mine?58:105,roof=.112*w.H+margin;
      if(e.x<margin||e.x>w.W-margin){e.vx*=-1;e.x=clamp(e.x,margin,w.W-margin)}
      if(e.y<roof||e.y>w.H-margin){e.vy*=-1;e.y=clamp(e.y,roof,w.H-margin)}
      if(mine&&e.age>1&&sq(f,e)<36**2&&f.immune<=0){
        s.hearts--;f.immune=1.85;e.dead=true;w.flash=.45;w.shake=.29;
        wave(e,'#ff6049');spray(e,39,'#ff7351',315);Wind.play('hurt');
        w.trail=[{x:f.x,y:f.y,d:f.distance}];
        if(!s.hearts){finish(false);break}
      }
    }
    w.things=w.things.filter(e=>!e.dead);
    if(s.started&&!endDelay) {
      if((starTimer-=dt)<=0){replenish();starTimer=.5}
      if((mineTimer-=dt)<=0) {
        if(count('mine')<levels[s.stage-1][3])spawn('mine');
        mineTimer=between(2.5,4.4);
      }
      if((glassTimer-=dt)<=0){if(!count('glass'))spawn('glass');glassTimer=17}
    }
  }
  function simulate(dt) {
    s.clock+=dt;
    if(!endDelay){
      swim(dt);
      if(!endDelay)moveThings(dt);
      if(s.started&&!endDelay){
        s.time=Math.max(0,s.time-dt);s.elapsed+=dt;
        if(s.time<=5&&tick!==Math.ceil(s.time)){tick=Math.ceil(s.time);Wind.play('tick')}
        if(!s.time) finish(false);
      }
    } else {
      endDelay=Math.max(0,endDelay-dt);if(!endDelay)show(s.result);
    }
    for(let p of w.sparks) {p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.981;p.vy=p.vy*.981+dt*46}
    for(let [key,life] of [['sparks',1],['waves',.65],['loops',.68],['words',1.16]]){
      if(w[key].length)w[key]=w[key].filter(e=>(e.t+=dt)<(e.life||life));
    }
    for(let k of ['glow','shake','flash'])w[k]=Math.max(0,w[k]-dt);
  }
  function frame(now){
    let dt=Math.min(.1,(now-last)*.001);last=now;
    if(s.mode==='playing'){
      accum+=dt;
      while(accum>=1/120&&s.mode==='playing'){simulate(1/120);accum-=1/120}
      sky.draw(w);UI.update(s);
    }
    requestAnimationFrame(frame);
  }
  function action(name){
    Wind.unlock();
    if(name==='sound'||name==='music') {
      s[name]=!s[name];save(name);Wind.set(s,s.mode);UI.update(s);Wind.play('select');return;
    }
    if(name==='dash'){dash();return}
    if(name==='restart'||name==='start'){begin(1);return}
    if(name==='next'&&s.mode==='clear'){begin(s.stage+1);return}
    if(endDelay)return;
    Wind.play('select');
    if(name==='pause'&&s.mode==='playing')show('paused');
    if(name==='resume'&&s.mode==='paused')show('playing');
    if(name==='menu')show('menu');
  }
  function aimAt(e) {
    if(s.mode!=='playing'||endDelay||!e.isPrimary)return;
    const rect=canvas.getBoundingClientRect();
    w.aim={x:clamp((e.clientX-rect.left)*w.W/rect.width,16,w.W-16),
      y:clamp((e.clientY-rect.top)*w.H/rect.height,.112*w.H,w.H-19)};
  }
  canvas.style.touchAction='none';
  canvas.addEventListener('pointermove',aimAt);
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||s.mode!=='playing')return;
    Wind.unlock();aimAt(e);
    if(e.pointerType==='mouse')dash();
    else if(e.isPrimary)canvas.setPointerCapture(e.pointerId);
  });
  const movement=['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'];
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.code==='Escape'&&UI.closeHelp())return;
    if(s.mode==='playing'&&movement.includes(e.code)){
      e.preventDefault();keys.add(e.code);w.aim=null;return;
    }
    if(e.code==='Space'&&s.mode==='playing'){e.preventDefault();if(!e.repeat)dash();return}
    if(e.repeat||endDelay)return;
    if(e.code==='Escape'||e.code==='KeyP'){
      if(s.mode==='playing')action('pause');
      else if(s.mode==='paused'&&!UI.closeHelp())action('resume');
    }
    if(e.code==='KeyR'&&s.mode!=='menu'){UI.closeHelp();action('restart')}
  });
  addEventListener('keyup',e=>keys.delete(e.code));
  function blur(){keys.clear();if(s.mode==='playing'&&!endDelay)show('paused')}
  addEventListener('blur',blur);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)blur();Wind.set(s,s.mode)});
  addEventListener('resize',()=>{resize();if(s.mode!=='menu')sky.draw(w)});
  window.game={action};
  resize();show('menu');requestAnimationFrame(frame);
})();
