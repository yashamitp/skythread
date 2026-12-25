/* Screen transitions and the game HUD. */
(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const actionButton = name => $('[data-action="' + name + '"]');
  const menu = $('#menu'), hud = $('#hud'), help = $('#help'), status = $('#status');
  const music = actionButton('music'), sound = actionButton('sound');
  const score = $('#score'), count = $('#count'), quota = $('#quota'), timer = $('#timer');
  const time = $('#time'), hint = $('#hint'), boost = $('#boost'), meter = $('#boost i');
  const lives = Array.from($('#life').children);
  const stageHints = [
    'Move to begin',
    'Loop a star and mine together for a Sunburst',
    'Hourglasses give you 5 extra seconds',
    'Mines now chase you. Dash to evade them',
    'One last flight. Bring the stars home'
  ];
  const fmt = new Intl.NumberFormat('en-US');
  const two = n => String(n).padStart(2,'0');
  const write = (node,value) => {
    if (node.textContent !== String(value)) node.textContent = value;
  };
  const setAudio = (button,enabled) => {
    if (button.getAttribute('aria-pressed') !== String(enabled)) button.setAttribute('aria-pressed',enabled);
  };
  const closeHelp = () => {
    if (!help.open) return false;
    help.close();
    return true;
  };
  function update(s) {
    setAudio(music,s.music);
    setAudio(sound,s.sound);
    if (hud.hidden) return;
    const secs = Math.max(0, Math.ceil(s.time));
    write(score,fmt.format(s.score));
    write(count,s.count);
    write(quota,'/ ' + s.goal);
    write(time,Math.floor(secs/60) + ':' + two(secs%60));
    timer.classList.toggle('urgent',secs <= 8);
    lives.forEach((el,i) => el.classList.toggle('empty', i >= s.hearts));
    boost.classList.toggle('recharging',s.dash < 1);
    meter.style.transform = 'scaleX(' + s.dash.toFixed(3) + ')';
    const waiting = !s.started;
    const learning = s.stage === 1 && s.count === 0;
    const reminder = learning && s.elapsed >= 12 && s.elapsed < 16;
    hint.classList.toggle('fade', !waiting && !reminder && (!learning || s.elapsed > 6));
    if (!hint.classList.contains('fade')) {
      write(hint,waiting ? stageHints[s.stage - 1] : reminder ? 'Make a small loop around a star' : 'Circle stars, then cross your trail');
    }
  }
  function celebrate() {
    if ($('.stardust')) return;
    const dust = document.createElement('div');
    dust.className = 'stardust';
    dust.setAttribute('aria-hidden','true');
    for (let i=0;i<78;i++) {
      const star = document.createElementNS('http://www.w3.org/2000/svg','svg');
      const use = document.createElementNS(star.namespaceURI,'use');
      use.setAttribute('href','#star');
      star.append(use);
      const size = i%5 === 0 ? 1.1 + Math.random() * 1.8 : .42 + Math.random();
      star.style.cssText = 'left:'+Math.random()*100+'%;top:'+Math.random()*100+'%;font-size:'+size+'vmin;animation-duration:'+(3+Math.random()*5)+'s;animation-delay:-'+Math.random()*8+'s';
      dust.append(star);
    }
    status.prepend(dust);
  }
  function show(mode,s) {
    closeHelp();
    document.body.dataset.mode = mode;
    menu.hidden = mode !== 'menu';
    hud.hidden = actionButton('pause').hidden = mode !== 'playing';
    status.hidden = !menu.hidden || !hud.hidden;
    if (mode === 'won') celebrate();
    if (!menu.hidden) {
      $('#menuBest').hidden = !s.best;
      write($('#menuBest span'),fmt.format(s.best));
    } else if (!hud.hidden) {
      write($('#chapter'),'Stage ' + two(s.stage) + '  ·  ' + s.stageName);
    } else {
      const [title,action,label,reason] = {
        paused:['Paused','resume','Resume',''],
        clear:['Sky cleared','next','Next stage',s.hearts < 3 ? 'One heart restored next stage' : 'All hearts intact'],
        lost:['Flight ended','restart','Try again',s.reason],
        won:['All skies cleared','restart','Fly again','All 50 stars are home.']
      }[mode];
      write($('#statusTitle'),title);
      write($('#chapterLabel'),'Stage ' + two(s.stage) + '  ·  ' + s.stageName);
      write($('#total'),fmt.format(s.score));
      write($('#best'),fmt.format(s.best));
      write($('#combo'),s.combo + (s.combo === 1 ? ' star' : ' stars'));
      write($('#reason'),reason);
      $('#reason').hidden = !reason;
      $('#retry').hidden = mode !== 'paused';
      $('#advance').dataset.action = action;
      write($('#advance span'),label);
    }
    update(s);
  }
  const full = actionButton('fullscreen');
  full.hidden = !document.fullscreenEnabled;
  document.addEventListener('fullscreenchange',() => {
    const open = !!document.fullscreenElement;
    full.title = open ? 'Exit full screen' : 'Full screen';
    full.setAttribute('aria-label',full.title);
    full.querySelector('use').setAttribute('href',open ? '#shrink' : '#expand');
  });
  document.addEventListener('click',e => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const action = btn.dataset.action;
    if (action === 'help') {help.showModal(); help.scrollTop = 0}
    else if (action === 'close') closeHelp();
    else if (action === 'fullscreen') {
      const request = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
      request.catch(() => {full.hidden=true});
    } else {
      btn.blur();
      game.action(action);
    }
  });
  help.addEventListener('click',e => {
    if (e.target !== help) return;
    const rect = help.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) closeHelp();
  });
  // Sparse gold threads of dust in the air above the menu illustration.
  for (let i=0;i<62;i++) {
    const spark=document.createElement('i'),rand=Math.random;
    let x=rand()*100,y=rand()*100;
    if (x<44 && y>22 && y<76) y=rand()*21;
    const size=(i%6===0 ? 4 : 1)+rand()*2;
    spark.style.cssText = 'left:'+x+'%;top:'+y+'%;width:'+size+'px;height:'+size+'px;--t:'+(3+rand()*6)+'s;animation-delay:-'+rand()*9+'s';
    $('#glints').append(spark);
  }
  window.UI={show,update,closeHelp};
})();
