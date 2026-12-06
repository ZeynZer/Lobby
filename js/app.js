import { OWNER, PAGES, CATEGORIES, PROJECTS, SKILLS, KNOWN_NO_PAGES, PUSH_SNAPSHOT, allItems } from './data.js';

const VERSION = '1.1.0';
const searchShortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Ctrl K';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BASE = allItems();

/* ============================================================
   État (localStorage, préfixé : ce domaine est partagé avec tes autres apps)
   ============================================================ */
const KEY = 'lobby.v1';
const DEFAULTS = {
  name: 'Zeyn', pins: ['critical', 'blourr', 'freelance'], hidden: [], opens: {}, recent: [],
  notes: {}, todos: {}, theme: 'nebula', motion: true, newTab: true, statusAuto: true,
  pinHash: null, pinSalt: null, lockDelay: 5, custom: [], sort: 'recent', cat: 'all',
};
let S = (() => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { ...DEFAULTS }; } })();
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

const THEMES = {
  nebula: ['#8b5cf6', '#22d3ee', 'Nébuleuse'],
  ember:  ['#f97316', '#f43f5e', 'Braise'],
  aurora: ['#10b981', '#22d3ee', 'Aurore'],
  rose:   ['#ec4899', '#8b5cf6', 'Rose'],
  gold:   ['#f59e0b', '#ef4444', 'Or'],
  ice:    ['#60a5fa', '#a78bfa', 'Glace'],
};
function applyTheme() {
  const [a, b] = THEMES[S.theme] || THEMES.nebula;
  document.documentElement.style.setProperty('--a1', a);
  document.documentElement.style.setProperty('--a2', b);

}

/* ============================================================
   Catalogue
   ============================================================ */
function items({ withHidden = false } = {}) {
  const custom = S.custom.map(c => ({ ...c, cat: c.cat || 'perso', custom: true, desc: c.desc || hostOf(c.url) }));
  const list = [...BASE, ...custom];
  return withHidden ? list : list.filter(i => !S.hidden.includes(i.id));
}
const item = id => items({ withHidden: true }).find(i => i.id === id);
const repoUrl = i => i.repo ? `https://github.com/${OWNER}/${i.repo}` : null;
const hostOf = u => { try { return new URL(u).host; } catch { return u; } };
const pushedAt = i => (gh.repos?.[i.repo]?.pushed_at) || PUSH_SNAPSHOT[i.repo] || null;
const iconStyle = i => i.shot ? `background-image:url('${i.shot}')` : `background-image:linear-gradient(135deg, ${i.color || 'var(--a1)'}, #111)`;
const mono = i => i.shot ? '' : esc((i.name || '?').trim().slice(0, 1).toUpperCase());

/* ============================================================
   Temps
   ============================================================ */
const rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });
function ago(iso) {
  if (!iso) return '—';
  const s = (new Date(iso) - Date.now()) / 1000;
  const units = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];
  for (const [u, n] of units) if (Math.abs(s) >= n) return rtf.format(Math.round(s / n), u);
  return 'à l’instant';
}
function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Bonne nuit' : h < 12 ? 'Bonjour' : h < 18 ? 'Bon après-midi' : h < 22 ? 'Bonsoir' : 'Bonne nuit';
}
function tickClock() {
  const d = new Date(), small = innerWidth < 560, name = esc(S.name || 'Zeyn');
  const time = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  if (small) {
    // Mobile : la salutation passe en sous-titre, le prénom reste lisible
    $('#hello').innerHTML = `<b>${name}</b>`;
    $('#today').textContent = `${time} · ${greeting()} · ${d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}`;
  } else {
    $('#hello').innerHTML = `${greeting()}, <b>${name}</b>`;
    $('#today').textContent = `${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} · ${time}`;
  }
}
addEventListener('resize', () => tickClock());

/* ============================================================
   Statut des sites (en ligne / hors ligne + latence)
   ============================================================ */
const status = JSON.parse(sessionStorage.getItem('lobby.status') || '{}');
let checking = false;
async function ping(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 9000);
  const t0 = performance.now();
  try {
    const same = new URL(url).origin === location.origin;
    const r = await fetch(url, same ? { method: 'HEAD', cache: 'no-store', signal: ctrl.signal } : { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal });
    return { ok: same ? r.ok : true, ms: Math.round(performance.now() - t0), at: Date.now() };
  } catch { return { ok: false, ms: null, at: Date.now() }; }
  finally { clearTimeout(t); }
}
let quiet = false;
async function checkAll(force = false) {
  if (checking || !navigator.onLine) { if (!navigator.onLine && force) toast('Hors connexion : vérification impossible'); return; }
  const list = items().filter(i => i.url && (force || !status[i.id] || Date.now() - status[i.id].at > 5 * 60e3));
  if (!list.length) return;
  quiet = !force; // automatique : on met à jour sans indicateur qui clignote
  checking = true; paintStatusPill();
  const queue = [...list];
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const i = queue.shift();
      const prev = status[i.id];
      status[i.id] = await ping(i.url);
      if (!quiet || !prev || prev.ok !== status[i.id].ok) paintStatus(i.id);
    }
  }));
  sessionStorage.setItem('lobby.status', JSON.stringify(status));
  checking = false; quiet = false;
  items().forEach(i => $$(`[data-lat="${i.id}"]`).forEach(el => { el.textContent = latText(i.id); }));
  paintStatusPill();
}
function statusDot(id) {
  const s = status[id];
  const cls = !s ? (checking && !quiet ? 'wait' : '') : s.ok ? 'ok' : 'ko';
  return `<i class="dot ${cls}" data-dot="${id}" title="${!s ? 'Non vérifié' : s.ok ? 'En ligne' : 'Hors ligne'}"></i>`;
}
function latText(id) { const s = status[id]; return s?.ms ? `${s.ms} ms` : s && !s.ok ? 'hors ligne' : ''; }
function paintStatus(id) {
  $$(`[data-dot="${id}"]`).forEach(el => { el.outerHTML = statusDot(id); });
  $$(`[data-lat="${id}"]`).forEach(el => { el.textContent = latText(id); });
  if (!quiet) paintStatusPill(); // en mode discret, la pastille ne change qu'une fois, à la fin
}
function paintStatusPill() {
  const list = items().filter(i => i.url);
  const done = list.filter(i => status[i.id]);
  const ok = done.filter(i => status[i.id].ok).length;
  const ko = done.length - ok;
  const pill = $('#statusPill');
  const busy = checking && !quiet;
  const cls = busy ? 'wait' : !done.length ? '' : ko ? 'ko' : 'ok';
  const html = `<i class="dot ${cls}"></i><span>${busy ? '…' : done.length ? (ko ? `${ko}<span class="full"> hors ligne</span>` : `${ok}/${list.length}<span class="full"> en ligne</span>`) : 'Statut'}</span>`;
  if (pill.innerHTML !== html) pill.innerHTML = html; // pas de réécriture inutile
  const st = $('#statOnline'); if (st) st.textContent = done.length ? `${ok}/${list.length}` : '—';
}

/* ============================================================
   GitHub (API publique, mise en cache 15 min)
   ============================================================ */
const gh = { repos: null, events: null };
async function ghGet(path, ttl = 15 * 60e3) {
  const k = 'lobby.gh:' + path;
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(k)); } catch {}
  if (cached && Date.now() - cached.t < ttl) return cached.d;
  try {
    const r = await fetch('https://api.github.com' + path, { headers: { Accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(r.status);
    const d = await r.json();
    try { localStorage.setItem(k, JSON.stringify({ t: Date.now(), d })); } catch {}
    return d;
  } catch { return cached?.d ?? null; }
}
async function loadGitHub(force = false) {
  if (force) Object.keys(localStorage).filter(k => k.startsWith('lobby.gh:')).forEach(k => localStorage.removeItem(k));
  const [repos, ...pages] = await Promise.all([
    ghGet(`/users/${OWNER}/repos?per_page=100&sort=pushed`),
    ...[1, 2, 3].map(n => ghGet(`/users/${OWNER}/events/public?per_page=100&page=${n}`)),
  ]);
  if (Array.isArray(repos)) gh.repos = Object.fromEntries(repos.map(r => [r.name, r]));
  const events = pages.filter(Array.isArray).flat();
  if (events.length) gh.events = events;
  if (['home', 'activite'].includes(current)) render();
  if (!$('#paletteWrap').hidden) paintPalette();
}

/* ============================================================
   Ouvrir une app
   ============================================================ */
function launch(id, { repo = false } = {}) {
  const i = item(id); if (!i) return;
  const url = repo ? repoUrl(i) : i.url;
  if (!url) return;
  if (!repo) {
    S.opens[id] = (S.opens[id] || 0) + 1;
    S.recent = [id, ...S.recent.filter(x => x !== id)].slice(0, 12);
    save();
  }
  haptic();
  if (S.newTab && !i.isSkill) window.open(url, '_blank', 'noopener');
  else location.href = url;
}
const haptic = () => { try { navigator.vibrate?.(8); } catch {} };
function togglePin(id) {
  S.pins = S.pins.includes(id) ? S.pins.filter(x => x !== id) : [...S.pins, id];
  save(); toast(S.pins.includes(id) ? 'Épinglé aux favoris' : 'Retiré des favoris'); render();
}
function hide(id) {
  S.hidden = [...new Set([...S.hidden, id])]; S.pins = S.pins.filter(x => x !== id); save();
  toast(`${item(id)?.name} masqué`, 'Annuler', () => { S.hidden = S.hidden.filter(x => x !== id); save(); render(); });
  render();
}
async function share(id) {
  const i = item(id);
  try {
    if (navigator.share) await navigator.share({ title: i.name, url: i.url });
    else { await navigator.clipboard.writeText(i.url); toast('Lien copié'); }
  } catch {}
}

/* ============================================================
   Composants
   ============================================================ */
function tile(i) {
  const cat = CATEGORIES[i.cat];
  return `<div class="tile" style="--c:${i.color}" data-open="${i.id}" tabindex="0" role="link" aria-label="Ouvrir ${esc(i.name)}">
    <div class="thumb">${i.shot ? `<img src="${i.shot}" alt="" loading="lazy" decoding="async">` : `<div style="position:absolute;inset:0;display:grid;place-items:center;font-size:44px;font-weight:800;color:${i.color};${iconStyle(i)}">${mono(i)}</div>`}</div>
    <span class="badge">${cat?.icon || ''} ${esc(cat?.label || '')}</span>
    <button class="more" data-menu="${i.id}" aria-label="Options"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg></button>
    <div class="body">
      <div class="name">${statusDot(i.id)}<span>${esc(i.name)}</span>${S.pins.includes(i.id) ? '<svg class="pin" viewBox="0 0 24 24" style="width:14px;height:14px"><path d="m12 17-5 3 1.5-5.5L4 10.5l5.7-.3L12 5l2.3 5.2 5.7.3-4.5 4 1.5 5.5z" fill="currentColor"/></svg>' : ''}</div>
      <div class="desc">${esc(i.desc || '')}</div>
      <div class="meta"><span>${i.isSkill ? 'Skill · démo' : pushedAt(i) ? ago(pushedAt(i)) : esc(hostOf(i.url))}</span><span class="lat" data-lat="${i.id}">${latText(i.id)}</span></div>
    </div>
  </div>`;
}
function chip(i, sub) {
  return `<a class="app-chip" style="--c:${i.color}" data-open="${i.id}" href="${esc(i.url)}">
    <span class="ic" style="${iconStyle(i)}"></span>
    <span><b>${esc(i.name)}</b><small>${sub}</small></span></a>`;
}
function hero(p) {
  return `<div class="hero" style="--c:${p.color};--c2:${p.color2}" data-sheet="${p.id}" tabindex="0">
    <div class="shot" style="background-image:url('shots/${p.id}.webp')"></div>
    <div class="phone" style="background-image:url('shots/${p.id}.webp')"></div>
    <span class="kind">${esc(p.kind)}</span>
    <h3>${esc(p.name)}</h3>
    <p>${esc(p.tagline)}</p>
    <div class="row">
      <button class="btn primary" data-open="${p.id}">Lancer <svg viewBox="0 0 24 24" style="width:16px;height:16px"><path d="M7 17 17 7M8 7h9v9"/></svg></button>
      <button class="btn" data-sheet="${p.id}">Fiche</button>
      <span style="margin-left:auto;display:flex;gap:6px;align-items:center;font-size:12px;color:#cfcde2">${statusDot(p.id)}<span data-lat="${p.id}">${latText(p.id)}</span></span>
    </div>
  </div>`;
}
function tlRow(i, sub, when) {
  return `<div class="tl" style="--c:${i.color || 'var(--a1)'}" data-sheet="${i.id}">
    <span class="ic" style="${iconStyle(i)}">${mono(i)}</span>
    <div style="min-width:0"><b>${esc(i.name)}</b><small>${sub}</small></div>
    <time>${when}</time></div>`;
}
const todoStats = id => { const t = S.todos[id] || []; return { done: t.filter(x => x.done).length, total: t.length }; };

/* ============================================================
   Vues
   ============================================================ */
const VIEWS = {
  home() {
    const list = items();
    const pins = S.pins.map(item).filter(i => i && !S.hidden.includes(i.id));
    const recent = S.recent.map(item).filter(i => i && !S.hidden.includes(i.id)).slice(0, 8);
    const latest = [...list].filter(pushedAt).sort((a, b) => new Date(pushedAt(b)) - new Date(pushedAt(a))).slice(0, 5);
    const totalOpens = Object.values(S.opens).reduce((a, b) => a + b, 0);
    const openTasks = PROJECTS.reduce((n, p) => n + (S.todos[p.id] || []).filter(t => !t.done).length, 0);
    const featured = PROJECTS.filter(p => !S.hidden.includes(p.id));
    return `
      <section class="lobby-hero" aria-labelledby="lobbyTitle">
        <div class="lobby-intro">
          <h1 id="lobbyTitle">Zeynzer <span>Lobby</span></h1>
          <p>Ton espace pour lancer tes apps, retrouver tes dépôts et suivre tes projets.</p>
          <div class="lobby-actions">
            <a class="btn primary" href="#/apps">Explorer les apps ${ICONS.link}</a>
            <a class="btn" href="#/activite">${ICONS.gh} Activité GitHub</a>
          </div>
        </div>
      </section>
      <section class="section overview" aria-label="Vue d’ensemble"><div class="stats">
        <div class="stat"><span>${ICONS.grid} Disponibilité</span><b id="statOnline">—</b></div>
        <a class="stat" href="#/projets"><span>${ICONS.layers} Projets</span><b>${PROJECTS.length}</b></a>
        <a class="stat" href="#/projets"><span>${ICONS.tasks} Tâches ouvertes</span><b>${openTasks}</b></a>
        <a class="stat" href="#/apps"><span>${ICONS.play} Ouvertures</span><b>${totalOpens}</b></a>
      </div></section>
      <section class="section">
        <div class="sec-head"><h2>Favoris</h2><a href="#/apps">Toutes les apps ${ICONS.link}</a></div>
        ${pins.length ? `<div class="chips-row">${pins.map(i => chip(i, CATEGORIES[i.cat]?.label || '')).join('')}</div>` : '<div class="empty">Épingle tes apps préférées avec le menu ⋯ d’une tuile.</div>'}
      </section>
      ${featured.length ? `<section class="section">
        <div class="sec-head"><h2>Projets phares</h2><div class="rail-controls">
          <button data-rail-step="-1" aria-controls="featuredProjects" aria-label="Projets précédents">${ICONS.left}</button>
          <button data-rail-step="1" aria-controls="featuredProjects" aria-label="Projets suivants">${ICONS.right}</button>
          <a href="#/projets">Tout voir ${ICONS.link}</a>
        </div></div>
        <div class="hero-rail" id="featuredProjects">${featured.map(hero).join('')}</div>
      </section>` : ''}
      ${recent.length ? `<section class="section"><div class="sec-head"><h2>Récemment ouverts</h2><button data-act="clear-recent">Effacer</button></div>
        <div class="chips-row">${recent.map(i => chip(i, `${S.opens[i.id] || 0} ouverture${(S.opens[i.id] || 0) > 1 ? 's' : ''}`)).join('')}</div></section>` : ''}
      <section class="section">
        <div class="sec-head"><h2>Derniers envois</h2><a href="#/activite">Activité</a></div>
        <div class="card" style="padding:6px"><div class="timeline">${latest.map(i => tlRow(i, esc(gh.repos?.[i.repo]?.description || i.desc || ''), ago(pushedAt(i)))).join('')}</div></div>
      </section>`;
  },

  projets() {
    return `<h1 class="page-title">Projets</h1><p class="page-sub">Tes gros chantiers, avec leurs liens, tâches et notes.</p>
      <div class="proj-list">${PROJECTS.map(p => {
        const t = todoStats(p.id);
        return `<div class="proj" style="--c:${p.color};--c2:${p.color2}" data-sheet="${p.id}" tabindex="0">
          <div class="pshot" style="background-image:url('shots/${p.id}.webp')"></div>
          <div style="min-width:0">
            <span class="kind">${esc(p.kind)}</span>
            <h3>${esc(p.name)} ${statusDot(p.id)}</h3>
            <p>${esc(p.tagline)}</p>
            <div class="tags">${p.stack.slice(0, 4).map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>
            <div class="foot">
              <span>Envoi ${ago(pushedAt(p))}</span>
              ${t.total ? `<span>${t.done}/${t.total} tâches</span><span class="progress"><i style="width:${(t.done / t.total) * 100}%"></i></span>` : '<span>Aucune tâche</span>'}
            </div>
            <div class="row" style="display:flex;gap:8px;margin-top:12px">
              <button class="btn primary sm" data-open="${p.id}">Lancer</button>
              <button class="btn sm" data-repo="${p.id}">Dépôt</button>
            </div>
          </div>
        </div>`;
      }).join('')}</div>`;
  },

  apps() {
    const all = items();
    const counts = all.reduce((m, i) => (m[i.cat] = (m[i.cat] || 0) + 1, m), {});
    let list = S.cat === 'all' ? all : S.cat === 'pins' ? all.filter(i => S.pins.includes(i.id)) : all.filter(i => i.cat === S.cat);
    const sorters = {
      recent: (a, b) => new Date(pushedAt(b) || 0) - new Date(pushedAt(a) || 0),
      used: (a, b) => (S.opens[b.id] || 0) - (S.opens[a.id] || 0),
      az: (a, b) => a.name.localeCompare(b.name, 'fr'),
      fast: (a, b) => (status[a.id]?.ms ?? 1e9) - (status[b.id]?.ms ?? 1e9),
    };
    list = [...list].sort(sorters[S.sort] || sorters.recent);
    return `<h1 class="page-title">Apps</h1><p class="page-sub">${all.filter(i => !i.isSkill).length} sites actifs sur GitHub Pages${all.some(i => i.isSkill) ? ` · ${all.filter(i => i.isSkill).length} démo de skill` : ""}.</p>
      <div class="toolbar">
        <div class="seg" id="catSeg">
          <button data-cat="all" class="${S.cat === 'all' ? 'on' : ''}">Tout<small>${all.length}</small></button>
          <button data-cat="pins" class="${S.cat === 'pins' ? 'on' : ''}">★ Favoris<small>${S.pins.length}</small></button>
          ${Object.entries(CATEGORIES).filter(([k]) => counts[k]).map(([k, c]) => `<button data-cat="${k}" class="${S.cat === k ? 'on' : ''}">${c.label}<small>${counts[k]}</small></button>`).join('')}
        </div>
        <select class="select" id="sortSel" aria-label="Trier">
          ${[['recent', 'Mis à jour'], ['used', 'Plus ouverts'], ['az', 'A → Z'], ['fast', 'Plus rapides']].map(([v, l]) => `<option value="${v}" ${S.sort === v ? 'selected' : ''}>${l}</option>`).join('')}
        </select>
      </div>
      ${list.length ? `<div class="grid">${list.map(tile).join('')}</div>` : '<div class="empty">Rien ici pour le moment.</div>'}`;
  },

  activite() {
    const repos = gh.repos ? Object.values(gh.repos) : Object.entries(PUSH_SNAPSHOT).map(([name, pushed_at]) => ({ name, pushed_at }));
    const known = new Set([...items({ withHidden: true }).map(i => i.repo).filter(Boolean), ...KNOWN_NO_PAGES]);
    const detected = repos.filter(r => r.has_pages && !known.has(r.name));
    const byRepo = Object.fromEntries(items({ withHidden: true }).filter(i => i.repo).map(i => [i.repo, i]));

    // Carte de chaleur (événements publics des 13 dernières semaines)
    const days = 91, counts = {};
    (gh.events || []).forEach(e => { const d = e.created_at.slice(0, 10); counts[d] = (counts[d] || 0) + (e.type === 'PushEvent' ? (e.payload?.size || 1) : 1); });
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - days + 1 - ((start.getDay() + 6) % 7));
    let cells = '', total = 0;
    for (let d = new Date(start); d <= new Date(); d.setDate(d.getDate() + 1)) {
      const k = d.toISOString().slice(0, 10), n = counts[k] || 0; total += n;
      cells += `<i data-l="${n === 0 ? 0 : n < 2 ? 1 : n < 4 ? 2 : n < 8 ? 3 : 4}" title="${k} : ${n}"></i>`;
    }

    // Langages (par taille de dépôt)
    const LC = { JavaScript: '#f7df1e', HTML: '#e34c26', CSS: '#663399', Python: '#3572a5', TypeScript: '#3178c6', PLpgSQL: '#336790', Java: '#b07219' };
    const lang = {};
    repos.forEach(r => { if (r.language) lang[r.language] = (lang[r.language] || 0) + (r.size || 1); });
    const lt = Object.values(lang).reduce((a, b) => a + b, 0);
    const langs = Object.entries(lang).sort((a, b) => b[1] - a[1]);

    // Fil regroupé : les envois successifs sur un même dépôt le même jour ne font qu'une ligne
    const feed = [];
    for (const e of (gh.events || []).filter(e => ['PushEvent', 'CreateEvent', 'PullRequestEvent', 'ReleaseEvent'].includes(e.type))) {
      const last = feed.at(-1);
      if (last && e.type === 'PushEvent' && last.type === 'PushEvent' && last.repo.name === e.repo.name && last.created_at.slice(0, 10) === e.created_at.slice(0, 10)) {
        last.n++; last.branches.add((e.payload?.ref || '').replace('refs/heads/', '')); continue;
      }
      if (feed.length >= 20) break;
      feed.push({ ...e, n: 1, branches: new Set([(e.payload?.ref || '').replace('refs/heads/', '')]) });
    }
    const evText = e => {
      const repo = e.repo.name.split('/')[1];
      if (e.type === 'PushEvent') {
        const br = [...e.branches].filter(Boolean);
        const m = e.n === 1 && e.payload?.commits?.at(-1)?.message?.split('\n')[0];
        return m ? esc(m) : `${e.n} envoi${e.n > 1 ? 's' : ''} sur ${esc(br.slice(0, 2).join(', ') || 'main')}${br.length > 2 ? ` +${br.length - 2}` : ''}`;
      }
      if (e.type === 'CreateEvent') return `Création ${e.payload?.ref_type === 'repository' ? 'du dépôt' : `de ${esc(e.payload?.ref_type)} ${esc(e.payload?.ref || '')}`}`;
      if (e.type === 'PullRequestEvent') return `PR ${esc(e.payload?.action)} : ${esc(e.payload?.pull_request?.title || '')}`;
      return `Release ${esc(e.payload?.release?.tag_name || '')}`;
    };
    const pseudo = name => byRepo[name] || { id: '', name, color: '#64627d', cat: 'labo' };

    return `<h1 class="page-title">Activité</h1><p class="page-sub">${gh.repos ? 'Données GitHub en direct.' : 'Instantané local · GitHub n’a pas répondu (limite de requêtes ou hors ligne).'} <button class="btn sm" data-act="refresh-gh" style="margin-left:6px">Actualiser</button></p>
      ${detected.length ? `<section class="section"><div class="sec-head"><h2>Nouveaux sites détectés</h2></div><div class="detected">
        ${detected.map(r => `<div class="tl" style="--c:var(--a2)"><span class="ic">${esc(r.name[0].toUpperCase())}</span>
          <div style="min-width:0"><b>${esc(r.name)}</b><small>${esc(r.description || `${PAGES}/${r.name}/`)}</small></div>
          <button class="btn sm primary" data-add-repo="${esc(r.name)}">Ajouter</button></div>`).join('')}</div></section>` : ''}
      <section class="section"><div class="card">
        <div class="sec-head" style="margin:0 0 10px"><h2>13 dernières semaines</h2><span style="color:var(--muted);font-size:13px">${gh.events ? `${total} contributions publiques` : '—'}</span></div>
        <div class="heat">${cells}</div>
        ${langs.length ? `<div class="sec-head" style="margin:16px 0 0"><h2>Langages</h2></div>
        <div class="langs">${langs.map(([l, n]) => `<span style="width:${(n / lt) * 100}%;background:${LC[l] || '#888'}"></span>`).join('')}</div>
        <div class="legend">${langs.map(([l, n]) => `<span><i style="background:${LC[l] || '#888'}"></i>${esc(l)} ${Math.round((n / lt) * 100)} %</span>`).join('')}</div>` : ''}
      </div></section>
      ${feed.length ? `<section class="section"><div class="sec-head"><h2>Fil d’activité</h2></div><div class="card" style="padding:6px"><div class="timeline">
        ${feed.map(e => { const p = pseudo(e.repo.name.split('/')[1]); return tlRow(p, evText(e), ago(e.created_at)).replace(`data-sheet="${p.id}"`, p.id ? `data-sheet="${p.id}"` : `data-href="https://github.com/${esc(e.repo.name)}"`); }).join('')}
      </div></div></section>` : ''}
      <section class="section"><div class="sec-head"><h2>Tous les dépôts</h2><a href="https://github.com/${OWNER}?tab=repositories" target="_blank" rel="noopener">GitHub</a></div>
        <div class="card" style="padding:6px"><div class="timeline">
        ${[...repos].sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at)).map(r => {
          const p = pseudo(r.name);
          const sub = `${r.language ? esc(r.language) + ' · ' : ''}${p.id ? 'dans le lobby' : r.has_pages ? 'site actif' : 'sans site'}${r.stargazers_count ? ` · ★ ${r.stargazers_count}` : ''}`;
          return tlRow(p, sub, ago(r.pushed_at)).replace(`data-sheet="${p.id}"`, p.id ? `data-sheet="${p.id}"` : `data-href="https://github.com/${OWNER}/${esc(r.name)}"`);
        }).join('')}
      </div></div></section>`;
  },

  claude() {
    const list = items().filter(i => i.isSkill);
    const triggers = list.reduce((n, k) => n + k.triggers.length, 0);
    return `<div class="cp-head">
        <span class="cp-badge">✳ Claude Pro</span>
        <h1 class="page-title">Mes skills</h1>
        <p class="page-sub">Les savoir-faire que tu as appris à Claude. Chacun a sa démo jouable et l’artifact d’origine.</p>
      </div>
      <section class="section"><div class="stats">
        <div class="stat"><b>${list.length}</b><span>skill${list.length > 1 ? 's' : ''}</span></div>
        <div class="stat"><b>${list.length}</b><span>démo${list.length > 1 ? 's' : ''}</span></div>
        <div class="stat"><b>${list.filter(k => k.artifact).length}</b><span>artifacts</span></div>
        <div class="stat"><b>${triggers}</b><span>phrases clés</span></div>
      </div></section>
      <section class="section">
        <div class="skill-list">${list.map(k => `
          <article class="skill" style="--c:${k.color};--c2:${k.color2}">
            <a class="skill-demo" href="${esc(k.url)}" data-open="${k.id}" aria-label="Essayer la démo ${esc(k.name)}">
              <img src="shots/${k.id}-wide.webp" alt="" loading="lazy" decoding="async">
              <span class="play">${ICONS.play} Essayer en direct</span>
            </a>
            <div class="skill-body">
              <span class="kind">${esc(k.kind)}</span>
              <h3>${esc(k.name)}</h3>
              <p>${esc(k.tagline)}</p>
              <div class="tags">${k.techniques.slice(0, 4).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
              <div class="say">Dis à Claude ${k.triggers.slice(0, 3).map(t => `<span class="tag trig">« ${esc(t)} »</span>`).join(' ')}</div>
              <div class="row">
                <button class="btn primary sm" data-open="${k.id}">${ICONS.play} Démo</button>
                ${k.artifact ? `<a class="btn sm" href="${esc(k.artifact)}" target="_blank" rel="noopener">Artifact</a>` : ''}
                <button class="btn sm" data-copy="${esc(k.id)}:0">Copier un prompt</button>
                <button class="btn sm" data-sheet="${k.id}">Fiche</button>
              </div>
            </div>
          </article>`).join('')}
          <div class="skill-next">
            <b>Prochain skill</b>
            <span>Quand tu crées un skill avec Claude, demande-moi de l’ajouter ici : je mets sa démo et son artifact dans le lobby.</span>
          </div>
        </div>
      </section>`;
  },

  reglages() {
    const hidden = S.hidden.map(item).filter(Boolean);
    return `<h1 class="page-title">Réglages</h1><p class="page-sub">Ton lobby, à ta façon.</p>
      <section class="section"><div class="sec-head"><h2>Profil et apparence</h2></div><div class="set-group">
        <div class="set"><div class="t"><b>Prénom</b><small>Utilisé pour l’accueil</small></div><input class="field" id="nameIn" value="${esc(S.name)}" style="max-width:180px"></div>
        <div class="set"><div class="t"><b>Couleurs</b><small>${THEMES[S.theme]?.[2] || ''}</small></div><div class="swatches">
          ${Object.entries(THEMES).map(([k, [a, b, l]]) => `<button class="swatch ${S.theme === k ? 'on' : ''}" style="--s1:${a};--s2:${b}" data-theme="${k}" aria-label="${l}"></button>`).join('')}</div></div>
        <div class="set"><div class="t"><b>Fond animé</b><small>Lueurs en arrière-plan</small></div><input type="checkbox" class="switch" data-set="motion" ${S.motion ? 'checked' : ''}></div>
        <div class="set"><div class="t"><b>Ouvrir dans un nouvel onglet</b><small>Le lobby reste ouvert derrière</small></div><input type="checkbox" class="switch" data-set="newTab" ${S.newTab ? 'checked' : ''}></div>
        <div class="set"><div class="t"><b>Vérifier les sites au lancement</b><small>Point vert / rouge et latence</small></div><input type="checkbox" class="switch" data-set="statusAuto" ${S.statusAuto ? 'checked' : ''}></div>
      </div></section>

      <section class="section"><div class="sec-head"><h2>Verrouillage</h2></div><div class="set-group">
        <div class="set"><div class="t"><b>Code d’accès</b><small>${S.pinHash ? 'Actif · demandé à chaque ouverture' : 'Désactivé'}</small></div>
          <div style="display:flex;gap:8px">${S.pinHash ? '<button class="btn sm" data-act="pin-set">Changer</button><button class="btn sm danger" data-act="pin-off">Retirer</button>' : '<button class="btn sm primary" data-act="pin-set">Définir</button>'}</div></div>
        ${S.pinHash ? `<div class="set"><div class="t"><b>Reverrouiller après</b><small>Temps passé en arrière-plan</small></div>
          <select class="select" id="lockDelay">${[[0, 'Immédiatement'], [1, '1 min'], [5, '5 min'], [15, '15 min'], [60, '1 h']].map(([v, l]) => `<option value="${v}" ${+S.lockDelay === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div class="set"><div class="t"><b>Verrouiller maintenant</b><small>Raccourci : touche L</small></div><button class="btn sm" data-act="lock">Verrouiller</button></div>` : ''}
        <div class="set"><div class="t"><small>Le code cache le lobby aux regards (il est vérifié sur l’appareil). Les sites eux-mêmes restent publics.</small></div></div>
      </div></section>

      <section class="section"><div class="sec-head"><h2>Liens perso</h2></div><div class="set-group">
        ${S.custom.map(c => `<div class="set"><div class="t"><b>${esc(c.name)}</b><small>${esc(c.url)}</small></div><button class="btn sm danger" data-del-custom="${esc(c.id)}">Supprimer</button></div>`).join('')}
        <form class="set" id="customForm" style="flex-wrap:wrap">
          <input class="field" name="name" placeholder="Nom" required style="flex:1 1 120px">
          <input class="field" name="url" type="url" placeholder="https://…" required style="flex:2 1 200px">
          <select class="select" name="cat">${Object.entries(CATEGORIES).filter(([k]) => k !== 'projets').map(([k, c]) => `<option value="${k}">${c.label}</option>`).join('')}</select>
          <button class="btn sm primary">Ajouter</button>
        </form>
      </div></section>

      ${hidden.length ? `<section class="section"><div class="sec-head"><h2>Apps masquées</h2></div><div class="card hidden-list">
        ${hidden.map(i => `<button class="btn sm" data-unhide="${i.id}">↺ ${esc(i.name)}</button>`).join('')}</div></section>` : ''}

      <section class="section"><div class="sec-head"><h2>Application</h2></div><div class="set-group">
        <div class="set" id="installRow"><div class="t"><b>Installer le lobby</b><small id="installHint">${isStandalone() ? 'Déjà installé ✓' : /iphone|ipad/i.test(navigator.userAgent) ? 'Safari → Partager → Sur l’écran d’accueil' : 'Ajoute-le comme une vraie app'}</small></div>
          ${installEvt ? '<button class="btn sm primary" data-act="install">Installer</button>' : ''}</div>
        <div class="set"><div class="t"><b>Sauvegarde</b><small>Favoris, notes, tâches, liens, réglages</small></div><div style="display:flex;gap:8px"><button class="btn sm" data-act="export">Exporter</button><button class="btn sm" data-act="import">Importer</button></div></div>
        <div class="set"><div class="t"><b>Données GitHub</b><small>Vider le cache et recharger</small></div><button class="btn sm" data-act="refresh-gh">Actualiser</button></div>
        <div class="set"><div class="t"><b>Réinitialiser</b><small>Efface tout le lobby sur cet appareil</small></div><button class="btn sm danger" data-act="reset">Réinitialiser</button></div>
        <div class="set"><div class="t"><small>Lobby v${VERSION} · raccourcis : ⌘K ou / recherche · 1-6 onglets · L verrou</small></div></div>
      </div></section>`;
  },
};

/* ============================================================
   Fiche détaillée (projets et apps)
   ============================================================ */
const ICONS = {
  grid: '<svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg>',
  layers: '<svg viewBox="0 0 24 24"><path d="m3 7 9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5"/></svg>',
  tasks: '<svg viewBox="0 0 24 24"><path d="m4 7 2 2 4-4m3 3h7M4 16l2 2 4-4m3 3h7"/></svg>',
  left: '<svg viewBox="0 0 24 24"><path d="m15 6-6 6 6 6"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>',
  gh: '<svg viewBox="0 0 24 24"><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg>',
  commit: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M3 12h6m6 0h6"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="m6 4 14 8-14 8z"/></svg>',
  bug: '<svg viewBox="0 0 24 24"><path d="M12 20v-9m-6 1H2m20 0h-4M6.5 7.5 4 5m13.5 2.5L20 5M6 16l-3 3m15-3 3 3M8 8a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0z"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M4.2 4.2l2.1 2.1m11.4 11.4 2.1 2.1M2 12h3m14 0h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
  db: '<svg viewBox="0 0 24 24"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 17-5 3 1.5-5.5L4 10.5l5.7-.3L12 5l2.3 5.2 5.7.3-4.5 4 1.5 5.5z"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v12m-4-8 4-4 4 4M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
  hide: '<svg viewBox="0 0 24 24"><path d="m3 3 18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
};

// Sections de la fiche d'un skill Claude
function skillSections(k) {
  const demo = n => `${k.url}?preset=${encodeURIComponent(n)}`;
  return `
    <h4>Ce que fait le skill</h4><ul class="hl">${k.techniques.map(t => `<li>${esc(t)}</li>`).join('')}</ul>
    <h4>Fonctionne pour</h4><div class="tags">${k.targets.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
    <h4>Il se déclenche quand tu dis</h4><div class="tags">${k.triggers.map(t => `<span class="tag trig">« ${esc(t)} »</span>`).join('')}</div>
    ${k.presets?.length ? `<h4>Préréglages de la démo</h4><div class="links">${k.presets.map(n => `<a href="${esc(demo(n))}" data-skill-demo>${ICONS.play}${esc(n)}</a>`).join('')}</div>` : ''}
    <h4>Prompts prêts à copier</h4>
    <div class="prompts">${k.prompts.map((t, n) => `<button class="prompt" data-copy="${esc(k.id)}:${n}"><span>${esc(t)}</span><em>Copier</em></button>`).join('')}</div>`;
}

function openSheet(id, { push = true } = {}) {
  closeMenu();
  const i = item(id); if (!i) return;
  // Pas d'entrée d'historique : sinon le geste « page suivante » (bord droit sur iPhone) rouvrait la dernière fiche
  if (!location.hash.startsWith('#/p/')) sheetBase = location.hash || '#/';
  if (push) history.replaceState(null, '', `#/p/${id}`);
  const wasHidden = $('#sheetWrap').hidden;
  if (wasHidden) resetSheetStyles();
  const p = i.project ? i : null;
  const repo = repoUrl(i);
  const r = gh.repos?.[i.repo];
  const links = [
    repo && ['Dépôt', repo, 'gh'],
    repo && ['Commits', `${repo}/commits`, 'commit'],
    repo && ['Actions', `${repo}/actions`, 'play'],
    repo && ['Issues', `${repo}/issues`, 'bug'],
    repo && ['Réglages Pages', `${repo}/settings/pages`, 'gear'],
    p?.supabase && ['Supabase', 'https://supabase.com/dashboard/projects', 'db'],
    ...(p?.links || []).map(l => [l.label, l.href, 'link']),
    ...(p?.related || []).map(x => [`${x.name}${x.note ? ` (${x.note})` : ''}`, `https://github.com/${OWNER}/${x.repo}`, 'lock']),
    i.isSkill && ['Démo plein écran', i.url, 'play'],
    i.artifact && ['Artifact d’origine', i.artifact, 'link'],
  ].filter(Boolean);
  const k = i.isSkill ? i : null;
  const todos = S.todos[id] || [];

  $('#sheet').style.setProperty('--c', i.color);
  $('#sheet').style.setProperty('--c2', i.color2 || 'var(--a2)');
  $('#sheet').innerHTML = `
    <div class="cover"><div class="bgimg" style="${iconStyle(i)}"></div><span class="grab"></span>
      <button class="btn icon close" data-close aria-label="Fermer">${ICONS.x}</button></div>
    <div class="head"><div class="pshot" style="${iconStyle(i)}"></div>
      <div><span class="kind">${esc(p?.kind || k?.kind || CATEGORIES[i.cat]?.label || '')}</span><h2>${esc(i.name)}</h2></div></div>
    <div class="inner">
      <p class="lead">${esc(p?.tagline || k?.tagline || i.desc || '')}</p>
      <div class="actions">
        <button class="btn primary" data-open="${id}">${k ? 'Essayer la démo' : 'Lancer'} ${k ? ICONS.play : ICONS.link}</button>
        ${repo ? `<button class="btn" data-repo="${id}">${ICONS.gh} Dépôt</button>` : ''}
        <button class="btn icon" data-pin="${id}" aria-label="Favori" style="${S.pins.includes(id) ? 'color:var(--warn)' : ''}">${ICONS.star}</button>
        <button class="btn icon" data-share="${id}" aria-label="Partager">${ICONS.share}</button>
      </div>
      <div class="kv">
        <div><small>Statut</small><b style="display:flex;gap:8px;align-items:center">${statusDot(id)}<span data-lat="${id}">${latText(id) || '—'}</span></b></div>
        ${k ? `<div><small>Skill Claude</small><b style="font-family:var(--mono);font-size:13px">${esc(k.skill)}</b></div><div><small>Créé</small><b>${ago(k.created)}</b></div>` : `<div><small>Dernier envoi</small><b>${ago(pushedAt(i))}</b></div>`}
        <div><small>Adresse</small><b style="font-size:12.5px;word-break:break-all">${esc(hostOf(i.url))}${esc(new URL(i.url).pathname)}</b></div>
        <div><small>Ouvert</small><b>${S.opens[id] || 0} fois</b></div>
        ${r?.language ? `<div><small>Langage</small><b>${esc(r.language)}</b></div>` : ''}
        ${r?.size ? `<div><small>Taille du dépôt</small><b>${(r.size / 1024).toFixed(1)} Mo</b></div>` : ''}
      </div>
      ${p ? `<h4>Points forts</h4><ul class="hl">${p.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
        <h4>Stack</h4><div class="tags">${p.stack.map(s => `<span class="tag">${esc(s)}</span>`).join('')}</div>` : ''}
      ${k ? skillSections(k) : ''}
      ${links.length ? `<h4>Raccourcis</h4><div class="links">${links.map(([l, h, ic]) => `<a href="${esc(h)}" target="_blank" rel="noopener">${ICONS[ic]}${esc(l)}</a>`).join('')}</div>` : ''}
      ${repo ? `<h4>Derniers commits</h4><div class="commits" id="commits">${'<div class="skeleton"></div>'.repeat(3)}</div>` : ''}
      <h4>Tâches ${todos.length ? `· ${todos.filter(t => t.done).length}/${todos.length}` : ''}</h4>
      <div class="todos" id="todos">${todos.map((t, k) => `<label class="todo ${t.done ? 'done' : ''}"><input type="checkbox" data-todo="${k}" ${t.done ? 'checked' : ''}><span>${esc(t.text)}</span><button data-todo-del="${k}" aria-label="Supprimer">${ICONS.x}</button></label>`).join('')}</div>
      <form class="add-row" id="todoForm"><input class="field" name="t" placeholder="Nouvelle tâche…" autocomplete="off"><button class="btn">Ajouter</button></form>
      <h4>Notes</h4>
      <textarea class="notes" id="notes" placeholder="Idées, bugs, prochaines étapes… (enregistré automatiquement)">${esc(S.notes[id] || '')}</textarea>
    </div>`;
  const wrap = $('#sheetWrap');
  wrap.hidden = false; wrap.dataset.id = id;
  document.body.style.overflow = 'hidden';
  $('#sheet').scrollTop = 0;

  // Formulaires de la fiche
  $('#todoForm').onsubmit = e => {
    e.preventDefault(); const v = e.target.t.value.trim(); if (!v) return;
    (S.todos[id] ||= []).push({ text: v, done: false, at: Date.now() }); save(); openSheet(id, { push: false });
    setTimeout(() => $('#todoForm .field')?.focus(), 50);
  };
  let nt; $('#notes').oninput = e => { clearTimeout(nt); nt = setTimeout(() => { S.notes[id] = e.target.value; save(); }, 300); };

  if (repo) ghGet(`/repos/${OWNER}/${i.repo}/commits?per_page=6`, 10 * 60e3).then(list => {
    const box = $('#commits'); if (!box || wrap.dataset.id !== id) return;
    box.innerHTML = Array.isArray(list) && list.length ? list.map(c => `<a class="commit" href="${esc(c.html_url)}" target="_blank" rel="noopener"><code>${c.sha.slice(0, 7)}</code><span>${esc(c.commit.message.split('\n')[0])}</span><time>${ago(c.commit.author?.date)}</time></a>`).join('')
      : '<div class="empty">Commits indisponibles (dépôt privé ou hors connexion).</div>';
  });
}
// Fermeture façon iOS : la fiche glisse jusqu'en bas (en gardant l'élan du doigt) pendant que le fond s'efface
let sheetBase = '#/', closing = false;
const IOS_EASE = 'cubic-bezier(.32,.72,0,1)';
const isDesktopSheet = () => matchMedia('(min-width: 800px)').matches;
function resetSheetStyles() {
  const sh = $('#sheet'), bd = $('#sheetWrap .sheet-backdrop');
  for (const el of [sh, bd]) { el.style.transition = ''; el.style.transform = ''; el.style.opacity = ''; el.style.animation = ''; }
}
function closeSheet({ velocity = 0 } = {}) {
  const wrap = $('#sheetWrap'), sh = $('#sheet'), bd = wrap.querySelector('.sheet-backdrop');
  if (wrap.hidden || closing) return;
  closing = true;
  const desktop = isDesktopSheet();
  const from = new DOMMatrixReadOnly(getComputedStyle(sh).transform).m42 || 0;
  const to = desktop ? 24 : sh.offsetHeight + 60;
  // Durée calée sur la vitesse du geste : un lancer rapide part vite, une fermeture au bouton prend son temps
  const dur = velocity > 0 ? Math.max(200, Math.min(420, ((to - from) / velocity) * 1.6)) : desktop ? 260 : 420;
  sh.style.animation = 'none'; bd.style.animation = 'none';
  sh.style.transform = `translate3d(0, ${from}px, 0)`;
  sh.getBoundingClientRect(); // fige le point de départ avant la transition
  sh.style.transition = `transform ${dur}ms ${IOS_EASE}, opacity ${dur}ms ease`;
  bd.style.transition = `opacity ${dur}ms ease`;
  sh.style.transform = desktop ? `translate3d(0, ${to}px, 0) scale(.98)` : `translate3d(0, ${to}px, 0)`;
  if (desktop) sh.style.opacity = '0';
  bd.style.opacity = '0';
  setTimeout(() => {
    wrap.hidden = true; wrap.dataset.id = ''; closing = false;
    resetSheetStyles();
    document.body.style.overflow = '';
    if (location.hash.startsWith('#/p/')) history.replaceState(null, '', sheetBase);
    render();
  }, dur + 20);
}

/* ============================================================
   Menu contextuel
   ============================================================ */
function openMenu(id, x, y) {
  closeMenu();
  const i = item(id); if (!i) return;
  const m = document.createElement('div');
  m.className = 'menu'; m.id = 'menu';
  m.innerHTML = `
    <button data-open="${id}">${ICONS.link} Ouvrir</button>
    <button data-sheet="${id}">${ICONS.info} Fiche, notes, tâches</button>
    ${i.repo ? `<button data-repo="${id}">${ICONS.gh} Ouvrir le dépôt</button>` : ''}
    <hr>
    <button data-pin="${id}">${ICONS.star} ${S.pins.includes(id) ? 'Retirer des favoris' : 'Épingler aux favoris'}</button>
    <button data-share="${id}">${ICONS.share} ${navigator.share ? 'Partager' : 'Copier le lien'}</button>
    <button data-hide="${id}">${ICONS.hide} Masquer</button>`;
  document.body.append(m);
  const r = m.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
  m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
}
const closeMenu = () => $('#menu')?.remove();

/* ============================================================
   Palette de commandes (⌘K)
   ============================================================ */
let palSel = 0, palItems = [], paletteTrigger = null;
const ACTIONS = [
  { id: 'go-home', name: 'Aller à l’accueil', sub: 'Navigation', run: () => go('') },
  { id: 'go-projets', name: 'Aller aux projets', sub: 'Navigation', run: () => go('projets') },
  { id: 'go-apps', name: 'Aller aux apps', sub: 'Navigation', run: () => go('apps') },
  { id: 'go-activite', name: 'Voir l’activité GitHub', sub: 'Navigation', run: () => go('activite') },
  { id: 'go-claude', name: 'Claude Pro : mes skills', sub: 'Navigation', run: () => go('claude') },
  { id: 'go-reglages', name: 'Réglages', sub: 'Navigation', run: () => go('reglages') },
  { id: 'check', name: 'Vérifier tous les sites', sub: 'Statut en ligne et latence', run: () => checkAll(true) },
  { id: 'gh', name: 'Ouvrir mon GitHub', sub: `github.com/${OWNER}`, run: () => window.open(`https://github.com/${OWNER}`, '_blank', 'noopener') },
  { id: 'supa', name: 'Ouvrir Supabase', sub: 'Tableau de bord', run: () => window.open('https://supabase.com/dashboard/projects', '_blank', 'noopener') },
  { id: 'newrepo', name: 'Créer un dépôt', sub: 'github.com/new', run: () => window.open('https://github.com/new', '_blank', 'noopener') },
  { id: 'lock', name: 'Verrouiller le lobby', sub: 'Code d’accès', run: () => S.pinHash ? lock.show() : (go('reglages'), toast('Définis d’abord un code')) },
  { id: 'theme', name: 'Changer de couleurs', sub: 'Thème suivant', run: () => { const k = Object.keys(THEMES); S.theme = k[(k.indexOf(S.theme) + 1) % k.length]; save(); applyTheme(); render(); toast(`Thème ${THEMES[S.theme][2]}`); } },
];
const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function score(q, ...fields) {
  if (!q) return 1;
  const n = norm(fields[0]);
  if (n.startsWith(q)) return 100;
  if (n.includes(q)) return 70;
  if (fields.slice(1).some(f => norm(f).includes(q))) return 40;
  let k = 0; for (const ch of n) if (ch === q[k]) k++;
  return k === q.length ? 20 : 0;
}
const hl = (text, q) => { if (!q) return esc(text); const n = norm(text), at = n.indexOf(q); return at < 0 ? esc(text) : esc(text.slice(0, at)) + '<mark>' + esc(text.slice(at, at + q.length)) + '</mark>' + esc(text.slice(at + q.length)); };
function paintPalette() {
  const q = norm($('#paletteInput').value.trim());
  const apps = items().map(i => ({ i, s: score(q, i.name, i.desc, i.repo, CATEGORIES[i.cat]?.label) + (q ? 0 : (S.opens[i.id] || 0)) }))
    .filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, q ? 12 : 8)
    .map(({ i }) => ({ kind: 'app', id: i.id, name: i.name, sub: i.desc, icon: `<span class="ic" style="${iconStyle(i)}">${mono(i)}</span>` }));
  const acts = ACTIONS.map(a => ({ a, s: score(q, a.name, a.sub) })).filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, q ? 6 : 4)
    .map(({ a }) => ({ kind: 'act', id: a.id, name: a.name, sub: a.sub, icon: `<span class="ic">${ICONS.link.replace('M7 17 17 7M8 7h9v9', 'M5 12h14m-6-6 6 6-6 6')}</span>` }));
  const catalogRepos = new Set(items({ withHidden: true }).map(i => i.repo));
  const repoList = gh.repos ? Object.values(gh.repos) : Object.keys(PUSH_SNAPSHOT).map(name => ({ name }));
  const repos = q ? repoList.filter(r => !catalogRepos.has(r.name))
    .map(r => ({ r, s: score(q, r.name, r.description, r.language) }))
    .filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 8)
    .map(({ r }) => ({ kind: 'repo', id: r.name, name: r.name, sub: r.description || OWNER, icon: `<span class="ic">${ICONS.gh}</span>` })) : [];
  palItems = [...apps, ...repos, ...acts];
  palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
  let idx = 0;
  const group = (title, arr) => arr.length ? `<li class="grp" role="presentation">${title}</li>` + arr.map(x => {
    const index = idx++;
    return `<li class="it" id="palette-option-${index}" data-idx="${index}" role="option">${x.icon}<span class="txt"><b>${hl(x.name, q)}</b><small>${esc(x.sub || '')}</small></span><kbd>↵</kbd></li>`;
  }).join('') : '';
  $('#paletteList').innerHTML = palItems.length ? group('Apps et projets', apps) + group('Dépôts GitHub', repos) + group('Actions', acts) : '<li class="grp" role="presentation">Aucun résultat</li>';
  selectPalette(palSel);
}
function selectPalette(index, scroll = true) {
  palSel = index;
  const input = $('#paletteInput');
  input.removeAttribute('aria-activedescendant');
  $$('#paletteList .it').forEach(el => {
    const active = +el.dataset.idx === index;
    el.classList.toggle('on', active);
    el.setAttribute('aria-selected', String(active));
    if (active) {
      input.setAttribute('aria-activedescendant', el.id);
      if (scroll) el.scrollIntoView({ block: 'nearest' });
    }
  });
}
function openPalette() {
  closeMenu();
  paletteTrigger = document.activeElement;
  $('#paletteWrap').hidden = false;
  const input = $('#paletteInput');
  input.value = '';
  input.setAttribute('aria-expanded', 'true');
  palSel = 0;
  paintPalette();
  input.focus();
}
function closePalette() {
  if ($('#paletteWrap').hidden) return;
  $('#paletteWrap').hidden = true;
  $('#paletteInput').setAttribute('aria-expanded', 'false');
  paletteTrigger?.focus({ preventScroll: true });
  paletteTrigger = null;
}
function runPalette(k, repo = false) {
  const x = palItems[k]; if (!x) return;
  closePalette();
  if (x.kind === 'app') launch(x.id, { repo });
  else if (x.kind === 'repo') window.open(`https://github.com/${OWNER}/${encodeURIComponent(x.id)}`, '_blank', 'noopener');
  else ACTIONS.find(a => a.id === x.id).run();
}

/* ============================================================
   Verrou par code
   ============================================================ */
async function hashPin(pin, salt) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}
const lock = {
  mode: 'unlock', buf: '', first: '', tries: 0,
  show(mode = 'unlock') {
    this.mode = mode; this.buf = ''; this.first = '';
    $('#lock').hidden = false;
    $('#lockHello').textContent = mode === 'unlock' ? `${greeting()}, ${S.name}` : 'Choisis un code (4 à 6 chiffres)';
    $('#lockMsg').textContent = mode === 'unlock' ? '' : 'Valide avec OK';
    this.paint();
  },
  hide() { $('#lock').hidden = true; },
  paint() {
    const n = this.mode === 'unlock' ? (S.pinLen || 4) : Math.max(4, this.buf.length);
    $('#pinDots').innerHTML = Array.from({ length: Math.min(6, n) }, (_, k) => `<i class="${k < this.buf.length ? 'on' : ''}"></i>`).join('');
    $('#keypad').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => `<button data-k="${d}">${d}</button>`).join('')
      + (this.mode === 'unlock' ? '<button class="ghost" data-k="forgot">Oublié ?</button>' : '<button class="ghost" data-k="cancel">Annuler</button>')
      + '<button data-k="0">0</button>'
      + (this.mode === 'unlock' ? '<button class="ghost" data-k="del">⌫</button>' : `<button class="ghost" data-k="${this.buf.length >= 4 ? 'ok' : 'del'}">${this.buf.length >= 4 ? 'OK' : '⌫'}</button>`);
  },
  async key(k) {
    haptic();
    if (k === 'del') this.buf = this.buf.slice(0, -1);
    else if (k === 'cancel') { this.hide(); return; }
    else if (k === 'forgot') { $('#lockMsg').textContent = 'Sans le code : Réglages du navigateur → effacer les données de ce site (les autres apps seront aussi réinitialisées).'; return; }
    else if (k === 'ok') return this.submit();
    else if (/^\d$/.test(k) && this.buf.length < 6) this.buf += k;
    this.paint();
    if (this.mode === 'unlock' && this.buf.length === (S.pinLen || 4)) this.submit();
  },
  async submit() {
    if (this.mode === 'unlock') {
      if (await hashPin(this.buf, S.pinSalt) === S.pinHash) { this.tries = 0; this.hide(); sessionStorage.setItem('lobby.unlocked', '1'); return; }
      this.tries++; this.buf = ''; $('#pinDots').classList.add('shake'); setTimeout(() => $('#pinDots').classList.remove('shake'), 400);
      $('#lockMsg').textContent = this.tries >= 3 ? `Code incorrect (${this.tries} essais)` : 'Code incorrect';
      try { navigator.vibrate?.([30, 40, 30]); } catch {}
      this.paint();
    } else if (this.mode === 'set') {
      this.first = this.buf; this.buf = ''; this.mode = 'confirm';
      $('#lockHello').textContent = 'Confirme le code'; this.paint();
    } else if (this.mode === 'confirm') {
      if (this.buf !== this.first) { this.mode = 'set'; this.buf = ''; $('#lockHello').textContent = 'Les codes diffèrent, recommence'; this.paint(); return; }
      S.pinSalt = crypto.getRandomValues(new Uint32Array(4)).join('-');
      S.pinHash = await hashPin(this.buf, S.pinSalt); S.pinLen = this.buf.length; save();
      sessionStorage.setItem('lobby.unlocked', '1');
      this.hide(); toast('Code d’accès activé'); render();
    }
  },
};
let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = Date.now(); bg.pause(); return; }
  bg.resume();
  if (S.pinHash && hiddenAt && Date.now() - hiddenAt >= S.lockDelay * 60e3) lock.show();
  if (S.statusAuto) checkAll();
});

/* ============================================================
   Fond animé (aurore + étoiles), en pause quand l’onglet est caché
   ============================================================ */
const bg = {
  pause() { $('#bg').classList.remove('moving'); },
  resume() { $('#bg').classList.toggle('moving', S.motion && !document.hidden); },
};

/* ============================================================
   Routeur
   ============================================================ */
let current = 'home';
const go = r => { location.hash = '#/' + r; };
function route() {
  closeMenu(); closePalette();
  const h = location.hash.replace(/^#\/?/, '');
  if (h.startsWith('p/')) {
    const id = h.slice(2);
    if (!document.querySelector('.view')) { current = item(id)?.project ? 'projets' : 'apps'; render(); }
    openSheet(id, { push: false });
    sheetBase = '#/' + (current === 'home' ? '' : current);
    return;
  }
  if (!$('#sheetWrap').hidden) { $('#sheetWrap').hidden = true; document.body.style.overflow = ''; }
  current = VIEWS[h] ? h : 'home';
  render(true);
}
let shown = null, lastHtml = '';
function render(newPage = false) {
  closeMenu();
  const view = $('#view');
  const body = VIEWS[current]();
  const isNew = newPage && shown !== current;
  if (!isNew && shown === current && body === lastHtml) { paintStatusPill(); return; } // rien n'a changé : on ne touche à rien
  lastHtml = body; shown = current;
  const y = scrollY;
  const railX = isNew ? 0 : $('#featuredProjects')?.scrollLeft || 0;
  view.innerHTML = `<div class="view${isNew && S.motion ? ' enter' : ''}">${body}</div>`;
  const rail = $('#featuredProjects');
  if (rail) {
    rail.scrollLeft = railX;
    const updateControls = () => {
      $('[data-rail-step="-1"]').disabled = rail.scrollLeft <= 1;
      $('[data-rail-step="1"]').disabled = rail.scrollWidth - rail.clientWidth - rail.scrollLeft <= 1;
    };
    rail.addEventListener('scroll', updateControls, { passive: true });
    updateControls();
  }
  scrollTo({ top: isNew ? 0 : y });
  paintStatusPill();
  $$('#tabs a').forEach(a => {
    const active = a.dataset.tab === current;
    a.classList.toggle('on', active);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  document.title = { home: 'Zeynzer Lobby', projets: 'Projets · Lobby', apps: 'Apps · Lobby', activite: 'Activité · Lobby', claude: 'Claude Pro · Lobby', reglages: 'Réglages · Lobby' }[current];
}
addEventListener('hashchange', route);

/* ============================================================
   Interactions (délégation)
   ============================================================ */
let lpTimer;
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-copy],[data-skill-demo],[data-open],[data-sheet],[data-repo],[data-menu],[data-pin],[data-share],[data-hide],[data-unhide],[data-act],[data-theme],[data-cat],[data-href],[data-add-repo],[data-del-custom],[data-close],[data-k],[data-todo-del],[data-rail-step],[data-idx]');
  if (!t) { if (!e.target.closest('#menu')) closeMenu(); return; }
  if (t.closest('#menu')) closeMenu();
  const d = t.dataset;
  if (d.railStep) {
    const rail = $('#featuredProjects');
    const step = rail.firstElementChild.offsetWidth + parseFloat(getComputedStyle(rail).columnGap);
    const smooth = S.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    return rail.scrollBy({ left: Number(d.railStep) * step, behavior: smooth ? 'smooth' : 'auto' });
  }
  if (d.copy) {
    const [sid, n] = d.copy.split(':');
    const text = SKILLS.find(x => x.id === sid)?.prompts[+n];
    try { await navigator.clipboard.writeText(text); toast('Prompt copié : colle-le dans Claude'); }
    catch { toast('Copie impossible sur ce navigateur'); }
    return;
  }
  if (d.skillDemo !== undefined) return; // lien normal vers la démo (même onglet)
  if (d.k !== undefined) return lock.key(d.k);
  if (d.close !== undefined) { if (t.closest('#paletteWrap')) closePalette(); else closeSheet(); return; }
  if (d.idx !== undefined) return runPalette(+d.idx);
  if (d.menu) { e.stopPropagation(); const r = t.getBoundingClientRect(); return openMenu(d.menu, r.right - 210, r.bottom + 6); }
  if (d.open) { e.preventDefault(); e.stopPropagation(); return launch(d.open); }
  if (d.repo) { e.stopPropagation(); return launch(d.repo, { repo: true }); }
  if (d.sheet) return openSheet(d.sheet);
  if (d.pin) { togglePin(d.pin); if (!$('#sheetWrap').hidden) openSheet(d.pin, { push: false }); return; }
  if (d.share) return share(d.share);
  if (d.hide) return hide(d.hide);
  if (d.unhide) { S.hidden = S.hidden.filter(x => x !== d.unhide); save(); return render(); }
  if (d.href) return window.open(d.href, '_blank', 'noopener');
  if (d.theme) { S.theme = d.theme; save(); applyTheme(); return render(); }
  if (d.cat) { S.cat = d.cat; save(); return render(); }
  if (d.delCustom) { S.custom = S.custom.filter(c => c.id !== d.delCustom); save(); return render(); }
  if (d.todoDel !== undefined) { e.preventDefault(); const id = $('#sheetWrap').dataset.id; S.todos[id].splice(+d.todoDel, 1); save(); return openSheet(id, { push: false }); }
  if (d.addRepo) {
    const r = gh.repos?.[d.addRepo];
    S.custom.push({ id: 'r_' + d.addRepo, name: d.addRepo, repo: d.addRepo, url: `${PAGES}/${d.addRepo}/`, cat: 'labo', color: '#22d3ee', desc: r?.description || '' });
    save(); toast(`${d.addRepo} ajouté au lobby`); return render();
  }
  switch (d.act) {
    case 'clear-recent': S.recent = []; save(); return render();
    case 'refresh-gh': toast('Actualisation GitHub…'); await loadGitHub(true); return toast(gh.repos ? 'Données GitHub à jour' : 'GitHub injoignable');
    case 'pin-set': return lock.show('set');
    case 'pin-off': S.pinHash = S.pinSalt = null; save(); toast('Code retiré'); return render();
    case 'lock': return lock.show();
    case 'install': installEvt?.prompt(); installEvt = null; return render();
    case 'export': {
      const blob = new Blob([JSON.stringify({ app: 'lobby', v: VERSION, at: new Date().toISOString(), data: { ...S, pinHash: null, pinSalt: null } }, null, 2)], { type: 'application/json' });
      const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `lobby-${new Date().toISOString().slice(0, 10)}.json` });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); return;
    }
    case 'import': {
      const inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'application/json' });
      inp.onchange = async () => {
        try { const j = JSON.parse(await inp.files[0].text()); if (j.app !== 'lobby') throw 0; S = { ...DEFAULTS, ...j.data, pinHash: S.pinHash, pinSalt: S.pinSalt, pinLen: S.pinLen }; save(); applyTheme(); render(); toast('Sauvegarde importée'); }
        catch { toast('Fichier invalide'); }
      };
      return inp.click();
    }
    case 'reset':
      if (!confirm('Effacer favoris, notes, tâches, liens et réglages du lobby ?')) return;
      Object.keys(localStorage).filter(k => k.startsWith('lobby.')).forEach(k => localStorage.removeItem(k));
      S = { ...DEFAULTS }; applyTheme(); render(); return toast('Lobby réinitialisé');
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.set) { S[t.dataset.set] = t.checked; save(); if (t.dataset.set === 'motion') { bg.pause(); bg.resume(); } if (t.dataset.set === 'statusAuto' && t.checked) checkAll(); }
  if (t.id === 'sortSel') { S.sort = t.value; save(); render(); }
  if (t.id === 'lockDelay') { S.lockDelay = +t.value; save(); }
  if (t.id === 'nameIn') { S.name = t.value.trim() || 'Zeyn'; save(); tickClock(); }
  if (t.dataset.todo !== undefined) { const id = $('#sheetWrap').dataset.id; S.todos[id][+t.dataset.todo].done = t.checked; save(); openSheet(id, { push: false }); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'customForm') return;
  e.preventDefault();
  const f = new FormData(e.target);
  let url = String(f.get('url')).trim();
  if (!/^https?:\/\//.test(url)) url = 'https://' + url;
  const colors = ['#8b5cf6', '#22d3ee', '#f43f5e', '#10b981', '#f59e0b', '#ec4899'];
  S.custom.push({ id: 'c_' + Date.now().toString(36), name: String(f.get('name')).trim(), url, cat: f.get('cat'), color: colors[S.custom.length % colors.length] });
  save(); toast('Lien ajouté'); render();
});
// Clic droit / appui long sur une tuile → menu
document.addEventListener('contextmenu', e => { const t = e.target.closest('[data-open].tile, .app-chip, .hero, .proj'); if (!t) return; e.preventDefault(); openMenu(t.dataset.open || t.dataset.sheet, e.clientX, e.clientY); });
document.addEventListener('pointerdown', e => {
  const t = e.target.closest('.tile, .app-chip'); if (!t || e.pointerType !== 'touch') return;
  const { clientX: x, clientY: y } = e;
  lpTimer = setTimeout(() => { haptic(); openMenu(t.dataset.open, x, y); t.addEventListener('click', ev => { ev.stopPropagation(); ev.preventDefault(); }, { once: true, capture: true }); }, 480);
});
['pointerup', 'pointercancel', 'pointermove'].forEach(ev => document.addEventListener(ev, e => { if (ev !== 'pointermove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 6) clearTimeout(lpTimer); }, { passive: true }));
// Halo qui suit le pointeur sur les tuiles
document.addEventListener('pointermove', e => {
  const t = e.target.closest?.('.tile'); if (!t) return;
  const r = t.getBoundingClientRect();
  t.style.setProperty('--mx', `${e.clientX - r.left}px`); t.style.setProperty('--my', `${e.clientY - r.top}px`);
}, { passive: true });

// Clavier
document.addEventListener('keydown', e => {
  if (!$('#lock').hidden) { if (/^\d$/.test(e.key)) lock.key(e.key); else if (e.key === 'Backspace') lock.key('del'); else if (e.key === 'Enter' && lock.mode !== 'unlock') lock.key('ok'); return; }
  const typing = /input|textarea|select/i.test(document.activeElement?.tagName);
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); return $('#paletteWrap').hidden ? openPalette() : closePalette(); }
  if (!$('#paletteWrap').hidden) {
    if (e.key === 'Escape') closePalette();
    else if (e.key === 'ArrowDown') { e.preventDefault(); selectPalette(Math.min(Math.max(0, palItems.length - 1), palSel + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); selectPalette(Math.max(0, palSel - 1)); }
    else if (e.key === 'Enter') { e.preventDefault(); runPalette(palSel, e.shiftKey); }
    return;
  }
  if (e.key === 'Escape') { closeMenu(); closeSheet(); return; }
  if (typing) return;
  if (e.key === '/') { e.preventDefault(); openPalette(); }
  else if ('123456'.includes(e.key) && e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) go(['', 'projets', 'apps', 'claude', 'activite', 'reglages'][+e.key - 1]);
  else if (e.key.toLowerCase() === 'l' && S.pinHash) lock.show();
  else if (e.key === 'Enter' && !document.activeElement?.matches('a, button') && document.activeElement?.dataset?.open) launch(document.activeElement.dataset.open);
  else if (e.key === 'Enter' && !document.activeElement?.matches('a, button') && document.activeElement?.dataset?.sheet) openSheet(document.activeElement.dataset.sheet);
});
$('#paletteInput').addEventListener('input', () => { palSel = 0; paintPalette(); });
$('#paletteList').addEventListener('mousemove', e => {
  const it = e.target.closest('.it');
  if (it && +it.dataset.idx !== palSel) selectPalette(+it.dataset.idx, false);
});
$('#searchBtn').onclick = openPalette;
$('#statusPill').onclick = () => checkAll(true);
// Glisser la fiche vers le bas pour la fermer (mobile) : suit le doigt 1:1, tient compte de l'élan
(() => {
  const sh = $('#sheet'), bd = $('#sheetWrap .sheet-backdrop');
  let startY = null, dragging = false, dy = 0, samples = [];
  sh.addEventListener('touchstart', e => {
    if (closing || e.touches.length > 1 || e.target.closest('textarea, input, select')) { startY = null; return; }
    startY = e.touches[0].clientY; dragging = false; dy = 0; samples = [];
  }, { passive: true });
  sh.addEventListener('touchmove', e => {
    if (startY == null) return;
    const y = e.touches[0].clientY;
    if (!dragging) {
      // On ne prend la main que si la fiche est tout en haut, qu'on tire vers le bas, et que le navigateur nous laisse faire
      if (sh.scrollTop > 0 || y <= startY || !e.cancelable) { if (!e.cancelable) startY = null; else startY = y; return; }
      dragging = true; startY = y;
      sh.style.animation = 'none'; bd.style.animation = 'none';
      sh.style.transition = 'none'; bd.style.transition = 'none';
    }
    e.preventDefault();
    const raw = y - startY;
    dy = raw >= 0 ? raw : -Math.sqrt(-raw) * 2; // vers le haut : petite résistance élastique
    sh.style.transform = `translate3d(0, ${dy}px, 0)`;
    bd.style.opacity = String(1 - Math.max(0, Math.min(1, dy / sh.offsetHeight)) * .85);
    const now = performance.now();
    samples.push({ y, t: now });
    while (samples.length > 2 && now - samples[0].t > 100) samples.shift(); // vitesse sur les 100 dernières ms
  }, { passive: false });
  const end = () => {
    if (startY == null) return;
    startY = null;
    if (!dragging) return;
    dragging = false;
    const a = samples[0], b = samples.at(-1);
    // px/ms, positif = vers le bas ; si le doigt s'est arrêté avant de lâcher, l'élan retombe à zéro
    const v = a && b && b.t > a.t && performance.now() - b.t < 120 ? (b.y - a.y) / (b.t - a.t) : 0;
    if (dy > sh.offsetHeight * 0.28 || (v > 0.35 && dy > 16)) return closeSheet({ velocity: Math.max(v, 0.8) });
    // Pas assez loin : la fiche revient en place en douceur
    sh.style.transition = `transform .5s ${IOS_EASE}`;
    bd.style.transition = 'opacity .35s ease';
    sh.style.transform = 'translate3d(0, 0, 0)';
    bd.style.opacity = '1';
    setTimeout(() => { if (!dragging && !closing) { sh.style.transition = ''; bd.style.transition = ''; } }, 520);
  };
  sh.addEventListener('touchend', end);
  sh.addEventListener('touchcancel', end);
})();

/* ============================================================
   Toast, installation, service worker
   ============================================================ */
let toastT;
function toast(msg, action, fn) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>${action ? `<button>${esc(action)}</button>` : ''}`;
  if (action) el.querySelector('button').onclick = () => { fn(); el.classList.remove('show'); };
  el.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), action ? 6000 : 2600);
}
let installEvt = null;
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (current === 'reglages') render(); });
addEventListener('online', () => { toast('De retour en ligne'); checkAll(true); loadGitHub(); });
addEventListener('offline', () => toast('Hors connexion · le lobby reste disponible'));

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  // Mises à jour automatiques : sw.js n'est jamais pris dans le cache HTTP, et on revérifie à chaque retour
  // dans l'app (sur iPhone, une PWA installée ne le fait presque jamais d'elle-même).
  navigator.serviceWorker?.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  }).catch(() => {});
  // La nouvelle version prend la main toute seule : on recharge une fois pour utiliser son code
  const hadController = !!navigator.serviceWorker?.controller;
  let reloaded = false;
  navigator.serviceWorker?.addEventListener('controllerchange', () => {
    if (reloaded || !hadController) return; // premier lancement : rien à recharger
    reloaded = true; location.reload();
  });
}

/* ============================================================
   Démarrage
   ============================================================ */
// Raccourcis d’app (manifest) : ?go=critical ouvre directement le site
const goParam = new URLSearchParams(location.search).get('go');
bg.resume();
applyTheme();
tickClock(); setInterval(tickClock, 15e3);
$('#searchBtn kbd').textContent = searchShortcut;
$('#railFoot').innerHTML = `<a class="rail-profile" href="https://github.com/${OWNER}" target="_blank" rel="noopener">
  <span class="profile-icon">${ICONS.gh}</span><span><b>${OWNER}</b><small>Profil GitHub</small></span>${ICONS.link}
</a>`;
if (S.pinHash && !sessionStorage.getItem('lobby.unlocked')) lock.show();
route();
loadGitHub();
if (S.statusAuto) setTimeout(() => checkAll(), 400);
if (goParam && item(goParam)) {
  history.replaceState(null, '', location.pathname + location.hash);
  if (S.pinHash) openSheet(goParam); // verrouillé : on montre la fiche après le code
  else { S.opens[goParam] = (S.opens[goParam] || 0) + 1; save(); location.href = item(goParam).url; }
}
