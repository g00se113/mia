/* ═══════════════════════════════════════════════════════════════════════════
   MIA BOT — /xxs peaking  |  Original Interactive Controller
   ═══════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const D = window.MIA_DATA || {
    stats: { commands_count: 452, pets_count: 80, fish_count: 28, shop_count: 21, weapons_count: 8 },
    pets: [], weapons: [], gems: [], shop: [], black_market: [], fish: [],
    commands: [], changelogs: [],
  };

  const STOCKS_BASE = [
    { sym: 'MIA',    name: 'Mia Bot Index',          icon: '🌸', price: 120.0, change:  2.4 },
    { sym: 'FISH',   name: 'Ocean Harvesters',       icon: '🎣', price:  45.0, change: -1.1 },
    { sym: 'CLAN',   name: 'Syndicate Clans',        icon: '🏰', price: 210.0, change:  4.2 },
    { sym: 'VAULT',  name: 'Central Reserve',        icon: '🏦', price: 480.0, change:  0.8 },
    { sym: 'CRYPTO', name: 'Meme Moon Coin',         icon: '🚀', price:  65.0, change: -5.3 },
    { sym: 'GOOSE',  name: 'DahGoose Honk Corp',     icon: '🪿', price: 350.0, change:  6.7 },
    { sym: 'OWO',    name: 'Sanctuary BioLabs',      icon: '🐾', price:  95.0, change:  3.1 },
    { sym: 'VEGAS',  name: 'Royal Casino Holdings',  icon: '🎰', price: 180.0, change: -2.0 },
  ];

  const $  = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);
  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  const escA = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const formatInlineCode = (s) =>
    esc(s).replace(/`([^`]+)`/g, '<code class="mono" style="background:rgba(244,114,182,0.12);color:var(--pink);padding:1px 5px;border-radius:4px;font-size:0.85em;">$1</code>');

  const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const fy = $('#footer-year');
  if (fy) fy.textContent = new Date().getFullYear();

  /* ── Toast & Clipboard ─────────────────────────────────────────────────── */
  const toastEl = $('#toast');
  let toastTimer = null;

  window.showToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  };

  window.copyText = (txt, label) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(txt).then(() => window.showToast(`Copied: ${label || txt}`));
    } else {
      window.showToast(txt);
    }
  };

  window.copyAndFlash = (btn, txt, label) => {
    const prev = btn.textContent;
    btn.textContent = '✓ copied';
    btn.classList.add('copied');
    setTimeout(() => {
      btn.textContent = prev;
      btn.classList.remove('copied');
    }, 1500);
    window.copyText(txt, label);
  };

  /* ── Mobile Navigation Drawer ──────────────────────────────────────────── */
  const mobileBtn    = $('#mobile-toggle');
  const mobileDrawer = $('#mobile-drawer');
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', () => mobileDrawer.classList.toggle('open'));
    mobileDrawer.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => mobileDrawer.classList.remove('open'));
    });
  }

  /* ── Scroll Progress & Active Section Highlight ────────────────────────── */
  const progressBar = $('#scroll-progress');
  const navSections = ['overview', 'live-db', 'grimoire', 'bestiary', 'fairplay', 'changelog', 'minigames', 'lore', 'chaos-lab', 'faq'];

  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar && max > 0) {
      progressBar.style.width = `${Math.min(100, Math.max(0, (y / max) * 100))}%`;
    }

    const ordered = navSections
      .map((id) => ({ id, el: document.getElementById(id) }))
      .filter((x) => x.el)
      .sort((a, b) => a.el.offsetTop - b.el.offsetTop);

    let current = '';
    for (const item of ordered) {
      if (y >= item.el.offsetTop - 220) current = item.id;
    }
    $$('.nav-link[data-section]').forEach((a) => {
      a.classList.toggle('active', a.dataset.section === current);
    });
  }, { passive: true });

  /* ── Mia Ambient Canvas (Floating Pink/Purple Motes + Mouse Parallax) ───── */
  (function initMiaCanvas() {
    const canvas = $('#bg-canvas');
    if (!canvas || prefersReducedMotion) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let W = 0;
    let H = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pointer = { x: -9999, y: -9999 };

    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width  = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    }, { passive: true });

    const COLORS = [
      [244, 114, 182], // Mia Pink
      [168,  85, 247], // Violet
      [245, 158,  11], // Gold sparkle
      [255, 255, 255], // Starlight
    ];

    const motes = Array.from({ length: 48 }, (_, i) => {
      const c = i % 9 === 0 ? COLORS[2] : i % 3 === 0 ? COLORS[1] : i % 2 === 0 ? COLORS[0] : COLORS[3];
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1.0 + Math.random() * 1.9,
        vx: (Math.random() - 0.5) * 0.28,
        vy: -0.12 - Math.random() * 0.25,
        alpha: 0.14 + Math.random() * 0.28,
        phase: Math.random() * Math.PI * 2,
        c,
      };
    });

    function frame() {
      if (document.hidden) {
        requestAnimationFrame(frame);
        return;
      }
      ctx.clearRect(0, 0, W, H);

      // Subtle connecting lines near pointer
      for (let i = 0; i < motes.length; i++) {
        const p = motes[i];
        p.phase += 0.015;
        p.x += p.vx + Math.sin(p.phase) * 0.18;
        p.y += p.vy;

        // Gentle repulsion/attraction aura around mouse
        const dx = pointer.x - p.x;
        const dy = pointer.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 170) {
          const pull = (1 - dist / 170) * 0.35;
          p.x += (dx / dist) * pull;
          p.y += (dy / dist) * pull;

          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = `rgba(244, 114, 182, ${(1 - dist / 170) * 0.12})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }

        if (p.y < -12) { p.y = H + 12; p.x = Math.random() * W; }
        if (p.x < -12) p.x = W + 12;
        if (p.x > W + 12) p.x = -12;

        const twinkle = 0.75 + Math.sin(p.phase * 1.8) * 0.25;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.c[0]}, ${p.c[1]}, ${p.c[2]}, ${(p.alpha * twinkle).toFixed(3)})`;
        ctx.fill();
      }

      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  })();

  /* ── Feature Card Mouse Spotlight ──────────────────────────────────────── */
  $$('.feat-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });

  /* ── Hero Typing Command Pill & Count-Up Telemetry ─────────────────────── */
  (function initHeroMotion() {
    const cmdTextEl = $('#hero-typing-cmd');
    const cmdPill   = $('#hero-cmd-pill');
    const SAMPLES = [
      'mia hunt',
      'mia battle @rival',
      'mia stocks',
      'mia musicwrapped',
      'mia bounties',
      'mia weaponcrate',
      'mia fish',
      'mia invites',
    ];
    let idx = 0;
    let currentCmd = SAMPLES[0];

    if (cmdPill) {
      cmdPill.addEventListener('click', () => window.copyText(currentCmd, currentCmd));
    }

    if (cmdTextEl && !prefersReducedMotion) {
      let charPos = SAMPLES[0].length;
      let deleting = true;

      function tick() {
        const target = SAMPLES[idx];
        currentCmd = target;
        if (deleting) {
          charPos--;
          cmdTextEl.textContent = target.slice(0, charPos);
          if (charPos <= 0) {
            deleting = false;
            idx = (idx + 1) % SAMPLES.length;
            setTimeout(tick, 260);
            return;
          }
          setTimeout(tick, 32);
        } else {
          const next = SAMPLES[idx];
          currentCmd = next;
          charPos++;
          cmdTextEl.textContent = next.slice(0, charPos);
          if (charPos >= next.length) {
            deleting = true;
            setTimeout(tick, 1800);
            return;
          }
          setTimeout(tick, 55);
        }
      }
      setTimeout(tick, 2000);
    }

    function animateCounter(el, target, formatted) {
      if (!el) return;
      if (prefersReducedMotion) {
        el.textContent = formatted ? target.toLocaleString() : String(target);
        return;
      }
      const start = performance.now();
      const dur = 1100;
      function step(now) {
        const t = Math.min((now - start) / dur, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        const val = Math.round(eased * target);
        el.textContent = formatted ? val.toLocaleString() : String(val);
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    animateCounter($('#stat-commands'), D.stats?.commands_count ?? D.commands.length ?? 452, false);
    animateCounter($('#stat-pets'),     D.stats?.pets_count     ?? D.pets.length     ?? 80,  false);
    animateCounter($('#stat-fish'),     D.stats?.fish_count     ?? D.fish.length     ?? 28,  false);
    animateCounter($('#stat-cap'),      1000, true);
  })();

  /* ── Scroll Reveal Observer ────────────────────────────────────────────── */
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        revealObs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

  $$('.reveal').forEach((el) => revealObs.observe(el));

  const cardObs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        const el = entry.target;
        const delay = Number(el.dataset.delay || 0);
        setTimeout(() => {
          el.classList.add('in-view');
          // Animate pet stat bars inside card once visible
          el.querySelectorAll('.stat-bar-fill[data-pct]').forEach((bar) => {
            bar.style.width = `${bar.dataset.pct}%`;
          });
        }, delay);
        cardObs.unobserve(el);
      }
    });
  }, { threshold: 0.04, rootMargin: '0px 0px -15px 0px' });

  function observeGridCards(container) {
    if (!container) return;
    Array.from(container.children).forEach((el, i) => {
      if (el.classList.contains('cmd-card') || el.classList.contains('pet-card') || el.classList.contains('item-card')) {
        el.dataset.delay = String(Math.min((i % 12) * 30, 260));
        if (prefersReducedMotion) {
          el.classList.add('in-view');
          el.querySelectorAll('.stat-bar-fill[data-pct]').forEach((b) => { b.style.width = `${b.dataset.pct}%`; });
        } else {
          cardObs.observe(el);
        }
      }
    });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     LIVE INTERACTIVE DISCORD SIMULATOR (Section 1)
  ══════════════════════════════════════════════════════════════════════════ */
  let squadIds = []; // shared with Squad Builder below
  let liveStocks = STOCKS_BASE.map((s) => ({ ...s }));
  let activeEmbedTab = 'welcome';

  const eChan   = $('#preview-channel');
  const eAuthor = $('#embed-author');
  const eTitle  = $('#embed-title');
  const eDesc   = $('#embed-desc');
  const eExtra  = $('#embed-extra');
  const eBanner = $('#embed-banner');
  const eFoot   = $('#embed-foot');
  const eCard   = $('#embed-card');
  const simBtn  = $('#sim-action-btn');

  function rollWeightedPet() {
    const pets = D.pets.filter((p) => p.rarity !== 'unobtainable');
    if (!pets.length) return { icon: '🦊', name: 'Sakura Kitsune', rarity: 'fabled', hp: 320, atk: 140, def: 80 };
    const weights = { common: 50, uncommon: 25, rare: 14, epic: 6, fabled: 3, mythic: 2 };
    const pool = [];
    pets.forEach((p) => {
      const w = weights[(p.rarity || 'common').toLowerCase()] || 5;
      for (let i = 0; i < w; i++) pool.push(p);
    });
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function simulateHuntEmbed() {
    const pet = rollWeightedPet();
    const xp  = 40 + Math.floor(Math.random() * 85);
    return {
      channel: '# ﹫ ﹒ ﹒ bots',
      author: '🐾 Mia · Wilderness Hunt Expedition',
      title: `${pet.icon || '🐾'} Encountered a ${pet.name}!`,
      desc: `You searched the <strong>/xxs peaking</strong> shrine grounds and caught a <strong>${esc(pet.rarity.toUpperCase())}</strong> companion!\n\n` +
            `Companion: ${pet.icon || ''} <strong>${esc(pet.name)}</strong>\n` +
            `Combat Roll: <code>HP ${pet.hp}</code> · <code>ATK ${pet.atk}</code> · <code>DEF ${pet.def}</code>\n` +
            `Squad XP Gained: <code>+${xp} XP</code>`,
      extraHtml: '',
      banner: false,
      foot: 'Mia · Cooldown: 30s · Equip Lucky Clover gem for +10% rare luck',
      btnLabel: '🐾 Run mia hunt again',
    };
  }

  function simulateBattleEmbed() {
    const allObtainable = D.pets.filter((p) => p.rarity !== 'unobtainable');
    let mySquad = squadIds.map((id) => D.pets.find((p) => p.id === id)).filter(Boolean);
    const customUsed = mySquad.length > 0;
    while (mySquad.length < 3 && allObtainable.length) {
      mySquad.push(allObtainable[Math.floor(Math.random() * allObtainable.length)]);
    }
    const enemySquad = Array.from({ length: 3 }, () =>
      allObtainable[Math.floor(Math.random() * allObtainable.length)] || { icon: '🐺', name: 'Shadow Wolf', atk: 60, hp: 160 }
    );

    const synergyActive = mySquad.length === 3;
    const mult = synergyActive ? 1.2 : 1.0;
    const teamPower = (arr, m) => arr.reduce((sum, p) => sum + ((p.hp || 50) * 0.4 + (p.atk || 20) * 1.4 + (p.def || 15)) * m, 0);

    const pScore = teamPower(mySquad, mult) * (0.88 + Math.random() * 0.25);
    const eScore = teamPower(enemySquad, 1.0) * (0.88 + Math.random() * 0.25);
    const won = pScore >= eScore;
    const reward = won ? Math.min(1000, 620 + Math.floor(Math.random() * 381)) : 120;
    const xp = won ? 240 : 75;

    return {
      channel: '# ⚔️ ﹒ arena',
      author: '⚔️ 3v3 OwO Squad Arena — Turn 3 Resolve',
      title: won
        ? (synergyActive ? '🌸 Victory! (+20% Synergy Active)' : '⚔️ Arena Victory!')
        : '🛡️ Defeat — Squad Regrouped',
      desc: (customUsed ? '<strong>Your Custom Squad:</strong>\n' : '<strong>Active 3-Pet Squad:</strong>\n') +
            mySquad.map((p) => `${p.icon || '🐾'} <strong>${esc(p.name)}</strong> <code>ATK ${Math.round((p.atk || 20) * mult)}</code>`).join('\n') +
            `\n\n<strong>Opposing Squad:</strong> ` +
            enemySquad.map((p) => `${p.icon || '🐾'} ${esc(p.name)}`).join(' · ') +
            `\n\n🪙 <strong>Reward:</strong> <code>+${reward.toLocaleString()} Mia Coins</code>${won ? ' <em>(1,000 Cap)</em>' : ''} + <code>+${xp} Pet XP</code>`,
      extraHtml: '',
      banner: false,
      foot: 'Mia · Cooldown: 45s · Build your own squad in Bestiary below',
      btnLabel: '⚔️ Simulate Another 3v3',
    };
  }

  function simulateFishEmbed() {
    const pool = D.fish.length ? D.fish : [{ icon: '🐟', name: 'Koi Spirit', rarity: 'rare', value: 450, description: 'Shimmers softly under shrine lanterns.' }];
    const catchItem = pool[Math.floor(Math.random() * pool.length)];
    return {
      channel: '# 🎣 ﹒ ocean-dock',
      author: '🎣 Mia · Ocean Fishing Cast',
      title: `${catchItem.icon || '🐟'} Reeled in ${catchItem.name}!`,
      desc: `Rarity: <code>${esc((catchItem.rarity || 'common').toUpperCase())}</code>\n` +
            `Merchant Value: <code>${Number(catchItem.value || 0).toLocaleString()} 🪙</code>\n\n` +
            `${esc(catchItem.description || 'Fresh catch from the shrine waters.')}`,
      extraHtml: '',
      banner: false,
      foot: 'Mia · 28 ocean relics · Cooldown: 45s',
      btnLabel: '🎣 Cast Line Again',
    };
  }

  function simulateStocksEmbed(stepMarket) {
    if (stepMarket) {
      liveStocks = liveStocks.map((s) => {
        const deltaPct = (Math.random() - 0.47) * 8.5;
        const newPrice = Math.max(12, +(s.price * (1 + deltaPct / 100)).toFixed(1));
        return { ...s, price: newPrice, change: +deltaPct.toFixed(1) };
      });
    }
    const gridHtml = `<div class="dc-live-grid">${liveStocks.map((s) => {
      const up = s.change >= 0;
      return `<div class="dc-mini-box">
        <strong>${s.icon} $${s.sym}</strong>
        <span>${s.price.toFixed(1)} 🪙</span>
        <span class="${up ? 'dc-up' : 'dc-down'}"> ${up ? '▲ +' : '▼ '}${s.change.toFixed(1)}%</span>
      </div>`;
    }).join('')}</div>`;

    return {
      channel: '# 📈 ﹒ msx-exchange',
      author: '📈 Mia Simulated Stock Exchange (MSX v3.5)',
      title: 'Live 5-Minute OHLC Board',
      desc: `Buy shares with <code>mia stock buy &lt;SYM&gt; &lt;amount/half/all&gt;</code> · View candlesticks with <code>mia chart GOOSE</code>:`,
      extraHtml: gridHtml,
      banner: false,
      foot: 'Mia · Profit cap: 1,000 🪙 safeguards active · Refreshes every 5m',
      btnLabel: '📈 Simulate 5m Candle Tick',
    };
  }

  const STATIC_EMBEDS = {
    welcome: {
      channel: '# ╰ゃ . ✈️ . wlc !',
      author: '🐱 Welcome to /xxs peaking!',
      title: 'A new member has arrived — Member #1610',
      desc:
        '<strong>─── ⋆⋅☆⋅⋆ ───── ⋆⋅☆⋅⋆ ───── ⋆⋅☆⋅⋆ ──────</strong>\n\n' +
        '🌸 <strong>﹒read the</strong> <code># ╰ゃ . rules</code>\n' +
        '🌷 <strong>﹒say hi in</strong> <code># ╰ゃ . 💬 . chat</code>\n' +
        '🐾 <strong>﹒start with</strong> <code>mia hunt</code> &amp; <code>mia daily</code>\n\n' +
        '<strong>⋆｡˚ ⊹ enjoy your stay ⊹ ˚｡⋆</strong>',
      extraHtml: '',
      banner: true,
      foot: '୨ৎ ﹒ /xxs peaking • founded by dahgoose • ping-free welcome embed',
      btnLabel: '',
    },
    invites: {
      channel: '# ╰ゃ . 🎁 . perks',
      author: '💌 /xxs peaking — Invite Rewards Hub',
      title: '🎀 INVITE REWARD TIERS',
      desc:
        'Invite real, active friends to <strong>/xxs peaking</strong> and unlock perks:\n\n' +
        '🌸 <strong>5 Valid Invites</strong> → Profile Decoration\n' +
        '💎 <strong>10 Valid Invites</strong> → Nitro Basic (1 Month)\n' +
        '👑 <strong>15 Valid Invites</strong> → Nitro Boost (1 Month)\n\n' +
        '<em>Bots &amp; leavers are automatically filtered. Check anytime with <code>mia invites</code>!</em>',
      extraHtml: '',
      banner: false,
      foot: 'Mia · Sapphire Suite · mia invites · mia top',
      btnLabel: '',
    },
    goose: {
      channel: '# 🏟️ ・ the-goose-pond-arena',
      author: '🪿 DahGoose Birthday Survival Arena — Trial 1',
      title: '🚦 HONK LIGHT, FREEZE LIGHT!',
      desc:
        '🟢 <strong>MEGA-DAHGOOSE TURNED AROUND — GREEN LIGHT!</strong>\n' +
        'Tap <strong>🏃 Sprint Forward</strong> before the pond sensors flip RED!\n\n' +
        '🥇 <strong>1st Place:</strong> Discord Nitro + <code>45,600</code> Coins + Golden Goose #001\n' +
        '🥈 <strong>2nd Place:</strong> Profile Decoration + <code>20,000</code> Coins\n' +
        '🥉 <strong>3rd Place:</strong> <code>10,000</code> Coins + Royal Flock Survivor',
      extraHtml: '',
      banner: false,
      foot: 'Mia · Multi-Round Event Engine · 5 Elimination Trials',
      btnLabel: '',
    },
  };

  function applyEmbedPayload(p) {
    if (!eCard) return;
    eCard.classList.add('is-updating');
    setTimeout(() => {
      if (eChan)   eChan.textContent   = p.channel;
      if (eAuthor) eAuthor.textContent = p.author;
      if (eTitle)  { eTitle.textContent = p.title; eTitle.style.display = p.title ? 'block' : 'none'; }
      if (eDesc)   eDesc.innerHTML     = p.desc;
      if (eExtra)  eExtra.innerHTML    = p.extraHtml || '';
      if (eFoot)   eFoot.textContent   = p.foot;
      if (eBanner) eBanner.style.display = p.banner ? 'block' : 'none';
      if (simBtn) {
        if (p.btnLabel) {
          simBtn.textContent = p.btnLabel;
          simBtn.style.display = 'inline-flex';
        } else {
          simBtn.style.display = 'none';
        }
      }
      eCard.classList.remove('is-updating');
    }, prefersReducedMotion ? 0 : 120);
  }

  window.showEmbed = (key, forceTick = false) => {
    activeEmbedTab = key;
    $$('.dc-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === key));
    if (key === 'hunt')        applyEmbedPayload(simulateHuntEmbed());
    else if (key === 'battle') applyEmbedPayload(simulateBattleEmbed());
    else if (key === 'fish')   applyEmbedPayload(simulateFishEmbed());
    else if (key === 'stocks') applyEmbedPayload(simulateStocksEmbed(forceTick));
    else                       applyEmbedPayload(STATIC_EMBEDS[key] || STATIC_EMBEDS.welcome);
  };

  if (simBtn) {
    simBtn.addEventListener('click', () => window.showEmbed(activeEmbedTab, true));
  }
  window.showEmbed('welcome');

  /* ══════════════════════════════════════════════════════════════════════════
     SECTION 2: COMMAND GRIMOIRE (423 Commands + Pagination)
  ══════════════════════════════════════════════════════════════════════════ */
  const COMMANDS = Array.isArray(D.commands) ? D.commands : [];
  const CAT_ORDER = [
    'Economy & Bounties',
    'OwO Pets & Battles',
    'Casino & Crime',
    'Fishing & Market',
    'Shop, Café & Black Market',
    'Clans & Social',
    'Arcade & Minigames',
    'Music & Wrapped',
    'Sapphire & Invites',
    'Moderation & Security',
    'Core & Channels',
    'General',
  ];

  const CAT_BADGE_MAP = {
    'Economy & Bounties': 'cat-economy',
    'OwO Pets & Battles': 'cat-pets',
    'Casino & Crime': 'cat-casino',
    'Fishing & Market': 'cat-fishing',
    'Shop, Café & Black Market': 'cat-shop',
    'Clans & Social': 'cat-clans',
    'Arcade & Minigames': 'cat-arcade',
    'Music & Wrapped': 'cat-music',
    'Sapphire & Invites': 'cat-invites',
    'Moderation & Security': 'cat-mod',
    'Core & Channels': 'cat-core',
    'General': 'cat-general',
  };

  const catCounts = { All: COMMANDS.length };
  COMMANDS.forEach((c) => { catCounts[c.category] = (catCounts[c.category] || 0) + 1; });

  let activeCmdCat  = 'All';
  let cmdQuery      = '';
  let cmdVisibleMax = 24;

  const cmdGrid   = $('#commands-grid');
  const cmdTabs   = $('#cmd-tabs');
  const cmdSearch = $('#cmd-search');
  const cmdCount  = $('#cmd-count');
  const cmdFoot   = $('#cmd-footer-bar');

  function renderCmdTabs() {
    if (!cmdTabs) return;
    const ordered = ['All', ...CAT_ORDER.filter((c) => catCounts[c])];
    Object.keys(catCounts).forEach((c) => { if (!ordered.includes(c)) ordered.push(c); });

    cmdTabs.innerHTML = '';
    ordered.forEach((cat) => {
      const btn = document.createElement('button');
      btn.className = 'tab-btn' + (activeCmdCat === cat ? ' active' : '');
      btn.textContent = cat === 'All' ? `All (${COMMANDS.length})` : `${cat} (${catCounts[cat] || 0})`;
      btn.addEventListener('click', () => {
        activeCmdCat = cat;
        cmdVisibleMax = cat === 'All' ? 24 : 999;
        renderCmdTabs();
        renderCommands();
      });
      cmdTabs.appendChild(btn);
    });
  }

  function renderCommands() {
    if (!cmdGrid) return;
    const q = cmdQuery.trim().toLowerCase();
    const filtered = COMMANDS.filter((c) => {
      if (activeCmdCat !== 'All' && c.category !== activeCmdCat) return false;
      if (!q) return true;
      return (
        c.name?.toLowerCase().includes(q) ||
        c.summary?.toLowerCase().includes(q) ||
        c.category?.toLowerCase().includes(q) ||
        (c.aliases || []).some((a) => a.toLowerCase().includes(q))
      );
    });

    const isAllUnfiltered = activeCmdCat === 'All' && !q;
    const shown = isAllUnfiltered ? filtered.slice(0, cmdVisibleMax) : filtered;

    if (cmdCount) {
      cmdCount.textContent = shown.length < filtered.length
        ? `${shown.length} of ${filtered.length} shown`
        : `${filtered.length} / ${COMMANDS.length}`;
    }

    if (!filtered.length) {
      cmdGrid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:48px 20px;color:var(--fg-muted);background:var(--bg-card);border:1px solid var(--line);border-radius:var(--radius-sm);">No commands matched "${esc(q)}".</div>`;
      if (cmdFoot) cmdFoot.innerHTML = '';
      return;
    }

    cmdGrid.innerHTML = shown.map((c) => {
      const badgeCls = CAT_BADGE_MAP[c.category] || 'cat-general';
      const usage    = c.usage || `mia ${c.name}`;
      const meta     = (c.aliases && c.aliases.length)
        ? `aliases: ${c.aliases.join(', ')}`
        : `module: ${c.module || 'core'}`;
      return `<div class="cmd-card">
        <div class="cmd-card-top">
          <span class="cmd-name">mia ${esc(c.name)}</span>
          <span class="cat-badge ${badgeCls}">${esc(c.category || 'General')}</span>
        </div>
        <div class="cmd-desc">${formatInlineCode(c.summary || 'Custom Mia command.')}</div>
        <div class="cmd-footer">
          <span class="cmd-meta" title="${esc(meta)}">${esc(meta)}</span>
          <button class="copy-btn" type="button" onclick="window.copyAndFlash(this, '${escA(usage)}', '${escA(usage)}')">copy</button>
        </div>
      </div>`;
    }).join('');

    observeGridCards(cmdGrid);

    if (cmdFoot) {
      if (isAllUnfiltered && shown.length < filtered.length) {
        cmdFoot.innerHTML = `
          <button class="btn btn-ghost btn-sm" id="load-more-cmds" type="button">
            Load +36 more (${filtered.length - shown.length} left)
          </button>
          <button class="btn btn-ghost btn-sm" id="show-all-cmds" type="button">
            Show all ${filtered.length} commands
          </button>`;
        $('#load-more-cmds')?.addEventListener('click', () => { cmdVisibleMax += 36; renderCommands(); });
        $('#show-all-cmds')?.addEventListener('click',  () => { cmdVisibleMax = filtered.length; renderCommands(); });
      } else {
        cmdFoot.innerHTML = '';
      }
    }
  }

  if (cmdSearch) {
    cmdSearch.addEventListener('input', (e) => {
      cmdQuery = e.target.value;
      renderCommands();
    });
  }

  window.jumpToCategory = (catName) => {
    activeCmdCat = catCounts[catName] ? catName : 'All';
    cmdVisibleMax = 999;
    renderCmdTabs();
    renderCommands();
    $('#grimoire')?.scrollIntoView({ behavior: 'smooth' });
  };

  renderCmdTabs();
  renderCommands();

  /* ══════════════════════════════════════════════════════════════════════════
     SECTION 3: BESTIARY, ARMORY & 3-PET SQUAD BUILDER
  ══════════════════════════════════════════════════════════════════════════ */
  const CAT_TABS = [
    { key: 'pets',         label: `[01] OWO PETS (${D.pets.length})` },
    { key: 'weapons',      label: `[02] WEAPONS & GEMS (${D.weapons.length + D.gems.length})` },
    { key: 'shop',         label: `[03] BOUTIQUE SHOP (${D.shop.length})` },
    { key: 'fish',         label: `[04] OCEAN RELICS (${D.fish.length})` },
    { key: 'black_market', label: `[05] BLACK MARKET (${D.black_market.length})` },
  ];

  let activeCatTab    = 'pets';
  let activeRarity    = 'all';
  let catQuery        = '';
  let petVisibleMax   = 16;

  const catGrid       = $('#catalog-grid');
  const catFootEl     = $('#cat-footer-bar');
  const catTabsEl     = $('#cat-tabs');
  const rarityBarEl   = $('#rarity-bar');
  const catSearchEl   = $('#cat-search');
  const catCountEl    = $('#cat-count');
  const squadSlotsEl  = $('#squad-slots');
  const squadStatsEl  = $('#squad-stats-line');
  const squadSynEl    = $('#squad-synergy');
  const squadBtnEl    = $('#squad-battle-btn');

  function updateSquadDock() {
    if (!squadSlotsEl) return;
    const picked = squadIds.map((id) => D.pets.find((p) => p.id === id)).filter(Boolean);
    const syn = picked.length === 3;
    const mult = syn ? 1.2 : 1.0;

    squadSlotsEl.innerHTML = [0, 1, 2].map((i) => {
      const p = picked[i];
      if (!p) return `<span class="squad-slot">Slot ${i + 1}</span>`;
      return `<button class="squad-slot filled" type="button" data-pet-id="${esc(p.id)}" data-pet-name="${esc(p.name)}" onclick="window.toggleSquadPet('${escA(p.id)}')" title="Click to remove">
        <span class="mono" style="color:#9c62fa;">//</span>
        <span>${esc(p.name)}</span>
        <span style="opacity:0.6;">✕</span>
      </button>`;
    }).join('');

    if (squadSynEl) {
      squadSynEl.textContent = syn ? '3 / 3 · +20% SYNERGY ACTIVE' : `${picked.length} / 3 Selected`;
      squadSynEl.classList.toggle('active', syn);
    }

    if (squadStatsEl) {
      if (!picked.length) {
        squadStatsEl.textContent = 'Select up to 3 OwO pets below to unlock +20% Synergy Stats & battle simulation';
      } else {
        const hp  = Math.round(picked.reduce((a, p) => a + (p.hp  || 0), 0) * mult);
        const atk = Math.round(picked.reduce((a, p) => a + (p.atk || 0), 0) * mult);
        const def = Math.round(picked.reduce((a, p) => a + (p.def || 0), 0) * mult);
        squadStatsEl.textContent = `Total Team Stats: HP ${hp.toLocaleString()} · ATK ${atk.toLocaleString()} · DEF ${def.toLocaleString()}${syn ? ' (+20% synergy bonus applied)' : ''}`;
      }
    }

    if (squadBtnEl) {
      squadBtnEl.style.display = picked.length > 0 ? 'inline-flex' : 'none';
    }
  }

  window.loadSquadByNames = (names) => {
    if (!Array.isArray(names)) return;
    const found = names.map((n) => D.pets.find((p) => p.name === n)?.id).filter(Boolean).slice(0, 3);
    if (found.length) {
      squadIds = found;
      updateSquadDock();
      if (activeCatTab === 'pets') renderCatalog();
    }
  };

  window.toggleSquadPet = (petId) => {
    const idx = squadIds.indexOf(petId);
    if (idx !== -1) {
      squadIds.splice(idx, 1);
    } else if (squadIds.length < 3) {
      squadIds.push(petId);
      const p = D.pets.find((x) => x.id === petId);
      if (p) window.showToast(`Added ${p.name} to 3v3 Squad`);
    } else {
      window.showToast('Squad full (3/3) — click a slot to swap');
      return;
    }
    updateSquadDock();
    if (activeCatTab === 'pets') renderCatalog();
  };

  if (squadBtnEl) {
    squadBtnEl.addEventListener('click', () => {
      window.showEmbed('battle');
      $('#discord-panel')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  function renderCatTabs() {
    if (!catTabsEl) return;
    catTabsEl.innerHTML = '';
    CAT_TABS.forEach((tab) => {
      const btn = document.createElement('button');
      btn.className = 'tab-btn' + (activeCatTab === tab.key ? ' active' : '');
      btn.textContent = tab.label;
      btn.addEventListener('click', () => {
        activeCatTab = tab.key;
        activeRarity = 'all';
        petVisibleMax = 16;
        renderCatTabs();
        renderRarityBar();
        renderCatalog();
      });
      catTabsEl.appendChild(btn);
    });
  }

  function renderRarityBar() {
    if (!rarityBarEl) return;
    if (activeCatTab !== 'pets' && activeCatTab !== 'fish') {
      rarityBarEl.style.display = 'none';
      return;
    }
    const src = activeCatTab === 'pets' ? D.pets : D.fish;
    const order = ['all', 'common', 'uncommon', 'rare', 'epic', 'legendary', 'fabled', 'mythic', 'unobtainable'];
    const present = new Set(src.map((x) => (x.rarity || 'common').toLowerCase()));
    const list = order.filter((r) => r === 'all' || present.has(r));

    rarityBarEl.innerHTML = '';
    list.forEach((r) => {
      const count = r === 'all' ? src.length : src.filter((x) => (x.rarity || 'common').toLowerCase() === r).length;
      const btn = document.createElement('button');
      btn.className = `rarity-btn r-${r}` + (activeRarity === r ? ' active' : '');
      btn.textContent = r === 'all' ? `ALL (${count})` : `${r.toUpperCase()} (${count})`;
      btn.addEventListener('click', () => {
        activeRarity = r;
        petVisibleMax = r === 'all' ? 16 : 999;
        renderRarityBar();
        renderCatalog();
      });
      rarityBarEl.appendChild(btn);
    });
    rarityBarEl.style.display = 'flex';
  }

  function renderCatalog() {
    if (!catGrid) return;
    const q = catQuery.trim().toLowerCase();
    if (catFootEl) catFootEl.innerHTML = '';

    if (activeCatTab === 'pets') {
      const list = D.pets.filter((p) => {
        const r = (p.rarity || 'common').toLowerCase();
        if (activeRarity !== 'all' && r !== activeRarity) return false;
        return !q || p.name?.toLowerCase().includes(q) || r.includes(q);
      });

      const isAllUnfiltered = activeRarity === 'all' && !q;
      const shown = isAllUnfiltered ? list.slice(0, petVisibleMax) : list;

      if (catCountEl) {
        catCountEl.textContent = shown.length < list.length
          ? `${shown.length} of ${list.length} shown`
          : `${list.length} / ${D.pets.length}`;
      }

      if (!list.length) {
        catGrid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:48px 20px;color:var(--fg-muted);background:var(--bg-card);border:1px solid var(--line);border-radius:var(--radius-sm);">No pets matched "${esc(q)}".</div>`;
        return;
      }

      const favList = (() => {
        try { return JSON.parse(localStorage.getItem('mia_favs') || '[]'); } catch (e) { return []; }
      })();

      catGrid.innerHTML = shown.map((p) => {
        const r = (p.rarity || 'common').toLowerCase();
        const hpPct  = Math.min(100, Math.max(4, Math.round(((p.hp  || 0) / 1000) * 100)));
        const atkPct = Math.min(100, Math.max(4, Math.round(((p.atk || 0) /  400) * 100)));
        const defPct = Math.min(100, Math.max(4, Math.round(((p.def || 0) /  260) * 100)));
        const inSq   = squadIds.includes(p.id);
        const isFav  = favList.includes(p.name);

        return `<div class="pet-card r-${esc(r)}" data-pet-name="${esc(p.name)}" data-fav-added="1" data-cmp-added="1">
          <div class="pet-header">
            <span class="pet-name"><span class="mono" style="color:#9c62fa;font-size:0.75rem;margin-right:6px;">//</span>${esc(p.name)}</span>
            <div style="display:flex;align-items:center;gap:6px;">
              <button class="fav-btn mono ${isFav ? 'active' : ''}" type="button" title="Favorite pet" onclick="window.toggleFav && window.toggleFav('${escA(p.name)}', this)">${isFav ? '★' : '☆'}</button>
              <span class="rarity-tag rt-${esc(r)}">${esc(r)}</span>
            </div>
          </div>
          <div class="stat-bars">
            <div class="stat-bar-row">
              <span class="stat-bar-label">HP</span>
              <div class="stat-bar-track"><div class="stat-bar-fill bar-hp" data-pct="${hpPct}"></div></div>
              <span class="stat-bar-val">${Number(p.hp || 0).toLocaleString()}</span>
            </div>
            <div class="stat-bar-row">
              <span class="stat-bar-label">ATK</span>
              <div class="stat-bar-track"><div class="stat-bar-fill bar-atk" data-pct="${atkPct}"></div></div>
              <span class="stat-bar-val">${Number(p.atk || 0).toLocaleString()}</span>
            </div>
            <div class="stat-bar-row">
              <span class="stat-bar-label">DEF</span>
              <div class="stat-bar-track"><div class="stat-bar-fill bar-def" data-pct="${defPct}"></div></div>
              <span class="stat-bar-val">${Number(p.def || 0).toLocaleString()}</span>
            </div>
          </div>
          <div class="pet-footer">
            <span class="sell-val mono">VAL // ${Number(p.value || 0).toLocaleString()} CR</span>
            <div style="display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end;">
              <button class="squad-add-btn ${inSq ? 'in-squad' : ''}" type="button" onclick="window.toggleSquadPet('${escA(p.id)}')" title="Add to 3v3 Squad">
                ${inSq ? '✓ SQUAD' : '+ SQUAD'}
              </button>
              <button class="compare-add-btn" type="button" data-pet-name="${esc(p.name)}" onclick="window.addToCompare && window.addToCompare('${escA(p.name)}')" title="Compare 2 Pets">VS</button>
              <button class="copy-btn" type="button" onclick="window.openRadarChart && window.openRadarChart('${escA(p.name)}')" title="6-Axis Stat Radar">RADAR</button>
              <button class="copy-btn" type="button" onclick="window.openShareCard && window.openShareCard('${escA(p.name)}')" title="Download Collector PNG Card">CARD</button>
              <button class="copy-btn" type="button" onclick="window.copyAndFlash(this, 'mia equippet ${escA(p.name)}', '${escA(p.name)}')">EQUIP</button>
            </div>
          </div>
        </div>`;
      }).join('');
      observeGridCards(catGrid);

      if (catFootEl && isAllUnfiltered && shown.length < list.length) {
        catFootEl.innerHTML = `
          <button class="btn btn-ghost btn-sm" id="load-more-pets" type="button">
            Load +20 more pets (${list.length - shown.length} left)
          </button>
          <button class="btn btn-ghost btn-sm" id="show-all-pets" type="button">
            Show all ${list.length} pets
          </button>`;
        $('#load-more-pets')?.addEventListener('click', () => { petVisibleMax += 20; renderCatalog(); });
        $('#show-all-pets')?.addEventListener('click',  () => { petVisibleMax = list.length; renderCatalog(); });
      }
      return;
    }

    if (activeCatTab === 'weapons') {
      const weps = D.weapons.filter((w) => !q || w.name?.toLowerCase().includes(q) || (w.desc || '').toLowerCase().includes(q));
      const gems = D.gems.filter((g) => !q || g.name?.toLowerCase().includes(q) || (g.description || '').toLowerCase().includes(q));
      if (catCountEl) catCountEl.textContent = `${weps.length + gems.length} / ${D.weapons.length + D.gems.length}`;

      const wHtml = weps.map((w) => `<div class="item-card">
        <div class="item-header">
          <span class="item-name"><span class="mono" style="color:#9c62fa;font-size:0.75rem;margin-right:6px;">//</span>${esc(w.name)}</span>
          <span class="rarity-tag tag-weapon">MYTHIC WEAPON</span>
        </div>
        <div class="item-desc">${esc(w.desc || w.passive || 'Mythic weapon forged for OwO arena battles.')}</div>
        <div class="item-footer">
          <span class="item-price">${esc(w.bonus || 'Combat Boost')}</span>
          <button class="copy-btn" type="button" onclick="window.copyAndFlash(this, 'mia equipweapon ${escA(w.id)}', '${escA(w.name)}')">EQUIP</button>
        </div>
      </div>`).join('');

      const gHtml = gems.map((g) => `<div class="item-card">
        <div class="item-header">
          <span class="item-name"><span class="mono" style="color:#9c62fa;font-size:0.75rem;margin-right:6px;">//</span>${esc(g.name)}</span>
          <span class="rarity-tag tag-gem">HUNTING GEM</span>
        </div>
        <div class="item-desc">${esc(g.description || '')}</div>
        <div class="item-footer">
          <span class="item-price">Durability: ${g.uses || 25} hunts</span>
          <button class="copy-btn" type="button" onclick="window.copyAndFlash(this, 'mia equip ${escA(g.id)}', '${escA(g.name)}')">EQUIP</button>
        </div>
      </div>`).join('');

      catGrid.innerHTML = wHtml + gHtml || `<div style="grid-column:1/-1;text-align:center;padding:48px;color:var(--fg-muted);">Nothing matched.</div>`;
      observeGridCards(catGrid);
      return;
    }

    if (activeCatTab === 'shop') {
      const list = D.shop.filter((s) => !q || s.name?.toLowerCase().includes(q) || (s.description || '').toLowerCase().includes(q));
      if (catCountEl) catCountEl.textContent = `${list.length} / ${D.shop.length}`;

      catGrid.innerHTML = list.map((s) => `<div class="item-card">
        <div class="item-header">
          <span class="item-name"><span class="mono" style="color:#9c62fa;font-size:0.75rem;margin-right:6px;">//</span>${esc(s.name)}</span>
          <span class="rarity-tag tag-shop">BOUTIQUE</span>
        </div>
        <div class="item-desc">${formatInlineCode(s.description || '')}</div>
        <div class="item-footer">
          <span class="item-price">${Number(s.price || 0).toLocaleString()} CR</span>
          <button class="copy-btn" type="button" onclick="window.copyAndFlash(this, 'mia buy ${escA(s.id)}', 'mia buy ${escA(s.id)}')">BUY</button>
        </div>
      </div>`).join('') || `<div style="grid-column:1/-1;text-align:center;padding:48px;color:var(--fg-muted);">No items matched.</div>`;
      observeGridCards(catGrid);
      return;
    }

    if (activeCatTab === 'fish') {
      const list = D.fish.filter((f) => {
        const r = (f.rarity || 'common').toLowerCase();
        if (activeRarity !== 'all' && r !== activeRarity) return false;
        return !q || f.name?.toLowerCase().includes(q) || r.includes(q) || (f.description || '').toLowerCase().includes(q);
      });
      if (catCountEl) catCountEl.textContent = `${list.length} / ${D.fish.length}`;

      catGrid.innerHTML = list.map((f) => {
        const r = (f.rarity || 'common').toLowerCase();
        return `<div class="item-card">
          <div class="item-header">
            <span class="item-name"><span class="mono" style="color:#9c62fa;font-size:0.75rem;margin-right:6px;">//</span>${esc(f.name)}</span>
            <span class="rarity-tag rt-${esc(r)}">${esc(r)}</span>
          </div>
          <div class="item-desc">${esc(f.description || '')}</div>
          <div class="item-footer">
            <span class="item-price">VAL // ${Number(f.value || 0).toLocaleString()} CR</span>
            <button class="copy-btn" type="button" onclick="window.copyAndFlash(this, 'mia fish', 'mia fish')">MIA FISH</button>
          </div>
        </div>`;
      }).join('') || `<div style="grid-column:1/-1;text-align:center;padding:48px;color:var(--fg-muted);">No relics matched.</div>`;
      observeGridCards(catGrid);
      return;
    }

    if (activeCatTab === 'black_market') {
      const list = D.black_market.filter((b) => !q || b.name?.toLowerCase().includes(q) || (b.description || '').toLowerCase().includes(q));
      if (catCountEl) catCountEl.textContent = `${list.length} / ${D.black_market.length}`;

      catGrid.innerHTML = list.map((b) => `<div class="item-card">
        <div class="item-header">
          <span class="item-name"><span class="mono" style="color:#9c62fa;font-size:0.75rem;margin-right:6px;">//</span>${esc(b.name)}</span>
          <span class="rarity-tag tag-bm">BLACK MARKET</span>
        </div>
        <div class="item-desc">${formatInlineCode(b.description || '')}</div>
        <div class="item-footer">
          <span class="item-price">SUNDAY // ${Number(b.price || 0).toLocaleString()} CR</span>
          <button class="copy-btn" type="button" onclick="window.copyAndFlash(this, 'mia bm buy ${escA(b.id)}', 'mia bm buy ${escA(b.id)}')">BUY</button>
        </div>
      </div>`).join('') || `<div style="grid-column:1/-1;text-align:center;padding:48px;color:var(--fg-muted);">Nothing matched.</div>`;
      observeGridCards(catGrid);
    }
  }

  if (catSearchEl) {
    catSearchEl.addEventListener('input', (e) => {
      catQuery = e.target.value;
      renderCatalog();
    });
  }

  window.jumpToCatalog = (tabKey) => {
    activeCatTab = tabKey || 'pets';
    activeRarity = 'all';
    catQuery = '';
    if (catSearchEl) catSearchEl.value = '';
    renderCatTabs();
    renderRarityBar();
    renderCatalog();
    $('#bestiary')?.scrollIntoView({ behavior: 'smooth' });
  };

  updateSquadDock();
  renderCatTabs();
  renderRarityBar();
  renderCatalog();

  /* ══════════════════════════════════════════════════════════════════════════
     SECTION 5: CHANGELOG TIMELINE
  ══════════════════════════════════════════════════════════════════════════ */
  const tlEl = $('#changelog-timeline');
  if (tlEl && Array.isArray(D.changelogs)) {
    tlEl.innerHTML = D.changelogs.map((rel) => {
      const bullets = (rel.entries || []).map((e) =>
        `<li><span class="tl-emoji mono" style="color:#9c62fa;">//</span><span>${formatInlineCode(e.text || '')}</span></li>`
      ).join('');
      return `<article class="timeline-entry">
        <div class="tl-head">
          <span class="tl-ver">v${esc(rel.version || '?')}</span>
          <span class="tl-date">${esc(rel.date || '')}</span>
        </div>
        <h3 class="tl-title">${esc(rel.label || 'Release Update')}</h3>
        <ul class="tl-items">${bullets}</ul>
      </article>`;
    }).join('');

    $$('.timeline-entry').forEach((el) => {
      if (prefersReducedMotion) el.classList.add('in-view');
      else revealObs.observe(el);
    });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     QUICK SEARCH COMMAND PALETTE (⌘K / Ctrl+K / /)
  ══════════════════════════════════════════════════════════════════════════ */
  const palOverlay = $('#palette-overlay');
  const palInput   = $('#palette-input');
  const palList    = $('#palette-list');
  const palOpenBtn = $('#open-palette-btn');

  let palSelected = 0;
  let palResults  = [];

  const SECTION_JUMPS = [
    { kind: 'Section', title: 'Overview & Live Simulator', desc: 'Try Hunt, 3v3 Battle, Fish Cast & MSX Tickers', action: () => $('#overview')?.scrollIntoView({ behavior: 'smooth' }) },
    { kind: 'Section', title: 'Command Grimoire (452)',    desc: 'Search all non-AI Mia commands',                action: () => $('#grimoire')?.scrollIntoView({ behavior: 'smooth' }) },
    { kind: 'Section', title: 'Bestiary & Squad Builder',  desc: 'Browse 80 pets, 8 weapons, 28 fish & boutique', action: () => $('#bestiary')?.scrollIntoView({ behavior: 'smooth' }) },
    { kind: 'Section', title: 'VIP Tiers, Cooldowns & MSX',desc: 'VIP perks, 1,000-coin caps & live tickers',     action: () => $('#fairplay')?.scrollIntoView({ behavior: 'smooth' }) },
    { kind: 'Section', title: 'Changelog Timeline',        desc: 'Release notes up to v4.0.0',                    action: () => $('#changelog')?.scrollIntoView({ behavior: 'smooth' }) },
    { kind: 'Section', title: 'Minigames Arcade (14 Tabs)',desc: 'Gacha, Guess Song, Mines, Blackjack, Fishing',  action: () => $('#minigames')?.scrollIntoView({ behavior: 'smooth' }) },
    { kind: 'Section', title: '/xxs Chaos & Brainrot Lab', desc: 'Aura Scanner, Mugshot Court, Ship & Soundboard',action: () => $('#chaos-lab')?.scrollIntoView({ behavior: 'smooth' }) },
    { kind: 'Section', title: 'Mia Lore & Secret Hunt',    desc: 'Pinned origin lore + 5 hidden fragments',       action: () => $('#lore')?.scrollIntoView({ behavior: 'smooth' }) },
    { kind: 'Section', title: 'FAQ & QR Codes',            desc: 'Answers to common questions & invite QR codes', action: () => $('#faq')?.scrollIntoView({ behavior: 'smooth' }) },
  ];

  function buildPaletteItems(q) {
    const query = q.trim().toLowerCase();
    const out = [];

    if (!query) {
      out.push(...SECTION_JUMPS);
      COMMANDS.slice(0, 6).forEach((c) => {
        out.push({
          kind: c.category || 'Command',
          title: `mia ${c.name}`,
          desc: c.summary || '',
          action: () => window.copyText(c.usage || `mia ${c.name}`, `mia ${c.name}`),
        });
      });
      return out;
    }

    SECTION_JUMPS.forEach((s) => {
      if (s.title.toLowerCase().includes(query) || s.desc.toLowerCase().includes(query)) out.push(s);
    });

    for (const c of COMMANDS) {
      if (out.length >= 16) break;
      if (
        c.name?.toLowerCase().includes(query) ||
        c.summary?.toLowerCase().includes(query) ||
        (c.aliases || []).some((a) => a.toLowerCase().includes(query))
      ) {
        out.push({
          kind: c.category || 'Command',
          title: `mia ${c.name}`,
          desc: c.summary || '',
          action: () => window.copyText(c.usage || `mia ${c.name}`, `mia ${c.name}`),
        });
      }
    }

    for (const p of D.pets) {
      if (out.length >= 20) break;
      if (p.name?.toLowerCase().includes(query) || p.rarity?.toLowerCase().includes(query)) {
        out.push({
          kind: `Pet · ${(p.rarity || '').toUpperCase()}`,
          title: `${p.icon || '🐾'} ${p.name}`,
          desc: `HP ${p.hp} · ATK ${p.atk} · DEF ${p.def} — jump to Bestiary`,
          action: () => {
            catQuery = p.name;
            if (catSearchEl) catSearchEl.value = p.name;
            window.jumpToCatalog('pets');
          },
        });
      }
    }

    return out;
  }

  function renderPalette() {
    if (!palList) return;
    palResults = buildPaletteItems(palInput?.value || '');
    palSelected = Math.min(palSelected, Math.max(0, palResults.length - 1));

    if (!palResults.length) {
      palList.innerHTML = `<div style="padding:28px;text-align:center;color:var(--fg-faint);font-family:var(--mono);font-size:0.8rem;">No matching command, pet, or section.</div>`;
      return;
    }

    palList.innerHTML = palResults.map((item, i) => `
      <button class="palette-item ${i === palSelected ? 'selected' : ''}" type="button" data-idx="${i}">
        <div class="palette-item-left">
          <span class="palette-item-title">${esc(item.title)}</span>
          <span class="palette-item-desc">${esc(item.desc)}</span>
        </div>
        <span class="cat-badge cat-core">${esc(item.kind)}</span>
      </button>
    `).join('');

    palList.querySelectorAll('.palette-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const hit = palResults[Number(btn.dataset.idx)];
        closePalette();
        hit?.action?.();
      });
    });
  }

  function openPalette() {
    if (!palOverlay) return;
    palOverlay.classList.add('open');
    palSelected = 0;
    renderPalette();
    setTimeout(() => palInput?.focus(), 20);
  }

  function closePalette() {
    palOverlay?.classList.remove('open');
  }

  palOpenBtn?.addEventListener('click', openPalette);
  palOverlay?.addEventListener('click', (e) => {
    if (e.target === palOverlay) closePalette();
  });
  palInput?.addEventListener('input', () => {
    palSelected = 0;
    renderPalette();
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (palOverlay?.classList.contains('open')) closePalette();
      else openPalette();
      return;
    }

    if (palOverlay?.classList.contains('open')) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closePalette();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (palResults.length) {
          palSelected = (palSelected + 1) % palResults.length;
          renderPalette();
          palList?.querySelector('.palette-item.selected')?.scrollIntoView({ block: 'nearest' });
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (palResults.length) {
          palSelected = (palSelected - 1 + palResults.length) % palResults.length;
          renderPalette();
          palList?.querySelector('.palette-item.selected')?.scrollIntoView({ block: 'nearest' });
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const hit = palResults[palSelected];
        closePalette();
        hit?.action?.();
      }
      return;
    }

    const tag = document.activeElement?.tagName || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === '/' && cmdSearch) {
      e.preventDefault();
      cmdSearch.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => cmdSearch.focus(), 250);
    }
  });
})();

/* ═══════════════════════════════════════════════════════════════════════════
   MIA REWORK — Cursor glow, card tilt, magnetic buttons, text scramble
   ═══════════════════════════════════════════════════════════════════════════ */

(function initReworkEffects() {
  'use strict';
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

  /* ── Cursor glow blob ──────────────────────────────────────────────────── */
  const cursorGlow = document.getElementById('cursor-glow');
  if (cursorGlow) {
    let cx = window.innerWidth / 2, cy = window.innerHeight / 2;
    let tx = cx, ty = cy;
    document.addEventListener('mousemove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
    }, { passive: true });
    // Smooth follow
    (function tickCursor() {
      cx += (tx - cx) * 0.12;
      cy += (ty - cy) * 0.12;
      cursorGlow.style.left = cx + 'px';
      cursorGlow.style.top  = cy + 'px';
      requestAnimationFrame(tickCursor);
    })();
  }

  /* ── 3D Card Tilt on feature cards ────────────────────────────────────── */
  document.querySelectorAll('.feat-card').forEach((card) => {
    let raf = null;
    card.addEventListener('mousemove', (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rect  = card.getBoundingClientRect();
        const cx    = rect.left + rect.width  / 2;
        const cy    = rect.top  + rect.height / 2;
        const dx    = (e.clientX - cx) / (rect.width  / 2);
        const dy    = (e.clientY - cy) / (rect.height / 2);
        const rotX  = -dy * 7;
        const rotY  =  dx * 7;
        card.style.transform = `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateZ(4px)`;
        // spotlight position already tracked by existing pointermove
      });
    });
    card.addEventListener('mouseleave', () => {
      cancelAnimationFrame(raf);
      card.style.transform = '';
    });
  });

  /* ── Magnetic button pull effect ───────────────────────────────────────── */
  document.querySelectorAll('.btn-primary, .btn-ghost').forEach((btn) => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const cx   = rect.left + rect.width  / 2;
      const cy   = rect.top  + rect.height / 2;
      const dx   = e.clientX - cx;
      const dy   = e.clientY - cy;
      btn.style.transform = `translate(${dx * 0.14}px, ${dy * 0.14}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });

  /* ── Text scramble on section titles ──────────────────────────────────── */
  const CHARS = 'abcdefghijklmnopqrstuvwxyz!@#$%&?';
  function scrambleText(el) {
    if (el.children && el.children.length > 0) return;
    if (el.dataset.scrambling === '1') return;
    const original = el.dataset.original || el.textContent;
    el.dataset.original = original;
    el.dataset.scrambling = '1';
    let frame = 0;
    const totalFrames = 14;
    const interval = setInterval(() => {
      el.textContent = original.split('').map((ch, i) => {
        if (ch === ' ') return ' ';
        if (frame > (i / original.length) * totalFrames) return ch;
        return CHARS[Math.floor(Math.random() * CHARS.length)];
      }).join('');
      frame++;
      if (frame >= totalFrames) {
        el.textContent = original;
        el.dataset.scrambling = '0';
        clearInterval(interval);
      }
    }, 32);
  }

  document.querySelectorAll('.section-title').forEach((title) => {
    title.addEventListener('mouseenter', () => {
      title.querySelectorAll('.plain-word, .glow-text').forEach((el) => {
        scrambleText(el);
      });
    });
  });

  /* ── Stock cells flash on live update ──────────────────────────────────── */
  // Patch into the existing stocks tick — listen for DOM changes
  const stocksGrid = document.getElementById('stocks-grid');
  if (stocksGrid) {
    const mo = new MutationObserver((mutations) => {
      mutations.forEach((m) => {
        if (m.type === 'characterData' || m.type === 'childList') {
          const cell = m.target.closest?.('.stock-cell');
          if (!cell) return;
          const priceEl = cell.querySelector('.stock-price');
          if (!priceEl) return;
          const text = priceEl.textContent;
          const isUp   = text.includes('▲') || text.includes('+');
          const isDown = text.includes('▼') || text.includes('-');
          if (isUp || isDown) {
            cell.classList.remove('flash-up', 'flash-down');
            void cell.offsetWidth; // reflow
            cell.classList.add(isUp ? 'flash-up' : 'flash-down');
          }
        }
      });
    });
    mo.observe(stocksGrid, { subtree: true, characterData: true, childList: true });
  }

  /* ── Staggered card reveal with random delays ──────────────────────────── */
  // Add slight random delay variance to make card grids feel less uniform
  document.querySelectorAll('.cmd-card, .pet-card, .item-card').forEach((card, i) => {
    const base = Number(card.dataset.delay || 0);
    // Add a small jitter (up to ±30ms) so cards don't pop in perfectly synced
    card.dataset.delay = base + (Math.random() * 30 | 0);
  });

  /* ── Smooth section entrance direction variance ────────────────────────── */
  // Alternate reveal directions every other section
  document.querySelectorAll('.section').forEach((sec, i) => {
    sec.querySelectorAll('.reveal').forEach((el) => {
      if (i % 2 === 1) {
        el.style.transform = 'translateY(24px) translateX(8px)';
      }
    });
  });

  /* ── Active nav link underline animation ───────────────────────────────── */
  document.querySelectorAll('.nav-link').forEach((link) => {
    link.addEventListener('click', () => {
      link.style.transform = 'scale(0.95)';
      setTimeout(() => { link.style.transform = ''; }, 150);
    });
  });

})();
