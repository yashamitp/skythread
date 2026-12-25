/* The soundtrack is streamed from disk. Short transient effects are synthesized
   at input time so their pitch and envelopes can respond to play. */
window.Wind = (() => {
  const song = new Audio('assets/wind.mp3');
  song.loop = true;
  song.volume = 0;
  let ctx, out, hiss, music = true, sounds = true, active = false, target = 0;
  function unlock() {
    if (!ctx && window.AudioContext) {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.gain.value = 0.56;
      out.connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      let data = hiss.getChannelData(0);
      for (let i=0; i<data.length; i++) data[i] = Math.random()*2-1;
    }
    if (ctx && ctx.state==='suspended') ctx.resume().catch(()=>{});
    active = true;
    if(music && song.paused && !document.hidden) song.play().catch(()=>{});
  }
  function set(s,mode) {
    sounds = s.sound;
    music = s.music;
    target = music ? (mode==='paused' ? 0.14 : mode==='playing' ? .49 : .34) : 0;
    if (!music || document.hidden) { song.pause(); song.volume = 0; }
    else if(active && song.paused) song.play().catch(()=>{});
    if(out) out.gain.setTargetAtTime(sounds ? .56 : 0,ctx.currentTime,.012);
  }
  setInterval(()=>{
    if(song.paused) return;
    let edge = Math.max(.01, Math.min(1, (64-song.currentTime)*2.6, .15 + song.currentTime*3));
    song.volume += (target*edge-song.volume)*.23;
  },50);

  function fx(kind,f0,f1,vol,len,lag=0,attack=.006) {
    const t=ctx.currentTime+lag, gain=ctx.createGain();
    let src, pitch;
    if(kind==='noise') {
      src=ctx.createBufferSource(); src.buffer=hiss;
      const f=ctx.createBiquadFilter(); f.type='bandpass'; f.Q.value=1.15;
      src.connect(f); f.connect(gain); pitch=f.frequency;
    } else {
      src=ctx.createOscillator(); src.type=kind;
      src.connect(gain); pitch=src.frequency;
    }
    pitch.setValueAtTime(f0,t);
    pitch.exponentialRampToValueAtTime(f1,t+len);
    gain.gain.setValueAtTime(.00001,t);
    gain.gain.linearRampToValueAtTime(vol,t+attack);
    gain.gain.exponentialRampToValueAtTime(.00001,t+len);
    gain.connect(out); src.start(t); src.stop(t+len+.01);
  }
  function play(name,n=1) {
    if(!sounds || !ctx || document.hidden) return;
    const chime=(base,v,d,lag=0)=>{
      for(const [mul,level] of [[1,1],[2.013,.29],[3.86,.12],[5.29,.05]])
        fx('sine',base*mul*1.012,base*mul,v*level,d/Math.sqrt(mul),lag);
    };
    switch(name){
      case 'select': fx('sine',640,910,.23,.115); fx('noise',2000,800,.08,.1); break;
      case 'launch': fx('noise',270,3700,.38,.85,0,.18); chime(650,.22,1.3,.09); break;
      case 'dash': fx('noise',5400,150,.56,.55,0,.038); fx('sine',410,72,.17,.27);break;
      case 'catch':
        fx('noise',1000,6500,.17,.37,0,.04);
        chime(820+Math.min(4,n)*110,.32,1.16);
        for(let i=1;i<=Math.min(4,n);i++) chime(1300+Math.random()*1150,.11,.7,.045*i);
        break;
      case 'crack': fx('noise',1450,100,.52,.7); fx('sine',200,58,.34,.39); break;
      case 'hurt': fx('triangle',340,39,.48,.59); fx('noise',3220,65,.7,.72); break;
      case 'tick': fx('sine',880,480,.16,.12);break;
      case 'clear': fx('noise',140,5200,.36,.94,0,.17);chime(523,.36,2);chime(1046,.19,1.7,.15);
        for(let i=0;i<14;i++) chime(1600+Math.random()*1600,.048,.8,.05*i);
        break;
      case 'lost': fx('noise',1500,60,.4,.93); fx('sine',420,74,.29,1); break;
    }
  }
  return {unlock,set,play};
})();
