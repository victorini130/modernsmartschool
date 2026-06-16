// content.js - Modern Smartschool (Polished UI)
(function() {
  'use strict';

  // ========== UTILITIES ==========
  const $ = (s, p = document) => p.querySelector(s);
  const $$ = (s, p = document) => [...p.querySelectorAll(s)];
  const gS = k => localStorage.getItem(k) || '';
  const sS = (k, v) => localStorage.setItem(k, v);
  const gI = k => parseInt(gS(k) || '0', 10);
  const sI = (k, v) => sS(k, String(v));
  const gJ = k => { try { return JSON.parse(gS(k) || 'null') || []; } catch { return []; } };
  const sJ = (k, v) => sS(k, JSON.stringify(v));
  const gHS = g => gI('modern_highscore_' + g);
  const sHS = (g, s) => { if (s > gHS(g)) { sI('modern_highscore_' + g, s); return true; } return false; };
  const gSN = () => gS('modern_username');
  const sSN = n => sS('modern_username', n);
  const gSP = () => gS('modern_pfp');
  const sSP = d => sS('modern_pfp', d);
  const rSP = () => sS('modern_pfp', '');
  const gSB = () => gS('modern_birthday');
  const sSB = d => sS('modern_birthday', d);
  const gSC = () => gS('modern_sidebar_color') || '#0f172a';
  const sSC = c => sS('modern_sidebar_color', c);
  const gSdC = () => gS('modern_sidebar_collapsed') === 'true';
  const sSdC = c => sS('modern_sidebar_collapsed', String(c));
  const gSt = () => gI('modern_streak');
  const uS = () => {
    const t = new Date().toDateString(), l = gS('modern_lastVisit');
    let s = gSt();
    if (l !== t) {
      const y = new Date(); y.setDate(y.getDate() - 1);
      s = l === y.toDateString() ? s + 1 : 1;
      sS('modern_lastVisit', t); sI('modern_streak', s);
    }
    return s;
  };
  const eH = t => String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

  // ========== STATE ==========
  let pinnedWidgets = gJ('modern_pinned_widgets');
  let widgetPositions = gJ('modern_widget_positions');
  let dashboardWidgets = gJ('modern_dashboard_widgets');
  let dashboardGames = gJ('modern_dashboard_games');
  const saveWidgets = () => { sJ('modern_pinned_widgets', pinnedWidgets); sJ('modern_widget_positions', widgetPositions); };
  const saveDashboard = () => { sJ('modern_dashboard_widgets', dashboardWidgets); sJ('modern_dashboard_games', dashboardGames); };
  let originalMainContainer = null, activeTimer = null;

  // ========== SVG ICONS ==========
  const IC = {
    menu:      `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>`,
    home:      `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
    globe:     `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20"/></svg>`,
    gamepad:   `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4M8 10v4M15 11h2M15 13h2"/></svg>`,
    chat:      `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>`,
    trophy:    `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M6 9H4a2 2 0 000 4h2"/><path d="M18 9h2a2 2 0 010 4h-2"/><path d="M8 21h8M12 17v4M5 9V4h14v5a7 7 0 01-14 0z"/></svg>`,
    discord:   `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.37a19.791 19.791 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 00.031.057 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028 14.09 14.09 0 001.226-1.994.076.076 0 00-.041-.106 13.107 13.107 0 01-1.872-.892.077.077 0 01-.008-.128 10.2 10.2 0 00.372-.292.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 01.078.01c.12.098.246.198.373.292a.077.077 0 01-.006.127 12.299 12.299 0 01-1.873.892.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.839 19.839 0 006.002-3.03.077.077 0 00.032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.03z"/></svg>`,
    calc:      `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="10" x2="8" y2="10"/><line x1="12" y1="10" x2="12" y2="10"/><line x1="16" y1="10" x2="16" y2="10"/><line x1="8" y1="14" x2="8" y2="14"/><line x1="12" y1="14" x2="12" y2="14"/><line x1="16" y1="14" x2="16" y2="14"/><line x1="8" y1="18" x2="12" y2="18"/><line x1="16" y1="18" x2="16" y2="18"/></svg>`,
    notes:     `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>`,
    ruler:     `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M3 7h18v10H3zM7 7v3M10 7v5M13 7v3M16 7v5"/></svg>`,
    timer:     `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="13" r="8"/><polyline points="12 9 12 13 14.5 15.5"/><path d="M10 3h4M12 1v2"/></svg>`,
    clock:     `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
    music:     `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>`,
    palette:   `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="13.5" cy="6.5" r="1"/><circle cx="17.5" cy="10.5" r="1"/><circle cx="8.5" cy="7.5" r="1"/><circle cx="6.5" cy="12.5" r="1"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 011.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/></svg>`,
    settings:  `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>`,
    pin:       `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    maximize:  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
    minimize:  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    close:     `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
    search:    `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    user:      `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    fire:      `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M12 2c0 0-4 4-4 9a4 4 0 008 0c0-5-4-9-4-9zM8.5 13.5c-.5 1.5.5 3 2 3.5"/></svg>`,
    star:      `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`,
    check:     `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`,
    trash:     `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/></svg>`,
    plus:      `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
    back:      `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>`,
    refresh:   `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></svg>`,
    grid:      `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>`,
    save:      `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>`,
    birthday:  `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M20 21v-8a2 2 0 00-2-2H6a2 2 0 00-2 2v8"/><path d="M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1"/><line x1="2" y1="21" x2="22" y2="21"/><path d="M7 8v2M12 8v2M17 8v2M7 4l1 4M12 3l1 5M17 4l1 4"/></svg>`,
    chart:     `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/></svg>`,
    sun:       `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`,
    quote:     `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z"/><path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z"/></svg>`,
    todo:      `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>`,
  };


  // ========== GLOBAL CSS ==========
  function buildStyles(accent = '#3b82f6') {
    const existing = document.getElementById('modern-global-style');
    if (existing) existing.remove();
    const s = document.createElement('style');
    s.id = 'modern-global-style';
    s.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
      *{margin:0;padding:0;box-sizing:border-box;}
      body{font-family:'Inter',system-ui,sans-serif;background:#f1f5f9;overflow:hidden;height:100vh;}
      #modern-custom-layout{display:flex;flex-direction:column;height:100vh;}

      /* ── Header ── */
      #custom-header{display:flex;align-items:center;gap:12px;background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;padding:0 20px;height:56px;z-index:100;box-shadow:0 4px 24px rgba(0,0,0,.2);border-bottom:1px solid rgba(255,255,255,.06);flex-shrink:0;}
      #sidebar-toggle{display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.1);color:#fff;padding:8px;border-radius:10px;cursor:pointer;transition:background .2s,transform .15s;}
      #sidebar-toggle:hover{background:rgba(255,255,255,.16);transform:scale(1.05);}
      .logo{font-size:1.1rem;font-weight:800;letter-spacing:-.5px;background:linear-gradient(135deg,#60a5fa,#a78bfa);-webkit-background-clip:text;background-clip:text;color:transparent;white-space:nowrap;}
      .header-center{display:flex;align-items:center;gap:10px;margin-left:auto;}
      .search{position:relative;display:flex;align-items:center;}
      .search-icon{position:absolute;left:10px;color:#64748b;pointer-events:none;display:flex;}
      .search input{padding:7px 14px 7px 34px;border-radius:20px;border:1px solid rgba(255,255,255,.1);outline:none;width:180px;font-size:.8rem;background:rgba(255,255,255,.07);color:#fff;transition:background .2s,width .3s;}
      .search input::placeholder{color:#64748b;}
      .search input:focus{background:rgba(255,255,255,.13);width:220px;}
      .datetime{font-size:.7rem;color:#94a3b8;background:rgba(255,255,255,.07);padding:5px 12px;border-radius:20px;font-weight:500;white-space:nowrap;}
      .user-btn{display:flex;align-items:center;gap:8px;cursor:pointer;padding:5px 12px 5px 5px;border-radius:24px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.1);transition:background .2s,box-shadow .2s;}
      .user-btn:hover{background:rgba(255,255,255,.14);box-shadow:0 0 0 2px rgba(96,165,250,.3);}
      .pfp-img{width:28px;height:28px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,.25);}
      .pfp-default{width:28px;height:28px;border-radius:50%;background:linear-gradient(135deg,#60a5fa,#a78bfa);display:flex;align-items:center;justify-content:center;color:#fff;}
      .user-name{font-size:.8rem;font-weight:600;}
      .streak-badge{display:flex;align-items:center;gap:3px;background:rgba(251,146,60,.15);color:#fb923c;font-size:.7rem;font-weight:700;padding:2px 8px;border-radius:20px;}

      /* ── Layout ── */
      #custom-main{display:flex;flex:1;overflow:hidden;}

      /* ── Sidebar ── */
      #custom-sidebar{width:240px;overflow-y:auto;overflow-x:hidden;padding:12px 8px;transition:width .3s cubic-bezier(.4,0,.2,1);background:linear-gradient(180deg,#1e293b 0%,#0f172a 100%);border-right:1px solid rgba(255,255,255,.05);flex-shrink:0;}
      #custom-sidebar.collapsed{width:64px;}
      #custom-sidebar.collapsed .sb-text{display:none;}
      #custom-sidebar.collapsed .sidebar-item{justify-content:center;padding:10px;}
      #custom-sidebar.collapsed .sidebar-separator{padding:4px;height:1px;background:rgba(255,255,255,.08);border-radius:1px;margin:8px 10px;overflow:hidden;}
      #custom-sidebar.collapsed .sidebar-separator span{display:none;}
      .sidebar-separator{padding:14px 10px 4px;font-size:.65rem;color:#475569;text-transform:uppercase;letter-spacing:1.2px;font-weight:600;}
      .sidebar-item{display:flex;align-items:center;gap:10px;padding:9px 12px;margin:1px 0;color:#94a3b8;text-decoration:none;font-size:.82rem;border-radius:10px;cursor:pointer;transition:background .15s,color .15s,transform .15s;font-weight:500;white-space:nowrap;overflow:hidden;border:1px solid transparent;}
      .sidebar-item:hover{background:rgba(255,255,255,.07);color:#e2e8f0;transform:translateX(3px);}
      .sidebar-item.active{background:linear-gradient(135deg,${accent},${accent}cc);color:#fff;border-color:rgba(255,255,255,.1);box-shadow:0 4px 16px ${accent}40;}
      .sb-icon{flex-shrink:0;width:20px;display:flex;align-items:center;justify-content:center;}
      #custom-content{flex:1;overflow-y:auto;background:linear-gradient(135deg,#f8fafc,#f1f5f9);position:relative;}

      /* ── Floating Popup ── */
      .floating-popup{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);background:rgba(255,255,255,.98);backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);border-radius:20px;box-shadow:0 24px 64px -12px rgba(0,0,0,.3),0 0 0 1px rgba(0,0,0,.05);z-index:10000;min-width:280px;max-height:85vh;display:flex;flex-direction:column;overflow:hidden;}
      .floating-popup.pinned-widget{box-shadow:0 8px 32px ${accent}50,0 0 0 2px ${accent};}
      .floating-header{display:flex;justify-content:space-between;align-items:center;padding:14px 16px;background:linear-gradient(135deg,#0f172a,#1e293b);color:#fff;cursor:move;user-select:none;flex-shrink:0;}
      .floating-header-title{font-weight:700;font-size:.88rem;display:flex;align-items:center;gap:8px;}
      .floating-header-title svg{opacity:.7;}
      .floating-header-actions{display:flex;gap:4px;}
      .floating-header-actions button{display:flex;align-items:center;justify-content:center;background:rgba(255,255,255,.1);border:none;color:#fff;cursor:pointer;padding:6px;border-radius:8px;transition:background .15s,transform .15s;line-height:0;}
      .floating-header-actions button:hover{background:rgba(255,255,255,.2);}
      .floating-body{flex:1;overflow-y:auto;padding:16px;}
      .floating-resize-handle{position:absolute;bottom:0;right:0;width:16px;height:16px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 50%,#cbd5e1 50%);border-radius:0 0 20px 0;opacity:.5;}

      /* ── Dashboard ── */
      .dashboard-widget{background:#fff;border-radius:16px;box-shadow:0 1px 4px rgba(0,0,0,.06),0 4px 16px rgba(0,0,0,.04);overflow:hidden;transition:box-shadow .2s,transform .2s;border:1px solid rgba(226,232,240,.8);}
      .dashboard-widget:hover{box-shadow:0 4px 24px rgba(0,0,0,.1);transform:translateY(-2px);}
      .dash-widget-header{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#f8fafc;border-bottom:1px solid #f1f5f9;font-weight:700;font-size:.82rem;color:#1e293b;gap:8px;}
      .dash-widget-header-left{display:flex;align-items:center;gap:6px;}
      .dash-widget-header-left svg{color:${accent};}
      .dash-remove-item{display:flex;align-items:center;justify-content:center;background:transparent;border:none;color:#94a3b8;cursor:pointer;padding:4px;border-radius:6px;transition:background .15s,color .15s;line-height:0;}
      .dash-remove-item:hover{background:#fee2e2;color:#ef4444;}

      /* ── Buttons ── */
      .btn{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border:none;border-radius:10px;cursor:pointer;font-weight:600;font-size:.8rem;transition:opacity .15s,transform .15s,box-shadow .15s;}
      .btn:hover{opacity:.9;transform:translateY(-1px);}
      .btn-primary{background:linear-gradient(135deg,${accent},${accent}cc);color:#fff;box-shadow:0 4px 12px ${accent}40;}
      .btn-success{background:linear-gradient(135deg,#22c55e,#16a34a);color:#fff;box-shadow:0 4px 12px #22c55e40;}
      .btn-danger{background:linear-gradient(135deg,#ef4444,#dc2626);color:#fff;box-shadow:0 4px 12px #ef444440;}
      .btn-ghost{background:rgba(0,0,0,.05);color:#475569;}
      .btn-ghost:hover{background:rgba(0,0,0,.09);}

      /* ── Game ── */
      .game-container{display:flex;flex-direction:column;align-items:center;gap:10px;width:100%;}
      .game-controls{display:flex;justify-content:space-between;align-items:center;width:100%;flex-wrap:wrap;gap:6px;background:#f8fafc;padding:8px 12px;border-radius:12px;font-size:.8rem;border:1px solid #f1f5f9;}
      .game-reset-btn{display:inline-flex;align-items:center;gap:5px;background:linear-gradient(135deg,${accent},${accent}cc);border:none;padding:6px 14px;border-radius:8px;color:#fff;cursor:pointer;font-weight:600;transition:opacity .15s,transform .15s;font-size:.75rem;}
      .game-reset-btn:hover{opacity:.9;transform:translateY(-1px);}
      canvas{border-radius:12px;background:#0f172a;display:block;}

      /* ── Timer ── */
      .timer-mode-btn{padding:6px 14px;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:8px;cursor:pointer;font-weight:500;transition:background .15s,color .15s;font-size:.8rem;}
      .timer-mode-btn.active{background:${accent};color:#fff;border-color:${accent};}
      .timer-display{font-size:2.8rem;font-weight:800;font-family:ui-monospace,monospace;background:linear-gradient(135deg,#1e293b,${accent});-webkit-background-clip:text;background-clip:text;color:transparent;letter-spacing:2px;}

      /* ── Input ── */
      .field-input{width:100%;padding:9px 12px;border:1.5px solid #e2e8f0;border-radius:10px;font-size:.875rem;outline:none;transition:border-color .15s,box-shadow .15s;font-family:inherit;}
      .field-input:focus{border-color:${accent};box-shadow:0 0 0 3px ${accent}20;}

      /* ── Scrollbar ── */
      ::-webkit-scrollbar{width:5px;height:5px;}
      ::-webkit-scrollbar-track{background:transparent;}
      ::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:10px;}
      ::-webkit-scrollbar-thumb:hover{background:#94a3b8;}

      @media(max-width:768px){
        #custom-sidebar{width:64px;}
        .sb-text{display:none !important;}
        .sidebar-item{justify-content:center;padding:10px !important;}
        .datetime{display:none;}
        .floating-popup{max-width:95vw !important;}
      }
    `;
    document.head.appendChild(s);
  }

  // ========== POPUP SYSTEM ==========
  function cFP(id, title, html, w = '500px', h = 'auto', canPin = true, icon = '') {
    const ex = document.getElementById(id); if (ex) ex.remove();
    const p = document.createElement('div');
    p.id = id;
    p.className = 'floating-popup';
    const isPinned = pinnedWidgets.includes(id);

    const pinIcon = isPinned
      ? `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 24 24"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3" fill="#fff"/></svg>`
      : IC.pin;

    p.innerHTML = `
      <div class="floating-header">
        <span class="floating-header-title">${icon ? icon : ''}${eH(title)}</span>
        <div class="floating-header-actions">
          ${canPin ? `<button class="floating-pin" title="${isPinned ? 'Widget losmaken' : 'Vastpinnen'}">${pinIcon}</button>` : ''}
          <button class="floating-maximize" title="Maximaliseer">${IC.maximize}</button>
          <button class="floating-minimize" title="Minimaliseer">${IC.minimize}</button>
          <button class="floating-close" title="Sluiten">${IC.close}</button>
        </div>
      </div>
      <div class="floating-body">${html}</div>
      <div class="floating-resize-handle"></div>`;

    document.body.appendChild(p);
    p.style.width = w;
    if (h !== 'auto') p.style.height = h;

    if (widgetPositions[id]) {
      p.style.cssText += `position:fixed;left:${widgetPositions[id].left};top:${widgetPositions[id].top};margin:0;transform:none;`;
    } else {
      p.style.cssText += 'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);margin:0;';
    }
    const sz = JSON.parse(gS('modern_popup_' + id + '_size') || 'null');
    if (sz) { p.style.width = sz.width; p.style.height = sz.height; }
    if (isPinned) p.classList.add('pinned-widget');

    let maximized = false, prevStyle = {};
    p.querySelector('.floating-maximize').addEventListener('click', () => {
      if (!maximized) {
        prevStyle = { width: p.style.width, height: p.style.height, left: p.style.left, top: p.style.top, transform: p.style.transform, borderRadius: p.style.borderRadius };
        p.style.cssText += 'position:fixed;left:0;top:0;width:100vw;height:100vh;transform:none;margin:0;border-radius:0;max-height:100vh;';
        maximized = true;
      } else {
        Object.assign(p.style, prevStyle);
        p.style.borderRadius = prevStyle.borderRadius || '20px';
        p.style.maxHeight = '85vh';
        maximized = false;
      }
    });

    if (canPin) {
      const pinBtn = p.querySelector('.floating-pin');
      pinBtn.addEventListener('click', () => {
        const idx = pinnedWidgets.indexOf(id);
        if (idx > -1) { pinnedWidgets.splice(idx, 1); pinBtn.innerHTML = IC.pin; p.classList.remove('pinned-widget'); }
        else { pinnedWidgets.push(id); p.classList.add('pinned-widget'); }
        saveWidgets();
      });
    }

    p.querySelector('.floating-close').addEventListener('click', () => {
      const idx = pinnedWidgets.indexOf(id); if (idx > -1) { pinnedWidgets.splice(idx, 1); saveWidgets(); }
      p.remove();
    });

    let minimized = false, originalHeight;
    p.querySelector('.floating-minimize').addEventListener('click', () => {
      const b = p.querySelector('.floating-body'), r = p.querySelector('.floating-resize-handle');
      if (!minimized) { originalHeight = p.style.height; b.style.display = 'none'; r.style.display = 'none'; p.style.height = 'auto'; }
      else { b.style.display = ''; r.style.display = ''; p.style.height = originalHeight; }
      minimized = !minimized;
    });

    // Drag
    const hdr = p.querySelector('.floating-header');
    let drag = false, sx, sy, sl, st;
    hdr.addEventListener('mousedown', (e) => {
      if (maximized || e.target.tagName === 'BUTTON' || e.target.tagName === 'svg' || e.target.tagName === 'path' || e.target.tagName === 'line' || e.target.tagName === 'circle' || e.target.tagName === 'polyline' || e.target.tagName === 'polygon') return;
      drag = true;
      const rect = p.getBoundingClientRect();
      sx = e.clientX; sy = e.clientY; sl = rect.left; st = rect.top;
      p.style.cssText += `position:fixed;left:${sl}px;top:${st}px;margin:0;transform:none;`;
      e.preventDefault();
    });
    document.addEventListener('mousemove', (e) => { if (!drag) return; p.style.left = (sl + e.clientX - sx) + 'px'; p.style.top = (st + e.clientY - sy) + 'px'; });
    document.addEventListener('mouseup', () => {
      if (drag) { widgetPositions[id] = { left: p.style.left, top: p.style.top }; saveWidgets(); }
      drag = false;
    });

    // Resize
    const rs = p.querySelector('.floating-resize-handle');
    let resizing = false, rzx, rzy, sw, sh;
    rs.addEventListener('mousedown', (e) => {
      if (maximized) return; resizing = true; rzx = e.clientX; rzy = e.clientY; sw = p.offsetWidth; sh = p.offsetHeight; e.preventDefault(); e.stopPropagation();
    });
    document.addEventListener('mousemove', (e) => { if (!resizing) return; p.style.width = Math.max(260, sw + e.clientX - rzx) + 'px'; p.style.height = Math.max(160, sh + e.clientY - rzy) + 'px'; });
    document.addEventListener('mouseup', () => {
      if (resizing) { resizing = false; sS('modern_popup_' + id + '_size', JSON.stringify({ width: p.style.width, height: p.style.height })); }
    });

    return p;
  }


  // ========== TIMER POPUP ==========
  function createTimerPopup() {
    cFP('timer-popup', 'Timer & Stopwatch', `
      <div style="text-align:center;">
        <div style="display:flex;gap:6px;justify-content:center;margin-bottom:16px;">
          <button class="timer-mode-btn active" data-mode="countdown">Countdown</button>
          <button class="timer-mode-btn" data-mode="stopwatch">Stopwatch</button>
        </div>
        <div class="timer-display" id="timer-display">05:00</div>
        <div id="countdown-inputs" style="display:flex;gap:8px;justify-content:center;align-items:center;margin:14px 0;">
          <input type="number" id="timer-minutes" class="field-input" style="width:70px;text-align:center;" value="5" min="0" max="99">
          <span style="font-weight:700;color:#94a3b8;font-size:1.2rem;">:</span>
          <input type="number" id="timer-seconds" class="field-input" style="width:70px;text-align:center;" value="0" min="0" max="59">
        </div>
        <div style="display:flex;gap:8px;justify-content:center;margin-bottom:12px;">
          <button id="timer-start-btn" class="btn btn-success">Start</button>
          <button id="timer-pause-btn" class="btn" style="background:#f59e0b;color:#fff;" disabled>Pauze</button>
          <button id="timer-reset-btn" class="btn btn-ghost">Reset</button>
        </div>
        <div id="timer-status" style="font-size:.8rem;color:#64748b;">Stel een tijd in</div>
      </div>`, '380px', 'auto', true, IC.timer);

    if (activeTimer) clearInterval(activeTimer);
    let currentMode = 'countdown', timeLeft = 300, stopwatchTime = 0, isRunning = false, timerInterval = null;
    const display = $('#timer-display'), minInp = $('#timer-minutes'), secInp = $('#timer-seconds');
    const startBtn = $('#timer-start-btn'), pauseBtn = $('#timer-pause-btn'), resetBtn = $('#timer-reset-btn');
    const status = $('#timer-status'), modeBtns = $$('.timer-mode-btn'), countdownInputs = $('#countdown-inputs');
    const fmt = s => `${String(Math.floor(Math.max(0,s)/60)).padStart(2,'0')}:${String(Math.max(0,s)%60).padStart(2,'0')}`;
    const updateDisplay = () => {
      if (currentMode === 'countdown') {
        display.textContent = fmt(timeLeft);
        if (timeLeft <= 0 && isRunning) { display.textContent = '00:00'; stopTimer(); status.textContent = 'Tijd is om!'; status.style.color = '#ef4444'; }
        else { status.textContent = isRunning ? 'Bezig met aftellen...' : 'Gepauzeerd'; status.style.color = isRunning ? '#22c55e' : '#f59e0b'; }
      } else {
        display.textContent = fmt(stopwatchTime);
        status.textContent = isRunning ? 'Stopwatch loopt...' : 'Gestopt';
        status.style.color = isRunning ? '#22c55e' : '#64748b';
      }
    };
    const updateTimer = () => { if (!isRunning) return; if (currentMode === 'countdown') { if (timeLeft > 0) timeLeft--; else stopTimer(); } else stopwatchTime++; updateDisplay(); };
    const startTimer = () => {
      if (isRunning) return;
      if (currentMode === 'countdown') {
        let mins = parseInt(minInp.value)||0, secs = Math.min(parseInt(secInp.value)||0,59);
        if (timeLeft <= 0) { timeLeft = mins*60+secs; if (timeLeft<=0) { status.textContent='Vul een geldige tijd in'; return; } }
        minInp.disabled = secInp.disabled = true;
      }
      isRunning = true; timerInterval = setInterval(updateTimer, 1000);
      startBtn.disabled = true; pauseBtn.disabled = false; updateDisplay();
    };
    const stopTimer = () => { isRunning = false; if (timerInterval) { clearInterval(timerInterval); timerInterval = null; } startBtn.disabled = false; pauseBtn.disabled = true; updateDisplay(); };
    const resetTimer = () => {
      stopTimer();
      if (currentMode === 'countdown') { let m=parseInt(minInp.value)||0,s2=Math.min(parseInt(secInp.value)||0,59); timeLeft=m*60+s2; minInp.disabled=secInp.disabled=false; status.textContent='Stel een tijd in'; }
      else { stopwatchTime=0; status.textContent='Gereset'; }
      status.style.color='#64748b'; updateDisplay();
    };
    const switchMode = mode => {
      if (isRunning) stopTimer(); currentMode = mode;
      modeBtns.forEach(b => b.classList.toggle('active', b.dataset.mode===mode));
      if (mode==='countdown') { countdownInputs.style.display='flex'; minInp.disabled=secInp.disabled=false; timeLeft=(parseInt(minInp.value)||5)*60+Math.min(parseInt(secInp.value)||0,59); status.textContent='Stel een tijd in'; }
      else { countdownInputs.style.display='none'; status.textContent='Druk op Start'; }
      status.style.color='#64748b'; startBtn.disabled=false; pauseBtn.disabled=true; updateDisplay();
    };
    startBtn.addEventListener('click', startTimer);
    pauseBtn.addEventListener('click', stopTimer);
    resetBtn.addEventListener('click', resetTimer);
    modeBtns.forEach(b => b.addEventListener('click', () => switchMode(b.dataset.mode)));
    [minInp,secInp].forEach(inp => inp.addEventListener('change', () => { if(!isRunning&&currentMode==='countdown'){secInp.value=Math.min(parseInt(secInp.value)||0,59);timeLeft=(parseInt(minInp.value)||0)*60+(parseInt(secInp.value)||0);updateDisplay();} }));
    updateDisplay();
  }

  // ========== CALCULATOR POPUP ==========
  function createCalcPopup() {
    cFP('calc-popup', 'Rekenmachine', `
      <input id="calc-disp" readonly value="0" style="width:100%;padding:10px 14px;font-size:1.4rem;text-align:right;border:1.5px solid #e2e8f0;border-radius:10px;background:#f8fafc;outline:none;margin-bottom:10px;font-family:ui-monospace,monospace;font-weight:600;">
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">
        ${['7','8','9','/',  '4','5','6','*',  '1','2','3','-',  '0','.','=','+'].map(v => {
          const isOp = '/+*-'.includes(v), isEq = v==='=';
          const bg = isEq ? 'background:linear-gradient(135deg,#3b82f6,#2563eb);color:#fff;' : isOp ? 'background:#f1f5f9;color:#3b82f6;font-weight:700;' : 'background:#f8fafc;';
          return `<button class="calc-btn" data-value="${v}" style="padding:13px;font-size:1rem;border:1.5px solid #e2e8f0;border-radius:10px;cursor:pointer;font-weight:600;transition:background .1s,transform .1s;${bg}">${v}</button>`;
        }).join('')}
        <button class="calc-btn" data-value="C" style="padding:13px;font-size:.9rem;border:1.5px solid #fee2e2;border-radius:10px;background:#fff1f2;color:#ef4444;cursor:pointer;font-weight:700;grid-column:span 4;">Wissen</button>
      </div>`, '300px', 'auto', true, IC.calc);
    const inp = document.getElementById('calc-disp'); let expr = '';
    document.getElementById('calc-popup').querySelectorAll('.calc-btn').forEach(b => {
      b.addEventListener('click', () => {
        const v = b.dataset.value;
        if (v==='C') { expr=''; inp.value='0'; }
        else if (v==='=') { try { expr=eval(expr).toString(); } catch { expr=''; inp.value='Fout'; return; } inp.value=expr; }
        else { if (expr==='0'&&v!=='.') expr=v; else expr+=v; inp.value=expr; }
      });
    });
  }

  // ========== NOTES POPUP ==========
  function createNotesPopup() {
    cFP('notes-popup', 'Notities', `
      <textarea id="global-notes" class="field-input" style="height:300px;resize:none;line-height:1.6;" placeholder="Schrijf hier je notities..."></textarea>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
        <span id="notes-count" style="font-size:.75rem;color:#94a3b8;">0 tekens</span>
        <button id="notes-copy" class="btn btn-ghost" style="font-size:.75rem;">Kopiëren</button>
      </div>`, '500px', '420px', true, IC.notes);
    const area = document.getElementById('global-notes'), counter = document.getElementById('notes-count');
    area.value = gS('modern_global_notes') || '';
    const upd = () => { sS('modern_global_notes', area.value); counter.textContent = area.value.length + ' tekens'; };
    upd(); area.addEventListener('input', upd);
    document.getElementById('notes-copy').addEventListener('click', () => navigator.clipboard.writeText(area.value).catch(()=>{}));
  }

  // ========== RULER POPUP ==========
  function createRulerPopup() {
    cFP('ruler-popup', 'Liniaal', `
      <div id="ruler-container" style="position:relative;height:48px;background:repeating-linear-gradient(90deg,#e2e8f0 0,#e2e8f0 1px,transparent 1px,transparent 10px);border-radius:10px;overflow:hidden;cursor:crosshair;border:1.5px solid #e2e8f0;">
        <div id="ruler-bar" style="height:100%;background:linear-gradient(90deg,#3b82f650,#3b82f6);width:0;transition:width .05s;"></div>
        <div id="ruler-line" style="position:absolute;top:0;bottom:0;width:2px;background:#3b82f6;pointer-events:none;display:none;"></div>
      </div>
      <p id="ruler-info" style="text-align:center;font-weight:600;color:#475569;margin-top:10px;font-size:.875rem;">Beweeg de muis over de liniaal</p>`, '440px', 'auto', true, IC.ruler);
    const rb = document.getElementById('ruler-bar'), ri = document.getElementById('ruler-info'), rc = document.getElementById('ruler-container'), rl = document.getElementById('ruler-line');
    rc.addEventListener('mousemove', e => {
      const r = rc.getBoundingClientRect(), w = Math.min(Math.max(e.clientX-r.left,0),r.width);
      rb.style.width = w+'px'; rl.style.left = w+'px'; rl.style.display = 'block';
      ri.innerHTML = `<span style="color:#3b82f6;font-weight:700;">${Math.round(w)}px</span> &nbsp;/&nbsp; ≈ ${(w/37.8).toFixed(1)} cm`;
    });
    rc.addEventListener('mouseleave', () => { rl.style.display='none'; ri.textContent='Beweeg de muis over de liniaal'; });
  }

  // ========== CLOCK POPUP ==========
  function createClockPopup() {
    cFP('clock-popup', 'Klok', '<canvas id="clock-canvas" width="200" height="200" style="display:block;margin:0 auto;"></canvas>', '240px', 'auto', true, IC.clock);
    setTimeout(() => {
      const cv = document.getElementById('clock-canvas'); if (!cv) return;
      const ctx = cv.getContext('2d'), r = 100; ctx.translate(r, r);
      const draw = () => {
        ctx.clearRect(-r,-r,200,200);
        ctx.beginPath(); ctx.arc(0,0,r-2,0,2*Math.PI); ctx.fillStyle='#f8fafc'; ctx.fill();
        ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=4; ctx.stroke();
        ctx.fillStyle='#334155'; ctx.font='bold 11px Inter,sans-serif'; ctx.textBaseline='middle'; ctx.textAlign='center';
        for (let i=1;i<=12;i++) { const a=i*Math.PI/6; const x=Math.sin(a)*(r-18), y=-Math.cos(a)*(r-18); ctx.fillText(i,x,y); }
        // tick marks
        ctx.strokeStyle='#cbd5e1'; ctx.lineWidth=1;
        for (let i=0;i<60;i++) { const a=i*Math.PI/30, x1=Math.sin(a)*(r-8), y1=-Math.cos(a)*(r-8), x2=Math.sin(a)*(r-4), y2=-Math.cos(a)*(r-4); ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke(); }
        const n=new Date(), h=n.getHours()%12, m=n.getMinutes(), s=n.getSeconds();
        const hand=(pos,len,wid,col='#1e293b')=>{ ctx.beginPath(); ctx.lineWidth=wid; ctx.lineCap='round'; ctx.strokeStyle=col; ctx.moveTo(0,0); ctx.rotate(pos); ctx.lineTo(0,-len); ctx.stroke(); ctx.rotate(-pos); };
        hand((h*Math.PI/6)+(m*Math.PI/360)+(s*Math.PI/21600),r*.45,5);
        hand((m*Math.PI/30)+(s*Math.PI/1800),r*.62,3.5);
        hand(s*Math.PI/30,r*.72,1.5,'#ef4444');
        ctx.beginPath(); ctx.arc(0,0,4,0,2*Math.PI); ctx.fillStyle='#1e293b'; ctx.fill();
      };
      draw(); setInterval(draw,1000);
    }, 80);
  }

  // ========== MUSIC POPUP ==========
  function createMusicPopup() {
    cFP('music-popup', 'Spotify', `<iframe style="border-radius:12px" src="https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M" width="100%" height="300" frameborder="0" allow="autoplay;clipboard-write;encrypted-media;fullscreen;picture-in-picture"></iframe>`, '500px', '380px', true, IC.music);
  }

  // ========== THEME POPUP ==========
  function createThemePopup() {
    const themes = [
      { n: 'Nacht',    s: '#0f172a', h: '#0f172a', a: '#3b82f6', label: 'Donkerblauw' },
      { n: 'Nacht',    s: '#0f0f1a', h: '#1a1a2e', a: '#6c63ff', label: 'Middernacht' },
      { n: 'Natuur',   s: '#1a2e1a', h: '#0f1a0f', a: '#22c55e', label: 'Groen' },
      { n: 'Royaal',   s: '#2d1b4e', h: '#1a0f2e', a: '#a855f7', label: 'Paars' },
      { n: 'Oceaan',   s: '#0c4a6e', h: '#082f49', a: '#06b6d4', label: 'Oceaan' },
      { n: 'Neon',     s: '#1a0a2e', h: '#0d0015', a: '#d946ef', label: 'Gaming' },
    ];
    const swatches = themes.map((t, i) => `
      <button class="theme-card" data-theme="${i}" style="background:linear-gradient(135deg,${t.s},${t.h});padding:14px 10px;border-radius:14px;cursor:pointer;text-align:center;color:#fff;border:2px solid rgba(255,255,255,.1);transition:transform .2s,box-shadow .2s;">
        <div style="width:28px;height:28px;border-radius:50%;background:${t.a};margin:0 auto 8px;box-shadow:0 0 12px ${t.a}80;"></div>
        <div style="font-size:.75rem;font-weight:700;">${t.label}</div>
      </button>`).join('');
    const p = cFP('theme-popup', 'Thema', `<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">${swatches}</div>`, '360px', 'auto', false, IC.palette);
    p.querySelectorAll('.theme-card').forEach(c => {
      c.addEventListener('mouseenter', () => { c.style.transform='scale(1.04)'; c.style.boxShadow='0 8px 24px rgba(0,0,0,.3)'; });
      c.addEventListener('mouseleave', () => { c.style.transform=''; c.style.boxShadow=''; });
      c.addEventListener('click', () => {
        const t = themes[parseInt(c.dataset.theme)];
        const sb = document.getElementById('custom-sidebar'), hd = document.getElementById('custom-header');
        if (sb) sb.style.background = `linear-gradient(180deg,${t.h} 0%,${t.s} 100%)`;
        if (hd) hd.style.background = `linear-gradient(135deg,${t.s},${t.h})`;
        sSC(t.s); sS('modern_header_color', t.h); sS('modern_accent_color', t.a);
        buildStyles(t.a);
        // re-apply active item colour via inline style
        $$('.sidebar-item.active').forEach(el => { el.style.background = `linear-gradient(135deg,${t.a},${t.a}cc)`; el.style.boxShadow = `0 4px 16px ${t.a}40`; });
        p.remove();
      });
    });
  }


  // ========== GAMES ==========
  const GAMES = [
    { id: 'snake',     name: 'Snake',      desc: 'Klassiek slangen spel' },
    { id: 'flappy',    name: 'Flappy Bird', desc: 'Vlieg door de buizen' },
    { id: 'whackamole',name: 'Whack-a-Mole',desc: 'Sla de mollen' },
    { id: '2048',      name: '2048',        desc: 'Combineer de nummers' },
    { id: 'galgje',    name: 'Galgje',      desc: 'Raad het woord' },
    { id: 'quiz',      name: 'Quiz',        desc: 'Test je kennis' },
    { id: 'tetris',    name: 'Tetris',      desc: 'Plaats de blokken' },
    { id: 'memory',    name: 'Memory',      desc: 'Vind de paren' },
    { id: 'pong',      name: 'Pong',        desc: 'Klassieke arcade' },
    { id: 'breakout',  name: 'Breakout',    desc: 'Breek de stenen' },
    { id: 'tictactoe', name: 'TicTacToe',   desc: 'Boter-kaas-en-eieren' }
  ];
  const GAME_ICONS = {
    snake:'<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M4 12c0-4 3-7 7-7s7 3 7 7-3 5-5 5H8"/><circle cx="8" cy="17" r="2"/></svg>',
    flappy:'<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M12 12c0 0-6-3-6-7a6 6 0 0112 0c0 4-6 7-6 7z"/><path d="M12 12l4 3"/></svg>',
    whackamole:'<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M14.5 2.5c0 1.5-1.5 3-2.5 4.5C11 5.5 9.5 4 9.5 2.5a2.5 2.5 0 015 0z"/><rect x="4" y="9" width="16" height="11" rx="3"/><path d="M9 13h6M12 11v4"/></svg>',
    '2048':'<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    galgje:'<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path d="M4 21V5M4 5h10M14 5v3"/><circle cx="14" cy="11" r="3"/><path d="M11 14l-2 5M17 14l2 5M12 17h4"/></svg>',
    quiz:'<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 015.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17" stroke-width="3" stroke-linecap="round"/></svg>',
    tetris:'<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="5" height="5" rx="1"/><rect x="8" y="11" width="5" height="5" rx="1"/><rect x="8" y="6" width="5" height="5" rx="1"/><rect x="13" y="11" width="5" height="5" rx="1"/></svg>',
    memory:'<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="9" height="9" rx="2"/><rect x="13" y="4" width="9" height="9" rx="2"/><rect x="2" y="15" width="9" height="6" rx="2"/><rect x="13" y="15" width="9" height="6" rx="2"/></svg>',
    pong:'<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="3" height="10" rx="1"/><rect x="19" y="7" width="3" height="10" rx="1"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>',
    breakout:'<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="4" height="3" rx="1"/><rect x="8" y="3" width="4" height="3" rx="1"/><rect x="14" y="3" width="4" height="3" rx="1"/><rect x="20" y="3" width="2" height="3" rx="1"/><circle cx="12" cy="15" r="2" fill="currentColor"/><rect x="7" y="20" width="10" height="2" rx="1"/></svg>',
    tictactoe:'<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><line x1="8" y1="2" x2="8" y2="22"/><line x1="16" y1="2" x2="16" y2="22"/><line x1="2" y1="8" x2="22" y2="8"/><line x1="2" y1="16" x2="22" y2="16"/></svg>',
  };
  const gameFns = {};

  // ---- SNAKE ----
  gameFns.snake = (c, onEnd) => {
    c.innerHTML = `<div class="game-container"><canvas id="snake-c" width="400" height="400"></canvas><div class="game-controls"><span>Score: <b id="snake-s">0</b></span><span>Best: <b id="snake-hs">${gHS('snake')}</b></span><button class="game-reset-btn" id="snake-r">${IC.refresh} Reset</button></div></div>`;
    const cv = $('#snake-c',c), ctx = cv.getContext('2d');
    const gs=20,tc=20; let snake=[{x:10,y:10}],dx=1,dy=0,food={x:15,y:15},score=0,loop,active=true;
    const draw=()=>{ ctx.fillStyle='#0f172a'; ctx.fillRect(0,0,400,400); ctx.fillStyle='#4ade80'; snake.forEach(p=>ctx.fillRect(p.x*gs,p.y*gs,gs-2,gs-2)); ctx.fillStyle='#f87171'; ctx.fillRect(food.x*gs,food.y*gs,gs-2,gs-2); $('#snake-s',c).textContent=score; };
    const placeFood=()=>{ do{food.x=Math.floor(Math.random()*tc);food.y=Math.floor(Math.random()*tc);}while(snake.some(p=>p.x===food.x&&p.y===food.y)); };
    const gameOver=()=>{ if(!active)return; active=false; clearInterval(loop); const rec=sHS('snake',score); if(rec)$('#snake-hs',c).textContent=score; if(onEnd)onEnd('snake',score,rec); ctx.fillStyle='rgba(0,0,0,.75)'; ctx.fillRect(0,0,400,400); ctx.fillStyle='#fff'; ctx.textAlign='center'; ctx.font='bold 22px Inter,sans-serif'; ctx.fillText('Game Over',200,190); ctx.font='16px Inter,sans-serif'; ctx.fillText('Score: '+score,200,220); };
    const update=()=>{ if(!active)return; const head={x:snake[0].x+dx,y:snake[0].y+dy}; if(head.x<0||head.x>=tc||head.y<0||head.y>=tc||snake.some(p=>p.x===head.x&&p.y===head.y))return gameOver(); snake.unshift(head); if(head.x===food.x&&head.y===food.y){score++;placeFood();}else snake.pop(); draw(); };
    const reset=()=>{ clearInterval(loop); snake=[{x:10,y:10}]; dx=1; dy=0; score=0; active=true; placeFood(); draw(); loop=setInterval(update,100); };
    document.addEventListener('keydown',e=>{ if(!active)return; if(e.key==='ArrowUp'&&dy===0){dx=0;dy=-1;}else if(e.key==='ArrowDown'&&dy===0){dx=0;dy=1;}else if(e.key==='ArrowLeft'&&dx===0){dx=-1;dy=0;}else if(e.key==='ArrowRight'&&dx===0){dx=1;dy=0;} });
    $('#snake-r',c).addEventListener('click',reset);
    placeFood(); draw(); loop=setInterval(update,100);
  };

  // ---- FLAPPY ----
  gameFns.flappy = (c, onEnd) => {
    c.innerHTML = `<div class="game-container"><canvas id="flappy-c" width="320" height="480"></canvas><div class="game-controls"><span>Score: <b id="flappy-s">0</b></span><span>Best: <b id="flappy-hs">${gHS('flappy')}</b></span><button class="game-reset-btn" id="flappy-r">${IC.refresh} Reset</button></div></div>`;
    const cv=$('#flappy-c',c),ctx=cv.getContext('2d');
    let birdY=240,vel=0,pipes=[],frame=0,score=0,active=true,loop;
    const birdX=60,pipeW=50,gap=120,grav=.5,jump=-8;
    const draw=()=>{ ctx.fillStyle='#0f172a'; ctx.fillRect(0,0,320,480); ctx.fillStyle='#fbbf24'; ctx.fillRect(birdX,birdY,25,25); ctx.fillStyle='#22c55e'; pipes.forEach(p=>{ctx.fillRect(p.x,0,pipeW,p.top);ctx.fillRect(p.x,p.top+gap,pipeW,480-p.top-gap);}); ctx.fillStyle='#fff'; ctx.font='bold 24px Inter,sans-serif'; ctx.fillText(score,10,40); };
    const gameOver=()=>{ if(!active)return; active=false; clearInterval(loop); const rec=sHS('flappy',score); if(rec)$('#flappy-hs',c).textContent=score; if(onEnd)onEnd('flappy',score,rec); ctx.fillStyle='rgba(0,0,0,.75)'; ctx.fillRect(0,0,320,480); ctx.fillStyle='#fff'; ctx.textAlign='center'; ctx.font='bold 22px Inter,sans-serif'; ctx.fillText('Game Over',160,230); ctx.font='16px Inter,sans-serif'; ctx.fillText('Score: '+score,160,260); };
    const update=()=>{ if(!active)return; vel+=grav; birdY+=vel; if(birdY<=0){birdY=0;vel=0;} if(birdY+25>=480)return gameOver(); if(frame%90===0)pipes.push({x:320,top:Math.random()*(480-gap-50)+50}); for(let i=0;i<pipes.length;i++){pipes[i].x-=3;if(pipes[i].x+pipeW<0){pipes.splice(i,1);i--;}else if(!pipes[i].passed&&pipes[i].x+pipeW<birdX){pipes[i].passed=true;score++;$('#flappy-s',c).textContent=score;}else if(birdX+25>pipes[i].x&&birdX<pipes[i].x+pipeW&&(birdY<pipes[i].top||birdY+25>pipes[i].top+gap))return gameOver();} draw(); frame++; };
    const reset=()=>{ clearInterval(loop); birdY=240; vel=0; pipes=[]; frame=0; score=0; active=true; $('#flappy-s',c).textContent='0'; draw(); loop=setInterval(update,20); };
    document.addEventListener('keydown',e=>{ if(e.code==='Space'&&active){e.preventDefault();vel=jump;} });
    cv.addEventListener('click',()=>{ if(active)vel=jump; });
    $('#flappy-r',c).addEventListener('click',reset);
    draw(); loop=setInterval(update,20);
  };

  // ---- WHACK-A-MOLE ----
  gameFns.whackamole = (c, onEnd) => {
    c.innerHTML = `<div class="game-container"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;max-width:210px;margin:0 auto;" id="whack-g"></div><div class="game-controls"><span>Score: <b id="whack-s">0</b></span><span>Tijd: <b id="whack-t">30</b>s</span><button class="game-reset-btn" id="whack-r">${IC.refresh} Reset</button></div></div>`;
    const grid=$('#whack-g',c); let score=0,time=30,active=true,timerInt,moleInt,holes=Array(9).fill(false);
    for(let i=0;i<9;i++){const cell=document.createElement('div');cell.style.cssText='aspect-ratio:1;background:#78350f;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:1.8rem;cursor:pointer;transition:.1s;';cell.dataset.index=i;cell.addEventListener('click',()=>{if(!active||!holes[i])return;score++;$('#whack-s',c).textContent=score;holes[i]=false;cell.textContent='';cell.style.background='#78350f';});grid.appendChild(cell);}
    const showMole=()=>{ if(!active)return; const idx=Math.floor(Math.random()*9); if(!holes[idx]){holes[idx]=true;const cell=grid.children[idx];cell.textContent='🐭';cell.style.background='#fcd34d';setTimeout(()=>{if(holes[idx]){holes[idx]=false;cell.textContent='';cell.style.background='#78350f';}},800);} };
    const updateTimer=()=>{ if(!active)return; time--; $('#whack-t',c).textContent=time; if(time<=0){active=false;clearInterval(timerInt);clearInterval(moleInt);const rec=sHS('whackamole',score);if(onEnd)onEnd('whackamole',score,rec);alert('Game Over! Score: '+score+(rec?' — Nieuw record!':'')); } };
    const reset=()=>{ active=false;clearInterval(timerInt);clearInterval(moleInt);score=0;time=30;active=true;holes.fill(false);$('#whack-s',c).textContent='0';$('#whack-t',c).textContent='30';for(let i=0;i<9;i++){grid.children[i].textContent='';grid.children[i].style.background='#78350f';}timerInt=setInterval(updateTimer,1000);moleInt=setInterval(showMole,700); };
    timerInt=setInterval(updateTimer,1000); moleInt=setInterval(showMole,700);
    $('#whack-r',c).addEventListener('click',reset);
  };

  // ---- 2048 ----
  gameFns['2048'] = (c, onEnd) => {
    c.innerHTML = `<div class="game-container"><div id="t-board" style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;background:#bbada0;padding:6px;border-radius:12px;max-width:260px;margin:0 auto;"></div><div class="game-controls"><span>Score: <b id="t-s">0</b></span><button class="game-reset-btn" id="t-r">${IC.refresh} Reset</button></div></div>`;
    let board=Array(4).fill().map(()=>Array(4).fill(0)),score=0;
    const bd=$('#t-board',c);
    const colors={0:'#cdc1b4',2:'#eee4da',4:'#ede0c8',8:'#f2b179',16:'#f59563',32:'#f67c5f',64:'#f65e3b',128:'#edcf72',256:'#edcc61',512:'#edc850',1024:'#edc53f',2048:'#edc22e'};
    const updateUI=()=>{ for(let i=0;i<4;i++)for(let j=0;j<4;j++){const v=board[i][j],cell=bd.children[i*4+j];cell.textContent=v||'';cell.style.background=colors[v]||'#3c3a32';cell.style.color=v<8?'#776e65':'#f9f6f2';}$('#t-s',c).textContent=score; };
    const addNew=()=>{ const e=[];for(let i=0;i<4;i++)for(let j=0;j<4;j++)if(!board[i][j])e.push([i,j]);if(!e.length)return false;const[r,c2]=e[Math.floor(Math.random()*e.length)];board[r][c2]=Math.random()<.9?2:4;return true; };
    const move=dir=>{ let changed=false; const slide=row=>{let r=row.filter(v=>v);for(let j=0;j<r.length-1;j++)if(r[j]===r[j+1]){r[j]*=2;score+=r[j];r.splice(j+1,1);}while(r.length<4)r.push(0);return r;}; const slideR=row=>{let r=row.filter(v=>v);for(let j=r.length-1;j>0;j--)if(r[j]===r[j-1]){r[j]*=2;score+=r[j];r.splice(j-1,1);j--;}while(r.length<4)r.unshift(0);return r;};
      if(dir==='left'){for(let i=0;i<4;i++){const n=slide([...board[i]]);if(JSON.stringify(n)!==JSON.stringify(board[i]))changed=true;board[i]=n;}}
      else if(dir==='right'){for(let i=0;i<4;i++){const n=slideR([...board[i]]);if(JSON.stringify(n)!==JSON.stringify(board[i]))changed=true;board[i]=n;}}
      else if(dir==='up'){for(let j=0;j<4;j++){const col=[board[0][j],board[1][j],board[2][j],board[3][j]],n=slide(col);for(let i=0;i<4;i++){if(board[i][j]!==n[i])changed=true;board[i][j]=n[i];}}}
      else if(dir==='down'){for(let j=0;j<4;j++){const col=[board[0][j],board[1][j],board[2][j],board[3][j]],n=slideR(col);for(let i=0;i<4;i++){if(board[i][j]!==n[i])changed=true;board[i][j]=n[i];}}}
      if(changed){addNew();updateUI();if(Math.max(...board.flat())>=2048){const rec=sHS('2048',score);if(onEnd)onEnd('2048',score,rec);alert('Gefeliciteerd! Je hebt 2048 bereikt!');}} };
    const handleKey=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();move(e.key.replace('Arrow','').toLowerCase());}};
    const reset=()=>{board=Array(4).fill().map(()=>Array(4).fill(0));score=0;addNew();addNew();updateUI();};
    for(let i=0;i<16;i++){const cell=document.createElement('div');cell.style.cssText='aspect-ratio:1;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:1.1rem;font-weight:800;transition:.1s;font-family:ui-monospace,monospace;';bd.appendChild(cell);}
    document.addEventListener('keydown',handleKey);
    $('#t-r',c).addEventListener('click',reset);
    reset();
  };

  // ---- GALGJE ----
  gameFns.galgje = (c, onEnd) => {
    const words=['APPEL','BANANA','CACTUS','DRAAK','EEND','FOTO','GROEN','HOND','IJZER','JAS','KAT','LEEUW','MUIS','NEDERLAND','OLIFANT','PAARD','QUIZ','ROOD','SLANG','TAFEL','UIL','VOGEL','WOLF','XENON','YOGURT','ZEBRA'];
    let word=words[Math.floor(Math.random()*words.length)],guessed=Array(word.length).fill('_'),wrong=0,maxWrong=6,guessedLetters=[];
    const render=()=>{ c.innerHTML=`<div class="game-container"><div style="text-align:center;padding:8px;"><div style="font-family:ui-monospace,monospace;font-size:1.6rem;letter-spacing:6px;margin:10px;color:#1e293b;">${guessed.join(' ')}</div><div style="font-size:.85rem;color:#64748b;margin:4px;">Fout: <b style="color:#ef4444;">${wrong}</b>/${maxWrong}</div><div style="display:flex;gap:8px;justify-content:center;margin:10px 0;"><input type="text" id="g-inp" maxlength="1" class="field-input" style="width:52px;text-align:center;"><button class="btn btn-primary" id="g-guess">Gok</button><button class="btn btn-ghost" id="g-r">Nieuw</button></div><div id="g-msg" style="font-size:.8rem;min-height:20px;"></div></div></div>`; attachGalgjeListeners(); };
    const attachGalgjeListeners=()=>{ const input=$('#g-inp',c),msg=$('#g-msg',c);
      const guess=()=>{ const letter=(input.value||'').toUpperCase();input.value='';if(!letter||guessedLetters.includes(letter))return;guessedLetters.push(letter);if(word.includes(letter)){for(let i=0;i<word.length;i++)if(word[i]===letter)guessed[i]=letter;if(!guessed.includes('_')){const rec=sHS('galgje',word.length);if(onEnd)onEnd('galgje',word.length,rec);render();msg&&(msg.textContent=`Gefeliciteerd! Het woord was ${word}!`);msg&&(msg.style.color='#22c55e');return;}msg.textContent='Goed!';msg.style.color='#22c55e';}else{wrong++;if(wrong>=maxWrong){if(onEnd)onEnd('galgje',0,false);render();$('#g-msg',c).textContent=`Verloren! Het woord was ${word}.`;$('#g-msg',c).style.color='#ef4444';return;}msg.textContent='Fout!';msg.style.color='#ef4444';}render();setTimeout(()=>{const m=$('#g-msg',c);if(m)m.textContent='';},1000);};
      $('#g-guess',c).addEventListener('click',guess);
      $('#g-r',c).addEventListener('click',()=>{word=words[Math.floor(Math.random()*words.length)];guessed=Array(word.length).fill('_');wrong=0;guessedLetters=[];render();});
      input.addEventListener('keypress',e=>{if(e.key==='Enter')guess();});
    };
    render();
  };


  // ---- QUIZ ----
  gameFns.quiz = (c, onEnd) => {
    const qs=[{q:"Hoofdstad van Frankrijk?",a:"Parijs",opts:["Parijs","Londen","Berlijn","Madrid"]},{q:"7 × 8?",a:"56",opts:["48","56","64","72"]},{q:"Nachtwacht schilder?",a:"Rembrandt",opts:["Van Gogh","Rembrandt","Vermeer","Picasso"]},{q:"Grootste planeet?",a:"Jupiter",opts:["Aarde","Mars","Jupiter","Saturnus"]},{q:"Start WOI?",a:"1914",opts:["1912","1914","1916","1918"]}];
    let idx=0,score=0;
    const loadQ=()=>{
      if(idx>=qs.length){const rec=sHS('quiz',score);if(onEnd)onEnd('quiz',score,rec);c.innerHTML=`<div class="game-container"><div style="text-align:center;padding:20px;"><div style="font-size:2.5rem;margin-bottom:12px;">🎉</div><h3 style="color:#1e293b;font-size:1.1rem;margin-bottom:8px;">Quiz voltooid!</h3><p style="color:#64748b;">Score: <b style="color:#3b82f6;">${score}/${qs.length}</b></p><button class="btn btn-primary" id="q-r" style="margin-top:16px;">Opnieuw</button></div></div>`;$('#q-r',c).addEventListener('click',()=>{idx=0;score=0;loadQ();});return;}
      const q=qs[idx];
      c.innerHTML=`<div class="game-container"><div style="width:100%;"><div style="font-size:.75rem;color:#94a3b8;margin-bottom:6px;">Vraag ${idx+1} / ${qs.length}</div><div style="font-weight:700;font-size:.95rem;color:#1e293b;margin-bottom:14px;">${q.q}</div>${q.opts.map(o=>`<button class="quiz-opt" data-opt="${eH(o)}" style="display:block;width:100%;margin:6px 0;padding:10px 16px;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:10px;cursor:pointer;text-align:left;font-size:.85rem;font-weight:500;transition:background .15s,border-color .15s;">${eH(o)}</button>`).join('')}<div style="font-size:.8rem;color:#64748b;margin-top:10px;">Score: <b style="color:#3b82f6;">${score}</b></div></div></div>`;
      $$('.quiz-opt',c).forEach(b=>{b.addEventListener('mouseenter',()=>{b.style.background='#f1f5f9';b.style.borderColor='#cbd5e1';});b.addEventListener('mouseleave',()=>{b.style.background='#f8fafc';b.style.borderColor='#e2e8f0';});b.addEventListener('click',()=>{if(b.dataset.opt===q.a)score++;idx++;loadQ();});});
    };
    loadQ();
  };

  // ---- TETRIS ----
  gameFns.tetris = (c, onEnd) => {
    c.innerHTML=`<div class="game-container"><canvas id="tetris-c" width="250" height="400"></canvas><div class="game-controls"><span>Score: <b id="tetris-s">0</b></span><button class="game-reset-btn" id="tetris-r">${IC.refresh} Reset</button></div></div>`;
    const cv=$('#tetris-c',c),ctx=cv.getContext('2d');
    const COLS=10,ROWS=20,BLOCK=25;
    let board=Array(ROWS).fill().map(()=>Array(COLS).fill(0));
    const PIECES=[[[1,1,1,1]],[[1,1],[1,1]],[[0,1,0],[1,1,1]],[[1,0,0],[1,1,1]],[[0,0,1],[1,1,1]],[[1,1,0],[0,1,1]],[[0,1,1],[1,1,0]]];
    const COLORS=['#0f172a','#06b6d4','#f59e0b','#a855f7','#22c55e','#ef4444','#3b82f6','#ec4899'];
    let piece,px,py,pColor,score=0,loop,active=true;
    const newPiece=()=>{ const idx=Math.floor(Math.random()*PIECES.length);piece=PIECES[idx];pColor=idx+1;px=Math.floor(COLS/2)-Math.floor(piece[0].length/2);py=0;if(collision()){active=false;clearInterval(loop);if(onEnd)onEnd('tetris',score,sHS('tetris',score));} };
    const collision=()=>{ for(let y=0;y<piece.length;y++)for(let x=0;x<piece[y].length;x++)if(piece[y][x]&&(py+y>=ROWS||px+x<0||px+x>=COLS||board[py+y][px+x]))return true;return false; };
    const merge=()=>{ for(let y=0;y<piece.length;y++)for(let x=0;x<piece[y].length;x++)if(piece[y][x])board[py+y][px+x]=pColor;for(let y=ROWS-1;y>=0;y--){if(board[y].every(cell=>cell)){board.splice(y,1);board.unshift(Array(COLS).fill(0));score+=100;$('#tetris-s',c).textContent=score;}}newPiece(); };
    const move=(dx,dy)=>{ px+=dx;py+=dy;if(collision()){px-=dx;py-=dy;return false;}return true; };
    const rotate=()=>{ const r=piece[0].map((_,i)=>piece.map(row=>row[i]).reverse()),prev=piece;piece=r;if(collision())piece=prev; };
    const draw=()=>{ ctx.fillStyle='#0f172a';ctx.fillRect(0,0,250,400);for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(board[y][x]){ctx.fillStyle=COLORS[board[y][x]];ctx.fillRect(x*BLOCK,y*BLOCK,BLOCK-1,BLOCK-1);}for(let y=0;y<piece.length;y++)for(let x=0;x<piece[y].length;x++)if(piece[y][x]){ctx.fillStyle=COLORS[pColor];ctx.fillRect((px+x)*BLOCK,(py+y)*BLOCK,BLOCK-1,BLOCK-1);} };
    const drop=()=>{ if(!move(0,1))merge();draw(); };
    const handler=e=>{ if(!active)return;if(e.key==='ArrowLeft')move(-1,0);else if(e.key==='ArrowRight')move(1,0);else if(e.key==='ArrowDown')drop();else if(e.key==='ArrowUp')rotate();draw(); };
    const reset=()=>{ board=Array(ROWS).fill().map(()=>Array(COLS).fill(0));score=0;active=true;$('#tetris-s',c).textContent='0';clearInterval(loop);newPiece();draw();loop=setInterval(drop,400); };
    document.addEventListener('keydown',handler);
    $('#tetris-r',c).addEventListener('click',reset);
    newPiece();draw();loop=setInterval(drop,400);
  };

  // ---- MEMORY ----
  gameFns.memory = (c, onEnd) => {
    const icons=['🍎','🍌','🍇','🍊','🍓','🍒','🍉','🥝'];
    let cards=[...icons,...icons];
    for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
    let flipped=[],matched=[],lock=false,moves=0;
    c.innerHTML=`<div class="game-container"><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;max-width:240px;margin:0 auto;" id="mem-b"></div><div class="game-controls"><span>Moves: <b id="mem-m">0</b></span><button class="game-reset-btn" id="mem-r">${IC.refresh} Reset</button></div></div>`;
    const bd=$('#mem-b',c);
    cards.forEach((ic,idx)=>{ const cd=document.createElement('div');cd.style.cssText='aspect-ratio:1;background:linear-gradient(135deg,#3b82f6,#2563eb);border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:1.4rem;cursor:pointer;transition:background .2s;';cd.dataset.icon=ic;cd.dataset.index=idx;cd.addEventListener('click',()=>{if(lock||cd.classList.contains('flipped')||matched.includes(String(idx)))return;cd.classList.add('flipped');cd.textContent=ic;cd.style.background='#fff';cd.style.border='1.5px solid #e2e8f0';flipped.push(cd);if(flipped.length===2){moves++;$('#mem-m',c).textContent=moves;lock=true;const[c1,c2]=flipped;if(c1.dataset.icon===c2.dataset.icon){matched.push(c1.dataset.index,c2.dataset.index);c1.style.background='#f0fdf4';c2.style.background='#f0fdf4';flipped=[];lock=false;if(matched.length===cards.length){if(onEnd)onEnd('memory',Math.max(0,20-moves),false);}}else{setTimeout(()=>{c1.classList.remove('flipped');c2.classList.remove('flipped');c1.textContent='';c2.textContent='';c1.style.background='linear-gradient(135deg,#3b82f6,#2563eb)';c2.style.background='linear-gradient(135deg,#3b82f6,#2563eb)';c1.style.border='none';c2.style.border='none';flipped=[];lock=false;},800);}}});bd.appendChild(cd);});
    $('#mem-r',c).addEventListener('click',()=>location.reload());
  };

  // ---- PONG ----
  gameFns.pong = (c, onEnd) => {
    c.innerHTML=`<div class="game-container"><canvas id="pong-c" width="500" height="300"></canvas><div class="game-controls"><span>Jij: <b id="pong-p">0</b></span><span>CPU: <b id="pong-a">0</b></span><button class="game-reset-btn" id="pong-r">${IC.refresh} Reset</button></div></div>`;
    const cv=$('#pong-c',c),ctx=cv.getContext('2d');
    const pw=8,ph=60;let pY=120,aY=120,bX=250,bY=150,bDX=4,bDY=3,pS=0,aS=0,active=true;
    cv.addEventListener('mousemove',e=>{const r=cv.getBoundingClientRect();pY=Math.min(Math.max((e.clientY-r.top)*(300/r.height)-ph/2,0),300-ph);});
    const draw=()=>{ ctx.fillStyle='#0f172a';ctx.fillRect(0,0,500,300);ctx.setLineDash([5,8]);ctx.strokeStyle='rgba(255,255,255,.15)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(250,0);ctx.lineTo(250,300);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#e2e8f0';ctx.fillRect(15,pY,pw,ph);ctx.fillRect(477,aY,pw,ph);ctx.beginPath();ctx.arc(bX,bY,6,0,2*Math.PI);ctx.fillStyle='#f87171';ctx.fill();ctx.font='bold 18px Inter,sans-serif';ctx.fillStyle='rgba(255,255,255,.6)';ctx.fillText(pS,60,30);ctx.fillText(aS,420,30); };
    const update=()=>{ if(!active)return;bX+=bDX;bY+=bDY;if(bY<=6||bY>=294)bDY*=-1;if(bX-6<=23&&bY>pY&&bY<pY+ph){bDX*=-1;bX=24;}if(bX+6>=477&&bY>aY&&bY<aY+ph){bDX*=-1;bX=476;}const reset2=(spd)=>{bX=250;bY=150;bDX=spd*(Math.random()>.5?1:-1);bDY=3*(Math.random()>.5?1:-1);};if(bX<0){aS++;$('#pong-a',c).textContent=aS;reset2(4);}else if(bX>500){pS++;$('#pong-p',c).textContent=pS;reset2(4);}const aC=aY+ph/2;if(aC<bY-15)aY+=3;else if(aC>bY+15)aY-=3;aY=Math.min(Math.max(aY,0),240);draw();requestAnimationFrame(update); };
    const reset=()=>{ pS=0;aS=0;pY=120;aY=120;bX=250;bY=150;bDX=4;bDY=3;$('#pong-p',c).textContent='0';$('#pong-a',c).textContent='0'; };
    $('#pong-r',c).addEventListener('click',reset);
    draw();update();
  };

  // ---- BREAKOUT ----
  gameFns.breakout = (c, onEnd) => {
    c.innerHTML=`<div class="game-container"><canvas id="break-c" width="400" height="300"></canvas><div class="game-controls"><span>Score: <b id="break-s">0</b></span><span>Levens: <b id="break-l">3</b></span><button class="game-reset-btn" id="break-r">${IC.refresh} Reset</button></div></div>`;
    const cv=$('#break-c',c),ctx=cv.getContext('2d');
    let px=165,bX=200,bY=250,bDX=3,bDY=-3,score=0,lives=3,active=true;
    let bricks=[];for(let col=0;col<8;col++){bricks[col]=[];for(let row=0;row<4;row++)bricks[col][row]={x:col*45+15,y:row*18+30,s:1};}
    cv.addEventListener('mousemove',e=>{const r=cv.getBoundingClientRect();px=Math.min(Math.max((e.clientX-r.left)*(400/r.width)-40,0),330);});
    const brickColors=['#3b82f6','#22c55e','#f59e0b','#ef4444'];
    const draw=()=>{ ctx.fillStyle='#0f172a';ctx.fillRect(0,0,400,300);ctx.fillStyle='#e2e8f0';ctx.fillRect(px,280,80,8);ctx.beginPath();ctx.arc(bX,bY,5,0,2*Math.PI);ctx.fillStyle='#f87171';ctx.fill();for(let col=0;col<8;col++)for(let row=0;row<4;row++)if(bricks[col][row].s){ctx.fillStyle=brickColors[row%4];ctx.fillRect(bricks[col][row].x,bricks[col][row].y,40,12);} };
    const update=()=>{ if(!active)return;bX+=bDX;bY+=bDY;if(bX+5>400||bX-5<0)bDX*=-1;if(bY-5<0)bDY*=-1;if(bY+5>300){lives--;$('#break-l',c).textContent=lives;if(lives<=0){active=false;if(onEnd)onEnd('breakout',score,sHS('breakout',score));alert('Game Over! Score: '+score);return;}bX=200;bY=250;bDX=3;bDY=-3;}if(bY+5>280&&bX>px&&bX<px+80){bDY*=-1;bY=276;}for(let col=0;col<8;col++)for(let row=0;row<4;row++){const b=bricks[col][row];if(b.s&&bX>b.x&&bX<b.x+40&&bY>b.y&&bY<b.y+12){bDY*=-1;b.s=0;score+=10;$('#break-s',c).textContent=score;if(bricks.every(c2=>c2.every(b2=>!b2.s))){active=false;if(onEnd)onEnd('breakout',score,sHS('breakout',score));alert('Gewonnen! Score: '+score);return;}}}draw();if(active)requestAnimationFrame(update); };
    $('#break-r',c).addEventListener('click',()=>location.reload());
    draw();update();
  };

  // ---- TICTACTOE ----
  gameFns.tictactoe = (c, onEnd) => {
    c.innerHTML=`<div class="game-container"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-width:190px;margin:0 auto;" id="ttt-b"></div><div class="game-controls" style="justify-content:center;flex-direction:column;text-align:center;gap:8px;"><span id="ttt-st" style="font-size:.82rem;color:#475569;"></span><button class="game-reset-btn" id="ttt-r">${IC.refresh} Reset</button></div></div>`;
    const bd=$('#ttt-b',c),st=$('#ttt-st',c);
    let board=Array(9).fill(''),curr='X',active=true;
    for(let i=0;i<9;i++){const cell=document.createElement('div');cell.style.cssText='aspect-ratio:1;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:1.8rem;font-weight:800;cursor:pointer;transition:background .15s;color:#1e293b;';cell.dataset.index=i;cell.addEventListener('click',()=>{if(!active||board[i])return;board[i]=curr;cell.textContent=curr;cell.style.color=curr==='X'?'#3b82f6':'#ef4444';if(checkWin()){st.textContent=`Speler ${curr} wint!`;active=false;if(onEnd)onEnd('tictactoe',curr==='X'?1:0,false);}else if(board.every(v=>v)){st.textContent='Gelijkspel!';active=false;}else{curr=curr==='X'?'O':'X';st.textContent=`Beurt: ${curr}`;if(curr==='O'&&active)setTimeout(aiMove,280);}});bd.appendChild(cell);}
    const checkWin=()=>[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]].some(([a,b,d])=>board[a]&&board[a]===board[b]&&board[b]===board[d]);
    const aiMove=()=>{ const e=board.map((v,i)=>v?null:i).filter(v=>v!==null);if(!e.length)return;bd.querySelector(`[data-index="${e[Math.floor(Math.random()*e.length)]}"]`)?.click(); };
    const reset=()=>{ board=Array(9).fill('');curr='X';active=true;st.textContent='Jij bent X, CPU is O.';$$('[data-index]',bd).forEach(cell=>{cell.textContent='';cell.style.color='';cell.style.background='#f8fafc';}); };
    $('#ttt-r',c).addEventListener('click',reset);
    st.textContent='Jij bent X, CPU is O.';
  };

  // ========== GAME CENTER POPUP ==========
  function createGameCenter() {
    const p = cFP('gamecenter-popup', 'Game Center', '', '780px', '640px', true, IC.gamepad);
    const b = p.querySelector('.floating-body');
    b.style.padding = '16px';
    b.innerHTML = `
      <div id="gc-grid" style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;"></div>
      <div id="gc-play" style="display:none;"></div>`;
    const grid = b.querySelector('#gc-grid');
    GAMES.forEach(g => {
      const card = document.createElement('div');
      card.style.cssText = 'background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:14px;padding:14px 10px;text-align:center;cursor:pointer;transition:background .15s,box-shadow .15s,transform .15s;';
      card.innerHTML = `<div style="color:#3b82f6;display:flex;justify-content:center;margin-bottom:8px;">${GAME_ICONS[g.id]||IC.gamepad}</div><div style="font-size:.8rem;font-weight:700;color:#1e293b;margin-bottom:3px;">${g.name}</div><div style="font-size:.68rem;color:#94a3b8;">${g.desc}</div><div style="font-size:.68rem;color:#64748b;margin-top:5px;font-weight:600;">Best: ${gHS(g.id)}</div>`;
      card.addEventListener('mouseenter', () => { card.style.background='#fff'; card.style.boxShadow='0 4px 16px rgba(0,0,0,.08)'; card.style.transform='translateY(-2px)'; });
      card.addEventListener('mouseleave', () => { card.style.background='#f8fafc'; card.style.boxShadow=''; card.style.transform=''; });
      card.addEventListener('click', () => {
        grid.style.display = 'none';
        const play = b.querySelector('#gc-play');
        play.style.display = 'block';
        play.innerHTML = `<button id="gc-back" class="btn btn-ghost" style="margin-bottom:12px;">${IC.back} Terug</button><div id="gc-container"></div>`;
        if (gameFns[g.id]) gameFns[g.id](play.querySelector('#gc-container'), () => {});
        play.querySelector('#gc-back').addEventListener('click', () => { grid.style.display='grid'; play.style.display='none'; play.innerHTML=''; });
      });
      grid.appendChild(card);
    });
  }


  // ========== DASHBOARD ==========
  function renderDashboard() {
    const content = document.getElementById('custom-content'); if (!content) return;
    const old = document.getElementById('modern-dashboard'); if (old) old.remove();
    const db = document.createElement('div');
    db.id = 'modern-dashboard';
    db.style.cssText = 'position:absolute;top:0;left:0;right:0;bottom:0;padding:20px;overflow-y:auto;background:linear-gradient(135deg,#f8fafc,#f1f5f9);';

    // header row
    const hRow = document.createElement('div');
    hRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;flex-wrap:wrap;gap:8px;';
    hRow.innerHTML = `
      <h2 style="font-size:1.25rem;font-weight:800;color:#0f172a;letter-spacing:-.5px;display:flex;align-items:center;gap:8px;">
        ${IC.chart}<span>Dashboard</span>
      </h2>
      <div style="display:flex;gap:8px;">
        <button id="add-widget-btn" class="btn btn-primary">${IC.plus} Widget</button>
        <button id="add-game-btn" class="btn btn-success">${IC.plus} Game</button>
        <button id="clear-dashboard-btn" class="btn btn-danger">${IC.trash} Clear</button>
      </div>`;
    db.appendChild(hRow);

    const total = dashboardWidgets.length + dashboardGames.length;
    if (total === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = 'text-align:center;padding:60px 20px;background:rgba(255,255,255,.7);border-radius:16px;border:1.5px dashed #e2e8f0;';
      empty.innerHTML = `<div style="color:#cbd5e1;margin-bottom:12px;">${IC.grid}</div><p style="color:#64748b;font-weight:600;">Dashboard is leeg</p><p style="font-size:.8rem;color:#94a3b8;margin-top:4px;">Klik op + Widget of + Game om te beginnen</p>`;
      db.appendChild(empty);
    } else {
      const grid = document.createElement('div');
      grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(360px,1fr));gap:16px;';

      const widgetRenderers = {
        clock: () => {
          const w = document.createElement('div'); w.className = 'dashboard-widget';
          w.innerHTML = `<div class="dash-widget-header"><div class="dash-widget-header-left">${IC.clock}<span>Klok</span></div><button class="dash-remove-item" data-type="widget" data-item="clock">${IC.close}</button></div><canvas id="dash-clock" width="160" height="160" style="margin:12px auto;display:block;"></canvas>`;
          return w;
        },
        weather: () => {
          const n=new Date(),m=n.getMonth(),h=n.getHours();
          let icon='☀️',temp='22°C',desc='Zonnig';
          if(m>=11||m<=1){icon='❄️';temp='3°C';desc='Koud en winters';}
          else if(m>=9&&m<=10){icon='🍂';temp='15°C';desc='Herfstachtig';}
          else if(m>=2&&m<=4){icon='🌸';temp='12°C';desc='Lenteachtig';}
          if(h<6||h>21){icon='🌙';}
          const w = document.createElement('div'); w.className = 'dashboard-widget';
          w.innerHTML = `<div class="dash-widget-header"><div class="dash-widget-header-left">${IC.sun}<span>Weer</span></div><button class="dash-remove-item" data-type="widget" data-item="weather">${IC.close}</button></div><div style="text-align:center;padding:20px;"><div style="font-size:3rem;margin-bottom:6px;">${icon}</div><div style="font-size:1.5rem;font-weight:800;color:#1e293b;">${temp}</div><div style="font-size:.8rem;color:#64748b;margin-top:4px;">${desc}</div></div>`;
          return w;
        },
        todo: () => {
          const w = document.createElement('div'); w.className = 'dashboard-widget';
          const todos = gJ('modern_todos');
          const items = todos.length
            ? todos.map((t,i) => `<div style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid #f1f5f9;"><input type="checkbox" data-index="${i}" ${t.done?'checked':''} style="width:16px;height:16px;cursor:pointer;accent-color:#3b82f6;"><span style="flex:1;font-size:.82rem;${t.done?'text-decoration:line-through;color:#94a3b8;':'color:#1e293b;'}">${eH(t.text)}</span><button class="delete-todo" data-index="${i}" style="background:none;border:none;cursor:pointer;color:#cbd5e1;line-height:0;padding:2px;">${IC.close}</button></div>`).join('')
            : '<p style="color:#94a3b8;text-align:center;padding:12px;font-size:.8rem;">Geen taken</p>';
          w.innerHTML = `<div class="dash-widget-header"><div class="dash-widget-header-left">${IC.todo}<span>Taken</span></div><button class="dash-remove-item" data-type="widget" data-item="todo">${IC.close}</button></div><div id="dash-todo" style="padding:8px 14px;max-height:200px;overflow-y:auto;">${items}</div>`;
          return w;
        },
        notes: () => {
          const w = document.createElement('div'); w.className = 'dashboard-widget';
          w.innerHTML = `<div class="dash-widget-header"><div class="dash-widget-header-left">${IC.notes}<span>Notities</span></div><button class="dash-remove-item" data-type="widget" data-item="notes">${IC.close}</button></div><textarea id="dash-notes" placeholder="Schrijf hier..." style="width:100%;height:110px;border:none;padding:12px 14px;resize:none;font-size:.82rem;outline:none;background:transparent;font-family:inherit;line-height:1.6;color:#334155;"></textarea>`;
          return w;
        },
        quote: () => {
          const qs=[{t:"De enige manier om geweldig werk te doen is houden van wat je doet.",a:"Steve Jobs"},{t:"Leren is een schat die zijn eigenaar overal volgt.",a:"Chinees gezegde"},{t:"Onderwijs is het krachtigste wapen om de wereld te veranderen.",a:"Nelson Mandela"}];
          const q=qs[new Date().getDate()%qs.length];
          const w = document.createElement('div'); w.className = 'dashboard-widget';
          w.innerHTML = `<div class="dash-widget-header"><div class="dash-widget-header-left">${IC.quote}<span>Quote</span></div><button class="dash-remove-item" data-type="widget" data-item="quote">${IC.close}</button></div><div style="padding:16px;"><div style="font-size:.88rem;font-style:italic;color:#475569;line-height:1.6;">"${q.t}"</div><div style="margin-top:10px;font-size:.78rem;font-weight:700;color:#1e293b;">— ${q.a}</div></div>`;
          return w;
        },
        birthday: () => {
          const bd=gSB(); if(!bd)return null;
          const n=new Date(),[,m,d]=bd.split('-').map(Number);
          let nb=new Date(n.getFullYear(),m-1,d);
          if(nb<n)nb=new Date(n.getFullYear()+1,m-1,d);
          const days=Math.floor((nb-n)/86400000);
          const w = document.createElement('div'); w.className = 'dashboard-widget';
          w.innerHTML = `<div class="dash-widget-header"><div class="dash-widget-header-left">${IC.birthday}<span>Verjaardag</span></div><button class="dash-remove-item" data-type="widget" data-item="birthday">${IC.close}</button></div><div style="text-align:center;padding:20px;"><div style="font-size:2.5rem;margin-bottom:8px;">🎂</div><div style="font-size:1rem;color:#1e293b;">Nog <strong style="color:#3b82f6;font-size:1.4rem;">${days}</strong> dagen!</div></div>`;
          return w;
        },
        ruler: () => {
          const w = document.createElement('div'); w.className = 'dashboard-widget';
          w.innerHTML = `<div class="dash-widget-header"><div class="dash-widget-header-left">${IC.ruler}<span>Liniaal</span></div><button class="dash-remove-item" data-type="widget" data-item="ruler">${IC.close}</button></div><div style="padding:12px 14px;"><div id="dash-ruler" style="position:relative;height:40px;background:repeating-linear-gradient(90deg,#e2e8f0 0,#e2e8f0 1px,transparent 1px,transparent 10px);border-radius:8px;overflow:hidden;cursor:crosshair;border:1.5px solid #e2e8f0;"><div id="dash-ruler-bar" style="height:100%;background:linear-gradient(90deg,#3b82f640,#3b82f6);width:0;"></div></div><p id="dash-ruler-info" style="text-align:center;font-size:.75rem;color:#64748b;margin-top:6px;">Beweeg de muis</p></div>`;
          return w;
        },
        stats: () => {
          const w = document.createElement('div'); w.className = 'dashboard-widget';
          const totalPts = GAMES.reduce((s,g)=>s+gHS(g.id),0);
          w.innerHTML = `<div class="dash-widget-header"><div class="dash-widget-header-left">${IC.chart}<span>Statistieken</span></div><button class="dash-remove-item" data-type="widget" data-item="stats">${IC.close}</button></div><div style="padding:14px;display:grid;grid-template-columns:1fr 1fr;gap:10px;">${[['Naam',gSN()||'—',IC.user],['Streak',gSt()+' dagen',IC.fire],['Games',GAMES.length,IC.gamepad],['Punten',totalPts,IC.star]].map(([l,v,ic])=>`<div style="background:#f8fafc;border-radius:10px;padding:10px;"><div style="color:#94a3b8;display:flex;align-items:center;gap:4px;font-size:.7rem;margin-bottom:4px;">${ic}${l}</div><div style="font-weight:700;font-size:.95rem;color:#1e293b;">${v}</div></div>`).join('')}</div>`;
          return w;
        }
      };

      dashboardWidgets.forEach(id => {
        const el = widgetRenderers[id] ? widgetRenderers[id]() : null;
        if (el) grid.appendChild(el);
      });
      dashboardGames.forEach(id => {
        const game = GAMES.find(g => g.id === id); if (!game) return;
        const w = document.createElement('div'); w.className = 'dashboard-widget dashboard-game';
        w.innerHTML = `<div class="dash-widget-header"><div class="dash-widget-header-left">${GAME_ICONS[id]||IC.gamepad}<span>${game.name}</span></div><button class="dash-remove-item" data-type="game" data-item="${id}">${IC.close}</button></div><div id="dash-game-${id}" style="padding:10px;min-height:280px;display:flex;align-items:center;justify-content:center;"></div>`;
        grid.appendChild(w);
      });
      db.appendChild(grid);
    }
    content.appendChild(db);

    // ---- Wire up events ----
    setTimeout(() => {
      // Add widget
      document.getElementById('add-widget-btn')?.addEventListener('click', () => {
        const avail=[{id:'clock',name:'Klok',icon:IC.clock},{id:'weather',name:'Weer',icon:IC.sun},{id:'todo',name:'Taken',icon:IC.todo},{id:'notes',name:'Notities',icon:IC.notes},{id:'quote',name:'Quote',icon:IC.quote},{id:'birthday',name:'Verjaardag',icon:IC.birthday},{id:'ruler',name:'Liniaal',icon:IC.ruler},{id:'stats',name:'Statistieken',icon:IC.chart}];
        const unused=avail.filter(w=>!dashboardWidgets.includes(w.id));
        if(!unused.length){alert('Alle widgets zijn al toegevoegd!');return;}
        const menu=unused.map(w=>`<button class="widget-option" data-id="${w.id}" style="display:flex;align-items:center;gap:10px;width:100%;padding:10px 14px;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:10px;cursor:pointer;margin-bottom:6px;font-size:.85rem;font-weight:500;color:#1e293b;transition:background .15s;">${w.icon}<span>${w.name}</span></button>`).join('');
        const popup=cFP('widget-selector','Widget toevoegen',`<div>${menu}</div>`,'300px','auto',false,IC.plus);
        popup.querySelectorAll('.widget-option').forEach(b=>b.addEventListener('click',()=>{dashboardWidgets.push(b.dataset.id);saveDashboard();renderDashboard();popup.remove();}));
      });

      // Add game
      document.getElementById('add-game-btn')?.addEventListener('click', () => {
        const unused=GAMES.filter(g=>!dashboardGames.includes(g.id));
        if(!unused.length){alert('Alle games zijn al toegevoegd!');return;}
        const menu=unused.map(g=>`<button class="widget-option" data-id="${g.id}" style="display:flex;align-items:center;gap:10px;width:100%;padding:10px 14px;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:10px;cursor:pointer;margin-bottom:6px;font-size:.85rem;font-weight:500;color:#1e293b;transition:background .15s;">${GAME_ICONS[g.id]||IC.gamepad}<span>${g.name} <small style="color:#94a3b8;font-weight:400;">— ${g.desc}</small></span></button>`).join('');
        const popup=cFP('game-selector','Game toevoegen',`<div style="max-height:360px;overflow-y:auto;">${menu}</div>`,'320px','auto',false,IC.gamepad);
        popup.querySelectorAll('.widget-option').forEach(b=>b.addEventListener('click',()=>{dashboardGames.push(b.dataset.id);saveDashboard();renderDashboard();popup.remove();}));
      });

      // Clear
      document.getElementById('clear-dashboard-btn')?.addEventListener('click', () => {
        if(confirm('Weet je zeker dat je alles wilt verwijderen?')){dashboardWidgets.length=0;dashboardGames.length=0;saveDashboard();renderDashboard();}
      });

      // Remove items
      $$('.dash-remove-item').forEach(b=>b.addEventListener('click',()=>{
        const{type,item}=b.dataset;
        if(type==='widget'){const i=dashboardWidgets.indexOf(item);if(i>-1)dashboardWidgets.splice(i,1);}
        else{const i=dashboardGames.indexOf(item);if(i>-1)dashboardGames.splice(i,1);}
        saveDashboard();renderDashboard();
      }));

      // Clock widget
      if(dashboardWidgets.includes('clock')){const cv=document.getElementById('dash-clock');if(cv){const ctx=cv.getContext('2d'),r=80;ctx.translate(r,r);const drawC=()=>{ctx.clearRect(-r,-r,160,160);ctx.beginPath();ctx.arc(0,0,r-1,0,2*Math.PI);ctx.fillStyle='#f8fafc';ctx.fill();ctx.strokeStyle='#e2e8f0';ctx.lineWidth=3;ctx.stroke();ctx.fillStyle='#334155';ctx.font='bold 9px Inter,sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';for(let i=1;i<=12;i++){const a=i*Math.PI/6,x=Math.sin(a)*(r-14),y=-Math.cos(a)*(r-14);ctx.fillText(i,x,y);}const n=new Date(),h=n.getHours()%12,m=n.getMinutes(),s=n.getSeconds();const hand=(pos,len,wid,col='#1e293b')=>{ctx.beginPath();ctx.lineWidth=wid;ctx.lineCap='round';ctx.strokeStyle=col;ctx.moveTo(0,0);ctx.rotate(pos);ctx.lineTo(0,-len);ctx.stroke();ctx.rotate(-pos);};hand((h*Math.PI/6)+(m*Math.PI/360)+(s*Math.PI/21600),r*.42,4);hand((m*Math.PI/30)+(s*Math.PI/1800),r*.58,2.5);hand(s*Math.PI/30,r*.66,1.5,'#ef4444');ctx.beginPath();ctx.arc(0,0,3,0,2*Math.PI);ctx.fillStyle='#1e293b';ctx.fill();};drawC();setInterval(drawC,1000);}}

      // Notes widget
      if(dashboardWidgets.includes('notes')){const a=document.getElementById('dash-notes');if(a){a.value=gS('modern_dash_notes')||'';a.addEventListener('input',()=>sS('modern_dash_notes',a.value));}}

      // Todo widget
      if(dashboardWidgets.includes('todo')){
        $$('[data-index]',document.getElementById('dash-todo')||document.createElement('div')).forEach(()=>{});
        const tc=document.getElementById('dash-todo');if(tc){
          tc.querySelectorAll('input[type="checkbox"]').forEach(cb=>cb.addEventListener('change',e=>{const todos=gJ('modern_todos');if(todos[e.target.dataset.index]){todos[e.target.dataset.index].done=e.target.checked;sJ('modern_todos',todos);renderDashboard();}}));
          tc.querySelectorAll('.delete-todo').forEach(btn=>btn.addEventListener('click',()=>{const todos=gJ('modern_todos');todos.splice(parseInt(btn.dataset.index),1);sJ('modern_todos',todos);renderDashboard();}));
        }
      }

      // Ruler widget
      if(dashboardWidgets.includes('ruler')){const rc=document.getElementById('dash-ruler');if(rc){const rb=document.getElementById('dash-ruler-bar'),ri=document.getElementById('dash-ruler-info');rc.addEventListener('mousemove',e=>{const r=rc.getBoundingClientRect(),w=Math.min(Math.max(e.clientX-r.left,0),r.width);rb.style.width=w+'px';ri.innerHTML=`<b style="color:#3b82f6;">${Math.round(w)}px</b> ≈ ${(w/37.8).toFixed(1)} cm`;});rc.addEventListener('mouseleave',()=>ri.textContent='Beweeg de muis');}}

      // Dashboard games
      dashboardGames.forEach(id=>{const container=document.getElementById('dash-game-'+id);if(container&&gameFns[id])gameFns[id](container,()=>{});});

    }, 80);
  }


  // ========== BUILD LAYOUT ==========
  function buildLayout() {
    const nav = document.querySelector('#left,#menu,#navigatie,td.left,div.left,nav,#sidebar,#hoofdmenu');
    if (!nav) return;
    const mc = document.querySelector('#content,#main,#midden,td.content,div.content,#maincontent,div.main')
      || [...document.querySelectorAll('div')].reduce((a,b) => a.offsetWidth > b.offsetWidth ? a : b);
    if (!mc) return;

    originalMainContainer = mc;
    uS();

    const ow = document.createElement('div');
    ow.id = 'original-smartschool'; ow.style.display = 'none';
    while (document.body.firstChild) ow.appendChild(document.body.firstChild);
    document.body.appendChild(ow);

    const nl = document.createElement('div');
    nl.id = 'modern-custom-layout';
    nl.innerHTML = `
      <header id="custom-header">
        <button id="sidebar-toggle" title="Sidebar">${IC.menu}</button>
        <div class="logo">Modern Smartschool</div>
        <div class="header-center">
          <div class="search">
            <span class="search-icon">${IC.search}</span>
            <input type="text" placeholder="Zoeken..." id="global-search">
          </div>
          <div class="datetime" id="header-datetime"></div>
        </div>
        <button class="user-btn" id="user-btn" title="Profiel & Instellingen"></button>
      </header>
      <div id="custom-main">
        <nav id="custom-sidebar"></nav>
        <div id="custom-content"></div>
      </div>`;
    document.body.appendChild(nl);

    const cz = document.getElementById('custom-content');
    cz.appendChild(mc);
    nav.style.display = 'none';

    const sb = document.getElementById('custom-sidebar');
    const accent = gS('modern_accent_color') || '#3b82f6';
    buildStyles(accent);

    // Sidebar helper
    const addItem = (label, icon, cb, href) => {
      const el = document.createElement('a');
      el.className = 'sidebar-item'; el.href = href || '#';
      if (href) el.target = '_blank';
      el.innerHTML = `<span class="sb-icon">${icon}</span><span class="sb-text">${label}</span>`;
      if (cb) el.addEventListener('click', e => { if (!href) e.preventDefault(); cb(); });
      sb.appendChild(el); return el;
    };
    const addSep = label => {
      const d = document.createElement('div'); d.className = 'sidebar-separator'; d.textContent = label; sb.appendChild(d);
    };

    // Dashboard
    const dashItem = addItem('Dashboard', IC.home, () => {
      if (originalMainContainer) originalMainContainer.style.display = 'none';
      renderDashboard();
      $$('.sidebar-item').forEach(e => e.classList.remove('active'));
      dashItem.classList.add('active');
    });
    dashItem.classList.add('active');

    // Smartschool original
    const startLink = [...document.querySelectorAll('a')].find(a => a.href?.includes('smartschool.be') && a.textContent.trim().toLowerCase().includes('start'));
    if (startLink) addItem('Smartschool', IC.globe, () => cFP('start-popup','Smartschool',`<iframe src="${startLink.href}" style="width:100%;height:640px;border:none;border-radius:12px;"></iframe>`,'950px','720px'));

    addSep('Tools');
    addItem('Game Center', IC.gamepad, createGameCenter);
    addItem('Chat', IC.chat, () => cFP('chat-popup','Chat',`<iframe src="https://smartifychat.base44.app" style="width:100%;height:500px;border:none;border-radius:12px;"></iframe>`,'720px','580px'));
    addItem('Leaderboard', IC.trophy, () => {
      const sorted = [...GAMES].map(g=>({...g,score:gHS(g.id)})).sort((a,b)=>b.score-a.score);
      const rows = sorted.map((s,i)=>`<div style="display:flex;align-items:center;padding:9px 0;border-bottom:1px solid #f1f5f9;gap:10px;"><span style="font-weight:800;width:28px;color:#3b82f6;font-size:.85rem;">#${i+1}</span><span style="flex:1;font-size:.85rem;font-weight:600;color:#1e293b;">${s.name}</span><span style="font-weight:700;font-size:.85rem;color:#475569;">${s.score}</span></div>`).join('');
      cFP('leaderboard-popup','Leaderboard',`<div>${rows}</div>`,'380px','auto',true,IC.trophy);
    });
    addItem('Discord', IC.discord, null, 'https://discord.gg/FahUeMAer4');

    addSep('Gereedschap');
    addItem('Rekenmachine', IC.calc, createCalcPopup);
    addItem('Notities',     IC.notes, createNotesPopup);
    addItem('Liniaal',      IC.ruler, createRulerPopup);
    addItem('Timer',        IC.timer, createTimerPopup);
    addItem('Klok',         IC.clock, createClockPopup);
    addItem('Muziek',       IC.music, createMusicPopup);
    addItem('Thema',        IC.palette, createThemePopup);

    // Collapse
    if (gSdC()) sb.classList.add('collapsed');
    document.getElementById('sidebar-toggle').addEventListener('click', () => {
      sb.classList.toggle('collapsed'); sSdC(sb.classList.contains('collapsed'));
    });

    // DateTime
    const updateDateTime = () => {
      const el = document.getElementById('header-datetime'); if (!el) return;
      const n = new Date();
      el.textContent = `${n.toLocaleDateString('nl-BE',{weekday:'short',month:'short',day:'numeric'})}  ${n.toLocaleTimeString('nl-BE',{hour:'2-digit',minute:'2-digit'})}`;
    };
    updateDateTime(); setInterval(updateDateTime, 1000);

    // User button
    const updateUser = () => {
      const btn = document.getElementById('user-btn'); if (!btn) return;
      const name = gSN() || 'Gebruiker', pfp = gSP(), streak = gSt();
      btn.innerHTML = '';
      if (pfp) {
        const img = document.createElement('img'); img.src = pfp; img.className = 'pfp-img'; btn.appendChild(img);
      } else {
        const sp = document.createElement('span'); sp.className = 'pfp-default'; sp.innerHTML = IC.user; btn.appendChild(sp);
      }
      const ns = document.createElement('span'); ns.className = 'user-name'; ns.textContent = name; btn.appendChild(ns);
      if (streak >= 2) {
        const badge = document.createElement('span'); badge.className = 'streak-badge'; badge.innerHTML = `${IC.fire}${streak}`; btn.appendChild(badge);
      }
    };
    updateUser();

    // Settings popup
    document.getElementById('user-btn').addEventListener('click', () => {
      const pfp = gSP(), bday = gSB();
      cFP('settings-popup', 'Instellingen', `
        <div style="margin-bottom:14px;">
          <label style="display:block;margin-bottom:5px;font-weight:600;font-size:.8rem;color:#475569;">Naam</label>
          <input type="text" id="username-input" class="field-input" value="${eH(gSN())}" placeholder="Jouw naam">
        </div>
        <div style="margin-bottom:14px;">
          <label style="display:block;margin-bottom:5px;font-weight:600;font-size:.8rem;color:#475569;">Verjaardag</label>
          <input type="date" id="birthday-input" class="field-input" value="${bday}">
        </div>
        <div style="margin-bottom:16px;">
          <label style="display:block;margin-bottom:5px;font-weight:600;font-size:.8rem;color:#475569;">Profielfoto</label>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            <div style="width:52px;height:52px;border-radius:50%;overflow:hidden;border:2px solid #e2e8f0;display:flex;align-items:center;justify-content:center;background:#f8fafc;flex-shrink:0;">
              ${pfp ? `<img src="${pfp}" style="width:100%;height:100%;object-fit:cover;">` : `<span style="color:#94a3b8;">${IC.user}</span>`}
            </div>
            <div style="flex:1;">
              <input type="file" id="pfp-upload" accept="image/*" style="font-size:.78rem;width:100%;">
              ${pfp ? `<button id="remove-pfp" class="btn btn-danger" style="margin-top:6px;font-size:.75rem;padding:5px 12px;">${IC.trash} Verwijder</button>` : ''}
            </div>
          </div>
        </div>
        <button id="save-settings-btn" class="btn btn-primary" style="width:100%;justify-content:center;">${IC.save} Opslaan</button>
      `, '400px', 'auto', false, IC.settings);
    });

    document.addEventListener('click', e => {
      if (e.target.id === 'save-settings-btn' || e.target.closest('#save-settings-btn')) {
        const ni = document.getElementById('username-input'), bi = document.getElementById('birthday-input');
        if (ni) sSN(ni.value.trim()); if (bi) sSB(bi.value);
        updateUser(); document.getElementById('settings-popup')?.remove();
      }
      if (e.target.id === 'remove-pfp' || e.target.closest('#remove-pfp')) {
        rSP(); updateUser(); document.getElementById('settings-popup')?.remove();
        setTimeout(() => document.getElementById('user-btn')?.click(), 50);
      }
    });

    document.addEventListener('change', e => {
      if (e.target.id === 'pfp-upload') {
        const file = e.target.files[0]; if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => { sSP(ev.target.result); updateUser(); document.getElementById('settings-popup')?.remove(); setTimeout(() => document.getElementById('user-btn')?.click(), 50); };
        reader.readAsDataURL(file);
      }
    });

    if (originalMainContainer) originalMainContainer.style.display = 'none';
    renderDashboard();
  }

  // ========== INIT ==========
  const tryBuild = () => {
    if (document.getElementById('modern-custom-layout')) return;
    let attempts = 0;
    const poll = () => {
      const nav = document.querySelector('#left,#menu,#navigatie,td.left,div.left,nav,#sidebar,#hoofdmenu');
      if (nav || attempts++ > 10) buildLayout(); else setTimeout(poll, 500);
    };
    poll();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { uS(); tryBuild(); });
  else { uS(); tryBuild(); }

})();
