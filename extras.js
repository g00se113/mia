/* ═══════════════════════════════════════════════════════════════════════════
   MIA EXTRAS JS — 100+ features: mini-games, systems, visual effects
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  const D = window.MIA_DATA || { pets:[], commands:[], fish:[], gems:[], shop:[], black_market:[], weapons:[], changelogs:[], stats:{} };
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);
  const esc = s => String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const rand = (a,b) => Math.random()*(b-a)+a;
  const randInt = (a,b) => Math.floor(rand(a,b+1));
  const pick = arr => arr[Math.floor(Math.random()*arr.length)];
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* ══════════════════════════════════════════════════════════════
     CONSOLE EASTER EGG
  ══════════════════════════════════════════════════════════════ */
  console.log(
    '%c ୨ৎ Mia · /xxs peaking %c\n type owo() in the console for a surprise',
    'color:#f472b6;font-size:18px;font-weight:bold;background:#09080f;padding:4px 8px;border-radius:4px;',
    'color:#9d9cb8;font-size:11px;'
  );

  /* ══════════════════════════════════════════════════════════════
     XP & LEVEL SYSTEM
  ══════════════════════════════════════════════════════════════ */
  const XP_LEVELS = [
    { level:1,  xp:0,    name:'lurker' },
    { level:2,  xp:50,   name:'regular' },
    { level:3,  xp:120,  name:'server rat' },
    { level:4,  xp:250,  name:'regular (but make it permanent)' },
    { level:5,  xp:450,  name:'local celebrity' },
    { level:6,  xp:700,  name:'veteran' },
    { level:7,  xp:1000, name:'elder' },
    { level:8,  xp:1400, name:'chronically online' },
    { level:9,  xp:1900, name:'mia main' },
    { level:10, xp:2500, name:'goose approved' },
    { level:12, xp:4000, name:'actually unstoppable' },
    { level:15, xp:7000, name:'DahGoose\'s fav' },
    { level:20, xp:15000,name:'you live here now' },
  ];

  const xpState = JSON.parse(localStorage.getItem('mia_xp') || '{"xp":0}');
  let sessionInteractions = 0;

  function getCurrentLevel() {
    let lv = XP_LEVELS[0];
    for (const l of XP_LEVELS) { if (xpState.xp >= l.xp) lv = l; }
    return lv;
  }
  function getNextLevel() {
    const cur = getCurrentLevel();
    return XP_LEVELS.find(l => l.xp > cur.xp) || cur;
  }

  window.miaxp = {
    grant(amount) {
      const before = getCurrentLevel();
      xpState.xp += amount;
      localStorage.setItem('mia_xp', JSON.stringify(xpState));
      updateXPWidget();
      const after = getCurrentLevel();
      if (after.level > before.level) showLevelUp(after);
    }
  };

  function updateXPWidget() {
    const widget = $('#xp-widget');
    if (!widget) return;
    const cur = getCurrentLevel();
    const next = getNextLevel();
    const pct = next.xp > cur.xp ? Math.min(100, ((xpState.xp - cur.xp)/(next.xp - cur.xp))*100) : 100;
    widget.querySelector('.xp-level-label').textContent = `Lv ${cur.level}`;
    widget.querySelector('.xp-bar-fill').style.width = pct + '%';
  }

  function showLevelUp(lv) {
    window.showToast(`🌟 Level up! You're now ${lv.name}`);
  }

  /* ══════════════════════════════════════════════════════════════
     ACHIEVEMENT SYSTEM
  ══════════════════════════════════════════════════════════════ */
  const ACHIEVEMENTS = [
    { id:'first_hunt',    icon:'🐾', name:'First Hunt',       desc:'opened the hunt simulator' },
    { id:'mythic_luck',   icon:'🌟', name:'Mythic Luck',      desc:'pulled a mythic in gacha' },
    { id:'fish_master',   icon:'🎣', name:'Fish Master',      desc:'caught 5 fish in the fishing game' },
    { id:'squad_captain', icon:'⚔️', name:'Squad Captain',    desc:'built a full 3-pet squad' },
    { id:'market_watcher',icon:'📈', name:'Market Watcher',   desc:'opened the stocks section' },
    { id:'night_owl',     icon:'🌙', name:'Night Owl',        desc:'visited between 11pm and 5am' },
    { id:'command_sage',  icon:'📖', name:'Command Sage',     desc:'copied 10 commands' },
    { id:'full_binder',   icon:'📚', name:'Full Binder',      desc:'collected all 80 pets in the binder' },
    { id:'trivia_king',   icon:'🧠', name:'Trivia King',      desc:'got 10/10 on the quiz' },
    { id:'speed_hunter',  icon:'⚡', name:'Speed Hunter',     desc:'caught 50 pets in the speedrun' },
    { id:'black_friday',  icon:'🛍️', name:'Black Friday',     desc:'opened the BM countdown on a Sunday' },
    { id:'comeback_kid',  icon:'🔥', name:'Comeback',         desc:'7-day login streak' },
    { id:'deep_diver',    icon:'🤿', name:'Deep Diver',       desc:'scrolled to the very bottom' },
    { id:'ctrl_freak',    icon:'⌨️', name:'Keyboard Nerd',    desc:'used Ctrl+K 5 times' },
    { id:'sound_on',      icon:'🔊', name:'Sound On',         desc:'enabled the audio' },
    { id:'glitch_hunter', icon:'👾', name:'Glitch Hunter',    desc:'witnessed the hero glitch 3 times' },
    { id:'konami',        icon:'🕹️', name:'Konami',           desc:'entered the konami code' },
    { id:'owo_activated', icon:'🌸', name:'UwU',              desc:'typed owo in the page or console' },
    { id:'tier_master',   icon:'🏆', name:'Tier Master',      desc:'arranged all 80 pets in the tier list' },
    { id:'lore_seeker',   icon:'📜', name:'Lore Seeker',      desc:'read the full lore section' },
  ];

  const achState = JSON.parse(localStorage.getItem('mia_achievements') || '[]');

  window.miaAchievements = {
    unlock(id) {
      if (achState.includes(id)) return;
      achState.push(id);
      localStorage.setItem('mia_achievements', JSON.stringify(achState));
      const def = ACHIEVEMENTS.find(a => a.id === id);
      if (def) showAchievementToast(def);
      window.miaxp?.grant(100);
    },
    isUnlocked: id => achState.includes(id),
  };

  function showAchievementToast(def) {
    const toast = $('#achievement-toast');
    if (!toast) return;
    toast.querySelector('.ach-icon').textContent = def.icon;
    toast.querySelector('.ach-name').textContent = def.name;
    toast.querySelector('.ach-desc').textContent = def.desc;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 5000);
  }

  function renderAchievementGallery() {
    const grid = $('#ach-gallery-grid');
    if (!grid) return;
    grid.innerHTML = ACHIEVEMENTS.map(a => `
      <div class="ach-badge ${achState.includes(a.id)?'unlocked':''}">
        <div class="ach-badge-icon">${a.icon}</div>
        <div class="ach-badge-name">${a.name}</div>
        <div class="ach-badge-desc">${a.desc}</div>
      </div>
    `).join('');
  }

  // Night owl achievement
  const h = new Date().getHours();
  if (h >= 23 || h < 5) window.miaAchievements?.unlock('night_owl');

  /* ══════════════════════════════════════════════════════════════
     DAILY LOGIN STREAK
  ══════════════════════════════════════════════════════════════ */
  (function initStreak() {
    const today = new Date().toDateString();
    const lastDate = localStorage.getItem('mia_streak_date');
    let streak = parseInt(localStorage.getItem('mia_streak_count') || '0');
    if (!lastDate) {
      streak = 1;
    } else if (lastDate === today) {
      // already visited today
    } else {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      if (lastDate === yesterday.toDateString()) {
        streak++;
      } else {
        streak = 1;
      }
    }
    localStorage.setItem('mia_streak_date', today);
    localStorage.setItem('mia_streak_count', String(streak));
    // Inject streak badge into hero badge area
    const badge = $('.hero-badge');
    if (badge && streak > 1) {
      const sb = document.createElement('span');
      sb.className = 'streak-badge';
      sb.textContent = `STREAK // ${streak}D`;
      badge.after(sb);
    }
    if (streak >= 7) window.miaAchievements?.unlock('comeback_kid');
  })();

  /* ══════════════════════════════════════════════════════════════
     SAKURA PETAL RAIN
  ══════════════════════════════════════════════════════════════ */
  (function initSakura() {
    const canvas = document.getElementById('sakura-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W = window.innerWidth, H = window.innerHeight;
    canvas.classList.add('hidden');
    let running = false;

    function resize() {
      W = window.innerWidth; H = window.innerHeight;
      canvas.width = W; canvas.height = H;
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const PETAL_COLORS = ['rgba(244,114,182,0.7)','rgba(251,166,196,0.65)','rgba(249,146,210,0.6)','rgba(216,100,163,0.65)'];
    const petals = Array.from({length:28}, () => ({
      x: Math.random() * W,
      y: Math.random() * H - H,
      r: rand(5,13),
      speed: rand(0.8,2.2),
      drift: rand(-0.4,0.4),
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random()-0.5)*0.04,
      color: pick(PETAL_COLORS),
    }));

    function drawPetal(p) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();
    }

    function animPetals() {
      if (!running) return;
      if (!document.hidden) {
        ctx.clearRect(0, 0, W, H);
        petals.forEach(p => {
          p.phase += 0.02;
          p.y += p.speed;
          p.x += Math.sin(p.phase) * 0.6 + p.drift;
          p.rot += p.rotSpeed;
          if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
          if (p.x > W + 20) p.x = -20;
          if (p.x < -20) p.x = W + 20;
          drawPetal(p);
        });
      }
      requestAnimationFrame(animPetals);
    }
    animPetals();

    const btn = document.getElementById('sakura-toggle');
    if (btn) {
      btn.addEventListener('click', () => {
        const hidden = canvas.classList.toggle('hidden');
        running = !hidden;
        if (running) animPetals();
      });
    }
  })();

  /* ══════════════════════════════════════════════════════════════
     PERSISTENT MIA COINS WALLET (Unified Across All Minigames)
  ══════════════════════════════════════════════════════════════ */
  window.miaWallet = (function() {
    let coins = parseInt(localStorage.getItem('mia_coins') || '1000', 10);
    if (isNaN(coins) || coins < 0) coins = 1000;

    function syncUI() {
      localStorage.setItem('mia_coins', String(coins));
      const topEl = document.getElementById('wallet-balance');
      if (topEl) topEl.textContent = coins.toLocaleString();
      const bjEl = document.getElementById('bj-balance');
      if (bjEl) bjEl.textContent = `💰 Balance: ${coins.toLocaleString()} 🪙`;
    }

    setTimeout(syncUI, 50);

    return {
      get: () => coins,
      set: (val) => { coins = Math.max(0, Math.round(val)); syncUI(); return coins; },
      add: (delta) => { coins = Math.max(0, Math.round(coins + delta)); syncUI(); return coins; },
      sync: syncUI,
    };
  })();

  window.claimDailyCoins = function() {
    const today = new Date().toDateString();
    const last = localStorage.getItem('mia_daily_claim');
    if (last === today) {
      window.showToast && window.showToast(`🪙 Wallet: ${window.miaWallet.get().toLocaleString()} Mia Coins (Daily bonus already claimed today!)`);
      return;
    }
    localStorage.setItem('mia_daily_claim', today);
    const total = window.miaWallet.add(500);
    window.miaxp?.grant(25);
    window.confetti && window.confetti(['🪙','🌸','✨','💰']);
    window.showToast && window.showToast(`🎁 Claimed +500 Daily Mia Coins! Balance: ${total.toLocaleString()} 🪙`);
  };

  /* ══════════════════════════════════════════════════════════════
     SOUND TOGGLE (Web Audio API — Soft Tactile Lo-Fi Chimes)
  ══════════════════════════════════════════════════════════════ */
  window.miaSfx = (function() {
    let ctx = null, enabled = false;
    function getCtx() {
      if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function click() {
      if (!enabled) return;
      const c = getCtx(); const g = c.createGain();
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(340, c.currentTime);
      o.frequency.exponentialRampToValueAtTime(180, c.currentTime + 0.045);
      g.gain.setValueAtTime(0.045, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.045);
      o.connect(g); g.connect(c.destination);
      o.start(); o.stop(c.currentTime + 0.045);
    }
    function sparkle() {
      if (!enabled) return;
      const c = getCtx();
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const o = c.createOscillator(); const g = c.createGain();
        o.type = 'sine'; o.frequency.value = freq;
        g.gain.setValueAtTime(0.055, c.currentTime + i * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + i * 0.08 + 0.16);
        o.connect(g); g.connect(c.destination);
        o.start(c.currentTime + i * 0.08);
        o.stop(c.currentTime + i * 0.08 + 0.16);
      });
    }
    function enable() {
      enabled = true;
      sparkle();
      window.miaAchievements?.unlock('sound_on');
    }
    function disable() {
      enabled = false;
    }
    return { click, sparkle, enable, disable, isEnabled: () => enabled, getCtx };
  })();

  const soundBtn = document.getElementById('sound-toggle');
  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      if (window.miaSfx.isEnabled()) {
        window.miaSfx.disable(); soundBtn.textContent = 'SND:OFF';
      } else {
        window.miaSfx.enable(); soundBtn.textContent = 'SND:ON';
      }
    });
  }

  // Add click sfx to all buttons
  document.addEventListener('click', (e) => {
    if (e.target.closest('button, .btn, .dc-tab, .mg-tab')) window.miaSfx.click();
  }, { passive: true });

  /* ══════════════════════════════════════════════════════════════
     THEME TOGGLE (Dark / Sakura)
  ══════════════════════════════════════════════════════════════ */
  const themeBtn = document.getElementById('theme-toggle');
  const savedTheme = localStorage.getItem('mia_theme');
  if (savedTheme === 'sakura') { document.body.classList.add('sakura-theme'); if (themeBtn) themeBtn.textContent = '◑'; }
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const isSakura = document.body.classList.toggle('sakura-theme');
      themeBtn.textContent = isSakura ? '◑' : '◐';
      localStorage.setItem('mia_theme', isSakura ? 'sakura' : 'dark');
    });
  }

  /* ══════════════════════════════════════════════════════════════
     SKY BY TIME OF DAY
  ══════════════════════════════════════════════════════════════ */
  (function setSkyByTime() {
    const bg = '#030306';
    document.documentElement.style.setProperty('--bg', bg);
    document.documentElement.style.setProperty('--hero-sky-bg', bg);
  })();

  /* ══════════════════════════════════════════════════════════════
     HERO GLITCH TEXT
  ══════════════════════════════════════════════════════════════ */
  let glitchCount = 0;
  (function initGlitch() {
    const title = $('h1.hero-title');
    if (!title || window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    title.dataset.text = title.textContent;

    function glitch() {
      title.classList.add('glitching');
      glitchCount++;
      if (glitchCount >= 3) window.miaAchievements?.unlock('glitch_hunter');
      setTimeout(() => title.classList.remove('glitching'), 180);
    }
    setInterval(glitch, randInt(8000, 14000));
  })();

  /* ══════════════════════════════════════════════════════════════
     HOLOGRAPHIC SHIMMER
  ══════════════════════════════════════════════════════════════ */
  function addHoloSheen(card) {
    if (card.querySelector('.holo-sheen')) return;
    const div = document.createElement('div');
    div.className = 'holo-sheen';
    card.appendChild(div);
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      div.style.backgroundPosition = `${pct}% 50%`;
      div.style.backgroundSize = '250% 250%';
    });
  }
  document.addEventListener('DOMContentLoaded', () => {
    $$('.r-mythic, .r-fabled, .r-epic').forEach(addHoloSheen);
  });
  // Also observe new cards
  const holoObs = new MutationObserver(() => {
    $$('.r-mythic:not(:has(.holo-sheen)), .r-fabled:not(:has(.holo-sheen)), .r-epic:not(:has(.holo-sheen))').forEach(addHoloSheen);
  });
  holoObs.observe(document.body, { childList: true, subtree: true });

  /* ══════════════════════════════════════════════════════════════
     RARITY AURA RINGS
  ══════════════════════════════════════════════════════════════ */
  function addAuraRing(card) {
    if (card.querySelector('.aura-ring')) return;
    let cls = '';
    if (card.classList.contains('r-mythic')) cls = 'aura-ring-mythic';
    else if (card.classList.contains('r-fabled')) cls = 'aura-ring-fabled';
    else if (card.classList.contains('r-epic')) cls = 'aura-ring-epic';
    if (!cls) return;
    const ring = document.createElement('div');
    ring.className = `aura-ring ${cls}`;
    card.appendChild(ring);
  }
  const auraObs = new MutationObserver(() => {
    $$('.r-mythic.in-view, .r-fabled.in-view, .r-epic.in-view').forEach(addAuraRing);
  });
  auraObs.observe(document.body, { childList:true, subtree:true, attributes:true, attributeFilter:['class'] });

  /* (Removed rarity-silhouette 9rem blurred bitmap emojis & hero scale breathing that caused black corner rectangles on Linux compositors) */

  /* ══════════════════════════════════════════════════════════════
     IDLE SCREENSAVER
  ══════════════════════════════════════════════════════════════ */
  (function initIdle() {
    const overlay = document.getElementById('idle-overlay');
    if (!overlay) return;
    let idleTimer = null;
    const IDLE_MS = 60000;
    function resetIdle() {
      clearTimeout(idleTimer);
      overlay.classList.remove('visible');
      idleTimer = setTimeout(() => overlay.classList.add('visible'), IDLE_MS);
    }
    ['mousemove','keydown','scroll','click','touchstart'].forEach(e =>
      window.addEventListener(e, resetIdle, { passive:true })
    );
    overlay.addEventListener('click', () => overlay.classList.remove('visible'));
    resetIdle();
  })();

  /* ══════════════════════════════════════════════════════════════
     MOON PHASE WIDGET
  ══════════════════════════════════════════════════════════════ */
  (function initMoon() {
    const el = document.querySelector('.moon-widget');
    if (!el) return;
    const knownNew = new Date('2000-01-06T18:14:00Z');
    const synodic = 29.53058867;
    const now = Date.now();
    const daysSince = (now - knownNew.getTime()) / 86400000;
    const phase = ((daysSince % synodic) / synodic);
    const daysToFull = ((0.5 - phase + 1) % 1) * synodic;
    const names = ['NEW MOON','WAXING CRESCENT','FIRST QUARTER','WAXING GIBBOUS','FULL MOON','WANING GIBBOUS','LAST QUARTER','WANING CRESCENT'];
    const name = names[Math.round(phase * 8) % 8];
    el.textContent = `PHASE // ${name}`;
    el.dataset.tip = `${Math.round(daysToFull)} days until full moon`;
  })();

  /* ══════════════════════════════════════════════════════════════
     4-HOUR /XXS SERVER CLIMATE SYSTEM (No Invasive GPS Prompt!)
  ══════════════════════════════════════════════════════════════ */
  (function initServerClimate() {
    const CLIMATES = [
      { name: 'SAKURA BREEZE',   buff: '+15% HUNT LUCK' },
      { name: 'MIDNIGHT STORM',  buff: '+20% RELIC BITE' },
      { name: 'BLOOD MOON',      buff: '+25% ARENA CRIT' },
      { name: 'PRISM MIRAGE',    buff: '2× SHINY ODDS' },
      { name: 'STARLIGHT CLEAR', buff: '+15% COIN YIELD' },
      { name: 'SOLAR FLARE',     buff: '+20% SQUAD XP' },
    ];
    const slot = Math.floor(Date.now() / (4 * 3600 * 1000)) % CLIMATES.length;
    const cur = CLIMATES[slot];
    const pill = document.getElementById('climate-pill');
    if (pill) {
      pill.textContent = `CLIMATE // ${cur.name} (${cur.buff})`;
    }
  })();

  /* ══════════════════════════════════════════════════════════════
     WHO'S ONLINE WIDGET (Live Discord API + Smooth Fallback)
  ══════════════════════════════════════════════════════════════ */
  (function initOnline() {
    const els = $$('.online-count');
    let count = 847 + randInt(-18, 18);
    let liveFromDiscord = false;

    function renderCount() {
      els.forEach(el => el.textContent = count.toLocaleString());
    }
    renderCount();

    fetch('https://discord.com/api/v10/invites/xxs?with_counts=true')
      .then(r => r.ok ? r.json() : null)
      .then(data => {
        if (data && typeof data.approximate_presence_count === 'number' && data.approximate_presence_count > 0) {
          count = data.approximate_presence_count;
          liveFromDiscord = true;
          renderCount();
        }
      })
      .catch(() => {});

    setInterval(() => {
      if (!liveFromDiscord) {
        count += randInt(-4, 4);
        count = Math.max(600, Math.min(1200, count));
        renderCount();
      }
    }, 30000);
  })();

  /* ══════════════════════════════════════════════════════════════
     BLACK MARKET COUNTDOWN
  ══════════════════════════════════════════════════════════════ */
  (function initBMCountdown() {
    const daysEl = $('#bm-days'), hoursEl = $('#bm-hours'), minsEl = $('#bm-mins'), secsEl = $('#bm-secs');
    if (!daysEl) return;
    function update() {
      const now = new Date();
      const isSunday = now.getDay() === 0;
      if (isSunday) {
        window.miaAchievements?.unlock('black_friday');
        document.querySelector('#bm-countdown')?.classList.add('bm-open');
        document.querySelector('.bm-lock')?.setAttribute('title','the market is open! 🛍️');
        daysEl.textContent = '00'; hoursEl.textContent = '00'; minsEl.textContent = '00'; secsEl.textContent = '00';
        return;
      }
      let next = new Date(now);
      next.setDate(next.getDate() + ((7 - next.getDay()) % 7 || 7));
      next.setHours(0,0,0,0);
      const diff = next - now;
      const d = Math.floor(diff/86400000);
      const h = Math.floor((diff%86400000)/3600000);
      const m = Math.floor((diff%3600000)/60000);
      const s = Math.floor((diff%60000)/1000);
      const pad = n => String(n).padStart(2,'0');
      daysEl.textContent = pad(d); hoursEl.textContent = pad(h); minsEl.textContent = pad(m); secsEl.textContent = pad(s);
    }
    update();
    setInterval(update, 1000);
  })();

  /* ══════════════════════════════════════════════════════════════
     FAQ ACCORDION
  ══════════════════════════════════════════════════════════════ */
  document.querySelectorAll('.faq-item').forEach(item => {
    const btn = item.querySelector('.faq-q');
    const ans = item.querySelector('.faq-a');
    if (!btn || !ans) return;
    btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(o => {
        o.classList.remove('open');
        o.querySelector('.faq-a').style.maxHeight = '0';
      });
      if (!isOpen) {
        item.classList.add('open');
        ans.style.maxHeight = ans.scrollHeight + 'px';
      }
    });
  });

  /* ══════════════════════════════════════════════════════════════
     COMMAND OF THE DAY
  ══════════════════════════════════════════════════════════════ */
  (function initCOTD() {
    function tryInit() {
      const widget = document.getElementById('cotd-widget');
      if (!widget) return;
      const D2 = window.MIA_DATA;
      if (!D2?.commands?.length) { setTimeout(tryInit, 300); return; }
      const dateStr = new Date().toDateString();
      let hash = 0;
      for (let i = 0; i < dateStr.length; i++) hash = (hash * 31 + dateStr.charCodeAt(i)) >>> 0;
      const cmd = D2.commands[hash % D2.commands.length];
      const rawName = cmd.name || cmd.cmd || 'help';
      const fullCmd = rawName.startsWith('mia ') ? rawName : `mia ${rawName}`;
      const usageCmd = cmd.usage || fullCmd;
      const cmdEl = document.getElementById('cotd-cmd');
      const descEl = document.getElementById('cotd-desc');
      if (cmdEl) cmdEl.textContent = fullCmd;
      if (descEl) descEl.textContent = cmd.summary || cmd.desc || cmd.description || '';
      const copyBtn = widget.querySelector('.cotd-copy') || widget.querySelector('[id$="cotd-copy"]');
      if (copyBtn) copyBtn.addEventListener('click', () => {
        window.copyText(usageCmd, usageCmd);
        window.miaxp?.grant(5);
      });
    }
    setTimeout(tryInit, 100);
  })();

  /* ══════════════════════════════════════════════════════════════
     ROLE REACTION PANEL
  ══════════════════════════════════════════════════════════════ */
  (function initRoles() {
    const roles = JSON.parse(localStorage.getItem('mia_roles') || '[]');
    document.querySelectorAll('.role-btn').forEach(btn => {
      const role = btn.dataset.role;
      if (roles.includes(role)) btn.classList.add('active');
      btn.addEventListener('click', () => {
        const idx = roles.indexOf(role);
        if (idx === -1) roles.push(role); else roles.splice(idx,1);
        btn.classList.toggle('active');
        localStorage.setItem('mia_roles', JSON.stringify(roles));
        window.miaxp?.grant(2);
      });
    });
  })();

  /* ══════════════════════════════════════════════════════════════
     BOOST BAR BOLTS ANIMATION
  ══════════════════════════════════════════════════════════════ */
  (function initBoostBolts() {
    const fill = document.querySelector('.boost-fill');
    if (!fill) return;
    const container = document.querySelector('.boost-bolts');
    if (!container) return;
    function spawnBolt() {
      const bolt = document.createElement('span');
      bolt.className = 'boost-bolt';
      bolt.textContent = '⚡';
      bolt.style.left = rand(0,80) + '%';
      bolt.style.animationDuration = rand(1.2,2.5) + 's';
      bolt.style.animationDelay = rand(0,1) + 's';
      container.appendChild(bolt);
      setTimeout(() => bolt.remove(), 3000);
    }
    setInterval(spawnBolt, 400);
  })();

  /* ══════════════════════════════════════════════════════════════
     CHATBOT
  ══════════════════════════════════════════════════════════════ */
  (function initChatbot() {
    const bubble = document.getElementById('chat-bubble');
    const chatWin = document.getElementById('chat-window');
    const closeBtn = document.getElementById('chat-close');
    const input = document.getElementById('chat-input');
    const sendBtn = document.getElementById('chat-send');
    const msgs = document.getElementById('chat-messages');
    if (!bubble || !chatWin) return;

    const RESPONSES = [
      { keys: ['help','start','begin'], reply: "type `mia hunt` to start hunting pets, `mia battle @someone` to fight, `mia stocks` to check the market. that's the core loop 🌸" },
      { keys: ['hunt','pet','pets'], reply: "mia hunt gives you a random creature. there are 80 of them across 7 rarities. mythic is the top tier but good luck 😅" },
      { keys: ['battle','fight','squad'], reply: "you can build a 3-pet squad with the squad builder above. +20% synergy bonus when all 3 slots are filled 💪" },
      { keys: ['stock','stocks','msx','invest','money'], reply: "$GOOSE is somehow always pumping. don't ask why. `mia stocks` to check, `mia chart GOOSE` to see the trend" },
      { keys: ['vip','premium','sakura','emperor'], reply: "VIP I: -20% cooldowns, +25% hunt. Premium II: -35%, +50% hunt. Sakura Emperor: -50%, +100% guaranteed extra animal. it's generous" },
      { keys: ['fish','fishing'], reply: "try the fishing mini-game on this page! or in-server: `mia fish`. 28 different relics to catch 🎣" },
      { keys: ['black market','bm','sunday'], reply: "the black market only opens on sundays. skeleton keys, masks, things you probably shouldn't have. the countdown is on this page" },
      { keys: ['invite','nitro','reward'], reply: "5 invites = reward tier 1, 10 = tier 2, 15 = tier 3. bot-filtered and self-leave-filtered so you can't cheat it 💌" },
      { keys: ['crime','work','rob'], reply: "`mia work` and `mia crime` are on a 15 min cooldown standard. VIP cuts that significantly. `mia rob @user` steals coins but you need a shield to stay safe" },
      { keys: ['what is mia','about','who'], reply: "mia is DahGoose's custom bot for /xxs peaking. built from scratch, not a fork. she handles everything — economy, pets, security, fun 🌸" },
      { keys: ['owo'], reply: "OwO wats dis 🌸 (also try typing 'owo' on the page itself)" },
      { keys: ['lol','lmao','haha','😂'], reply: "i don't actually laugh. i'm a bot. but i respect the vibe 🤌" },
      { keys: ['hi','hello','hey','yo'], reply: pick(["hey 🌸", "hi! what do you need?", "hewwo ✨", "hello there 🌸"]) },
      { keys: ['cool','nice','good','great','love'], reply: "ty 🌸 DahGoose put a lot of work into this" },
      { keys: ['bad','broken','bug','error'], reply: "if something's broken in the actual bot, let DahGoose know in /xxs peaking. this is just the site 🙏" },
    ];

    function getReply(msg) {
      const lower = msg.toLowerCase();
      for (const r of RESPONSES) {
        if (r.keys.some(k => lower.includes(k))) return r.reply;
      }
      const fallbacks = [
        "i mean... try `mia help` in the server?",
        "not sure about that one, but I do know $GOOSE is pumping",
        "ask DahGoose, he made me and he might actually know",
        "the answer is probably `mia hunt` tbh",
        "👀",
        "lmk if you figure that out",
      ];
      return pick(fallbacks);
    }

    async function addMsg(text, role) {
      const div = document.createElement('div');
      div.className = `chat-msg ${role} ${role}-msg`;
      const inner = document.createElement('div');
      inner.className = 'chat-bubble-inner';
      div.appendChild(inner);
      msgs.appendChild(div);
      msgs.scrollTop = msgs.scrollHeight;
      if (role === 'mia') {
        for (const ch of text) {
          inner.textContent += ch;
          msgs.scrollTop = msgs.scrollHeight;
          await sleep(12);
        }
      } else {
        inner.textContent = text;
      }
    }

    let chatSending = false;
    async function sendMsg() {
      if (chatSending || !input) return;
      const txt = input.value.trim();
      if (!txt) return;
      chatSending = true;
      input.value = '';
      await addMsg(txt, 'user');
      await sleep(300);
      await addMsg(getReply(txt), 'mia');
      window.miaxp?.grant(2);
      chatSending = false;
      input.focus();
    }
    window.sendChat = sendMsg;

    bubble.addEventListener('click', (e) => {
      e.stopPropagation();
      chatWin.classList.toggle('open');
      if (chatWin.classList.contains('open')) {
        if (msgs && msgs.children.length === 0) {
          addMsg("hey 👋 i'm mia. ask me anything about the bot or the server.", 'mia');
        }
        setTimeout(() => input?.focus(), 50);
      }
    });
    if (closeBtn) closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      chatWin.classList.remove('open');
    });
    if (sendBtn) sendBtn.addEventListener('click', (e) => {
      e.preventDefault();
      sendMsg();
    });
    if (input) input.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        sendMsg();
      }
    });
  })();

  /* ══════════════════════════════════════════════════════════════
     CONFETTI BURST
  ══════════════════════════════════════════════════════════════ */
  window.confetti = function(emojis = ['🌸','✨','💜','💗','⭐','🪩']) {
    const count = 40;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        const p = document.createElement('div');
        p.className = 'confetti-particle';
        p.textContent = pick(emojis);
        p.style.left = Math.random() * 100 + 'vw';
        p.style.top = '-20px';
        p.style.animationDuration = rand(1.5, 3) + 's';
        p.style.animationDelay = rand(0, 0.3) + 's';
        document.body.appendChild(p);
        setTimeout(() => p.remove(), 3500);
      }, i * 40);
    }
  };

  /* ══════════════════════════════════════════════════════════════
     EASTER EGGS
  ══════════════════════════════════════════════════════════════ */
  // Konami code
  const KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
  let konamiIdx = 0;
  document.addEventListener('keydown', (e) => {
    if (e.key === KONAMI[konamiIdx]) {
      konamiIdx++;
      if (konamiIdx === KONAMI.length) {
        konamiIdx = 0;
        window.miaAchievements?.unlock('konami');
        window.showEmbed?.('goose');
        window.showToast('🕹️ konami code activated — goose trial initiated');
        window.confetti(['🪿','🎮','⭐','✨']);
      }
    } else {
      konamiIdx = 0;
    }
  });

  // owo typed anywhere
  let owoBuffer = '';
  document.addEventListener('keypress', (e) => {
    if (e.target.matches('input, textarea')) return;
    owoBuffer = (owoBuffer + e.key).slice(-3);
    if (owoBuffer === 'owo') {
      window.miaAchievements?.unlock('owo_activated');
      window.confetti(['🌸','💗','✨','🪩','💜','🌷']);
      window.showToast('owo wats dis 🌸');
      owoBuffer = '';
    }
  });

  // dahgoose typed
  let dgBuffer = '';
  document.addEventListener('keypress', (e) => {
    if (e.target.matches('input, textarea')) return;
    dgBuffer = (dgBuffer + e.key).slice(-8);
    if (dgBuffer === 'dahgoose') {
      dgBuffer = '';
      document.body.style.transition = 'filter 0.3s';
      document.body.style.filter = 'brightness(1.4) saturate(1.6)';
      window.confetti(['🪿','👑','✨','⭐','🌟']);
      setTimeout(() => { document.body.style.filter = ''; }, 600);
    }
  });

  // Click logo 10x
  let logoClicks = 0;
  const brandEl = document.querySelector('.brand');
  if (brandEl) {
    brandEl.addEventListener('click', (e) => {
      e.preventDefault();
      logoClicks++;
      if (logoClicks >= 10) {
        logoClicks = 0;
        window.showToast('honk honk — DahGoose sees you 🪿');
        window.confetti(['🪿','👀']);
      }
    });
  }

  // console owo
  window.owo = function() {
    window.confetti(['🌸','✨','💗','🌷','💜','🪩']);
    window.miaAchievements?.unlock('owo_activated');
    console.log('%c owo wats dis 🌸', 'color:#f472b6;font-size:16px;');
  };

  /* ══════════════════════════════════════════════════════════════
     SCROLL TO BOTTOM ACHIEVEMENT
  ══════════════════════════════════════════════════════════════ */
  window.addEventListener('scroll', () => {
    const scrollBottom = window.scrollY + window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;
    if (scrollBottom >= docHeight - 50) {
      window.miaAchievements?.unlock('deep_diver');
    }
  }, { passive:true });

  /* ══════════════════════════════════════════════════════════════
     CTRL+K ACHIEVEMENT
  ══════════════════════════════════════════════════════════════ */
  let ctrlKCount = 0;
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      ctrlKCount++;
      if (ctrlKCount >= 5) window.miaAchievements?.unlock('ctrl_freak');
    }
  });

  /* ══════════════════════════════════════════════════════════════
     COMMAND COPY ACHIEVEMENT
  ══════════════════════════════════════════════════════════════ */
  let copyCount = 0;
  const origCopyText = window.copyText;
  window.copyText = function(txt, label) {
    origCopyText?.(txt, label);
    if (txt?.startsWith('mia ') || txt?.includes('ⓜ')) {
      copyCount++;
      window.miaxp?.grant(5);
      sessionInteractions++;
      if (copyCount >= 10) window.miaAchievements?.unlock('command_sage');
    }
  };

  /* ══════════════════════════════════════════════════════════════
     KEYBOARD MAP MODAL ('?' key)
  ══════════════════════════════════════════════════════════════ */
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, textarea')) return;
    if (e.key === '?') {
      const m = document.getElementById('kbd-modal');
      m?.classList.toggle('open');
    }
    if (e.key === 'a' || e.key === 'A') {
      if (!e.ctrlKey && !e.metaKey) {
        const m = document.getElementById('ach-modal');
        if (m) { m.classList.toggle('open'); renderAchievementGallery(); }
      }
    }
    if (e.key === 'Escape') {
      $$('.gacha-modal,.compare-modal,.chart-modal,.ach-modal,.kbd-modal,.radar-modal,.share-modal,.lore-unlock-modal').forEach(m => m.classList.remove('open'));
    }
    if (e.shiftKey && e.key === 'D') {
      document.getElementById('debug-overlay')?.classList.toggle('open');
    }
  });

  /* ══════════════════════════════════════════════════════════════
     DEBUG OVERLAY — FPS, load time, interactions
  ══════════════════════════════════════════════════════════════ */
  (function initDebug() {
    const overlay = document.getElementById('debug-overlay');
    if (!overlay) return;
    let frames = 0, lastTime = performance.now(), fps = 60;
    function tick(now) {
      frames++;
      if (now - lastTime >= 1000) {
        fps = frames;
        frames = 0;
        lastTime = now;
        if (overlay.classList.contains('open')) {
          const fpsEl = overlay.querySelector('#dbg-fps');
          const loadEl = overlay.querySelector('#dbg-load');
          const intEl = overlay.querySelector('#dbg-interactions');
          const storEl = overlay.querySelector('#dbg-storage');
          if (fpsEl) fpsEl.textContent = fps;
          if (loadEl) loadEl.textContent = Math.round(performance.now()) + 'ms';
          if (intEl) intEl.textContent = sessionInteractions;
          try {
            const size = new Blob([JSON.stringify(localStorage)]).size;
            if (storEl) storEl.textContent = Math.round(size/1024*10)/10 + 'kb';
          } catch(e) {}
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();

  /* (A11y panel controls are wired via window.toggleA11y and window.a11yFontSize below) */

  /* ══════════════════════════════════════════════════════════════
     PET GACHA PULL SYSTEM
  ══════════════════════════════════════════════════════════════ */
  const RARITY_WEIGHTS = { common:600, uncommon:250, rare:100, epic:40, fabled:8, mythic:2 };
  const RARITY_COLORS = { common:'#9d9cb8', uncommon:'#34d399', rare:'#60a5fa', epic:'#a855f7', fabled:'#f59e0b', mythic:'#f472b6', unobtainable:'#f87171' };

  function weightedPetRoll() {
    const pool = (window.MIA_DATA?.pets || D.pets || []).filter(p => p.rarity?.toLowerCase() !== 'unobtainable');
    if (!pool.length) return null;
    const totalWeight = pool.reduce((s, p) => s + (RARITY_WEIGHTS[p.rarity?.toLowerCase()] || 1), 0);
    let roll = Math.random() * totalWeight;
    for (const pet of pool) {
      roll -= (RARITY_WEIGHTS[pet.rarity?.toLowerCase()] || 1);
      if (roll <= 0) return pet;
    }
    return pool[0];
  }

  function getBinderObj() {
    try {
      const raw = JSON.parse(localStorage.getItem('mia_binder') || '{}');
      if (Array.isArray(raw)) {
        const obj = {};
        raw.forEach(k => { if (k) obj[k] = true; });
        localStorage.setItem('mia_binder', JSON.stringify(obj));
        return obj;
      }
      return raw && typeof raw === 'object' ? raw : {};
    } catch (e) {
      return {};
    }
  }

  window.openGacha = function() {
    const modal = document.getElementById('gacha-modal');
    if (!modal) return;
    modal.classList.add('open');
    window.miaAchievements?.unlock('first_hunt');
    window.miaxp?.grant(5);
    window.doPull();
  };

  window.doPull = async function() {
    const btn = $('#gacha-pull-btn');
    const box = document.querySelector('.gacha-box');
    const disp = document.getElementById('gacha-pet-display');
    if (btn) btn.disabled = true;
    box?.classList.add('pulling');
    if (disp) { disp.style.transform = 'scale(0.94)'; disp.style.opacity = '0.6'; }

    await sleep(350);
    const pet = weightedPetRoll();
    box?.classList.remove('pulling');
    if (disp) { disp.style.transform = 'scale(1)'; disp.style.opacity = '1'; }

    if (pet) {
      const rarity = (pet.rarity || 'common').toLowerCase();
      const hpVal = pet.hp ?? pet.stats?.hp ?? '—';
      const atkVal = pet.atk ?? pet.stats?.atk ?? '—';
      const defVal = pet.def ?? pet.stats?.def ?? '—';

      // Update inline panel (#gacha-panel)
      const pIcon = document.getElementById('gacha-result-icon');
      const pName = document.getElementById('gacha-result-name');
      const pRar  = document.getElementById('gacha-result-rarity');
      const pHp   = document.getElementById('gacha-hp');
      const pAtk  = document.getElementById('gacha-atk');
      const pDef  = document.getElementById('gacha-def');
      if (pIcon) pIcon.textContent = pet.emoji || '🌸';
      if (pName) pName.textContent = pet.name || 'Unknown';
      if (pRar)  pRar.innerHTML = `<span class="rarity-tag rt-${rarity}">${pet.rarity}</span>`;
      if (pHp)   pHp.textContent = hpVal;
      if (pAtk)  pAtk.textContent = atkVal;
      if (pDef)  pDef.textContent = defVal;

      // Update modal (#gacha-modal)
      const mIcon = document.getElementById('gacha-modal-icon');
      const mName = document.getElementById('gacha-modal-name');
      const mRar  = document.getElementById('gacha-modal-rarity');
      const mHp   = document.getElementById('gacha-modal-hp');
      const mAtk  = document.getElementById('gacha-modal-atk');
      const mDef  = document.getElementById('gacha-modal-def');
      if (mIcon) mIcon.textContent = pet.emoji || '🌸';
      if (mName) mName.textContent = pet.name || 'Unknown';
      if (mRar)  mRar.innerHTML = `<span class="rarity-tag rt-${rarity}">${pet.rarity}</span>`;
      if (mHp)   mHp.textContent = hpVal;
      if (mAtk)  mAtk.textContent = atkVal;
      if (mDef)  mDef.textContent = defVal;

      // Collect in binder
      const bObj = getBinderObj();
      if (!bObj[pet.name]) {
        bObj[pet.name] = true;
        localStorage.setItem('mia_binder', JSON.stringify(bObj));
        if (window.renderBinder) window.renderBinder();
        if (Object.keys(bObj).length >= (window.MIA_DATA?.pets?.length || 76)) {
          window.miaAchievements?.unlock('full_binder');
        }
      }
      window.miaAchievements?.unlock('first_hunt');
      if (rarity === 'mythic') {
        window.miaAchievements?.unlock('mythic_luck');
        window.miaSfx?.sparkle();
        window.confetti(['✨','🌸','💜','⭐']);
      }
      window.miaxp?.grant(10);
    }
    const pullCount = parseInt(sessionStorage.getItem('gacha_pulls') || '0') + 1;
    sessionStorage.setItem('gacha_pulls', pullCount);
    const pCount = document.getElementById('gacha-pulls-count');
    const mCount = document.getElementById('gacha-modal-count');
    if (pCount) pCount.textContent = pullCount;
    if (mCount) mCount.textContent = pullCount;
    if (btn) btn.disabled = false;
  };

  function renderBinder() {
    if (window.renderBinder) window.renderBinder();
  }

  /* ══════════════════════════════════════════════════════════════
     PET FAVOURITES
  ══════════════════════════════════════════════════════════════ */
  const favState = JSON.parse(localStorage.getItem('mia_favs') || '[]');
  window.toggleFav = function(petName, btn) {
    const idx = favState.indexOf(petName);
    if (idx === -1) favState.push(petName); else favState.splice(idx,1);
    if (btn) {
      btn.classList.toggle('active', favState.includes(petName));
      btn.textContent = favState.includes(petName) ? '★' : '☆';
    }
    localStorage.setItem('mia_favs', JSON.stringify(favState));
  };

  /* ══════════════════════════════════════════════════════════════
     PET COMPARE MODE
  ══════════════════════════════════════════════════════════════ */
  let compareSlots = [];
  window.addToCompare = function(petName) {
    const pet = D.pets?.find(p => p.name === petName);
    if (!pet) return;
    if (compareSlots.find(p => p.name === petName)) {
      compareSlots = compareSlots.filter(p => p.name !== petName);
    } else {
      if (compareSlots.length >= 2) compareSlots.shift();
      compareSlots.push(pet);
      if (compareSlots.length === 1) {
        window.showToast && window.showToast(`⚖️ Selected ${pet.name} — click 'vs' on a 2nd pet to compare!`);
      }
    }
    updateCompareButtons();
    if (compareSlots.length === 2) showCompare();
  };

  function updateCompareButtons() {
    $$('.compare-add-btn').forEach(btn => {
      const name = btn.dataset.petName;
      btn.classList.toggle('selected', compareSlots.some(p => p.name === name));
    });
  }

  function showCompare() {
    const modal = document.getElementById('compare-modal');
    if (!modal) return;
    const [a, b] = compareSlots;
    const stats = ['hp','atk','def'];
    const html = (pet, side) => `
      <div>
        <div style="font-size:2.2rem;text-align:center;margin-bottom:8px">${pet.icon || pet.emoji || '🌸'}</div>
        <div style="font-weight:700;text-align:center;margin-bottom:4px">${pet.name}</div>
        <div style="text-align:center;margin-bottom:12px"><span class="rarity-tag rt-${(pet.rarity||'').toLowerCase()}">${pet.rarity}</span></div>
        ${stats.map(s => {
          const val = pet[s] ?? pet.stats?.[s] ?? 0;
          const other = (s === 'hp' ? (compareSlots[1-compareSlots.indexOf(pet)]?.hp ?? compareSlots[1-compareSlots.indexOf(pet)]?.stats?.hp ?? 0) :
            s === 'atk' ? (compareSlots[1-compareSlots.indexOf(pet)]?.atk ?? compareSlots[1-compareSlots.indexOf(pet)]?.stats?.atk ?? 0) :
            (compareSlots[1-compareSlots.indexOf(pet)]?.def ?? compareSlots[1-compareSlots.indexOf(pet)]?.stats?.def ?? 0));
          const winner = val > other;
          return `<div class="compare-stat-row"><span class="compare-val ${winner?'winner':''}">${s.toUpperCase()}: ${val}</span></div>`;
        }).join('')}
      </div>
    `;
    modal.querySelector('.compare-left').innerHTML = html(a, 'left');
    modal.querySelector('.compare-right').innerHTML = html(b, 'right');
    modal.classList.add('open');
  }

  /* ══════════════════════════════════════════════════════════════
     FISHING MINI-GAME
  ══════════════════════════════════════════════════════════════ */
  (function initFishing() {
    const panel = document.getElementById('fishing-panel');
    if (!panel) return;
    let pointerX = 0, zoneX = 30, zoneW = 25, dir = 1, speed = 0.8;
    let casting = false, rafId = null;
    const pointer = panel.querySelector('.fishing-pointer');
    const zone = panel.querySelector('.fishing-zone');
    const castBtn = panel.querySelector('#cast-btn');
    const hookBtn = panel.querySelector('#hook-btn');
    const catchList = panel.querySelector('.fishing-catches');
    let catchCount = 0;

    function tick() {
      pointerX += dir * speed;
      if (pointerX >= 90 || pointerX <= 2) dir *= -1;
      if (pointer) pointer.style.left = pointerX + '%';
      rafId = requestAnimationFrame(tick);
    }

    function resetZone() {
      zoneX = randInt(10, 60);
      zoneW = randInt(15, 35);
      if (zone) { zone.style.left = zoneX + '%'; zone.style.width = zoneW + '%'; }
    }

    if (castBtn) castBtn.addEventListener('click', () => {
      if (casting) return;
      casting = true;
      castBtn.disabled = true;
      if (hookBtn) hookBtn.disabled = false;
      resetZone();
      tick();
      window.miaAchievements?.unlock('first_hunt');
    });

    if (hookBtn) hookBtn.addEventListener('click', () => {
      if (!casting) return;
      cancelAnimationFrame(rafId);
      casting = false;
      castBtn.disabled = false;
      hookBtn.disabled = true;
      const inZone = pointerX >= zoneX && pointerX <= zoneX + zoneW;
      if (inZone && D.fish?.length) {
        const fish = pick(D.fish);
        catchCount++;
        const chip = document.createElement('div');
        chip.className = 'fish-catch-chip';
        chip.textContent = `${fish.emoji||'🐟'} ${fish.name}`;
        catchList?.prepend(chip);
        if (catchList && catchList.children.length > 5) catchList.lastChild?.remove();
        window.showToast(`🎣 caught ${fish.name}!`);
        window.miaxp?.grant(8);
        if (catchCount >= 5) window.miaAchievements?.unlock('fish_master');
      } else {
        window.showToast('the fish got away 😔');
      }
      pointerX = 2;
      if (pointer) pointer.style.left = '2%';
    });
  })();

  /* ══════════════════════════════════════════════════════════════
     HUNT SPEEDRUN
  ══════════════════════════════════════════════════════════════ */
  (function initSpeedrun() {
    const panel = document.getElementById('speedrun-panel');
    if (!panel) return;
    const timerEl = panel.querySelector('.speedrun-timer');
    const countEl = panel.querySelector('.speedrun-count');
    const dotsEl = panel.querySelector('.speedrun-dots');
    const startBtn = panel.querySelector('#speedrun-start');
    const huntBtn = panel.querySelector('#speedrun-hunt');
    let timeLeft = 60, running = false, rafId = null, lastTick = 0;
    let totalCaught = 0, rarityCounts = {};

    if (startBtn) startBtn.addEventListener('click', () => {
      running = true; timeLeft = 60; totalCaught = 0; rarityCounts = {};
      startBtn.style.display = 'none'; if (huntBtn) huntBtn.style.display = '';
      if (dotsEl) dotsEl.innerHTML = '';
      if (countEl) countEl.textContent = '0 caught';
      window.miaAchievements?.unlock('first_hunt');
      function tick(now) {
        if (!running) return;
        if (now - lastTick >= 1000) {
          lastTick = now; timeLeft--;
          if (timerEl) timerEl.textContent = String(timeLeft).padStart(2,'0') + 's';
          if (timeLeft <= 0) {
            running = false;
            huntBtn.style.display = 'none'; startBtn.style.display = '';
            startBtn.textContent = 'play again';
            window.showToast(`speedrun done! ${totalCaught} pets caught`);
            window.miaxp?.grant(totalCaught * 2);
            if (totalCaught >= 50) window.miaAchievements?.unlock('speed_hunter');
            return;
          }
        }
        rafId = requestAnimationFrame(tick);
      }
      lastTick = performance.now();
      requestAnimationFrame(tick);
    });

    if (huntBtn) huntBtn.addEventListener('click', () => {
      if (!running) return;
      const pet = weightedPetRoll();
      if (!pet) return;
      totalCaught++;
      const r = (pet.rarity||'common').toLowerCase();
      rarityCounts[r] = (rarityCounts[r]||0) + 1;
      if (countEl) countEl.textContent = `${totalCaught} caught`;
      if (dotsEl) {
        const dot = document.createElement('div');
        dot.className = `rarity-dot ${r}`;
        dotsEl.appendChild(dot);
      }
    });
  })();

  /* ══════════════════════════════════════════════════════════════
     TRIVIA QUIZ
  ══════════════════════════════════════════════════════════════ */
  const TRIVIA_QS = [
    { q: "what is mia's coin cap per command?", opts: ["500","1,000","2,500","unlimited"], ans: 1 },
    { q: "how many fish relics can mia catch?", opts: ["12","20","28","45"], ans: 2 },
    { q: "which day does the black market open?", opts: ["Friday","Saturday","Sunday","Monday"], ans: 2 },
    { q: "what is the VIP I work cooldown reduction?", opts: ["-10%","-20%","-35%","-50%"], ans: 1 },
    { q: "how many OwO pets are in mia?", opts: ["48","62","80","100"], ans: 2 },
    { q: "what does sakura emperor's hunt perk give?", opts: ["+25% extra","guaranteed extra animal","+50% extra","double rolls"], ans: 1 },
    { q: "how many MSX stock tickers does mia have?", opts: ["4","6","8","12"], ans: 2 },
    { q: "what is the standard work cooldown?", opts: ["5 minutes","10 minutes","15 minutes","30 minutes"], ans: 2 },
    { q: "which command tracks who invited users?", opts: ["mia welcome","mia invites","mia track","mia members"], ans: 1 },
    { q: "who founded mia and /xxs peaking?", opts: ["Mia","DahGoose","OWO","Discord"], ans: 1 },
  ];

  (function initTrivia() {
    const panel = document.getElementById('trivia-panel');
    if (!panel) return;
    let qIdx = 0, score = 0, timerRaf = null, timeLeft = 5000;
    const qNum = panel.querySelector('.quiz-q-num');
    const qText = panel.querySelector('.quiz-q-text');
    const optsCont = panel.querySelector('.quiz-options');
    const timerFill = panel.querySelector('.quiz-timer-fill');
    const startBtn = panel.querySelector('#trivia-start');
    const resultEl = panel.querySelector('#trivia-result');

    function showQ() {
      const q = TRIVIA_QS[qIdx];
      if (qNum) qNum.textContent = `question ${qIdx+1} / ${TRIVIA_QS.length}`;
      if (qText) qText.textContent = q.q;
      timeLeft = 5000;
      let start = null;
      if (timerFill) timerFill.style.width = '100%';
      function tickTimer(now) {
        if (!start) start = now;
        const elapsed = now - start;
        const pct = Math.max(0, 100 - (elapsed/5000)*100);
        if (timerFill) timerFill.style.width = pct + '%';
        if (elapsed >= 5000) { selectAnswer(-1); return; }
        timerRaf = requestAnimationFrame(tickTimer);
      }
      timerRaf = requestAnimationFrame(tickTimer);
      if (optsCont) {
        optsCont.innerHTML = q.opts.map((o,i) => `
          <button class="quiz-option" onclick="window.triviaAnswer(${i})">${o}</button>
        `).join('');
      }
    }

    window.triviaAnswer = function(idx) {
      cancelAnimationFrame(timerRaf);
      const q = TRIVIA_QS[qIdx];
      const btns = optsCont?.querySelectorAll('.quiz-option');
      btns?.forEach(b => b.disabled = true);
      btns?.[q.ans]?.classList.add('correct');
      if (idx === q.ans) { score++; btns?.[idx]?.classList.add('correct'); }
      else if (idx >= 0) { btns?.[idx]?.classList.add('wrong'); }
      setTimeout(() => {
        qIdx++;
        if (qIdx >= TRIVIA_QS.length) showResult();
        else showQ();
      }, 1200);
    };

    function showResult() {
      if (!resultEl) return;
      optsCont && (optsCont.innerHTML = '');
      if (qNum) qNum.textContent = '';
      if (qText) qText.textContent = '';
      const stars = '⭐'.repeat(Math.round(score/TRIVIA_QS.length * 5));
      resultEl.innerHTML = `
        <div class="dc-embed" style="display:block;margin:0;">
          <div class="dc-embed-title">quiz complete! ${score}/${TRIVIA_QS.length}</div>
          <div class="dc-embed-desc">${stars}<br>${score >= 8 ? "not bad at all 👏" : score >= 5 ? "decent, keep playing" : "maybe read the site more 😅"}</div>
        </div>
      `;
      if (score === 10) window.miaAchievements?.unlock('trivia_king');
      window.miaxp?.grant(score * 10);
      if (startBtn) { startBtn.style.display = ''; startBtn.textContent = 'play again'; }
    }

    if (startBtn) startBtn.addEventListener('click', () => {
      qIdx = 0; score = 0;
      startBtn.style.display = 'none';
      if (resultEl) resultEl.innerHTML = '';
      showQ();
    });
  })();

  /* ══════════════════════════════════════════════════════════════
     HUNT PROBABILITY CALCULATOR
  ══════════════════════════════════════════════════════════════ */
  (function initProbCalc() {
    const panel = document.getElementById('prob-panel');
    if (!panel) return;
    const BASE = { common:65, uncommon:22, rare:9, epic:3.5, fabled:0.4, mythic:0.1 };
    const VIP_MULT = { none:1, vip1:1.25, vip2:1.5, apex:2 };
    const vipSel = panel.querySelector('#prob-vip');
    const gemSel = panel.querySelector('#prob-gem');

    // Populate gem selector
    if (gemSel && D.gems?.length) {
      gemSel.innerHTML = '<option value="none">— no gem —</option>' +
        D.gems.map(g => `<option value="${esc(g.name)}">${esc(g.name)}</option>`).join('');
    }

    function update() {
      const vip = vipSel?.value || 'none';
      const mult = VIP_MULT[vip] || 1;
      const rarities = ['common','uncommon','rare','epic','fabled','mythic'];
      const colors = { common:'#9d9cb8', uncommon:'#34d399', rare:'#60a5fa', epic:'#a855f7', fabled:'#f59e0b', mythic:'#f472b6' };
      panel.querySelectorAll('.prob-row').forEach((row, i) => {
        const r = rarities[i];
        const pct = Math.min(100, BASE[r] * mult).toFixed(1);
        const fill = row.querySelector('.prob-fill');
        const pctEl = row.querySelector('.prob-pct');
        if (fill) { fill.style.width = pct + '%'; fill.style.background = colors[r]; }
        if (pctEl) pctEl.textContent = pct + '%';
      });
    }
    vipSel?.addEventListener('change', update);
    gemSel?.addEventListener('change', update);
    update();
  })();

  /* ══════════════════════════════════════════════════════════════
     RARITY DONUT CHART
  ══════════════════════════════════════════════════════════════ */
  (function initDonut() {
    const wrap = document.getElementById('rarity-donut-wrap');
    if (!wrap || !D.pets?.length) return;
    const counts = {};
    D.pets.forEach(p => {
      const r = (p.rarity||'common').toLowerCase();
      counts[r] = (counts[r]||0) + 1;
    });
    const RARITY_ORDER = ['common','uncommon','rare','epic','fabled','mythic','unobtainable'];
    const colors = { common:'#52526b', uncommon:'#717191', rare:'#818cf8', epic:'#9c62fa', fabled:'#c084fc', mythic:'#f472b6', unobtainable:'#e879f9' };
    const total = Object.values(counts).reduce((a,b)=>a+b, 0);
    const R = 60, r = 36, cx = 80, cy = 80;
    let angle = -Math.PI / 2;
    const segments = RARITY_ORDER.filter(r => counts[r]).map(rarity => {
      const pct = counts[rarity] / total;
      const start = angle;
      angle += pct * 2 * Math.PI;
      return { rarity, count: counts[rarity], pct, start, end: angle };
    });

    function arcPath(r2, start, end) {
      const x1 = cx + r2 * Math.cos(start), y1 = cy + r2 * Math.sin(start);
      const x2 = cx + r2 * Math.cos(end), y2 = cy + r2 * Math.sin(end);
      const large = end - start > Math.PI ? 1 : 0;
      return `M ${cx} ${cy} L ${x1} ${y1} A ${r2} ${r2} 0 ${large} 1 ${x2} ${y2} Z`;
    }

    const paths = segments.map(s => {
      const d = arcPath(R, s.start, s.end);
      const hd = arcPath(R * 1.07, s.start, s.end);
      return `<path d="${d}" fill="${colors[s.rarity]||'#fff'}" opacity="0.85"
        class="donut-seg" data-rarity="${s.rarity}" data-count="${s.count}"
        data-pct="${(s.pct*100).toFixed(1)}"
        onmouseenter="window.donutHover(event,this)" onmouseleave="window.donutLeave(this)"
        style="cursor:pointer;transition:transform 0.2s;" />`;
    }).join('');

    // White center circle (donut hole)
    const svgStr = `<div class="donut-wrap"><svg width="160" height="160" viewBox="0 0 160 160">${paths}
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--bg-card)"/>
      <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="middle"
        fill="var(--fg)" font-family="JetBrains Mono" font-size="10" font-weight="700">${total}</text>
      <text x="${cx}" y="${cy+13}" text-anchor="middle" fill="var(--fg-faint)" font-family="JetBrains Mono" font-size="7">total</text>
    </svg><div class="donut-tooltip" id="donut-tip"></div></div>`;
    wrap.innerHTML = svgStr;

    window.donutHover = function(e, el) {
      const tip = document.getElementById('donut-tip');
      if (!tip) return;
      tip.textContent = `${el.dataset.rarity}: ${el.dataset.count} (${el.dataset.pct}%)`;
      tip.style.display = 'block';
      tip.style.left = (e.offsetX + 10) + 'px';
      tip.style.top = (e.offsetY - 10) + 'px';
      el.style.transform = `scale(1.06)`;
      el.style.transformOrigin = `${cx}px ${cy}px`;
    };
    window.donutLeave = function(el) {
      const tip = document.getElementById('donut-tip');
      if (tip) tip.style.display = 'none';
      el.style.transform = '';
    };
  })();

  /* ══════════════════════════════════════════════════════════════
     STOCK CANDLESTICK CHART
  ══════════════════════════════════════════════════════════════ */
  window.openStockChart = function(sym, basePrice) {
    const modal = document.getElementById('chart-modal');
    if (!modal) return;
    modal.querySelector('.chart-title').textContent = `$${sym} — 20 day chart`;
    const chart = modal.querySelector('.candle-chart');
    if (!chart) return;

    // Seeded random based on sym
    let seed = sym.split('').reduce((a,c)=>a+c.charCodeAt(0),0);
    function seededRand() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

    let price = basePrice;
    const candles = [];
    for (let i = 0; i < 20; i++) {
      const open = price;
      const change = (seededRand() - 0.48) * 0.06;
      const close = open * (1 + change);
      const high = Math.max(open, close) * (1 + seededRand() * 0.02);
      const low  = Math.min(open, close) * (1 - seededRand() * 0.02);
      candles.push({ open, close, high, low });
      price = close;
    }
    const allPrices = candles.flatMap(c => [c.high, c.low]);
    const minP = Math.min(...allPrices), maxP = Math.max(...allPrices);
    const range = maxP - minP || 1;
    const H = 140;
    function yPct(p) { return ((maxP - p) / range) * H; }

    chart.innerHTML = candles.map(c => {
      const isUp = c.close >= c.open;
      const bodyTop = yPct(Math.max(c.open, c.close));
      const bodyH = Math.max(2, Math.abs(yPct(c.open) - yPct(c.close)));
      const wickTop = yPct(c.high);
      const wickH = yPct(c.low) - wickTop;
      return `<div class="candle-col" style="justify-content:flex-start;position:relative;height:${H}px;">
        <div class="candle-wick" style="position:absolute;left:50%;top:${wickTop}px;height:${wickH}px;"></div>
        <div class="candle-body ${isUp?'up':'down'}" style="position:absolute;left:15%;right:15%;top:${bodyTop}px;height:${bodyH}px;"></div>
      </div>`;
    }).join('');
    modal.classList.add('open');
  };

  // Wire up stock cells
  document.querySelectorAll('.stock-cell').forEach(cell => {
    const sym = cell.querySelector('.stock-sym')?.textContent?.replace(/[^A-Z]/g,'');
    const priceText = cell.querySelector('.stock-price')?.textContent || '';
    const basePrice = parseFloat(priceText.replace(/[^0-9.]/g,'')) || 100;
    if (sym) cell.addEventListener('dblclick', () => window.openStockChart(sym, basePrice));
  });

  /* ══════════════════════════════════════════════════════════════
     STOCK TRADING SANDBOX
  ══════════════════════════════════════════════════════════════ */
  (function initSandbox() {
    const panel = document.getElementById('sandbox-panel');
    if (!panel) return;
    const STOCKS = window.STOCKS_BASE || [
      { sym:'MIA', name:'Mia Bot Index', icon:'🌸', price:120 },
      { sym:'FISH', name:'Ocean Harvesters', icon:'🎣', price:45 },
      { sym:'CLAN', name:'Syndicate Clans', icon:'🏰', price:210 },
      { sym:'VAULT', name:'Central Reserve', icon:'🏦', price:480 },
      { sym:'CRYPTO', name:'Meme Moon Coin', icon:'🚀', price:65 },
      { sym:'GOOSE', name:'DahGoose Honk Corp', icon:'🪿', price:350 },
      { sym:'OWO', name:'Sanctuary BioLabs', icon:'🐾', price:95 },
      { sym:'VEGAS', name:'Royal Casino Holdings', icon:'🎰', price:180 },
    ];

    let portfolio = JSON.parse(localStorage.getItem('mia_portfolio') || '{"cash":1000,"holdings":{}}');
    let prices = {};
    STOCKS.forEach(s => prices[s.sym] = s.price);

    function portfolioValue() {
      let total = portfolio.cash;
      STOCKS.forEach(s => { total += (portfolio.holdings[s.sym]||0) * prices[s.sym]; });
      return total;
    }

    function renderSandbox() {
      const totalEl = panel.querySelector('.sandbox-total');
      const startVal = 1000;
      const val = portfolioValue();
      const gain = val - startVal;
      const gainPct = ((gain / startVal) * 100).toFixed(2);
      if (totalEl) {
        totalEl.innerHTML = `🪙 ${val.toFixed(0)} <span class="${gain>=0?'sandbox-gain-pos':'sandbox-gain-neg'}">(${gain>=0?'+':''}${gainPct}%)</span>`;
      }
      const tbody = panel.querySelector('.sandbox-tbody');
      if (!tbody) return;
      tbody.innerHTML = STOCKS.map(s => `
        <div class="sandbox-row">
          <span style="font-family:var(--mono);font-size:0.72rem;color:var(--fg-faint)">${s.icon} ${s.sym}</span>
          <span style="font-size:0.8rem">${s.name}</span>
          <span style="font-family:var(--mono);font-size:0.72rem;color:var(--gold)">${prices[s.sym].toFixed(1)}🪙</span>
          <input class="sandbox-qty-input" type="number" min="1" value="1" data-sym="${s.sym}" />
          <button class="sandbox-btn sandbox-buy" onclick="window.sandboxBuy('${s.sym}')">buy</button>
          <button class="sandbox-btn sandbox-sell" onclick="window.sandboxSell('${s.sym}')">sell</button>
        </div>
      `).join('');
    }

    window.sandboxBuy = function(sym) {
      const qtyEl = panel.querySelector(`.sandbox-qty-input[data-sym="${sym}"]`);
      const qty = parseInt(qtyEl?.value || '1');
      const cost = prices[sym] * qty;
      if (portfolio.cash < cost) { window.showToast("not enough coins 😔"); return; }
      portfolio.cash -= cost;
      portfolio.holdings[sym] = (portfolio.holdings[sym]||0) + qty;
      localStorage.setItem('mia_portfolio', JSON.stringify(portfolio));
      window.miaAchievements?.unlock('market_watcher');
      window.miaxp?.grant(5);
      renderSandbox();
    };

    window.sandboxSell = function(sym) {
      const qtyEl = panel.querySelector(`.sandbox-qty-input[data-sym="${sym}"]`);
      const qty = parseInt(qtyEl?.value || '1');
      const owned = portfolio.holdings[sym]||0;
      if (owned < qty) { window.showToast("you don't own that many"); return; }
      portfolio.cash += prices[sym] * qty;
      portfolio.holdings[sym] = owned - qty;
      localStorage.setItem('mia_portfolio', JSON.stringify(portfolio));
      renderSandbox();
    };

    panel.querySelector('#sandbox-reset')?.addEventListener('click', () => {
      portfolio = { cash:1000, holdings:{} };
      localStorage.setItem('mia_portfolio', JSON.stringify(portfolio));
      renderSandbox();
    });

    // Update prices every 30s
    setInterval(() => {
      STOCKS.forEach(s => {
        const change = (Math.random()-0.49) * 0.08;
        prices[s.sym] = Math.max(1, prices[s.sym] * (1+change));
      });
      renderSandbox();
    }, 30000);

    renderSandbox();
  })();

  /* ══════════════════════════════════════════════════════════════
     PET TIER LIST
  ══════════════════════════════════════════════════════════════ */
  (function initTierList() {
    const wrap = document.getElementById('tierlist-wrap');
    if (!wrap || !D.pets?.length) return;
    let tiers = JSON.parse(localStorage.getItem('mia_tierlist') || 'null') ||
      { S:[], A:[], B:[], C:[], D:[], unranked: D.pets.map(p=>p.name) };

    function renderTierList() {
      const TIER_ROWS = ['S','A','B','C','D','unranked'];
      wrap.innerHTML = TIER_ROWS.map(tier => `
        <div class="tier-row tl-${tier}" data-tier="${tier}">
          <div class="tier-label">${tier}</div>
          <div class="tier-pets" data-tier="${tier}">
            ${(tiers[tier]||[]).map(name => {
              const pet = D.pets.find(p=>p.name===name);
              return `<div class="tier-pet-chip" draggable="true" data-pet="${name}">${pet?.emoji||'🌸'} ${name}</div>`;
            }).join('')}
          </div>
        </div>
      `).join('');
      addDragHandlers();
      checkTierCompletion();
    }

    function checkTierCompletion() {
      const unrankedCount = tiers.unranked?.length || 0;
      if (unrankedCount === 0) window.miaAchievements?.unlock('tier_master');
    }

    let draggedPet = null;
    function addDragHandlers() {
      wrap.querySelectorAll('.tier-pet-chip').forEach(chip => {
        chip.addEventListener('dragstart', e => {
          draggedPet = chip.dataset.pet;
          chip.classList.add('dragging');
        });
        chip.addEventListener('dragend', () => chip.classList.remove('dragging'));
      });
      wrap.querySelectorAll('.tier-pets').forEach(zone => {
        zone.addEventListener('dragover', e => { e.preventDefault(); zone.style.outline = '1px solid var(--pink)'; });
        zone.addEventListener('dragleave', () => zone.style.outline = '');
        zone.addEventListener('drop', e => {
          e.preventDefault();
          zone.style.outline = '';
          const toTier = zone.dataset.tier;
          if (!draggedPet || !toTier) return;
          // Remove from all tiers
          Object.keys(tiers).forEach(t => { tiers[t] = tiers[t].filter(n=>n!==draggedPet); });
          if (!tiers[toTier]) tiers[toTier] = [];
          tiers[toTier].push(draggedPet);
          localStorage.setItem('mia_tierlist', JSON.stringify(tiers));
          renderTierList();
          window.miaxp?.grant(1);
        });
      });
    }

    wrap.parentElement?.querySelector('#tierlist-reset')?.addEventListener('click', () => {
      tiers = { S:[], A:[], B:[], C:[], D:[], unranked: D.pets.map(p=>p.name) };
      localStorage.setItem('mia_tierlist', JSON.stringify(tiers));
      renderTierList();
    });

    wrap.parentElement?.querySelector('#tierlist-share')?.addEventListener('click', () => {
      const txt = ['S','A','B','C','D'].map(t => `${t}: ${tiers[t].join(', ')||'—'}`).join('\n');
      window.copyText(txt, 'tier list');
    });

    renderTierList();
  })();

  /* ══════════════════════════════════════════════════════════════
     RARITY LADDER
  ══════════════════════════════════════════════════════════════ */
  (function initRarityLadder() {
    const ladder = document.querySelector('.rarity-ladder');
    if (!ladder || !D.pets?.length) return;
    const RARITIES = [
      { r:'common', label:'Common', cls:'rs-common' },
      { r:'uncommon', label:'Uncommon', cls:'rs-uncommon' },
      { r:'rare', label:'Rare', cls:'rs-rare' },
      { r:'epic', label:'Epic', cls:'rs-epic' },
      { r:'fabled', label:'Fabled', cls:'rs-fabled' },
      { r:'mythic', label:'Mythic', cls:'rs-mythic' },
      { r:'unobtainable', label:'Unobtainable', cls:'rs-unobtainable' },
    ];
    ladder.innerHTML = RARITIES.map(({r, label, cls}) => {
      const count = D.pets.filter(p=>(p.rarity||'').toLowerCase()===r).length;
      if (!count) return '';
      const sample = D.pets.find(p=>(p.rarity||'').toLowerCase()===r);
      return `<div class="rarity-step ${cls}" onclick="window.filterByRarity?.('${r}')">
        <span class="rarity-step-emoji">${sample?.emoji||'🌸'}</span>
        <span class="rarity-step-name">${label}</span>
        <span class="rarity-step-count">${count} pets</span>
      </div>`;
    }).filter(Boolean).join('');
  })();

  /* ══════════════════════════════════════════════════════════════
     BADGE GENERATOR
  ══════════════════════════════════════════════════════════════ */
  (function initBadgeGen() {
    const input = document.getElementById('badge-server-name');
    const preview = document.getElementById('badge-preview');
    const copyBtn = document.getElementById('badge-copy');
    if (!input || !preview) return;

    function generateSVG(name) {
      const display = name || 'your server';
      const textWidth = display.length * 7.5;
      const totalW = textWidth + 130;
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="22" viewBox="0 0 ${totalW} 22">
  <defs><linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="0%">
    <stop offset="0%" style="stop-color:#a855f7"/>
    <stop offset="100%" style="stop-color:#f472b6"/>
  </linearGradient></defs>
  <rect width="${totalW}" height="22" rx="4" fill="#100f1e" stroke="rgba(244,114,182,0.4)" stroke-width="1"/>
  <rect width="100" height="22" rx="4" fill="url(#bg)"/>
  <text x="50" y="14" text-anchor="middle" fill="white" font-family="system-ui" font-size="10" font-weight="700">🌸 mia bot</text>
  <text x="${100 + (totalW-100)/2}" y="14" text-anchor="middle" fill="#c9a8d8" font-family="system-ui" font-size="10">${display}</text>
</svg>`;
    }

    function update() {
      const svg = generateSVG(input.value.trim());
      preview.innerHTML = svg;
    }
    input.addEventListener('input', update);
    update();
    if (copyBtn) copyBtn.addEventListener('click', () => {
      window.copyText(generateSVG(input.value.trim()), 'badge SVG');
    });
  })();

  /* ══════════════════════════════════════════════════════════════
     XP WIDGET & ACHIEVEMENT MODALS
  ══════════════════════════════════════════════════════════════ */
  updateXPWidget();
  window.renderAchGallery = renderAchievementGallery;

  document.getElementById('open-ach-modal')?.addEventListener('click', () => {
    document.getElementById('ach-modal')?.classList.add('open');
    renderAchievementGallery();
  });
  document.getElementById('close-ach-modal')?.addEventListener('click', () => {
    document.getElementById('ach-modal')?.classList.remove('open');
  });
  document.getElementById('close-compare-modal')?.addEventListener('click', () => {
    document.getElementById('compare-modal')?.classList.remove('open');
  });
  document.getElementById('close-chart-modal')?.addEventListener('click', () => {
    document.getElementById('chart-modal')?.classList.remove('open');
  });
  document.getElementById('close-gacha-modal')?.addEventListener('click', () => {
    document.getElementById('gacha-modal')?.classList.remove('open');
  });
  document.getElementById('close-kbd-modal')?.addEventListener('click', () => {
    document.getElementById('kbd-modal')?.classList.remove('open');
  });

  /* ══════════════════════════════════════════════════════════════
     ECONOMY FLOW DIAGRAM (SVG)
  ══════════════════════════════════════════════════════════════ */
  (function initEcoFlow() {
    const wrap = document.getElementById('eco-flow-svg') || document.querySelector('.eco-flow-wrap');
    if (!wrap) return;
    wrap.innerHTML = `<svg class="eco-flow-svg" viewBox="0 0 640 220" xmlns="http://www.w3.org/2000/svg">
      <!-- Nodes -->
      <g>
        <!-- Work/Crime -->
        <rect x="20" y="80" width="90" height="60" rx="10" fill="rgba(52,211,153,0.15)" stroke="#34d399" stroke-width="1.5"/>
        <text x="65" y="104" text-anchor="middle" fill="#34d399" font-family="JetBrains Mono" font-size="9" font-weight="700">Work</text>
        <text x="65" y="116" text-anchor="middle" fill="#34d399" font-family="JetBrains Mono" font-size="8">Crime</text>
        <text x="65" y="128" text-anchor="middle" fill="rgba(52,211,153,0.5)" font-family="JetBrains Mono" font-size="7">mia work</text>
        <!-- Wallet (center) -->
        <rect x="260" y="70" width="120" height="80" rx="12" fill="rgba(244,114,182,0.12)" stroke="#f472b6" stroke-width="2"/>
        <text x="320" y="104" text-anchor="middle" fill="#f472b6" font-family="JetBrains Mono" font-size="11" font-weight="700">🪙 Wallet</text>
        <text x="320" y="118" text-anchor="middle" fill="rgba(244,114,182,0.6)" font-family="JetBrains Mono" font-size="7">1,000 cap</text>
        <text x="320" y="130" text-anchor="middle" fill="rgba(244,114,182,0.5)" font-family="JetBrains Mono" font-size="7">mia balance</text>
        <!-- Shop -->
        <rect x="530" y="10" width="90" height="44" rx="8" fill="rgba(168,85,247,0.1)" stroke="#a855f7" stroke-width="1.5"/>
        <text x="575" y="30" text-anchor="middle" fill="#a855f7" font-family="JetBrains Mono" font-size="9" font-weight="700">Shop</text>
        <text x="575" y="44" text-anchor="middle" fill="rgba(168,85,247,0.5)" font-family="JetBrains Mono" font-size="7">mia shop</text>
        <!-- Bank -->
        <rect x="530" y="62" width="90" height="44" rx="8" fill="rgba(96,165,250,0.1)" stroke="#60a5fa" stroke-width="1.5"/>
        <text x="575" y="82" text-anchor="middle" fill="#60a5fa" font-family="JetBrains Mono" font-size="9" font-weight="700">Bank</text>
        <text x="575" y="96" text-anchor="middle" fill="rgba(96,165,250,0.5)" font-family="JetBrains Mono" font-size="7">mia bank</text>
        <!-- Casino -->
        <rect x="530" y="114" width="90" height="44" rx="8" fill="rgba(248,113,113,0.1)" stroke="#f87171" stroke-width="1.5"/>
        <text x="575" y="134" text-anchor="middle" fill="#f87171" font-family="JetBrains Mono" font-size="9" font-weight="700">Casino</text>
        <text x="575" y="148" text-anchor="middle" fill="rgba(248,113,113,0.5)" font-family="JetBrains Mono" font-size="7">mia bet</text>
        <!-- BM -->
        <rect x="530" y="166" width="90" height="44" rx="8" fill="rgba(100,30,30,0.3)" stroke="rgba(248,113,113,0.4)" stroke-width="1.5"/>
        <text x="575" y="186" text-anchor="middle" fill="rgba(248,113,113,0.8)" font-family="JetBrains Mono" font-size="9" font-weight="700">Black Mkt</text>
        <text x="575" y="200" text-anchor="middle" fill="rgba(248,113,113,0.4)" font-family="JetBrains Mono" font-size="7">mia bm</text>
      </g>
      <!-- Arrows (animated dashed) -->
      <defs>
        <marker id="arr" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="rgba(244,114,182,0.5)"/>
        </marker>
      </defs>
      <line x1="110" y1="110" x2="258" y2="110" stroke="#34d399" stroke-width="1.5" stroke-dasharray="6,4" marker-end="url(#arr)" opacity="0.7">
        <animate attributeName="stroke-dashoffset" values="20;0" dur="1s" repeatCount="indefinite"/>
      </line>
      <line x1="380" y1="88" x2="528" y2="34" stroke="#a855f7" stroke-width="1.5" stroke-dasharray="6,4" marker-end="url(#arr)" opacity="0.6">
        <animate attributeName="stroke-dashoffset" values="20;0" dur="1.2s" repeatCount="indefinite"/>
      </line>
      <line x1="380" y1="104" x2="528" y2="84" stroke="#60a5fa" stroke-width="1.5" stroke-dasharray="6,4" marker-end="url(#arr)" opacity="0.6">
        <animate attributeName="stroke-dashoffset" values="20;0" dur="0.9s" repeatCount="indefinite"/>
      </line>
      <line x1="380" y1="116" x2="528" y2="136" stroke="#f87171" stroke-width="1.5" stroke-dasharray="6,4" marker-end="url(#arr)" opacity="0.6">
        <animate attributeName="stroke-dashoffset" values="20;0" dur="1.1s" repeatCount="indefinite"/>
      </line>
      <line x1="380" y1="130" x2="528" y2="188" stroke="rgba(248,113,113,0.6)" stroke-width="1.5" stroke-dasharray="6,4" marker-end="url(#arr)" opacity="0.5">
        <animate attributeName="stroke-dashoffset" values="20;0" dur="1.4s" repeatCount="indefinite"/>
      </line>
    </svg>`;
  })();

  /* ══════════════════════════════════════════════════════════════
     LORE SECTION ACHIEVEMENT
  ══════════════════════════════════════════════════════════════ */
  const loreSection = document.getElementById('lore');
  if (loreSection) {
    const loreObs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        setTimeout(() => window.miaAchievements?.unlock('lore_seeker'), 5000);
        loreObs.disconnect();
      }
    }, { threshold: 0.5 });
    loreObs.observe(loreSection);
  }

  /* ══════════════════════════════════════════════════════════════
     SQUAD CAPTAIN ACHIEVEMENT (hook into existing squad system)
  ══════════════════════════════════════════════════════════════ */
  const squadObs = new MutationObserver(() => {
    const badge = document.getElementById('squad-synergy');
    if (badge?.classList.contains('active')) {
      window.miaAchievements?.unlock('squad_captain');
      window.miaxp?.grant(15);
    }
  });
  const squadBadge = document.getElementById('squad-synergy');
  if (squadBadge) squadObs.observe(squadBadge, { attributes:true, attributeFilter:['class'] });

  /* ══════════════════════════════════════════════════════════════
     MARKET WATCHER ACHIEVEMENT
  ══════════════════════════════════════════════════════════════ */
  document.querySelectorAll('.dc-tab[data-tab="stocks"]').forEach(tab => {
    tab.addEventListener('click', () => {
      window.miaAchievements?.unlock('market_watcher');
      window.miaxp?.grant(10);
    });
  });

})(); // end IIFE

/* ═══════════════════════════════════════════════════════════════════════════
   EXTRAS PATCH — wiring for injected HTML & all minigames
   ═══════════════════════════════════════════════════════════════════════════ */
(function() {
  'use strict';
  const getD = () => window.MIA_DATA || { pets:[], fish:[], commands:[] };

  /* ── Unified Binder (both #main-binder-grid and #binder-grid) ──────────── */
  function loadBinderState() {
    try {
      const raw = JSON.parse(localStorage.getItem('mia_binder') || '{}');
      if (Array.isArray(raw)) {
        const obj = {};
        raw.forEach(k => { if (k) obj[k] = true; });
        localStorage.setItem('mia_binder', JSON.stringify(obj));
        return obj;
      }
      return (raw && typeof raw === 'object') ? raw : {};
    } catch (e) {
      return {};
    }
  }

  let binderState = loadBinderState();

  function renderMainBinder() {
    binderState = loadBinderState();
    const pets = getD().pets || [];
    const html = pets.map(p => {
      const owned = !!binderState[p.name];
      const safeName = (p.name || '').replace(/'/g, "\\'");
      return `<div class="binder-slot${owned ? ' owned filled' : ''}" title="${p.name} (click to toggle)" onclick="window.toggleBinder('${safeName}', this)">
        <div class="binder-emoji">${p.emoji || '🐾'}</div>
        <div class="binder-name">${p.name}</div>
        ${owned ? '<div class="binder-check">✓</div>' : ''}
      </div>`;
    }).join('');
    const mainGrid = document.getElementById('main-binder-grid');
    const mgGrid = document.getElementById('binder-grid');
    if (mainGrid) mainGrid.innerHTML = html;
    if (mgGrid) mgGrid.innerHTML = html;
    updateBinderCounter();
  }

  window.renderBinder = renderMainBinder;

  function updateBinderCounter() {
    const pets = getD().pets || [];
    const count = Object.keys(binderState).length;
    document.querySelectorAll('#main-binder-counter, #binder-counter').forEach(el => {
      if (el) el.textContent = `${count} / ${pets.length} collected`;
    });
  }

  window.toggleBinder = function(name) {
    binderState = loadBinderState();
    if (binderState[name]) {
      delete binderState[name];
    } else {
      binderState[name] = true;
      window.miaxp?.grant(5);
      if (Object.keys(binderState).length >= (getD().pets || []).length) {
        window.miaAchievements?.unlock('full_binder');
      }
    }
    localStorage.setItem('mia_binder', JSON.stringify(binderState));
    renderMainBinder();
  };

  window.clearBinder = function() {
    if (!confirm('Reset your binder? This clears all progress.')) return;
    binderState = {};
    localStorage.setItem('mia_binder', '{}');
    renderMainBinder();
  };

  /* ── Memory Match ─────────────────────────────────────────────────────── */
  let memoryCards = [], memoryFlipped = [], memoryMoves = 0, memoryPairs = 0, memoryLocked = false;

  window.startMemory = function() {
    const allPets = (getD().pets || []).filter(p => p.emoji);
    if (allPets.length < 8) return;
    const shuffledPool = [...allPets].sort(() => Math.random() - 0.5).slice(0, 8);
    const pairs = [...shuffledPool, ...shuffledPool].sort(() => Math.random() - 0.5);
    memoryCards = pairs;
    memoryFlipped = new Array(pairs.length).fill(false);
    memoryMoves = 0;
    memoryPairs = 0;
    memoryLocked = false;
    const movesEl = document.getElementById('memory-moves');
    const pairsEl = document.getElementById('memory-pairs');
    if (movesEl) movesEl.textContent = '0';
    if (pairsEl) pairsEl.textContent = '0';
    const grid = document.getElementById('memory-grid');
    if (!grid) return;
    grid.innerHTML = pairs.map((p, i) =>
      `<div class="memory-card" data-idx="${i}" onclick="window.flipCard(${i})">
        <div class="memory-card-inner">
          <div class="memory-card-front">🌸</div>
          <div class="memory-card-back">${p.emoji}</div>
        </div>
      </div>`
    ).join('');
  };

  window.flipCard = function(idx) {
    if (memoryLocked) return;
    const cards = document.querySelectorAll('#memory-grid .memory-card');
    const card = cards[idx];
    if (!card || memoryFlipped[idx] || card.classList.contains('matched')) return;
    card.classList.add('flipped');
    memoryFlipped[idx] = true;
    const flippedIdxs = [...memoryFlipped.entries()].filter(([,v]) => v).map(([i]) => i);
    const unmatched = flippedIdxs.filter(i => !cards[i]?.classList.contains('matched'));
    if (unmatched.length === 2) {
      memoryMoves++;
      const movesEl = document.getElementById('memory-moves');
      if (movesEl) movesEl.textContent = memoryMoves;
      memoryLocked = true;
      const [a, b] = unmatched;
      if (memoryCards[a].name === memoryCards[b].name) {
        cards[a].classList.add('matched');
        cards[b].classList.add('matched');
        memoryFlipped[a] = false;
        memoryFlipped[b] = false;
        memoryPairs++;
        const pairsEl = document.getElementById('memory-pairs');
        if (pairsEl) pairsEl.textContent = memoryPairs;
        memoryLocked = false;
        window.miaxp?.grant(5);
        if (memoryPairs === 8) {
          window.confetti && window.confetti(['🎉','🌸','✨','🐾']);
          window.showToast && window.showToast(`🧩 Memory cleared in ${memoryMoves} moves!`);
        }
      } else {
        setTimeout(() => {
          cards[a]?.classList.remove('flipped');
          cards[b]?.classList.remove('flipped');
          memoryFlipped[a] = false;
          memoryFlipped[b] = false;
          memoryLocked = false;
        }, 750);
      }
    }
  };

  /* ── Trivia ─────────────────────────────────────────────────────────────── */
  const TRIVIA_QS = [
    { q: 'What is the coin cap per command in Mia?', opts: ['500', '750', '1,000', '2,000'], ans: 2 },
    { q: 'On what day does the Black Market open?', opts: ['Friday', 'Saturday', 'Sunday', 'Monday'], ans: 2 },
    { q: 'How many OwO pets are in Mia?', opts: ['50', '62', '80', '90'], ans: 2 },
    { q: 'What is the bot prefix?', opts: ['!mia', 'mia', '/mia', '$mia'], ans: 1 },
    { q: 'Who founded /xxs peaking?', opts: ['MiaBot', 'DahGoose', 'QuackMaster', 'XxsAdmin'], ans: 1 },
    { q: 'How many live stock tickers does Mia have?', opts: ['4', '6', '8', '10'], ans: 2 },
    { q: 'What is the apex VIP tier called?', opts: ['VIP Emperor', 'Sakura Emperor', 'Pink Emperor', 'Gold Emperor'], ans: 1 },
    { q: 'What item unlocks mystery crates?', opts: ['Shadow Mask', 'Lucky Charm', 'Skeleton Key', 'Royal Essence'], ans: 2 },
    { q: 'What command simulates a 3v3 battle?', opts: ['mia fight', 'mia arena', 'mia battle', 'mia squad'], ans: 2 },
    { q: 'What fish type earns the most XP?', opts: ['Clownfish', 'Mythic Leviathan', 'Salmon', 'Tuna'], ans: 1 },
  ];
  let triviaIdx = 0, triviaScore = 0, triviaRunning = false;

  window.startTrivia = function() {
    triviaIdx = 0; triviaScore = 0; triviaRunning = true;
    const scoreEl = document.getElementById('trivia-score');
    const startBtn = document.getElementById('trivia-start-btn');
    if (scoreEl) scoreEl.textContent = '0';
    if (startBtn) startBtn.style.display = 'none';
    renderTriviaQ();
  };

  function renderTriviaQ() {
    const qEl = document.getElementById('trivia-question');
    const optsEl = document.getElementById('trivia-options');
    const startBtn = document.getElementById('trivia-start-btn');
    const qnumEl = document.getElementById('trivia-qnum');
    if (triviaIdx >= TRIVIA_QS.length) {
      if (qEl) qEl.textContent = `done! you scored ${triviaScore}/10 🎉`;
      if (optsEl) optsEl.innerHTML = '';
      if (startBtn) {
        startBtn.textContent = '🔄 Play Again';
        startBtn.style.display = '';
      }
      if (triviaScore === 10) window.miaAchievements?.unlock('trivia_king');
      window.miaxp?.grant(triviaScore * 5);
      triviaRunning = false;
      return;
    }
    const q = TRIVIA_QS[triviaIdx];
    if (qnumEl) qnumEl.textContent = triviaIdx + 1;
    if (qEl) qEl.textContent = q.q;
    if (optsEl) {
      optsEl.innerHTML = q.opts.map((o, i) =>
        `<button class="trivia-opt" type="button" onclick="window.answerTrivia(${i})">${o}</button>`
      ).join('');
    }
  }

  window.answerTrivia = function(idx) {
    if (!triviaRunning) return;
    const q = TRIVIA_QS[triviaIdx];
    const opts = document.querySelectorAll('#trivia-options .trivia-opt');
    opts.forEach(o => o.disabled = true);
    if (idx === q.ans) {
      opts[idx]?.classList.add('correct');
      triviaScore++;
      const scoreEl = document.getElementById('trivia-score');
      if (scoreEl) scoreEl.textContent = triviaScore;
    } else {
      opts[idx]?.classList.add('wrong');
      opts[q.ans]?.classList.add('correct');
    }
    triviaIdx++;
    setTimeout(renderTriviaQ, 1000);
  };
  window.triviaAnswer = window.answerTrivia;

  /* ── Speedrun ───────────────────────────────────────────────────────────── */
  let srRunning = false, srTimer = null, srScore = 0, srCombo = 1, srSecs = 60;

  window.startSpeedrun = function() {
    if (srRunning) return;
    srRunning = true; srScore = 0; srCombo = 1; srSecs = 60;
    const sEl = document.getElementById('sr-score');
    const cEl = document.getElementById('sr-combo');
    const tEl = document.getElementById('sr-timer');
    const iEl = document.getElementById('sr-idle');
    const bEl = document.getElementById('sr-start-btn');
    if (sEl) sEl.textContent = '0';
    if (cEl) cEl.textContent = 'x1';
    if (tEl) tEl.textContent = '60';
    if (iEl) iEl.style.display = 'none';
    if (bEl) bEl.disabled = true;
    const arena = document.getElementById('speedrun-arena');
    if (arena) arena.querySelectorAll('.speedrun-pet-target').forEach(e => e.remove());
    spawnSrPet();
    spawnSrPet();
    srTimer = setInterval(() => {
      srSecs--;
      if (tEl) tEl.textContent = srSecs;
      if (srSecs <= 0) endSpeedrun();
      else {
        spawnSrPet();
        if (Math.random() < 0.45) spawnSrPet();
      }
    }, 850);
  };

  function spawnSrPet() {
    const arena = document.getElementById('speedrun-arena');
    if (!arena || !srRunning) return;
    const pets = (getD().pets || []).filter(p => p.emoji);
    if (!pets.length) return;
    const p = pets[Math.floor(Math.random() * pets.length)];
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'speedrun-pet-target';
    el.textContent = p.emoji;
    el.title = p.name;
    const catchIt = (e) => {
      e.preventDefault();
      if (!el.parentNode) return;
      el.remove();
      srScore++;
      srCombo++;
      const sEl = document.getElementById('sr-score');
      const cEl = document.getElementById('sr-combo');
      if (sEl) sEl.textContent = srScore;
      if (cEl) cEl.textContent = `x${srCombo}`;
      window.miaxp?.grant(2);
    };
    el.addEventListener('click', catchIt);
    el.addEventListener('touchstart', catchIt, { passive: false });
    arena.appendChild(el);
    setTimeout(() => {
      if (el.parentNode) {
        el.remove();
        srCombo = 1;
        const cEl = document.getElementById('sr-combo');
        if (cEl) cEl.textContent = 'x1';
      }
    }, 2800);
  }

  function endSpeedrun() {
    clearInterval(srTimer);
    srRunning = false;
    const arena = document.getElementById('speedrun-arena');
    if (arena) arena.querySelectorAll('.speedrun-pet-target').forEach(e => e.remove());
    const bEl = document.getElementById('sr-start-btn');
    const iEl = document.getElementById('sr-idle');
    if (bEl) bEl.disabled = false;
    if (iEl) {
      iEl.textContent = `time's up! caught ${srScore} pets 🏆`;
      iEl.style.display = 'block';
    }
    if (srScore >= 50) window.miaAchievements?.unlock('speed_hunter');
    window.miaxp?.grant(srScore);
  }

  /* ── Fishing ────────────────────────────────────────────────────────────── */
  let fishingCast = false, fishCaught = 0;

  window.castFishing = function() {
    if (fishingCast) return;
    fishingCast = true;
    const btn = document.getElementById('fishing-cast-btn');
    const log = document.getElementById('fishing-log');
    const line = document.getElementById('fishing-line');
    const hook = document.getElementById('fishing-hook');
    if (btn) btn.disabled = true;
    if (log) log.textContent = 'line cast… waiting for a bite 🎣';
    if (line) {
      line.style.display = 'block';
      line.style.cssText = 'display:block;position:absolute;top:0;left:50%;width:2px;height:85px;background:rgba(244,114,182,0.7);transform:translateX(-50%);transition:height 0.35s;';
    }
    if (hook) {
      hook.style.display = 'block';
      hook.textContent = '🪝';
      hook.style.cssText = 'display:block;position:absolute;top:82px;left:50%;transform:translateX(-50%);font-size:1.6rem;animation:map-pulse 1s ease-in-out infinite;';
    }
    const waitTime = 1100 + Math.random() * 1400;
    setTimeout(() => {
      const fish = getD().fish || [];
      const caught = fish.length ? fish[Math.floor(Math.random() * fish.length)] : { name: 'Mystery Fish', emoji: '🐟', rarity: 'Common' };
      if (hook) hook.textContent = caught.emoji || '🐟';
      if (log) log.innerHTML = `✨ caught <strong>${caught.emoji || '🐟'} ${caught.name}</strong>! <span style="color:var(--pink)">(${caught.rarity || 'Common'})</span>`;
      const tray = document.getElementById('fishing-catch-tray');
      if (tray) {
        const item = document.createElement('div');
        item.className = 'fishing-catch-item';
        item.textContent = `${caught.emoji || '🐟'} ${caught.name}`;
        tray.prepend(item);
      }
      fishCaught++;
      window.miaxp?.grant(8);
      if (fishCaught >= 5) window.miaAchievements?.unlock('fish_master');
      setTimeout(() => {
        if (line) line.style.display = 'none';
        if (hook) hook.style.display = 'none';
        fishingCast = false;
        if (btn) btn.disabled = false;
      }, 650);
    }, waitTime);
  };

  /* ── Probability Calculator ─────────────────────────────────────────────── */
  window.calcProb = function() {
    const rarityEl = document.getElementById('prob-rarity');
    const vipEl = document.getElementById('prob-vip');
    const results = document.getElementById('prob-results');
    if (!rarityEl || !results) return;
    const baseRate = parseFloat(rarityEl.value);
    const vipMult = parseFloat(vipEl?.value || 1);
    const rate = Math.min(0.99, baseRate * vipMult);
    const avg = Math.ceil(1 / rate);
    const p50 = Math.ceil(Math.log(0.5) / Math.log(1 - rate));
    const p90 = Math.ceil(Math.log(0.1) / Math.log(1 - rate));
    results.classList.add('show');
    results.innerHTML = `
      <strong>effective rate:</strong> ${(rate * 100).toFixed(2)}%<br>
      <strong>average hunts needed:</strong> ~${avg.toLocaleString()}<br>
      <strong>50% chance by:</strong> ${p50.toLocaleString()} hunts<br>
      <strong>90% chance by:</strong> ${p90.toLocaleString()} hunts<br>
      <strong>vip multiplier:</strong> ${vipMult}×
    `;
  };
  document.getElementById('prob-rarity')?.addEventListener('change', () => window.calcProb());
  document.getElementById('prob-vip')?.addEventListener('change', () => window.calcProb());

  /* ── Tier List (Desktop Drag & Drop + Mobile Tap-to-Rank) ───────────────── */
  let selectedTierPetEl = null;

  window.resetTierList = function() {
    selectedTierPetEl = null;
    initTierListPanel();
  };

  function initTierListPanel() {
    const tiers = document.getElementById('tierlist-tiers');
    const pool = document.getElementById('tierlist-pool');
    const info = document.querySelector('.tierlist-info');
    if (!tiers || !pool) return;
    if (info) info.textContent = 'drag pets into tiers — or tap a pet then tap a tier row (S / A / B / C / D) on mobile ↓';
    const tierLabels = ['S', 'A', 'B', 'C', 'D'];
    const tierColors = { S: 's', A: 'a', B: 'b', C: 'c', D: 'd' };
    tiers.innerHTML = tierLabels.map(t =>
      `<div class="tierlist-tier" id="tier-${t}" data-tier="${t}">
        <div class="tierlist-tier-label ${tierColors[t]}">${t}</div>
        <div class="tierlist-tier-slot" data-tier="${t}"></div>
      </div>`
    ).join('');
    const pets = (getD().pets || []).filter(p => p.emoji).slice(0, 24);
    pool.innerHTML = pets.map(p =>
      `<div class="tierlist-pet" draggable="true" data-name="${p.name}" title="${p.name}">${p.emoji}</div>`
    ).join('');

    function setupInteractions() {
      document.querySelectorAll('.tierlist-pet').forEach(pet => {
        pet.ondragstart = e => e.dataTransfer.setData('text/plain', pet.dataset.name);
        pet.onclick = (e) => {
          e.stopPropagation();
          if (selectedTierPetEl === pet) {
            pet.classList.remove('selected-tier-pet');
            selectedTierPetEl = null;
          } else {
            document.querySelectorAll('.tierlist-pet.selected-tier-pet').forEach(el => el.classList.remove('selected-tier-pet'));
            selectedTierPetEl = pet;
            pet.classList.add('selected-tier-pet');
          }
        };
      });

      document.querySelectorAll('.tierlist-tier').forEach(row => {
        const slot = row.querySelector('.tierlist-tier-slot');
        row.ondragover = e => e.preventDefault();
        row.ondrop = e => {
          e.preventDefault();
          const name = e.dataTransfer.getData('text/plain');
          const el = document.querySelector(`.tierlist-pet[data-name="${name}"]`);
          if (el && slot) { slot.appendChild(el); window.miaxp?.grant(1); }
        };
        row.onclick = () => {
          if (selectedTierPetEl && slot) {
            slot.appendChild(selectedTierPetEl);
            selectedTierPetEl.classList.remove('selected-tier-pet');
            selectedTierPetEl = null;
            window.miaxp?.grant(1);
          }
        };
      });

      pool.ondragover = e => e.preventDefault();
      pool.ondrop = e => {
        e.preventDefault();
        const name = e.dataTransfer.getData('text/plain');
        const el = document.querySelector(`.tierlist-pet[data-name="${name}"]`);
        if (el) pool.appendChild(el);
      };
      pool.onclick = () => {
        if (selectedTierPetEl) {
          pool.appendChild(selectedTierPetEl);
          selectedTierPetEl.classList.remove('selected-tier-pet');
          selectedTierPetEl = null;
        }
      };
    }
    setupInteractions();
  }

  /* ── Minigame Tab Switcher ─────────────────────────────────────────────── */
  document.querySelectorAll('.mg-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mg-tab').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.mg-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      const panelId = btn.dataset.panel;
      const target = document.getElementById(panelId);
      if (target) target.classList.add('active');
      if (panelId === 'binder-panel') renderMainBinder();
      if (panelId === 'memory-panel' && !document.querySelector('#memory-grid .memory-card')) window.startMemory();
      if (panelId === 'tierlist-panel' && !document.querySelector('#tierlist-tiers .tierlist-tier')) initTierListPanel();
      if (panelId === 'prob-panel') window.calcProb();
    });
  });

  // Auto-init minigames on load so every tab is ready immediately
  setTimeout(() => {
    renderMainBinder();
    window.startMemory();
    initTierListPanel();
    window.calcProb();
  }, 150);

  /* ── Badge Generator ────────────────────────────────────────────────────── */
  function buildBadgeMarkdown() {
    const name = document.getElementById('badge-username')?.value || 'your name';
    const title = document.getElementById('badge-title')?.value || 'Mia Explorer';
    const pet = document.getElementById('badge-pet-emoji')?.value || '[PET]';
    const vip = document.getElementById('badge-vip')?.value || '';
    return {
      name, title, pet, vip,
      md: `**${pet} ${name}** — *${title}*${vip ? ` · ${vip}` : ''}\n> /xxs peaking · powered by Mia`
    };
  }

  function updateBadgePreview() {
    const { name, title, pet, vip, md } = buildBadgeMarkdown();
    if (document.getElementById('bc-name')) document.getElementById('bc-name').textContent = name;
    if (document.getElementById('bc-title')) document.getElementById('bc-title').textContent = title;
    if (document.getElementById('bc-pet')) document.getElementById('bc-pet').textContent = pet;
    const vipEl = document.getElementById('bc-vip');
    if (vipEl) { vipEl.textContent = vip; vipEl.style.display = vip ? '' : 'none'; }
    const mdEl = document.getElementById('badge-md-preview');
    if (mdEl) mdEl.textContent = md.replace(/\n/g, '  //  ');
  }

  window.generateBadge = function() {
    updateBadgePreview();
    window.miaxp?.grant(10);
  };

  window.copyBadge = function() {
    const { md } = buildBadgeMarkdown();
    navigator.clipboard?.writeText(md).then(() => window.showToast && window.showToast('Badge markdown copied to clipboard.'));
  };

  ['badge-username','badge-title','badge-pet-emoji','badge-vip'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', updateBadgePreview);
      el.addEventListener('change', updateBadgePreview);
    }
  });

  /* ── Boost Bar (cosmetic) ───────────────────────────────────────────────── */
  function initBoostBar() {
    const fill = document.getElementById('boost-bar-fill');
    const count = document.getElementById('boost-count');
    if (!fill) return;
    const boosts = Math.floor(Math.random() * 8) + 4;
    const pct = Math.min(100, (boosts / 14) * 100);
    setTimeout(() => { fill.style.width = pct + '%'; }, 500);
    if (count) count.textContent = `${boosts} boosts`;
  }
  initBoostBar();

  /* ── A11y Controls ──────────────────────────────────────────────────────── */
  window.toggleA11y = function(type) {
    const btn = document.getElementById(`a11y-${type}`);
    const isOn = btn?.classList.toggle('on');
    if (btn) btn.textContent = isOn ? 'On' : 'Off';
    if (type === 'contrast') document.body.classList.toggle('high-contrast', isOn);
    if (type === 'motion') document.body.classList.toggle('reduce-motion', isOn);
    if (type === 'dyslexia') document.body.style.fontFamily = isOn ? 'Arial, sans-serif' : '';
  };

  let fontScale = 100;
  window.a11yFontSize = function(dir) {
    fontScale = Math.max(80, Math.min(140, fontScale + dir * 10));
    document.documentElement.style.fontSize = fontScale + '%';
  };

  /* ── World Map Mobile Tap Support + Stat Card sync ─────────────────────── */
  document.querySelectorAll('.map-zone').forEach(zone => {
    zone.addEventListener('click', (e) => {
      e.stopPropagation();
      const wasActive = zone.classList.contains('map-zone-active');
      document.querySelectorAll('.map-zone.map-zone-active').forEach(z => z.classList.remove('map-zone-active'));
      document.querySelectorAll('.map-stat-card.map-stat-active').forEach(c => c.classList.remove('map-stat-active'));
      if (!wasActive) {
        zone.classList.add('map-zone-active');
        const zoneKey = zone.dataset.zone;
        document.querySelector(`.map-stat-card[data-zone="${zoneKey}"]`)?.classList.add('map-stat-active');
      }
    });
  });

  /* Stat cards also highlight their map dot when clicked */
  document.querySelectorAll('.map-stat-card').forEach(card => {
    card.addEventListener('click', () => {
      const wasActive = card.classList.contains('map-stat-active');
      document.querySelectorAll('.map-zone.map-zone-active').forEach(z => z.classList.remove('map-zone-active'));
      document.querySelectorAll('.map-stat-card.map-stat-active').forEach(c => c.classList.remove('map-stat-active'));
      if (!wasActive) {
        card.classList.add('map-stat-active');
        const zoneKey = card.dataset.zone;
        document.querySelector(`.map-zone[data-zone="${zoneKey}"]`)?.classList.add('map-zone-active');
      }
    });
  });

  /* ── Memory Card & Tier List Select CSS injection ───────────────────────── */
  const memStyle = document.createElement('style');
  memStyle.textContent = `
    .memory-grid { display: grid; grid-template-columns: repeat(4,1fr); gap:10px; max-width:420px; margin:0 auto; }
    .memory-card { aspect-ratio:1; cursor:pointer; perspective:600px; }
    .memory-card-inner { width:100%;height:100%;position:relative;transform-style:preserve-3d;transition:transform 0.4s; }
    .memory-card.flipped .memory-card-inner, .memory-card.matched .memory-card-inner { transform: rotateY(180deg); }
    .memory-card-front, .memory-card-back { position:absolute;inset:0;backface-visibility:hidden;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:1.8rem;border:1px solid var(--line); }
    .memory-card-front { background:var(--bg-hover); }
    .memory-card-back { background:var(--bg-card);transform:rotateY(180deg); }
    .memory-card.matched .memory-card-back { border-color:var(--pink);box-shadow:0 0 10px var(--pink-glow); }
    .memory-header { display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;flex-wrap:wrap;gap:8px; }
    .memory-stat { font-family:var(--mono);font-size:0.78rem;color:var(--fg-muted);margin-right:12px; }
    .binder-slot { background:var(--bg-hover);border:1px solid var(--line);border-radius:8px;padding:10px 8px;text-align:center;cursor:pointer;transition:all 0.15s; }
    .binder-slot:hover { border-color:var(--pink); }
    .binder-slot.owned { border-color:var(--pink);background:rgba(244,114,182,0.08); }
    .binder-emoji { font-size:1.6rem;margin-bottom:4px; }
    .binder-name { font-size:0.6rem;color:var(--fg-muted);line-height:1.2; }
    .binder-check { color:var(--pink);font-size:0.8rem;font-weight:700;margin-top:2px; }
    .tierlist-pet.selected-tier-pet { outline: 2px solid var(--pink); background: rgba(244,114,182,0.2); transform: scale(1.15); border-radius: 6px; }
    .map-zone.map-zone-active .map-zone-label { display: block !important; }
    .high-contrast { filter: contrast(1.3) brightness(1.1); }
    .reduce-motion * { animation: none !important; transition: none !important; }
  `;
  document.head.appendChild(memStyle);

})();
