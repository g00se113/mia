/**
 * discord_auth.js — Mia 3.0 Website · Server-Side OAuth2 Cookie Session & CSRF Auth
 * Security fixes (#411–#416, #420):
 *  - Zero OAuth tokens stored in browser localStorage (purges legacy `mia_discord_token`)
 *  - Server-side OAuth2 Authorization Code + HttpOnly Cookie sessions + X-Mia-CSRF headers
 *  - Strict XSS escaping on every rendered username/tag/field
 *  - Verified founder status derived exclusively from signed backend session (no regex spoofing)
 */

(function () {
  'use strict';

  function esc(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Purge any legacy client-side tokens left in localStorage from pre-3.0 versions (#411)
  try {
    localStorage.removeItem('mia_discord_token');
    localStorage.removeItem('mia_discord_user');
    localStorage.removeItem('mia_discord_guilds');
  } catch (_) {}

  function getApiBase() {
    if (typeof window.MIA_API_BASE === 'string' && window.MIA_API_BASE.trim()) {
      return window.MIA_API_BASE.trim().replace(/\/+$/, '');
    }
    const metaEl = document.querySelector('meta[name="mia-api-base"]');
    const metaVal = (metaEl?.getAttribute('content') || '').trim();
    if (metaVal) {
      return metaVal === 'self' ? location.origin : metaVal.replace(/\/+$/, '');
    }
    try {
      const saved = localStorage.getItem('mia_api_base');
      if (saved && /^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(saved.trim())) {
        return saved.trim().replace(/\/+$/, '');
      }
    } catch (_) {}
    if (location.protocol === 'http:' || location.protocol === 'https:') {
      // Same-site reverse-proxy/custom-domain hosting or localhost automatically shares location.origin
      if (location.hostname === 'localhost' || location.hostname === '127.0.0.1' || !location.hostname.endsWith('.github.io')) {
        return location.origin;
      }
    }
    return '';
  }

  let _currentUser = null;
  let _csrfToken = '';
  let _manageableGuilds = [];

  function syncMasterNavShortcut(canManage) {
    const existing = document.getElementById('nav-master-shortcut');
    const inMaster = /\/master(\/index\.html)?\/?$/.test(location.pathname);
    if (!canManage || inMaster) {
      if (existing) existing.remove();
      return;
    }
    const loginBtn = document.getElementById('discord-login-btn');
    if (!loginBtn || !loginBtn.parentElement) return;
    if (!existing) {
      const link = document.createElement('a');
      link.id = 'nav-master-shortcut';
      link.href = 'master/';
      link.className = 'btn btn-ghost btn-sm mono';
      link.textContent = 'MASTER';
      link.title = 'Open Private Owner / Server Admin Dashboard';
      link.style.cssText = 'border:1px solid rgba(244,114,182,0.45);color:#f9a8d4;';
      loginBtn.parentElement.insertBefore(link, loginBtn);
    }
  }

  function renderLoggedOut() {
    syncMasterNavShortcut(false);
    const btn = document.getElementById('discord-login-btn');
    if (!btn) return;
    btn.innerHTML = `
      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style="flex-shrink:0">
        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
      </svg>
      Login`;
    btn.title = 'Connect securely via server-side Discord OAuth2 session';
    btn.onclick = loginWithDiscord;
    btn.classList.remove('discord-logged-in');
  }

  function renderLoggedIn(user) {
    syncMasterNavShortcut(Boolean(user && (user.is_founder || (_manageableGuilds && _manageableGuilds.length > 0))));
    const btn = document.getElementById('discord-login-btn');
    if (!btn) return;
    const safeName = esc(user.display_name || user.username || 'Player');
    const safeAv = esc(user.avatar_url || 'https://cdn.discordapp.com/embed/avatars/0.png');
    const founder = Boolean(user.is_founder);
    const badge = founder ? '[FOUNDER]' : '[VERIFIED]';
    const tip = `${safeName} · ${founder ? 'Founder' : 'Authenticated Account'}`;
    btn.innerHTML = `
      <img src="${safeAv}" alt="${safeName}" class="discord-avatar-sm" onerror="this.src='https://cdn.discordapp.com/embed/avatars/0.png'" />
      <span class="discord-name-pill">${safeName}</span>
      <span class="discord-guild-badge mono" title="${tip}">${badge}</span>`;
    btn.title = tip;
    btn.classList.add('discord-logged-in');
    btn.onclick = toggleProfileDropdown;
  }

  let _loginPending = false;
  let _lastOAuthError = '';

  function emitLoginFeedback(kind, message, extra) {
    if (window.showToast) {
      window.showToast(message);
    }
    window.dispatchEvent(new CustomEvent('mia:login-feedback', {
      detail: Object.assign({ kind, message }, extra || {}),
    }));
  }

  function setLoginButtonsBusy(busy, labelText) {
    const btns = [
      document.getElementById('discord-login-btn'),
      document.getElementById('discord-login-btn-mobile'),
      document.getElementById('master-login-cta'),
    ].filter(Boolean);
    btns.forEach((b) => {
      if (busy) {
        if (!b.dataset.origHtml) b.dataset.origHtml = b.innerHTML;
        b.disabled = true;
        b.setAttribute('aria-busy', 'true');
        b.textContent = labelText || 'CONNECTING...';
      } else {
        b.disabled = false;
        b.removeAttribute('aria-busy');
        if (b.dataset.origHtml) {
          b.innerHTML = b.dataset.origHtml;
          delete b.dataset.origHtml;
        }
      }
    });
  }

  function readOAuthErrorFromUrl() {
    try {
      const params = new URLSearchParams(location.search);
      const err = (params.get('oauth_error') || params.get('error') || '').trim();
      if (err) {
        params.delete('oauth_error');
        params.delete('error');
        const nextSearch = params.toString();
        const cleanUrl = `${location.pathname}${nextSearch ? `?${nextSearch}` : ''}${location.hash || ''}`;
        if (window.history && typeof window.history.replaceState === 'function') {
          window.history.replaceState(null, '', cleanUrl);
        }
        return err.slice(0, 120);
      }
    } catch (_) {}
    return '';
  }

  async function loginWithDiscord() {
    if (_loginPending) return;
    const base = getApiBase();
    if (!base) {
      emitLoginFeedback(
        'no-backend',
        'Static Preview Mode: GitHub Pages cannot run Discord OAuth2 without a live Mia 3.0 backend URL. Enter your HTTPS backend endpoint below to sign in.',
      );
      const apiInput = document.getElementById('master-api-input');
      if (apiInput) {
        apiInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => apiInput.focus(), 180);
      } else {
        document.getElementById('mia-account-portal')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    _loginPending = true;
    setLoginButtonsBusy(true, 'CHECKING BACKEND...');
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 4500) : null;
    try {
      const probe = await fetch(`${base}/api/v1/public/telemetry`, {
        method: 'GET',
        credentials: 'include',
        signal: ctrl ? ctrl.signal : undefined,
      });
      if (!probe.ok && probe.status >= 500) {
        throw new Error(`HTTP ${probe.status}`);
      }
    } catch (err) {
      if (timer) clearTimeout(timer);
      _loginPending = false;
      setLoginButtonsBusy(false);
      emitLoginFeedback(
        'backend-unavailable',
        `Backend unreachable at ${base} (${err && err.name === 'AbortError' ? 'timed out' : (err && err.message) || 'network error'}). Ensure the Mia 3.0 backend is running and allows this origin.`,
        { apiBase: base },
      );
      return;
    }
    if (timer) clearTimeout(timer);

    setLoginButtonsBusy(true, 'REDIRECTING...');
    emitLoginFeedback('redirecting', 'Connecting to Discord OAuth2 PKCE...', { apiBase: base });
    const redirectBack = `${location.origin}${location.pathname}`;
    const targetUrl = `${base}/api/v1/auth/login?redirect=${encodeURIComponent(redirectBack)}`;
    // Unlock after 6s only if navigation is blocked/cancelled by the browser
    setTimeout(() => {
      _loginPending = false;
      setLoginButtonsBusy(false);
    }, 6000);
    location.assign(targetUrl);
  }

  async function logoutFromDiscord() {
    const base = getApiBase();
    if (base) {
      try {
        await fetch(`${base}/api/v1/auth/logout`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'X-Mia-CSRF': _csrfToken },
        });
      } catch (_) {}
    }
    _currentUser = null;
    _csrfToken = '';
    _manageableGuilds = [];
    document.getElementById('discord-dropdown')?.remove();
    renderLoggedOut();
    window.dispatchEvent(new CustomEvent('mia:discord-auth', { detail: { user: null, guilds: [], manageableGuilds: [], csrf: '' } }));
    if (window.showToast) window.showToast('Signed out cleanly');
  }

  function buildDropdown(user) {
    document.getElementById('discord-dropdown')?.remove();
    const safeName = esc(user.display_name || user.username || 'Player');
    const safeUid = esc(user.id);
    const safeAv = esc(user.avatar_url || 'https://cdn.discordapp.com/embed/avatars/0.png');
    const founder = Boolean(user.is_founder);

    const canManageAny = founder || (_manageableGuilds && _manageableGuilds.length > 0);
    const inMaster = /\/master(\/index\.html)?\/?$/.test(location.pathname);
    const masterHref = inMaster ? './' : 'master/';
    const drop = document.createElement('div');
    drop.id = 'discord-dropdown';
    drop.className = 'discord-dropdown';
    drop.setAttribute('role', 'menu');
    drop.innerHTML = `
      <div class="discord-drop-header">
        <img src="${safeAv}" alt="${safeName}" class="discord-avatar-lg" onerror="this.src='https://cdn.discordapp.com/embed/avatars/0.png'" />
        <div class="discord-drop-info">
          <div class="discord-drop-name">${safeName}${founder ? ' <span class="discord-founder-crown mono">[FOUNDER]</span>' : ''}</div>
          <div class="discord-drop-id">ID: ${safeUid}</div>
        </div>
      </div>
      <div class="discord-drop-status status-member">
        ${founder ? '// <strong>AUTHENTICATED FOUNDER SESSION</strong>' : '// <strong>AUTHENTICATED HTTONLY SESSION</strong>'}
      </div>
      <div class="discord-drop-actions">
        ${canManageAny ? `<a id="dd-master-link" class="discord-drop-btn mono" href="${masterHref}">MASTER DASHBOARD</a>` : ''}
        <button id="dd-inspect-btn" class="discord-drop-btn mono" type="button">MY ACCOUNT</button>
        <button id="dd-logout-btn" class="discord-drop-btn discord-logout-btn mono" type="button">[×] LOGOUT</button>
      </div>`;

    document.body.appendChild(drop);
    const btn = document.getElementById('discord-login-btn');
    if (btn) {
      const rect = btn.getBoundingClientRect();
      drop.style.top = `${rect.bottom + 8 + window.scrollY}px`;
      drop.style.right = `${Math.max(8, window.innerWidth - rect.right)}px`;
    }
    drop.querySelector('#dd-inspect-btn')?.addEventListener('click', () => {
      drop.remove();
      document.getElementById('mia-account-portal')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    drop.querySelector('#dd-logout-btn')?.addEventListener('click', logoutFromDiscord);
    setTimeout(() => {
      document.addEventListener('click', (e) => {
        if (!drop.contains(e.target) && !btn?.contains(e.target)) drop.remove();
      }, { once: true });
    }, 50);
  }

  function toggleProfileDropdown() {
    const existing = document.getElementById('discord-dropdown');
    if (existing) { existing.remove(); return; }
    if (_currentUser) buildDropdown(_currentUser);
  }

  async function hydrateSession() {
    const urlOAuthErr = readOAuthErrorFromUrl();
    if (urlOAuthErr) {
      _lastOAuthError = urlOAuthErr;
    }
    const base = getApiBase();
    if (!_currentUser) {
      renderLoggedOut();
    }
    if (!base) {
      _currentUser = null;
      _csrfToken = '';
      _manageableGuilds = [];
      renderLoggedOut();
      window.dispatchEvent(new CustomEvent('mia:discord-auth', {
        detail: { user: null, guildsCount: 0, manageableGuilds: [], csrf: '', apiBase: '', oauthError: _lastOAuthError },
      }));
      if (_lastOAuthError) {
        emitLoginFeedback('oauth-error', `Discord OAuth failed: ${_lastOAuthError}`);
      }
      return;
    }
    try {
      const res = await fetch(`${base}/api/v1/auth/me`, { credentials: 'include' });
      if (!res.ok) {
        _currentUser = null;
        _csrfToken = '';
        _manageableGuilds = [];
        renderLoggedOut();
        const serverErr = res.status >= 500 ? `HTTP ${res.status}` : '';
        window.dispatchEvent(new CustomEvent('mia:discord-auth', {
          detail: { user: null, guildsCount: 0, manageableGuilds: [], csrf: '', apiBase: base, backendError: serverErr, oauthError: _lastOAuthError },
        }));
        if (_lastOAuthError) {
          emitLoginFeedback('oauth-error', `Discord OAuth failed: ${_lastOAuthError}`);
        }
        return;
      }
      const data = await res.json();
      if (data && data.authenticated && data.user) {
        _currentUser = data.user;
        _csrfToken = data.csrf_token || '';
        _manageableGuilds = Array.isArray(data.manageable_guilds) ? data.manageable_guilds : [];
        _lastOAuthError = '';
        renderLoggedIn(_currentUser);
        window.dispatchEvent(new CustomEvent('mia:discord-auth', {
          detail: {
            user: _currentUser,
            guildsCount: data.guilds_count || 0,
            manageableGuilds: _manageableGuilds,
            csrf: _csrfToken,
            apiBase: base,
          },
        }));
      } else {
        _currentUser = null;
        _csrfToken = '';
        _manageableGuilds = [];
        renderLoggedOut();
        window.dispatchEvent(new CustomEvent('mia:discord-auth', {
          detail: { user: null, guildsCount: 0, manageableGuilds: [], csrf: '', apiBase: base, oauthError: _lastOAuthError },
        }));
        if (_lastOAuthError) {
          emitLoginFeedback('oauth-error', `Discord OAuth failed: ${_lastOAuthError}`);
        }
      }
    } catch (err) {
      _currentUser = null;
      _csrfToken = '';
      _manageableGuilds = [];
      renderLoggedOut();
      const errMsg = (err && err.message) || 'Backend unreachable';
      window.dispatchEvent(new CustomEvent('mia:discord-auth', {
        detail: { user: null, guildsCount: 0, manageableGuilds: [], csrf: '', apiBase: base, backendError: errMsg, oauthError: _lastOAuthError },
      }));
      if (_lastOAuthError) {
        emitLoginFeedback('oauth-error', `Discord OAuth failed: ${_lastOAuthError}`);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hydrateSession);
  } else {
    hydrateSession();
  }

  window.discordLogin = loginWithDiscord;
  window.discordLogout = logoutFromDiscord;
  window.discordAuth = {
    login: loginWithDiscord,
    logout: logoutFromDiscord,
    getUser: () => _currentUser,
    getCsrf: () => _csrfToken,
    getManageableGuilds: () => _manageableGuilds,
    getApiBase,
    refresh: hydrateSession,
  };
})();
