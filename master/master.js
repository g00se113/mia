/**
 * master.js — Mia 3.0 Private Owner & Server Admin Dashboard (/mia/master/)
 * Strictly authenticated via server-side HttpOnly cookies + X-Mia-CSRF.
 * Zero mocked backend telemetry: clearly shows offline / unconfigured / 403 states.
 */
(function () {
  'use strict';

  const state = {
    user: null,
    csrf: '',
    apiBase: '',
    manageableGuilds: [],
    selectedGuildId: '',
    activeTab: 'overview',
    ownerOverview: null,
    ownerEconomy: null,
    ownerConfig: null,
    ownerDb: null,
    guildDashboard: null,
  };

  const OWNER_ONLY_TABS = new Set(['economy', 'database']);

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtTime(ts) {
    const n = Number(ts || 0);
    if (!n) return '-';
    try {
      return new Date(n * 1000).toISOString().replace('T', ' ').slice(0, 19) + 'Z';
    } catch (_) {
      return String(n);
    }
  }

  function fmtUptime(secs) {
    const s = Math.max(0, Number(secs || 0));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    return `${h}h ${m}m ${rem}s`;
  }

  function toast(msg, isError) {
    const area = document.getElementById('master-toast-area');
    if (!area) return;
    const node = document.createElement('div');
    node.className = 'master-toast' + (isError ? ' is-err' : '');
    node.textContent = String(msg);
    area.appendChild(node);
    setTimeout(() => node.remove(), 4200);
  }

  function getApiBase() {
    if (window.discordAuth && typeof window.discordAuth.getApiBase === 'function') {
      return window.discordAuth.getApiBase();
    }
    return '';
  }

  function getCsrf() {
    if (window.discordAuth && typeof window.discordAuth.getCsrf === 'function') {
      return window.discordAuth.getCsrf() || state.csrf;
    }
    return state.csrf;
  }

  async function apiJson(path, opts) {
    const base = getApiBase();
    if (!base) throw new Error('Backend API URL is not configured.');
    const method = (opts && opts.method) || 'GET';
    const headers = Object.assign({}, (opts && opts.headers) || {});
    if (method !== 'GET') {
      headers['Content-Type'] = 'application/json';
      headers['X-Mia-CSRF'] = getCsrf();
    }
    const res = await fetch(`${base}${path}`, {
      method,
      credentials: 'include',
      headers,
      body: opts && opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  }

  function setConnPill(text, cls) {
    const pill = document.getElementById('master-conn-pill');
    if (!pill) return;
    pill.textContent = text;
    pill.className = `hero-live-pill mono ${cls || 'conn-offline'}`;
  }

  function setLoginFeedback(kind, message) {
    const box = document.getElementById('master-login-feedback');
    if (!box) return;
    if (!message) {
      box.hidden = true;
      box.textContent = '';
      box.className = 'master-feedback mono';
      return;
    }
    const cls =
      kind === 'no-backend' ? 'is-warn'
        : (kind === 'redirecting' ? 'is-info' : 'is-err');
    box.className = `master-feedback mono ${cls}`;
    box.textContent = String(message);
    box.hidden = false;

    const apiInput = document.getElementById('master-api-input');
    if (apiInput && (kind === 'no-backend' || kind === 'backend-unavailable')) {
      apiInput.classList.add('is-attention');
      setTimeout(() => apiInput.classList.remove('is-attention'), 1800);
    }
  }

  function renderGate(mode, message) {
    const gate = document.getElementById('master-auth-gate');
    const ws = document.getElementById('master-workspace');
    const desc = document.getElementById('master-gate-desc');
    const loginBtn = document.getElementById('master-login-cta');
    const refreshBtn = document.getElementById('master-refresh-btn');
    const guildSel = document.getElementById('master-guild-select');
    if (ws) ws.hidden = true;
    if (gate) gate.hidden = false;
    if (refreshBtn) refreshBtn.hidden = true;
    if (guildSel) guildSel.hidden = true;

    if (desc && message) desc.textContent = message;
    if (loginBtn) {
      loginBtn.hidden = mode === 'forbidden';
      loginBtn.disabled = false;
      loginBtn.textContent = mode === 'no-backend' ? 'CONNECT BACKEND & SIGN IN' : 'SIGN IN WITH DISCORD';
    }
  }

  function updateBackendBoxUi() {
    const input = document.getElementById('master-api-input');
    const hint = document.getElementById('master-backend-status');
    const chip = document.getElementById('master-mode-chip');
    const base = getApiBase();
    if (input && !input.value && base) input.value = base;
    if (chip) {
      chip.textContent = base ? 'BACKEND ATTACHED' : 'STATIC PREVIEW';
      chip.className = `mono master-mode-chip ${base ? 'is-live' : ''}`.trim();
    }
    if (!hint) return;
    if (base) {
      hint.textContent = `Configured backend endpoint: ${base}`;
    } else {
      hint.textContent = 'Static preview mode: GitHub Pages hosts frontend only. Enter your HTTPS Mia 3.0 backend URL (or local http://127.0.0.1:8080) and click CONNECT BACKEND.';
    }
  }

  function switchTab(tabName) {
    const isFounder = Boolean(state.user && state.user.is_founder);
    if (OWNER_ONLY_TABS.has(tabName) && !isFounder) {
      toast('Bot Owner clearance required for this section.', true);
      return;
    }
    state.activeTab = tabName;
    document.querySelectorAll('.master-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.master-panel').forEach((panel) => {
      const active = panel.dataset.panel === tabName;
      panel.hidden = !active;
      panel.classList.toggle('active', active);
    });
    loadTabData(tabName);
  }

  function renderOverviewPanel() {
    const kpiWrap = document.getElementById('ov-kpis');
    const guildsWrap = document.getElementById('ov-guilds-table');
    const feedWrap = document.getElementById('ov-events-feed');
    const chip = document.getElementById('ov-status-tag');
    if (!kpiWrap || !guildsWrap || !feedWrap) return;

    const ov = state.ownerOverview;
    const gd = state.guildDashboard;

    if (ov) {
      const bot = ov.bot || {};
      const db = ov.database || {};
      const tele = ov.telemetry || {};
      if (chip) {
        chip.textContent = bot.online ? `ONLINE · v${bot.version || '3.0'}` : `API CONNECTED · BOT GATEWAY STANDBY`;
        chip.className = 'status-chip mono ' + (bot.online ? 'is-online' : 'is-standby');
      }
      kpiWrap.innerHTML = [
        { lbl: 'Bot Gateway', val: bot.online ? 'ONLINE' : 'STANDBY', sub: bot.latency_ms !== null ? `${bot.latency_ms} ms WS` : 'HTTP API ready' },
        { lbl: 'Uptime', val: fmtUptime(bot.uptime_seconds), sub: `${bot.cog_count || 0} cogs · ${bot.command_count || 0} slash cmds` },
        { lbl: 'Servers / Members', val: `${bot.guild_count || (ov.guilds || []).length}`, sub: `${bot.member_count || 0} live members · ${tele.total_users || 0} DB users` },
        { lbl: 'SQLite Health', val: db.healthy ? 'HEALTHY' : 'ERROR', sub: `${Math.round((db.db_size_bytes || 0) / 1024)} KB DB · ${(db.backups || []).length} backups` },
      ].map((k) => `<div class="kpi-card"><div class="kpi-label mono">${esc(k.lbl)}</div><div class="kpi-val">${esc(k.val)}</div><div class="kpi-sub">${esc(k.sub)}</div></div>`).join('');

      const guilds = ov.guilds && ov.guilds.length
        ? ov.guilds
        : state.manageableGuilds.map((g) => ({ id: g.id, name: g.name, member_count: '-' }));
      guildsWrap.innerHTML = guilds.length
        ? `<table class="dash-table"><thead><tr><th>Guild</th><th>ID</th><th>Members</th></tr></thead><tbody>${guilds.map((g) => `<tr><td>${esc(g.name)}</td><td class="mono">${esc(g.id)}</td><td>${esc(g.member_count)}</td></tr>`).join('')}</tbody></table>`
        : '<div class="feed-item">No live Gateway guilds attached in this HTTP process.</div>';

      const events = [
        ...(ov.recent_incidents || []).map((i) => ({ ts: i.timestamp, tag: `INCIDENT:${i.incident_type}`, msg: i.details })),
        ...(ov.recent_audit_logs || []).map((a) => ({ ts: a.created_at, tag: `AUDIT:${a.action}`, msg: `${a.actor_username} -> ${a.details}` })),
      ].sort((a, b) => Number(b.ts || 0) - Number(a.ts || 0)).slice(0, 18);

      feedWrap.innerHTML = events.length
        ? events.map((e) => `<div class="feed-item"><div class="feed-meta mono">${esc(e.tag)} · ${esc(fmtTime(e.ts))}</div><div>${esc(e.msg)}</div></div>`).join('')
        : '<div class="feed-item">No recent incidents or web audit events logged yet.</div>';
      return;
    }

    if (gd) {
      if (chip) {
        chip.textContent = gd.live_guild ? `SERVER ADMIN · ${gd.live_guild.name}` : `SERVER ADMIN · ${gd.guild_id}`;
        chip.className = 'status-chip mono is-online';
      }
      const mod = gd.mod_analytics || {};
      const sg = gd.smartguard || {};
      kpiWrap.innerHTML = [
        { lbl: 'Selected Server', val: (gd.live_guild && gd.live_guild.name) || gd.guild_id, sub: gd.live_guild ? `${gd.live_guild.member_count} members` : 'DB scope' },
        { lbl: 'Mod Cases (30d)', val: `${mod.total_cases || 0}`, sub: `${(gd.warnings || []).length} stored warnings` },
        { lbl: 'SmartGuard (24h)', val: `${sg.total_24h || 0}`, sub: `${sg.quarantines_24h || 0} quarantines` },
        { lbl: 'Campaigns Tracked', val: `${(gd.campaigns || []).length}`, sub: gd.active_campaign ? `Live: ${gd.active_campaign.label}` : 'No active campaign' },
      ].map((k) => `<div class="kpi-card"><div class="kpi-label mono">${esc(k.lbl)}</div><div class="kpi-val">${esc(k.val)}</div><div class="kpi-sub">${esc(k.sub)}</div></div>`).join('');

      guildsWrap.innerHTML = `<table class="dash-table"><thead><tr><th>Manageable Guild</th><th>ID</th></tr></thead><tbody>${state.manageableGuilds.map((g) => `<tr><td>${esc(g.name)}</td><td class="mono">${esc(g.id)}</td></tr>`).join('')}</tbody></table>`;
      const evs = (gd.audit_logs || []).slice(0, 15);
      feedWrap.innerHTML = evs.length
        ? evs.map((a) => `<div class="feed-item"><div class="feed-meta mono">${esc(a.action)} · ${esc(fmtTime(a.created_at))}</div><div>${esc(a.actor_username)}: ${esc(a.details)}</div></div>`).join('')
        : '<div class="feed-item">No server admin audit events yet.</div>';
    }
  }

  function renderStaffPanel() {
    const rolesWrap = document.getElementById('staff-roles-table');
    const actWrap = document.getElementById('staff-activity-box');
    const picker = document.getElementById('staff-live-role-picker');
    const gd = state.guildDashboard;
    if (!gd || !rolesWrap || !actWrap) return;

    if (picker) {
      const liveRoles = (gd.live_guild && gd.live_guild.roles) || [];
      picker.innerHTML = '<option value="">-- Select Guild Role --</option>' +
        liveRoles.map((r) => `<option value="${esc(r.id)}">${esc(r.name)} (${esc(r.id)})</option>`).join('');
    }

    const perms = gd.role_perms || [];
    rolesWrap.innerHTML = perms.length
      ? `<table class="dash-table"><thead><tr><th>Role ID</th><th>Tier</th><th>Action</th></tr></thead><tbody>${perms.map((p) => `<tr><td class="mono">${esc(p.role_id)}</td><td class="mono">${esc(p.perm_tier)}</td><td><button type="button" class="btn btn-danger btn-sm mono staff-revoke-btn" data-role-id="${esc(p.role_id)}">REVOKE</button></td></tr>`).join('')}</tbody></table>`
      : '<div class="feed-item">No custom role permission overrides configured for this guild yet.</div>';

    rolesWrap.querySelectorAll('.staff-revoke-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await apiJson(`/api/v1/guild/${state.selectedGuildId}/staff/roles`, {
            method: 'POST',
            body: { action: 'remove', role_id: btn.dataset.roleId },
          });
          toast(`Revoked role ${btn.dataset.roleId}`);
          await loadGuildDashboard();
        } catch (err) {
          toast(err.message, true);
        }
      });
    });

    const analytics = (gd.mod_analytics && gd.mod_analytics.staff_breakdown) || [];
    const logs = gd.audit_logs || [];
    const parts = [];
    if (analytics.length) {
      parts.push(...analytics.map((s) => `<div class="feed-item"><div class="feed-meta mono">STAFF MOD ACTIVITY (30D)</div><div>Moderator ID ${esc(s.moderator_id)} · ${esc(s.count)} actions</div></div>`));
    }
    if (logs.length) {
      parts.push(...logs.map((a) => `<div class="feed-item"><div class="feed-meta mono">AUDIT · ${esc(a.action)} · ${esc(fmtTime(a.created_at))}</div><div>${esc(a.actor_username)} -> ${esc(a.details)}</div></div>`));
    }
    actWrap.innerHTML = parts.length ? parts.join('') : '<div class="feed-item">No staff activity or audit logs recorded yet.</div>';
  }

  function renderModerationPanel() {
    const gd = state.guildDashboard;
    if (!gd) return;
    const am = gd.automod || {};
    const setCheck = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(Number(v)); };
    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };

    setCheck('am-antinuke', am.antinuke_enabled);
    setCheck('am-antispam', am.antispam_enabled);
    setCheck('am-antiinvite', am.antiinvite_enabled);
    setCheck('am-antimention', am.antimassmention_enabled);
    setVal('am-max-mentions', am.max_mentions ?? 5);
    setVal('am-bad-words', am.bad_words ?? '');

    const escCfg = gd.warn_escalation || {};
    setVal('esc-timeout-at', escCfg.timeout_at ?? 3);
    setVal('esc-timeout-mins', escCfg.timeout_mins ?? 30);
    setVal('esc-jail-at', escCfg.jail_at ?? 5);
    setVal('esc-ban-at', escCfg.ban_at ?? 0);

    const casesWrap = document.getElementById('mod-cases-table');
    const cases = gd.mod_cases || [];
    if (casesWrap) {
      casesWrap.innerHTML = cases.length
        ? `<table class="dash-table"><thead><tr><th>Case</th><th>Action</th><th>User</th><th>Reason</th></tr></thead><tbody>${cases.slice(0, 12).map((c) => `<tr><td class="mono">#${esc(c.case_number)}</td><td class="mono">${esc(c.action)}</td><td class="mono">${esc(c.user_id)}</td><td>${esc(c.reason)}</td></tr>`).join('')}</tbody></table>`
        : '<div class="feed-item">No moderation cases recorded for this server.</div>';
    }

    const appealsWrap = document.getElementById('mod-appeals-list');
    const appeals = gd.appeals || [];
    const warns = gd.warnings || [];
    if (appealsWrap) {
      const items = [
        ...appeals.map((a) => `<div class="feed-item"><div class="feed-meta mono">APPEAL #${esc(a.id)} · ${esc(a.status)} · ${esc(fmtTime(a.created_at))}</div><div>User ${esc(a.user_id)} (Case #${esc(a.case_number)}): ${esc(a.reason)}</div></div>`),
        ...warns.slice(0, 6).map((w) => `<div class="feed-item"><div class="feed-meta mono">WARNING · ${esc(fmtTime(w.created_at))}</div><div>User ${esc(w.user_id)} by Mod ${esc(w.moderator_id)}: ${esc(w.reason)}</div></div>`),
      ];
      appealsWrap.innerHTML = items.length ? items.join('') : '<div class="feed-item">No active appeals or recent warnings.</div>';
    }
  }

  function renderSmartGuardPanel() {
    const gd = state.guildDashboard;
    if (!gd) return;
    const sg = gd.smartguard || {};
    const prof = sg.profile || {};
    const sets = gd.settings || {};

    const kpis = document.getElementById('sg-kpis');
    if (kpis) {
      kpis.innerHTML = [
        { lbl: 'Profile Mode', val: (prof.profile_mode || 'normal').toUpperCase(), sub: `Sensitivity: ${prof.sensitivity || 'normal'}` },
        { lbl: 'Anti-Raid', val: Number(sets.anti_raid_enabled) ? 'ENABLED' : 'OFF', sub: `Alt filter >= ${sets.alt_filter_days || 0}d` },
        { lbl: '24h Threats', val: `${sg.total_24h || 0}`, sub: `${sg.quarantines_24h || 0} quarantines` },
        { lbl: 'Simulation Mode', val: Number(prof.simulation_mode) ? 'DRY-RUN' : 'ENFORCING', sub: 'Non-destructive test toggle' },
      ].map((k) => `<div class="kpi-card"><div class="kpi-label mono">${esc(k.lbl)}</div><div class="kpi-val">${esc(k.val)}</div><div class="kpi-sub">${esc(k.sub)}</div></div>`).join('');
    }

    const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
    const setCheck = (id, v) => { const el = document.getElementById(id); if (el) el.checked = Boolean(Number(v)); };
    setVal('sg-profile-mode', prof.profile_mode || 'normal');
    setVal('sg-sensitivity', prof.sensitivity || 'normal');
    setCheck('sg-antiraid', sets.anti_raid_enabled);
    setCheck('sg-antiphish', sets.anti_phishing_enabled);
    setCheck('sg-sim', prof.simulation_mode);
    setVal('sg-alt-days', sets.alt_filter_days ?? 0);
    setVal('sg-warn-score', prof.warn_score ?? 35);
    setVal('sg-timeout-score', prof.timeout_score ?? 65);
    setVal('sg-quar-score', prof.quarantine_score ?? 90);

    const tl = document.getElementById('sg-timeline-list');
    if (tl) {
      const evs = gd.smartguard_timeline || [];
      const fp = gd.false_positive_signals || [];
      const inc = gd.incidents || [];
      const rows = [
        ...fp.map((e) => `<div class="feed-item"><div class="feed-meta mono">FALSE-POSITIVE / SAFE CHECK · ${esc(fmtTime(e.created_at))}</div><div>User ${esc(e.user_id)} · ${esc(e.detection_level)} (${esc(e.action_taken)}): ${esc(e.reason)}</div></div>`),
        ...evs.map((e) => `<div class="feed-item"><div class="feed-meta mono">SMARTGUARD:${esc(e.detection_level)} -> ${esc(e.action_taken)} · ${esc(fmtTime(e.created_at))}</div><div>User ${esc(e.user_id)} · Score ${esc(e.total_score)}: ${esc(e.reason)}</div></div>`),
        ...inc.map((i) => `<div class="feed-item"><div class="feed-meta mono">INCIDENT:${esc(i.incident_type)} · ${esc(fmtTime(i.timestamp))}</div><div>${esc(i.details)}</div></div>`),
      ];
      tl.innerHTML = rows.length ? rows.join('') : '<div class="feed-item">No SmartGuard threat events or incidents logged yet.</div>';
    }
  }

  function renderAdvertisingPanel() {
    const gd = state.guildDashboard;
    if (!gd) return;
    const active = gd.active_campaign;
    const box = document.getElementById('ad-active-box');
    const endBtn = document.getElementById('ad-end-btn');
    if (box) {
      if (active) {
        box.innerHTML = `<div><strong style="color:#34d399;">● ACTIVE CAMPAIGN:</strong> ${esc(active.label)} (${esc(active.source)})</div>
          <div class="master-hint mono">Joins threshold relaxed to ${esc(active.join_threshold)} per ${esc(active.join_window)}s · Ends ${esc(fmtTime(active.ends_at))} · Auto-kick/ban disabled on benign join waves</div>`;
      } else {
        box.innerHTML = '<div class="mono" style="color:var(--m-muted);">No live advertising campaign running right now.</div>';
      }
    }
    if (endBtn) endBtn.hidden = !active;

    const tbl = document.getElementById('ad-analytics-table');
    const camps = gd.campaigns || [];
    if (tbl) {
      tbl.innerHTML = camps.length
        ? `<table class="dash-table"><thead><tr><th>Label</th><th>Source</th><th>Joins</th><th>Retained</th><th>Converted</th><th>Status</th></tr></thead><tbody>${camps.map((c) => `<tr><td>${esc(c.label)}</td><td>${esc(c.source)}</td><td>${esc(c.joins_tracked)}</td><td>${esc(c.retained_count)} (${esc(c.retention_pct)}%)</td><td>${esc(c.converted_count)} (${esc(c.conversion_pct)}%)</td><td class="mono">${c.is_live ? 'LIVE' : 'ENDED'}</td></tr>`).join('')}</tbody></table>`
        : '<div class="feed-item">No advertising campaigns created for this guild yet.</div>';
    }
  }

  function renderEconomyPanel() {
    const eo = state.ownerEconomy;
    if (!eo) return;
    const t = eo.telemetry || {};
    const ps = eo.pets_summary || {};
    const kpis = document.getElementById('econ-kpis');
    if (kpis) {
      kpis.innerHTML = [
        { lbl: 'Economy Users', val: `${t.user_count || 0}`, sub: `${t.active_auctions || 0} active auctions` },
        { lbl: 'Total Cash', val: `${Number(t.total_cash || 0).toLocaleString()}`, sub: 'Wallet circulation' },
        { lbl: 'Total Bank', val: `${Number(t.total_bank || 0).toLocaleString()}`, sub: 'Vault deposits' },
        { lbl: 'Pets & Zoo', val: `${ps.total_pets || 0}`, sub: `${ps.pet_owners || 0} pet owners · ${t.inventory_stacks || 0} item stacks` },
      ].map((k) => `<div class="kpi-card"><div class="kpi-label mono">${esc(k.lbl)}</div><div class="kpi-val">${esc(k.val)}</div><div class="kpi-sub">${esc(k.sub)}</div></div>`).join('');
    }

    const tablesWrap = document.getElementById('econ-tables-wrap');
    if (tablesWrap) {
      const nw = (eo.networth_leaderboard || []).slice(0, 8);
      const tx = (eo.recent_transactions || []).slice(0, 8);
      const pets = (ps.top_pets || []).slice(0, 6);
      tablesWrap.innerHTML = [
        ...nw.map((u, idx) => `<div class="feed-item"><div class="feed-meta mono">LEADERBOARD #${idx + 1}</div><div>User ${esc(u.user_id)} · Cash ${esc(u.cash)} · Bank ${esc(u.bank)} · Net Worth ${esc(u.net_worth)}</div></div>`),
        ...pets.map((p) => `<div class="feed-item"><div class="feed-meta mono">TOP PET · Lv ${esc(p.level)}</div><div>Owner ${esc(p.user_id)} · ${esc(p.animal_id)} ${p.nickname ? `("${esc(p.nickname)}")` : ''} · XP ${esc(p.xp || 0)} · Mood ${esc(p.happiness ?? 80)}%</div></div>`),
        ...tx.map((r) => `<div class="feed-item"><div class="feed-meta mono">TX:${esc(r.tx_type)} · ${esc(fmtTime(r.created_at))}</div><div>User ${esc(r.user_id)} · Amount ${esc(r.amount)} -> Bal ${esc(r.balance_after)} (${esc(r.note)})</div></div>`),
      ].join('') || '<div class="feed-item">No economy records found yet.</div>';
    }
  }

  function renderConfigPanel() {
    const isFounder = Boolean(state.user && state.user.is_founder);
    const ownerCard = document.getElementById('cfg-owner-card');
    if (ownerCard) ownerCard.hidden = !isFounder;

    const oc = state.ownerConfig;
    if (oc && isFounder) {
      const s = oc.settings || {};
      const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v ?? ''; };
      setVal('cfg-announcement', s.web_announcement || '');
      setVal('cfg-status-text', s.bot_status_text || '');
      setVal('cfg-maint', s.web_maintenance_mode || 'false');
      setVal('cfg-ad-thresh', s.ad_default_threshold || '');
      setVal('cfg-daily-mult', s.economy_daily_bonus_mult || '');

      const rf = oc.runtime_flags || {};
      const rfBox = document.getElementById('cfg-runtime-flags');
      if (rfBox) {
        rfBox.innerHTML = `<div class="feed-item"><div class="feed-meta mono">REDACTED RUNTIME STATUS</div>
          <div>OAuth Secret: ${rf.discord_oauth_secret_configured ? 'SET' : 'MISSING'} · Bot Token: ${rf.bot_token_configured ? 'SET' : 'MISSING'} · SameSite=${esc(rf.cookie_samesite)} · Secure=${esc(rf.cookie_secure_request)} · Borderland Port=${esc(rf.borderland_port)}</div></div>`;
      }
    }

    const gd = state.guildDashboard;
    if (gd && gd.settings) {
      const gs = gd.settings;
      const setVal = (id, v) => { const el = document.getElementById(id); if (el) el.value = v || ''; };
      setVal('gcfg-bot-ch', gs.bot_channel_id || '');
      setVal('gcfg-mod-ch', gs.mod_logs_channel_id || '');
      setVal('gcfg-ver-ch', gs.verify_channel_id || '');
      setVal('gcfg-ver-role', gs.verified_role_id || '');
      setVal('gcfg-tkt-ch', gs.ticket_logs_channel_id || '');
      setVal('gcfg-stat-ch', gs.status_channel_id || '');
    }
  }

  function renderDatabasePanel() {
    const db = state.ownerDb;
    if (!db) return;
    const kpis = document.getElementById('db-kpis');
    if (kpis) {
      kpis.innerHTML = [
        { lbl: 'DB Health', val: db.healthy ? 'ONLINE (SELECT 1)' : 'FAILED', sub: esc(db.db_filename || 'mia.db') },
        { lbl: 'SQLite Size', val: `${Math.round((db.db_size_bytes || 0) / 1024)} KB`, sub: `WAL ${Math.round((db.wal_size_bytes || 0) / 1024)} KB` },
        { lbl: 'Users / Mod Cases', val: `${(db.table_counts && db.table_counts.users) || 0}`, sub: `${(db.table_counts && db.table_counts.mod_cases) || 0} mod cases` },
        { lbl: 'Managed Backups', val: `${(db.backups || []).length}`, sub: 'Stored cleanly in web_backups/' },
      ].map((k) => `<div class="kpi-card"><div class="kpi-label mono">${esc(k.lbl)}</div><div class="kpi-val">${esc(k.val)}</div><div class="kpi-sub">${esc(k.sub)}</div></div>`).join('');
    }

    const sel = document.getElementById('db-restore-filename');
    const backups = db.backups || [];
    if (sel) {
      sel.innerHTML = '<option value="">-- Select Verified Backup --</option>' +
        backups.map((b) => `<option value="${esc(b.filename)}">${esc(b.filename)} (${Math.round((b.size_bytes || 0) / 1024)} KB)</option>`).join('');
    }

    const list = document.getElementById('db-details-list');
    if (list) {
      const items = [
        ...backups.map((b) => `<div class="feed-item"><div class="feed-meta mono">BACKUP · ${esc(fmtTime(b.modified_at))}</div><div>${esc(b.filename)} (${esc(b.size_bytes)} bytes)</div></div>`),
        ...(db.audit_logs || []).map((a) => `<div class="feed-item"><div class="feed-meta mono">DB AUDIT · ${esc(a.action)} · ${esc(fmtTime(a.created_at))}</div><div>${esc(a.actor_username)}: ${esc(a.details)}</div></div>`),
      ];
      list.innerHTML = items.length ? items.join('') : '<div class="feed-item">No backups created yet in web_backups/.</div>';
    }
  }

  async function loadGuildDashboard() {
    if (!state.selectedGuildId) return;
    state.guildDashboard = await apiJson(`/api/v1/guild/${state.selectedGuildId}/dashboard`);
    renderOverviewPanel();
    renderStaffPanel();
    renderModerationPanel();
    renderSmartGuardPanel();
    renderAdvertisingPanel();
    renderConfigPanel();
  }

  async function loadTabData(tab) {
    try {
      const isFounder = Boolean(state.user && state.user.is_founder);
      if (tab === 'overview') {
        if (isFounder) {
          state.ownerOverview = await apiJson('/api/v1/owner/overview');
        }
        if (state.selectedGuildId) {
          state.guildDashboard = await apiJson(`/api/v1/guild/${state.selectedGuildId}/dashboard`);
        }
        renderOverviewPanel();
      } else if (['staff', 'moderation', 'smartguard', 'advertising'].includes(tab)) {
        if (!state.selectedGuildId) {
          toast('No managed server available for this account yet.', true);
          return;
        }
        await loadGuildDashboard();
      } else if (tab === 'economy' && isFounder) {
        state.ownerEconomy = await apiJson('/api/v1/owner/economy');
        renderEconomyPanel();
      } else if (tab === 'config') {
        if (isFounder) state.ownerConfig = await apiJson('/api/v1/owner/config');
        if (state.selectedGuildId) state.guildDashboard = await apiJson(`/api/v1/guild/${state.selectedGuildId}/dashboard`);
        renderConfigPanel();
      } else if (tab === 'database' && isFounder) {
        state.ownerDb = await apiJson('/api/v1/owner/database');
        renderDatabasePanel();
      }
    } catch (err) {
      toast(`Failed to load ${tab}: ${err.message}`, true);
    }
  }

  function wireForms() {
    document.getElementById('master-api-save-btn')?.addEventListener('click', () => {
      const raw = (document.getElementById('master-api-input')?.value || '').trim().replace(/\/+$/, '');
      if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(raw)) {
        setLoginFeedback('backend-unavailable', 'Enter a valid http:// or https:// backend URL before connecting.');
        toast('Enter a valid http:// or https:// backend URL.', true);
        return;
      }
      localStorage.setItem('mia_api_base', raw);
      setLoginFeedback('redirecting', `Backend set to ${raw}. Checking session status...`);
      updateBackendBoxUi();
      toast('Backend URL saved. Checking session...');
      if (window.discordAuth && window.discordAuth.refresh) window.discordAuth.refresh();
    });

    document.getElementById('master-api-clear-btn')?.addEventListener('click', () => {
      localStorage.removeItem('mia_api_base');
      const inp = document.getElementById('master-api-input');
      if (inp) inp.value = '';
      setLoginFeedback('', '');
      updateBackendBoxUi();
      if (window.discordAuth && window.discordAuth.refresh) window.discordAuth.refresh();
    });

    document.getElementById('master-login-cta')?.addEventListener('click', () => {
      if (window.discordLogin) window.discordLogin();
    });

    document.getElementById('master-refresh-btn')?.addEventListener('click', () => loadTabData(state.activeTab));

    document.getElementById('master-guild-select')?.addEventListener('change', async (e) => {
      state.selectedGuildId = e.target.value;
      await loadGuildDashboard();
    });

    document.querySelectorAll('.master-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.getElementById('staff-live-role-picker')?.addEventListener('change', (e) => {
      const val = e.target.value;
      const inp = document.getElementById('staff-role-id');
      if (val && inp) inp.value = val;
    });

    document.getElementById('staff-role-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiJson(`/api/v1/guild/${state.selectedGuildId}/staff/roles`, {
          method: 'POST',
          body: {
            action: 'add',
            role_id: document.getElementById('staff-role-id')?.value.trim(),
            perm_tier: document.getElementById('staff-perm-tier')?.value,
          },
        });
        toast('Role permission tier saved');
        await loadGuildDashboard();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('mod-automod-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const pairs = [
          ['antinuke_enabled', document.getElementById('am-antinuke')?.checked],
          ['antispam_enabled', document.getElementById('am-antispam')?.checked],
          ['antiinvite_enabled', document.getElementById('am-antiinvite')?.checked],
          ['antimassmention_enabled', document.getElementById('am-antimention')?.checked],
          ['max_mentions', Number(document.getElementById('am-max-mentions')?.value || 5)],
          ['bad_words', document.getElementById('am-bad-words')?.value || ''],
        ];
        for (const [field, value] of pairs) {
          await apiJson(`/api/v1/guild/${state.selectedGuildId}/moderation`, {
            method: 'POST',
            body: { action: 'set_automod', field, value },
          });
        }
        toast('Automod settings updated');
        await loadGuildDashboard();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('mod-escalation-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiJson(`/api/v1/guild/${state.selectedGuildId}/moderation`, {
          method: 'POST',
          body: {
            action: 'set_escalation',
            timeout_at: Number(document.getElementById('esc-timeout-at')?.value || 3),
            timeout_mins: Number(document.getElementById('esc-timeout-mins')?.value || 30),
            jail_at: Number(document.getElementById('esc-jail-at')?.value || 5),
            ban_at: Number(document.getElementById('esc-ban-at')?.value || 0),
          },
        });
        toast('Warning escalation thresholds updated');
        await loadGuildDashboard();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('mod-case-edit-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiJson(`/api/v1/guild/${state.selectedGuildId}/moderation`, {
          method: 'POST',
          body: {
            action: 'update_case_reason',
            case_number: document.getElementById('mod-edit-case-num')?.value,
            reason: document.getElementById('mod-edit-reason')?.value.trim(),
          },
        });
        toast('Moderation case updated');
        await loadGuildDashboard();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('mod-clear-warns-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiJson(`/api/v1/guild/${state.selectedGuildId}/moderation`, {
          method: 'POST',
          body: {
            action: 'clear_warnings',
            user_id: document.getElementById('mod-clear-uid')?.value.trim(),
            confirm: document.getElementById('mod-clear-confirm')?.value.trim(),
          },
        });
        toast(`Cleared ${res.cleared || 0} warning(s)`);
        await loadGuildDashboard();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('sg-config-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiJson(`/api/v1/guild/${state.selectedGuildId}/smartguard`, {
          method: 'POST',
          body: {
            profile_mode: document.getElementById('sg-profile-mode')?.value,
            sensitivity: document.getElementById('sg-sensitivity')?.value,
            anti_raid_enabled: document.getElementById('sg-antiraid')?.checked,
            anti_phishing_enabled: document.getElementById('sg-antiphish')?.checked,
            simulation_mode: document.getElementById('sg-sim')?.checked,
            alt_filter_days: Number(document.getElementById('sg-alt-days')?.value || 0),
            warn_score: Number(document.getElementById('sg-warn-score')?.value || 35),
            timeout_score: Number(document.getElementById('sg-timeout-score')?.value || 65),
            quarantine_score: Number(document.getElementById('sg-quar-score')?.value || 90),
          },
        });
        toast('SmartGuard configuration saved');
        await loadGuildDashboard();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('ad-start-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiJson(`/api/v1/guild/${state.selectedGuildId}/campaigns`, {
          method: 'POST',
          body: {
            action: 'start',
            label: document.getElementById('ad-label')?.value.trim(),
            source: document.getElementById('ad-source')?.value.trim(),
            duration_minutes: Number(document.getElementById('ad-duration')?.value || 60),
            threshold: Number(document.getElementById('ad-threshold')?.value || 80),
            window_seconds: Number(document.getElementById('ad-window')?.value || 10),
            notes: document.getElementById('ad-notes')?.value.trim(),
          },
        });
        toast('Advertising campaign started (join-wave protection active)');
        await loadGuildDashboard();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('ad-end-btn')?.addEventListener('click', async () => {
      try {
        await apiJson(`/api/v1/guild/${state.selectedGuildId}/campaigns`, {
          method: 'POST',
          body: { action: 'end' },
        });
        toast('Active advertising campaign stopped');
        await loadGuildDashboard();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('econ-adjust-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiJson('/api/v1/owner/economy/adjust', {
          method: 'POST',
          body: {
            user_id: document.getElementById('econ-uid')?.value.trim(),
            mode: document.getElementById('econ-mode')?.value,
            amount: Number(document.getElementById('econ-amount')?.value || 0),
            note: document.getElementById('econ-note')?.value.trim(),
            confirm: document.getElementById('econ-confirm')?.value.trim(),
          },
        });
        toast(`Updated balance for ${res.user_id}: ${res.cash} CR`);
        await loadTabData('economy');
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('econ-inspect-btn')?.addEventListener('click', async () => {
      const uid = (document.getElementById('econ-uid')?.value || '').trim();
      const box = document.getElementById('econ-inspect-box');
      if (!uid) { toast('Enter a numeric Discord User ID first.', true); return; }
      try {
        const data = await apiJson(`/api/v1/owner/economy?user_id=${encodeURIComponent(uid)}`);
        state.ownerEconomy = data;
        renderEconomyPanel();
        if (box && data.inspected_user) {
          const u = data.inspected_user;
          box.innerHTML = `<div class="feed-item"><div class="feed-meta mono">INSPECTED USER ${esc(u.user_id)}</div>
            <div>Cash: ${esc(u.economy.cash)} · Bank: ${esc(u.economy.bank)} · Net Worth: ${esc(u.economy.net_worth)} · Pets Owned: ${esc(u.pets.total_owned)} · RPG Lv ${esc(u.rpg.level)}</div></div>`;
        }
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('cfg-owner-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiJson('/api/v1/owner/config', {
          method: 'POST',
          body: {
            updates: {
              web_announcement: document.getElementById('cfg-announcement')?.value || '',
              bot_status_text: document.getElementById('cfg-status-text')?.value || '',
              web_maintenance_mode: document.getElementById('cfg-maint')?.value || 'false',
              ad_default_threshold: document.getElementById('cfg-ad-thresh')?.value || '60',
              economy_daily_bonus_mult: document.getElementById('cfg-daily-mult')?.value || '1',
            },
          },
        });
        toast('Global bot settings saved');
        await loadTabData('config');
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('cfg-guild-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        await apiJson(`/api/v1/guild/${state.selectedGuildId}/config`, {
          method: 'POST',
          body: {
            updates: {
              bot_channel_id: document.getElementById('gcfg-bot-ch')?.value.trim() || 0,
              mod_logs_channel_id: document.getElementById('gcfg-mod-ch')?.value.trim() || 0,
              verify_channel_id: document.getElementById('gcfg-ver-ch')?.value.trim() || 0,
              verified_role_id: document.getElementById('gcfg-ver-role')?.value.trim() || 0,
              ticket_logs_channel_id: document.getElementById('gcfg-tkt-ch')?.value.trim() || 0,
              status_channel_id: document.getElementById('gcfg-stat-ch')?.value.trim() || 0,
            },
          },
        });
        toast('Server channel & verification config updated');
        await loadGuildDashboard();
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('db-backup-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiJson('/api/v1/owner/database/backup', {
          method: 'POST',
          body: { confirm: document.getElementById('db-backup-confirm')?.value.trim() },
        });
        state.ownerDb = res.database;
        renderDatabasePanel();
        toast(`Verified backup created: ${res.filename}`);
      } catch (err) {
        toast(err.message, true);
      }
    });

    document.getElementById('db-restore-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const res = await apiJson('/api/v1/owner/database/restore', {
          method: 'POST',
          body: {
            filename: document.getElementById('db-restore-filename')?.value,
            confirm: document.getElementById('db-restore-confirm')?.value.trim(),
          },
        });
        state.ownerDb = res.database;
        renderDatabasePanel();
        toast(`Database restored safely from ${res.filename}`);
      } catch (err) {
        toast(err.message, true);
      }
    });
  }

  let _authEventSeen = false;

  function applyAuthDetail(detail) {
    _authEventSeen = true;
    updateBackendBoxUi();
    state.apiBase = getApiBase();
    state.user = detail && detail.user ? detail.user : null;
    state.csrf = (detail && detail.csrf) || '';
    state.manageableGuilds = Array.isArray(detail && detail.manageableGuilds) ? detail.manageableGuilds : [];

    if (!state.apiBase) {
      setConnPill('● STATIC PREVIEW · NO BACKEND', 'conn-offline');
      renderGate('no-backend', 'No live backend API URL is configured in this static preview. Connect your HTTPS Mia 3.0 backend URL below, then sign in with Discord.');
      if (detail && detail.oauthError) {
        setLoginFeedback('oauth-error', `Discord OAuth failed: ${detail.oauthError}`);
      }
      return;
    }

    if (!state.user) {
      if (detail && detail.backendError) {
        setConnPill('● BACKEND UNREACHABLE', 'conn-error');
        setLoginFeedback('backend-unavailable', `Backend check failed at ${state.apiBase} (${detail.backendError}). Confirm the Mia backend is running and accepts requests from this origin.`);
      } else {
        setConnPill('● AUTH REQUIRED', 'conn-offline');
        if (detail && detail.oauthError) {
          setLoginFeedback('oauth-error', `Discord OAuth failed: ${detail.oauthError}`);
        } else {
          setLoginFeedback('', '');
        }
      }
      renderGate('login', 'Sign in with Discord via server-side OAuth2 PKCE + HttpOnly cookies to open the Mia 3.0 Owner / Admin Dashboard.');
      return;
    }

    const isFounder = Boolean(state.user.is_founder);
    const hasGuilds = state.manageableGuilds.length > 0;
    if (!isFounder && !hasGuilds) {
      setConnPill('● 403 RESTRICTED', 'conn-error');
      setLoginFeedback('forbidden', 'Verified Discord session lacks Bot Owner (OWNER_IDS) or Server Manage-Guild clearance.');
      renderGate('forbidden', 'Access Denied: Your verified Discord session does not hold Bot Owner (OWNER_IDS) or Server Manage-Guild permission.');
      return;
    }

    setLoginFeedback('', '');
    setConnPill('● AUTHENTICATED SESSION', 'conn-online');
    const gate = document.getElementById('master-auth-gate');
    const ws = document.getElementById('master-workspace');
    const refreshBtn = document.getElementById('master-refresh-btn');
    const guildSel = document.getElementById('master-guild-select');
    const badge = document.getElementById('master-role-badge');
    if (gate) gate.hidden = true;
    if (ws) ws.hidden = false;
    if (refreshBtn) refreshBtn.hidden = false;

    if (badge) {
      badge.textContent = isFounder ? 'BOT OWNER · FULL ACCESS' : 'SERVER ADMIN · GUILD SCOPE';
    }

    document.querySelectorAll('.owner-only-tab').forEach((btn) => {
      btn.classList.toggle('is-locked', !isFounder);
    });

    if (guildSel) {
      if (state.manageableGuilds.length) {
        guildSel.hidden = false;
        guildSel.innerHTML = state.manageableGuilds
          .map((g) => `<option value="${esc(g.id)}">${esc(g.name)} (${esc(g.id)})</option>`)
          .join('');
        if (!state.selectedGuildId || !state.manageableGuilds.some((g) => g.id === state.selectedGuildId)) {
          state.selectedGuildId = state.manageableGuilds[0].id;
        }
        guildSel.value = state.selectedGuildId;
      } else {
        guildSel.hidden = true;
        state.selectedGuildId = '';
      }
    }

    loadTabData(state.activeTab);
  }

  window.addEventListener('mia:discord-auth', (e) => applyAuthDetail(e.detail || {}));
  window.addEventListener('mia:login-feedback', (e) => {
    const d = e.detail || {};
    setLoginFeedback(d.kind || 'info', d.message || '');
    if (d.message) toast(d.message, d.kind === 'backend-unavailable' || d.kind === 'oauth-error');
  });

  document.addEventListener('DOMContentLoaded', () => {
    wireForms();
    updateBackendBoxUi();
    setTimeout(() => {
      if (_authEventSeen) return;
      if (window.discordAuth && window.discordAuth.getUser && window.discordAuth.getUser()) {
        applyAuthDetail({
          user: window.discordAuth.getUser(),
          csrf: window.discordAuth.getCsrf(),
          manageableGuilds: window.discordAuth.getManageableGuilds(),
        });
      } else if (window.discordAuth && typeof window.discordAuth.refresh === 'function') {
        window.discordAuth.refresh();
      } else {
        applyAuthDetail({ user: null, manageableGuilds: [] });
      }
    }, 60);
  });
})();
