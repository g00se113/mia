/* ═══════════════════════════════════════════════════════════════════════════
   ALL 19 MISSING FEATURES — JavaScript
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const D = window.MIA_DATA || { pets:[], commands:[], fish:[] };
  const $ = s => document.querySelector(s);
  const $$ = s => document.querySelectorAll(s);
  const rand = (a,b) => Math.random()*(b-a)+a;
  const randInt = (a,b) => Math.floor(rand(a,b+1));
  const pick = arr => arr[Math.floor(Math.random()*arr.length)];

  /* ══════════════════════════════════════════════════════════════
     1. CHAPTER MARKERS — side progress dots
  ══════════════════════════════════════════════════════════════ */
  const CHAPTERS = [
    { id:'top',       label:'Hero' },
    { id:'overview',  label:'Overview' },
    { id:'live-db',   label:'Live DB' },
    { id:'grimoire',  label:'Commands' },
    { id:'bestiary',  label:'Bestiary' },
    { id:'fairplay',  label:'Rates & VIP' },
    { id:'changelog', label:'Changelog' },
    { id:'minigames', label:'Minigames' },
    { id:'dm-thread', label:'DM Thread' },
    { id:'lore',      label:'Lore' },
    { id:'worldmap',  label:'World Map' },
    { id:'chaos-lab', label:'Chaos Lab' },
    { id:'badge-gen', label:'Badge Gen' },
    { id:'faq',       label:'FAQ' },
    { id:'qr-codes',  label:'QR Codes' },
  ];

  function initChapterMarkers() {
    const existing = document.getElementById('chapter-markers');
    if (existing) return;
    const nav = document.createElement('nav');
    nav.id = 'chapter-markers';
    nav.setAttribute('aria-label', 'Page sections');
    CHAPTERS.forEach(ch => {
      const dot = document.createElement('div');
      dot.className = 'chapter-dot';
      dot.dataset.target = ch.id;
      dot.innerHTML = `<span class="chapter-tip">${ch.label}</span>`;
      dot.addEventListener('click', () => {
        const el = document.getElementById(ch.id);
        if (el) el.scrollIntoView({ behavior:'smooth' });
      });
      nav.appendChild(dot);
    });
    document.body.appendChild(nav);

    const dots = nav.querySelectorAll('.chapter-dot');
    const updateActiveDot = () => {
      const y = window.scrollY + window.innerHeight * 0.35;
      let activeId = CHAPTERS[0].id;
      for (const ch of CHAPTERS) {
        const el = document.getElementById(ch.id);
        if (el && y >= el.offsetTop) activeId = ch.id;
      }
      dots.forEach(d => d.classList.toggle('active', d.dataset.target === activeId));
    };
    window.addEventListener('scroll', updateActiveDot, { passive: true });
    updateActiveDot();
  }
  setTimeout(initChapterMarkers, 200);

  /* ══════════════════════════════════════════════════════════════
     2. HAPTIC FEEDBACK
  ══════════════════════════════════════════════════════════════ */
  document.addEventListener('click', e => {
    if (!navigator.vibrate) return;
    const btn = e.target.closest('button, .btn, .feat-card, .cmd-card, .cat-card');
    if (!btn) return;
    if (btn.id === 'gacha-pull-btn') {
      navigator.vibrate([50, 30, 100]);
    } else if (btn.classList.contains('btn-primary')) {
      navigator.vibrate(20);
    } else {
      navigator.vibrate(10);
    }
  }, { passive: true });

  /* ══════════════════════════════════════════════════════════════
     3. THREAD AUTO-ARCHIVE NOTICE
  ══════════════════════════════════════════════════════════════ */
  let archiveTimer;
  function resetArchiveTimer() {
    clearTimeout(archiveTimer);
    const existing = $('.dc-archive-notice');
    if (existing) existing.remove();
    archiveTimer = setTimeout(() => {
      const dcBody = $('.dc-body');
      if (!dcBody) return;
      const notice = document.createElement('div');
      notice.className = 'dc-archive-notice';
      notice.innerHTML = `<span class="dc-archive-icon">📁</span><span>This thread will be archived in 24 hours due to inactivity.</span>`;
      dcBody.after(notice);
      setTimeout(() => notice.remove(), 6000);
    }, 5000);
  }
  document.querySelectorAll('.dc-tab').forEach(tab => tab.addEventListener('click', resetArchiveTimer));

  /* ══════════════════════════════════════════════════════════════
     4. SQUAD HISTORY LOG
  ══════════════════════════════════════════════════════════════ */
  let squadHistory = JSON.parse(localStorage.getItem('mia_squad_history') || '[]');

  function saveSquadHistory(squad) {
    if (!squad || !squad.length) return;
    const entry = {
      pets: squad.map(p => p.icon || p.emoji || '🐾'),
      names: squad.map(p => p.name),
      hp:  squad.reduce((s,p) => s+(p.hp||0), 0),
      atk: squad.reduce((s,p) => s+(p.atk||0), 0),
      ts: Date.now()
    };
    squadHistory.unshift(entry);
    squadHistory = squadHistory.slice(0, 5);
    localStorage.setItem('mia_squad_history', JSON.stringify(squadHistory));
    renderSquadHistory();
  }

  function renderSquadHistory() {
    const container = document.getElementById('squad-history');
    if (!container) return;
    squadHistory = JSON.parse(localStorage.getItem('mia_squad_history') || '[]');
    if (!squadHistory.length) {
      container.innerHTML = '<div class="squad-history-label">no history yet — build a squad below &amp; click simulate!</div>';
      return;
    }
    container.innerHTML = `<div class="squad-history-label">🕓 recent squads (click to reload)</div>` +
      squadHistory.map((entry, i) =>
        `<div class="squad-history-entry" data-idx="${i}" style="cursor:pointer;" title="Click to reload ${entry.names.join(', ')}">
          <span class="squad-history-pets">${entry.pets.join(' ')}</span>
          <span class="squad-history-stats">HP ${entry.hp} · ATK ${entry.atk}</span>
        </div>`
      ).join('');
    container.querySelectorAll('.squad-history-entry').forEach(el => {
      el.addEventListener('click', () => {
        const idx = parseInt(el.dataset.idx, 10);
        const entry = squadHistory[idx];
        if (!entry) return;
        window.loadSquadByNames && window.loadSquadByNames(entry.names);
        window.showToast && window.showToast(`Loaded squad: ${entry.names.join(', ')} 🐾`);
      });
    });
  }

  // Hook into existing squad battle button
  setTimeout(() => {
    const squadBtn = document.getElementById('squad-battle-btn');
    if (squadBtn) {
      squadBtn.addEventListener('click', () => {
        const slots = document.querySelectorAll('#squad-slots .squad-slot.filled');
        const pets = [];
        slots.forEach(slot => {
          const name = slot.dataset.petName;
          if (name) {
            const pet = (D.pets || []).find(p => p.name === name);
            if (pet) pets.push(pet);
          }
        });
        if (pets.length > 0) saveSquadHistory(pets);
      });
    }
    renderSquadHistory();
  }, 400);

  /* ══════════════════════════════════════════════════════════════
     5. COIN FLIP MINI-GAME
  ══════════════════════════════════════════════════════════════ */
  let cfWins = 0, cfTotal = 0, cfFlipping = false;

  window.flipCoin = function(choice) {
    if (cfFlipping) return;
    cfFlipping = true;
    const coin = document.getElementById('cf-coin');
    const result = document.getElementById('cf-result');
    const streak = document.getElementById('cf-streak');
    if (!coin) return;

    coin.classList.remove('flip-heads','flip-tails');
    coin.classList.add('spinning');
    if (result) result.textContent = 'flipping…';

    setTimeout(() => {
      const outcome = Math.random() < 0.5 ? 'heads' : 'tails';
      coin.classList.remove('spinning');
      coin.classList.add('flip-' + outcome);
      cfTotal++;
      if (outcome === choice) {
        cfWins++;
        window.miaWallet?.add(50);
        if (result) result.innerHTML = `<span style="color:var(--pink)">✓ ${outcome.toUpperCase()}! +50 🪙</span>`;
        window.miaxp?.grant(5);
        navigator.vibrate && navigator.vibrate([40,20,60]);
      } else {
        window.miaWallet?.add(-25);
        if (result) result.innerHTML = `<span style="color:var(--fg-muted)">✗ ${outcome.toUpperCase()} — (-25 🪙)</span>`;
        navigator.vibrate && navigator.vibrate(80);
      }
      if (streak) streak.textContent = `${cfWins}W / ${cfTotal - cfWins}L (${cfTotal} flips) · Wallet: ${(window.miaWallet?.get() || 1000).toLocaleString()} 🪙`;
      cfFlipping = false;
    }, 1100);
  };

  /* ══════════════════════════════════════════════════════════════
     6. MYSTERY BOX REVEAL
  ══════════════════════════════════════════════════════════════ */
  const MYSTERY_ITEMS = [
    { name:'Skeleton Key (+300 🪙)', emoji:'🗝️', rarity:'Mythic', coins:300 },
    { name:'Shadow Mask (+200 🪙)', emoji:'🎭', rarity:'Legendary', coins:200 },
    { name:'Lucky Charm (+120 🪙)', emoji:'🍀', rarity:'Rare', coins:120 },
    { name:'Mystery Crate (+80 🪙)', emoji:'📦', rarity:'Common', coins:80 },
    { name:'Royal Essence (+180 🪙)', emoji:'✨', rarity:'Epic', coins:180 },
    { name:'Rob Shield (+100 🪙)', emoji:'🛡️', rarity:'Uncommon', coins:100 },
    { name:'Energy Drink (+75 🪙)', emoji:'⚡', rarity:'Common', coins:75 },
    { name:'Sakura Espresso (+140 🪙)', emoji:'☕', rarity:'Rare', coins:140 },
    { name:'Golden Ticket (+250 🪙)', emoji:'🎫', rarity:'Legendary', coins:250 },
    { name:'Coin Bag (+150 🪙)', emoji:'💰', rarity:'Common', coins:150 },
  ];

  window.openMysteryBox = function() {
    const lastOpen = localStorage.getItem('mia_mystery_last');
    const now = Date.now();
    const cooldown = 24 * 60 * 60 * 1000;

    const crate = document.getElementById('mystery-crate');
    const revealEl = document.getElementById('mystery-reveal');
    const cooldownEl = document.getElementById('mystery-cooldown');

    if (lastOpen && (now - parseInt(lastOpen)) < cooldown) {
      const remaining = cooldown - (now - parseInt(lastOpen));
      const h = Math.floor(remaining / 3600000);
      const m = Math.floor((remaining % 3600000) / 60000);
      if (cooldownEl) cooldownEl.textContent = `next box in ${h}h ${m}m`;
      if (revealEl) revealEl.textContent = '🔒 already opened today!';
      return;
    }

    if (crate) crate.classList.add('open');
    localStorage.setItem('mia_mystery_last', String(now));

    setTimeout(() => {
      const item = pick(MYSTERY_ITEMS);
      window.miaWallet?.add(item.coins || 100);
      if (revealEl) revealEl.innerHTML = `${item.emoji} <strong>${item.name}</strong> <span style="color:var(--pink);font-size:0.72rem">(${item.rarity})</span>`;
      if (cooldownEl) cooldownEl.textContent = 'next box in 24h';
      window.miaxp?.grant(20);
      window.confetti && window.confetti(['✨','🎉','🎊','💫']);
      navigator.vibrate && navigator.vibrate([50,30,100,30,150]);
    }, 900);
  };

  // Check if already opened today
  setTimeout(() => {
    const lastOpen = localStorage.getItem('mia_mystery_last');
    if (lastOpen) {
      const remaining = (24*60*60*1000) - (Date.now() - parseInt(lastOpen));
      if (remaining > 0) {
        const h = Math.floor(remaining / 3600000);
        const m = Math.floor((remaining % 3600000) / 60000);
        const cd = document.getElementById('mystery-cooldown');
        if (cd) cd.textContent = `next box in ${h}h ${m}m`;
      }
    }
  }, 500);

  /* ══════════════════════════════════════════════════════════════
     7. PET STAT RADAR CHART
  ══════════════════════════════════════════════════════════════ */
  window.openRadarChart = function(petName) {
    const pet = (D.pets || []).find(p => p.name === petName);
    if (!pet) return;
    const modal = document.getElementById('radar-modal');
    if (!modal) return;
    modal.classList.add('open');

    const nameEl = document.getElementById('radar-pet-name');
    if (nameEl) nameEl.textContent = `${pet.icon || pet.emoji || '🐾'} ${pet.name}`;

    const rLow = (pet.rarity || 'common').toLowerCase();
    const rarityMult = { mythic:1, fabled:0.9, legendary:0.8, epic:0.65, rare:0.5, uncommon:0.38, common:0.25, unobtainable:1 };
    const mult = rarityMult[rLow] || 0.35;
    let seed = (pet.name || 'pet').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    const sRand = (min, max) => {
      seed = (seed * 9301 + 49297) % 233280;
      return min + (seed / 233280) * (max - min);
    };

    const stats = {
      HP:   Math.min(100, Math.max(12, Math.round((pet.hp  || 50) / 5.5))),
      ATK:  Math.min(100, Math.max(12, Math.round((pet.atk || 30) / 2.2))),
      DEF:  Math.min(100, Math.max(12, Math.round((pet.def || 20) / 1.6))),
      SPD:  Math.min(100, Math.max(15, Math.round(sRand(45, 98) * mult))),
      LUCK: Math.min(100, Math.max(15, Math.round(sRand(40, 99) * mult))),
      AURA: Math.min(100, Math.max(18, Math.round(sRand(50, 100) * mult))),
    };

    drawRadar(stats, rLow);

    const statsRow = document.getElementById('radar-stats-row');
    if (statsRow) {
      statsRow.innerHTML = Object.entries(stats).map(([k,v]) =>
        `<span>${k}: <strong style="color:var(--pink)">${v}</strong></span>`
      ).join('');
    }
  };

  function drawRadar(stats, rLow) {
    const svg = document.getElementById('radar-svg');
    if (!svg) return;
    const keys = Object.keys(stats);
    const vals = Object.values(stats);
    const n = keys.length;
    const cx = 120, cy = 120, r = 86;
    const colorMap = { mythic:'#f472b6', fabled:'#a855f7', legendary:'#f59e0b', epic:'#8b5cf6', rare:'#60a5fa', uncommon:'#34d399', common:'#9ca3af', unobtainable:'#f87171' };
    const color = colorMap[rLow] || '#f472b6';

    const pts = vals.map((v, i) => {
      const angle = (Math.PI * 2 * i / n) - Math.PI / 2;
      const dist = (v / 100) * r;
      return [cx + dist * Math.cos(angle), cy + dist * Math.sin(angle)];
    });

    const rings = [0.25, 0.5, 0.75, 1].map(scale => {
      const rpts = Array.from({length:n}, (_,i) => {
        const angle = (Math.PI*2*i/n) - Math.PI/2;
        return [cx + scale*r*Math.cos(angle), cy + scale*r*Math.sin(angle)];
      });
      return `<polygon points="${rpts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>`;
    }).join('');

    const axes = Array.from({length:n}, (_,i) => {
      const angle = (Math.PI*2*i/n) - Math.PI/2;
      const lx = cx + r * Math.cos(angle), ly = cy + r * Math.sin(angle);
      const tx = cx + (r+18) * Math.cos(angle), ty = cy + (r+18) * Math.sin(angle);
      return `<line x1="${cx}" y1="${cy}" x2="${lx}" y2="${ly}" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
              <text x="${tx}" y="${ty}" text-anchor="middle" dominant-baseline="middle" fill="rgba(255,255,255,0.65)" font-size="9" font-family="JetBrains Mono">${keys[i]}</text>`;
    }).join('');

    const poly = `<polygon points="${pts.map(p=>p.join(',')).join(' ')}" fill="${color}35" stroke="${color}" stroke-width="2"/>`;
    const dots = pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${color}" />`).join('');

    svg.innerHTML = rings + axes + poly + dots;
  }

  /* ══════════════════════════════════════════════════════════════
     8. FOIL PROBABILITY BAR
  ══════════════════════════════════════════════════════════════ */
  const RARITY_RATES = [
    { name:'Mythic',   rate:0.01, color:'#f472b6' },
    { name:'Fabled',   rate:0.02, color:'#e879f9' },
    { name:'Legendary',rate:0.05, color:'#c084fc' },
    { name:'Epic',     rate:0.08, color:'#9c62fa' },
    { name:'Rare',     rate:0.14, color:'#818cf8' },
    { name:'Uncommon', rate:0.20, color:'#717191' },
    { name:'Common',   rate:0.50, color:'#52526b' },
  ];

  function initFoilBars() {
    const wrap = document.getElementById('foil-bar-wrap');
    if (!wrap || wrap.dataset.init) return;
    wrap.dataset.init = '1';
    const max = Math.max(...RARITY_RATES.map(r => r.rate));
    wrap.innerHTML = RARITY_RATES.map(r => {
      const pct = (r.rate / max * 100).toFixed(0);
      return `<div class="foil-bar-row">
        <span class="foil-bar-label">${r.name}</span>
        <div class="foil-bar-track">
          <div class="foil-bar-fill" data-pct="${pct}" style="width:0%;background:${r.color}30;border-right:2px solid ${r.color};"></div>
          <div class="foil-pointer" style="left:0%;background:${r.color};"></div>
        </div>
        <span class="foil-bar-pct">${(r.rate*100).toFixed(1)}%</span>
      </div>`;
    }).join('');
    setTimeout(() => {
      wrap.querySelectorAll('.foil-bar-fill').forEach(bar => {
        bar.style.width = bar.dataset.pct + '%';
        const pointer = bar.nextElementSibling;
        if (pointer) pointer.style.left = bar.dataset.pct + '%';
      });
    }, 100);
  }

  /* ══════════════════════════════════════════════════════════════
     9. SHAREABLE PET CARD (canvas PNG download)
  ══════════════════════════════════════════════════════════════ */
  window.openShareCard = function(petName) {
    const pet = (D.pets||[]).find(p=>p.name===petName);
    if (!pet) return;
    const modal = document.getElementById('share-modal');
    if (!modal) return;
    modal.classList.add('open');
    const ico = pet.icon || pet.emoji || '🐾';
    document.getElementById('share-card-title').textContent = `${ico} ${pet.name}`;

    const canvas = document.getElementById('share-canvas');
    if (!canvas) return;
    canvas.width = 360; canvas.height = 200;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0,0,360,200);
    bg.addColorStop(0, '#1a0f2e');
    bg.addColorStop(1, '#09080f');
    ctx.fillStyle = bg;
    ctx.fillRect(0,0,360,200);

    const rLow = (pet.rarity || 'common').toLowerCase();
    const rarityColors = { mythic:'#f472b6', fabled:'#a855f7', legendary:'#f59e0b', epic:'#8b5cf6', rare:'#60a5fa', uncommon:'#34d399', common:'#6b7280', unobtainable:'#f87171' };
    const col = rarityColors[rLow] || '#f472b6';
    ctx.strokeStyle = col;
    ctx.lineWidth = 3;
    ctx.shadowColor = col;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(3,3,354,194,12) : ctx.rect(3,3,354,194);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.font = '60px serif';
    ctx.textAlign = 'center';
    ctx.fillText(ico, 180, 84);

    ctx.font = 'bold 20px Inter, Arial';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(pet.name, 180, 122);

    ctx.font = 'bold 12px JetBrains Mono, monospace';
    ctx.fillStyle = col;
    ctx.fillText((pet.rarity || 'COMMON').toUpperCase(), 180, 142);

    ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillText(`HP ${pet.hp||'?'}  ·  ATK ${pet.atk||'?'}  ·  DEF ${pet.def||'?'}`, 180, 162);

    ctx.font = '10px Inter, Arial';
    ctx.fillStyle = 'rgba(244,114,182,0.55)';
    ctx.fillText('୨ৎ mia · /xxs peaking · discord.gg/xxs', 180, 184);
  };

  window.downloadShareCard = function() {
    const canvas = document.getElementById('share-canvas');
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = 'mia-pet-card.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
    window.miaxp?.grant(10);
  };

  window.copyShareCard = function() {
    const canvas = document.getElementById('share-canvas');
    if (!canvas) return;
    canvas.toBlob(blob => {
      if (navigator.clipboard && window.ClipboardItem) {
        navigator.clipboard.write([new ClipboardItem({'image/png': blob})]).then(() => {
          window.showToast && window.showToast('📋 Pet card image copied to clipboard!');
        }).catch(() => {
          window.downloadShareCard();
        });
      } else {
        window.downloadShareCard();
      }
    });
  };

  /* ══════════════════════════════════════════════════════════════
     10. COOLDOWN TIMER CALCULATOR
  ══════════════════════════════════════════════════════════════ */
  const COOLDOWNS = {
    'mia hunt':     { base: 30 },
    'chia hunt':    { base: 30 },
    'mia battle':    { base: 45 },
    'mia fish':      { base: 45 },
    'mia trivia':    { base: 180 },
    'mia feed/play': { base: 300 },
    'mia crime':     { base: 600 },
    'mia expedition':{ base: 600 },
    'mia investigate':{ base: 600 },
    'mia sue':       { base: 600 },
    'mia work':      { base: 900 },
    'mia rob':       { base: 900 },
    'mia boss':      { base: 900 },
    'mia daily':     { base: 86400 },
  };
  const VIP_MULT = { 'None': 1, 'VIP': 0.8, 'Premium': 0.65, 'Sakura Emperor': 0.5 };

  let cdInterval = null, cdRemaining = 0, cdTotal = 0;

  window.startCooldown = function() {
    const cmdSel = document.getElementById('cd-command');
    const vipSel = document.getElementById('cd-vip');
    if (!cmdSel || !vipSel) return;

    const cmdKey = cmdSel.value;
    const vipKey = vipSel.value;
    const base = COOLDOWNS[cmdKey]?.base || 60;
    const mult = VIP_MULT[vipKey] || 1;
    cdTotal = Math.round(base * mult);
    cdRemaining = cdTotal;

    clearInterval(cdInterval);
    updateCooldownDisplay();

    cdInterval = setInterval(() => {
      cdRemaining--;
      updateCooldownDisplay();
      if (cdRemaining <= 0) {
        clearInterval(cdInterval);
        const display = document.getElementById('cd-display');
        if (display) display.innerHTML = `<span style="color:#22c55e">✓ Ready!</span>`;
        const fill = document.getElementById('cd-progress-fill');
        if (fill) fill.style.width = '0%';
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          new Notification('Mia cooldown done! 🌸', { body: `${cmdKey} is ready to use.` });
        }
        navigator.vibrate && navigator.vibrate([100,50,100]);
      }
    }, 1000);
  };

  function updateCooldownDisplay() {
    const display = document.getElementById('cd-display');
    const fill = document.getElementById('cd-progress-fill');
    if (display) {
      const m = Math.floor(cdRemaining / 60);
      const s = cdRemaining % 60;
      display.textContent = m > 0 ? `${m}m ${s.toString().padStart(2,'0')}s` : `${s}s`;
    }
    if (fill) {
      const pct = cdTotal > 0 ? ((cdTotal - cdRemaining) / cdTotal) * 100 : 0;
      fill.style.width = pct + '%';
    }
  }

  window.requestCdNotif = function() {
    if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
      Notification.requestPermission().then(p => {
        if (p === 'granted') window.showToast && window.showToast('🔔 Browser notifications enabled!');
      });
    }
  };

  /* ══════════════════════════════════════════════════════════════
     11. QR CODE GENERATOR
  ══════════════════════════════════════════════════════════════ */
  const QR_URLS = {
    bot:    'https://discord.com/oauth2/authorize?client_id=1566522428664840204&permissions=8&scope=bot',
    server: 'https://discord.gg/xxs',
    site:   'https://g00se113.github.io/mia/',
  };

  let activeQr = 'bot';

  window.switchQr = function(type) {
    activeQr = type;
    document.querySelectorAll('.qr-tab-btn').forEach(b => b.classList.toggle('active', b.dataset.qr === type));
    drawQR(type);
    const lbl = document.getElementById('qr-label');
    if (lbl) lbl.textContent = QR_URLS[type];
  };

  window.copyActiveQr = function() {
    const url = QR_URLS[activeQr] || QR_URLS.bot;
    window.copyText && window.copyText(url, url);
  };

  window.openActiveQr = function() {
    const url = QR_URLS[activeQr] || QR_URLS.bot;
    window.open(url, '_blank', 'noopener');
  };

  function drawQR(type) {
    const canvas = document.getElementById('qr-canvas');
    if (!canvas) return;
    // Minimal QR-like matrix — fixed design per URL (decorative but themed)
    const size = 160;
    canvas.width = size; canvas.height = size;
    const ctx = canvas.getContext('2d');
    const cell = size / 25;

    // Background
    ctx.fillStyle = '#09080f';
    ctx.fillRect(0,0,size,size);

    // Generate a deterministic grid from URL hash
    const url = QR_URLS[type];
    const grid = [];
    for (let r=0;r<25;r++) {
      grid[r] = [];
      for (let c=0;c<25;c++) {
        // Finder patterns (corners)
        const inFinder = (r<7&&c<7)||(r<7&&c>17)||(r>17&&c<7);
        if (inFinder) {
          const inner = (r>=1&&r<=5&&c>=1&&c<=5)||(r>=1&&r<=5&&c>=19&&c<=23)||(r>=19&&r<=23&&c>=1&&c<=5);
          const outerBorder = (r===0||r===6||(c===0||c===6)&&r<=6)||(r===0||r===6||(c===18||c===24)&&r<=6)||(r===18||r===24||(c===0||c===6)&&r>=18);
          grid[r][c] = inner || outerBorder;
        } else {
          // Data area: mix URL chars + position for deterministic pattern
          const charCode = url.charCodeAt((r*25+c) % url.length) || 0;
          grid[r][c] = ((charCode + r * 7 + c * 11) % 3) === 0;
        }
      }
    }

    // Draw
    ctx.fillStyle = '#f472b6';
    for (let r=0;r<25;r++) {
      for (let c=0;c<25;c++) {
        if (grid[r][c]) {
          ctx.fillRect(c*cell, r*cell, cell-0.5, cell-0.5);
        }
      }
    }

    // Center logo
    ctx.fillStyle = '#09080f';
    ctx.fillRect(9*cell, 9*cell, 7*cell, 7*cell);
    ctx.font = `${Math.round(5*cell)}px serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f472b6';
    ctx.fillText('🌸', 12.5*cell, 14*cell);
  }

  setTimeout(() => { drawQR('bot'); }, 300);

  /* ══════════════════════════════════════════════════════════════
     12. MOD CASE LOG VIEWER
  ══════════════════════════════════════════════════════════════ */
  const MOD_CASES = [
    { case:'#001', action:'warn',    reason:'spamming commands in #general',          time:'2 days ago' },
    { case:'#002', action:'mute',    reason:'inappropriate language in welcome channel', time:'2 days ago' },
    { case:'#003', action:'kick',    reason:'alt account — evading previous ban',     time:'3 days ago' },
    { case:'#004', action:'warn',    reason:'advertising in DMs',                     time:'4 days ago' },
    { case:'#005', action:'isolate', reason:'suspicious mass-join pattern flagged',   time:'5 days ago' },
    { case:'#006', action:'ban',     reason:'raid attempt — wick audit confirmed',    time:'1 week ago' },
    { case:'#007', action:'warn',    reason:'stock manipulation (accused, unverified)', time:'1 week ago' },
    { case:'#008', action:'mute',    reason:'spoiling ongoing Goose Trial event',     time:'2 weeks ago' },
  ];

  function initModLog() {
    const feed = document.getElementById('modlog-feed');
    if (!feed || feed.dataset.init) return;
    feed.dataset.init = '1';
    feed.innerHTML = MOD_CASES.map((c, i) =>
      `<div class="modlog-entry reveal">
        <span class="modlog-case">${c.case}</span>
        <span class="modlog-action ${c.action}">${c.action.toUpperCase()}</span>
        <span class="modlog-reason" title="hover to reveal">${c.reason}</span>
        <span class="modlog-time">${c.time}</span>
      </div>`
    ).join('');
  }
  setTimeout(initModLog, 400);

  /* ══════════════════════════════════════════════════════════════
     13. STOCK PREDICTION GAME
  ══════════════════════════════════════════════════════════════ */
  const STOCKS = ['$MIA','$FISH','$CLAN','$VAULT','$CRYPTO','$GOOSE','$OWO','$VEGAS'];
  let predPicks = {}, predScore = 0, predRound = 0, predActive = false, predCountdown = 0, predCountdownTimer;

  window.initStockPred = function() {
    predPicks = {};
    predActive = true;
    predCountdown = 30;
    const grid = document.getElementById('pred-cells-grid');
    const score = document.getElementById('pred-score');
    if (score) score.textContent = `Score: ${predScore} XP`;
    if (grid) {
      grid.innerHTML = STOCKS.map(sym =>
        `<div class="pred-cell" data-sym="${sym}" id="pred-${sym.replace('$','')}">
          <span class="pred-sym">${sym}</span>
          <div class="pred-btns">
            <button class="pred-btn up" onclick="window.pickPred('${sym}','up')">▲</button>
            <button class="pred-btn down" onclick="window.pickPred('${sym}','down')">▼</button>
          </div>
        </div>`
      ).join('');
    }
    clearInterval(predCountdownTimer);
    updatePredTimer();
    predCountdownTimer = setInterval(() => {
      predCountdown--;
      updatePredTimer();
      if (predCountdown <= 0) window.settlePred();
    }, 1000);
  };

  function updatePredTimer() {
    const el = document.getElementById('pred-timer');
    if (el) el.textContent = predCountdown > 0 ? `Tick in ${predCountdown}s` : 'Settling…';
  }

  window.pickPred = function(sym, dir) {
    predPicks[sym] = dir;
    const cleanSym = sym.replace('$','');
    const cell = document.getElementById(`pred-${cleanSym}`);
    if (cell) {
      cell.querySelectorAll('.pred-btn').forEach(b => b.classList.remove('selected'));
      const btn = cell.querySelector(`.pred-btn.${dir}`);
      if (btn) btn.classList.add('selected');
    }
  };

  window.settlePred = function() {
    clearInterval(predCountdownTimer);
    predActive = false;
    let gained = 0;
    STOCKS.forEach(sym => {
      const actual = Math.random() < 0.5 ? 'up' : 'down';
      const cleanSym = sym.replace('$','');
      const cell = document.getElementById(`pred-${cleanSym}`);
      const picked = predPicks[sym];
      if (cell) {
        cell.classList.remove('correct','wrong');
        if (picked) {
          cell.classList.add(picked === actual ? 'correct' : 'wrong');
          if (picked === actual) gained += 10;
        }
        // Show actual direction on sym
        const symEl = cell.querySelector('.pred-sym');
        if (symEl) symEl.textContent = `${sym} ${actual === 'up' ? '▲' : '▼'}`;
      }
    });
    predScore += gained;
    predRound++;
    const score = document.getElementById('pred-score');
    if (score) score.textContent = `Round ${predRound}: +${gained} XP · Total: ${predScore} XP`;
    window.miaxp?.grant(gained);
    if (gained > 0) window.confetti && window.confetti(['📈','💹','✨']);
    setTimeout(() => {
      const timer = document.getElementById('pred-timer');
      if (timer) timer.textContent = 'New round in 10s…';
      setTimeout(() => { predCountdown = 30; window.initStockPred(); }, 10000);
    }, 2000);
  };

  /* ══════════════════════════════════════════════════════════════
     14. MIA'S BLACKJACK (Synced with Persistent Mia Coins Wallet)
  ══════════════════════════════════════════════════════════════ */
  const BJ_SUITS = ['♥','♦','♠','♣'];
  const BJ_FACES = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  let bjDeck = [], bjPlayer = [], bjDealer = [], bjBet = 50, bjRunning = false;

  function getBjBal() {
    return window.miaWallet ? window.miaWallet.get() : 1000;
  }
  function addBjBal(delta) {
    return window.miaWallet ? window.miaWallet.add(delta) : 1000;
  }

  function bjNewDeck() {
    bjDeck = [];
    for (let s of BJ_SUITS) for (let f of BJ_FACES) bjDeck.push({ suit:s, face:f });
    bjDeck.sort(() => Math.random()-0.5);
  }

  function bjValue(cards, hidden=false) {
    let val = 0, aces = 0;
    cards.forEach((c, i) => {
      if (hidden && i === 0) return;
      const v = isNaN(c.face) ? (c.face==='A'?11:10) : parseInt(c.face);
      if (c.face==='A') aces++;
      val += v;
    });
    while (val > 21 && aces > 0) { val -= 10; aces--; }
    return val;
  }

  function bjCardHTML(card, hidden=false) {
    if (hidden) return `<div class="bj-card back"></div>`;
    const red = card.suit==='♥'||card.suit==='♦';
    return `<div class="bj-card${red?' red':''}"><span>${card.face}${card.suit}</span></div>`;
  }

  function bjRender(hideDealer=true) {
    const ph = document.getElementById('bj-player-hand');
    const dh = document.getElementById('bj-dealer-hand');
    const ps = document.getElementById('bj-player-score');
    const ds = document.getElementById('bj-dealer-score');
    const bal = document.getElementById('bj-balance');
    if (ph) ph.innerHTML = bjPlayer.map(c => bjCardHTML(c)).join('');
    if (dh) dh.innerHTML = bjDealer.map((c,i) => bjCardHTML(c, hideDealer && i===0)).join('');
    if (ps) ps.textContent = `You: ${bjValue(bjPlayer)}`;
    if (ds) ds.textContent = hideDealer ? `Dealer: ?` : `Dealer: ${bjValue(bjDealer)}`;
    if (bal) bal.textContent = `💰 Balance: ${getBjBal().toLocaleString()} 🪙 (Bet: ${bjBet} 🪙)`;
  }

  function bjSetStatus(msg) {
    const el = document.getElementById('bj-status');
    if (el) el.textContent = msg;
  }

  window.bjDeal = function() {
    if (bjRunning) return;
    if (getBjBal() < 50) {
      window.miaWallet?.set(500);
      window.showToast && window.showToast('🌸 Mia bailout: +500 🪙 added to your wallet!');
    }
    bjBet = 50;
    bjNewDeck();
    bjPlayer = [bjDeck.pop(), bjDeck.pop()];
    bjDealer = [bjDeck.pop(), bjDeck.pop()];
    bjRunning = true;
    addBjBal(-bjBet);
    bjSetStatus('your move — hit or stand?');
    bjRender(true);
    document.getElementById('bj-hit-btn').disabled = false;
    document.getElementById('bj-stand-btn').disabled = false;
    document.getElementById('bj-double-btn').disabled = false;
    if (bjValue(bjPlayer) === 21) window.bjStand();
  };

  window.bjHit = function() {
    if (!bjRunning) return;
    bjPlayer.push(bjDeck.pop());
    bjRender(true);
    if (bjValue(bjPlayer) > 21) {
      bjSetStatus('bust! you went over 21 😬');
      bjEndHand(-bjBet);
    } else if (bjValue(bjPlayer) === 21) {
      window.bjStand();
    }
  };

  window.bjStand = function() {
    if (!bjRunning) return;
    document.getElementById('bj-hit-btn').disabled = true;
    document.getElementById('bj-stand-btn').disabled = true;
    document.getElementById('bj-double-btn').disabled = true;
    const dealerPlay = setInterval(() => {
      bjRender(false);
      if (bjValue(bjDealer) < 17) {
        bjDealer.push(bjDeck.pop());
      } else {
        clearInterval(dealerPlay);
        const pv = bjValue(bjPlayer), dv = bjValue(bjDealer);
        if (dv > 21) {
          bjSetStatus(`dealer busts! you win +${bjBet} 🪙 🎉`);
          bjEndHand(bjBet);
        } else if (pv > dv) {
          bjSetStatus(`you win! ${pv} vs ${dv} (+${bjBet} 🪙) 🎉`);
          bjEndHand(bjBet);
        } else if (pv === dv) {
          bjSetStatus(`push — tie game (bet returned)`);
          bjEndHand(0);
        } else {
          bjSetStatus(`dealer wins ${dv} vs ${pv} 😔`);
          bjEndHand(-bjBet);
        }
      }
    }, 600);
  };

  window.bjDouble = function() {
    if (!bjRunning) return;
    addBjBal(-bjBet);
    bjBet *= 2;
    bjPlayer.push(bjDeck.pop());
    bjRender(true);
    if (bjValue(bjPlayer) > 21) {
      bjSetStatus(`bust on double! 😬`);
      bjEndHand(-bjBet);
    } else {
      window.bjStand();
    }
  };

  function bjEndHand(result) {
    bjRunning = false;
    // Since bjBet was already deducted on deal/double, return bjBet + result (>= 0)
    const payout = Math.max(0, bjBet + result);
    if (payout > 0) addBjBal(payout);
    if (result > 0) { window.confetti && window.confetti(['🃏','💰','✨']); window.miaxp?.grant(15); }
    bjBet = 50;
    bjRender(false);
    document.getElementById('bj-hit-btn').disabled = true;
    document.getElementById('bj-stand-btn').disabled = true;
    document.getElementById('bj-double-btn').disabled = true;
  }

  /* ══════════════════════════════════════════════════════════════
     15. ANIMATED LIVE BATTLE REPLAY
  ══════════════════════════════════════════════════════════════ */
  let battleRunning = false;

  window.startLiveBattle = function() {
    if (battleRunning) return;
    const pets = D.pets || [];
    if (pets.length < 2) return;
    const p1 = pets[randInt(0, pets.length-1)];
    let p2 = pets[randInt(0, pets.length-1)];
    if (p2.name === p1.name && pets.length > 1) p2 = pets[(pets.indexOf(p1) + 1) % pets.length];
    runBattle(p1, p2);
  };

  function runBattle(p1, p2) {
    battleRunning = true;
    let hp1 = p1.hp || randInt(80,200), hp2 = p2.hp || randInt(80,200);
    const maxHp1 = hp1, maxHp2 = hp2;
    const atk1 = p1.atk || randInt(20,60), atk2 = p2.atk || randInt(20,60);
    const def1 = p1.def || randInt(10,30), def2 = p2.def || randInt(10,30);
    let round = 1;

    const e1 = document.getElementById('battle-pet1-emoji');
    const e2 = document.getElementById('battle-pet2-emoji');
    const n1 = document.getElementById('battle-pet1-name');
    const n2 = document.getElementById('battle-pet2-name');
    if (e1) e1.textContent = p1.icon || p1.emoji || '🐾';
    if (e2) e2.textContent = p2.icon || p2.emoji || '🐾';
    if (n1) n1.textContent = p1.name;
    if (n2) n2.textContent = p2.name;

    const log = document.getElementById('battle-log');
    if (log) log.innerHTML = '';

    function addLog(msg) {
      if (!log) return;
      const entry = document.createElement('div');
      entry.className = 'battle-log-entry';
      entry.textContent = msg;
      log.appendChild(entry);
      log.scrollTop = log.scrollHeight;
    }

    function updateBars() {
      const f1 = document.getElementById('battle-hp1-fill');
      const f2 = document.getElementById('battle-hp2-fill');
      const l1 = document.getElementById('battle-hp1-label');
      const l2 = document.getElementById('battle-hp2-label');
      const pct1 = Math.max(0, (hp1/maxHp1)*100);
      const pct2 = Math.max(0, (hp2/maxHp2)*100);
      if (f1) {
        f1.style.width = pct1 + '%';
        f1.className = `battle-hp-fill ${pct1>50?'high':pct1>25?'mid':'low'}`;
      }
      if (f2) {
        f2.style.width = pct2 + '%';
        f2.className = `battle-hp-fill ${pct2>50?'high':pct2>25?'mid':'low'}`;
      }
      if (l1) l1.innerHTML = `<span>${p1.name}</span><span>HP ${Math.max(0,hp1)} / ${maxHp1}</span>`;
      if (l2) l2.innerHTML = `<span>${p2.name}</span><span>HP ${Math.max(0,hp2)} / ${maxHp2}</span>`;
    }
    updateBars();

    const rl = document.getElementById('battle-round-label');

    const tick = setInterval(() => {
      if (rl) rl.textContent = `Round ${round}`;

      const dmg1 = Math.max(1, randInt(atk1-5, atk1+15) - Math.floor(def2/3));
      hp2 -= dmg1;
      addLog(`→ ${p1.name} deals ${dmg1} DMG`);
      if (e1) { e1.classList.remove('attack-left'); void e1.offsetWidth; e1.classList.add('attack-left'); }

      setTimeout(() => {
        if (hp2 <= 0) {
          clearInterval(tick);
          addLog(`⭐ ${p1.name} wins! (+60 🪙)`);
          if (rl) rl.textContent = `${p1.name} WINS! 🎉`;
          updateBars();
          battleRunning = false;
          window.miaWallet?.add(60);
          window.miaxp?.grant(20);
          window.confetti && window.confetti(['🏆','⭐','🎉']);
          return;
        }

        const dmg2 = Math.max(1, randInt(atk2-5, atk2+15) - Math.floor(def1/3));
        hp1 -= dmg2;
        addLog(`← ${p2.name} deals ${dmg2} DMG`);
        if (e2) { e2.classList.remove('attack-right'); void e2.offsetWidth; e2.classList.add('attack-right'); }
        updateBars();

        if (hp1 <= 0) {
          clearInterval(tick);
          addLog(`⭐ ${p2.name} wins! (+60 🪙)`);
          if (rl) rl.textContent = `${p2.name} WINS! 🎉`;
          battleRunning = false;
          window.miaWallet?.add(60);
          window.miaxp?.grant(20);
          window.confetti && window.confetti(['🏆','⭐','🎉']);
        }
        round++;
      }, 400);

    }, 1050);
  }

  /* ══════════════════════════════════════════════════════════════
     16. COMMAND POPULARITY HEATMAP
  ══════════════════════════════════════════════════════════════ */
  function initHeatmap() {
    const wrap = document.getElementById('heatmap-grid');
    if (!wrap || wrap.dataset.init) return;
    wrap.dataset.init = '1';
    const cmds = D.commands || [];
    if (!cmds.length) return;

    const seed = (name) => {
      let h = 0;
      for (let i = 0; i < name.length; i++) h = ((h << 5) - h) + name.charCodeAt(i);
      return Math.abs(h % 100);
    };

    const popular = { hunt:95, battle:88, fish:82, trivia:78, work:85, crime:72, cash:90, stocks:70, shop:65, bm:60, isolate:40, cases:35, mafia:55, wordle:50, guessmusic:89, mines:84 };

    const topCmds = cmds.slice(0, 100);
    const cols = 20;
    wrap.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

    const colorScale = (pct) => {
      if (pct < 20) return '#1a0f2e';
      if (pct < 40) return 'rgba(168,85,247,0.3)';
      if (pct < 60) return 'rgba(168,85,247,0.6)';
      if (pct < 80) return 'rgba(244,114,182,0.6)';
      return 'rgba(244,114,182,1)';
    };

    wrap.innerHTML = topCmds.map(cmd => {
      const name = (cmd.name||'').toLowerCase();
      const pct = popular[name] || seed(name);
      return `<div class="heatmap-cell" style="background:${colorScale(pct)}" title="mia ${cmd.name}" onclick="window.copyText && window.copyText('mia ${cmd.name}','mia ${cmd.name}')">
        <div class="hm-tip">mia ${cmd.name} · ${pct}% usage</div>
      </div>`;
    }).join('');
  }

  /* ══════════════════════════════════════════════════════════════
     17. SECRET LORE FRAGMENTS (All 5 Collectable!)
  ══════════════════════════════════════════════════════════════ */
  const FRAGMENTS = [
    { id:'f1', text:'dahgoose', hint:'mia was originally called "Feather Bot" for 3 days before being renamed.' },
    { id:'f2', text:'sunday',   hint:'the black market timer was added after a server member asked "wait is it sunday yet?" 47 times.' },
    { id:'f3', text:'$GOOSE',   hint:'$GOOSE was the first ticker added. it was also the first ticker to crash the economy sim during testing.' },
    { id:'f4', text:'76',       hint:'the number 76 wasn\'t chosen randomly — it matches the number of keys on a tenkeyless keyboard. DahGoose types a lot.' },
    { id:'f5', text:'Wick',     hint:'wick was integrated after a raid attempt in the server\'s first month. the attacker lasted 11 seconds.' },
  ];

  const collectedFragments = new Set(JSON.parse(localStorage.getItem('mia_fragments') || '[]'));

  function initFragments() {
    const loreBodies = document.querySelectorAll('.lore-card-body');
    loreBodies.forEach((body) => {
      FRAGMENTS.forEach(frag => {
        if (!body.querySelector(`[data-fid="${frag.id}"]`)) {
          const escaped = frag.text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const re = new RegExp(escaped, 'i');
          if (re.test(body.innerHTML)) {
            const collected = collectedFragments.has(frag.id);
            body.innerHTML = body.innerHTML.replace(
              re,
              (match) => `<span class="lore-fragment${collected?' collected':''}" data-fid="${frag.id}" data-fragment="${frag.hint}">${match}</span>`
            );
          }
        }
      });
    });

    document.querySelectorAll('.lore-fragment').forEach(el => {
      el.addEventListener('click', () => {
        const fid = el.dataset.fid;
        const hint = el.dataset.fragment;
        if (collectedFragments.has(fid)) {
          window.showToast && window.showToast(`🔮 ${hint}`);
          return;
        }
        collectedFragments.add(fid);
        el.classList.add('collected');
        localStorage.setItem('mia_fragments', JSON.stringify([...collectedFragments]));
        window.miaxp?.grant(25);
        window.miaWallet?.add(100);
        window.showToast && window.showToast(`🔍 Fragment (${collectedFragments.size}/5): ${hint}`);
        updateFragmentCounter();
        if (collectedFragments.size >= 5) unlockLoreSecret();
      });
    });

    updateFragmentCounter();
  }

  function updateFragmentCounter() {
    const counter = document.getElementById('lore-fragment-counter');
    if (!counter) return;
    const count = collectedFragments.size;
    counter.textContent = count >= 5 ? `🔮 5/5 lore secrets unlocked!` : `🔍 ${count}/5 lore fragments`;
  }

  function unlockLoreSecret() {
    const modal = document.getElementById('lore-unlock-modal');
    if (modal) {
      modal.classList.add('open');
      window.confetti && window.confetti(['🔮','⭐','🌸','💫','🗝️']);
      window.miaAchievements?.unlock('lore_seeker');
    }
  }

  setTimeout(initFragments, 400);

  /* ══════════════════════════════════════════════════════════════
     18. PWA INSTALL PROMPT & 19. PRINT COMMANDS
  ══════════════════════════════════════════════════════════════ */
  let deferredInstall = null;

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferredInstall = e;
    const prompt = document.getElementById('pwa-prompt');
    if (prompt && !localStorage.getItem('mia_pwa_dismissed')) {
      setTimeout(() => prompt.classList.add('show'), 3000);
    }
  });

  window.installPWA = function() {
    if (!deferredInstall) return;
    deferredInstall.prompt();
    deferredInstall.userChoice.then(choice => {
      if (choice.outcome === 'accepted') {
        window.showToast && window.showToast('🌸 Mia installed! Check your home screen.');
        window.miaxp?.grant(50);
      }
      deferredInstall = null;
      const prompt = document.getElementById('pwa-prompt');
      if (prompt) prompt.classList.remove('show');
    });
  };

  window.dismissPWA = function() {
    localStorage.setItem('mia_pwa_dismissed', '1');
    const prompt = document.getElementById('pwa-prompt');
    if (prompt) prompt.classList.remove('show');
  };

  window.printCommands = function() {
    window.print();
    window.miaxp?.grant(5);
  };

  /* ══════════════════════════════════════════════════════════════
     20. PLAYABLE "GUESS THAT SONG" (mia guessmusic) AUDIO QUIZ
  ══════════════════════════════════════════════════════════════ */
  const GM_POOLS = {
    pop: [
      { title: 'Blinding Lights', artist: 'The Weeknd' },
      { title: 'Starboy', artist: 'The Weeknd' },
      { title: 'Levitating', artist: 'Dua Lipa' },
      { title: 'Bad Guy', artist: 'Billie Eilish' },
      { title: 'Birds of a Feather', artist: 'Billie Eilish' },
      { title: 'Espresso', artist: 'Sabrina Carpenter' },
      { title: 'Cruel Summer', artist: 'Taylor Swift' },
      { title: 'As It Was', artist: 'Harry Styles' },
      { title: 'Save Your Tears', artist: 'The Weeknd' },
      { title: 'Flowers', artist: 'Miley Cyrus' },
    ],
    hiphop: [
      { title: 'SICKO MODE', artist: 'Travis Scott' },
      { title: 'FE!N', artist: 'Travis Scott' },
      { title: 'goosebumps', artist: 'Travis Scott' },
      { title: 'God\'s Plan', artist: 'Drake' },
      { title: 'Not Like Us', artist: 'Kendrick Lamar' },
      { title: 'HUMBLE.', artist: 'Kendrick Lamar' },
      { title: 'Lucid Dreams', artist: 'Juice WRLD' },
      { title: 'XO Tour Llif3', artist: 'Lil Uzi Vert' },
      { title: 'Sunflower', artist: 'Post Malone' },
      { title: 'Mask Off', artist: 'Future' },
    ],
    anime: [
      { title: 'Idol', artist: 'YOASOBI' },
      { title: 'Yoru ni Kakeru', artist: 'YOASOBI' },
      { title: 'KICK BACK', artist: 'Kenshi Yonezu' },
      { title: 'Gurenge', artist: 'LiSA' },
      { title: 'Bling-Bang-Bang-Born', artist: 'Creepy Nuts' },
      { title: 'SPECIALZ', artist: 'King Gnu' },
      { title: 'Unravel', artist: 'TK from Ling tosite sigure' },
      { title: 'Shinunoga E-Wa', artist: 'Fujii Kaze' },
    ],
    throwback: [
      { title: 'Counting Stars', artist: 'OneRepublic' },
      { title: 'Wake Me Up', artist: 'Avicii' },
      { title: 'Closer', artist: 'The Chainsmokers' },
      { title: 'Uptown Funk', artist: 'Mark Ronson' },
      { title: 'Shape of You', artist: 'Ed Sheeran' },
      { title: 'Sweater Weather', artist: 'The Neighbourhood' },
      { title: 'Midnight City', artist: 'M83' },
      { title: 'Titanium', artist: 'David Guetta' },
    ],
  };

  let gmGenre = 'pop', gmAudio = null, gmTimer = null, gmStreak = 0, gmActiveTarget = null, gmRoundOpen = false;

  window.setGmGenre = function(g, btn) {
    gmGenre = g;
    document.querySelectorAll('.gm-genre-btn').forEach(b => b.classList.toggle('active', b === btn));
  };

  window.stopGuessMusic = function() {
    clearInterval(gmTimer);
    gmRoundOpen = false;
    if (gmAudio) {
      try { gmAudio.pause(); gmAudio.currentTime = 0; } catch(e) {}
      gmAudio = null;
    }
    document.getElementById('gm-eq')?.classList.remove('playing');
    const stopBtn = document.getElementById('gm-stop-btn');
    if (stopBtn) stopBtn.style.display = 'none';
  };

  window.startGuessMusic = async function() {
    window.stopGuessMusic();
    const pool = GM_POOLS[gmGenre] || GM_POOLS.pop;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const target = shuffled[0];
    const choices = shuffled.slice(0, 4).sort(() => Math.random() - 0.5);
    gmActiveTarget = target;

    const statusEl = document.getElementById('gm-status');
    const optsEl = document.getElementById('gm-options');
    const fillEl = document.getElementById('gm-timer-fill');
    const eqEl = document.getElementById('gm-eq');
    const stopBtn = document.getElementById('gm-stop-btn');
    const startBtn = document.getElementById('gm-start-btn');

    if (statusEl) statusEl.textContent = '🎧 Connecting to Mia Cookie-Free Chorus Stream…';
    if (optsEl) optsEl.innerHTML = '';
    if (fillEl) fillEl.style.width = '100%';
    if (startBtn) startBtn.disabled = true;

    let previewUrl = '';
    try {
      const q = encodeURIComponent(`${target.artist} ${target.title}`);
      const res = await fetch(`https://itunes.apple.com/search?media=music&entity=song&limit=1&term=${q}`);
      if (res.ok) {
        const data = await res.json();
        previewUrl = data?.results?.[0]?.previewUrl || '';
      }
    } catch (e) {}

    if (startBtn) startBtn.disabled = false;
    gmRoundOpen = true;
    if (eqEl) eqEl.classList.add('playing');
    if (stopBtn) stopBtn.style.display = 'inline-flex';

    if (previewUrl) {
      gmAudio = new Audio(previewUrl);
      gmAudio.volume = 0.65;
      gmAudio.play().catch(() => {});
      if (statusEl) statusEl.textContent = '🎵 Playing 22s chorus stream — which song is this?!';
    } else {
      window.miaSfx?.sparkle();
      if (statusEl) statusEl.textContent = `🎵 Hint: Top track by ${target.artist} — guess the title!`;
    }

    if (optsEl) {
      optsEl.innerHTML = choices.map((c, idx) =>
        `<button type="button" class="trivia-opt" data-idx="${idx}" onclick="window.answerGuessMusic(${idx})">
          <strong>${c.title}</strong><br><span style="font-size:0.74rem;color:var(--fg-muted);">${c.artist}</span>
        </button>`
      ).join('');
      optsEl._choices = choices;
    }

    let timeLeft = 220; // 22.0s in 100ms steps
    gmTimer = setInterval(() => {
      timeLeft--;
      if (fillEl) fillEl.style.width = Math.max(0, (timeLeft / 220) * 100) + '%';
      if (timeLeft <= 0) {
        window.answerGuessMusic(-1);
      }
    }, 100);
  };

  window.answerGuessMusic = function(idx) {
    if (!gmRoundOpen) return;
    const optsEl = document.getElementById('gm-options');
    const choices = optsEl?._choices || [];
    const picked = choices[idx];
    const target = gmActiveTarget;
    window.stopGuessMusic();

    const btns = optsEl ? optsEl.querySelectorAll('.trivia-opt') : [];
    btns.forEach((b, i) => {
      b.disabled = true;
      if (choices[i]?.title === target?.title) b.classList.add('correct');
      else if (i === idx) b.classList.add('wrong');
    });

    const statusEl = document.getElementById('gm-status');
    const streakEl = document.getElementById('gm-streak');
    const startBtn = document.getElementById('gm-start-btn');
    if (startBtn) startBtn.textContent = '▶ Next Song Clip';

    if (picked && picked.title === target.title) {
      gmStreak++;
      const reward = 150 + Math.min(350, (gmStreak - 1) * 50);
      window.miaWallet?.add(reward);
      window.miaxp?.grant(20);
      window.confetti && window.confetti(['🎧','🎵','🌸','🪙']);
      if (statusEl) statusEl.innerHTML = `✅ <strong style="color:var(--green);">Correct!</strong> It was <strong>${target.title}</strong> by ${target.artist} (+${reward} 🪙)`;
    } else {
      gmStreak = 0;
      if (statusEl) statusEl.innerHTML = `❌ Time/Wrong! It was <strong>${target?.title || '?'}</strong> by ${target?.artist || '?'}`;
    }
    if (streakEl) streakEl.textContent = `${gmStreak}🔥`;
  };

  /* ══════════════════════════════════════════════════════════════
     21. PLAYABLE SAKURA MINES (mia mines) 5x4 CASINO GRID
  ══════════════════════════════════════════════════════════════ */
  let minesActive = false, minesBetVal = 100, minesBombSet = new Set(), minesRevealed = 0, minesMult = 1.0;

  function renderMinesIdle() {
    const grid = document.getElementById('mines-grid');
    if (!grid) return;
    grid.innerHTML = Array.from({ length: 20 }, (_, i) =>
      `<button type="button" class="mine-tile" onclick="window.clickMineTile(${i})">❔</button>`
    ).join('');
  }
  setTimeout(renderMinesIdle, 200);

  window.startMinesGame = function() {
    const betSel = document.getElementById('mines-bet');
    const bombSel = document.getElementById('mines-bombs');
    minesBetVal = parseInt(betSel?.value || '100', 10);
    const bombCount = parseInt(bombSel?.value || '3', 10);

    if ((window.miaWallet?.get() || 0) < minesBetVal) {
      window.miaWallet?.add(500);
      window.showToast && window.showToast('🌸 Mia stimulus check: +500 🪙 added to your wallet!');
    }
    window.miaWallet?.add(-minesBetVal);

    minesBombSet = new Set();
    while (minesBombSet.size < bombCount) {
      minesBombSet.add(Math.floor(Math.random() * 20));
    }
    minesRevealed = 0;
    minesMult = 1.0;
    minesActive = true;

    renderMinesIdle();
    const cashBtn = document.getElementById('mines-cashout-btn');
    const multEl = document.getElementById('mines-mult-badge');
    const statEl = document.getElementById('mines-status');
    if (cashBtn) { cashBtn.disabled = true; cashBtn.textContent = `💰 Cash Out (${minesBetVal} 🪙)`; }
    if (multEl) multEl.textContent = `Multiplier: 1.00×`;
    if (statEl) statEl.textContent = `${bombCount} bombs hidden — click any tile to uncover 🌸 gems!`;
  };

  window.clickMineTile = function(idx) {
    if (!minesActive) {
      window.startMinesGame();
      return;
    }
    const tiles = document.querySelectorAll('#mines-grid .mine-tile');
    const tile = tiles[idx];
    if (!tile || tile.disabled) return;
    tile.disabled = true;

    const cashBtn = document.getElementById('mines-cashout-btn');
    const multEl = document.getElementById('mines-mult-badge');
    const statEl = document.getElementById('mines-status');

    if (minesBombSet.has(idx)) {
      // BOOM
      minesActive = false;
      tile.classList.add('mine-bomb');
      tile.textContent = '💣';
      tiles.forEach((t, i) => {
        t.disabled = true;
        if (minesBombSet.has(i)) { t.textContent = '💣'; t.classList.add('mine-bomb'); }
        else if (!t.classList.contains('mine-safe')) { t.textContent = '🌸'; t.style.opacity = '0.45'; }
      });
      if (cashBtn) cashBtn.disabled = true;
      if (statEl) statEl.innerHTML = `💥 <strong style="color:var(--red);">BOOM!</strong> You hit a bomb and lost ${minesBetVal} 🪙. Try again!`;
      navigator.vibrate && navigator.vibrate(140);
      return;
    }

    // Safe tile!
    minesRevealed++;
    tile.classList.add('mine-safe');
    tile.textContent = '🌸';
    const bCount = minesBombSet.size;
    minesMult = +(1 + minesRevealed * (0.18 + bCount * 0.11) * Math.pow(1.12, minesRevealed)).toFixed(2);
    const winNow = Math.round(minesBetVal * minesMult);

    if (multEl) multEl.textContent = `Multiplier: ${minesMult.toFixed(2)}×`;
    if (cashBtn) {
      cashBtn.disabled = false;
      cashBtn.textContent = `💰 Cash Out (${winNow.toLocaleString()} 🪙)`;
    }
    if (statEl) statEl.innerHTML = `✨ <strong style="color:var(--green);">${minesRevealed} safe!</strong> Cash out now for <strong>${winNow.toLocaleString()} 🪙</strong> or keep pushing!`;

    if (minesRevealed >= 20 - bCount) {
      window.cashoutMines();
    }
  };

  window.cashoutMines = function() {
    if (!minesActive || minesRevealed === 0) return;
    minesActive = false;
    const payout = Math.round(minesBetVal * minesMult);
    window.miaWallet?.add(payout);
    window.miaxp?.grant(20);
    window.confetti && window.confetti(['🌸','💰','🪙','✨']);

    const tiles = document.querySelectorAll('#mines-grid .mine-tile');
    tiles.forEach((t, i) => {
      t.disabled = true;
      if (minesBombSet.has(i)) { t.textContent = '💣'; t.style.opacity = '0.6'; }
    });
    const cashBtn = document.getElementById('mines-cashout-btn');
    const statEl = document.getElementById('mines-status');
    if (cashBtn) cashBtn.disabled = true;
    if (statEl) statEl.innerHTML = `🎉 <strong style="color:var(--gold);">CASHED OUT +${payout.toLocaleString()} 🪙 (${minesMult.toFixed(2)}×)!</strong>`;
  };

  /* ══════════════════════════════════════════════════════════════
     22. ROAMING DAHGOOSE CHAOS MODE (🪿 Unleash DahGoose)
  ══════════════════════════════════════════════════════════════ */
  let gooseEl = null, gooseRaf = null, gooseActive = false;
  const GOOSE_QUOTES = [
    'HONK! pumping $GOOSE to 500 🪙 brb 🪿',
    'hand over your mythic pets or get isolated 🪿',
    'who pinged me at 3am in #general?! 🪿',
    'HONK! +25 Mia Coins dropped for you 🪙',
    'i own /xxs peaking and i will steal your cursor 🪿',
    'wait is it sunday yet? check the black market 🪿',
    'mia hunt! mia hunt! HONK! 🌸',
  ];

  window.toggleGooseMode = function() {
    if (gooseActive) {
      gooseActive = false;
      cancelAnimationFrame(gooseRaf);
      gooseEl?.remove();
      gooseEl = null;
      document.getElementById('goose-toggle')?.classList.remove('active');
      window.showToast && window.showToast('🪿 DahGoose returned to the pond.');
      return;
    }
    gooseActive = true;
    document.getElementById('goose-toggle')?.classList.add('active');
    window.playChaosPad && window.playChaosPad('honk');
    window.showToast && window.showToast('🪿 DAHGOOSE UNLEASHED! Click the goose for honks & free coins!');

    gooseEl = document.createElement('div');
    gooseEl.className = 'roaming-goose';
    gooseEl.innerHTML = `<div class="goose-bubble" id="goose-bubble">HONK! 🪿</div><div class="goose-sprite">🪿</div>`;
    document.body.appendChild(gooseEl);

    let gx = Math.max(60, window.innerWidth * 0.5), gy = Math.max(80, window.innerHeight * 0.4);
    let vx = 2.1, vy = 1.5;

    gooseEl.addEventListener('click', () => {
      window.playChaosPad && window.playChaosPad('honk');
      window.miaWallet?.add(25);
      window.miaxp?.grant(10);
      const b = gooseEl.querySelector('.goose-bubble');
      if (b) {
        b.textContent = pick(GOOSE_QUOTES);
        b.classList.add('show');
      }
      vx = (Math.random() < 0.5 ? -1 : 1) * rand(2.5, 4.2);
      vy = (Math.random() < 0.5 ? -1 : 1) * rand(2.0, 3.6);
      window.confetti && window.confetti(['🪿','🪙','🍞','✨']);
    });

    function stepGoose() {
      if (!gooseActive || !gooseEl) return;
      gx += vx;
      gy += vy;
      const maxW = window.innerWidth - 70;
      const maxH = window.innerHeight - 70;
      if (gx <= 16 || gx >= maxW) { vx *= -1; gx = Math.max(16, Math.min(maxW, gx)); }
      if (gy <= 65 || gy >= maxH) { vy *= -1; gy = Math.max(65, Math.min(maxH, gy)); }
      const sprite = gooseEl.querySelector('.goose-sprite');
      if (sprite) sprite.style.transform = vx < 0 ? 'scaleX(-1)' : 'scaleX(1)';
      gooseEl.style.left = gx + 'px';
      gooseEl.style.top  = gy + 'px';
      gooseRaf = requestAnimationFrame(stepGoose);
    }
    gooseRaf = requestAnimationFrame(stepGoose);
  };

  /* ══════════════════════════════════════════════════════════════
     23. /XXS CHAOS & BRAINROT LAB CONTROLLERS
  ══════════════════════════════════════════════════════════════ */
  const BRAINROT_STAGES = [
    'Stage 0: Touching Grass (Rare)',
    'Stage 2: Chronically Online VC Lurker',
    'Stage 4: Terminal /xxs General Chat Addict',
    'Stage 5: $GOOSE Insider Trader & Casino Whale',
    'Stage 99: Certified Sakura Emperor Main',
    'Stage Ω: Skibidi Ohio Rizzler Final Boss 💀',
  ];
  const SAVAGE_ROASTS = [
    'Mia scanned your command history: 412 failed robberies, 0 mythic pets, and your own squad voted to disown you.',
    'Your aura is so low that when you type "mia hunt", even the common Field Mouse runs back into the bushes.',
    'Bro lost 100% of their net worth on a 1.01x Crash and tried to apply for a Mia bank loan with 0 collateral.',
    'Certified /xxs legend: +999,999 Aura. Even Wick anti-nuke salutes when you join the voice channel.',
    'You check the Sunday Black Market countdown on a Tuesday at 4 AM. Please drink some water.',
    'DahGoose personally reviewed your profile and decided to tax your next 5 hunts by 50% just for the vibes.',
  ];

  window.scanAuraSubject = function(randomPick = false) {
    const inp = document.getElementById('aura-username');
    const samples = ['DahGoose', 'SakuraKitten', 'VCLurker99', 'MythicWhale', 'xX_Shadow_Xx', 'GooseEnjoyer'];
    let name = (inp?.value || '').trim();
    if (randomPick || !name) {
      name = pick(samples);
      if (inp) inp.value = name;
    }
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
    const isGoose = name.toLowerCase().includes('goose');
    const auraVal = isGoose ? 999999 : ((hash % 1800000) - 650000);
    const sign = auraVal >= 0 ? '+' : '';
    const stage = isGoose ? '👑 Founder / Supreme Honk Entity' : BRAINROT_STAGES[(hash + randInt(0, 5)) % BRAINROT_STAGES.length];
    const roast = isGoose ? 'Wait that\'s DahGoose. +999,999,999 Sakura Emperor Aura automatically deposited. 🪿👑' : pick(SAVAGE_ROASTS);

    document.getElementById('ar-user').textContent = `@${name}`;
    const scoreEl = document.getElementById('ar-score');
    if (scoreEl) {
      scoreEl.textContent = `${sign}${auraVal.toLocaleString()} Aura`;
      scoreEl.style.color = auraVal >= 0 ? 'var(--green)' : 'var(--red)';
    }
    document.getElementById('ar-brainrot').textContent = stage;
    document.getElementById('ar-roast').textContent = roast;
    window.miaxp?.grant(10);
  };

  window.copyAuraReceipt = function() {
    const u = document.getElementById('ar-user')?.textContent || '@user';
    const s = document.getElementById('ar-score')?.textContent || '0 Aura';
    const b = document.getElementById('ar-brainrot')?.textContent || 'Unknown';
    const r = document.getElementById('ar-roast')?.textContent || '';
    const txt = `🧾 **/xxs Official Aura & Brainrot Receipt**\n• **Subject:** ${u}\n• **Aura:** \`${s}\`\n• **Diagnosis:** ${b}\n> *${r}*`;
    window.copyText && window.copyText(txt, 'Aura Receipt');
  };

  // Supreme Court & Mugshot
  const COURT_CHARGES = [
    'Tax Evasion on 14.2M Mia Coins & Market Manipulation of $GOOSE',
    'Caught simping in #general at 3:42 AM without a VIP permit',
    'Attempting to rob DahGoose with a broken Wooden Sword',
    'Posting 14 mid memes in a row & begging for Mystery Crates',
    'Insider trading Ocean Relics outside of Sunday Black Market hours',
    'Going AFK in Voice Channel for 19 hours straight to farm XP',
  ];
  const COURT_AVIS = ['#01', '#02', '#03', '#04', '#05', '#06', '#07', '#08'];

  window.generateMugshot = function() {
    const inp = document.getElementById('court-username');
    let name = (inp?.value || '').trim() || `Suspect #${randInt(100,999)}`;
    document.getElementById('mugshot-avi').textContent = pick(COURT_AVIS);
    document.getElementById('mugshot-id').textContent = `/XXS DEPT. OF JUSTICE · CASE #${randInt(1000,9999)}`;
    document.getElementById('mugshot-name').textContent = `@${name}`;
    document.getElementById('mugshot-charge').textContent = `Charge: ${pick(COURT_CHARGES)}`;
    document.getElementById('mugshot-verdict').textContent = `Verdict: Awaiting Judge Gavel…`;
    window.miaxp?.grant(10);
  };

  window.judgeVerdict = function(type) {
    const vEl = document.getElementById('mugshot-verdict');
    const name = document.getElementById('mugshot-name')?.textContent || 'Suspect';
    window.playChaosPad && window.playChaosPad('gavel');
    if (type === 'guilty') {
      if (vEl) {
        vEl.style.color = 'var(--red)';
        vEl.textContent = `VERDICT: GUILTY // Sentenced to 24h in /xxs Alcatraz + 500 CR fine`;
      }
      window.showToast && window.showToast(`Gavel slammed! ${name} sent to /xxs Alcatraz.`);
    } else {
      window.miaWallet?.add(-100);
      if (vEl) {
        vEl.style.color = 'var(--green)';
        vEl.textContent = `VERDICT: CASE DISMISSED // Judge accepted a 100 CR bribe under the table`;
      }
      window.confetti && window.confetti(['★','✦','◆']);
    }
  };

  // Cursed Ship & Divorce Court
  const DIVORCE_OUTCOMES = [
    'Marriage lasts 48 minutes. User 1 takes 50% of the Mia Coins, User 2 gets custody of the Celestial Dragon.',
    'Soulmates in /xxs! Both get +20% Duo Hunt Synergy until someone steals a Mythic Crate.',
    'Toxic VC couple energy. Ends in a public /xxs Supreme Court lawsuit over $GOOSE shares.',
    'Prenup signed in Sakura Blood. Lasts 3 weeks until one of them forgets to feed the Kitsune.',
    '100% Certified Power Couple — DahGoose officiates the wedding in #wlc with free Nitro confetti.',
  ];

  window.calcCursedShip = function() {
    const u1 = (document.getElementById('ship-user1')?.value || '').trim() || 'DahGoose';
    const u2 = (document.getElementById('ship-user2')?.value || '').trim() || 'Mia';
    const shipName = (u1.slice(0, Math.ceil(u1.length / 2)) + u2.slice(Math.floor(u2.length / 2))).toLowerCase();
    const pct = randInt(1, 100);
    document.getElementById('ship-name').textContent = `"${shipName}" (${u1} × ${u2})`;
    document.getElementById('ship-pct').textContent = `${pct}% Compatibility [${pct >= 75 ? 'HIGH' : pct >= 40 ? 'MID' : 'CURSED'}]`;
    document.getElementById('ship-settlement').textContent = pick(DIVORCE_OUTCOMES);
    if (pct >= 75) window.confetti && window.confetti(['★','✦','◆']);
    window.miaxp?.grant(10);
  };

  // Web Audio VC Chaos Soundboard Pad
  window.playChaosPad = function(kind) {
    try {
      const c = window.miaSfx?.getCtx ? window.miaSfx.getCtx() : new (window.AudioContext || window.webkitAudioContext)();
      if (c.state === 'suspended') c.resume();
      const now = c.currentTime;

      const tone = (freq, endFreq, dur, type = 'sine', vol = 0.14, delay = 0) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, now + delay);
        if (endFreq && endFreq !== freq) {
          o.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + delay + dur);
        }
        g.gain.setValueAtTime(vol, now + delay);
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
        o.connect(g); g.connect(c.destination);
        o.start(now + delay);
        o.stop(now + delay + dur);
      };

      if (kind === 'ping') {
        // Classic Discord two-tone notification ping
        tone(987.77, 987.77, 0.08, 'sine', 0.16, 0);
        tone(1318.51, 1318.51, 0.22, 'sine', 0.16, 0.08);
        window.showToast && window.showToast('🔔 Check your Discord pings 👀');
      } else if (kind === 'vcjoin') {
        tone(440, 587.33, 0.09, 'triangle', 0.14, 0);
        tone(659.25, 880, 0.14, 'triangle', 0.14, 0.09);
        window.showToast && window.showToast('🎧 DahGoose joined your voice channel');
      } else if (kind === 'honk') {
        tone(310, 240, 0.18, 'sawtooth', 0.12, 0);
        tone(340, 220, 0.22, 'sawtooth', 0.12, 0.2);
      } else if (kind === 'boom') {
        tone(110, 28, 0.55, 'sine', 0.28, 0);
        tone(85, 24, 0.45, 'triangle', 0.18, 0);
      } else if (kind === 'gavel') {
        tone(180, 45, 0.14, 'square', 0.2, 0);
        tone(180, 45, 0.16, 'square', 0.22, 0.18);
      } else if (kind === 'wow') {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, f * 1.03, 0.18, 'sine', 0.1, i * 0.06));
      } else if (kind === 'jackpot') {
        [587.33, 739.99, 880, 1174.66, 1479.98].forEach((f, i) => tone(f, f, 0.15, 'triangle', 0.12, i * 0.07));
      } else if (kind === 'pipe') {
        [820, 1140, 1680, 2310].forEach((f) => tone(f, f * 0.92, 0.45, 'square', 0.06, 0));
      }
    } catch (e) {}
  };

  // DO NOT CLICK Red Troll Button
  let trollRunning = false;
  window.triggerDoNotClick = function() {
    if (trollRunning) return;
    trollRunning = true;
    const btn = document.getElementById('do-not-click-btn');
    window.playChaosPad && window.playChaosPad('boom');
    document.body.classList.add('troll-shake');
    if (btn) btn.textContent = '[ALERT] WICK ANTI-NUKE TRIGGERED: TRANSFERRING PETS TO DAHGOOSE... (3s)';

    setTimeout(() => {
      if (btn) btn.textContent = '[ALERT] DRAINING MIA COINS WALLET INTO $GOOSE... (2s)';
      window.playChaosPad && window.playChaosPad('honk');
    }, 1100);

    setTimeout(() => {
      document.body.classList.remove('troll-shake');
      window.playChaosPad && window.playChaosPad('jackpot');
      window.confetti && window.confetti(['★','✦','◆','●']);
      const bonus = 250;
      window.miaWallet?.add(bonus);
      window.miaxp?.grant(50);
      if (btn) btn.textContent = '[OK] Just kidding — DahGoose granted +250 CR';
      window.showToast && window.showToast('[!] You pressed the forbidden override! +250 CR & +50 XP');
      setTimeout(() => {
        if (btn) btn.textContent = '[!] OVERRIDE // DO NOT CLICK (ADMIN)';
        trollRunning = false;
      }, 4000);
    }, 2400);
  };

  /* ══════════════════════════════════════════════════════════════
     INIT ALL — hook observers for lazy sections
  ══════════════════════════════════════════════════════════════ */
  const lazyObs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      if (id === 'heatmap-grid') initHeatmap();
      if (id === 'foil-bar-wrap') initFoilBars();
    });
  }, { threshold: 0.1 });

  setTimeout(() => {
    ['heatmap-grid','foil-bar-wrap'].forEach(id => {
      const el = document.getElementById(id);
      if (el) lazyObs.observe(el);
    });
    renderSquadHistory();
    initHeatmap();
    initFoilBars();
  }, 500);

})();
