(() => {
  'use strict';

  const key = 'tianma.remake.community.v1';
  const works = {
    metro: { title: '末班地铁', type: '互动剧', genre: '都市悬疑', likes: 2382, collections: 761, reservations: 1320, price: 18, samples: [['皎皎', '车窗里那一闪，回看才注意到。'], ['阿迢', '很想知道另一条路会遇见谁。']] },
    woods: { title: '林间来信', type: '互动剧', genre: '森林秘境', likes: 1607, collections: 549, reservations: 2365, price: 18, samples: [['芒草', '林子里的光很好看。'], ['晚星', '第一遍听声音，第二遍细看画面。']] },
    harbor: { title: '雾港来电', type: '互动影游', genre: '探索解谜', likes: 1756, collections: 662, reservations: 1804, price: 0, samples: [['堤岸', '听到回音才发现线索之间有联系。'], ['蝉时', '想换种操作再试一次。']] }
  };
  const ids = Object.keys(works);
  const fmt = n => n.toLocaleString('zh-CN');
  const hour = 60 * 60 * 1000;
  const weekMs = 7 * 24 * hour;
  function weekStart(now = Date.now()) {
    const d = new Date(now + 8 * hour);
    d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7);
    d.setUTCHours(0, 0, 0, 0);
    return +d - 8 * hour;
  }
  function dateLabel(ms) {
    const d = new Date(ms + 8 * hour);
    return (d.getUTCMonth() + 1) + '月' + d.getUTCDate() + '日';
  }
  let memory = {};
  function state() {
    try {
      const saved = localStorage.getItem(key);
      if (saved) memory = JSON.parse(saved);
    } catch { /* A blocked storage environment keeps state in memory. */ }
    if (!memory || typeof memory !== 'object' || Array.isArray(memory)) memory = {};
    if (!Number.isSafeInteger(memory.balance) || memory.balance < 0) memory.balance = 6;
    if (!memory.works || typeof memory.works !== 'object') memory.works = {};
    for (const id of ids) {
      let w = memory.works[id];
      if (!w || typeof w !== 'object') w = memory.works[id] = {};
      if (!Array.isArray(w.comments)) w.comments = [];
    }
    return memory;
  }
  function save(s) {
    memory = s;
    try { localStorage.setItem(key, JSON.stringify(s)); } catch { /* In-memory fallback. */ }
  }
  function stats(id, s = state()) {
    if (!ids.includes(id)) return null;
    const base = works[id], local = s.works[id];
    const liked = !!local.liked, collected = !!local.collected;
    const likes = base.likes + Number(liked), collections = base.collections + Number(collected);
    return { liked, collected, likes, collections, comments: base.samples.length + local.comments.length,
      reservations: base.reservations, score: likes + 2 * collections, owned: !base.price || !!local.owned,
      price: base.price, balance: s.balance };
  }
  function notify(id) {
    const latest = stats(id);
    window.dispatchEvent(new CustomEvent('communitychange', { detail: { id, stats: latest } }));
    return latest;
  }
  function toggle(id, field) {
    if (!ids.includes(id)) return null;
    const s = state();
    s.works[id][field] = !s.works[id][field];
    save(s);
    return notify(id);
  }
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function button(label, cls, fn) {
    const b = el('button', cls, label);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }
  function summaryRow(label, value) {
    const row = el('div', 'cm-summary-row');
    row.append(el('span', '', label), el('strong', '', value));
    return row;
  }
  function toast(s) { window.Theater.toast(s); }
  function showSheet(title, node) { return window.Theater.sheet(title, node); }
  function finishPurchase(done) {
    window.Theater.closeSheet();
    if (typeof done === 'function') done();
  }
  function buy(id, onDone) {
    if (!ids.includes(id)) return;
    if (stats(id).owned) { if (typeof onDone === 'function') onDone(); return; }
    const work = works[id];
    const node = el('section', 'cm-pane cm-checkout');
    function order(message) {
      const current = stats(id);
      const gap = Math.max(0, current.price - current.balance);
      const head = el('div', 'cm-work-summary');
      head.append(el('span', 'cm-work-type', work.type + ' · 全剧买断'), el('h3', 'cm-work-title', work.title), el('p', 'cm-note', '第 1 集免费试看，买断后可观看第 2 集。'));
      const summary = el('div', 'cm-summary');
      summary.append(summaryRow('买断价格', current.price + ' 金马尼'), summaryRow('钱包余额', current.balance + ' 金马尼'));
      const status = el('p', 'cm-note cm-status', message || (gap ? '余额还差 ' + gap + ' 金马尼。' : '确认后将从模拟钱包扣除 ' + current.price + ' 金马尼。'));
      status.setAttribute('role', 'status');
      const action = button(gap ? '去充值' : '确认买断 · ' + current.price + ' 金马尼', 'cm-primary', () => {
        if (!node.isConnected) return;
        const fresh = state();
        if (stats(id, fresh).owned) { finishPurchase(onDone); return; }
        if (fresh.balance < work.price) { recharge(); return; }
        fresh.balance -= work.price;
        fresh.works[id].owned = true;
        save(fresh); notify(id);
        finishPurchase(onDone); toast('《' + work.title + '》已解锁');
      });
      node.replaceChildren(head, summary, status, action, el('p', 'cm-footnote', '本机模拟购买，不涉及真实支付。'));
    }
    function recharge() {
      let amount = 12;
      const head = el('div', 'cm-work-summary');
      head.append(el('span', 'cm-work-type', '模拟钱包'), el('h3', 'cm-work-title', '充值金马尼'), el('p', 'cm-note', '当前余额 ' + stats(id).balance + ' 金马尼'));
      const choices = el('div', 'cm-amounts');
      choices.setAttribute('role', 'group'); choices.setAttribute('aria-label', '选择充值金额');
      for (const n of [12, 30, 68]) {
        const option = button(n + ' 金马尼', 'cm-amount', () => {
          amount = n;
          [...choices.children].forEach(x => x.setAttribute('aria-pressed', String(x === option)));
        });
        option.setAttribute('aria-pressed', String(n === amount)); choices.append(option);
      }
      const commit = button('确认模拟充值', 'cm-primary', () => {
        if (!commit.isConnected || commit.disabled) return;
        commit.disabled = true;
        const s = state(); s.balance += amount; save(s); notify(id);
        order('模拟充值 ' + amount + ' 金马尼已到账，请确认买断。');
      });
      const back = button('返回购买', 'cm-text-button', () => order());
      node.replaceChildren(head, choices, commit, back, el('p', 'cm-footnote', '充值后返回本作品订单，由你确认买断。'));
    }
    order(); showSheet('作品购买', node);
  }
  const stamp = () => new Date().toLocaleString('zh-CN', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
  function comments(id) {
    if (!ids.includes(id)) return;
    const work = works[id];
    const pane = el('section', 'cm-pane cm-comments');
    const label = el('p', 'cm-comments-caption');
    const list = el('ul', 'cm-comment-list'); list.setAttribute('aria-label', '短评列表');
    function render() {
      label.textContent = work.title + ' · ' + stats(id).comments + ' 条短评';
      list.replaceChildren();
      const rows = state().works[id].comments.map(x => ['我', x.text, x.time]);
      rows.push(...work.samples.map(([a, b]) => [a, b, '示例短评']));
      for (const [name, text, time] of rows) {
        const row = el('li', 'cm-comment');
        const byline = el('div', 'cm-byline');
        byline.append(el('strong', '', name), el('small', '', time));
        row.append(byline, el('p', 'cm-comment-text', text)); list.append(row);
      }
    }
    const form = el('form', 'cm-compose');
    const field = el('textarea', 'cm-input'); field.rows = 2; field.maxLength = 200; field.placeholder = '写下你的短评…'; field.setAttribute('aria-label', '写短评');
    const tools = el('div', 'cm-compose-tools');
    const hint = el('span', 'cm-note', '仅本机可见 · 200 字以内'); hint.setAttribute('role', 'status');
    const submit = el('button', 'cm-submit', '发表'); submit.type = 'submit'; submit.disabled = true;
    field.addEventListener('input', () => { submit.disabled = !field.value.trim(); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const text = field.value.trim().slice(0, 200); if (!text) return;
      const s = state(); s.works[id].comments.unshift({ text, time: stamp() }); save(s);
      field.value = ''; field.blur(); submit.disabled = true;
      render(); list.scrollTop = 0; hint.textContent = '已发表，仅本机可见'; notify(id); toast('短评已保存到本机');
    });
    tools.append(hint, submit); form.append(field, tools); render(); pane.append(label, list, form);
    showSheet('作品评论', pane);
  }
  function weekly() {
    const start = weekStart(), s = state();
    if (s.weekly?.start === start && ids.every(id => Number.isFinite(s.weekly.rows?.[id]?.score))) return s.weekly;
    const rows = {};
    for (const id of ids) { const x = stats(id, s); rows[id] = { score: x.score, reservations: x.reservations }; }
    s.weekly = { start, rows }; save(s); return s.weekly;
  }
  const rankViews = new Map();
  function rank(container) {
    if (typeof container === 'string') container = document.querySelector(container);
    if (!container) return;
    const old = rankViews.get(container);
    const view = { mode: old?.mode || 'score', week: null };
    const pane = el('section', 'cm-ranking');
    const heading = el('div', 'cm-rank-header'); heading.append(el('h2', '', '剧场周榜'));
    const controls = el('div', 'cm-rank-tabs'); controls.setAttribute('role', 'group'); controls.setAttribute('aria-label', '榜单类型');
    const list = el('ol', 'cm-rank-list');
    const meta = el('p', 'cm-rank-meta');
    const rule = el('p', 'cm-rank-rule');
    const tabs = {};
    for (const [type, name] of [['score', '好评榜'], ['reservations', '预约榜']]) {
      tabs[type] = button(name, 'cm-rank-tab', () => { view.mode = type; view.render(); });
      controls.append(tabs[type]);
    }
    view.render = () => {
      const data = weekly(); view.week = data.start;
      meta.textContent = dateLabel(data.start) + ' — ' + dateLabel(data.start + 6 * 24 * hour) + ' · 示例数据';
      const score = view.mode === 'score';
      rule.textContent = score ? '好评分 = 点赞数 + 收藏数 × 2，每周一零点更新。' : '按预约人数排序，每周一零点更新。';
      for (const [type, b] of Object.entries(tabs)) b.setAttribute('aria-pressed', String(type === view.mode));
      list.replaceChildren();
      const order = ids.slice().sort((a,b) => data.rows[b][view.mode] - data.rows[a][view.mode]);
      order.forEach((id, i) => {
        const w = works[id], item = el('li', 'cm-rank-item cm-rank-' + (i + 1));
        const b = button('', 'cm-rank-link', () => { window.Theater.closeSheet(); window.Theater.openWork(id); });
        b.dataset.work = id; b.setAttribute('aria-label', '查看' + w.title);
        const number = el('span', 'cm-position', String(i + 1).padStart(2, '0')); number.setAttribute('aria-hidden', 'true');
        const cover = el('span', 'cm-rank-cover cm-cover-' + id); cover.setAttribute('aria-hidden', 'true');
        const name = el('span', 'cm-rank-name'); name.append(el('strong', '', w.title), el('small', '', w.type + ' · ' + w.genre));
        const metric = el('span', 'cm-metric'); metric.append(el('strong', '', fmt(data.rows[id][view.mode])), el('small', '', score ? '好评分' : '人预约'));
        b.append(number, cover, name, metric); item.append(b); list.append(item);
      });
    };
    pane.append(heading, meta, controls, list, rule); container.replaceChildren(pane);
    rankViews.set(container, view); view.render();
  }
  function refreshVisibleWeeks() {
    for (const [container, view] of rankViews) {
      if (!container.isConnected || !container.querySelector('.cm-ranking')) rankViews.delete(container);
      else if (view.week !== weekStart()) view.render();
    }
  }
  function rollover() {
    const at = weekStart() + weekMs;
    setTimeout(() => { refreshVisibleWeeks(); rollover(); }, Math.max(100, at - Date.now() + 100));
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshVisibleWeeks(); });
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) { if (!e.newValue) memory = {}; ids.forEach(notify); refreshVisibleWeeks(); } });
  rollover();
  window.Community = { isOwned: id => !!stats(id)?.owned, buy, comments, rank, like: id => toggle(id, 'liked'), collect: id => toggle(id, 'collected'), stats };
})();
