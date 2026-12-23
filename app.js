/* 生日放映厅。无外部请求，直接打开 index.html 也能使用。 */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const mediaPath = window.giftMedia || (url=>url);
  // Local directories are opaque origins in browsers that ignore download on file URLs.
  if(location.protocol==='file:' && !window.giftMedia){
    all('a[download]').forEach(a=>{
      a.target='_blank';
      a.rel='noopener';
      a.title='在新标签页打开原文件，可右键或长按保存';
      a.setAttribute('aria-label',a.download?'打开原文件以保存 '+a.download:a.title);
      a.removeAttribute('download');
    });
    $('#stickers p').textContent='点开动图，长按或右键保存。';
    $('.save-film').lastChild.nodeValue='打开文件';
    $('.souvenir').lastChild.nodeValue=' 打开yg体验券';
    $('.doll-save').lastChild.nodeValue=' 打开隐藏款';
    $('.print-pass').insertAdjacentHTML('afterend','<small class="local-tip">在新标签页长按或右键保存</small>');
  }
  const smallMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const two = n => String(n).padStart(2,'0');
  const panel = $('#remix');
  const cinema = $('#cinema');
  const film = $('#film');
  const status = $('#status');
  let toastTimer;
  function toast(text) {
    clearTimeout(toastTimer);
    status.textContent = text;
    status.hidden = false;
    toastTimer = setTimeout(() => {status.hidden = true},2800);
  }
  function pop(el,cls,ms) {
    clearTimeout(el.fxTimeout);
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    el.fxTimeout = setTimeout(() => el.classList.remove(cls),ms);
  }
  function reveal(modal) {
    modal.showModal();
    document.body.classList.add('modal');
  }
  const stickers=$('#stickers');
  const cards=all('.gif-grid img');
  const cardFrames=cards.map(img=>img.src);
  if(!stickers.showModal) $('#sticker-toggle').hidden=true;
  $('#sticker-toggle').addEventListener('click',()=>{
    if(!smallMotion.matches) {
      cards.forEach(img=>{img.src=img.parentElement.href});
    }
    reveal(stickers);
  });
  stickers.addEventListener('close',()=>{
    cards.forEach((img,i)=>{img.src=cardFrames[i]});
  });
  [cinema,stickers].forEach(d => {
    d.querySelector('.close').addEventListener('click',() => d.close());
    d.addEventListener('click', e => {
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
    });
    d.addEventListener('close',() => document.body.classList.remove('modal'));
  });

  // Local audio elements also work from a file URL. No sound before an explicit user action.
  const bank = new Map();
  function clip(name) {
    if (!bank.has(name)) {
      const audio = document.createElement('audio');
      audio.preload = 'none';
      audio.src = mediaPath('assets/' + name + '.mp3');
      bank.set(name,audio);
    }
    return bank.get(name);
  }
  function play(audio) {
    const attempt=audio.play();
    if(attempt) attempt.catch(e => {
      if(e.name !== 'AbortError' && !cinema.open) toast('声音没能播放，再按一下试试。');
    });
  }
  const backing = clip('beat');
  backing.loop = true;
  backing.volume = .48;
  function beatState() {
    const active=!backing.paused;
    all('.sync-beat').forEach(btn => {
      btn.setAttribute('aria-pressed',String(active));
      btn.setAttribute('aria-label',active?'暂停伴奏':'播放伴奏');
      btn.querySelector('b').textContent=active?'ON':'OFF';
    });
  }
  backing.addEventListener('play',beatState);
  backing.addEventListener('pause',beatState);
  backing.addEventListener('error',beatState);
  all('.sync-beat').forEach(b=>b.addEventListener('click',()=>{
    if(backing.paused) {if(!clip('hbd').paused) clip('hbd').pause();play(backing)}
    else backing.pause();
  }));
  let lead;
  function stopAll(reset=false) {
    stopSample();
    for (const item of bank.values()) {
      item.pause();
      if(reset && item.readyState) item.currentTime=0;
    }
  }
  $('#stop').addEventListener('click',()=>stopAll(true));
  function hit(name,volume=1,solo=true) {
    if (cinema.open) return;
    if(solo && lead) lead.pause();
    const audio=clip(name);
    if (solo) lead=audio;
    audio.volume=volume;
    if(audio.readyState) audio.currentTime=0;
    play(audio);
  }

  // The in-chat attachment and the poster share one player.
  const sample=$('#sample');
  const still=$('#still');
  const signal=$('#activity');
  let stamp=0;
  let resumeBeat=false;
  let seekTo=null;
  const chapters=all('.chapters button');
  const tapCard=$('#tap-card');
  const gesture=event=>!event.metaKey&&!event.shiftKey&&!event.altKey&&!event.ctrlKey;
  function applySeek() {
    if(seekTo!==null && film.readyState>=1) {
      film.currentTime=seekTo;
      seekTo=null;
    }
  }
  const filmTail=$('#film-tail');
  const filmNames=$('#film-names');
  function clearCredits(){
    if(filmTail.hidden)return;
    filmTail.hidden=true;
    cinema.classList.remove('at-end');
    filmNames.replaceChildren();
  }
  film.addEventListener('ended',()=>{
    if(!cinema.open||!film.ended)return;
    if(document.fullscreenElement===film && document.exitFullscreen)document.exitFullscreen().catch(()=>{});
    if(film.webkitDisplayingFullscreen && film.webkitExitFullscreen)film.webkitExitFullscreen();
    cinema.classList.add('at-end');
    filmTail.hidden=false;
    filmNames.replaceChildren($('#cast-template').content.cloneNode(true));
    cinema.scrollTop=0;
    $('#again').focus({preventScroll:true});
  });
  $('#again').addEventListener('click',()=>{
    cinemaAt(0);
    film.focus({preventScroll:true});
  });
  function cinemaAt(at=null) {
    clearCredits();
    if(at!==null) seekTo=at;
    else if(film.ended) seekTo=0;
    applySeek();
    const p=film.play();
    if(p) p.catch(e=>{
      if(e.name!=='AbortError' && e.name!=='NotAllowedError') $('#player-alert').hidden=false;
    });
  }
  all('#watch,[data-start]').forEach(a=>a.addEventListener('click',e=>{
    if(typeof cinema.showModal!=='function'||!gesture(e)) return;
    e.preventDefault();
    resumeBeat=!backing.paused;
    stopAll();
    reveal(cinema);
    cinemaAt(a.hasAttribute('data-start')?Number(a.dataset.start):null);
  }));
  cinema.addEventListener('close',()=>{
    film.pause();
    clearCredits();
    if(resumeBeat && !document.hidden) play(backing);
    resumeBeat=false;
  });
  film.addEventListener('loadedmetadata',applySeek);
  film.addEventListener('error',()=>{$('#player-alert').hidden=false});
  film.addEventListener('playing',()=>{clearCredits();$('#player-alert').hidden=true});
  function chapterChanged(){
    let active=chapters[0];
    for(const btn of chapters) if(film.currentTime>=Number(btn.dataset.sec)-.015) active=btn;
    for(const btn of chapters) btn.setAttribute('aria-current',String(btn===active));
    tapCard.hidden=film.currentTime<25.05 || film.currentTime>=27.54;
  }
  film.addEventListener('timeupdate',chapterChanged);
  film.addEventListener('seeked',chapterChanged);
  tapCard.addEventListener('click',()=>cinemaAt(28.2));
  for(const btn of chapters) btn.addEventListener('click',()=>cinemaAt(Number(btn.dataset.sec)));

  const mascot=$('#dragon');
  mascot.addEventListener('click',()=>{
    pop(mascot,'fired',2050);
    stopSample();
    hit('jpg',.9);
  });

  // Do not require fetch(), so a double click on index.html is enough.
  const pads=[
    ['保密条滑落，赵文博的名字一拍弹出一个字','总部说别暴露。','三拍就把大名打出来了。'],
    ['舞台上的赵文博被连续复制了七次','台上就一个人？','按住 Ctrl，别松。'],
    ['赵文博一拳把楼打塌了，台下七人集体掉血','这一拳打出去，','群里还剩一个活人。'],
    ['炼丹炉奏响，七位听众陆续回满血','一炉下去，','七个听众全回来了。'],
    ['赵文博戴着墨镜打碟，金币从天而降','别人打碟靠手。','赵文博靠两张脸。'],
    ['舞台画面和群聊表情包跟着鼓点快切','最后这组鼓，','再来一遍。']
  ];
  const padButtons=all('.pad');
  const screen=$('#screen');
  const videoOK=!!sample.canPlayType('video/mp4; codecs="avc1.4d401e, mp4a.40.2"');
  function stopSample() {
    stamp++;
    sample.pause();
    sample.hidden=true;
    still.hidden=false;
    signal.textContent='CUE';
  }
  sample.addEventListener('ended',stopSample);
  function strike(index) {
    const info=pads[index];
    if(!info||cinema.open) return;
    stopSample();
    if(lead) lead.pause();
    padButtons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)));
    pop(padButtons[index],'pressed',146);
    $('#screen-no').textContent='CH '+two(index+1);
    $('#setup').textContent=info[1];
    $('#punch').textContent=info[2];
    const tag='chop'+(index+1);
    const turn=stamp;
    still.alt=info[0];
    still.src=mediaPath('assets/'+tag+'.webp');
    pop(screen,'kick',260);
    signal.textContent='PLAY';
    function soundOnly() {
      if(turn!==stamp || cinema.open) return;
      sample.hidden=true;
      still.hidden=false;
      hit(tag,.92);
      lead.onended=()=>{if(turn===stamp) signal.textContent='CUE'};
    }
    if(!videoOK || smallMotion.matches) return soundOnly();
    if(sample.dataset.tag===tag && sample.readyState>0) {
      sample.currentTime=0;
    } else {
      sample.dataset.tag=tag;
      sample.src=mediaPath('assets/'+tag+'.mp4');
    }
    sample.volume=.93;
    const playing=sample.play();
    const show=()=>{
      if(turn!==stamp || sample.paused) return;
      still.hidden=true;
      sample.hidden=false;
    };
    if(playing) playing.then(show).catch(e=>{if(e.name!=='AbortError') soundOnly()});
    else show();
  }
  padButtons.forEach((btn,i)=>btn.addEventListener('click',()=>strike(i)));
  function nearMid(el){
    const box=el.getBoundingClientRect();
    return box.top<innerHeight*.55 && box.bottom>innerHeight*.45;
  }
  document.addEventListener('keydown',e=>{
    if(!gesture(e)||cinema.open||stickers.open||e.repeat) return;
    if(/^[1-6]$/.test(e.key)&&(nearMid(panel)||panel.contains(e.target))) {
      e.preventDefault();strike(+e.key-1);
    }
    if(e.key==='Escape') stopAll(true);
  });

  // The messages remain readable with Javascript disabled.
  const thread=$('.thread');
  const people=all('.person');
  function jumpTo(id) {
    const msg=$('#m-'+id);
    const offset=msg.getBoundingClientRect().top-thread.getBoundingClientRect().top;
    const pos=id==='lx'?0:thread.scrollTop+offset-17;
    thread.scrollTo({top:pos,behavior:smallMotion.matches?'instant':'smooth'});
    people.forEach(p=>p.setAttribute('aria-current',String(p.dataset.id===id)));
    for(const m of all('.msg'))m.classList.remove('picked');
    pop(msg,'picked',2200);
  }
  people.forEach(p=>p.addEventListener('click',()=>jumpTo(p.dataset.id)));
  $('#first-msg').addEventListener('click',()=>jumpTo('lx'));
  for (const t of ['wheel','touchmove','keydown']) thread.addEventListener(t,()=>{
    people.forEach(p=>p.removeAttribute('aria-current'));
  },{passive:true});

  // A confetti burst of 21 pairs, with a shorter route for reduced-motion users.
  function confetti() {
    if(smallMotion.matches||!Element.prototype.animate) return;
    for(let i=0;i<42;i++) {
      const particle=document.createElement('i');
      const side=i%2?1:-1;
      const color=['#ffda2e','#fff8e8','#fd392b','#161618','#91beff'][i%5];
      const reach=side*(20+Math.random()*42);
      const lift=35+Math.random()*43;
      const turn=300+Math.random()*780;
      particle.setAttribute('aria-hidden','true');
      particle.style.cssText='position:fixed;pointer-events:none;z-index:9;top:70%;left:'+(side>0?5:95)+'%;width:9px;height:17px;background:'+color;
      document.body.appendChild(particle);
      const motion=particle.animate([
        {transform:'translate(0,0) rotate(0deg)',easing:'cubic-bezier(.15,.5,.45,1)'},
        {transform:'translate('+reach*.72+'vw,-'+lift+'vh) rotate('+turn*.53+'deg)',offset:.41,opacity:.82,easing:'cubic-bezier(.5,0,.8,.65)'},
        {transform:'translate('+reach+'vw,40vh) rotate('+turn+'deg)',opacity:0}
      ],{duration:960+Math.random()*430,delay:Math.random()*115,fill:'backwards'});
      motion.onfinish=()=>particle.remove();
      motion.oncancel=()=>particle.remove();
    }
  }
  const note=$('#letter-body');
  const envelope=$('.envelope');
  const read=$('#read');
  const piano=clip('hbd');
  function syncPiano() {
    const sounding=!piano.paused && !piano.ended;
    $('#piano').setAttribute('aria-pressed',String(sounding));
    const label=sounding?'暂停钢琴':'播放钢琴';
    $('#piano span:last-child').textContent=label;
    $('#piano').setAttribute('aria-label',label);
  }
  for(const evt of ['play','pause','ended','error']) piano.addEventListener(evt,syncPiano);
  $('#piano').addEventListener('click',()=>{
    if(!piano.paused) piano.pause();
    else {
      stopAll();
      lead=piano;
      piano.volume=.69;
      play(piano);
    }
  });
  let cardTimer;
  function toggleLetter() {
    const opening=note.hidden;
    note.hidden=!opening;
    [read,envelope].forEach(btn=>btn.setAttribute('aria-expanded',String(opening)));
    envelope.setAttribute('aria-label',opening?'收起 puma 的生日信':'拆开 puma 寄来的生日信');
    read.querySelector('span').textContent=opening?'收起生日信':'拆开生日信';
    clearTimeout(cardTimer);
    if(opening) {
      stopAll();
      confetti();
      hit('hbd',.69);
      cardTimer=setTimeout(()=>{note.scrollIntoView({behavior:smallMotion.matches?'instant':'smooth',block:'start'})},smallMotion.matches?0:540);
    } else piano.pause();
  }
  read.addEventListener('click',toggleLetter);
  envelope.addEventListener('click',toggleLetter);
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)return;
    stopAll();
    if(!document.pictureInPictureElement) film.pause();
  });
})();
