/**
 * live_db.js — Connects Mia Bot's mia.db live snapshot + GitHub auto-sync
 * to the website UI, Member Profile Inspector, Discord OAuth2 dropdown,
 * Leaderboards, Clans, Gazette Feed, and real MSX Stock Tickers.
 */

(function () {
  'use strict';

  let LIVE = window.MIA_LIVE || null;
  let activeBoard = 'wealth';
  let inspectedUid = null;

  const esc = (s) => String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  const fmtNum = (n) => Number(n || 0).toLocaleString();

  function fmtDuration(sec) {
    const s = Math.max(0, Math.floor(Number(sec || 0)));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
    return `${m}m ${s % 60}s`;
  }

  function fmtRelativeTime(unixSec) {
    if (!unixSec) return 'SNAPSHOT';
    const diff = Math.max(0, Math.floor(Date.now() / 1000 - unixSec));
    if (diff < 60) return `${diff}S AGO`;
    if (diff < 3600) return `${Math.floor(diff / 60)}M AGO`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}H AGO`;
    return `${Math.floor(diff / 86400)}D AGO`;
  }

  function titleCaseId(rawId) {
    if (!rawId) return 'None';
    return String(rawId)
      .replace(/_/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function resolveCatalogName(id) {
    const D = window.MIA_DATA || {};
    const pools = [D.pets, D.weapons, D.gems, D.shop, D.fish, D.black_market];
    for (const pool of pools) {
      if (!Array.isArray(pool)) continue;
      const hit = pool.find((x) => x.id === id);
      if (hit) return hit.name;
    }
    return titleCaseId(id);
  }

  function getLoggedInDiscordUser() {
    try {
      return window.discordAuth?.getUser?.() || null;
    } catch (_) {
      return null;
    }
  }

  function resolveUserLabel(uid) {
    const su = String(uid);
    const logged = getLoggedInDiscordUser();
    if (logged && String(logged.id) === su) {
      return {
        display: logged.global_name || logged.username,
        sub: `@${logged.username}`,
        av: logged.avatar
          ? `https://cdn.discordapp.com/avatars/${logged.id}/${logged.avatar}.webp?size=64`
          : null,
        isSelf: true,
      };
    }
    const mapped = LIVE?.usernames?.[su];
    if (mapped) {
      return {
        display: mapped.display || mapped.name || `User #${su.slice(-4)}`,
        sub: mapped.name ? `@${mapped.name}` : `ID:${su}`,
        av: mapped.av || null,
        isSelf: false,
      };
    }
    return {
      display: `MEMBER #${su.slice(-4)}`,
      sub: `ID:${su}`,
      av: null,
      isSelf: false,
    };
  }

  function cleanGazetteText(desc) {
    return String(desc || '').replace(/<@(\d+)>/g, (_, id) => {
      const info = resolveUserLabel(id);
      return info.display;
    });
  }

  /* ── 1. Global Telemetry Cards & Sync Badge ────────────────────────────── */
  function renderSummary() {
    if (!LIVE?.summary) return;
    const s = LIVE.summary;
    const map = {
      'ldb-users': fmtNum(s.users),
      'ldb-coins': `${(Number(s.total_coins || 0) / 1e6).toFixed(2)}M CR`,
      'ldb-pets': fmtNum(s.total_pets),
      'ldb-msgs': fmtNum(s.total_msgs),
      'ldb-vc': `${s.total_vc_hours} HRS`,
      'ldb-invites': fmtNum(s.verified_invites),
      'ldb-lottery': `${fmtNum(s.lottery_pot)} CR`,
      'ldb-clans': fmtNum(s.clans),
    };
    Object.entries(map).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    });

    const syncEl = document.getElementById('ldb-sync-status');
    if (syncEl) {
      syncEl.textContent = `DB SYNC // ${fmtRelativeTime(LIVE.updated_at)} · ${fmtNum(s.profiles_indexed)} PROFILES`;
    }
  }

  /* ── 2. Real MSX Stock Prices & Real Candle History Upgrade ────────────── */
  function syncLiveStocks() {
    if (!LIVE?.stocks?.length) return;
    const bySym = {};
    LIVE.stocks.forEach((st) => { bySym[st.sym] = st; });

    document.querySelectorAll('#stocks-grid .stock-cell').forEach((cell) => {
      const symEl = cell.querySelector('.stock-sym');
      if (!symEl) return;
      const sym = symEl.textContent.replace(/[^A-Z]/g, '');
      const liveSt = bySym[sym];
      if (!liveSt) return;

      const priceEl = cell.querySelector('.stock-price');
      if (priceEl) {
        const up = liveSt.chg >= 0;
        const sign = up ? '+' : '';
        priceEl.innerHTML = `${fmtNum(liveSt.price)} CR <span style="color:${up ? '#34d399' : '#f87171'};margin-left:6px;">(${sign}${liveSt.chg.toFixed(2)}%)</span>`;
      }

      const btn = cell.querySelector('.copy-btn');
      if (btn) {
        btn.setAttribute('onclick', `event.stopPropagation();window.openStockChart('${sym}',${liveSt.price})`);
      }
    });

    if (!window.__miaOrigOpenStockChart && typeof window.openStockChart === 'function') {
      window.__miaOrigOpenStockChart = window.openStockChart;
      window.openStockChart = function (sym, basePrice) {
        const hist = LIVE?.stock_history?.[sym];
        const modal = document.getElementById('chart-modal');
        const chart = modal?.querySelector('.candle-chart');
        if (!hist || hist.length < 3 || !modal || !chart) {
          return window.__miaOrigOpenStockChart(sym, basePrice);
        }

        const liveSt = bySym[sym];
        const titleEl = modal.querySelector('.chart-title');
        if (titleEl) {
          titleEl.textContent = `$${sym} — LIVE MSX (${liveSt ? fmtNum(liveSt.price) + ' CR' : ''})`;
        }

        const allPrices = hist.flatMap((c) => [c.h, c.l]);
        const minP = Math.min(...allPrices);
        const maxP = Math.max(...allPrices);
        const range = maxP - minP || 1;
        const H = 140;
        const yPct = (p) => ((maxP - p) / range) * H;

        chart.innerHTML = hist.map((c) => {
          const isUp = c.c >= c.o;
          const bodyTop = yPct(Math.max(c.o, c.c));
          const bodyH = Math.max(2, Math.abs(yPct(c.o) - yPct(c.c)));
          const wickTop = yPct(c.h);
          const wickH = Math.max(2, yPct(c.l) - wickTop);
          return `<div class="candle-col" style="justify-content:flex-start;position:relative;height:${H}px;" title="O:${c.o} H:${c.h} L:${c.l} C:${c.c}">
            <div class="candle-wick" style="position:absolute;left:50%;top:${wickTop}px;height:${wickH}px;"></div>
            <div class="candle-body ${isUp ? 'up' : 'down'}" style="position:absolute;left:15%;right:15%;top:${bodyTop}px;height:${bodyH}px;"></div>
          </div>`;
        }).join('');
        modal.classList.add('open');
      };
    }
  }

  /* ── 3. Member Telemetry Inspector (Self via Discord Login OR Lookup) ──── */
  function renderProfileInspector() {
    const card = document.getElementById('live-profile-card');
    if (!card || !LIVE) return;

    const logged = getLoggedInDiscordUser();
    const targetUid = inspectedUid || (logged ? String(logged.id) : (LIVE.leaderboards?.wealth?.[0]?.id || '1138466430476628069'));
    const p = LIVE.profiles?.[targetUid];
    const info = resolveUserLabel(targetUid);
    const isViewingSelf = logged && String(logged.id) === String(targetUid);

    if (!p) {
      card.innerHTML = `
        <div class="ldb-inspector-empty">
          <div class="mono" style="color:#c084fc;font-size:0.74rem;margin-bottom:6px;">// MEMBER NOT INDEXED YET</div>
          <div style="color:var(--fg-muted);font-size:0.86rem;">
            Discord ID <code class="mono">${esc(targetUid)}</code> has not logged commands or activity in <code class="mono">mia.db</code> yet.
          </div>
          ${!logged ? `<button class="btn btn-primary btn-sm" style="margin-top:14px;" type="button" onclick="window.discordLogin && window.discordLogin()">CONNECT DISCORD ACCOUNT</button>` : ''}
        </div>`;
      return;
    }

    const netWorth = (p.c || 0) + (p.b || 0);
    const rankLabel = (p.r || 'member').toUpperCase();
    const petsHtml = (p.tp || []).slice(0, 6).map(([aid, lvl, cnt, nick]) =>
      `<span class="ldb-chip"><span>${esc(nick || resolveCatalogName(aid))}</span><small>LV.${lvl} ×${cnt}</small></span>`
    ).join('') || '<span class="mono" style="opacity:0.45;font-size:0.74rem;">NO PETS RECORDED</span>';

    const invHtml = (p.il || []).slice(0, 6).map(([iid, qty]) =>
      `<span class="ldb-chip"><span>${esc(resolveCatalogName(iid))}</span><small>×${fmtNum(qty)}</small></span>`
    ).join('') || '<span class="mono" style="opacity:0.45;font-size:0.74rem;">EMPTY INVENTORY</span>';

    const stocksHtml = (p.st || []).map(([sym, sh]) =>
      `<span class="ldb-chip"><span>$${esc(sym)}</span><small>${fmtNum(sh)} SH</small></span>`
    ).join('');

    const badgesHtml = (p.bg || []).map((b) =>
      `<span class="ldb-badge-tag">${esc(titleCaseId(b))}</span>`
    ).join('');

    card.innerHTML = `
      <div class="ldb-prof-head">
        <div class="ldb-prof-ident">
          ${info.av
            ? `<img src="${esc(info.av)}" alt="${esc(info.display)}" class="ldb-prof-avi" />`
            : `<div class="ldb-prof-avi ldb-prof-avi-txt mono">${esc(info.display.slice(0, 2).toUpperCase())}</div>`}
          <div>
            <div class="ldb-prof-name">
              <span>${esc(info.display)}</span>
              <span class="ldb-rank-tag">${esc(rankLabel)}</span>
              ${isViewingSelf ? '<span class="ldb-self-tag">YOU</span>' : ''}
            </div>
            <div class="ldb-prof-meta mono">
              ${esc(info.sub)} · ID:${esc(targetUid)}${p.cl ? ` · CLAN: ${esc(p.cl)}` : ''}${p.ap ? ` · COMPANION: ${esc(resolveCatalogName(p.ap))}` : ''}
            </div>
            ${p.bio ? `<div class="ldb-prof-bio">"${esc(p.bio)}"</div>` : ''}
          </div>
        </div>
        <div class="ldb-prof-actions">
          ${!logged ? `<button class="btn btn-primary btn-sm" type="button" onclick="window.discordLogin && window.discordLogin()">LINK DISCORD</button>` : ''}
          ${logged && !isViewingSelf ? `<button class="btn btn-ghost btn-sm" type="button" onclick="window.miaLiveDb.inspectUser('${esc(logged.id)}')">VIEW MY STATS</button>` : ''}
        </div>
      </div>

      ${badgesHtml ? `<div class="ldb-badges-row">${badgesHtml}</div>` : ''}

      <div class="ldb-prof-kpis">
        <div class="ldb-kpi">
          <span class="ldb-kpi-lbl">NET WORTH</span>
          <span class="ldb-kpi-val">${fmtNum(netWorth)} CR</span>
          <span class="ldb-kpi-sub">CASH ${fmtNum(p.c)} · BANK ${fmtNum(p.b)}</span>
        </div>
        <div class="ldb-kpi">
          <span class="ldb-kpi-lbl">TEXT MESSAGES</span>
          <span class="ldb-kpi-val">${fmtNum(p.m || 0)}</span>
          <span class="ldb-kpi-sub">WEEKLY: ${fmtNum(p.mw || 0)}</span>
        </div>
        <div class="ldb-kpi">
          <span class="ldb-kpi-lbl">VOICE TIME</span>
          <span class="ldb-kpi-val">${fmtDuration(p.v || 0)}</span>
          <span class="ldb-kpi-sub">WEEKLY: ${fmtDuration(p.vw || 0)}</span>
        </div>
        <div class="ldb-kpi">
          <span class="ldb-kpi-lbl">OWO ZOO &amp; ITEMS</span>
          <span class="ldb-kpi-val">${fmtNum(p.pt || 0)} PETS</span>
          <span class="ldb-kpi-sub">${fmtNum(p.pu || 0)} UNIQUE · ${fmtNum(p.it || 0)} ITEMS</span>
        </div>
        <div class="ldb-kpi">
          <span class="ldb-kpi-lbl">STREAK &amp; INVITES</span>
          <span class="ldb-kpi-val">${fmtNum(p.s || 0)}D STREAK</span>
          <span class="ldb-kpi-sub">${fmtNum(p.iv || 0)} VERIFIED INVITES${p.es ? ` · ${p.es} ESSENCE` : ''}</span>
        </div>
      </div>

      <div class="ldb-prof-subgrids">
        <div class="ldb-subbox">
          <div class="ldb-subbox-title mono">// TOP ZOO COMPANIONS</div>
          <div class="ldb-chip-wrap">${petsHtml}</div>
        </div>
        <div class="ldb-subbox">
          <div class="ldb-subbox-title mono">// INVENTORY${stocksHtml ? ' &amp; MSX STOCKS' : ''}</div>
          <div class="ldb-chip-wrap">${invHtml}${stocksHtml}</div>
        </div>
      </div>
    `;
  }

  /* ── 4. Interactive Leaderboard / Clan / Gazette Matrix ────────────────── */
  function renderBoard() {
    const host = document.getElementById('ldb-table-wrap');
    if (!host || !LIVE) return;

    if (activeBoard === 'clans') {
      const clans = LIVE.clans || [];
      host.innerHTML = `
        <div class="ldb-clan-grid">
          ${clans.map((c, idx) => `
            <div class="ldb-clan-card" onclick="window.miaLiveDb.inspectUser('${esc(c.leader_id)}')" title="Click to inspect clan leader">
              <div class="ldb-clan-top">
                <span class="mono" style="color:#9c62fa;font-size:0.72rem;">#${String(idx + 1).padStart(2, '0')} // LV.${c.level}</span>
                <span class="ldb-rank-tag">${c.members} MEMBERS</span>
              </div>
              <div class="ldb-clan-name">${esc(c.name)}</div>
              <div class="ldb-clan-meta mono">
                TREASURY: <strong>${fmtNum(c.treasury)} CR</strong> · XP: ${fmtNum(c.xp)}
              </div>
              <div class="ldb-clan-leader mono">LEADER: ${esc(resolveUserLabel(c.leader_id).display)}</div>
            </div>
          `).join('')}
        </div>`;
      return;
    }

    if (activeBoard === 'gazette') {
      const items = LIVE.gazette || [];
      host.innerHTML = `
        <div class="ldb-gazette-list">
          ${items.map((g) => `
            <div class="ldb-gazette-row" onclick="window.miaLiveDb.inspectUser('${esc(g.uid)}')">
              <span class="ldb-rank-tag">${esc((g.type || 'EVENT').toUpperCase())}</span>
              <span class="ldb-gazette-msg">${esc(cleanGazetteText(g.desc).replace(/\*\*/g, ''))}</span>
              <span class="mono" style="font-size:0.68rem;color:var(--fg-faint);margin-left:auto;white-space:nowrap;">${fmtRelativeTime(g.ts)}</span>
            </div>
          `).join('')}
        </div>`;
      return;
    }

    const rows = LIVE.leaderboards?.[activeBoard] || [];
    if (!rows.length) {
      host.innerHTML = '<div class="mono" style="padding:24px;color:var(--fg-muted);">NO ENTRIES IN THIS CATEGORY</div>';
      return;
    }

    let headers = [];
    let renderCols = () => '';

    if (activeBoard === 'wealth') {
      headers = ['RANK', 'MEMBER', 'TIER / CLAN', 'CASH', 'NET WORTH'];
      renderCols = (r) => `
        <td><span class="ldb-rank-tag">${esc((r.rank || 'member').toUpperCase())}</span>${r.clan ? ` <span class="mono" style="font-size:0.68rem;color:var(--fg-muted);">${esc(r.clan)}</span>` : ''}</td>
        <td class="mono">${fmtNum(r.cash)} CR</td>
        <td class="mono" style="color:#d8b4fe;font-weight:700;">${fmtNum(r.net)} CR</td>`;
    } else if (activeBoard === 'messages') {
      headers = ['RANK', 'MEMBER', 'CLAN', 'WEEKLY', 'ALL-TIME'];
      renderCols = (r) => `
        <td class="mono" style="font-size:0.72rem;color:var(--fg-muted);">${esc(r.clan || '—')}</td>
        <td class="mono">${fmtNum(r.weekly)} MSGS</td>
        <td class="mono" style="color:#d8b4fe;font-weight:700;">${fmtNum(r.total)} MSGS</td>`;
    } else if (activeBoard === 'voice') {
      headers = ['RANK', 'MEMBER', 'CLAN', 'WEEKLY VC', 'TOTAL VC'];
      renderCols = (r) => `
        <td class="mono" style="font-size:0.72rem;color:var(--fg-muted);">${esc(r.clan || '—')}</td>
        <td class="mono">${fmtDuration(r.weekly)}</td>
        <td class="mono" style="color:#d8b4fe;font-weight:700;">${fmtDuration(r.sec)}</td>`;
    } else if (activeBoard === 'pets') {
      headers = ['RANK', 'MEMBER', 'HIGHEST PET', 'UNIQUE', 'TOTAL CAUGHT'];
      renderCols = (r) => {
        const topName = r.top && r.top[0] ? `${resolveCatalogName(r.top[0])} (LV.${r.top[1]})` : '—';
        return `
          <td class="mono" style="font-size:0.72rem;color:var(--fg-muted);">${esc(topName)}</td>
          <td class="mono">${fmtNum(r.unique)} / 80</td>
          <td class="mono" style="color:#d8b4fe;font-weight:700;">${fmtNum(r.total)}</td>`;
      };
    } else if (activeBoard === 'invites') {
      headers = ['RANK', 'MEMBER', 'CLAN', 'VERIFIED INVITES'];
      renderCols = (r) => `
        <td class="mono" style="font-size:0.72rem;color:var(--fg-muted);">${esc(r.clan || '—')}</td>
        <td class="mono" style="color:#d8b4fe;font-weight:700;">${fmtNum(r.count)} INVITES</td>`;
    }

    host.innerHTML = `
      <div class="ldb-table-scroll">
        <table class="ldb-table">
          <thead>
            <tr>${headers.map((h) => `<th>${h}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${rows.slice(0, 15).map((r, i) => {
              const u = resolveUserLabel(r.id);
              const isSelected = String(r.id) === String(inspectedUid);
              return `<tr class="${isSelected ? 'ldb-row-selected' : ''}" onclick="window.miaLiveDb.inspectUser('${esc(r.id)}')" title="Click to inspect full profile">
                <td class="mono" style="color:#9c62fa;font-weight:700;">#${String(i + 1).padStart(2, '0')}</td>
                <td>
                  <div class="ldb-user-cell">
                    <span class="ldb-user-name">${esc(u.display)}${u.isSelf ? ' <small class="ldb-self-tag">YOU</small>' : ''}</span>
                    <span class="ldb-user-id mono">${esc(u.sub)}</span>
                  </div>
                </td>
                ${renderCols(r)}
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function renderAll() {
    if (!LIVE) return;
    renderSummary();
    syncLiveStocks();
    renderProfileInspector();
    renderBoard();
  }

  function bindUi() {
    document.querySelectorAll('#ldb-tabs .ldb-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#ldb-tabs .ldb-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeBoard = btn.dataset.board || 'wealth';
        renderBoard();
      });
    });

    const lookupBtn = document.getElementById('ldb-lookup-btn');
    const lookupInp = document.getElementById('ldb-lookup-input');
    const runLookup = () => {
      const val = (lookupInp?.value || '').trim().replace(/[^0-9]/g, '');
      if (!val) {
        window.showToast?.('Enter a numeric Discord User ID');
        return;
      }
      window.miaLiveDb.inspectUser(val);
    };
    lookupBtn?.addEventListener('click', runLookup);
    lookupInp?.addEventListener('keydown', (e) => { if (e.key === 'Enter') runLookup(); });

    window.addEventListener('mia:discord-auth', () => {
      inspectedUid = null; // snap back to newly logged-in user
      renderAll();
    });
  }

  async function renderAccountPortal() {
    const host = document.getElementById('mia-account-portal');
    if (!host) return;
    const auth = window.discordAuth;
    const apiBase = auth?.getApiBase?.() || '';
    const user = auth?.getUser?.() || null;

    if (!apiBase) {
      host.innerHTML = `
        <div class="ldb-account-empty">
          <div class="mono" style="color:#d8b4fe;font-size:0.75rem;">// MIA 3.0 AUTHENTICATED ACCOUNT PORTAL</div>
          <p style="margin:8px 0 0;color:var(--fg-muted);font-size:0.86rem;">
            Static preview mode (zero OAuth tokens stored in <code>localStorage</code>). Host Mia Bot's HTTP portal (<code>/api/v1/auth/login</code>) and connect via <code>window.MIA_API_BASE</code> to inspect your live wallet, 80-pet zoo, RPG hero, clan & edit your Discord bio securely with HttpOnly cookies + CSRF.
          </p>
        </div>`;
      return;
    }

    if (!user) {
      host.innerHTML = `
        <div class="ldb-account-empty" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
          <div>
            <div class="mono" style="color:#d8b4fe;font-size:0.75rem;">// PLAYER ACCOUNT DASHBOARD</div>
            <p style="margin:6px 0 0;color:var(--fg-muted);font-size:0.86rem;">
              Sign in with Discord via HttpOnly OAuth2 cookie session to view your live wallet, RPG level, pet collection & update profile settings.
            </p>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="portal-signin-btn">Sign in with Discord</button>
        </div>`;
      host.querySelector('#portal-signin-btn')?.addEventListener('click', () => auth.login());
      return;
    }

    host.innerHTML = `<div class="mono" style="padding:16px;color:var(--fg-muted);">⏳ Loading verified player profile from Mia backend…</div>`;
    try {
      const res = await fetch(`${apiBase}/api/v1/me/profile`, { credentials: 'include' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const p = await res.json();
      const ec = p.economy || {};
      const pr = p.profile || {};
      const pt = p.pets || {};
      const rpg = p.rpg || {};
      const cl = p.clan || null;
      const manageableGuilds = auth.getManageableGuilds?.() || [];
      const currentColor = /^#[0-9a-f]{6}$/i.test(pr.color || '') ? pr.color : '#F472B6';

      host.innerHTML = `
        <div class="ldb-account-grid">
          <div class="ldb-portal-header">
            <div class="ldb-account-head" style="display:flex;align-items:center;gap:12px;">
              <img src="${esc(p.discord?.avatar_url || '')}" alt="" class="discord-avatar-lg" />
              <div>
                <div class="mono" style="color:#d8b4fe;font-size:0.72rem;">// AUTHENTICATED PLAYER ACCOUNT</div>
                <h3 style="margin:4px 0 2px;">${esc(p.discord?.display_name || user.username)}</h3>
                <div class="mono" style="font-size:0.76rem;color:var(--fg-muted);">${esc(pr.reputation_tier || 'Newcomer')} • ${fmtNum(pr.reputation)} Rep • ${fmtNum(p.badges_count)} Badges ${pr.color ? `• Accent <span id="portal-color-chip" style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${esc(currentColor)};vertical-align:middle;"></span> ${esc(pr.color)}` : ''}</div>
              </div>
            </div>
            <button type="button" id="portal-logout-btn" class="btn btn-ghost btn-sm">Sign Out</button>
          </div>
          <div class="ldb-account-stats">
            <div><span class="mono">WALLET + BANK</span><strong>${fmtNum(ec.net_worth)} CR</strong><small>${fmtNum(ec.cash)} cash · ${fmtNum(ec.bank)} vault</small></div>
            <div><span class="mono">RPG HERO</span><strong>Lv.${fmtNum(rpg.level)} (${esc(rpg.class_id || 'none')})</strong><small>Spire Fl.${fmtNum(rpg.highest_floor)} · Prestige ${fmtNum(rpg.prestige)}</small></div>
            <div><span class="mono">PETS &amp; CLAN</span><strong>${fmtNum(pt.total_owned)} Pets (${fmtNum(pt.unique_species)} sp.)</strong><small>${cl ? `Clan: ${esc(cl.name)} (Lv.${cl.level})` : 'No Clan joined'}</small></div>
          </div>
          <form id="portal-settings-form" class="ldb-portal-form">
            <label for="portal-bio-input" class="mono" style="font-size:0.74rem;">PROFILE BIOGRAPHY &amp; ACCENT COLOR (MAX 240 CHARS — PROTECTED BY CSRF):</label>
            <div class="ldb-portal-row">
              <input id="portal-bio-input" class="ldb-portal-input" maxlength="240" value="${esc(pr.bio || '')}" placeholder="Write your Mia profile bio…" />
              <label for="portal-color-input" class="mono" style="font-size:0.74rem;">Accent:</label>
              <input id="portal-color-input" class="ldb-portal-color" type="color" value="${esc(currentColor)}" title="Pick custom embed accent color" />
              <button type="submit" class="btn btn-primary btn-sm">SAVE SETTINGS</button>
            </div>
            <p id="portal-save-status" class="ldb-portal-status" aria-live="polite"></p>
          </form>
          ${manageableGuilds.length ? `
          <div id="portal-staff-panel" class="ldb-staff-panel">
            <div class="ldb-staff-head">
              <div>
                <div class="mono" style="color:#d8b4fe;font-size:0.74rem;">// AUTHORIZED STAFF DASHBOARD (MODERATION · SMARTGUARD · AD CAMPAIGNS)</div>
              </div>
              <select id="portal-guild-select" class="ldb-portal-select" aria-label="Select manageable Discord server">
                ${manageableGuilds.map((g) => `<option value="${esc(g.id)}">${esc(g.name)} (${esc(g.id)})</option>`).join('')}
              </select>
            </div>
            <div id="portal-staff-body" class="mono" style="font-size:0.8rem;color:var(--fg-muted);">⏳ Loading live server analytics…</div>
          </div>` : ''}
        </div>`;

      host.querySelector('#portal-logout-btn')?.addEventListener('click', () => auth.logout?.());

      host.querySelector('#portal-settings-form')?.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const bioVal = host.querySelector('#portal-bio-input')?.value || '';
        const colorVal = host.querySelector('#portal-color-input')?.value || '';
        const statusEl = host.querySelector('#portal-save-status');
        try {
          const saveRes = await fetch(`${apiBase}/api/v1/me/settings`, {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              'X-Mia-CSRF': auth.getCsrf?.() || '',
            },
            body: JSON.stringify({ bio: bioVal, color: colorVal }),
          });
          if (!saveRes.ok) throw new Error(`Save failed (${saveRes.status})`);
          if (statusEl) statusEl.textContent = `Saved bio & accent ${colorVal.toUpperCase()} on Mia backend.`;
          window.showToast?.('✅ Profile settings & accent color saved on Mia backend!');
        } catch (err) {
          if (statusEl) statusEl.textContent = `Error: ${err.message}`;
          window.showToast?.(`❌ Could not save settings: ${err.message}`);
        }
      });

      async function loadGuildStaffDashboard(guildId) {
        const staffBody = host.querySelector('#portal-staff-body');
        if (!staffBody || !guildId) return;
        staffBody.innerHTML = `<div class="mono">⏳ Fetching Moderation, SmartGuard &amp; Ad Campaign telemetry…</div>`;
        try {
          const gRes = await fetch(`${apiBase}/api/v1/guild/${encodeURIComponent(guildId)}/stats`, { credentials: 'include' });
          if (!gRes.ok) {
            staffBody.innerHTML = `<div style="color:#fb7185;">Authorization rejected or unavailable (${gRes.status}).</div>`;
            return;
          }
          const g = await gRes.json();
          const mod = g.moderation_7d || {};
          const sg = g.smartguard || {};
          const sgProf = sg.profile || {};
          const camps = Array.isArray(g.campaigns) ? g.campaigns : [];
          const byMods = Array.isArray(mod.by_moderator) ? mod.by_moderator : [];
          const byActs = Array.isArray(mod.by_action) ? mod.by_action : [];

          staffBody.innerHTML = `
            <div class="ldb-staff-cards">
              <div class="ldb-staff-card">
                <h4>MODERATION (${fmtNum(mod.days || 7)} DAYS)</h4>
                <div>Total Cases: <strong>${fmtNum(mod.total_cases)}</strong></div>
                <div>Actions: <strong>${byActs.length ? byActs.slice(0, 3).map((a) => `${esc(a.action)}: ${fmtNum(a.cnt)}`).join(' · ') : 'None'}</strong></div>
                ${byMods.length ? `<ul class="ldb-staff-list">${byMods.slice(0, 3).map((m) => `<li>Mod ${esc(String(m.moderator_id))}: ${fmtNum(m.total_cases)} cases</li>`).join('')}</ul>` : '<div style="opacity:0.7;margin-top:4px;">No recent staff cases recorded.</div>'}
              </div>
              <div class="ldb-staff-card">
                <h4>SMARTGUARD ENGINE</h4>
                <div>Profile: <strong>${esc(String(sgProf.profile_mode || 'balanced').toUpperCase())}</strong> (${esc(String(sgProf.sensitivity || 'normal'))})</div>
                <div>Mode: <strong>${sgProf.simulation_mode ? 'DRY-RUN SIMULATION' : 'ACTIVE ENFORCEMENT'}</strong></div>
                <div>Thresholds: Warn ${fmtNum(sgProf.warn_score || 35)} · Mute ${fmtNum(sgProf.timeout_score || 60)} · Qtn ${fmtNum(sgProf.quarantine_score || 85)}</div>
                <div>24h Signals: <strong>${fmtNum(sg.total_24h)}</strong> · Quarantines: <strong>${fmtNum(sg.quarantines_24h)}</strong></div>
              </div>
              <div class="ldb-staff-card">
                <h4>AD CAMPAIGNS (${fmtNum(camps.length)})</h4>
                ${camps.length ? `<ul class="ldb-staff-list">${camps.slice(0, 3).map((c) => `<li><strong>${esc(c.label || 'Campaign')}</strong> (${esc(c.source || 'direct')}, ${c.is_live ? 'LIVE' : 'ENDED'}): ${fmtNum(c.joins_tracked ?? c.joins_count)} joins · ${fmtNum(c.retention_pct)}% retained · ${fmtNum(c.conversion_pct)}% active · ${fmtNum(c.flagged_risk_count)} risk</li>`).join('')}</ul>` : '<div style="opacity:0.7;margin-top:4px;">No advertising campaigns logged yet.</div>'}
              </div>
            </div>`;
        } catch (err) {
          staffBody.innerHTML = `<div style="color:#fb7185;">Failed to load guild dashboard: ${esc(err.message)}</div>`;
        }
      }

      const guildSel = host.querySelector('#portal-guild-select');
      if (guildSel && guildSel.value) {
        loadGuildStaffDashboard(guildSel.value);
        guildSel.addEventListener('change', () => loadGuildStaffDashboard(guildSel.value));
      }
    } catch (err) {
      host.innerHTML = `<div class="mono" style="padding:16px;color:#fb7185;">❌ Unable to load backend profile (${esc(err.message)}).</div>`;
    }
  }

  async function tryRemoteLiveRefresh() {
    if (location.protocol !== 'http:' && location.protocol !== 'https:') return;
    const apiBase = window.discordAuth?.getApiBase?.() || '';
    if (apiBase) {
      try {
        const res = await fetch(`${apiBase}/api/v1/public/telemetry`, { cache: 'no-store' });
        if (res.ok) {
          const t = await res.json();
          if (t && typeof t.total_users === 'number') {
            LIVE = LIVE || { summary: {} };
            LIVE.summary = LIVE.summary || {};
            LIVE.summary.users = t.total_users;
            LIVE.summary.total_coins = t.total_coins;
            LIVE.summary.clans = t.total_clans;
            LIVE.summary.total_pets = t.total_pets;
            if (Array.isArray(t.stocks) && t.stocks.length) LIVE.stocks = t.stocks;
            window.MIA_LIVE = LIVE;
            renderAll();
          }
        }
      } catch (_) {}
    }
    try {
      const res = await fetch(`./mia_live.json?t=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store' });
      if (!res.ok) return;
      const fresh = await res.json();
      if (fresh && fresh.profiles && (!LIVE || (fresh.updated_at || 0) >= (LIVE.updated_at || 0))) {
        LIVE = fresh;
        window.MIA_LIVE = fresh;
        renderAll();
      }
    } catch (_) {
      // keep bundled snapshot if mia_live.json is not hosted alongside
    }
  }

  window.miaLiveDb = {
    inspectUser(uid) {
      inspectedUid = String(uid);
      renderProfileInspector();
      renderBoard();
      document.getElementById('live-profile-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },
    refresh() {
      renderAll();
      renderAccountPortal();
    },
  };

  function init() {
    bindUi();
    renderAll();
    renderAccountPortal();
    window.addEventListener('mia:discord-auth', () => renderAccountPortal());
    tryRemoteLiveRefresh();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
