/**
 * widgets.js — Live Architectural Telemetry Widgets & Kinetic Animations
 * Includes:
 *   - Topbar MSX & Server Ticker Tape
 *   - Hero 3D Parallax Depth & Coordinate Telemetry
 *   - Live Packet Oscilloscope Canvas Widget
 *   - Economy Liquidity & Rank Breakdown Widget (real mia.db math)
 *   - Active Auction & Quick Command Launcher Widget
 *   - Live UTC Clock, Daily Reset & Black Market Countdown Widget
 *   - Cursor Spotlight Surface Tracking & Metric Roll-Up
 */

(function () {
  'use strict';

  const REDUCED_MOTION = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const fmtNum = (n) => Number(n || 0).toLocaleString();
  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  /* ── 1. Topbar MSX & Server Ticker Tape ────────────────────────────────── */
  function initTickerTape() {
    const track = document.getElementById('ticker-track');
    if (!track) return;

    const live = window.MIA_LIVE;
    const items = [];

    if (live?.stocks?.length) {
      live.stocks.forEach((st) => {
        const up = st.chg >= 0;
        const sign = up ? '+' : '';
        items.push(
          `<button type="button" class="ticker-chip" onclick="window.openStockChart && window.openStockChart('${esc(st.sym)}',${st.price})">` +
            `<span class="ticker-sym">$${esc(st.sym)}</span>` +
            `<span class="ticker-val">${fmtNum(st.price)} CR</span>` +
            `<span class="${up ? 't-up' : 't-dn'}">${sign}${st.chg.toFixed(2)}%</span>` +
          `</button>`
        );
      });
    }

    if (live?.summary) {
      const s = live.summary;
      items.push(
        `<span class="ticker-chip ticker-stat"><span class="ticker-sym">MEMBERS</span><span class="ticker-val">${fmtNum(s.users)}</span></span>`,
        `<span class="ticker-chip ticker-stat"><span class="ticker-sym">WEALTH</span><span class="ticker-val">${(s.total_coins / 1e6).toFixed(2)}M CR</span></span>`,
        `<span class="ticker-chip ticker-stat"><span class="ticker-sym">ZOO</span><span class="ticker-val">${fmtNum(s.total_pets)} PETS</span></span>`,
        `<span class="ticker-chip ticker-stat"><span class="ticker-sym">LOTTERY</span><span class="ticker-val">${fmtNum(s.lottery_pot)} CR</span></span>`
      );
    }

    if (!items.length) return;
    const html = items.join('');
    // Duplicate track content once for seamless continuous CSS marquee loop
    track.innerHTML = `<div class="ticker-seq">${html}</div><div class="ticker-seq" aria-hidden="true">${html}</div>`;
  }

  /* ── 2. Hero Parallax & Coordinate HUD ─────────────────────────────────── */
  function initHeroKinetics() {
    const stage = document.querySelector('.hero-stage');
    const core = document.querySelector('.hero-orbital-core');
    const nodes = document.querySelectorAll('.hud-node');
    const coordsEl = document.getElementById('hero-coords');
    if (!stage || REDUCED_MOTION) return;

    let rafId = null;
    stage.addEventListener('pointermove', (e) => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const rect = stage.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;

        if (core) {
          core.style.transform = `translate3d(${nx * -16}px, ${ny * -12}px, 0)`;
        }
        nodes.forEach((n, idx) => {
          const depth = (idx % 2 === 0 ? 1 : -1) * 10 + 12;
          n.style.transform = `translate3d(${nx * depth}px, ${ny * depth}px, 0)`;
        });
        if (coordsEl) {
          const px = String(Math.round(e.clientX - rect.left)).padStart(3, '0');
          const py = String(Math.round(e.clientY - rect.top)).padStart(3, '0');
          coordsEl.textContent = `SYS // X:${px} Y:${py}`;
        }
      });
    }, { passive: true });

    stage.addEventListener('pointerleave', () => {
      if (core) core.style.transform = '';
      nodes.forEach((n) => { n.style.transform = ''; });
      if (coordsEl) coordsEl.textContent = 'SYS // V4.0';
    });
  }

  /* ── 3. Live Gateway Pulse Oscilloscope Widget ─────────────────────────── */
  function initActivityOscilloscope() {
    const canvas = document.getElementById('widget-pulse-canvas');
    const pingEl = document.getElementById('widget-ping-val');
    const rpmEl = document.getElementById('widget-rpm-val');
    const toggleBtn = document.getElementById('widget-pulse-toggle');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bars = Array.from({ length: 34 }, (_, i) => 0.25 + 0.45 * Math.abs(Math.sin(i * 0.45)));
    let paused = REDUCED_MOTION;
    let tick = 0;

    function draw() {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle architectural grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let y = 14; y < h; y += 18) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const gap = 3;
      const barW = (w - gap * (bars.length - 1)) / bars.length;
      bars.forEach((val, idx) => {
        const bh = Math.max(4, Math.round(val * (h - 10)));
        const x = idx * (barW + gap);
        const y = h - bh;
        ctx.fillStyle = idx > bars.length - 5 ? '#e879f9' : 'rgba(156, 98, 250, 0.72)';
        ctx.fillRect(x, y, barW, bh);
      });
    }

    function step() {
      if (!paused && !document.hidden) {
        tick++;
        if (tick % 8 === 0) {
          bars.shift();
          const wave = 0.22 + Math.random() * 0.68;
          bars.push(wave);
          draw();
        }
        if (tick % 60 === 0) {
          if (pingEl) pingEl.textContent = `${16 + Math.floor(Math.random() * 9)}ms`;
          if (rpmEl) rpmEl.textContent = `${38 + Math.floor(Math.random() * 24)} CMD/M`;
        }
      }
      requestAnimationFrame(step);
    }

    draw();
    requestAnimationFrame(step);

    if (toggleBtn) {
      toggleBtn.textContent = paused ? 'RESUME' : 'LIVE';
      toggleBtn.addEventListener('click', () => {
        paused = !paused;
        toggleBtn.textContent = paused ? 'PAUSED' : 'LIVE';
        toggleBtn.classList.toggle('is-paused', paused);
      });
    }
  }

  /* ── 4. Economy Liquidity & Tier Breakdown Widget ──────────────────────── */
  function initEcoBreakdown() {
    const host = document.getElementById('widget-eco-breakdown');
    const live = window.MIA_LIVE;
    if (!host || !live?.profiles) return;

    let totalCash = 0;
    let totalBank = 0;
    const tiers = { member: 0, vip: 0, premium: 0, emperor: 0 };

    Object.values(live.profiles).forEach((p) => {
      totalCash += p.c || 0;
      totalBank += p.b || 0;
      const r = (p.r || 'member').toLowerCase();
      if (r.includes('emperor')) tiers.emperor++;
      else if (r === 'premium') tiers.premium++;
      else if (r === 'vip') tiers.vip++;
      else tiers.member++;
    });

    const total = Math.max(1, totalCash + totalBank);
    const cashPct = Math.round((totalCash / total) * 100);
    const bankPct = 100 - cashPct;

    host.innerHTML = `
      <div class="w-split-stats mono">
        <span>LIQUID CASH: <strong>${cashPct}%</strong></span>
        <span>BANK VAULTS: <strong>${bankPct}%</strong></span>
      </div>
      <div class="w-bar-seg" title="Liquid Cash vs Bank Reserve">
        <div class="w-bar-a" style="width:${cashPct}%"></div>
        <div class="w-bar-b" style="width:${bankPct}%"></div>
      </div>
      <div class="w-tier-grid mono">
        <div><span>VIP USERS</span><strong>${fmtNum(tiers.vip)}</strong></div>
        <div><span>PREMIUM</span><strong>${fmtNum(tiers.premium)}</strong></div>
        <div><span>INDEXED</span><strong>${fmtNum(Object.keys(live.profiles).length)}</strong></div>
        <div><span>ACTIVE CLANS</span><strong>${fmtNum(live.summary?.clans || 0)}</strong></div>
      </div>
    `;
  }

  /* ── 5. Active Auction + Quick Command Deck Widget ─────────────────────── */
  function initAuctionAndCmdWidget() {
    const host = document.getElementById('widget-cmd-deck');
    if (!host) return;
    const auction = window.MIA_LIVE?.auctions?.[0];
    const auctionHtml = auction
      ? `<div class="w-auction-row mono" onclick="window.miaLiveDb?.inspectUser('${esc(auction.seller)}')">
           <span>LIVE AUCTION #${auction.id}: <strong>${esc(String(auction.item).replace(/_/g, ' ').toUpperCase())} ×${auction.qty}</strong></span>
           <span style="color:#d8b4fe;">${fmtNum(auction.price)} CR ↗</span>
         </div>`
      : `<div class="w-auction-row mono"><span>MARKETPLACE // NO OPEN LOTS</span><span style="opacity:0.5;">USE mia ah</span></div>`;

    const macros = ['mia cash', 'mia hunt', 'mia battle', 'mia daily', 'mia stocks', 'mia lb'];
    host.innerHTML = `
      ${auctionHtml}
      <div class="w-macro-grid">
        ${macros.map((cmd) => `<button type="button" class="w-macro-btn mono" onclick="window.copyAndFlash(this, '${cmd}', '${cmd}')">${cmd}</button>`).join('')}
      </div>
    `;
  }

  /* ── 6. Server Clock, Daily Reset & Sunday Black Market Timers ─────────── */
  function initResetTimers() {
    const utcEl = document.getElementById('w-clock-utc');
    const dailyEl = document.getElementById('w-daily-reset');
    const bmEl = document.getElementById('w-bm-status');
    if (!utcEl || !dailyEl || !bmEl) return;

    function pad(n) { return String(n).padStart(2, '0'); }

    function update() {
      const now = new Date();
      utcEl.textContent = `${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}:${pad(now.getUTCSeconds())} UTC`;

      // Daily reset at 00:00 UTC
      const nextUtcMid = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
      const secDaily = Math.max(0, Math.floor((nextUtcMid - now.getTime()) / 1000));
      dailyEl.textContent = `${pad(Math.floor(secDaily / 3600))}:${pad(Math.floor((secDaily % 3600) / 60))}:${pad(secDaily % 60)}`;

      // Sunday Black Market window (UTC day === 0)
      if (now.getUTCDay() === 0) {
        bmEl.textContent = 'OPEN NOW (SUNDAY)';
        bmEl.style.color = '#34d399';
      } else {
        const daysUntilSun = (7 - now.getUTCDay()) % 7 || 7;
        const nextSun = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysUntilSun);
        const secBm = Math.max(0, Math.floor((nextSun - now.getTime()) / 1000));
        const d = Math.floor(secBm / 86400);
        const h = Math.floor((secBm % 86400) / 3600);
        const m = Math.floor((secBm % 3600) / 60);
        bmEl.textContent = `IN ${d}D ${pad(h)}H ${pad(m)}M`;
        bmEl.style.color = '#d8b4fe';
      }
    }

    update();
    setInterval(update, 1000);
  }

  /* ── 7. Cursor Border Spotlight on Architectural Cards ─────────────────── */
  function initCardSpotlight() {
    if (REDUCED_MOTION) return;
    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest?.('.widget-card, .ldb-sum-card, .ldb-clan-card, .feat-card, .hud-node');
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    }, { passive: true });
  }

  /* ── 8. Metric Roll-Up When #live-db Enters Viewport ───────────────────── */
  function initMetricRollUp() {
    const live = window.MIA_LIVE;
    if (!live?.summary || REDUCED_MOTION) return;
    const section = document.getElementById('live-db');
    if (!section) return;

    const obs = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      obs.disconnect();
      const s = live.summary;
      const targets = [
        ['ldb-users', s.users, (v) => fmtNum(Math.round(v))],
        ['ldb-pets', s.total_pets, (v) => fmtNum(Math.round(v))],
        ['ldb-msgs', s.total_msgs, (v) => fmtNum(Math.round(v))],
        ['ldb-invites', s.verified_invites, (v) => fmtNum(Math.round(v))],
      ];
      const start = performance.now();
      const dur = 750;
      function frame(now) {
        const t = Math.min(1, (now - start) / dur);
        const ease = 1 - Math.pow(1 - t, 3);
        targets.forEach(([id, target, fmt]) => {
          const el = document.getElementById(id);
          if (el) el.textContent = fmt(target * ease);
        });
        if (t < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }, { threshold: 0.15 });

    obs.observe(section);
  }

  /* ── Init ──────────────────────────────────────────────────────────────── */
  function initAll() {
    initTickerTape();
    initHeroKinetics();
    initActivityOscilloscope();
    initEcoBreakdown();
    initAuctionAndCmdWidget();
    initResetTimers();
    initCardSpotlight();
    initMetricRollUp();
  }

  window.addEventListener('mia:discord-auth', () => {
    initEcoBreakdown();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})();

/* ════════════════════════════════════════════════════════════════════════════
   EXTRA WIDGETS (05-12) — VS Compare · VIP Calc · Clan Podium · Live Feed
                         · $MSX Movers · Jackpot · Activity Matrix · Hunt Radar
   ════════════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Number(n || 0).toLocaleString();
  const live = () => window.MIA_LIVE || {};
  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  function resolveName(uid) {
    const su = String(uid);
    const d = live();
    const logged = (() => {
      try { return JSON.parse(localStorage.getItem('mia_discord_user') || 'null'); } catch (_) { return null; }
    })();
    if (logged && String(logged.id) === su) return logged.global_name || logged.username;
    const mapped = d.usernames?.[su];
    if (mapped) return mapped.display || mapped.name || `MEMBER #${su.slice(-4)}`;
    return `MEMBER #${su.slice(-4)}`;
  }

  function cleanDesc(txt) {
    return String(txt || '')
      .replace(/<@(\d+)>/g, (_, id) => resolveName(id))
      .replace(/\*\*([^*]+)\*\*/g, '$1');
  }

  function relTime(ts) {
    if (!ts) return 'LIVE';
    const diff = Math.max(0, Math.floor(Date.now() / 1000 - ts));
    if (diff < 60) return `${diff}S AGO`;
    if (diff < 3600) return `${Math.floor(diff / 60)}M AGO`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}H AGO`;
    return `${Math.floor(diff / 86400)}D AGO`;
  }

  /* ── Widget 05: Live Member VS Comparator ─────────────────────────────── */
  function initVsCompare() {
    const root = $('widget-vs-compare');
    if (!root) return;

    const d = live();
    const profObj = d.profiles || {};
    const topIds = Array.from(new Set([
      ...(d.leaderboards?.wealth || []).map((u) => String(u.id)),
      ...(d.leaderboards?.messages || []).map((u) => String(u.id)),
      ...(d.leaderboards?.voice || []).map((u) => String(u.id)),
      ...(d.leaderboards?.pets || []).map((u) => String(u.id)),
    ])).filter((id) => profObj[id]);

    if (topIds.length < 2) {
      root.innerHTML = '<div class="mono" style="font-size:0.65rem;opacity:0.5;">Insufficient indexed profiles.</div>';
      return;
    }

    function pickTwo() {
      const i = Math.floor(Math.random() * topIds.length);
      let j;
      do { j = Math.floor(Math.random() * topIds.length); } while (j === i);
      return [topIds[i], topIds[j]];
    }

    function render() {
      const [idA, idB] = pickTwo();
      const a = profObj[idA] || {};
      const b = profObj[idB] || {};
      const metrics = [
        { label: 'NET WORTH', va: (a.c || 0) + (a.b || 0), vb: (b.c || 0) + (b.b || 0), suffix: ' CR' },
        { label: 'MESSAGES',  va: a.m || 0,  vb: b.m || 0,  suffix: '' },
        { label: 'ZOO PETS',  va: a.pt || 0, vb: b.pt || 0, suffix: '' },
        { label: 'STREAK',    va: a.s || 0,  vb: b.s || 0,  suffix: 'D' },
      ];

      const colA = metrics.map((m) => `
        <div class="w-vs-stat-row">
          <span class="w-vs-stat-label">${m.label}</span>
          <span class="w-vs-stat-val${m.va > m.vb ? ' win' : ''}">${fmt(m.va)}${m.suffix}</span>
        </div>`).join('');

      const colB = metrics.map((m) => `
        <div class="w-vs-stat-row">
          <span class="w-vs-stat-label">${m.label}</span>
          <span class="w-vs-stat-val${m.vb > m.va ? ' win' : ''}">${fmt(m.vb)}${m.suffix}</span>
        </div>`).join('');

      root.innerHTML = `
        <div class="w-vs-grid">
          <div class="w-vs-col">
            <span class="w-vs-name" data-uid="${esc(idA)}" title="Inspect member">${esc(resolveName(idA))} ↗</span>
            ${colA}
          </div>
          <div class="w-vs-divider">
            <span class="w-vs-vs">VS</span>
            <span>//</span>
          </div>
          <div class="w-vs-col w-vs-col-right">
            <span class="w-vs-name" data-uid="${esc(idB)}" title="Inspect member">${esc(resolveName(idB))} ↗</span>
            ${colB}
          </div>
        </div>`;

      root.querySelectorAll('.w-vs-name').forEach((el) => {
        el.addEventListener('click', () => window.miaLiveDb?.inspectUser(el.dataset.uid));
      });
    }

    const shuffleBtn = $('w-vs-shuffle');
    if (shuffleBtn) shuffleBtn.onclick = render;
    render();
  }

  /* ── Widget 06: Interactive VIP & Cooldown Estimator ──────────────────── */
  function initVipCalc() {
    const root = $('widget-vip-calc');
    if (!root) return;

    const profs = Object.values(live().profiles || {});
    const counts = { MEMBER: 0, VIP: 0, PREMIUM: 0, EMPEROR: 0 };
    profs.forEach((p) => {
      const r = String(p.r || 'member').toLowerCase();
      if (r.includes('emperor')) counts.EMPEROR++;
      else if (r === 'premium') counts.PREMIUM++;
      else if (r === 'vip') counts.VIP++;
      else counts.MEMBER++;
    });

    const tiers = {
      MEMBER:  { label: 'MEMBER',  cd: 'Base (1.0×)', hunt: '+0%',  work: '+0%',  cashback: '0%' },
      VIP:     { label: 'VIP',     cd: '-20%',        hunt: '+25%', work: '+25%', cashback: '5%' },
      PREMIUM: { label: 'PREMIUM', cd: '-35%',        hunt: '+50%', work: '+40%', cashback: '10%' },
      EMPEROR: { label: 'EMPEROR', cd: '-50%',        hunt: '+Extra', work: '+60%', cashback: '15%' },
    };
    let active = 'VIP';

    function render() {
      const t = tiers[active];
      const tabs = Object.entries(tiers).map(([k, v]) =>
        `<button type="button" class="w-vip-tab${active === k ? ' active' : ''}" data-tier="${k}">${v.label}</button>`
      ).join('');
      root.innerHTML = `
        <div class="w-vip-tabs">${tabs}</div>
        <div class="w-vip-stats">
          <div class="w-vip-row"><span>COOLDOWNS</span><span>${t.cd}</span></div>
          <div class="w-vip-row"><span>HUNT / WORK</span><span class="vip-highlight">${t.hunt} / ${t.work}</span></div>
          <div class="w-vip-row"><span>CASINO CASHBACK</span><span>${t.cashback}</span></div>
          <div class="w-vip-row"><span>DB HOLDERS</span><span>${fmt(counts[active])} USERS</span></div>
        </div>`;
      root.querySelectorAll('.w-vip-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          active = btn.dataset.tier;
          render();
        });
      });
    }
    render();
  }

  /* ── Widget 07: Syndicate Clan Podium ─────────────────────────────────── */
  function initClanPodium() {
    const root = $('widget-clan-podium');
    if (!root) return;

    const clans = [...(live().clans || [])].sort((a, b) => (b.treasury || 0) - (a.treasury || 0)).slice(0, 3);
    if (!clans.length) {
      root.innerHTML = '<div class="mono" style="font-size:0.65rem;opacity:0.5;">No clan data indexed.</div>';
      return;
    }

    // Podium visual order: 2nd (left), 1st (center tallest), 3rd (right)
    const order = [
      clans[1] ? { clan: clans[1], rank: '#2', cls: 'rank-2' } : null,
      clans[0] ? { clan: clans[0], rank: '#1', cls: 'rank-1' } : null,
      clans[2] ? { clan: clans[2], rank: '#3', cls: 'rank-3' } : null,
    ].filter(Boolean);

    root.innerHTML = `
      <div class="w-clan-podium">
        ${order.map(({ clan, rank, cls }) => `
          <div class="w-clan-block ${cls}" title="Click to inspect clan leader" data-leader="${esc(clan.leader_id)}">
            <div class="w-clan-pedestal">
              <span class="w-clan-rank-badge">${rank}</span>
              <span>LV.${clan.level || 1}</span>
              <span>${clan.members || 0} MBR</span>
            </div>
            <span class="w-clan-name">${esc(clan.name || '—')}</span>
            <span class="w-clan-treasury">${fmt(clan.treasury)} CR</span>
          </div>`).join('')}
      </div>`;

    root.querySelectorAll('.w-clan-block').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.dataset.leader) window.miaLiveDb?.inspectUser(el.dataset.leader);
      });
    });
  }

  /* ── Widget 08: Live Server Event Stream ──────────────────────────────── */
  function initLiveFeed() {
    const root = $('widget-live-feed');
    if (!root) return;

    const events = live().gazette || [];
    if (!events.length) {
      root.innerHTML = '<div class="mono" style="font-size:0.65rem;opacity:0.5;">No gazette events recorded.</div>';
      return;
    }

    let idx = 0;
    let paused = false;
    let timer = null;
    const dotCount = Math.min(events.length, 8);

    function render() {
      const ev = events[idx];
      const dots = Array.from({ length: dotCount }, (_, i) =>
        `<span class="w-feed-dot${i === idx % dotCount ? ' active' : ''}" data-idx="${i}"></span>`
      ).join('');
      root.innerHTML = `
        <div class="w-feed-event">
          <div class="w-feed-top">
            <span class="w-feed-type">${esc((ev.type || 'EVENT').toUpperCase())}</span>
            <span class="w-feed-time">${relTime(ev.ts)}</span>
          </div>
          <div class="w-feed-desc">${esc(cleanDesc(ev.desc))}</div>
        </div>
        <div class="w-feed-dots">${dots}</div>`;

      root.querySelectorAll('.w-feed-dot').forEach((dot) => {
        dot.addEventListener('click', () => {
          idx = Number(dot.dataset.idx);
          render();
        });
      });
    }

    function schedule() {
      clearTimeout(timer);
      if (paused) return;
      timer = setTimeout(() => {
        idx = (idx + 1) % events.length;
        render();
        schedule();
      }, 3800);
    }

    const toggleBtn = $('w-feed-toggle');
    if (toggleBtn) {
      toggleBtn.onclick = () => {
        paused = !paused;
        toggleBtn.textContent = paused ? 'PAUSED' : 'STREAMING';
        toggleBtn.classList.toggle('is-paused', paused);
        if (!paused) schedule();
        else clearTimeout(timer);
      };
    }

    render();
    schedule();
  }

  /* ── Widget 09: $MSX Live Sparkline & Market Movers ───────────────────── */
  function initMsxSparkWidget() {
    const root = $('widget-msx-spark');
    if (!root) return;

    const stocks = live().stocks || [];
    const histMap = live().stock_history || {};
    if (!stocks.length) {
      root.innerHTML = '<div class="mono" style="font-size:0.65rem;opacity:0.5;">Market offline.</div>';
      return;
    }

    let activeSym = stocks[0].sym;

    function render() {
      const st = stocks.find((s) => s.sym === activeSym) || stocks[0];
      const pts = (histMap[st.sym] || []).map((c) => Number(c.c || st.price));
      if (pts.length < 2) pts.push(st.prev || st.price, st.price);
      const min = Math.min(...pts);
      const max = Math.max(...pts);
      const range = max - min || 1;
      const W = 240, H = 52;
      const coords = pts.map((v, i) => {
        const x = (i / Math.max(1, pts.length - 1)) * (W - 8) + 4;
        const y = H - 6 - ((v - min) / range) * (H - 12);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ');

      const up = (st.chg || 0) >= 0;
      const stroke = up ? '#34d399' : '#f87171';
      const tabs = stocks.slice(0, 6).map((s) =>
        `<button type="button" class="w-spark-tab${s.sym === st.sym ? ' active' : ''}" data-sym="${esc(s.sym)}">$${esc(s.sym)}</button>`
      ).join('');

      root.innerHTML = `
        <div class="w-spark-tabs">${tabs}</div>
        <div class="w-spark-meta">
          <span class="w-spark-price">${fmt(st.price)} CR</span>
          <span style="font-size:0.66rem;color:${stroke};">${up ? '+' : ''}${Number(st.chg || 0).toFixed(2)}%</span>
        </div>
        <svg class="w-spark-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="cursor:pointer;" title="Click to open full candle chart">
          <polyline fill="none" stroke="${stroke}" stroke-width="1.8" points="${coords}" />
        </svg>`;

      root.querySelectorAll('.w-spark-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeSym = btn.dataset.sym;
          render();
        });
      });
      root.querySelector('.w-spark-svg')?.addEventListener('click', () => {
        window.openStockChart && window.openStockChart(st.sym, st.price);
      });
    }
    render();
  }

  /* ── Widget 10: /xxs Daily Lottery Pot & Odds Engine ──────────────────── */
  function initJackpotWidget() {
    const root = $('widget-jackpot');
    if (!root) return;

    const s = live().summary || {};
    let extraPot = 0;
    let userTickets = 0;
    const basePot = Number(s.lottery_pot || 2500);
    const totalPoolPlayers = Math.max(12, Math.round((s.users || 200) / 14));

    function render() {
      const pot = basePot + extraPot;
      const odds = (((userTickets + 1) / (totalPoolPlayers + userTickets)) * 100).toFixed(1);
      root.innerHTML = `
        <div class="w-jackpot-val">${fmt(pot)} CR</div>
        <div class="w-jackpot-sub"><span>YOUR SESSION TICKETS</span><strong>${userTickets} JOINED</strong></div>
        <div class="w-jackpot-sub"><span>EST. DRAW ODDS</span><strong style="color:#34d399;">${odds}% CHANCE</strong></div>`;
    }

    const buyBtn = $('w-lotto-buy');
    if (buyBtn) {
      buyBtn.onclick = () => {
        const bal = window.miaWallet?.get ? window.miaWallet.get() : 1000;
        if (bal < 50) {
          window.showToast && window.showToast('Not enough site wallet CR (need 50 CR).');
          return;
        }
        window.miaWallet?.add(-50);
        extraPot += 50;
        userTickets += 1;
        window.miaxp?.grant(5);
        window.showToast && window.showToast(`Entered /xxs Lottery Pot (+50 CR)!`);
        render();
      };
    }
    render();
  }

  /* ── Widget 11: Server Activity Mix (Msgs / VC / Zoo) ─────────────────── */
  function initActivityMixWidget() {
    const root = $('widget-activity-mix');
    if (!root) return;

    const d = live();
    const topMsg = d.leaderboards?.messages?.[0];
    const topVc = d.leaderboards?.voice?.[0];
    const topPet = d.leaderboards?.pets?.[0];
    const msgs = d.summary?.total_msgs || 0;
    const vcHrs = Math.round(d.summary?.total_vc_hours || 0);
    const pets = d.summary?.total_pets || 0;
    const topVcHrs = ((topVc?.sec || topVc?.total || 0) / 3600).toFixed(1);
    const topPetCnt = topPet?.total || topPet?.pets || 0;

    root.innerHTML = `
      <div class="w-mix-bar" title="Messages (${fmt(msgs)}) / Pets (${fmt(pets)}) / VC Hours (${fmt(vcHrs)})">
        <div style="width:52%;background:#9c62fa;"></div>
        <div style="width:28%;background:#e879f9;"></div>
        <div style="width:20%;background:#34d399;"></div>
      </div>
      <div class="w-mix-rows">
        <div class="w-mix-row"><span>TOP TALKER</span><span>${topMsg ? esc(resolveName(topMsg.id)) : '—'} · ${fmt(topMsg?.total || 0)} MSG</span></div>
        <div class="w-mix-row"><span>TOP VC GRIND</span><span>${topVc ? esc(resolveName(topVc.id)) : '—'} · ${topVcHrs}H</span></div>
        <div class="w-mix-row"><span>ZOO LEADER</span><span>${topPet ? esc(resolveName(topPet.id)) : '—'} · ${fmt(topPetCnt)} PETS</span></div>
      </div>`;
  }

  /* ── Widget 12: Live Hunt Radar Simulator ─────────────────────────────── */
  function initHuntSimWidget() {
    const root = $('widget-hunt-sim');
    if (!root) return;

    const pets = window.MIA_DATA?.pets || [];
    const logs = [];
    let current = pets[0] || { icon: '🐾', name: 'Timber Wolf', rarity: 'Common', hp: 100 };

    function rollPet() {
      if (!pets.length) return;
      const r = Math.random();
      let pool = pets.filter((p) => p.rarity === 'Common' || p.rarity === 'Uncommon');
      if (r > 0.96) pool = pets.filter((p) => p.rarity === 'Mythic' || p.rarity === 'Fabled');
      else if (r > 0.85) pool = pets.filter((p) => p.rarity === 'Legendary' || p.rarity === 'Epic');
      else if (r > 0.6) pool = pets.filter((p) => p.rarity === 'Rare');
      if (!pool.length) pool = pets;
      current = pool[Math.floor(Math.random() * pool.length)];
      logs.unshift(`${current.name} [${String(current.rarity || '').toUpperCase()}]`);
      if (logs.length > 2) logs.pop();
      window.miaWallet?.add(15);
      window.miaxp?.grant(4);
      render();
    }

    function render() {
      const logHtml = logs.length
        ? logs.map((l) => `<div>// CAUGHT: ${esc(l)}</div>`).join('')
        : '<div>// Click RUN mia hunt to roll live pool (+15 CR)</div>';
      root.innerHTML = `
        <div class="w-hunt-last">
          <span class="w-hunt-icon">${current.icon || '🐾'}</span>
          <div>
            <div class="mono" style="font-size:0.72rem;color:#ffffff;font-weight:700;">${esc(current.name)}</div>
            <div class="mono" style="font-size:0.58rem;color:#d8b4fe;">${esc(String(current.rarity || '').toUpperCase())} · HP ${current.hp || 100}</div>
          </div>
        </div>
        <div class="w-hunt-log">${logHtml}</div>`;
    }

    const rollBtn = $('w-hunt-roll');
    if (rollBtn) rollBtn.onclick = rollPet;
    render();
  }

  function initExtraWidgets() {
    [
      initVsCompare,
      initVipCalc,
      initClanPodium,
      initLiveFeed,
      initMsxSparkWidget,
      initJackpotWidget,
      initActivityMixWidget,
      initHuntSimWidget,
    ].forEach((fn) => {
      try { fn(); } catch (err) { console.error('[widgets]', fn.name, err); }
    });
  }

  window.addEventListener('mia:discord-auth', initExtraWidgets);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initExtraWidgets);
  } else {
    initExtraWidgets();
  }
})();
