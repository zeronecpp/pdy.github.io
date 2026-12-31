(() => {
  'use strict';
  const root = document.querySelector('#quest');
  const head = root.querySelector('#quest-head');
  const view = root.querySelector('#quest-view');
  const dialog = root.querySelector('dialog');
  const dex = document.querySelector('#dex-site');
  const dexTitle = document.title;
  const grades = {primary:'小学', junior:'初中'};
  const ranks = ['普通卡','银卡','金卡','镭射卡'];
  const storageKey = 'paldea_words_v1';
  const types = ['meaning','english','meaning','gap','spell','english','meaning','gap','english','spell'];
  const labels = {meaning:'选择正确的中文释义', english:'选择对应的英文单词', gap:'选择合适的单词填空', spell:'按顺序点击字母，拼出单词'};
  const icons = {
    swords:'<path d="m3 3 4 1 12 12-3 3L4 7zM14 20l6-6m-3 3 5 5M14 7l3-3 4-1-1 4-3 3M4 14l6 6m-3-3-5 5m3-6 4-4m2 3-3 3"/>',
    cards:'<rect x="9" y="5" width="12" height="16" rx="2" transform="rotate(12 15 13)"/><path d="m10 3-6 1a2 2 0 0 0-1.7 2.3L4 18a2 2 0 0 0 2 1.7M15 10v6m-3-3h6"/>',
    book:'<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14"/>',
    sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
    mute:'<path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6"/>',
    help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14M12 17h.01"/>',
    check:'<path stroke-width="3" d="m4 12 5 5L20 6"/>',
    close:'<path d="m5 5 14 14M19 5 5 19"/>',
    arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
    back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
    erase:'<path d="M8 5h14v14H8l-6-7zM12 9l6 6m0-6-6 6"/>',
  };
  const icon = key => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${icons[key]}</svg>`;
  const sprite = key => `<img class="pixel" src="words/${key}.svg" alt="">`;
  const pick = values => values[Math.floor(Math.random() * values.length)];
  function shuffled(values) {
    const copy = [...values];
    for (let i = copy.length-1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i+1));
      [copy[i],copy[j]] = [copy[j],copy[i]];
    }
    return copy;
  }

  let grade = 'primary', sound = true, records = [], round, filter = -1, noticeTimer, audio;
  let days = new Set(), persistent = true;
  // Guest storage and server profiles are separate. Never upload guest rewards.
  const apiBase=(window.POKEWORDS_API||'').replace(/\/$/,'');
  const tokenKey='pokewords_session:'+apiBase;
  let token='', profile=null, busy=false;
  function remember(value) {
    token=value;
    try {
      if (value) sessionStorage.setItem(tokenKey,value);
      else sessionStorage.removeItem(tokenKey);
    } catch {}
  }
  function applyState(data) {
    records=data.records;
    days=new Set(data.days);
    profile={name:data.name, stats:data.stats, today:data.today, loaded:Date.now()};
  }
  function guest() {
    remember('');
    profile=null;
    round=null;
    records=[];
    days=new Set();
    load();
    showPage();
  }
  async function request(route,data) {
    const res=await fetch(apiBase+'/'+route,{
      method:data?'POST':'GET',cache:'no-store',credentials:'same-origin',
      headers:{...(token?{Authorization:'Bearer '+token}:{}),...(data?{'Content-Type':'application/json'}:{})},
      body:data?JSON.stringify(data):undefined,signal:AbortSignal.timeout(15000)
    });
    const payload=await res.json().catch(()=>({}));
    if(window.PW_INITIAL && [401,403].includes(res.status)) {
      location.replace('/');
      throw Error('请重新验证设备');
    }
    if(res.status===401 && route!=='login') {
      guest();
      throw Error('登录已失效，请重新登录');
    }
    if(!res.ok) throw Error(payload.error||'服务器请求失败');
    return payload;
  }
  async function syncing(fn) {
    if(busy) return;
    busy=true;
    root.setAttribute('aria-busy','true');
    try { await fn(); }
    catch(e) {
      const msg=e.name==='TimeoutError'||e.name==='TypeError'?'网络不可用，请检查连接并重试':e.message;
      if(dialog.open) {
        let error=dialog.querySelector('.sync-error');
        if(!error) {
          error=document.createElement('p');
          error.className='sync-error';
          error.setAttribute('role','alert');
          dialog.prepend(error);
        }
        error.textContent=msg;
      } else notify(msg);
    } finally {
      busy=false;
      root.removeAttribute('aria-busy');
    }
  }
  function account() {
    if(profile) {
      modal('我的账号',`<div class="profile">
        <h3></h3><p>完成 ${profile.stats.rounds} 轮 · 全对 ${profile.stats.perfect} 轮</p>
        <p>打卡 ${days.size} 天 · 卡牌 ${records.length} 张</p>
        <div class="q-actions"><button data-action="logout">退出登录</button><button class="q-main" data-action="sync">刷新存档</button></div></div>`);
      dialog.querySelector('.profile h3').textContent=profile.name;
      return;
    }
    modal('登录同步存档',`<form id="sync-form">
      <p>登录后从服务器读取打卡和卡册。访客记录单独保留在本机。</p>
      <label>账号<input name="name" maxlength="32" autocomplete="username" required></label>
      <label>密码<input name="password" type="password" maxlength="256" autocomplete="current-password" required></label>
      <button type="submit" class="q-main">登录</button></form>`);
    const form=dialog.querySelector('form');
    form.elements.name.focus();
    form.onsubmit=e=>{
      e.preventDefault();
      syncing(async()=>{
        const data=await request('login',Object.fromEntries(new FormData(form)));
        form.reset();
        remember(data.token);
        round=null;
        applyState(data);
        showPage();
        notify('已登录，存档已同步');
      });
    };
  }
  function exportGuest() {
    const blob=new Blob([JSON.stringify({days:[...days],records})],{type:'application/json'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='pokewords-local.json';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  function reloadProfile() {
    return syncing(async()=>{
      applyState(await request('state'));
      showPage();
    });
  }

  function notify(message) {
    const el = root.querySelector('#quest-notice');
    el.textContent = message;
    el.hidden = false;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => el.hidden = true, 3500);
  }
  function load() {
    try {
      const data = JSON.parse(localStorage.getItem(storageKey)) || {};
      if (Object.hasOwn(grades, data.grade)) grade = data.grade;
      sound = data.sound !== false;
      records = (data.records || []).filter(r => r && POKEDEX_BY_ID.has(r.id) &&
        Number.isInteger(r.rank) && ranks[r.rank] && Number.isFinite(r.time));
      // Older versions recorded perfect rounds only. Credit those practice days.
      days = new Set(Array.isArray(data.days) ? data.days.filter(Number.isSafeInteger)
        : records.filter(r=>!r.pack).map(r=>localDay(r.time)));
    } catch { persistent=false; notify('无法读取本地记录，请检查浏览器存储设置'); }
  }
  function save() {
    if (profile) {
      try {
        const guestData=JSON.parse(localStorage.getItem(storageKey)) || {};
        localStorage.setItem(storageKey,JSON.stringify({...guestData,grade,sound}));
      } catch {}
      return;
    }
    try {localStorage.setItem(storageKey, JSON.stringify({grade, sound, records, days:[...days]}));}
    catch {persistent=false; notify('无法保存到浏览器，本次记录仅在当前页面有效');}
  }

  function tone(hz, duration=.09) {
    if (!sound || !window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.value = hz;
    gain.gain.setValueAtTime(.12, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audio.currentTime+duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime+duration);
  }
  function speak(word) {
    if (!window.speechSynthesis) return notify('当前浏览器不支持朗读');
    speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(word);
    speech.lang = 'en-US';
    speech.rate = .82;
    speech.onerror = e => {
      if (!['interrupted','canceled'].includes(e.error)) notify('朗读不可用，请检查设备的英语语音包');
    };
    speechSynthesis.speak(speech);
  }

  // Convert the device's calendar date to a day number, independent of DST.
  function localDay(time=Date.now()) {
    const d = new Date(time);
    return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()) / 86400000;
  }

  function progress() {
    const today = profile ? profile.today + Math.floor((Date.now()+28800000)/86400000)
      - Math.floor((profile.loaded+28800000)/86400000) : localDay();
    const checked = days.has(today);
    let streak = 0;
    for (let d = checked ? today : today-1; days.has(d); d--) streak++;
    const opened = new Set(records.filter(r=>r.pack).map(r=>r.pack)).size;
    const available = Math.floor(days.size/7) - opened;
    return {today, checked, streak, opened, available, count:days.size%7};
  }

  function randomRank() {
    const roll = Math.random();
    return roll<.55 ? 0 : roll<.8 ? 1 : roll<.95 ? 2 : 3;
  }

  function streakBadge() {
    const {streak,available} = progress();
    return `<button class="streak-badge" data-action="weekly" title="每日打卡与每周奖励"
      aria-label="连续打卡 ${streak} 天，查看每周奖励${available?'，有卡包待开启':''}">
      ${sprite('flame')}${streak} 天${available?'<i></i>':''}</button>`;
  }

  function booster() {
    return `<span class="booster" aria-hidden="true"><span>PokéWords</span>${sprite('ball')}<b>★ ★ ★ ★</b></span>`;
  }

  function weekBar(inResult=false) {
    const {checked,available,count} = progress();
    const justOpened = !available && checked && count===0;
    const status = available ? '每周奖励' : justOpened ? '下包进度' : checked ? '今日已打卡' : '每周打卡';
    return `<button class="week-bar ${available?'ready':''}" data-action="weekly">
      <span class="week-main"><span>${status} <b>${available?'7':count} / 7</b></span>
        <span class="week-meter">${Array.from({length:7},(_,i)=>`<i class="${available||i<count?'filled':''}"></i>`).join('')}</span>
      </span>
      ${booster()}
      <span class="week-cta">${available?`开卡包 × ${available}`:justOpened?'今日已打卡':inResult&&checked?'查看周奖励':'必出镭射卡'}${icon('arrow')}</span>
    </button>`;
  }

  function refreshProgress() {
    const badge = head.querySelector('.streak-badge');
    if (badge) badge.outerHTML = streakBadge();
    const bar = view.querySelector('.week-bar');
    if (bar) bar.outerHTML = weekBar(!!bar.closest('.q-result'));
  }

  function weekly() {
    const {today,checked,streak,available,opened,count} = progress();
    const playing = location.hash==='#quiz' && round && round.index<types.length;
    const calendar = Array.from({length:7},(_,i)=>{
      const day = today-6+i;
      const date = new Date(day*86400000);
      return `<div class="${day===today?'is-today':''}"><span>${i===6?'今天':(date.getUTCMonth()+1)+'/'+date.getUTCDate()}</span>
        ${days.has(day)?`<b aria-label="已打卡">${icon('check')}</b>`:'<i aria-label="未打卡"></i>'}</div>`;
    }).join('');
    modal('每周打卡奖励',`<div class="weekly">
      <div class="streak-copy">${sprite('flame')} 连续打卡 ${streak} 天 <span>累计 ${days.size} 天</span></div>
      <div class="week-calendar">${calendar}</div>
      <div class="pack-display">${booster()}${'<i class="spark"></i>'.repeat(3)}</div>
      <h3>每包 5 张，必出至少 1 张镭射卡</h3>
      <button class="preview-pack" data-action="preview-pack"><span class="play-triangle"></span>预览开包动画</button>
      <p>每天做完 10 题即可打卡，累计 7 天得一包。<br>漏签不会清空卡包进度。</p>
      ${available?`<button class="q-main" data-action="open-pack" data-pack="${opened+1}">开启卡包 · 剩余 ${available} 包</button>`:
        `<div class="week-remain">再打卡 <b>${7-count} 天</b> 即可开包</div>
         <button class="q-main" data-action="${checked||playing?'dismiss':'practice'}">${checked?'今日已打卡':playing?'继续挑战':'去挑战'}</button>`}
    </div>`);
  }

  function openPack(serial) {
    if (profile) return syncing(async()=>{
      const data=await request('pack',{serial});
      applyState(data.state);
      refreshProgress();
      if (location.hash==='#album') album();
      else if (view.querySelector('.q-home')) home();
      if (dialog.open) playPack(data.rewards);
    });
    // Read the latest claim before drawing, including claims from other tabs.
    if (persistent) load();
    const {available,opened} = progress();
    if (available<1 || serial!==opened+1) {
      refreshProgress();
      weekly();
      return;
    }
    const time = Date.now();
    const rewards = shuffled(POKEDEX).slice(0,5).map((p,i)=>({
      id:p.paldeaId, rank:i===4?3:randomRank(), time, pack:serial
    }));
    // The five entries are also the claim receipt. Persist them in one write
    // before revealing the cards, so closing the dialog cannot lose the pack.
    records.push(...rewards);
    save();
    refreshProgress();
    if (location.hash==='#album') album();
    else if (view.querySelector('.q-home')) home();
    playPack(rewards);
  }

  // The preview uses the same presentation, without claiming a weekly reward.
  function previewPack() {
    const cast = [1, 4, 7, 70, 74];
    playPack(cast.map((id,i)=>({id,rank:[0,1,1,2,3][i]})),true);
  }

  function packRustle(tear) {
    if (!sound || !window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state==='suspended') audio.resume();
    const duration = tear ? .41 : .14;
    const buffer = audio.createBuffer(1,Math.floor(audio.sampleRate*duration),audio.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i=0;i<samples.length;i++) {
      const t = i/samples.length;
      const envelope = tear ? .25+.75*Math.abs(Math.sin(55*t*t)) : 1-t;
      samples[i]=(Math.random()*2-1)*Math.sin(t*Math.PI)*envelope*.16;
    }
    const noise = audio.createBufferSource(), filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(tear?1700:3500,audio.currentTime);
    filter.frequency.exponentialRampToValueAtTime(tear?6600:700,audio.currentTime+duration);
    noise.buffer=buffer;
    noise.connect(filter).connect(audio.destination);
    noise.start();
  }

  function playPack(rewards, preview=false) {
    // Keep every holographic card at the end, including extra lucky draws.
    const ordered = [...rewards].sort((a,b)=>a.rank-b.rank);
    const finish = ()=>packSummary(ordered,preview);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish();
      return;
    }

    modal(preview?'开包预览':'每周卡包',`<div class="pack-show">
      <div class="pack-track" aria-hidden="true">${ordered.map(()=>'<i></i>').join('')}</div>
      <div class="pack-stage" aria-hidden="true">
        <div class="pack-aura"></div><div class="pack-rays"></div>
        <div class="pack-deck">
          ${ordered.map((r,i)=>`<div class="deal" style="--depth:${i}">
            <div class="turn">
              <div class="card-back">${sprite('ball')}</div>
              <div class="card-front">${card(r,true)}</div>
            </div>
          </div>`).join('')}
          <div class="tear-window"><div class="pack-tear">
            <div class="tear-base">${booster()}</div>
            <div class="tear-cap">${booster()}</div>
            <div class="tear-light"></div>
          </div></div>
        </div>
        <div class="pack-burst"></div>
      </div>
      <div class="deal-name" role="status">正在撕开卡包…</div>
      <div class="deal-actions">
        <button class="skip-deal">跳过动画</button>
        <button class="q-main next-deal" disabled>下一张 ${icon('arrow')}</button>
      </div>
    </div>`);
    const show = dialog.querySelector('.pack-show');
    const deals = [...show.querySelectorAll('.deal')];
    const marks = show.querySelectorAll('.pack-track i');
    const stage = show.querySelector('.pack-stage');
    const nextButton = show.querySelector('.next-deal');
    const name = show.querySelector('.deal-name');
    const burst = show.querySelector('.pack-burst');
    let index = -1;
    let timer;
    const later = (ms,fn)=>{
      clearTimeout(timer);
      timer = setTimeout(()=>{
        if (dialog.open && show.isConnected) fn();
      },ms);
    };
    function flip() {
      if (index===deals.length-1) return finish();
      nextButton.disabled=true;
      burst.replaceChildren();
      stage.removeAttribute('data-rank');
      if (index>=0) deals[index].classList.add('dealt');
      index++;
      const r = ordered[index];
      const holo = r.rank===3;
      const last = index===deals.length-1;
      const delay = holo ? 900 : 390;
      name.textContent = `第 ${index+1} / ${deals.length} 张`;
      marks[index].className='turning';
      const current = deals[index];
      current.style.setProperty('--depth',0);
      current.classList.add('dealing');
      if (holo) current.classList.add('charging');
      packRustle(false);
      later(delay,()=>{
        stage.dataset.rank=r.rank;
        marks[index].className='turned';
        name.innerHTML=`<strong>${POKEDEX_BY_ID.get(r.id).zh}</strong> <span>${ranks[r.rank]}</span>`;
        burst.innerHTML = '<i class="impact"></i>'+Array.from({length:holo?48:16},(_,i)=>
          `<i style="--angle:${i*137.51}deg;--reach:${55+(i*17)%55}%;--lag:${i%7*24}ms;--hue:${holo?i*47:45}"></i>`).join('');
        tone([440,600,820,1180][r.rank],holo ? .85 : .28);
        later(410,()=>{
          if (last) nextButton.textContent='查看全部';
          nextButton.disabled=false;
          later(last ? 2500 : holo ? 1650 : 960,flip);
        });
      });
    }
    show.querySelector('.skip-deal').onclick=finish;
    nextButton.onclick=flip;
    later(480,()=>{
      packRustle(true);
      later(1140,flip);
    });
  }

  function packSummary(rewards,preview) {
    const more = !preview && progress().available>0;
    modal(preview?'开包预览':'开包成功！',`<div class="pack-reveal">
      <div class="pack-focus"></div>
      <div class="pack-picks">${rewards.map((r,i)=>`<button data-pick="${i}" aria-label="${POKEDEX_BY_ID.get(r.id).zh} ${ranks[r.rank]}">${card(r,true)}</button>`).join('')}</div>
      <p>${preview?'预览卡牌不会存入卡册。':'5 张卡已存入我的卡册，点选小卡可放大。'}</p>
      <div class="q-actions"><button data-action="dismiss">完成</button>
        <button class="q-main" data-action="${preview?'preview-pack':more?'weekly':'album'}">${preview?'再看一次':more?'再开一包':'查看卡册'}</button></div>
    </div>`);
    const focus = dialog.querySelector('.pack-focus');
    const buttons = dialog.querySelectorAll('[data-pick]');
    function select(i) {
      const reward = rewards[i];
      focus.innerHTML = `${card(reward)}<h3>${POKEDEX_BY_ID.get(reward.id).zh} · ${ranks[reward.rank]}</h3>`;
      enhanceCards(focus);
      buttons.forEach((b,n)=>b.setAttribute('aria-pressed',n===i));
    }
    buttons.forEach((b,i)=>b.onclick=()=>select(i));
    select(rewards.length-1);
  }

  function renderHead(album) {
    head.innerHTML = `<div class="q-nav">
      <a href="#words" class="q-brand">${sprite('ball')}<span>Poké<b>Words</b></span></a>
      <nav>
        <a href="#words" ${album ? '' : 'aria-current="page"'}>${icon('swords')}单词挑战</a>
        <a href="#album" ${album ? 'aria-current="page"' : ''}>${icon('cards')}我的卡册</a>
        <a href="#dex">${icon('book')}宝可梦图鉴</a>
      </nav>
      <div class="q-tools">${apiBase?`<button data-action="account" class="account-btn">${profile?'账号':'登录'}</button>`:''}${streakBadge()}<button data-action="sound" aria-label="答题音效" title="答题音效" aria-pressed="${sound}">${icon(sound ? 'sound' : 'mute')}</button>
      <button data-action="help" aria-label="挑战规则" title="挑战规则">${icon('help')}</button></div>
    </div>`;
  }

  const featured = {id:74, rank:3};
  function card({id, rank}, mini=false) {
    const p = POKEDEX_BY_ID.get(id);
    const level = ['plain','silver','gold','holo'][rank];
    const element = p.types[0];
    const hp = Math.round((p.stats[0]+25)/10)*10;
    return `<div class="q-card ${level} ${mini?'mini':'tilt'}" style="--element:${TYPES[element].bg}" aria-label="${p.zh} ${ranks[rank]}">
      <div class="foil"><div class="card-art">
        <div class="card-scene"></div><div class="glitter"></div>
        <img draggable="false" src="${getArtworkUrl(id)}" data-hd-sprite="${getSpriteId(p)}" alt="${p.zh}">
        <div class="card-sheen"></div>
        <div class="card-name ${p.zh.length>5?'long-name':''}">${p.zh}<span>${p.en}</span></div>
        <div class="card-hp"><small>HP</small> ${hp}<b>${element==='电'?'<i></i>':element[0]}</b></div>
        <div class="card-foot"><span>No. ${pad3(p.natId)}</span><b>${'★'.repeat(rank+1)}</b></div>
      </div></div>
    </div>`;
  }
  function enhanceCards(container) {
    observeHdImages(container);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    container.querySelectorAll('.tilt').forEach(el => {
      const update = e => {
        const rect = el.getBoundingClientRect();
        const axis = n => Math.max(-1,Math.min(1,2*n-1));
        el.style.setProperty('--x',axis((e.clientX-rect.left)/rect.width));
        el.style.setProperty('--y',axis((e.clientY-rect.top)/rect.height));
      };
      const reset = () => {el.style.removeProperty('--x'); el.style.removeProperty('--y');};
      el.onpointerdown = el.onpointermove = update;
      el.onpointerleave = el.onpointercancel = reset;
      el.onpointerup = e => {if (e.pointerType!=='mouse') reset();};
    });
  }

  function home() {
    const hasPerfect = records.some(r=>!r.pack);
    const preview = hasPerfect ? records.at(-1) : featured;
    view.innerHTML = `<section class="q-home">
      <div class="q-intro">
        <h1><img src="words/title.svg" alt="单词大冒险"></h1>
        <p>每轮 <b>10</b> 道题，全部答对即可获得宝可梦卡牌！</p>
        <div class="q-levels" role="group" aria-label="选择词库">
          ${Object.entries(grades).map(([key,name])=>`<button data-grade="${key}" aria-pressed="${key===grade}">${sprite(key)}${name}词库<i>${icon('check')}</i></button>`).join('')}
        </div>
        <button data-action="start" class="q-main"><span class="play-triangle"></span>开始挑战</button>
        ${weekBar()}
      </div>
      <div class="q-showcase">
        <div class="q-pack">
          ${card(preview)}
          ${'<i class="spark"></i>'.repeat(6)}
        </div>
        <div class="q-caption">${hasPerfect ? `${icon('cards')} 最新收集 · ${ranks[preview.rank]}` : `${sprite('gift')} 首次全对必得<strong>镭射卡</strong>`}</div>
      </div>
    </section>`;
    enhanceCards(view);
  }

  function buildQuestions(level) {
    // Select context questions first so their smaller pool is never exhausted.
    const available = shuffled(WORD_BANKS[level]);
    const choose = gap => {
      const index = available.findIndex(group=>!gap || group.some(w=>w.sentence));
      const [group] = available.splice(index,1);
      const word = pick(gap ? group.filter(w=>w.sentence) : group);
      const others = shuffled(group.filter(w=>w!==word)).slice(0,3);
      const letters = shuffled(word.en);
      if (letters.join('')===word.en) letters.push(letters.shift());
      return {word, options:shuffled([word,...others]), letters};
    };
    const gaps = types.filter(t=>t==='gap').map(()=>choose(true));
    return types.map(type=>({type, ...(type==='gap'?gaps.pop():choose(false))}));
  }
  function start(retry=false) {
    if (profile) return syncing(async()=>{
      const level=retry ? round.level : grade;
      const data=await request('start',{level,retryOf:retry?round.id:undefined});
      round={...data,index:0,answers:[],selected:null,typed:[],level};
      window.scrollTo(0,0);
      if(location.hash==='#quiz') quiz();
      else location.hash='quiz';
    });
    window.scrollTo(0,0);
    const questions = retry ? round.questions : buildQuestions(grade);
    round = {questions, index:0, answers:[], selected:null, typed:[], level:grade};
    if (location.hash==='#quiz') quiz();
    else location.hash = 'quiz';
  }
  const isRight = (q, answer) => answer===q.word.en;
  const score = () => round.answers.filter((a,i)=>isRight(round.questions[i],a)).length;
  function speaker() {
    return `<button data-action="speak" aria-label="朗读单词">${icon('sound')}</button>`;
  }
  function quiz() {
    const {questions,index,answers,selected,typed,level} = round;
    const {word,type,letters,options} = questions[index];
    const checked = answers.length > index;
    const right = checked && isRight(questions[index],answers[index]);
    const spell = type==='spell';
    const prompt = type==='meaning'?word.en:type==='gap'?word.sentence.replace('_','____'):word.zh;
    view.innerHTML = `<section class="q-panel q-quiz">
      <div class="q-progress"><button data-action="exit" aria-label="退出挑战">${icon('close')}</button>
        <div>${questions.map((q,i)=>`<i class="${i<answers.length?isRight(q,answers[i])?'good':'bad':i===index?'now':''}"></i>`).join('')}</div>
        <b>${index+1} / ${questions.length}</b>
      </div>
      <div class="q-instruction">${grades[level]}词库 · ${labels[type]}</div>
      <h1 class="${type==='gap'?'sentence':''}">${prompt} ${type==='meaning'||(spell&&!profile)?speaker():''}</h1>
      ${type==='gap'?`<p class="q-hint">提示 · ${word.zh}</p>`:''}
      ${spell?`<div class="typed">${letters.map((_,i)=>`<span>${letters[typed[i]]||''}</span>`).join('')}
        <button data-action="erase" aria-label="删除字母" ${!typed.length||checked?'disabled':''}>${icon('erase')}</button></div>
        <div class="letter-bank">${letters.map((l,i)=>`<button data-letter="${i}" ${checked||typed.includes(i)?'disabled':''}>${l}</button>`).join('')}</div>`:
        `<div class="q-options">${options.map((o,i)=>{
          const state = checked && isRight(questions[index],o.en)?'good':selected===i ? checked?'bad':'chosen':'';
          return `<button class="${state}" data-option="${i}" aria-pressed="${selected===i}" ${checked?'disabled':''}><small>${'ABCD'[i]}</small>${type==='meaning'?o.zh:o.en}</button>`;
        }).join('')}</div>`}
      <div class="q-feedback ${checked?right?'correct':'wrong':''}" role="status">${checked?
        `${icon(right?'check':'close')} ${right?'答对了！':'正确答案'} <b>${word.en}</b> ${word.zh} ${speaker()}` : ''}</div>
      <button class="q-main" data-action="${checked?'next':'check'}" ${!checked && (spell?typed.length!==letters.length:selected===null)?'disabled':''}>
        ${checked?(index===questions.length-1?'查看结果':'下一题'):'检查答案'}${checked?icon('arrow'):''}
      </button>
    </section>`;
  }
  function check() {
    const {questions,index,answers,typed,selected} = round;
    if (answers.length>index) return;
    const q = questions[index];
    if (profile) return syncing(async()=>{
      const submission=q.type==='spell' ? {spelling:typed.map(i=>q.letters[i]).join('')} : {option:selected};
      const data=await request('answer',{id:round.id,index,...submission});
      questions[index]=data.question;
      answers.push(data.answer);
      if (data.state) {
        round.reward=data.reward;
        applyState(data.state);
        refreshProgress();
      }
      tone(isRight(data.question,data.answer)?900:160,.23);
      if(location.hash==='#quiz') quiz();
    });
    const answer = q.type==='spell'?typed.map(i=>q.letters[i]).join(''):q.options[selected]?.en;
    if (!answer || q.type==='spell' && answer.length!==q.word.en.length) return;
    answers.push(answer);
    if (answers.length===questions.length) {
      const time = Date.now();
      days.add(localDay(time));
      if (score()===questions.length) {
        // Weekly packs never consume the first perfect-round guarantee.
        const reward = records.some(r=>!r.pack) ?
          {id:pick(POKEDEX).paldeaId, rank:randomRank()} : featured;
        round.reward = {...reward, time};
        records.push(round.reward);
      }
      save();
      refreshProgress();
    }
    tone(isRight(q,answer)?900:160,.23);
    quiz();
  }
  function next() {
    if (round.answers.length<=round.index) return;
    window.scrollTo(0,0);
    round.index++;
    round.selected=null;
    round.typed=[];
    if (round.index===round.questions.length) result();
    else quiz();
  }
  function result() {
    const {reward,questions,answers} = round;
    const mistakes = questions.filter((q,i)=>!isRight(q,answers[i]));
    view.innerHTML = `<section class="q-panel q-result">
      <h1>${reward?'全对！获得新卡牌':'挑战完成'} <em>${score()} / 10</em></h1>
      ${weekBar(true)}
      ${reward ? `${card(reward)}<p>${POKEDEX_BY_ID.get(reward.id).zh} · ${ranks[reward.rank]} 已存入卡册</p>`
        : `<p>全部答对还可以获得一张卡牌，再练一轮吧！</p>
          <h2>错词回顾</h2>${mistakes.map((q,i)=>`<div class="q-row"><b>${q.word.en}</b><span>${q.word.zh}</span><button data-review="${i}" aria-label="朗读 ${q.word.en}">${icon('sound')}</button></div>`).join('')}`}
      <div class="q-actions">
        <a href="${reward?'#album':'#words'}">${reward?'查看卡册':'返回首页'}</a>
        <button class="q-main" data-action="${reward?'start':'retry'}">${reward?'再来一轮':'重练本轮'}</button>
      </div>
    </section>`;
    enhanceCards(view);
    window.scrollTo(0,0);
  }

  function collection() {
    const groups = new Map();
    for (const r of records) {
      const key = r.id+'-'+r.rank;
      if (!groups.has(key)) groups.set(key,[]);
      groups.get(key).unshift(r);
    }
    return [...groups.values()].sort((a,b)=>b[0].time-a[0].time);
  }
  function album() {
    const groups = collection();
    const visible = groups.filter(([r])=>filter===-1 || r.rank===filter);
    view.innerHTML = `<section class="q-panel q-album">
      <h1>我的卡册 <span>已收集 ${groups.length} 种 · 共 ${records.length} 张</span></h1>
      <div class="q-filters">${['全部',...ranks].map((name,i)=>`<button data-filter="${i-1}" aria-pressed="${i-1===filter}">${name}</button>`).join('')}</div>
      ${visible.length ? `<div class="q-grid">${visible.map(group=>`<button data-card="${groups.indexOf(group)}">
        ${card(group[0],true)}
        <span>${ranks[group[0].rank]} × ${group.length}</span>
      </button>`).join('')}</div>` : `<div class="q-empty">${sprite('gift')}<h2>${records.length?'暂未收集到'+ranks[filter]:'还没有收集到卡牌'}</h2>
        <p>${records.length?'每轮全对都能再获得一张卡牌':'首次答对全部 10 道题，即可获得镭射卡'}</p>
        <a class="q-main" href="#words">去挑战${icon('arrow')}</a></div>`}
    </section>`;
    enhanceCards(view);
  }
  function modal(title,content) {
    dialog.innerHTML = `<button class="q-close" data-action="dismiss" aria-label="关闭">${icon('close')}</button>
      <h2 id="quest-dialog-title">${title}</h2>${content}`;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
    enhanceCards(dialog);
  }
  function detail(group) {
    const r = group[0];
    modal(`${POKEDEX_BY_ID.get(r.id).zh} · ${ranks[r.rank]}`,
      `${card(r)}<p>移动鼠标或滑动卡牌，查看视差效果</p>
      <h3>获得记录 · ${group.length} 张</h3>
      ${group.map(item=>`<div class="q-row">${new Date(item.time).toLocaleString('zh-CN')}<b>${item.pack?'每周卡包':'10 / 10'}</b></div>`).join('')}`);
  }
  function showPage() {
    if (dialog.open) dialog.close();
    window.speechSynthesis?.cancel();
    const page = location.hash;
    root.hidden = page==='#dex';
    dex.hidden = !root.hidden;
    document.title = root.hidden ? dexTitle : '单词大冒险 · PokéWords';
    window.scrollTo(0,0);
    if (root.hidden) {
      if (document.readyState==='loading') {
        document.addEventListener('DOMContentLoaded',()=>{ if (root.hidden) enterDex(); },{once:true});
      } else enterDex();
      return;
    }
    renderHead(page==='#album');
    if (page==='#album') { filter=-1; album(); }
    else if (page==='#quiz' && round) {
      if (round.index===round.questions.length) result();
      else quiz();
    } else home();
  }

  root.addEventListener('click', e=>{
    const button = e.target.closest('button');
    if (!button || busy) return;
    const {action,grade:key,letter,option,filter:value,card:index,review} = button.dataset;
    if (key) {
      grade=key;
      save();
      view.querySelectorAll('[data-grade]').forEach(b=>b.setAttribute('aria-pressed',b===button));
      tone(560);
    } else if (option!==undefined) {
      round.selected=Number(option);
      tone(540);
      quiz();
    } else if (letter!==undefined) {
      round.typed.push(Number(letter));
      tone(520);
      quiz();
    } else if (value!==undefined) {
      filter=Number(value);
      album();
    } else if (index!==undefined) detail(collection()[index]);
    else if (review!==undefined) {
      const mistakes=round.questions.filter((q,i)=>!isRight(q,round.answers[i]));
      speak(mistakes[review].word.en);
    } else switch(action) {
      case 'account': account(); break;
      case 'sync': reloadProfile(); break;
      case 'logout': syncing(async()=>{
        if(window.PW_INITIAL) {
          await request('logout',{});
          location.replace('/');
        } else {
          try {await request('logout',{});} finally {guest();}
        }
      }); break;
      case 'export': exportGuest(); break;
      case 'weekly': weekly(); break;
      case 'preview-pack': previewPack(); break;
      case 'open-pack': openPack(Number(button.dataset.pack)); break;
      case 'practice': dialog.close(); start(); break;
      case 'album':
        dialog.close();
        if (location.hash==='#album') {filter=-1; album(); window.scrollTo(0,0);}
        else location.hash='album';
        break;
      case 'start': tone(740,.2); start(); break;
      case 'retry': start(true); break;
      case 'check': check(); break;
      case 'next': window.speechSynthesis?.cancel(); next(); break;
      case 'speak': speak(round.questions[round.index].word.en); break;
      case 'erase': round.typed.pop(); quiz(); break;
      case 'exit':
        modal('退出本轮挑战？','<p>本轮答题进度将会清空，已获得的卡牌会保留。</p><div class="q-actions"><button data-action="quit">退出</button><button class="q-main" data-action="dismiss">继续挑战</button></div>');
        break;
      case 'quit': round=null; dialog.close(); location.hash='words'; break;
      case 'dismiss': dialog.close(); break;
      case 'sound':
        sound=!sound;
        save();
        button.innerHTML=icon(sound?'sound':'mute');
        button.setAttribute('aria-pressed',sound);
        tone(620);
        break;
      case 'help':
        modal('挑战规则',`<div class="q-copy">
          <h3>选择词库</h3><p>小学和初中两个词库，每轮 10 个不同的单词。选择答案或按顺序点选字母，检查后进入下一题。答错可以在结算时重练本轮。</p>
          <h3>全对得卡</h3><p>10 题全对自动获得 1 张卡。首次全对必得皮卡丘镭射卡，此后随机获得普通卡（55%）、银卡（25%）、金卡（15%）或镭射卡（5%）。</p>
          <h3>每周打卡</h3><p>每天完成一轮就能打卡，${profile?"按北京时间":"按本地时间"}每天只计一次。累计 7 天可开 1 包，每包 5 张，至少 1 张镭射卡。漏签只中断连续天数，打卡进度和未开卡包都会保留。</p>
          <h3>我的卡册</h3><p>同一只宝可梦的四个等级分别收集。点击卡牌可查看获得时间，滑动卡面可查看分层视差。${profile?'打卡和卡牌已保存到服务器。':'访客记录保存在当前浏览器，清除网站数据会丢失记录。'}</p>
          ${profile?'':'<button class="preview-pack" data-action="export">导出本机存档</button>'}</div>`);
        break;
    }
  });
  dialog.addEventListener('click',e=>{
    if (e.target!==dialog) return;
    const box=dialog.getBoundingClientRect();
    if (e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) dialog.close();
  });
  document.addEventListener('keydown',e=>{
    if (busy||location.hash!=='#quiz'||!round||dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.repeat) return;
    const key=e.key.toLowerCase();
    const keys = {enter:'.q-quiz .q-main',backspace:'[data-action=erase]',escape:'[data-action=exit]'};
    if (key==='enter' && e.target.closest('button,a')) return;
    const letter=[...view.querySelectorAll('[data-letter]:enabled')].find(b=>b.textContent===key);
    const target=letter || view.querySelector(keys[key] || `[data-option="${'abcd'.indexOf(key)}"]`);
    if (target) {e.preventDefault(); target.click();}
  });
  window.addEventListener('storage',e=>{
    if (!profile && e.key===storageKey && e.newValue) {
      load();
      refreshProgress();
      if (location.hash==='#album') album();
      if (dialog.open && dialog.querySelector('.weekly')) weekly();
    }
  });
  function scheduleDayChange() {
    const tomorrow = new Date();
    tomorrow.setHours(24,0,0,0);
    setTimeout(()=>{
      refreshProgress();
      if (dialog.open && dialog.querySelector('.weekly')) weekly();
      scheduleDayChange();
    }, tomorrow.getTime()-Date.now()+100);
  }
  scheduleDayChange();
  window.addEventListener('hashchange',showPage);
  load();
  if(window.PW_INITIAL) {
    remember('');
    applyState(window.PW_INITIAL);
  } else {
    try { if(apiBase) token=sessionStorage.getItem(tokenKey)||''; } catch {}
  }
  showPage();
  window.questReady = true;
  if(token) reloadProfile();
  document.addEventListener('visibilitychange',()=>{
    if (document.visibilityState==='visible' && profile && !dialog.open && !root.hidden && location.hash!=='#quiz') reloadProfile();
  });
})();
