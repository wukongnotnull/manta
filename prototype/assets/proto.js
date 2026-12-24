/* Manta prototype runtime: icon injection, theme toggle, shared shell chrome. */
(function () {
  const I = {
    layers: '<path d="m12 2 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    tasks: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h10"/><circle cx="20" cy="18" r="2" fill="currentColor" stroke="none"/>',
    automations: '<path d="M12 8V4H8"/><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M2 14h2M20 14h2M9 13v2M15 13v2"/>',
    artifacts: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
    skills: '<path d="m12 3 1.9 5.8a2 2 0 0 0 1.3 1.3L21 12l-5.8 1.9a2 2 0 0 0-1.3 1.3L12 21l-1.9-5.8a2 2 0 0 0-1.3-1.3L3 12l5.8-1.9a2 2 0 0 0 1.3-1.3L12 3Z"/>',
    plugins: '<path d="M14 7h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4"/><path d="M10 7H6a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h4"/><path d="M12 4v16"/>',
    mobile: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M12 18h.01"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    chevD: '<path d="m6 9 6 6 6-6"/>',
    chevR: '<path d="m9 18 6-6-6-6"/>',
    chevL: '<path d="m15 18-6-6 6-6"/>',
    chevronsL: '<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>',
    terminal: '<path d="m4 17 6-6-6-6"/><path d="M12 19h8"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13.7 13.7 0 0 1 0 18 13.7 13.7 0 0 1 0-18Z"/>',
    chat: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"/>',
    branch: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M6 8.5v7"/><path d="M18 10.5c0 5-6 3-9 5.5"/>',
    folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
    ellipsis: '<circle cx="5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="19" cy="12" r="1" fill="currentColor"/>',
    panelR: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
    panelL: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    zap: '<path d="M13 2 3 14h7l-1 8 11-13h-8l1-7Z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    alert: '<path d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1Z"/>',
    send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
    paperclip: '<path d="m21.4 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v1a7 7 0 0 0 14 0v-1"/><path d="M12 18v4"/>',
    arrowUp: '<path d="m5 12 7-7 7 7"/><path d="M12 19V5"/>',
    cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    wifi: '<path d="M5 13a10 10 0 0 1 14 0"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 9.5a15 15 0 0 1 20 0"/><path d="M12 20h.01"/>',
    home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><path d="M9 21v-8h6v8"/>',
    columns: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/>',
    maximize: '<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    play: '<path d="m6 4 14 8-14 8Z"/>',
    square: '<rect x="5" y="5" width="14" height="14" rx="2"/>',
    rotate: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
    external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5Z"/>',
    bot: '<rect x="4" y="8" width="16" height="12" rx="2"/><path d="M12 8V4"/><circle cx="12" cy="3" r="1"/><circle cx="9" cy="13" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="13" r="1" fill="currentColor" stroke="none"/><path d="M9 17h6"/>',
    diff: '<path d="M12 3v18"/><path d="M7 8 4 5l3-3" transform="translate(0 2)"/><path d="m17 13 3 3-3 3"/>',
    activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
    command: '<path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3Z"/>',
    pin: '<path d="M12 17v5"/><path d="M9 3h6l1 7 3 3H5l3-3Z"/>',
    dot: '<circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M18 14h.01M9 14h6"/>',
    rocket: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1 1 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1Z"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
    monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
    at: '<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
    git: '<circle cx="6" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M6 8.5v7a2 2 0 0 0 2 2h5"/>'
  };

  function svgIcon(name, cls) {
    const p = I[name] || I.dot;
    return `<svg class="ic ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  }

  function injectIcons(root) {
    (root || document).querySelectorAll('[data-ic]').forEach((el) => {
      const name = el.getAttribute('data-ic');
      const size = el.getAttribute('data-ics');
      const span = document.createElement('span');
      span.innerHTML = svgIcon(name, size ? 's' + size : '');
      const svg = span.firstChild;
      // keep layout element attributes
      if (el.className) svg.setAttribute('class', svg.getAttribute('class') + ' ' + el.className);
      el.replaceWith(svg);
    });
  }

  /* ---- theme ---- */
  function applyTheme(t) {
    document.documentElement.classList.toggle('dark', t === 'dark');
    try { localStorage.setItem('proto-theme', t); } catch (e) {}
  }
  function currentTheme() {
    try { return localStorage.getItem('proto-theme'); } catch (e) { return null; }
  }

  function mountProtoTag() {
    const el = document.createElement('div');
    el.className = 'proto-tag';
    el.innerHTML = `<span>原型预览</span><a href="index.html">全部界面</a><button type="button" data-act="theme">切换明暗</button>`;
    el.querySelector('[data-act=theme]').addEventListener('click', () => {
      applyTheme(document.documentElement.classList.contains('dark') ? 'light' : 'dark');
    });
    document.body.appendChild(el);
  }

  /* ---- shared chrome builders ---- */
  function rail(active) {
    const items = [
      ['workspaces', 'layers', '工作区'],
      ['activity', 'bell', '活动'],
      ['tasks', 'tasks', '任务'],
      ['automations', 'automations', '自动化'],
      ['artifacts', 'artifacts', '产物'],
      ['skills', 'skills', '技能'],
      ['plugins', 'plugins', '插件'],
      ['mobile', 'mobile', '移动端']
    ];
    const top = items
      .map(
        ([id, ic, label]) =>
          `<button class="rbtn ${active === id ? 'on' : ''}" title="${label}">${svgIcon(ic)}${id === 'activity' ? '<span class="badge-dot"></span>' : ''}</button>`
      )
      .join('');
    return `<div class="rail">
      ${top}
      <div class="spacer"></div>
      <button class="rbtn" title="搜索 (⌘K)">${svgIcon('search')}</button>
      <button class="rbtn ${active === 'settings' ? 'on' : ''}" title="设置">${svgIcon('settings')}</button>
      <button class="rbtn avatar" title="账户"><span class="av">W</span></button>
    </div>`;
  }

  const WLIST = `
    <div class="wlist-head">
      <span class="grow">工作区</span>
      <button class="ibtn s22" title="搜索工作区">${svgIcon('search', 's14')}</button>
      <button class="ibtn s22" title="新建工作区">${svgIcon('plus', 's14')}</button>
    </div>
    <div class="wlist-body">
      <div class="wsec">${svgIcon('chevD', 's12')}<span>进行需求 · 4</span></div>
      <div class="wcard on">
        <div class="wrow1"><span class="dot clay"></span><span class="name">dependency-audit</span><span class="pillstatus needyou">Needs you</span><span class="time">1m</span></div>
        <div class="wrow2"><span class="chip">${svgIcon('branch')}2 个子代理</span><span class="path mono">user/dependency-audit</span></div>
        <div class="wchildren">
          <div class="wcard">
            <div class="wrow1"><span class="dot amber"></span><span class="name">approve-install</span><span class="time">1m</span></div>
            <div class="wrow2"><span class="path mono">user/approve-install</span></div>
          </div>
          <div class="wcard">
            <div class="wrow1"><span class="dot amber"></span><span class="name">verify-checks</span><span class="time">30m</span></div>
            <div class="wrow2"><span class="path mono">user/verify-checks</span></div>
          </div>
        </div>
      </div>
      <div class="wcard">
        <div class="wrow1"><span class="dot amber"></span><span class="name">update-lockfile</span><span class="pillstatus working">Running</span><span class="time">1m</span></div>
        <div class="wrow2"><span class="chip">${svgIcon('branch')}3 个子代理</span><span class="path mono">user/update-lockfile</span></div>
      </div>
      <div class="wcard">
        <div class="wrow1"><span class="dot green"></span><span class="name">release-notes</span><span class="pillstatus done">Ready</span><span class="time">30m</span></div>
        <div class="wrow2"><span class="path mono">user/release-notes</span></div>
      </div>
      <div class="wsec">${svgIcon('chevD', 's12')}<span>Bot 工作区 · 3</span></div>
      <div class="wcard">
        <div class="wrow1"><span class="dot violet"></span><span class="name">nightly-review</span><span class="chip" style="margin-left:auto">${svgIcon('bot')}OR</span></div>
        <div class="wrow2"><span class="path mono">bots/nightly-review</span></div>
      </div>
      <div class="wcard">
        <div class="wrow1"><span class="dot violet"></span><span class="name">issue-triage</span><span class="chip" style="margin-left:auto">${svgIcon('bot')}OR</span></div>
        <div class="wrow2"><span class="path mono">bots/issue-triage</span></div>
      </div>
      <div class="wsec">${svgIcon('chevR', 's12')}<span>已完成 · 12</span></div>
    </div>`;

  function wlist() {
    return `<div class="wlist">${WLIST}</div>`;
  }

  function statusbar() {
    return `<div class="sbar">
      <span class="seg">${svgIcon('branch', 's12')} main</span>
      <span class="seg">${svgIcon('rotate', 's12')} 已同步</span>
      <span class="spacer"></span>
      <span class="seg" title="Claude 用量"><span class="meter"><i style="width:39%"></i></span> 39% · 2h59m</span>
      <span class="seg" title="Codex 用量"><span class="meter green"><i style="width:18%"></i></span> 18% · 5d</span>
      <span class="seg">${svgIcon('wifi', 's12')} 本机</span>
      <span class="seg">${svgIcon('bell', 's12')}<span class="dot clay"></span></span>
    </div>`;
  }

  window.proto = { svgIcon, rail, wlist, statusbar, injectIcons };

  document.addEventListener('DOMContentLoaded', () => {
    applyTheme(currentTheme() || 'light');
    document.querySelectorAll('[data-chrome=rail]').forEach((el) => {
      el.outerHTML = rail(el.getAttribute('data-active') || 'workspaces');
    });
    document.querySelectorAll('[data-chrome=wlist]').forEach((el) => {
      el.outerHTML = wlist();
    });
    document.querySelectorAll('[data-chrome=statusbar]').forEach((el) => {
      el.outerHTML = statusbar();
    });
    injectIcons();
    mountProtoTag();
  });
})();
