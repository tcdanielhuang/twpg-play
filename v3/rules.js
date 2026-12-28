/* V3 規則（Gameplay）。不碰 DOM、localStorage、Math.random；Node 和瀏覽器都能載入。介面見 docs/team/PLAN.md。
   S 只放 JSON 值。真相、機率、好感與精力的數值只存在 S，不會出現在 view(S)。 */
(function (root) {
  const D = root.V3D || (typeof require === 'function' ? require('./data.js') : null);
  const M = ['ren', 'gm', 'arch', 'trust'], MAX = {ren: 100, gm: 90, arch: 100, trust: 100}, P = ['ceo', 'sales', 'eng', 'design'];
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k), cp = o => { if (o === null || typeof o !== 'object') return o; if (Array.isArray(o)) return o.map(cp); const r = {}; for (const k in o) if (o[k] !== undefined) r[k] = cp(o[k]); return r };   /* 只複製純資料；比 JSON 來回快，view 會一直呼叫 */

  /* DC＝疊上事件鏈那一層的資料。X(S)：這一局有開就用 DC */
  const DC = (() => { const o = Object.create(D), H = D.chain, c = {}; for (const id in Object.assign({}, D.cards, H.cards)) c[id] = Object.assign({}, D.cards[id], H.cards[id]); o.cards = c; o.events = H.events; o.enter = H.enter; o.links = H.links; o.rel0 = Object.assign({}, D.rel0, {cs: 50}); return o })(), TD = (() => { const o = Object.create(D); o.cards = Object.assign({}, D.cards); for (const id in D.tut.from) o.cards[id] = Object.assign({}, D.cards[id], {from: D.tut.from[id], need: [D.tut.from[id]]}); return o })(), X = S => S.ch ? DC : S.tut ? TD : D, team = S => S.ch || S.tut ? D.chain.who : P;   /* TD：教學局 */

  const rnd = S => {   /* mulberry32，狀態在 S.rng */
    S.rng = (S.rng + 0x6D2B79F5) >>> 0; let t = S.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ── 查詢 ── */
  const linkOf = (S, id) => (S.link || {})[id] || [], linkSp = (S, id) => linkOf(S, id).reduce((a, x) => a + x.sp, 0) + (S.ch ? modSp(S, id) + archSp(S, id) : 0);
  /* B14：開這一輪時的架構健康（S.prev，整輪固定），越差 Story 卡越貴 */
  const archSp = (S, id) => { const T = D.chain.archTax; if (!T || !DC.cards[id].value || !S.prev) return 0; let n = 0; T.at.forEach((a, i) => { if (S.prev.arch < a) n = T.sp[i] }); return n };
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const est = (S, id) => X(S).cards[id].est.map(n => Math.max(1, n + linkSp(S, id)));   /* 沒 Refine 看到的範圍 */
  const fxOf = (S, id, f) => { if (!S.rl || X(S).cards[id].value || !f.ren) return f; const o = cp(f); delete o.ren; return o };   /* 只有 Story 會影響客戶續約 */
  const base = (S, id) => { const c = X(S).cards[id]; return {sp: Math.max(1, c.sp + linkSp(S, id)), fx: fxOf(S, id, c.fx), tax: c.tax, cap: c.cap || 0} };
  const spOf = (S, id, d) => { if (S.cards[id].wrap) return S.cards[id].wrap; const c = X(S).cards[id], e = c.est; return Math.max(1, clamp((c.truths[S.cards[id].t].sp || c.sp) + d, e[0], e[1]) + linkSp(S, id) - (S.cards[id].redo ? D.redo : 0)) };   /* 停過的卡重做時，已經做的部分不用再付 */
  /* B16：還沒查的卡，查完最多可能變幾點；看的是所有可能，不洩漏這張實際是哪一種 */
  const spCheck = (S, id) => { const c = S.cards[id], d = X(S).cards[id]; if (c.known || c.pbr || c.wrap || !['open', 'in'].includes(c.st)) return null; const n = Math.max(...d.truths.map(t => Math.max(1, clamp(t.sp || d.sp, d.est[0], d.est[1]) + linkSp(S, id) - (c.redo ? D.redo : 0)))); return n > shown(S, id).sp ? n : null };
  const noUse = (S, t, f) => { if (!S.rl || !t.flop) return f; const o = {}; for (const k in f) if (f[k] < 0) o[k] = f[k]; return o };   /* B16：沒什麼人用，就沒有好處，只剩壞處 */
  const real = (S, id) => { const o = Object.assign(base(S, id), X(S).cards[id].truths[S.cards[id].t], {sp: spOf(S, id, S.cards[id].d)}); o.fx = noUse(S, o, fxOf(S, id, o.fx)); return o };
  /* 畫面上的內容：查清楚→效果是真的；Refine 過→點數是真的。兩件事分開 */
  const rangeOf = (S, id) => { const d = X(S).cards[id], L = d.truths.map(t => noUse(S, t, fxOf(S, id, t.fx || d.fx || {}))), R = {}; for (const f of L) for (const k in f) R[k] = 1; for (const k in R) R[k] = [Math.min(...L.map(f => f[k] || 0)), Math.max(...L.map(f => f[k] || 0))]; return R };   /* B14b 試玩 2：卡面寫範圍，結果有隨機 */
  const shown = (S, id) => { const c = S.cards[id], r = c.known ? real(S, id) : base(S, id); r.sp = c.wrap || c.pbr ? spOf(S, id, c.d) : c.known ? spOf(S, id, 0) : base(S, id).sp; return r };
  const estOf = (S, id) => { const c = S.cards[id], e = est(S, id); if (c.pbr || c.wrap) return null; const n = spOf(S, id, 0); return c.known ? [clamp(n - 1, e[0], e[1]), clamp(n + 1, e[0], e[1])] : e };
  const GAP = {client: 'user', data: 'data', legal: 'legal', tech: 'spike'}, gapk = id => GAP[DC.cards[id].gapt], badOf = (S, id) => S.cards[id].known ? X(S).cards[id].bad[S.cards[id].t] : null;
  const ids = (S, st) => Object.keys(S.cards).filter(k => S.cards[k].st === st);
  const isSt = (S, id, st) => typeof id === 'string' && has(S.cards, id) && S.cards[id].st === st;
  const any = (S, list) => list.some(k => isSt(S, k, 'done'));
  const lvOf = (S, n) => n > D.energy.burn ? 'burn' : n > D.energy.tired ? 'tired' : D.energy.great.on && !S.tut && n <= D.energy.great.at ? 'great' : 'ok', level = S => lvOf(S, S.fat), weary = S => S.fat > D.energy.tired,
    rested = S => { const E = D.energy, l = level(S), n = Math.max(0, S.fat - E.rest); return l === 'burn' ? clamp(n, E.tired + 1, E.burn) : l === 'tired' ? Math.min(n, E.tired) : n }, costOf = (S, id) => D.meet[id].cost + (D.bg[S.pick.bg][id] || 0);
  /* 炸過的卡（c.burst）只結算出包那一次：之後真相照樣揭曉、沒人用照樣不算上線，但負的效果不再扣，狀態也不會是「有人在用」 */
  const flopOf = (S, id) => !!real(S, id).flop, works = (S, id) => isSt(S, id, 'done') && !!X(S).cards[id].value && !S.cards[id].wait && !real(S, id).flop;   /* 炸過的也照規格：沒人用就不算上線 */
  /* 等結果的先算進期中檢查；炸了但還在線上的照算（TC 12/24，burstOf 標出來），Rollback 下線的、已經查出沒人用的不算 */
  const waits = S => ids(S, 'done').filter(k => X(S).cards[k].value && S.cards[k].wait && !(S.cards[k].known && flopOf(S, k))), up = S => ids(S, 'done').filter(k => works(S, k)).concat(waits(S)), flow = S => up(S).length, burstOf = S => up(S).filter(k => S.cards[k].burst || S.cards[k].blown);   /* 上線幾項：只有這一份。等結果的也算，確定沒人用才拿掉 */
  const lockOf = (S, id) => X(S).cards[id].oneway && !S.cards[id].pbr ? 'pbr' : null;
  function lockWhy(S) { return !S.rl && !S.bet && ids(S, 'in').some(k => !S.cards[k].redo) ? 'need-bet' : null }   /* 停過的卡再排進來就是決定要做，不用押注 */

  const debtNow = S => S.capDebt - (S.capLock || 0);   /* 這一輪容量裡，技術債占的（其餘是舊客製鎖住的） */
  /* ── 技術債：每筆有來源。占用在每輪開始時算好（S.capDebt），這一輪新增的下一輪才占 ── */
  const debtAll = S => S.debt.reduce((a, x) => a + x.n, 0), debtUse = S => Math.min(D.debt.max, debtAll(S) + (S.ch ? lockN(S) : 0));
  /* B16 技術債 A（TC 12/26）：超點、或沒測完就上，加 1（兩樣都有也只加 1）；延後補測完再上的不加。還沒做之前不知道，所以是 0；Release 上決定前寫的是「現在上會欠幾點」 */
  const oweOf = (S, q) => S.cards[q.card].owe || q.qa === 'untested' ? 1 : 0;
  const debtOf = (S, id) => S.rl ? (q => q ? oweOf(S, q) : 0)((S.phase === 'release' || S.phase === 'review') && (S.rq || []).find(q => q.card === id && !q.how && !q.miss.length && !q.block)) : S.cards[id].wrap ? S.cards[id].owe || 0 : Math.max(0, X(S).cards[id].debt - (debtCut(S, id) ? 1 : 0)), debtCut = (S, id) => id !== D.debt.cut && X(S).cards[id].debt && isSt(S, D.debt.cut, 'done') ? D.debt.cut : null;
  const payable = S => S.debt.filter(x => x.src !== 'prompt' || isSt(S, 'B10', 'done')), payCost = x => Math.min(D.debt.pay, x.n + 1), locked = (S, x) => S.payN && has(S.payN, x.src) ? {src: x.src, n: S.payN[x.src]} : x, dsrc = id => typeof id === 'string' && id.slice(0, 2) === 'D-' ? id.slice(2) : null;
  function owe(S, src, n, ev) { if (!n) return; const x = S.debt.find(x => x.src === src); if (x) x.n += n; else S.debt.push({src, n}); ev.push({t: 'debt', src, n}) }
  function pay(S, src, n, ev) { const x = S.debt.find(x => x.src === src) || S.debt[0]; if (!x || !n) return; n = Math.min(n, x.n); x.n -= n; S.debt = S.debt.filter(x => x.n); ev.push({t: 'debt', src: x.src, n: -n}) }

  /* 產能：10 − 債 − 損失 ＋ 多出來的。room＝這一輪能用的；left＝還能排的。損失加起來也會留 D.cap.min 點 */
  function caps(S) {
    const gain = [], lost = []; if (S.under) gain.push({why: 'under', n: S.under, who: null}); if (S.help) gain.push({why: 'help', n: 1, who: S.help}); if (S.calmG) gain.push({why: 'calm', n: S.calmG, who: null});   /* B14f：上一輪照口風處理掉，不用救火 */
    let spared = 0, evLost = 0, room = D.cap.all - S.capDebt + gain.reduce((a, x) => a + x.n, 0);
    for (const [why, n, who] of [['over', S.owe, null], ['event', S.evSp, null], ['cut', S.cut ? 1 : 0, S.cut], ['spike', S.met.includes('spike') ? D.meet.spike.sp : 0, null]]) { const k = Math.max(0, Math.min(n, room - D.cap.min)); if (why === 'event') evLost = k; if (k > 0) { lost.push({why, n: k, who}); room -= k } spared += n - Math.max(0, k) }   /* 超支排最前面：債最多占 6，所以一定扣得到、看得到 */
    lost.sort((a, b) => b.n - a.n);
    const used = ids(S, 'in').reduce((a, k) => a + shown(S, k).sp, 0) + S.debt.reduce((a, x) => a + (S.pay.includes(x.src) ? payCost(locked(S, x)) : 0), 0);
    return {all: D.cap.all, custom: S.capDebt, ate: {n: (S.ateWas || {n: S.evSp}).n, saved: (S.ateWas || {saved: 0}).saved, lost: evLost}, lost, gain, spared, room, used, left: S.plan.length ? Math.max(0, room - used) : room - used};   /* 定案後接的插單可能超過，差的已經算進下一輪 */
  }

  /* ── 改變狀態 ── */
  /* how＝{kind, from, opt}：這個變化是哪一輪哪個決定造成的，給 #OKR 和回顧用。只有新規則（S.rl）會帶 */
  function fx(S, f, ev, src, how) {
    const d = {};
    for (const k of M) if (f && f[k]) { const b = S.m[k]; S.m[k] = Math.max(0, Math.min(MAX[k], b + f[k])); if (S.m[k] !== b) d[k] = S.m[k] - b }
    if (Object.keys(d).length) ev.push(Object.assign({t: 'fx', src, fx: d}, how && S.rl ? how : {}));
  }
  function rel(S, r) { for (const id in (r || {})) { const b = S.rel[id]; S.rel[id] = Math.max(0, Math.min(100, b + r[id])); S.relD[id] = (S.relD[id] || 0) + S.rel[id] - b } }
  const half = (f, yes) => { const o = {}; for (const k in (f || {})) o[k] = yes && f[k] < 0 ? Math.ceil(f[k] / 2) : f[k]; return o };
  const optOf = (S, o) => {
    const w = o.with && any(S, o.with.cards) ? o.with : o; const f = half(w.fx, o.cut && any(S, o.cut));
    if (w.sp && S.sprint === 6) { f.ren = (f.ren || 0) + D.lastSp * w.sp; return {fx: f, sp: 0, free: 0, late: w.sp, debt: o.debt || 0} }   /* 季末沒有下一輪可以吃，改成這一輪答應客戶的東西晚到，傷續約率 */
    return {fx: f, sp: w.sp || 0, free: w.free || 0, late: 0, debt: o.debt || 0};
  };
  function enter(S) { for (const id of X(S).enter[S.sprint] || []) if (has(S.cards, id) && (!S.ch || S.cards[id].st === 'later')) { S.cards[id].st = 'open'; S.cards[id].sp = S.sprint } }

  function fresh(seed, pick) {
    pick = pick || {};
    const bg = has(D.bg, pick.bg) ? pick.bg : 'general', tie = ['design', 'eng', 'sales'].includes(pick.tie) ? pick.tie : 'design';
    const tut = pick.mode === 'tut', S = {v: 1, tut, seed: seed >>> 0, rng: seed >>> 0, pick: {bg, tie}, phase: 'intro', act: 0, sprint: 1, m: cp(D.start), prev: cp(D.start), rel: cp(D.rel0), relD: {},
      fat: 0, dull: 0, debt: [{src: 'prompt', n: D.debt.prompt}], capDebt: D.debt.prompt, pay: [], paid: [], owe: 0, evSp: 0, under: 0, help: null, cut: null, nx: {over: 0, under: 0, help: null, cut: null}, evNext: 0, idle: 0, asker: null, push: null,
      cards: {}, met: [], bet: null, plan: [], aligns: [], ev: null, seenEv: [], res: null, gate: null, promise: {kept: [], broken: []}, log: [], gates: {}, end: null, link: {}, omen: null, calm: null, force: null, hist: [], hist0: []};
    S.rel[tie] += D.tie;
    for (const id in D.cards) S.cards[id] = {st: 'later', t: Math.floor(rnd(S) * D.cards[id].truths.length), known: 0, pbr: 0, sp: 0, over: 0, under: 0, redo: 0, d: [-1, 0, 0, 1][Math.floor(rnd(S) * 4)], skips: 0, due: 0, vow: 0, shut: 0, failed: 0};
    if (tut) { S.debt = []; S.capDebt = 0; S.rel.cs = 50; S.phase = 'prep'; for (const id in S.cards) if (has(D.tut.cards, id)) { S.cards[id].t = D.tut.cards[id]; S.cards[id].d = 0 } else delete S.cards[id] }
    if (D.release.on) { S.rl = 1; S.later = []; S.evs = null; S.br = []; S.news = [] }
    if (S.rl && D.chain.on && !tut) { for (const id in DC.cards) if (!has(S.cards, id)) S.cards[id] = {st: 'later', t: Math.floor(rnd(S) * DC.cards[id].truths.length), known: 0, pbr: 0, sp: 0, over: 0, under: 0, redo: 0, d: [-1, 0, 0, 1][Math.floor(rnd(S) * 4)], skips: 0, due: 0, vow: 0, shut: 0, failed: 0}; startCh(S) }   /* 開局就定下來，玩到一半改開關不影響這一局 */
    S.cap0 = S.capDebt; enter(S); return S;
  }

  function nextSprint(S, ev) {
    for (const id of ids(S, 'held')) S.cards[id].st = 'open'; if (S.rl) S.evs = null;
    S.sprint++; if (S.rl) S.payN = null; if (S.ch) S.settled = 0; S.phase = 'prep'; S.prev = cp(S.m); S.met = []; S.plan = []; S.aligns = []; S.pay = []; S.paid = []; S.bet = S.ev = S.res = S.gate = S.push = null; if (S.rl) S.rq = [];
    if (S.ch && S.awayTill === S.sprint) { S.evNext += D.chain.away; if (S.ate) S.ate.n += D.chain.away }   /* 請假的第二輪 */ S.ateWas = S.ate || null; S.ate = null;
    S.capDebt = debtUse(S); S.capLock = S.ch ? S.capDebt - Math.min(S.capDebt, debtAll(S)) : 0; S.owe = S.nx.over; S.under = S.nx.under; S.help = S.nx.help; S.cut = S.nx.cut; S.nx = {over: 0, under: 0, help: null, cut: null}; S.evSp = S.evNext; S.evNext = 0; S.calmG = S.calmN || 0; S.calmN = 0;
    S.fat = rested(S); S.carry = S.fat > 0 ? 1 : 0; S.dull = weary(S) ? 1 : 0;   /* 累了，下一輪開工就好；快爆了，下一輪還會累，聽不進口風 */
    ev.push({t: 'sprint', n: S.sprint}); enter(S);
    if (S.rl) { S.boomQ = []; lateOpen(S, ev, S.boomQ) }   /* B13 A6：上一輪的結果在這一輪開會一開始就揭曉、指標就變；出包的事件留到 Daily 演。拿掉保底後不再有開局偷扣（A2／A3） */
    for (const id of ids(S, 'stopped')) { S.cards[id].st = 'open'; S.cards[id].redo = S.cards[id].failed ? 0 : 1; S.cards[id].failed = 0 }   /* 停損＝先停下來：真相已知，這一輪可以重新考慮 */
    link(S, ev); if (S.ch) sprintCh(S, ev); else brew(S);
  }

  /* ── 決策紀錄：每個 Sprint 一筆，做到哪寫到哪。舊存檔沒有就從這一輪開始記 ── */
  function note(S) { const H = S.hist = S.hist || []; let h = H.find(x => x.sprint === S.sprint); if (!h) H.push(h = {sprint: S.sprint, meets: [], plan: null, pay: [], push: null, bet: null, event: null, calm: null, debt: null}); return h }

  /* 卡片互相影響：下一輪起生效，真相不變，只改成本或補上缺口 */
  function link(S, ev) {
    S.link = {};
    for (const L of X(S).links) {
      const on = L.opt == null ? isSt(S, L.from, 'done') : (S.hist || []).some(h => (h.events || [h.event]).some(e => e && e.id === L.from && e.opt === L.opt)), c = S.cards[L.to]; if (!on || c.st === 'done') continue;
      (S.link[L.to] = S.link[L.to] || []).push({from: L.from, sp: L.sp}); if (L.know && !c.known) { c.known = 1; if (c.st !== 'later') ev.push({t: 'truth', card: L.to, truth: truthId(S, L.to)}) }
    }
  }

  /* 事件是玩家哪個決定造成的。只看做過的、或有機會卻沒做的；找不到就是 null */
  function causeOf(S, id) {
    for (const c of X(S).events[id].cause || []) {
      if (c.no && any(S, c.no)) continue;
      const did = k => isSt(S, k, 'done') && S.cards[k].at && S.cards[k].at < S.sprint;
      if (c.did) { const k = c.did.find(k => did(k) && (c.truth == null || S.cards[k].t === c.truth)); if (k) return {kind: 'did', id: k, sprint: S.cards[k].at} }
      else if (c.works) { const k = Object.keys(S.cards).find(k => works(S, k) && S.cards[k].at && S.sprint - S.cards[k].at >= c.works); if (k) return {kind: 'did', id: k, sprint: S.cards[k].at} }
      else if (S.sprint >= c.from && !any(S, c.skip)) { const h = (S.hist || []).filter(h => h.sprint < S.sprint && h.plan && !h.plan.some(p => c.skip.includes(p.card))).pop(); if (h) return {kind: 'skip', id: c.skip[0], sprint: h.sprint} }
    }
    return null;
  }
  const can = (S, id) => { const e = X(S).events[id]; return S.sprint >= e.from && (!e.req || any(S, e.req)) && (!e.reqArch || S.m.arch >= e.reqArch) && (!e.reqWorks || !!causeOf(S, id)) };
  /* 醞釀：最多一件，只挑還沒發生過、有原因、而且這一輪真的處理得掉的 */
  function brew(S) {
    S.omen = S.calm = null; if (rnd(S) >= D.brewP) return;
    const L = Object.keys(X(S).events).filter(id => { const b = X(S).events[id].brew; return b && !S.seenEv.includes(id) && can(S, id) && !any(S, b.unless) && (b.meet.length || b.put.some(k => isSt(S, k, 'open'))) && causeOf(S, id) });
    if (L.length) S.omen = L[Math.floor(rnd(S) * L.length)];
  }

  /* Daily：依狀態加權抽一個事件 */
  function draw(S, ev, second) {
    const E = X(S).events, lines = D.release.line, last = S.seenEv[S.seenEv.length - 1], om = S.force || second ? null : S.omen; let only = second ? null : S.force || (S.tut ? D.tut.event : null); if (!second) S.force = null;   /* force：QA 指定的事件，用一次就清掉 */
    if (om) { const b = E[om].brew; if (b && (b.meet.some(m => S.met.includes(m)) || S.plan.some(p => b.put.includes(p.id)))) { S.calm = om; note(S).calm = om; ev.push({t: 'calm', id: om}); fx(S, D.calm.fx, ev, om) } else only = om }   /* 聽懂口風、處理了 → 不發生；沒處理 → 一定發生 */
    const pool = only ? [only] : Object.keys(E).filter(id => id !== last && id !== S.calm && can(S, id) && !(second && lines[id] && lines[last]));
    const w = id => {
      const e = E[id], u = e.up || {}, hit = (u.arch && S.m.arch < u.arch) || (u.cards && any(S, u.cards)) || (u.nosync && !S.met.includes('sync'));
      return e.w * (S.seenEv.includes(id) ? .4 : 1) + (hit ? u.n : 0);
    };
    let r = rnd(S) * pool.reduce((a, k) => a + w(k), 0), id = pool[0]; for (const k of pool) { id = k; if ((r -= w(k)) < 0) break }
    const e = E[id], sum = {}, add = f => { for (const k in (f || {})) sum[k] = (sum[k] || 0) + f[k] };
    add(e.fx); const eat = om && only === om ? D.ignored.sp : 0, late = eat && S.sprint === 6; if (eat) { add(D.ignored.fx); if (late) add({ren: D.lastSp * eat}) } if (e.no && !any(S, e.no.cards)) add(e.no.fx); if (e.has && any(S, e.has.cards)) add(e.has.fx);
    S.ev = {id, fx: half(sum, e.cut && any(S, e.cut)), cause: causeOf(S, id), eat: late ? 0 : eat}; S.evNext = S.ev.eat; if (S.ev.eat) ev.push({t: 'sp', n: S.ev.eat}); S.seenEv.push(id); note(S).event = {id, opt: null, cause: S.ev.cause}; ev.push({t: 'event', id}); fx(S, S.ev.fx, ev, id, {kind: 'event', from: S.ev.cause ? {sprint: S.ev.cause.sprint, step: 'plan', card: S.ev.cause.id, how: S.ev.cause.kind} : {sprint: S.sprint, step: 'market', event: id}});
  }

  /* Review：沒押注的卡直接揭曉；押注的卡先只給訊號，成立就問停不停 */
  function review(S, ev) {
    S.phase = 'review'; S.res = {cards: [], ask: null, sig: 0, pays: [], blocked: {}};
    for (const src of S.paid) { const x = S.debt.find(x => x.src === src); if (x) { S.res.pays.push({id: 'D-' + src, n: x.n}); pay(S, src, x.n, ev) } }
    for (const p of S.plan) if (p.id !== (S.bet || {}).card) ship(S, p.id, ev);
    if (S.bet) {
      const c = S.bet.card; S.res.sig = X(S).cards[c].sig[S.cards[c].t][S.bet.stop]; ev.push({t: 'signal', card: c, on: !!S.res.sig});
      if (S.res.sig) { S.res.ask = c; return } ship(S, c, ev);
    }
    settle(S, ev);
  }
  /* ── 主管對齊 ── */
  /* 要談的人。Release Huddle 打開時：Story 要需求方和反對方，Task 只有反對方 */
  const needOf = (S, id) => { const c = X(S).cards[id]; return S.ch ? (c.value ? [{who: c.from, role: 'ask', soft: false}] : []).concat(c.oppose ? [{who: c.oppose, role: 'oppose', soft: !!c.soft}] : []) : !S.rl ? c.need.map(who => ({who, role: null})) : (c.value ? [{who: c.from, role: 'ask'}] : []).concat(c.oppose ? [{who: c.oppose, role: 'oppose'}] : []) };
  const aligned = (S, id, who) => (S.cards[id].talk || []).includes(who) || (S.aligns || []).some(a => a.card === id && a.who === who) || !!S.ch && agreed(S, id, who), unaligned = (S, id) => D.align.on ? needOf(S, id).map(n => n.who).filter(w => !aligned(S, id, w)) : [];
  /* 沒對齊：做完了也上不了線。結果不好的直接失敗、整張重來；其他打回票，下一輪補做 */
  function reject(S, id, miss, ev) {
    const c = S.cards[id], how = X(S).cards[id].bad[c.t] ? 'failed' : 'rejected'; c.st = 'stopped'; c.known = c.pbr = 1; c.failed = how === 'failed' ? 1 : 0; c.over = c.under = 0;
    S.res.cards.push(id); S.res.blocked[id] = {how, who: miss}; const h = note(S); (h.unaligned = h.unaligned || []).push({card: id, how, who: miss.slice()});
    ev.push({t: 'unaligned', card: id, how, who: miss.slice(), truth: truthId(S, id)}); fx(S, how === 'failed' ? D.align.fail : D.align.reject, ev, 'align'); for (const w of miss) rel(S, {[w]: D.align.rel});
  }
  function ship(S, id, ev) {
    const miss = unaligned(S, id); if (miss.length) return reject(S, id, miss, ev);
    const c = S.cards[id], r = real(S, id), gap = r.sp - S.plan.find(p => p.id === id).sp, n = debtOf(S, id) + (gap > 0 ? 1 : 0);   /* 沒拆清楚就做大了：超出的下一輪先扣，再多 1 點債 */
    c.over = Math.max(0, gap); c.under = Math.max(0, -gap); c.owed = n; c.st = 'done'; c.known = 1; c.at = S.sprint; S.nx.over += c.over; S.nx.under += c.under; S.res.cards.push(id);
    ev.push({t: 'ship', card: id, truth: truthId(S, id)}); fx(S, r.fx, ev, id); if (c.over) ev.push({t: 'over', card: id, n: c.over}); if (c.under) ev.push({t: 'under', card: id, n: c.under});
    owe(S, id, n, ev); if (r.cap) pay(S, 'prompt', r.cap, ev); rel(S, {[X(S).cards[id].from]: D.doneRel});
  }
  /* ── Release Huddle（S.rl）：做完 → 林主管報狀況 → 逐張決定 → 下一輪 Daily 揭曉 ──
     技術債、超支、提早做完只在第一次做完時算；延後、打回、下線後再上線都不再算一次，也不再抽 bug。
     默契加分整局一次。維護成本只在上線期間收。S.later＝還沒回來的後果，src 記是哪一輪哪個決定。 */
  const lastOne = S => S.tut || S.sprint === V3.last, finale = S => !S.tut && S.sprint === V3.last, back = (S, miss) => miss.length > 0 && (!!S.ch || !finale(S));   /* back：沒談過該談的人，會被打回。B14i：最後一輪也一樣（TC 12/23） */
  /* 最後一輪一定上線，炸不炸看健康度。只用公開的東西算：技術債、Eval、這一季炸過幾次、少談幾位。hit＝炸到哪個指標 */
  function health(S, miss) {
    const F = D.release.finale, debt = debtAll(S) + (finale(S) ? S.plan.reduce((a, p) => a + (isSt(S, p.id, 'done') || S.ch && unaligned(S, p.id).some(w => needOf(S, p.id).some(n => n.who === w && !n.soft)) ? 0 : debtOf(S, p.id)), 0) : 0), noEval = !isSt(S, D.release.bug.by, 'done'), booms = (S.hist || []).reduce((a, h) => a + (h.release || []).filter(q => q.boom).length, 0), d = F.debt * debt, o = (noEval ? F.noEval : 0) + F.boom * booms + F.miss * (miss || 0), n = clamp(F.base + d + o, F.min, F.max);
    return {n, lv: n < F.lv[0] ? 'good' : n < F.lv[1] ? 'ok' : 'bad', hit: d > o ? 'gm' : 'ren', debt, noEval, booms, soft: isSt(S, F.soft, 'done')};
  }
  const rvFirst = S => !!(S.ch || S.rl && S.tut);   /* 先 Review 再 Release：正式局和教學局都一樣 */
  function finish(S, ev) {
    const B = D.release; S.res = {cards: [], ask: null, sig: 0, pays: [], blocked: {}, how: {}}; S.rq = []; let n = 0, eased = 0;
    for (const src of S.paid) { const x = S.debt.find(x => x.src === src); if (x) { const k = Math.min(x.n, locked(S, x).n); S.res.pays.push({id: 'D-' + src, n: k}); pay(S, src, k, ev) } }
    for (const p of S.plan) {
      const id = p.id, c = S.cards[id], d = X(S).cards[id], first = !c.wrap;
      if (first) {
        const g0 = spOf(S, id, c.d) - p.sp; c.eased = S.ch ? Math.min(S.buf, Math.max(0, g0)) : 0; if (c.eased) S.buf -= c.eased; eased += c.eased;   /* 留的緩衝先抵做超過的，抵掉的不進下一輪、也不多欠債 */
        const gap = g0 - c.eased, k = (S.rl ? 0 : debtOf(S, id)) + (gap > 0 ? 1 : 0); c.over = Math.max(0, gap); c.under = Math.max(0, -gap); c.owed = 0; if (!S.rl) S.nx.over += c.over; S.nx.under += c.under;   /* B16：超點只加技術債，不再另外扣下一輪 */
        if (c.over) ev.push({t: 'over', card: id, n: c.over}); if (c.under) ev.push({t: 'under', card: id, n: c.under}); c.owe = k;   /* 這張卡會欠的債先記著，真的上線或做完才算 */
      } else c.over = c.under = c.owed = c.eased = 0;
      const miss = needOf(S, id).filter(x => !x.soft && unaligned(S, id).includes(x.who));
      if (!d.value && !miss.length) { c.wrap = 0; c.by = {sprint: S.sprint, step: 'plan', card: id, how: 'done'}; done(S, id, ev); land(S, id, ev); continue }   /* Task：做完就算，不用討論 */
      let why = null, pcOf = 0;
      if (first) { const pc = Math.max(B.bug.min, B.bug.base - (c.pbr ? B.bug.refine : 0) - (c.known && !miss.length ? B.bug.checked : 0) - (isSt(S, B.bug.by, 'done') ? B.bug.eval : 0) + (S.ch && S.flags.bugup ? D.chain.bugup : 0) + (S.ch && D.chain.archTax && S.prev && S.prev.arch < D.chain.archTax.at[D.chain.archTax.at.length - 1] ? D.chain.archTax.bug : 0)); pcOf = S.tut ? 100 : pc; c.bug = d.value && (rnd(S) * 100 < pc || S.tut) && !(S.tut && c.known && !miss.length) ? 1 : 0;   /* 教學：查過、談好的一定沒 bug */ n++; why = c.over ? 'over' : n > B.test ? 'busy' : c.bug ? 'bug' : null;
        if (S.ch && d.value && !miss.length) { const yes = !d.oppose || okBy(S, id, d.oppose), t = !d.oppose || talked(S, id, d.oppose); if (t && hiM(S, 'eng') || yes && had(S, ['B08'])) { c.bug = 0; why = null } }   /* 談過而且有 Eval：林主管直接放行。談了沒同意：兩邊吵，玩家選 */
      }
      if (S.ch && d.value && !miss.length && !why && d.oppose && !d.soft && !okBy(S, id, d.oppose)) why = 'against';   /* 林主管放行、或第二次送，反對方還是沒同意 */
      c.qa = !d.value || !why || why === 'against' ? 'ok' : why === 'bug' ? 'bug' : 'untested'; const block = S.ch && d.value && S.flags.noship === S.sprint && !finale(S) && !S.rq.some(q => q.block) ? 1 : 0, no = back(S, miss) || block; S.rq.push(Object.assign({card: id, qa: no ? 'blocked' : c.qa, why: block ? 'public' : no ? null : why, miss, how: null, pc: pcOf}, block ? {block} : {}));
    }
    if (eased) saved(S, ev, null, {kind: 'buffer', n: eased, id: null});
    const ate = S.evNext; if (S.ch && S.buf) {   /* 剩下的緩衝再抵 Daily 選項吃掉的點數；事件本身就會少的（請假、季中檢討）抵不了 */
      const L = S.evs.filter(e => e.sp > 0).sort((a, b) => b.sp - a.sp), k = Math.min(S.buf, S.evNext, L.reduce((a, e) => a + e.sp, 0)); if (k) { S.buf -= k; S.evNext -= k; saved(S, ev, L[0].kind === 'event' ? L[0].key : null, {kind: 'buffer', n: k, id: null}) }
    }
    S.ate = {n: ate, saved: ate - S.evNext}; if (rvFirst(S)) { S.phase = 'review'; return }   /* 先 Review（只說做完什麼），再 Release 會議 */
    S.phase = 'release'; if (!S.rq.length) wrapUp(S, ev);
  }
  function done(S, id, ev) { const c = S.cards[id]; c.st = 'done'; c.at = S.sprint; c.owed = c.owe || 0; c.owe = 0; owe(S, id, c.owed, ev); S.res.cards.push(id); ev.push({t: 'ship', card: id, truth: X(S).cards[id].value ? null : truthId(S, id)}); if (!c.liked) { c.liked = 1; rel(S, {[X(S).cards[id].from]: D.doneRel}) } }
  /* 結果揭曉：這時真相才公開，指標才變。cut＝帶著 bug 撐著，好的效果只剩一半；cut＝'blown' 是最後一輪炸掉、沒機會修，好的效果全沒了，剩下的併進那一則「炸了」 */
  function land(S, id, ev, cut) {
    const c = S.cards[id], r = real(S, id), f = {}, was = !!c.known; c.wait = 0; c.known = 1; for (const k in r.fx) f[k] = cut === 'blown' || c.burst && r.fx[k] < 0 ? 0 : cut ? Math.floor(r.fx[k] / 2) : r.fx[k];
    const b = was ? r.fx : base(S, id).fx, diff = cut !== 'blown' && [...new Set(Object.keys(b).concat(Object.keys(f)))].some(k => (b[k] || 0) !== (f[k] || 0)) ? {bad: X(S).cards[id].bad ? X(S).cards[id].bad[c.t] || null : null, gap: gapk(id) || null, checked: was, cut: cut ? 'bug' : null, burst: !!c.burst} : null;   /* B14b 試玩 2：結果和卡面不同時，寫得出為什麼 */
    fx(S, f, ev, id, Object.assign({kind: cut === 'blown' ? 'bug' : 'result', from: cp(c.by)}, diff ? {diff} : {})); if (!c.burst && !c.rush && X(S).cards[id].value && !r.flop) S.proved = S.sprint;   /* 這一輪證實有人用：客戶期待那一筆不扣 */ if (r.cap && !c.capped) { c.capped = 1; pay(S, 'prompt', r.cap, ev) }
    if (S.ch) { landCh(S, id, ev); if (X(S).cards[id].value && !r.flop && !cut && !c.burst && Object.values(f).every(n => n >= 0)) praise(S, 'used', X(S).cards[id].from, {card: id}) }
  }
  /* B17：現在上會不會出包。已知有 bug 一定炸；沒測的只有藏著 bug 才炸。最後一輪再乘上健康度的機會。只用玩家看得到的資訊算，不洩漏有沒有藏 bug */
  function boomOf(S, q) {
    if (q.how || q.block || back(S, q.miss) || q.qa === 'ok' || q.qa === 'blocked') return null;
    const own = q.qa === 'bug' ? 100 : q.pc == null ? D.release.bug.base : q.pc, n = finale(S) ? Math.round(own * health(S, q.miss.length).n / 100) : own; return {sure: n >= 100, pct: n};
  }
  const relOpts = (S, q) => back(S, q.miss) || q.block ? ['hold'] : finale(S) ? ['ship'] : ['ship', 'hold'];
  /* U9：Release 兩個選項各會怎樣，和 release() 同一套。只給規則看得到的：QA 結果、談過誰、延後過幾次；bug 有沒有、卡片真相不給 */
  const moodOf = r => Object.entries(r).filter(x => x[1]).map(([who, n]) => ({who, dir: Math.sign(n)}));
  /* 必修 5：王產品長好感掉到門檻以下，下一次開會準備的私訊少一次（dmMax）。n＝這個選項給王產品長的好感變化；回傳私訊上限變化（-1／0／+1） */
  const dmDelta = (S, n) => { if (!S.ch || !n) return 0; const r0 = S.rel.ceo, r1 = Math.max(0, Math.min(100, r0 + n)); return (r0 <= H.lo ? 1 : 0) - (r1 <= H.lo ? 1 : 0) };
  /* 必修 5：Huddle 每個回答的代價，和 answer() 同一套：誰的好感、下一輪 SP、私訊次數、答應哪張 */
  function pushInfo(S, o) {
    const id = S.push.id, who = S.ch ? 'ceo' : X(S).cards[id].from, n = o.power === 'strong' || o.power === 'weak' ? D.push[o.power] : 0, r1 = Math.max(0, Math.min(100, S.rel[who] + n));
    return {mood: n ? [{who, dir: Math.sign(n)}] : [], sp: o.power === 'strong' && r1 >= D.hi ? 1 : o.power === 'weak' && r1 < D.lo ? -1 : 0, dm: who === 'ceo' ? dmDelta(S, n) : 0, vow: o.id === 'later' ? id : null};
  }
  const holdRel = (S, id) => { const h = cp(D.release.hold); if (S.tut && X(S).cards[id].from !== 'sales') { h[X(S).cards[id].from] = h.sales; delete h.sales } return h };
  function relInfo(S, q) {
    const B = D.release, id = q.card, c = S.cards[id], d = X(S).cards[id], add = (r, k, n) => { r[k] = (r[k] || 0) + n }, o = {};
    if (relOpts(S, q).includes('ship')) {
      const r = {}; if (S.ch && !finale(S)) { const C = D.chain.ship, no = d.oppose && !d.soft && !okBy(S, id, d.oppose), raw = q.qa !== 'ok'; if (raw) add(r, 'eng', C.eng); if (no) add(r, d.oppose, C.oppose); if ((raw || no) && !r[d.from]) add(r, d.from, C.ask) } else if (q.qa !== 'ok' && !finale(S)) for (const k in B.ship) add(r, k, B.ship[k]);
      if (!c.liked) add(r, d.from, D.doneRel);   /* 第一次做完，要這張卡的人加好感 */
      const may = finale(S) ? q.qa !== 'ok' || q.miss.length > 0 : q.qa !== 'ok', h = may && finale(S) ? health(S, q.miss.length) : null;
      const hit = h ? half(Object.fromEntries(Object.entries(B.finale.hit[h.hit]).map(([k, n]) => [k, h.lv === 'bad' ? Math.ceil(n * B.finale.worse) : n])), h.soft) : cp(B.boom); if (may && S.ch && S.flags.sla) for (const k in D.chain.boom.sla) add(hit, k, D.chain.boom.sla[k]);
      o.ship = {fx: {}, mood: moodOf(r), dm: dmDelta(S, r.ceo || 0), wrap: 0, again: null, risk: may ? {lv: h ? h.lv : null, hit: h ? h.hit : null, fx: hit} : null};
    } else o.ship = null;
    if (relOpts(S, q).includes('hold')) {
      const r = {}, f = {}; let again = null;
      if (q.miss.length) { if (S.ch) add(r, d.from, D.chain.miss); else { Object.assign(f, B.miss.fx); for (const x of q.miss) add(r, x.who, B.miss.rel) } }
      else if (!q.block) { if (S.ch) { add(r, d.from, D.chain.hold.ask); Object.assign(f, half(D.chain.hold.fx, hiM(S, 'sales'))) } else { const h = holdRel(S, id); for (const k in h) add(r, k, h[k]) } if ((c.holds || 0) + 1 > 1 && !lastOne(S)) again = {in: B.again.in, fx: cp(B.again.fx)} }
      o.hold = {fx: f, mood: moodOf(r), dm: dmDelta(S, r.ceo || 0), wrap: finale(S) ? 0 : B.wrap, again, risk: null};
    } else o.hold = null;
    return o;
  }
  function release(S, a, ev) {
    const B = D.release, q = S.rq.find(q => q.card === a.card && !q.how); if (!q) return 'need-card'; if (!['ship', 'hold'].includes(a.how)) return 'bad-opt'; if (!relOpts(S, q).includes(a.how)) return a.how === 'hold' ? 'must-ship' : 'blocked';
    const id = q.card, c = S.cards[id], how = q.how = a.how, by = {sprint: S.sprint, step: 'release', card: id, how, qa: q.qa}, now = {kind: 'choice', from: by}, out = how !== 'hold' ? how : q.block ? 'blocked' : !q.miss.length ? 'hold' : q.miss.some(x => x.role === 'ask') ? 'rejected' : 'blocked';
    S.res.how[id] = out; const h = note(S); (h.release = h.release || []).push({card: id, qa: q.qa, why: q.why, how: out, who: q.miss.map(x => x.who), boom: null}); ev.push({t: 'release', card: id, qa: q.qa, how: out, who: q.miss.map(x => x.who)});
    if (how === 'hold') {
      c.st = 'held'; c.wrap = finale(S) ? 0 : B.wrap; c.bug = 0; c.owe = 0; S.res.cards.push(id); if (c.prom && c.prom.st === 'open' && !c.due) c.prom.st = 'held';   /* 答應的排了、這輪延後或打回：不算失信，上線那輪才算守住 */   /* 收尾時修好、補測完 */
      if (q.miss.length) { S.res.blocked[id] = {how: out, who: q.miss.map(x => x.who)}; if (S.ch) rel(S, {[DC.cards[id].from]: D.chain.miss}); else { fx(S, B.miss.fx, ev, 'align', now); for (const x of q.miss) rel(S, {[x.who]: B.miss.rel}) } } else if (!q.block) {
        if (S.ch) { const f = half(D.chain.hold.fx, hiM(S, 'sales')); rel(S, {[DC.cards[id].from]: D.chain.hold.ask}); fx(S, f, ev, id, now) } else rel(S, holdRel(S, id));   /* 先算好折半，再扣默契：和選項上寫的一樣 */ c.holds = (c.holds || 0) + 1; if (c.holds > 1 && !lastOne(S)) S.later.push({id: 'wait-' + id + '@' + S.sprint, due: S.sprint + B.again.in, kind: 'bite', card: id, key: 'wait', fx: cp(B.again.fx), src: by});   /* 一拖再拖，客戶等不下去 */
      }
    } else {
      if (S.ch && !finale(S)) { const C = D.chain.ship, d = DC.cards[id], no = d.oppose && !d.soft && !okBy(S, id, d.oppose), raw = q.qa !== 'ok', r = {}; if (raw) r.eng = C.eng; if (no) r[d.oppose] = C.oppose; if ((raw || no) && !r[d.from]) r[d.from] = C.ask; rel(S, r) }   /* 沒測或有 bug：得罪林主管；沒同意：得罪反對的人；要這張卡的人高興 */
      else if (q.qa !== 'ok' && !finale(S)) rel(S, B.ship);
      c.owe = oweOf(S, q); c.wrap = 0; c.wait = 1; c.by = by; done(S, id, ev); S.later.push({id: id + '@' + S.sprint, due: S.sprint + 1, kind: c.bug ? 'bug' : 'data', card: id, src: by});
      if (S.ch && id === 'B01' && !c.erp) { c.erp = 1; plan(S, 'E09', 2, by, S.sprint + 1) }
    }
    if (S.rq.every(q => q.how)) wrapUp(S, ev);
  }
  function wrapUp(S, ev) {
    const F = D.release.finale, H = {}; if (finale(S)) for (const q of S.rq) H[q.card] = Object.assign(health(S, q.miss.length), {miss: q.miss.length});   /* 散會前的健康度，先算好；這一輪炸開的不會互相加重 */
    if (lastOne(S)) for (const x of S.later.splice(0)) {
      if (x.kind === 'bite') { bite(S, x, ev); continue }   /* 沒有下一輪了：散會就揭曉 */
      if (finale(S)) {   /* 上一輪順延下來的出包一定炸 */
        const h = H[x.card], id = x.card; if (h ? !((x.kind === 'bug' || h.miss) && rnd(S) * 100 < h.n) : x.kind !== 'bug') { reveal(S, x, ev); continue }
        const w = h || health(S); explode(S, x, ev, half(Object.fromEntries(Object.entries(F.hit[w.hit]).map(([k, n]) => [k, w.lv === 'bad' ? Math.ceil(n * F.worse) : n])), w.soft), w.hit); if (h) S.res.how[id] = 'boomed'; (S.res.hit = S.res.hit || {})[id] = w.hit;
        if (F.count) land(S, id, ev, 'blown'); else { const c = S.cards[id]; c.st = 'held'; c.wait = 0; c.wrap = D.release.redo } continue;
      }
      if (x.kind === 'bug') { explode(S, x, ev); const c = S.cards[x.card]; c.st = 'held'; c.wait = 0; c.wrap = D.release.redo; S.res.how[x.card] = 'boomed' } else reveal(S, x, ev);
    }
    if (S.ch) for (const id of D.chain.rush.cards) { const c = S.cards[id]; if (c && c.vow && c.prom && c.prom.rush && c.prom.due === S.sprint && c.st !== 'done' && !c.lateHit) { c.lateHit = 1; fx(S, {ren: D.chain.rush.late}, ev, id, {kind: 'late', from: {sprint: c.prom.at, step: 'daily', card: null, event: 'rush', opt: 'later'}}) } }   /* B13 A2：答應下一輪做的插單，這一輪散會還沒上線才扣 */
    if (S.ch && S.sprint === V3.last) endCh(S, ev);
    S.phase = rvFirst(S) ? 'release' : 'review'; if (rvFirst(S)) S.settled = 1; settle(S, ev);
  }
  function reveal(S, x, ev) { land(S, x.card, ev); ev.push({t: 'reveal', kind: 'data', card: x.card, truth: truthId(S, x.card), flop: real(S, x.card).flop ? true : S.cards[x.card].burst ? null : false, src: cp(x.src)}) }   /* 炸過的不說「有人在用」 */
  function explode(S, x, ev, f, hit) {
    const h = (S.hist || []).find(h => h.sprint === x.src.sprint), q = h && (h.release || []).find(q => q.card === x.card); if (q) { q.boom = S.sprint; if (hit) q.hit = hit } const l = S.log.find(l => l.card === x.card && l.sprint === x.src.sprint); if (l) { l.then = 'bad'; l.boom = S.sprint; l.w += 20 }
    S.cards[x.card].qa = 'bug'; S.cards[x.card].blown = S.cards[x.card].burst = S.sprint; ev.push({t: 'reveal', kind: 'bug', card: x.card, truth: null, flop: null, src: cp(x.src)}); fx(S, f || D.release.boom, ev, x.card, {kind: 'bug', from: cp(x.src)});
    if (S.ch) { const b = D.chain.boom; if (S.flags.sla) fx(S, b.sla, ev, x.card, {kind: 'bug', from: cp(x.src), event: 'E10'});   /* 來源記炸開的卡，回顧才有卡名；event 標出是 SLA 的罰則 */ if (S.flags.rosy) rel(S, {ceo: b.rosy}); if (loM(S, 'cs')) rel(S, {ceo: b.cs}) }
  }
  /* 延遲後果回來。補救了就取消：undo 的卡做完，或那一筆技術債還掉 */
  const undone = (S, x) => !!(x.undo && any(S, x.undo)) || !!(x.debt && !S.debt.some(y => y.src === x.event));
  function bite(S, x, ev) {
    const from = cp(x.src); if (undone(S, x)) { ev.push({t: 'solved', card: x.card || null, event: x.event || null, from}); return false }
    const f = half(x.fx, x.event && X(S).events[x.event].opts[x.src.opt].cut && any(S, X(S).events[x.event].opts[x.src.opt].cut)); ev.push({t: 'bite', key: x.key, card: x.card || null, event: x.event || null, from}); fx(S, f, ev, x.card || x.event, {kind: 'bite', from}); return true;
  }
  /* 延遲後果回來：補救了就取消；出包的排進 Q，等 Daily 演 */
  function lateOpen(S, ev, Q) {
    let bugs = Q.filter(e => e.kind === 'bug').length, bites = 0; const go = x => S.later.splice(S.later.indexOf(x), 1);
    for (const x of S.later.filter(x => x.kind === 'bite')) if (undone(S, x)) { go(x); bite(S, x, ev) } else if (x.due <= S.sprint) { if (bites++ >= D.release.bites && S.sprint !== V3.last) x.due++; else { go(x); bite(S, x, ev) } }
    for (const x of S.later.filter(x => x.kind !== 'bite' && x.due <= S.sprint)) { if (x.kind === 'bug') { if (bugs++ >= D.release.slots) { x.due++; continue } explode(S, x, ev); Q.push({key: 'bug-' + x.card, kind: 'bug', card: x.card, src: x.src, pick: null}) } else reveal(S, x, ev); go(x) }
  }
  /* Daily 開始：先揭曉上一輪的結果，出包的變成事件卡，再抽一般事件（一定有一張，QA 指定的不會被擠掉） */
  function openDaily(S, ev) {
    S.evNext = 0; S.calmN = 0; S.evs = S.boomQ || []; S.boomQ = null; lateOpen(S, ev, S.evs);   /* 舊存檔在開會時還沒揭曉的，在這裡補 */
    if (S.ch) dailyCh(S, ev); const B = D.release.daily, add = second => { const keep = S.evNext; draw(S, ev, second); S.evNext = keep + S.ev.eat; S.evs.push({key: S.ev.id, kind: 'event', card: null, src: null, pick: null, ev: cp(S.ev)}) };
    if (!S.ch) add(false); if (!S.ch && !S.tut && S.sprint >= B.from && S.evs.length < B.max && rnd(S) * 100 < B.extra) add(true);
    if (S.ch) for (const e of S.evs) e.shown = e.kind === 'bug' ? D.release.opts.map(o => bugOpt(S, o)) : chOpts(S, e);   /* 選項在開場就定下來：先選了哪一件，都不會改到別件的選項和數字 */
    const h = note(S); h.events = S.evs.filter(e => e.kind === 'event').map(e => ({id: e.key, opt: null, cause: e.ev.cause})); h.event = cp(h.events[0]) || null; S.phase = 'daily'; if (!S.evs.length) finish(S, ev);   /* 沒有事件條件成立：這一輪平安過 */
  }
  function bugOpt(S, o) { const sp = o.safe && isSt(S, o.safe, 'done') ? o.sp2 : o.sp || 0, late = S.sprint === V3.last ? sp : 0, f = cp(o.fx); if (late) f.ren = (f.ren || 0) + D.lastSp * late; return {id: o.id, fx: f, sp: late ? 0 : sp, free: 0, late, debt: o.debt || 0, safe: o.safe && sp === o.sp2 ? o.safe : null} }
  const evOpts = (S, e) => e.shown ? cp(e.shown) : e.kind === 'bug' ? D.release.opts.map(o => bugOpt(S, o)) : S.ch ? chOpts(S, e) : X(S).events[e.key].opts.map((o, i) => { const L = lateOf(S, e.key, i), w = optOf(S, L ? Object.assign({}, o, {fx: L.now}) : o); w.later = !!L; return w });
  /* 這個選項之後會不會回來。補救的卡已經做完就不會，照原本的效果 */
  const lateOf = (S, id, i) => { const L = (D.release.later[id] || {})[i]; return L && !any(S, L.undo) ? L : null };
  function dailyOpt(S, a, ev) {
    const e = a.ev == null ? S.evs.find(e => e.pick == null) : S.evs.find(e => e.key === a.ev); if (!e || e.pick != null) return 'bad-opt'; const r = Number.isInteger(a.i) && evOpts(S, e)[a.i]; if (!r) return 'bad-opt';
    const by = {sprint: S.sprint, step: 'daily', card: e.card, event: e.card ? null : e.key, opt: e.card || S.ch ? r.id : a.i, ...(e.key === 'rush' && r.card ? {bump: r.card} : {})}, L = e.kind === 'event' && !S.ch && lateOf(S, e.key, a.i);
    e.pick = a.i; fx(S, r.fx, ev, e.card || e.key, e.card ? {kind: 'choice', from: cp(e.src), opt: r.id} : {kind: 'choice', from: by}); if (L) S.later.push({id: e.key + '@' + S.sprint, due: Math.min(V3.last, S.sprint + L.in), kind: 'bite', card: null, event: e.key, key: 'choice', fx: cp(L.fx), undo: L.undo.slice(), debt: r.debt, src: by}); owe(S, e.card || e.key, r.debt, ev); if (r.sp) { S.evNext += r.sp; ev.push({t: 'sp', n: r.sp}) } if (S.ch) e.sp = e.kind === 'event' && EV[e.key].nobuf ? 0 : r.sp;
    if (e.kind === 'bug') {
      const c = S.cards[e.card]; c.bug = 0; const h = note(S); (h.bugs = h.bugs || []).push({card: e.card, opt: r.id, src: cp(e.src)}); ev.push({t: 'bug', card: e.card, opt: r.id});
      if (r.id !== 'ride') c.blown = 0; if (r.id === 'rollback') { c.st = 'held'; c.wait = 0; c.wrap = D.release.redo } else { land(S, e.card, ev, r.id === 'ride'); ev.push({t: 'reveal', kind: 'data', card: e.card, truth: truthId(S, e.card), flop: real(S, e.card).flop ? true : null, src: cp(e.src)}) }   /* 修好、撐著：真相照樣揭曉、不再扣負的；炸過的不說「有人在用」 */
    } else { if (S.ch) chPick(S, e, r.id, r.card, ev, by); else { const o = D.events[e.key].opts[a.i]; rel(S, o.rel); pay(S, 'prompt', r.free, ev) } const h = note(S), x = h.events.find(x => x.id === e.key); x.opt = by.opt; if (by.bump) x.bump = by.bump; if (h.event.id === e.key) h.event.opt = by.opt }
    if (S.evs.every(e => e.pick != null)) finish(S, ev);
  }
  function decide(S, stop, ev) {
    if (S.phase !== 'review' || !S.res.ask) return 'phase';
    const id = S.res.ask, c = S.cards[id]; S.res.ask = null;
    if (stop) { c.st = 'stopped'; c.known = c.pbr = 1; S.res.cards.push(id); rel(S, {[X(S).cards[id].from]: D.stopRel}); ev.push({t: 'stopped', card: id, truth: truthId(S, id)}) } else ship(S, id, ev);
    settle(S, ev);
  }
  const driftAt = n => D.drift.ren[Math.min(n, D.drift.ren.length - 1)];
  /* B16 Review 預警：這輪已經確定沒有客戶用得到的卡能上線，才講會扣幾點、下一輪再沒有扣幾點 */
  function driftWarn(S) {
    if (!S.rl || !rvFirst(S) || S.settled || !['review', 'release'].includes(S.phase) || S.plan.some(p => X(S).cards[p.id].value && isSt(S, p.id, 'done')) || (S.rq || []).some(q => !q.how && relOpts(S, q).includes('ship'))) return null;
    return {ren: driftAt(S.idle), next: lastOne(S) ? null : driftAt(S.idle + 1)};
  }
  function settle(S, ev) {
    note(S).bet = S.bet && {card: S.bet.card, stop: S.bet.stop, hit: !!S.res.sig}; note(S).plan = S.plan.map(p => ({card: p.id, knew: !!p.knew, st: S.cards[p.id].st, truth: S.rl && !S.cards[p.id].known ? null : truthId(S, p.id), over: S.cards[p.id].over || 0, eased: S.cards[p.id].eased || 0})); note(S).pay = S.res.pays.map(x => x.id); note(S).debt = debtAll(S);
    const now = S.plan.map(p => p.id);
    for (const id of ids(S, 'done')) if (!now.includes(id) && !S.cards[id].wait) fx(S, real(S, id).tax, ev, id, {kind: 'upkeep', from: cp(S.cards[id].by || null)});   /* 維護稅從下一輪起算 */
    if (now.some(id => X(S).cards[id].value && S.cards[id].st === 'done')) {
      S.idle = now.some(id => !S.cards[id].rush && X(S).cards[id].value && S.cards[id].st === 'done') ? 0 : S.idle + 1; if (!S.ch) fx(S, {ren: D.drift.renOk}, ev, 'drift');   /* B16（TC 12/26）：上線 1 張以上客戶用得到的那輪不扣。只做了插單也不扣，但連續幾輪照算：那是一家客戶的事，其他客戶還在等；「客戶期待每輪都在變高」併進下面那條 */
    } else { fx(S, {ren: driftAt(S.idle)}, ev, 'drift'); S.idle++ }
    fx(S, {arch: D.drift.arch * S.capDebt, gm: D.drift.gm}, ev, 'custom');
    /* 承諾：如期上線、或照約定停＝守住；沒查過、條件成立還硬上＝沒守住（查過的卡，條件成立是預料中的事）。答應下一輪卻沒做的在 lock 就記了 */
    for (const p of S.plan) {
      if (S.rl && S.res.how[p.id] === 'boomed' && !isSt(S, p.id, 'done')) { S.log.push({sprint: S.sprint, card: p.id, knew: !!p.knew, bet: null, then: 'bad', truth: truthId(S, p.id), w: 20, boom: S.sprint}); continue }
      if (S.rl && !isSt(S, p.id, 'done')) continue;   /* 延後、打回的等真的上線那一輪再記 */
      const c = S.cards[p.id], on = !!S.bet && S.bet.card === p.id, sc = score(real(S, p.id)), gap = sc - score(base(S, p.id));
      if (S.rl) { if (c.prom && ['open', 'held'].includes(c.prom.st)) { c.prom.st = 'kept'; vow(S, p.id, true); praise(S, 'kept', X(S).cards[p.id].from, {card: p.id}) } } else vow(S, p.id, !(c.st === 'done' && on && S.res.sig && !p.knew));   /* 守住＝答應過，而且真的做完上線 */
      S.log.push({sprint: S.sprint, card: p.id, knew: !!p.knew, bet: on ? S.bet.stop : null, then: S.res.blocked && S.res.blocked[p.id] ? 'bad' : c.st === 'stopped' ? (gap < -4 ? 'saved' : 'missed') : gap < -4 ? 'bad' : 'good', truth: truthId(S, p.id), w: Math.abs(gap) + (on ? 3 : 0)});
      if (S.rl && S.res.how[p.id] === 'boomed') Object.assign(S.log[S.log.length - 1], {then: 'bad', w: Math.abs(gap) + 20, boom: S.sprint});
    }
  }
  function vow(S, id, ok) { const k = ok ? 'kept' : 'broken', c = S.cards[id]; if (!S.promise[k].includes(id) && !(S.rl && !ok && S.br.includes(id))) S.promise[k].push(id); if (!ok) c.prom = Object.assign(c.prom || {at: S.sprint, due: S.sprint}, {st: 'broken'}) }   /* 同一張卡一次檢查最多算一次 */
  const score = r => M.reduce((v, k) => v + (r.fx[k] || 0) + 2 * (r.tax[k] || 0), 3 * r.cap - 1.5 * r.sp);   /* 只用來挑關鍵決定 */
  const truthId = (S, id) => id + '-' + (S.cards[id].t + 1);

  /* 季末目標（S.rl）：3 個 Story 上線、失信不超過、續約率和毛利率過紫線。第 2、4 輪只看上線數和這一段的失信 */
  const goals = S => ['ren', 'gm'].map(id => ({id, need: D.release.goal[id], have: S.m[id], ok: S.m[id] >= D.release.goal[id]}));
  const passR = S => { const g = D.gate.at[S.sprint], end = S.sprint === V3.last; return flow(S) >= g.flow && (end ? S.br.length : 0) + S.promise.broken.length <= (end ? D.release.goal.broken : g.broken) && (!end || goals(S).every(x => x.ok)) };
  function gateR(S, ev) {
    if (S.ch && S.sprint === V3.last) for (const id in S.cards) { const c = S.cards[id], p = c.prom; if (!p || !['open', 'held'].includes(p.st) || isSt(S, id, 'done')) continue; if (badOf(S, id) || c.st === 'gone') Object.assign(p, {st: 'freed', why: c.st === 'gone' ? 'gone' : 'bad'}); else { p.why = 'held'; vow(S, id, false) } }   /* B17：答應的排了又延後、打回，季末還沒上線就是失信 */
    const p0 = passR(S), G = S.sprint === V3.last ? goals(S) : []; S.phase = 'gate'; ev.push({t: 'gate', pass: p0}); fx(S, p0 ? D.gate.ok : D.gate.no, ev, 'gate', {kind: 'gate', from: null});   /* B16：先判斷再扣。G 是扣之前的數字，達標就是達標 */
    const g = D.gate.at[S.sprint], end = S.sprint === V3.last, all = S.br.concat(S.promise.broken), kept = S.promise.kept.filter(id => !all.includes(id) && !S.cards[id].blown && !(isSt(S, id, 'done') && S.cards[id].known && flopOf(S, id))), broken = end ? all.slice() : S.promise.broken.slice(), f = flow(S) >= g.flow, max = end ? D.release.goal.broken : g.broken, few = broken.length <= max, GL = [{id: 'flow', have: flow(S), wait: waits(S).length, need: g.flow, ok: f}].concat(G), from = Math.max(0, ...Object.keys(D.gate.at).map(Number).filter(n => n < S.sprint)) + 1, held = Object.keys(S.cards).filter(k => (S.cards[k].prom || {}).st === 'held' && S.cards[k].prom.due >= from && !kept.includes(k)), cards = {kept: kept.slice(), broken: [...new Set(broken)], held, from};   /* held：照承諾排了、延後或被打回，不算失信；from：這次檢查從第幾輪算起 */
    const why = GL.slice(0, 1).filter(x => !x.ok).concat(few ? [] : {id: 'broken', have: broken.length, need: max, cards: cards.broken}, G.filter(x => !x.ok)).map(({ok, wait, ...x}) => x);   /* 沒過的真正原因，重要的在前；broken 的 need 是最多幾次 */
    for (const x of G) (x.ok ? kept : broken).unshift(x.id); (f ? kept : broken).unshift('flow');
    S.br = all; S.gate = {pass: p0, kept, broken, goals: cp(GL), cards, why, main: p0 || !why.length ? null : why[0].id}; S.gates[S.sprint] = S.gate.pass; S.promise = {kept: [], broken: []};
  }
  function gate(S, ev) {
    if (S.rl) return gateR(S, ev);
    const g = D.gate.at[S.sprint], kept = S.promise.kept.slice(), broken = S.promise.broken.slice(), few = broken.length <= g.broken, f = flow(S) >= g.flow, s = !g.safe || any(S, D.safe);
    if (g.safe) (s ? kept : broken).unshift('safe'); (f ? kept : broken).unshift('flow');
    S.gate = {pass: f && s && few, kept, broken}; (S.gates = S.gates || {})[S.sprint] = S.gate.pass; S.promise = {kept: [], broken: []}; S.phase = 'gate'; ev.push({t: 'gate', pass: S.gate.pass}); fx(S, S.gate.pass ? D.gate.ok : D.gate.no, ev, 'gate');
  }
  function over(S, ev) {
    const k = M.find(k => k === 'ren' || k === 'gm' ? S.m[k] < D.fail[k] : S.m[k] <= D.fail[k]);
    if (S.tut) { S.end = {kind: 'tut', fail: null}; S.phase = 'end'; ev.push(Object.assign({t: 'end'}, S.end)); return true }
    if (!k && (S.sprint < V3.last || S.phase !== 'gate' && D.gate.at[S.sprint])) return false;
    S.end = k ? {kind: 'blow', fail: k} : {kind: S.sprint < 6 ? (S.gate && !S.gate.pass ? 'demo-miss' : 'demo') : S.gate.pass ? 'pass' : 'miss', fail: null}; if (S.rl && !k && S.gate) S.end.why = cp(S.gate.why); if (S.rl) S.end.gate = k ? null : cp(S.gate); if (S.rl && k) S.end.at = {id: k, have: S.m[k], need: D.fail[k]};
    S.phase = 'end'; ev.push(Object.assign({t: 'end'}, S.end)); return true;
  }

  /* 答應下一輪做：排進去就算守住，之後在 Release 延後或打回不算失信（那裡已經有代價） */

  /* ── 事件鏈（S.ch）：docs/design/V4-CHAINS.md ──
     S.chain＝排好還沒發生的事件 {ev, omen: 第幾輪有口風, due: 第幾輪發生, src: 哪個決定造成的}。條件、選項都寫在 V3D.chain，這裡只管什麼時候來、怎麼算。 */
  const H = D.chain, EV = H.events, hiM = (S, w) => S.rel[w] >= H.hi, loM = (S, w) => S.rel[w] <= H.lo, had = (S, L) => L.find(id => isSt(S, id, 'done') || (S.did || {})[id]) || null;
  /* 沒 Refine 就排進去：點數可能更多，做超過會多欠 1 點債 */
  const mayOwe = (S, id) => { const e = estOf(S, id); return !!e && e[1] > shown(S, id).sp ? 1 : 0 };
  const lockN = S => Math.min(H.custom.max, Math.floor(S.custom / H.custom.per)), dmMax = S => H.dm - (loM(S, 'ceo') ? 1 : 0), talked = (S, id, who) => (S.cards[id].talk || []).includes(who), okBy = (S, id, who) => agreed(S, id, who) || who === 'eng' && talked(S, id, who) && hiM(S, 'eng'), agreed = (S, id, who) => (S.cards[id].yes || []).includes(who);
  /* 事件能不能來，只從這裡放行：第幾輪、每季上限、冷卻、誰引出的、默契、前置條件，全部讀 V3D.chain.events。QA 指定的（force）不檢查 */
  const times = (S, id) => S.seenEv.filter(x => x === id).length;
  function ready(S, id, loose) {
    const E = EV[id], at = S.evAt[id], n = times(S, id);
    const F = !loose && H.first[id]; if (F && S.sprint < F.at[Math.floor(S.seed / F.by) % F.at.length]) return false;   /* B16：每一季來的先後不同 */
    if (H.begin.guard.ids.includes(id) && S.sprint <= H.begin.guard.to) return false;   /* B14h 新手保護期 */
    if (S.sprint < (E.from || 1) || S.sprint > (E.to || V3.last) || n >= E.max || at && (E.max === 1 || S.sprint - at < E.cool)) return false;
    if (!loose && !rivalOk(S, id)) return false;
    if (E.via && !E.via.some(k => has(EV, k) ? times(S, k) : S.did[k] || isSt(S, k, 'done'))) return false;
    if (E.mood && !(E.mood[1] === 'hi' ? hiM(S, E.mood[0]) : S.rel[E.mood[0]] <= (S.sprint >= 3 && H.evLo[E.mood[0]] || H.lo))) return false;
    return when(S, E.pre);
  }
  function when(S, c) {
    if (!c) return true;
    for (const k in c) { const x = c[k]; if (!({had: () => had(S, x), no: () => !had(S, x), met: () => S.metAll.includes(x), flag: () => S.flags[x], tpl: () => S.tpl, open: () => has(S.cards, x) && ['later', 'open'].includes(S.cards[x].st), can: () => has(S.cards, x) && ['later', 'open', 'in', 'held'].includes(S.cards[x].st), early: () => S.sprint < V3.last, sans: () => !S.evs.some(e => e.key === x), proved: () => ids(S, 'done').some(k => X(S).cards[k].value && S.cards[k].known && !S.cards[k].wait && !S.cards[k].burst && !flopOf(S, k)), shipped: () => (S.hist || []).some(h => h.sprint >= S.sprint - 2 && (h.release || []).some(q => q.how === 'ship' && X(S).cards[q.card].value)), away: () => !!(S.awayTill >= S.sprint) === !!x, hi: () => hiM(S, x), lo: () => loM(S, x),
      any: () => x.some(y => when(S, y)), more: () => times(S, x) < EV[x].max, custom: () => S.custom >= x, stock: () => S.custom - S.stuck >= x, full: () => S.full >= x, vol: () => S.vol >= x, unplanned: () => !S.hist.some(h => h.plan && h.plan.some(p => p.card === x)) && !S.plan.some(p => p.id === x), out: () => !S.plan.some(p => p.id === x)})[k]()) return false }
    return true;
  }
  const saved = (S, ev, event, why, part) => ev.push({t: 'saved', event, why, part: !!part});   /* 預防成功（part＝只擋掉一部分），給 #OKR */
  function plan(S, id, n, src, omen) { const due = S.sprint + n; S.chain.push({ev: id, omen: omen || 0, due, src: cp(src)}) }
  function keep(S, id, n) { const k = Math.max(S.stuck, S.custom - n); S.custom = k }   /* 寫進合約的清不掉 */
  const modSp = (S, id) => { const d = DC.cards[id]; return (S.cards[id].plus || 0) + (S.mod ? (d.ui ? S.mod.design : 0) + (d.from === 'eng' ? S.mod.eng : 0) : 0) };
  function startCh(S) { S.ch = 1; S.rel.cs = DC.rel0.cs; S.debt = []; S.custom = H.custom.start; S.stuck = 0; S.tpl = 0; S.capDebt = S.capLock = debtUse(S); S.vol = 0; S.flags = {}; S.did = {}; S.metAll = []; S.chain = []; S.evAt = {}; S.dm = []; S.full = 0; S.buf = 0; S.awayTill = 0; S.mod = {design: 0, eng: 0}; S.moods = {}; S.rush = H.rush.at[S.seed % H.rush.at.length]; S.praise = []; beginCh(S); modsCh(S) }
  function beginCh(S) { const B = H.begin; for (const w in B.rel) S.rel[w] = Math.max(S.rel[w], B.rel[w]); for (const id of B.pbr) { S.cards[id].pbr = 1; S.cards[id].pre = 1 } for (const id of B.ok) for (const n of needOf(S, id)) nod(S, id, n.who, 'start') }   /* B14h 新手開局 */
  function nod(S, id, who, why) { const c = S.cards[id]; if (!talked(S, id, who) && !(why === 'hi' && who === DC.cards[id].oppose)) (c.talk = c.talk || []).push(who); (c.yes = c.yes || []).push(who); (c.free = c.free || {})[who] = why }   /* B14i：免談的反對方只記同意、不記談過，所以拿不到「談過反對方，林主管直接放行」 */   /* 不用談就同意：start 開局就談好、hi 默契高 */
  function waive(S) { const B = H.begin; if (!B.waive) return; for (const id of ids(S, 'open')) if (!B.talk.includes(id)) for (const n of needOf(S, id)) if (hiM(S, n.who) && !agreed(S, id, n.who) && Object.keys(S.cards).some(k => k !== id && agreed(S, k, n.who) && needOf(S, k).some(m => m.who === n.who && m.role === n.role))) nod(S, id, n.who, 'hi') }
  /* B14h 稱讚：只記下「誰、為了什麼」，文字和畫面照 id 找。同一種一輪一則、一輪最多 max 則 */
  function praise(S, id, who, o) { if (!S.ch || !who) return; const L = S.praise = S.praise || [], now = L.filter(x => x.sprint === S.sprint); if (now.length >= H.praise.max || now.some(x => x.id === id) || id === 'hi' && L.some(x => x.id === id && x.who === who)) return; L.push(Object.assign({n: L.length + 1, sprint: S.sprint, phase: S.phase, id, who, card: null, event: null, num: null}, o)) }
  function modsCh(S) { S.mod = {design: hiM(S, 'design') ? -1 : loM(S, 'design') ? 1 : 0, eng: loM(S, 'eng') ? 1 : 0} }   /* 每輪開始定下來，中途默契變了不影響點數 */
  function sprintCh(S, ev) {
    S.dm = []; S.buf = 0; modsCh(S); if (S.flags.volUp) S.vol++; if (S.flags.bugup && S.flags.bugup < S.sprint - 1) S.flags.bugup = 0;
    if (S.did.B10 && isSt(S, 'B10', 'done') && S.custom > S.stuck) { const c = S.cards.B10; Object.assign(c, {st: 'open', sp: S.sprint, known: 0, pbr: 0, talk: [], yes: [], tries: {}, skips: 0, vow: 0, due: 0, shut: 0}); if (c.prom && c.prom.st !== 'broken') c.prom = null }   /* 還有舊客製就可以再清一次 */
    const O = S.chain.filter(x => x.omen && x.omen <= S.sprint && S.sprint <= x.due && live(S, x)), o = O.find(x => !has(H.world || {}, x.ev)) || O[0]; S.omen = o ? o.ev : null;   /* 一次只有一則口風：自己決定引出的優先，競品的排後面 */ S.calm = null;
  }
  const rivalOk = (S, id) => { const G = S.ch && H.rival; if (!G || !G.ids.includes(id)) return true; const n = k => times(S, k) || (k !== id && S.chain.some(x => x.ev === k) ? 1 : 0); return G.ids.reduce((a, k) => a + n(k), 0) < G.max && !G.apart.some(p => p.includes(id) && p.some(k => k !== id && n(k))) };   /* B14b：發生過或已排定的都算 */
  const live = (S, x) => { const k = EV[x.ev].req; return !k || isSt(S, k, 'done') && !(EV[x.ev].use && S.cards[k].known && real(S, k).flop) };   /* B14c 試玩 7：判沒人用的卡，不會再引出「有人在用」的事件 */   /* 引發它的卡下線了，就不會發生 */
  /* 有沒有擋下來：做過預防的卡，或口風那幾輪排了、開了對的東西 */
  function calmEv(S, id) { praise(S, 'calm', EV[id].who[0], {event: id}); const n = S.sprint < V3.last ? H.calmSp || 0 : 0; S.calmN = (S.calmN || 0) + n; return n ? {t: 'calm', id, sp: n} : {t: 'calm', id} }   /* B14f：照口風先處理掉，下一輪不用救火，多出 SP（最後一輪沒有下一輪） */
  function stopBy(S, id, omen) {
    const s = EV[id].stop, o = omen && EV[id].omen, c = s && had(S, s.cards); if (c) return {kind: 'card', id: c};
    if (o) { const p = S.plan.find(p => o.put.includes(p.id)), m = o.meet.find(m => S.met.includes(m)); if (p) return {kind: 'card', id: p.id}; if (m) return {kind: 'meet', id: m} } return null;
  }
  /* 事件發生：扣多少看做過什麼。回傳 false＝這一輪已經有同一件 */
  function hurt(S, id) {
    const E = EV[id], a = (E.alt || []).find(a => when(S, a.if)), o = {fx: cp((a || E).fx || {}), rel: cp(a ? a.rel || {} : E.rel || {}), by: a ? cp(a.by) : null, safe: !!(a && a.safe)}, c = E.cut, k = !a && c && had(S, c.cards), m = !a && c && c.meet.find(m => S.metAll.includes(m));
    const h1 = (S.hist || []).find(h => h.sprint === S.sprint - 1) || {meets: [], plan: []}, pm = !a && !k && !m && E.prep && (h1.meets || []).find(x => E.prep.includes(x.id));   /* B14：口風那輪開過對應的會 */
    const pc = !a && !k && !m && !pm && E.prep && (h1.plan || []).find(p => [].concat((E.stop || {}).cards || [], (E.cut || {}).cards || []).includes(p.card));   /* B14c：口風那輪把擋得住的卡排進來，也算處理了 */
    if (E.rich && S.m.ren >= E.rich.at) for (const k in E.rich) if (k !== 'at') o.fx[k] = (o.fx[k] || 0) + E.rich[k];   /* 續約越高傷越重（先加再減半：便宜模型、事前開會也擋得到這段） */
    if (k || m || pm || pc) { o.fx = half(o.fx, true); o.by = k ? {kind: 'card', id: k} : pc ? {kind: 'card', id: pc.card} : {kind: 'meet', id: m || pm.id} } o.calm = !!(pm || pc);
    if (E.retest) { const R = E.retest, n = Math.min(R.max, R.base + Math.floor((S.custom || 0) / R.per)); o.eat = o.by ? Math.floor(n / 2) : n } return o;   /* 舊模型退役：客製越多，下一輪重測越多 */
  }
  function occur(S, ev, id, src) {
    if (S.evs.some(e => e.key === id)) return false; if (V3.onEvent) V3.onEvent(S, id, src);   /* 只給測試：事件發生前的狀態 */
    const E = EV[id], h = hurt(S, id), from = src || {sprint: S.sprint, step: 'market', event: id};
    S.evAt[id] = S.sprint; S.seenEv.push(id); if (E.mood) S.moods[id] = 1; const eat0 = h.eat != null ? h.eat : E.eat || 0, late = S.sprint === V3.last ? eat0 + (E.away ? H.away : 0) : 0, eat = late ? 0 : eat0; if (late) h.fx = Object.assign({}, h.fx, {ren: (h.fx.ren || 0) + D.lastSp * late});   /* B14f：最後一輪沒有下一輪可扣（請假、舊模型重測），比照選項改傷續約率 */
    if (eat) { S.evNext += eat; ev.push({t: 'sp', n: eat}) } if (E.away && !late) { S.awayTill = S.sprint + E.away; S.evNext += H.away; ev.push({t: 'sp', n: H.away}) }
    S.evs.push({key: id, kind: 'event', card: null, src: cp(from), pick: null, opts: id === 'rush' ? rushOpts(S) : null, ev: Object.assign({id, fx: h.fx, cause: src ? cp(src) : null, eat: late ? 0 : eat + (E.away ? H.away : 0), by: h.by}, late ? {late} : {})});
    ev.push({t: 'event', id}); if (h.by) saved(S, ev, id, h.by, true); if (h.calm && S.ch) { S.calm = id; note(S).calm = id; ev.push(calmEv(S, id)); fx(S, H.calmFx, ev, id, {kind: 'calm', from: cp(from)}) }   /* B14c：看口風先處理，傷害減半，另外有回報 */ fx(S, h.fx, ev, id, {kind: 'event', from: cp(from)}); rel(S, h.rel);
    for (const [k, n, c] of E.go || []) if (when(S, c)) plan(S, k, n, from); return true;
  }
  /* 條件成立就會來的事件，依重要順序。src 寫是哪裡造成的 */
  function triggers(S, loose) {
    const R = [], skip = id => { const n = S.cards[id].skips; return p(id, 'skip', n ? Math.max(1, S.sprint - n + 1) : 0) }, p = (card, how, sprint) => ({sprint: sprint || Math.max(1, S.sprint - 1), step: 'plan', card: card || null, how}), add = (id, src) => { if (ready(S, id, loose)) R.push({id, src}) };
    add('E01', skip('B01')); add('E11', p(null, 'custom')); add('E07', p(null, S.full >= H.full ? 'full' : 'custom')); add('flood', p(null, 'vol'));
    const mood = id => EV[id].mood && !S.moods[id], from = id => { const [who, how] = EV[id].mood; return {sprint: S.sprint, step: 'mood', who, how, rel: S.rel[who], line: how === 'hi' ? H.hi : S.sprint >= 3 && H.evLo[who] || H.lo, start: (DC.rel0 || D.rel0)[who] != null ? (DC.rel0 || D.rel0)[who] : 50} };   /* rel 當時默契、line 門檻、start 開局，文本照實寫 */
    if (mood('csLeave')) add('csLeave', from('csLeave'));   /* 排在前面，不然名額都被別的事件佔走，幾乎遇不到 */
    add('E02', null); add('repeat', skip('B14'));
    for (const id in EV) if (id !== 'csLeave' && mood(id)) add(id, from(id));
    return R;
  }
  const compAt = (S, id) => { const L = H.world[id]; return L[Math.floor(S.seed / 2) % L.length] };   /* 不用亂數，重播一樣；除以 2 是避開插單用的 seed % 2 */
  const rushNow = S => S.sprint === S.rush && ready(S, 'rush');   /* 一季剛好一次（TC 2026-12-21） */
  function rushOpts(S) {
    const R = H.rush, L = [], P = S.plan.slice().sort((a, b) => a.sp - b.sp || (a.id < b.id ? -1 : 1)), req = R.cards.find(k => S.cards[k].st === 'later'), n = req ? shown(S, req).sp : 0, left = caps(S).left, given = id => { const c = S.cards[id], p = c.prom && c.prom.st; return p !== 'broken' && p !== 'freed' && !!((c.talk || []).length || p) };   /* 談過、或答應過的卡，拿掉就是失信；已經放掉或失信過的不再算一次 */
    const put = p => ({add: req, sp: Math.max(0, n - (p ? p.sp : 0) - left)});   /* 接下來的插單變成一張卡，這一輪就做；續約率等它上線才加。騰出來的不夠，差的吃下一輪 */
    if (S.sprint < V3.last && req) L.push({id: 'later', vow: req});   /* 只是答應，陳主管不加分；做完那一刻才加（done 裡的 doneRel） */
     if (req && S.buf >= H.buf) L.push(Object.assign({id: 'buffer', buf: 1}, put()));
    if (req) for (const p of P.slice(0, 2)) { const f = DC.cards[p.id].from, broke = given(p.id) && !S.flags.broke; L.push({id: 'take', card: p.id, ...put(p), rel: {[f]: broke ? R.broke : R.bump, eng: (f === 'eng' ? (broke ? R.broke : R.bump) : 0) + R.eng}, broke: broke ? 1 : 0, extra: 1}) }
    if (req && P.length && (hiM(S, 'ceo') || S.ceoOk === S.sprint)) { const p = P.find(p => !given(p.id)) || P[0]; L.push({id: 'swap', card: p.id, ...put(p), broke: given(p.id) && !S.flags.broke ? 1 : 0}) } if (S.metAll.includes('data')) L.push({id: 'data', fx: {ren: R.no}, rel: {ceo: 6, sales: -4}, fat: R.noFat});   /* B14c 試玩 6：對大客戶說不，續約照樣受傷；當場整理數據也累 */
    if (!L.length) L.push({id: 'no', rel: {sales: -4}}); return L;
  }
  function dailyCh(S, ev) {
    const B = D.release, cap = B.daily.max, own = e => e.key !== 'rush' && e.key !== 'unstable' && !has(H.world || {}, e.key), n = () => S.evs.filter(own).length, room = () => cap - n(), evN = () => S.evs.filter(e => e.kind === 'event' && own(e)).length;   /* 插單是另外的 Huddle、競品是外面來的，都不佔名額 */
    for (const x of S.chain.slice()) {   /* 先看擋下來的 */
      if (!live(S, x)) { S.chain.splice(S.chain.indexOf(x), 1); continue }
      const w = (x.due <= S.sprint || x.omen && x.omen <= S.sprint) && stopBy(S, x.ev, x.omen && x.omen <= S.sprint); if (!w) continue; S.chain.splice(S.chain.indexOf(x), 1); if (S.omen === x.ev) S.calm = x.ev; S.evAt[x.ev] = S.evAt[x.ev] || S.sprint; saved(S, ev, x.ev, w);
    }
    for (const id in H.world || {}) if (S.sprint === compAt(S, id) && rivalOk(S, id) && !S.chain.some(x => x.ev === id) && !S.evAt[id]) plan(S, id, 2, {sprint: S.sprint, step: 'market', event: id}, S.sprint + 1);   /* B14 競品 */
    if (S.calm) { note(S).calm = S.calm; ev.push(calmEv(S, S.calm)) }
    if (S.force) { occur(S, ev, S.force, null); S.force = null }
    if (rushNow(S)) occur(S, ev, 'rush', null);
    if (shaky(S.m)) occur(S, ev, 'unstable', {sprint: S.sprint, step: 'arch', card: null});
    for (const x of S.chain.slice().sort((a, b) => a.due - b.due)) if (x.due <= S.sprint) { if (times(S, x.ev) >= EV[x.ev].max) S.chain.splice(S.chain.indexOf(x), 1); else if (room() && evN() < H.items && ready(S, x.ev) && occur(S, ev, x.ev, x.src)) S.chain.splice(S.chain.indexOf(x), 1); else x.due++ }
    for (const t of triggers(S)) {
      if (t.id === 'flood' && hiM(S, 'cs') && !S.flags.grace) { S.flags.grace = S.sprint; saved(S, ev, 'flood', {kind: 'mood', id: 'cs'}); continue }   /* 蘇主管默契高：替你撐一輪，整季一次 */
      const w = stopBy(S, t.id); if (w) { S.evAt[t.id] = S.sprint; saved(S, ev, t.id, w); continue } if (!room() || evN() >= (S.extra ? H.items + 1 : H.items)) break; if (EV[t.id].must || !evN() || S.extra || rnd(S) * 100 < B.daily.extra) { if (evN()) S.extra = 0; if (ready(S, t.id)) occur(S, ev, t.id, t.src) } else break }
    if (!evN() || S.extra && room()) {
      S.extra = 0; const pool = loose => Object.keys(EV).filter(id => EV[id].w && !S.evs.some(e => e.key === id) && ready(S, id, loose)), L = pool().length ? pool() : n() ? [] : pool(1) /* 這一輪什麼都沒有（出包也算有）才放寬競品限制 */, w = id => EV[id].w * (S.evAt[id] ? .4 : 1); let r = rnd(S) * L.reduce((a, k) => a + w(k), 0), id = L[0]; for (const k of L) { id = k; if ((r -= w(k)) < 0) break } if (id) occur(S, ev, id, null);
    }
    if (!S.evs.length) { const t = triggers(S, 1).find(t => H.first[t.id]); if (t) occur(S, ev, t.id, t.src) }   /* B16：這一輪什麼都沒有，就把依種子延後的那件提早放出來 */
  }
  /* B17：選項之後才會來的代價，選項上要寫得出來 */
  const thenOf = (S, e, o) => { const L = [], b = H.boom; if (o.flag === 'sla') L.push({kind: 'sla', fx: cp(b.sla)}); if (o.flag === 'rosy') L.push({kind: 'rosy', rel: {ceo: b.rosy}}); if (o.flag === 'bugup') L.push({kind: 'bugup', pct: H.bugup}); if (o.flag === 'volUp') L.push({kind: 'vol', n: 1}); if (e.ev && e.ev.eat) L.push({kind: 'eat', sp: e.ev.eat}); return L };
  function chOpts(S, e) {
    return (e.opts || EV[e.key].opts).filter(o => when(S, o.when)).map(o => { const a = (o.alt || []).find(a => when(S, a.if)), r = optOf(S, a || o); return {id: o.id, card: o.card || null, fx: r.fx, sp: r.sp, free: o.free ? Math.min(o.free, S.custom - S.stuck) : 0, stuck: o.stuck ? Math.min(o.stuck, S.custom - S.stuck) : 0, late: r.late, miss: o.vow ? {broken: 1, ren: e.key === 'rush' ? H.rush.late : 0, due: S.sprint + 1} : null, debt: r.debt, vol: o.vol || 0, fat: o.fat || 0, vow: o.vow || null, ...(o.vow ? {ask: askOf(S, o.vow, e)} : {}), broke: !!o.broke, add: o.add ? {id: o.add, sp: shown(S, o.add).sp, fx: cp(shown(S, o.add).fx), est: estOf(S, o.add), debt: debtOf(S, o.add), mayOwe: mayOwe(S, o.add)} : null, enter: o.enter && S.cards[o.enter].st === 'later' ? {id: o.enter, sp: shown(S, o.enter).sp, est: estOf(S, o.enter)} : null, mood: Object.entries(o.rel || {}).filter(x => x[1]).map(([who, n]) => ({who, dir: Math.sign(n)})), dm: dmDelta(S, (o.rel || {}).ceo || 0), by: a ? cp(a.by) : null, then: thenOf(S, e, o), later: !!(o.go || ['sla', 'rosy', 'bugup', 'volUp'].includes(o.flag) || o.extra)} });
  }
  /* 選項的特別效果。一般的 fx、sp、debt 在 dailyOpt 算 */
  function chPick(S, e, id, card, ev, by) {
    const o = (e.opts || EV[e.key].opts).find(o => o.id === id && (o.card || null) === card), off = k => { const c = S.cards[k]; c.st = 'open'; S.plan = S.plan.filter(p => p.id !== k) };
    rel(S, o.rel); if (o.fat) S.fat = Math.min(D.energy.top, S.fat + o.fat); if (o.free) keep(S, e.key, o.free); if (o.stuck) S.stuck = Math.min(S.custom, S.stuck + o.stuck); if (o.vol) S.vol += o.vol; if (o.flag) S.flags[o.flag] = S.sprint; if (e.key === 'flood') S.vol = Math.max(0, S.vol - H.volOut);
    if (o.gone && ['later', 'open'].includes(S.cards[o.gone].st)) S.cards[o.gone].st = 'gone';   /* B16：決定不做，這張之後不再出現 */
    if (o.enter && S.cards[o.enter].st === 'later') { S.cards[o.enter].st = 'open'; S.cards[o.enter].sp = S.sprint } if (o.vow) { const c = S.cards[o.vow]; if (c.st === 'later') { c.st = 'open'; c.sp = S.sprint } const sh = (e.shown || []).find(x => x.id === id && (x.card || null) === (card || null)); swear(S, o.vow, sh && sh.ask ? sh.ask.fits : null); if (e.key === 'rush') S.cards[o.vow].prom.rush = 1 }
    if (H.rush.cards.includes(o.vow || o.add)) Object.assign(S.cards[o.vow || o.add], {talk: ['sales'], yes: ['sales'], req: S.sprint});   /* req：主管親自來要過（Daily 插單），Huddle 會追問 */   /* 陳主管自己來要的，不用再談一次 */
    if (o.buf) { const n = S.buf; S.buf = 0; saved(S, ev, 'rush', {kind: 'buffer', n, id: null}) }   /* 通知寫得出抵掉幾點 */ if (o.card) off(o.card); if (o.add) { S.plan.push({id: o.add, knew: 0, sp: shown(S, o.add).sp}); Object.assign(S.cards[o.add], {st: 'in', sp: S.sprint, rush: 1, prom: {at: S.sprint, due: S.sprint, st: 'open', kind: 'now'}}) }   /* 當場接下也是答應，上線就算守住 */ if (o.broke) { S.flags.broke = S.sprint; vow(S, o.card, false) } if (o.extra) S.extra = 1; if (o.reveal) reveal1(S, ev);
    for (const [k, n, c] of o.go || []) if (when(S, c)) plan(S, k, n, by);
  }
  function swear(S, id, fit) { Object.assign(S.cards[id], {vow: 1, due: S.sprint + 1, prom: Object.assign({at: S.sprint, due: S.sprint + 1, st: 'open', kind: 'later'}, fit === false ? {over: 1} : {})}) }   /* over：答應時就提示放不下 */
  /* 答應下一輪做之前先看：它要幾點、下一輪估計剩幾點（扣掉現在就知道的債、超支、請假，和已經答應下一輪做的） */
  /* 這一輪排了、還沒做完的：做完後下一輪的債和舊客製（照估點、假設都上線）。沒 Refine 的卡做超過或做得少，給 over／under 範圍 */
  function ahead(S) {
    const P = S.plan.filter(p => S.cards[p.id] && S.cards[p.id].st === 'in'); let debt = debtAll(S), custom = S.custom || 0, tpl = S.tpl, over = 0, under = 0, risky = 0;
    if (!S.res) for (const src of S.paid || []) { const x = S.debt.find(x => x.src === src); if (x) debt -= Math.min(x.n, locked(S, x).n) }
    const stay = id => { if (finale(S) && !S.ch) return false; const q = (S.rq || []).find(q => q.card === id); return q ? relOpts(S, q).join() === 'hold' : S.rl && needOf(S, id).some(x => !x.soft && unaligned(S, id).includes(x.who)) };   /* B14c 試玩 4：一定會被打回的卡不會欠債 */
    let held = 0; for (const p of P) { const id = p.id, d = X(S).cards[id], e = estOf(S, id); if (stay(id)) continue; debt += debtOf(S, id); held += debtOf(S, id); if (S.ch && id === 'B10') { custom = Math.max(S.stuck, custom - H.custom.clear); tpl = 1 } if (S.ch && d.custom && !(tpl && aligned(S, id, 'eng'))) custom++; if (e) { under += Math.max(0, p.sp - e[0]); if (e[1] > p.sp) { over += e[1] - p.sp; risky++ } } }
    return {use: Math.min(D.debt.max, debt + (S.ch ? Math.min(H.custom.max, Math.floor(custom / H.custom.per)) : 0)), over: S.rl ? 0 : over, risky: over > (S.ch ? S.buf || 0 : 0) ? risky : 0, under, held};   /* held：還沒決定上不上線的卡會欠的債，延後就不欠 */
  }
  /* 這一輪從上線數掉出去的：炸了（blown），或結果出來沒人用（flop） */
  const dropOf = S => { const U = up(S); return Object.keys(S.cards).filter(k => X(S).cards[k].value && !U.includes(k)).map(k => { const c = S.cards[k]; return c.burst === S.sprint ? {id: k, why: 'blown'} : isSt(S, k, 'done') && c.known && !c.wait && flopOf(S, k) && c.at === S.sprint - 1 ? {id: k, why: 'flop'} : null }).filter(Boolean) };
  const nextRoom = (S, eat, use) => Math.max(D.cap.min, D.cap.all - (use == null ? ahead(S).use : use) + S.nx.under + (S.nx.help ? 1 : 0) - S.nx.over - (S.nx.cut ? 1 : 0) - S.evNext + (S.calmN || 0) - (S.ch && S.awayTill === S.sprint + 1 ? H.away : 0) - (eat || 0));   /* 請假：第一輪已經在 evNext，只補第二輪那一筆 */
  const owedNext = S => Object.keys(S.cards).filter(k => S.cards[k].due === S.sprint + 1 && !['in', 'done'].includes(S.cards[k].st)).map(id => ({id, sp: shown(S, id).sp})), bySize = (a, b) => a.sp - b.sp || (a.id < b.id ? -1 : 1);
  const askOf = (S, id, e) => { const sp = shown(S, id).sp, A = ahead(S), owed = owedNext(S).filter(x => x.id !== id).reduce((a, x) => a + x.sp, 0), left = nextRoom(S, 0, A.use) - owed, low = nextRoom(S, A.over, Math.min(D.debt.max, A.use + A.risky)) - owed, high = nextRoom(S, -A.under, A.use) - owed; return {sp, left, low: Math.min(low, left), high: Math.max(high, left), fits: sp <= left, more: !S.evs || S.evs.some(x => x !== e && x.pick == null)} };   /* more：Daily 還沒選完，之後可能再吃掉點數 */
  /* 下一輪只有 room 點，答應的卡從小的開始放，放不下的有哪幾張 */
  const over1 = (L, room) => L.slice().sort(bySize).filter(x => (room -= x.sp) < 0).map(x => x.id);
  /* 照 picks（事件 key → 選第幾個）選的話，下一輪剩幾點、會害哪幾張答應的卡排不下。沒選的不算 */
  function fit(S, picks) {
    let eat = 0, buf = 0, debt = 0, save = 0; const L = owedNext(S); if (S.ch && S.phase === 'daily') for (const e of S.evs) { if (e.pick != null || !has(picks || {}, e.key)) continue; const o = evOpts(S, e)[picks[e.key]]; if (!o) continue; eat += o.sp; debt += o.debt; if (o.id === 'buffer') buf = 1; if (o.vow && !L.some(x => x.id === o.vow) && !['in', 'done'].includes(S.cards[o.vow].st)) L.push({id: o.vow, sp: o.ask.sp}); if (o.sp && !(e.kind === 'event' && EV[e.key].nobuf)) save += o.sp }
    const use = ahead(S).use, room = nextRoom(S, eat, Math.min(D.debt.max, use + debt)); return {sp: eat, buf: buf ? 0 : Math.min(S.buf || 0, save), room, need: L.reduce((a, x) => a + x.sp, 0), hurts: over1(L, room)};
  }
  /* 這一輪到期的承諾：現在定案的話會怎樣。怎麼排都放不下（太大、和別的承諾擠、卡不見了）＝freed，不算失信 */
  function dues(S) {
    const L = Object.keys(S.cards).filter(k => S.cards[k].due === S.sprint).map(id => ({id, sp: shown(S, id).sp})), room = caps(Object.assign({}, S, {met: S.met.filter(x => x !== 'spike')})).room, ok = id => ['in', 'done'].includes(S.cards[id].st);
    const left = room - L.filter(x => S.cards[x.id].st === 'in').reduce((a, x) => a + x.sp, 0), no = over1(L.filter(x => !ok(x.id) && S.cards[x.id].st !== 'gone' && !badOf(S, x.id)), left);
    return L.map(x => { const st = ok(x.id) ? 'kept' : badOf(S, x.id) || S.cards[x.id].st === 'gone' ? 'freed' : !S.ch && no.includes(x.id) ? 'freed' : 'broken'; return {...x, st, why: st === 'freed' ? badOf(S, x.id) ? 'bad' : S.cards[x.id].st === 'gone' ? 'gone' : 'cap' : st === 'broken' && no.includes(x.id) ? (S.cards[x.id].prom || {}).over ? 'over' : 'cap' : null} });   /* B17（TC 12/27）：點數不夠、明知放不下也算失信，why 只說明原因；證實不好、卡不見了才放掉 */
  }
  function reveal1(S, ev) { const id = ids(S, 'open').find(id => !S.cards[id].known); if (id) { S.cards[id].known = 1; ev.push({t: 'truth', card: id, truth: truthId(S, id)}) } }
  /* 上線或做完：接下來會引出什麼 */
  function landCh(S, id, ev) {
    const c = S.cards[id], d = DC.cards[id], from = cp(c.by), next = S.sprint + 1; if (c.landed && id !== 'B10') return; c.landed = 1; S.did[id] = 1; rel(S, H.like[id]);
    if (id === 'B12') { if (c.plus) { if (!c.burst && !real(S, id).flop) plan(S, 'E12', 2, from) } else plan(S, 'E06', 1, from, next) }
    if (id === 'B07') { if (had(S, ['B08']) && S.flags.cases) fx(S, {gm: H.evalGm}, ev, 'B08', {kind: 'result', from}); else plan(S, 'E03', 1, from, next) }
    if (id === 'B10') { keep(S, id, H.custom.clear); S.tpl = 1; fx(S, H.custom.lose, ev, id, {kind: 'result', from}) }
    if (id === 'B16') { const k = Object.keys(S.cards).filter(k => DC.cards[k].custom && ['later', 'open'].includes(S.cards[k].st)).pop(); if (k) S.cards[k].st = 'gone'; if (!c.asked) plan(S, 'wizard', 1, from) }
    if (d.custom) { if (!(S.tpl && aligned(S, id, 'eng'))) { S.custom++; if (!c.asked) plan(S, 'contract', 2, from) } }
    if (d.soft && d.oppose && !aligned(S, id, d.oppose)) rel(S, {[d.oppose]: H.soft});
  }
  /* 季末還沒發生的：不扣分，留給 Retro 說「再一季就會發生」（TC 2026-12-21）。已經擋下來的照樣發通知 */
  const shaky = m => !!m && m.arch < H.archTax.at[H.archTax.at.length - 1];   /* 架構撐不住 */
  function endCh(S, ev) { S.next = shaky(S.m) ? [{event: 'unstable', from: {sprint: S.sprint, step: 'arch', card: null}}] : []; for (const x of S.chain.splice(0)) { if (!live(S, x)) continue; const w = stopBy(S, x.ev); if (w) { saved(S, ev, x.ev, w); continue } if (times(S, x.ev) >= EV[x.ev].max) continue;
      let from = cp(x.src); if (['E06', 'noHuman', 'regul'].includes(x.ev) && (from.card === 'B12' || from.event === 'E06')) { const c = S.cards.B13; if (c.st === 'done' && !c.blown) continue; from = {sprint: c.blown ? c.at : S.sprint, step: 'plan', card: 'B13', how: c.blown ? 'did' : 'skip'} }   /* 找不到真人，是因為沒有（或炸掉了）轉真人規則，不是報表害的 */
      S.next.push({event: x.ev, from}) }
    for (const t of triggers(S)) if (['E07', 'E11', 'flood'].includes(t.id) && !stopBy(S, t.id) && !S.next.some(x => x.event === t.id)) S.next.push({event: t.id, from: cp(t.src)}) }   /* 看狀態觸發的：條件已經成立，只是沒有下一輪了 */

  /* ── 攻防：定案後最多一位來問。挑最在意的那張，上一輪問過的人往後排。已經失信、扣過的那張不再問（只剩道歉可選，每輪重來一次） ── */
  function asks(S) {
    const A = D.push.ask, w = id => { const c = S.cards[id], d = X(S).cards[id], r = S.rel[d.from]; return (S.ch && S.askId === id ? A.again : 0) + (d.loud ? A.loud : 0) + A.skip * (c.skips - 1) + (r < D.lo ? A.lo : r >= D.hi ? A.hi : 0) + (S.asker === d.from ? A.again : 0) };
    const room = S.ch ? caps(S).room : 0, can = id => !S.ch || !lockOf(S, id) && shown(S, id).sp <= room && !needOf(S, id).some(n => !n.soft && talked(S, id, n.who) && !okBy(S, id, n.who));   /* 這一輪根本排不進的（鎖著、整輪都放不下、談過被拒）不追問 */
    const mine = id => !S.ch || !!(S.cards[id].vow || S.cards[id].req);   /* B12 必修 6（TC 選 B）：只追問玩家答應過的卡，和主管親自要過的卡 */
    return ids(S, 'open').filter(id => !S.cards[id].shut && !(S.ch && (S.cards[id].prom || {}).st === 'broken') && mine(id) && can(id)).map(id => ({id, w: w(id)})).sort((a, b) => b.w - a.w || (a.id < b.id ? -1 : 1))[0];
  }
  function reasons(S) {
    const id = S.push.id, c = S.cards[id], who = S.ch ? 'ceo' : X(S).cards[id].from, L = [], add = (id, power, o) => L.push(Object.assign({id, power, card: null, bad: null, needs: null}, o)), good = S.plan.find(p => p.knew && !badOf(S, p.id)), debt = S.plan.some(p => p.id === 'B10') ? 'B10' : S.paid.length ? 'D-' + S.paid[0] : null;
    if (badOf(S, id)) add('evid', 'strong', {bad: badOf(S, id)});
    if (good) add('swap', 'strong', {card: good.id});
    if (debt) add('debt', who === 'eng' || who === 'ceo' ? 'strong' : 'mid', {card: debt});
    if (S.met.includes('sync')) add('aligned', 'mid');
    if (D.align.on && S.rel[who] >= D.hi) L.unshift({id: 'favor', power: 'strong', card: null, bad: null, needs: null});   /* 默契夠高才有的路 */
    const R = L.sort((a, b) => (a.power === 'mid') - (b.power === 'mid')).slice(0, 2); L.length = 0; L.push(...R);   /* 最多兩個理由，加上承諾和道歉，畫面放得下 */
    const needs = lockOf(S, id) ? 'pbr' : shown(S, id).sp > D.cap.all - debtUse(S) ? 'sp' : null, ask = S.ch ? askOf(S, id) : null;
    if (!c.vow && S.sprint < V3.last && !(S.ch && (needs || (ask && ask.fits === false)))) add('later', 'later', {needs, ...(S.ch ? {ask} : {})});   /* B12 必修 6：排不進下一輪（鎖著、點數不夠）就不給「下一輪做」 */
    add('sorry', 'weak'); return L.map((o, i) => Object.assign({i}, o));
  }
  function answer(S, o, ev) {
    const id = S.push.id, c = S.cards[id], who = S.ch ? 'ceo' : X(S).cards[id].from;
    if (o.id === 'evid') c.shut = 1; if (o.id === 'later') swear(S, id, o.ask ? o.ask.fits : null);
    if (o.power === 'strong' || o.power === 'weak') rel(S, {[who]: D.push[o.power]});
    if (o.power === 'strong' && S.rel[who] >= D.hi) S.nx.help = who; if (o.power === 'weak' && S.rel[who] < D.lo) S.nx.cut = who;
    note(S).push = {who, card: id, opt: o.id, power: o.power, bad: o.bad || null, with: o.card || null};   /* bad：evid 講的壞消息；with：swap、debt 拿來換的卡 */ ev.push({t: 'push', who, power: o.power, card: id, opt: o.id, sp: S.nx.help ? 1 : S.nx.cut ? -1 : 0});
    if (S.rl) return openDaily(S, ev);
    draw(S, ev); S.phase = 'daily';
  }

  /* 這張卡能不能找這個人談：null＝可以。畫面的 need[].why 也讀這個 */
  const dmUsed = S => new Set(S.dm.map(x => x.who)).size;
  const dmWhy = (S, id, who) => { const mine = S.dm.filter(x => x.who === who); return agreed(S, id, who) || mine.some(x => x.card === id) ? 'card-done' : mine.length >= H.same ? 'dm-cards' : !mine.length && dmUsed(S) >= dmMax(S) ? 'dm-max' : null };
  /* ── 動作：先檢查，回傳原因代碼就不動 S ── */
  const introAt = S => D.intro[Math.min(S.act, D.intro.length - 1)];
  const ACT = {
    say(S, a, ev) {
      if (S.phase !== 'intro') return 'phase'; if (!Number.isInteger(a.i) || a.i < 0 || a.i >= introAt(S).n) return 'bad-opt';
      ev.push({t: 'say', act: S.act, i: a.i}); if (S.act < D.intro.length - 1) S.act++; else S.phase = 'prep';
    },
    skip(S) { if (S.phase !== 'intro') return 'phase'; S.phase = 'prep' },
    meet(S, a, ev) {
      if (S.phase !== 'prep') return 'phase'; if (!has(D.meet, a.id)) return 'bad-opt'; if (S.met.includes(a.id)) return 'met';
      const m = D.meet[a.id], c = S.cards[a.card];
      if (m.card) { if (!isSt(S, a.card, 'open')) return 'need-card'; const L = leftOf(S, a.id); if (!L.length || (a.id === 'pbr' ? !L.includes(a.card) : c.known)) return 'card-done' }   /* 還有卡可查時，挑錯卡（問錯方向）照樣開得成、白花力氣 */
      if (D.energy.block.includes(a.id) && level(S) === 'burn') return 'burn';
      if (m.sp && caps(S).room - m.sp < D.cap.min) return 'cap';
      const deep = level(S) === 'great' && D.energy.block.includes(a.id) && gapk(a.card) === a.id && !c.pbr;
      const lost = weary(S) && D.energy.block.includes(a.id) && gapk(a.card) === a.id && rnd(S) < D.energy.miss; S.met.push(a.id); if (S.ch && !S.metAll.includes(a.id)) S.metAll.push(a.id); S.fat = Math.min(D.energy.top, S.fat + costOf(S, a.id)); ev.push({t: 'meet', id: a.id, card: m.card ? a.card : null});
      rel(S, m.rel); fx(S, m.fx, ev, a.id);
      if (a.id === 'pbr') { c.pbr = 1; ev.push({t: 'unlock', card: a.card}) }
      note(S).meets.push({id: a.id, card: m.card ? a.card : null, truth: !lost && m.card && a.id !== 'pbr' && gapk(a.card) === a.id ? truthId(S, a.card) : null, miss: !!m.card && a.id !== 'pbr' && gapk(a.card) !== a.id, tired: !!lost, deep});
      if (lost) ev.push({t: 'miss', id: a.id, card: a.card, why: 'tired'});
      else if (m.card && a.id !== 'pbr') { if (S.ch && a.id === 'spike' && loM(S, 'eng') && gapk(a.card) === a.id) { c.pbr = 1; ev.push({t: 'miss', id: a.id, card: a.card, why: 'half'}) }   /* 林主管只講一半：點數清楚，結果不說 */
        else if (gapk(a.card) === a.id) { c.known = 1; if (S.ch) { c.asked = 1; if (a.id === 'user' && hiM(S, 'design')) { const k = ids(S, 'open').find(k => !S.cards[k].known && gapk(k) === 'user'); if (k) { S.cards[k].known = S.cards[k].asked = 1; ev.push({t: 'truth', card: k, truth: truthId(S, k)}) } } } ev.push({t: 'truth', card: a.card, truth: truthId(S, a.card)}); if (deep) { c.pbr = 1; ev.push({t: 'deep', card: a.card}) } } else ev.push({t: 'miss', id: a.id, card: a.card}) }   /* 問錯方向：什麼都沒查到，精力照花 */
    },
    'prep-done'(S) { if (S.phase !== 'prep') return 'phase'; S.phase = 'plan' },
    back(S) {   /* 排程退回準備：排好的、押注的都清掉；開過的會和花掉的精力不退 */
      if (S.phase !== 'plan') return 'phase'; for (const id of ids(S, 'in')) S.cards[id].st = 'open'; S.pay = []; S.aligns = []; S.bet = null; S.phase = 'prep';
    },
    put(S, a) {
      if (S.phase !== 'plan') return 'phase'; const x = payable(S).find(x => x.src === dsrc(a.card));
      if (x) { if (S.pay.includes(x.src)) return 'need-card'; if (payCost(x) > caps(S).left) return 'cap'; S.pay.push(x.src); return }
      if (!isSt(S, a.card, 'open')) return 'need-card';
      if (lockOf(S, a.card)) return 'pbr'; if (shown(S, a.card).sp > caps(S).left) return 'cap'; S.cards[a.card].st = 'in';
    },
    out(S, a) {
      if (S.phase !== 'plan') return 'phase'; if (S.pay.includes(dsrc(a.card))) { S.pay = S.pay.filter(s => s !== dsrc(a.card)); return } if (!isSt(S, a.card, 'in')) return 'need-card';
      S.cards[a.card].st = 'open'; S.aligns = (S.aligns || []).filter(x => x.card !== a.card); if (S.bet && S.bet.card === a.card) S.bet = null;
    },
    dm(S, a, ev) {   /* 私訊：算找了幾位主管，同一位談第二張起不算次數，一位最多談 same 張。需求方談自己的卡一定同意；反對方沒同意，下一輪可以再談，比較容易點頭 */
      if (!S.ch) return 'bad-act'; if (S.phase !== 'prep') return 'phase'; if (!isSt(S, a.card, 'open')) return 'need-card'; if (!team(S).includes(a.who)) return 'bad-opt'; const c = S.cards[a.card], d = DC.cards[a.card], C = D.chain; const no = dmWhy(S, a.card, a.who); if (no) return no;
      const n = (c.tries = c.tries || {})[a.who] || 0, ok = a.who === d.from || S.rel[a.who] >= C.yes - C.soften * n, hit = a.who === d.oppose, help = a.who === C.cases.who && C.cases.cards.includes(a.card), hint = !ok ? null : help ? 'cases' : !hit ? null : a.card === 'B01' ? 'erp' : a.card === 'B12' ? 'guard' : d.custom ? (S.tpl ? 'tpl' : 'queue') : null;
      c.tries[a.who] = n + 1; if (!talked(S, a.card, a.who)) (c.talk = c.talk || []).push(a.who); if (ok) (c.yes = c.yes || []).push(a.who); if (hint === 'guard') c.plus = 1; if (hint === 'cases') S.flags.cases = S.sprint; if (a.who === 'ceo' && ok) S.ceoOk = S.sprint; if (a.who === d.from) rel(S, {[a.who]: C.ask});
      S.dm.push({card: a.card, who: a.who, ok, role: hit ? 'oppose' : a.who === d.from ? 'ask' : help ? 'help' : null, hint}); const h = note(S); (h.dm = h.dm || []).push(cp(S.dm[S.dm.length - 1])); ev.push(Object.assign({t: 'dm'}, cp(S.dm[S.dm.length - 1])));
    },
    align(S, a) {   /* 再按一次取消。不在名單上的人也選得到：猜錯就浪費一件 */
      if (!D.align.on || S.ch) return 'bad-act'; if (S.phase !== 'plan') return 'phase'; if (!isSt(S, a.card, 'in')) return 'need-card'; if (!team(S).includes(a.who)) return 'bad-opt'; if ((S.cards[a.card].talk || []).includes(a.who)) return 'card-done';
      const L = S.aligns = S.aligns || [], i = L.findIndex(x => x.card === a.card && x.who === a.who); if (i >= 0) { L.splice(i, 1); return } if (L.length >= D.align.max) return 'align-max'; L.push({card: a.card, who: a.who});
    },
    bet(S, a) { if (S.rl) return 'bad-act'; if (S.phase !== 'plan') return 'phase'; if (!isSt(S, a.card, 'in')) return 'need-card'; if (S.cards[a.card].redo) return 'redo'; if (![0, 1, 2].includes(a.stop)) return 'bad-opt'; S.bet = {card: a.card, stop: a.stop} },
    lock(S, a, ev) {
      if (S.phase !== 'plan') return 'phase'; const w = lockWhy(S); if (w) return w;
      S.plan = ids(S, 'in').map(id => ({id, knew: S.cards[id].known, sp: shown(S, id).sp})); S.paid = S.pay.slice(); if (S.rl) { S.payN = {}; for (const x of S.debt) if (S.paid.includes(x.src)) S.payN[x.src] = x.n }   /* 定案時欠多少就還多少，Daily 新欠的不會一起還掉 */
      if (S.rl) for (const x of S.aligns) { const c = S.cards[x.card]; c.talk = (c.talk || []).concat(x.who) }   /* 談過的一直有效，延後的不用重談 */
      for (const p of S.plan) S.cards[p.id].skips = 0; for (const id of ids(S, 'open')) S.cards[id].skips++;
      const Due = S.rl ? dues(S) : Object.keys(S.cards).filter(k => S.cards[k].due === S.sprint).map(id => ({id, st: isSt(S, id, 'in') || isSt(S, id, 'done') ? 'kept' : badOf(S, id) ? 'freed' : 'broken', why: null}));
      for (const id in S.cards) if (S.cards[id].due === S.sprint) {   /* 上一輪答應這一輪做的 */
        const c = S.cards[id], x = Due.find(x => x.id === id), kept = x.st === 'kept', freed = x.st === 'freed'; c.due = 0; if (c.prom && c.prom.st === 'open' && (!kept || c.st === 'done')) { c.prom.st = x.st; if (x.why) c.prom.why = x.why; if (kept) { vow(S, id, true); praise(S, 'kept', X(S).cards[id].from, {card: id}) } } ev.push({t: 'due', card: id, kept: kept || freed, freed, why: x.why}); if (!kept && !freed) { vow(S, id, false); rel(S, {[X(S).cards[id].from]: D.push.broke}) } if (x.why === 'over') rel(S, {[X(S).cards[id].from]: D.chain.over})   /* 明知放不下還答應：失信之外，需求方默契再扣 */
      }
      if (S.ch) { const n = caps(S).left; S.full = n === 0 ? S.full + 1 : 0; S.buf = n >= D.chain.buf ? D.chain.buf : 0 }
      let q = asks(S); if (q && S.ch && hiM(S, 'ceo') && !S.flags.free) { S.flags.free = S.sprint; q = null } const o = {}; for (const id of ids(S, 'open')) { const w = X(S).cards[id].from; if (!S.cards[id].shut && (!q || w !== X(S).cards[q.id].from)) o[w] = D.push.other } rel(S, o);
      if (q) { S.push = {id: q.id}; if (S.ch) S.askId = q.id; S.asker = S.ch ? 'ceo' : X(S).cards[q.id].from; S.phase = 'push' } else { S.asker = null; if (S.rl) openDaily(S, ev); else { draw(S, ev); S.phase = 'daily' } }
    },
    opt(S, a, ev) {
      if (S.phase === 'push') { const o = Number.isInteger(a.i) && reasons(S)[a.i]; return o ? answer(S, o, ev) : 'bad-opt' }
      if (S.phase !== 'daily') return 'phase'; if (S.rl) return dailyOpt(S, a, ev); const o = Number.isInteger(a.i) && X(S).events[S.ev.id].opts[a.i]; if (!o) return 'bad-opt';
      const r = optOf(S, o); fx(S, r.fx, ev, S.ev.id); rel(S, o.rel); pay(S, 'prompt', r.free, ev); owe(S, S.ev.id, r.debt, ev); note(S).event = {id: S.ev.id, opt: a.i, cause: S.ev.cause || null}; if (r.sp) { S.evNext = (S.ev.eat || 0) + r.sp; ev.push({t: 'sp', n: r.sp}) } review(S, ev);
    },
    force(S, a) { if (S.phase !== 'prep' && S.phase !== 'plan') return 'phase'; if (!has(DC.events, a.id)) return 'bad-opt'; S.force = a.id },   /* 只給 QA 模式：下一次 lock 抽到這個事件，不檢查條件 */
    release(S, a, ev) { if (!S.rl) return 'bad-act'; if (S.phase !== 'release') return 'phase'; return release(S, a, ev) },
    stop: (S, a, ev) => S.rl ? 'bad-act' : decide(S, true, ev),
    go: (S, a, ev) => S.rl ? 'bad-act' : decide(S, false, ev),
    next(S, a, ev) {
      if (rvFirst(S) && S.phase === 'review') { S.phase = 'release'; return }   /* 每一輪都開 Release 會議，沒有卡要上線也一樣 */
      if (rvFirst(S) && S.phase === 'release' && !S.settled && !S.rq.length) { wrapUp(S, ev); return }   /* 沒有卡要上線：按下一步散會，先看這一輪的結算，再進下一輪 */
      if (rvFirst(S) ? !(S.phase === 'release' && S.settled) && S.phase !== 'gate' : S.phase !== 'review' && S.phase !== 'gate') return 'phase'; if (S.phase === 'review' && S.res.ask) return 'ask';
      if (over(S, ev)) return; if (S.phase !== 'gate' && D.gate.at[S.sprint]) gate(S, ev); else nextSprint(S, ev);
    }
  };
  /* #OKR 通知：每個動作的 ev 整理成可以直接列出來的紀錄，存在 S，換裝置、重播都一樣。揭曉和它的指標變化併成一則 */
  const ACTS = {fx: 1, reveal: 1, bite: 1, solved: 1, calm: 1, saved: 1};
  function newsOf(S, ev) {
    const L = [], put = o => { L.push(Object.assign({sprint: S.sprint, kind: 'other', src: null, card: null, event: null, flop: null, fx: {}, from: null, opt: null}, o)); return L[L.length - 1] };
    const fixed = {}; for (const e of ev) {
      if (e.t === 'bug' && e.card) fixed[e.card] = e.opt; if (!ACTS[e.t]) continue;   /* fixed：炸了之後選的處理，記在接著的結果那一則 */ const E = e.src && has(DC.events, e.src), C = e.src && has(DC.cards, e.src);
      if (e.t === 'fx') { const b = e.kind === 'bite' && L.find(x => x.kind === 'bite' && x.from && JSON.stringify(x.from) === JSON.stringify(e.from) && !Object.keys(x.fx).length), g = e.kind === 'bug' && L.find(x => x.kind === 'bug' && x.card === e.src); if (g) { for (const k in e.fx) g.fx[k] = (g.fx[k] || 0) + e.fx[k]; if (e.event) (g.extra = g.extra || []).push({event: e.event, fx: cp(e.fx)}) }   /* 同一次炸開只記一則；extra＝裡面有哪些是別的約定多扣的（SLA） */
        else if (b) { b.fx = cp(e.fx); b.src = e.src } else Object.assign(put({kind: e.kind || 'other', src: e.src, card: C ? e.src : null, event: E ? e.src : e.event || null, fx: cp(e.fx), from: e.from ? cp(e.from) : null, opt: e.opt != null ? e.opt : e.kind === 'result' && C && fixed[e.src] || null}), e.diff ? {diff: cp(e.diff)} : {}) }
      else if (e.t === 'reveal' && e.kind === 'bug') put({kind: 'bug', src: e.card, card: e.card, from: cp(e.src)});
      else if (e.t === 'reveal') { const x = L.find(x => x.kind === 'result' && x.card === e.card) || put({kind: 'result', src: e.card, card: e.card, from: cp(e.src), opt: fixed[e.card] || null}); x.flop = e.flop }
      else if (e.t === 'saved') Object.assign(put({kind: 'saved', src: e.why.id || e.why.kind, event: e.event}), {why: cp(e.why), part: e.part});
      else if (e.t === 'calm') put({kind: 'calm', src: e.id, event: e.id}); else put({kind: e.t, src: e.card || e.event, card: e.card, event: e.event, from: cp(e.from)});
    }
    for (const x of L) S.news.push(Object.assign({n: S.news.length + 1}, x));
  }
  /* B14g #OKR 合併：同一張卡同一輪的出包、處理、結果是同一件事。grp＝分組 id（沒有卡的通知不分組）；同組第一則 lead＝1，帶 size（幾則）、kinds（依序）、sum（指標合計），其餘 lead＝0。upkeep／other 不併 */
  /* B14g 季末分享的 PM 類型：判定都在這裡和 D.share。habit＝本季每種習慣做了幾次；score＝次數 ÷ ref；最高的過 min 就是那一型，不然 balanced */
  const HABIT = {research: h => (h.meets || []).filter(m => D.share.research.includes(m.id)).length, align: h => (h.dm || []).length, ship: h => (h.release || []).filter(q => q.how === 'ship' && q.qa !== 'ok').length, debt: h => (h.pay || []).length, omen: h => h.calm ? 1 : 0, yes: h => (h.events || []).filter(e => e.id === 'rush' && D.share.yes.includes(e.opt)).length};
  function shareOf(S) { const C = D.share, n = {}; for (const k in HABIT) n[k] = (S.hist || []).reduce((a, h) => a + HABIT[k](h), 0); const scores = {}; for (const k in C.ref) scores[k] = Math.round(n[k] / C.ref[k] * 100) / 100; const top = Object.keys(scores).sort((a, b) => scores[b] - scores[a])[0]; return {type: scores[top] >= C.min ? top : 'balanced', scores, habit: n} }
  function grpNews(L) { const G = {}; for (const x of L) if (x.card && !['other', 'upkeep'].includes(x.kind)) { x.grp = x.sprint + '|' + x.card; (G[x.grp] = G[x.grp] || []).push(x) } for (const k in G) { const g = G[k], sum = {}; for (const x of g) { x.lead = 0; for (const m in x.fx) sum[m] = (sum[m] || 0) + x.fx[m] } Object.assign(g[0], {lead: 1, size: g.length, kinds: g.map(x => x.kind), sum}) } return L }
  /* 回顧：把通知依「當初那個決定」串起來。只留後面幾輪才回來的，影響大的排前面，一條最多三段 */
  function traceOf(S) {
    const G = {}; for (const x of S.news) { if (!x.from || !x.from.sprint || ['upkeep', 'other'].includes(x.kind)) continue; const k = [x.from.sprint, x.from.step, x.from.card, x.from.event].join('|'); (G[k] = G[k] || {from: cp(x.from), steps: []}).steps.push({sprint: x.sprint, kind: x.kind, card: x.card, event: x.event, flop: x.flop, opt: x.opt, fx: cp(x.fx), ...(x.extra ? {extra: cp(x.extra)} : {})}) }
    const size = t => t.steps.reduce((a, s) => a + Object.values(s.fx).reduce((b, n) => b + Math.abs(n), 0), 0);
    return Object.values(G).filter(t => t.steps.some(s => s.sprint > t.from.sprint || s.kind === 'bug')).sort((a, b) => size(b) - size(a) || a.from.sprint - b.from.sprint).slice(0, 5).sort((a, b) => a.from.sprint - b.from.sprint || a.steps[0].sprint - b.steps[0].sprint).map(t => { const s = t.steps; return {from: t.from, steps: s.length > 3 ? [s[0]].concat(s.slice(-2)) : s} });
  }
  /* 每個動作之後：默契剛升到高、上線數剛到這一關要的，各稱讚一次；開會準備時補上免談的 */
  function after(S, rel0, up0) { const g = Object.keys(D.gate.at).map(Number).find(n => n >= S.sprint), need = D.gate.at[g].flow, up1 = flow(S); if (up0 < need && up1 >= need) praise(S, 'flow', 'ceo', {num: need}); for (const w of H.who) if (rel0[w] < H.hi && hiM(S, w)) praise(S, 'hi', w); if (S.phase === 'prep') waive(S) }
  function act(S, a) {
    const ev = [], keep = S.relD; if (!a || !has(ACT, a.a)) return {ok: false, why: 'bad-act', ev}; const rel0 = S.ch ? cp(S.rel) : null, up0 = S.ch ? flow(S) : 0;
    S.relD = {}; const why = ACT[a.a](S, a, ev); if (why) { S.relD = keep; return {ok: false, why, ev: []} } if (S.ch) after(S, rel0, up0); if (S.rl) { newsOf(S, ev); const h = S.phase !== 'intro' && S.hist.find(h => h.sprint === S.sprint); if (h) h.m = cp(S.m) } if (S.hist0) S.hist0.push(cp(a)); return {ok: true, why: null, ev};   /* hist0：重播用；舊存檔沒有這個欄位，就不記半套 */
  }

  /* 會議按鈕：能不能開、為什麼不能、開完後的精力狀態 */
  /* 這場會現在查得到哪幾張。按鈕（meets）和動作（ACT.meet）都用這一份 */
  const leftOf = (S, id) => ids(S, 'open').filter(k => id === 'pbr' ? !S.cards[k].pbr && !S.cards[k].redo && !S.cards[k].wrap : !S.cards[k].known && (!S.ch || !D.meet[id].card || gapk(k) === id));   /* B12 必修 4：只算這個方法查得到的卡；一張都沒有就不能開 */
  const meets = S => Object.keys(D.meet).map(id => {
    const left = leftOf(S, id);
    const why = S.phase !== 'prep' ? 'phase' : S.met.includes(id) ? 'met' : D.meet[id].card && !left.length ? 'card-done' : D.energy.block.includes(id) && level(S) === 'burn' ? 'burn' : D.meet[id].sp && caps(S).room - D.meet[id].sp < D.cap.min ? 'cap' : null;
    return {id, can: !why, why, risk: !why && level(S) === 'tired' && D.energy.block.includes(id) ? 'tired' : null, deep: !why && level(S) === 'great' && D.energy.block.includes(id), eats: D.meet[id].sp || 0, cost: costOf(S, id), after: lvOf(S, S.fat + (S.met.includes(id) ? 0 : costOf(S, id))), waiting: D.meet[id].card ? left.length : null};   /* waiting：這場會現在查得到幾張，和 left、灰卡同一套；不挑卡的會給 null */
  });

  /* 下一次發布檢查的條件和目前進度。只算已揭曉的：上線的卡一定揭曉過；問停不停的那張還不算 */
  const gateNo = S => Object.keys(D.gate.at).map(Number).find(n => n >= S.sprint);
  function gateReq(S) {
    if (S.rl) {   /* 季末看整季失信；goals 只有季末那次有 */
      const n = gateNo(S), g = D.gate.at[n], end = n === V3.last, cards = L => L.filter(x => has(DC.cards, x)).length, all = S.br.length + S.promise.broken.length;
      return {flow: {need: g.flow, have: flow(S), wait: waits(S).length, burst: burstOf(S).length}, safe: {need: 0, have: 0}, broken: {max: end ? D.release.goal.broken : g.broken, have: end ? all : S.gate ? cards(S.gate.broken) : S.promise.broken.length}, goals: end ? goals(S) : []};
    }
    const g = D.gate.at[gateNo(S)], b = S.gate ? S.gate.broken.filter(x => has(DC.cards, x)) : S.promise.broken;
    return {flow: {need: g.flow, have: flow(S)}, safe: {need: g.safe, have: D.safe.filter(id => isSt(S, id, 'done')).length}, broken: {max: g.broken, have: b.length}};
  }

  /* 這個停損條件分不分得出真相：三種真相的結果都一樣＝false。只在真相揭曉後給 */
  const tell = (id, stop) => new Set(DC.cards[id].sig.map(x => x[stop])).size > 1;

  /* 三個關鍵決定：差距最大的優先，同一張卡只挑一次；不夠三張才重複 */
  /* A4：上線後被打回、延後、炸過、回滾，或它引出的事件、後果扣過分，就不能說順利 */
  const SETTLE = ['drift', 'expect', 'custom', 'gate'];   /* B14b 試玩 3：發布檢查的扣分也列進來，檢查畫面看得到原因 */
  const reworked = (S, id) => (S.hist || []).some(h => (h.release || []).some(q => q.card === id && (q.how !== 'ship' || q.boom))) || !!S.cards[id].blown || S.news.some(x => x.from && x.from.card === id && x.from.sprint < x.sprint && ['bite', 'event', 'bug'].includes(x.kind) && Object.values(x.fx).reduce((a, n) => a + n, 0) < 0);
  function keyLog(S) { const L = S.log.slice().sort((a, b) => b.w - a.w), one = L.filter((x, i) => L.findIndex(y => y.card === x.card) === i); return one.concat(L.filter(x => !one.includes(x))).slice(0, 3) }

  /* 決策紀錄給畫面：還沒結算的那一輪用現況，只給已揭曉的 */
  /* 季末 Retro：只用整季紀錄（S.hist）和卡片上的承諾算，不另外存。回傳 [{id, n, concept}]，id 對 V3T.retro */
  function retroOf(S) {
    const R = D.chain.retro, H = S.hist || [], plan = H.flatMap(h => h.plan || []), rel = H.flatMap(h => h.release || []), meets = H.flatMap(h => h.meets || []), prom = Object.values(S.cards).map(c => c.prom).filter(Boolean);
    const n = {broke: prom.filter(p => p.st === 'broken' && p.why !== 'over').length, over: prom.filter(p => p.why === 'over').length, boom: rel.filter(q => q.boom).length, unaligned: rel.filter(q => q.how === 'ship' && (q.why === 'against' || (q.who || []).length)).length,   /* B14c 試玩 10：只算真的上線的，打回、延後的不算 */
      guess: plan.filter(p => !p.knew).length, rush: plan.filter(p => p.over + (p.eased || 0) > 0).length,   /* 緩衝抵掉的也是超出估點 */ nopay: H.some(h => (h.pay || []).length) ? 0 : 1, tired: meets.filter(m => m.tired).length, nosync: meets.some(m => m.id === 'sync') ? 0 : 1,
      checked: plan.filter(p => p.knew).length, paid: H.reduce((a, h) => a + (h.pay || []).length, 0), calm: H.filter(h => h.calm).length, shipped: up(S).length};
    n.kept = prom.some(p => p.st === 'broken') ? 0 : prom.filter(p => p.st === 'kept').length; n.aligned = H.some(h => (h.unaligned || []).length) || n.unaligned ? 0 : up(S).length;   /* 和季末上線數同一個數字 */
    const ok = id => n[id] >= R.min[id], isGood = id => id === R.fill || R.good.includes(id), one = id => Object.assign({id, n: n[id], concept: R.concept[id]}, isGood(id) ? {good: 1} : {}, id === 'kept' ? {later: prom.filter(p => p.st === 'kept' && p.kind !== 'now').length, now: prom.filter(p => p.st === 'kept' && p.kind === 'now').length} : {}), bad = R.bad.filter(ok).slice(0, R.maxBad), good = R.good.filter(ok), least = R.least[S.gate && S.gate.pass && !(S.end && S.end.kind === 'blow') ? 'pass' : 'miss'];
    if (good.length < least && ok(R.fill)) good.unshift(R.fill); const g = good.slice(0, Math.min(R.maxGood, Math.max(least, R.max - bad.length)));
    return g.concat(bad).slice(0, R.max).map(one);
  }
  function histOf(S) {
    const L = cp(S.hist || []); if (S.phase !== 'intro' && !L.some(h => h.sprint === S.sprint)) L.push({sprint: S.sprint, meets: [], plan: null, pay: [], push: null, bet: null, event: null, calm: null, debt: null});
    for (const h of L) {
      const now = h.sprint === S.sprint;
      if (!h.plan) { const P = S.plan.length ? S.plan.map(p => p.id) : ids(S, 'in'); h.plan = P.map(id => { const c = S.cards[id], p = S.plan.find(p => p.id === id); return {card: id, knew: !!(p ? p.knew : c.known), st: c.st, truth: c.known ? truthId(S, id) : null, over: c.st === 'done' ? c.over : 0} }) }
      if (now) { if (!S.res) h.pay = (S.paid.length ? S.paid : S.pay).map(s => 'D-' + s); h.bet = S.bet ? {card: S.bet.card, stop: S.bet.stop, hit: S.res ? !!S.res.sig : null} : null }
      if (S.rl) for (const p of h.plan) if (!p.truth && S.cards[p.card].known && !now) p.truth = truthId(S, p.card);   /* 上線後才揭曉的，補回那一輪的紀錄 */
      h.gate = has(S.gates || {}, h.sprint) ? S.gates[h.sprint] : null;
    }
    return L;
  }

  /* 每張卡現在的狀態，畫面和文本只讀這個：
     fixed 炸過、修好了，還在線上｜open 還沒談好｜aligned 該談的都點頭了｜rejected 打回（需求方沒談）｜blocked 擋下（反對方沒談、或客戶在罵）｜held 延後、下線重修｜shipped 上線了，等結果；Task 做完也是｜used 有人用｜unused 沒人用｜blown 炸了｜stopped 停掉。
     排進這一輪沒有另外看 st。 */
  function stateOf(S, id) {
    const c = S.cards[id], q = S.phase === 'release' && (S.rq || []).find(q => q.card === id), no = q && (q.block || back(S, q.miss)) && (q.block ? 'blocked' : q.miss.length ? q.miss.some(x => x.role === 'ask') ? 'rejected' : 'blocked' : null), how = S.res && S.res.how && S.res.how[id];
    if (c.blown) return 'blown'; if (c.st === 'stopped') return 'stopped'; if (no) return no;
    if (c.st === 'held') return how === 'rejected' || how === 'blocked' ? how : 'held';
    if (c.st === 'done') return c.wait || !X(S).cards[id].value ? 'shipped' : flopOf(S, id) ? 'unused' : c.burst ? 'fixed' : 'used';
    return needOf(S, id).some(n => !n.soft && !(S.ch ? agreed(S, id, n.who) : aligned(S, id, n.who))) ? 'open' : 'aligned';
  }

  /* 這張卡這一輪的結果是哪一種，畫面照它挑字，不用自己判斷：stopped 停掉｜null 沒上線｜wait 等結果｜blown 炸了｜fixed 炸過修好｜flop 沒人用｜used 有人用｜internal 內部工作，不算上線 */
  const verdict = (S, id) => { const c = S.cards[id]; return c.st === 'stopped' ? 'stopped' : c.blown ? 'blown' : c.st !== 'done' ? null : !X(S).cards[id].value ? 'internal' : c.wait ? 'wait' : flopOf(S, id) ? 'flop' : c.burst ? 'fixed' : 'used' };
  const artOf = (S, e) => e.kind === 'event' && S.ch ? EV[e.key].art : D.release.art[e.kind === 'event' ? e.key : 'bug'];
  function view(S) {
    const plan = S.phase === 'plan', tr = id => S.cards[id].known ? truthId(S, id) : null;
    const V = {
      phase: S.phase, sprint: S.sprint, act: S.act, tut: !!S.tut, gateAt: S.tut ? null : gateNo(S), gateReq: S.tut ? null : gateReq(S), omen: S.omen && !S.dull && ['prep', 'plan'].includes(S.phase) ? {id: S.omen, who: X(S).events[S.omen].who[0]} : null, hist: histOf(S), pick: cp(S.pick),
      metrics: M.map(id => ({id, v: S.m[id], prev: S.prev[id], fail: D.fail[id], goal: S.rl && D.release.goal[id] || null})), cap: caps(S), energy: {lv: level(S), next: lvOf(S, rested(S)), dull: !!S.dull, carry: !!S.carry},
      /* 上線和贏：季末那次檢查要什麼、現在有哪幾項算上線。下一次檢查的進度看 gateReq */
      win: S.tut ? null : {at: V3.last, need: S.rl ? {flow: D.gate.at[V3.last].flow, safe: 0, broken: D.release.goal.broken, ren: D.release.goal.ren, gm: D.release.goal.gm} : cp(D.gate.at[V3.last]), broken: S.rl ? S.br.length + S.promise.broken.length : null, have: S.rl ? up(S) : ids(S, 'done').filter(k => works(S, k)), wait: S.rl ? waits(S) : ids(S, 'done').filter(k => S.cards[k].wait), burst: S.rl ? burstOf(S) : [], drop: S.rl ? dropOf(S) : []}, rl: !!S.rl, debt: {all: debtAll(S), used: S.capDebt, list: cp(S.debt)}, met: S.met.slice(), meets: meets(S), mustShip: D.gate.at[S.sprint] ? Math.max(0, D.gate.at[S.sprint].flow - flow(S)) : 0, aligns: {on: !!D.align.on, max: D.align.max, used: (S.aligns || []).length},
      cards: Object.keys(S.cards).filter(id => !['later', 'gone'].includes(S.cards[id].st)).map(id => {
        const c = S.cards[id], d = X(S).cards[id], r = shown(S, id);
        /* 要對齊的人。默契差的那位不會先講，只看得到「有人有意見」 */
        const need = D.align.on ? needOf(S, id).concat(S.ch && H.cases.cards.includes(id) && !needOf(S, id).some(n => n.who === H.cases.who) ? [{who: H.cases.who, role: 'help', soft: true}] : []).map(n => Object.assign({who: !S.ch && n.role !== 'ask' && S.rel[n.who] < D.lo ? null : n.who, aligned: aligned(S, id, n.who)}, S.rl ? {role: n.role} : {}, S.ch ? {soft: n.soft, ok: agreed(S, id, n.who), why: S.phase !== 'prep' || c.st !== 'open' ? 'phase' : dmWhy(S, id, n.who), free: (c.free || {})[n.who] || null} : {})) : [];   /* free：不用談就同意，start 開局就談好、hi 默契高 */   /* role:'help'＝不用他點頭，找他談有案例（B07、B08 找蘇主管） */
        return {id, src: null, kind: 'card', ...(S.rl ? {state: stateOf(S, id), counts: !d.value || c.known && r.flop ? false : c.st === 'done' ? up(S).includes(id) : null, blown: c.blown || null, burst: c.burst || null, promise: c.prom ? cp(c.prom) : null} : {}), pays: 0, goal: d.value && !(S.rl && c.known && r.flop) ? 'launch' : !S.rl && D.safe.includes(id) ? 'safe' : null, live: works(S, id), wait: !!c.wait, wrap: c.wrap || 0, need, aligned: (S.aligns || []).filter(a => a.card === id).map(a => a.who), debt: debtOf(S, id), mayOwe: c.st === 'done' ? 0 : mayOwe(S, id), spCheck: spCheck(S, id), debtCut: debtCut(S, id), est: c.st === 'done' ? null : estOf(S, id), was: c.pbr && !c.redo && !c.wrap ? est(S, id) : null, arch: S.ch && c.st !== 'done' ? archSp(S, id) : 0, fxRange: rangeOf(S, id), orig: base(S, id).sp, due: c.due === S.sprint, skips: c.skips, from: d.from, sp: r.sp, oneway: !!d.oneway, loud: !!d.loud, value: !!d.value && !r.flop, gap: !c.known, bad: S.rl && c.known ? badOf(S, id) || null : null, gapt: d.gapt, gapk: gapk(id), truth: tr(id), fx: cp(r.fx), tax: cp(r.tax), free: r.cap, st: c.st, lock: lockOf(S, id), isNew: S.sprint > 1 && c.sp === S.sprint && c.st === 'open' && !c.redo && !c.wrap && !(S.ch && S.did[id]), redo: !!c.redo, canBet: plan && !S.rl && c.st === 'in' && !c.redo, links: c.st === 'done' ? [] : cp(linkOf(S, id))};
      }).concat(payable(S).filter(() => ['prep', 'plan', 'push', 'daily'].includes(S.phase)).map(x => locked(S, x)).map(x => ({id: 'D-' + x.src, src: x.src, kind: 'debt', goal: null, live: false, wait: false, wrap: 0, need: [], aligned: [], pays: x.n, debt: 0, debtCut: null, est: null, was: null, due: false, skips: 0, from: 'eng', sp: payCost(x), oneway: false, loud: false, value: false, gap: false, gapt: null, gapk: null, truth: null, fx: {}, tax: {}, free: 0, st: (S.paid.length ? S.paid : S.pay).includes(x.src) ? 'in' : 'open', lock: null, isNew: false, redo: false, canBet: false, links: []}))),
      bet: S.bet && cp(S.bet), canLock: plan && !lockWhy(S), why: plan ? lockWhy(S) : null,
      people: team(S).map(id => ({id, mood: S.rel[id] >= D.hi ? 'hi' : S.rel[id] < D.lo ? 'lo' : 'neutral', dir: Math.sign(S.relD[id] || 0), big: Math.abs(S.relD[id] || 0) >= D.big})),
      scene: null, result: null, gates: cp(S.gates || {}), keys: [], end: S.end && cp(S.end)
    };
    if (S.phase === 'intro') V.scene = {kind: 'intro', id: 'I' + S.act, who: introAt(S).who.slice(), fx: {}, cause: null, eat: 0, opts: Array.from({length: introAt(S).n}, (_, i) => ({i, fx: {}, sp: 0, free: 0, late: 0}))};
    if (S.phase === 'push') V.scene = {kind: 'push', id: S.push.id, who: S.ch ? 'ceo' : X(S).cards[S.push.id].from, skips: S.cards[S.push.id].skips, opts: reasons(S).map(o => Object.assign(o, {info: pushInfo(S, o), miss: o.id === 'later' ? {broken: 1} : null}))};
    if (S.phase === 'daily' && S.rl) { const items = S.evs.map(e => { const E = e.kind === 'event'; return {key: e.key, kind: e.kind, id: E ? e.key : null, card: e.card, pic: artOf(S, e)[0], icon: artOf(S, e)[1], line: E && !S.ch && D.release.line[e.key] || null, who: E ? X(S).events[e.key].who.slice() : ['eng', 'sales'], fx: cp(E ? e.ev.fx : D.release.boom), cause: E ? (e.ev.cause ? cp(e.ev.cause) : null) : cp(e.src), client: E && e.key === 'contract' && (e.ev.cause || {}).card || null, eat: E ? e.ev.eat || 0 : 0, pick: e.pick, ...(S.ch ? {huddle: !E || !!EV[e.key].huddle, by: E ? cp(e.ev.by) : null} : {}), opts: evOpts(S, e).map((o, i) => Object.assign({i}, o, S.ch ? {hurts: e.pick == null ? fit(S, {[e.key]: i}).hurts : []} : {}))} }); V.scene = {kind: 'daily', items, left: items.filter(x => x.pick == null).length, sum: {sp: S.evNext}} }
    else if (S.phase === 'release') V.scene = {kind: 'release', planned: S.plan.map(p => p.id).filter(k => !S.rq.some(q => q.card === k)), who: ['eng', 'sales'].concat([...new Set(S.rq.flatMap(q => q.miss.map(x => x.who)))].filter(w => !['eng', 'sales'].includes(w))), last: S.sprint === V3.last, left: S.rq.filter(q => !q.how).length, items: S.rq.map(q => ({card: q.card, qa: q.qa, why: q.why, missing: cp(q.miss), opts: relOpts(S, q), pick: q.how, boom: boomOf(S, q), debt: q.how || q.block || back(S, q.miss) ? 0 : oweOf(S, q), gap: S.cards[q.card].known ? null : X(S).cards[q.card].gapt || null, risk: finale(S) && !back(S, q.miss) && (q.qa !== 'ok' || q.miss.length) ? health(S, q.miss.length).lv : null, hit: finale(S) && !back(S, q.miss) && (q.qa !== 'ok' || q.miss.length) ? health(S, q.miss.length).hit : null, optInfo: q.how ? null : relInfo(S, q)}))};
    else if (S.phase === 'daily') V.scene = {kind: 'event', id: S.ev.id, who: X(S).events[S.ev.id].who.slice(), fx: cp(S.ev.fx), cause: S.ev.cause ? cp(S.ev.cause) : null, eat: S.ev.eat || 0, opts: X(S).events[S.ev.id].opts.map((o, i) => Object.assign({i}, optOf(S, o)))};
    if (rvFirst(S) && S.phase === 'review') V.result = {askStop: null, settled: false, pays: cp(S.res.pays), gate: null, pending: S.rq.map(q => q.card), made: S.plan.map(p => ({id: p.id, over: S.cards[p.id].over, eased: S.cards[p.id].eased || 0, under: S.cards[p.id].under, debt: S.cards[p.id].owed || 0, willOwe: S.cards[p.id].owe || 0, rush: !!S.cards[p.id].rush})), cards: []};
    else if (S.rl && (S.phase === 'review' || S.phase === 'gate' || rvFirst(S) && S.phase === 'release' && S.settled)) V.result = {askStop: null, ...(rvFirst(S) ? {settled: true} : {}), pays: cp(S.res.pays), gate: S.gate && cp(S.gate), cards: S.res.cards.map(id => { const c = S.cards[id], how = S.res.how[id];
      return {id, state: stateOf(S, id), verdict: verdict(S, id), counts: up(S).includes(id), eased: c.eased || 0, outcome: ({hold: 'held', rejected: 'rejected', blocked: 'blocked', boomed: 'boomed'})[how] || 'launched', hit: (S.res.hit || {})[id] || null, wait: !!c.wait, unaligned: (S.res.blocked[id] || {who: []}).who.slice(), truth: c.st === 'done' && !c.wait && !c.blown ? tr(id) : null, signal: null, st: c.st, over: c.over, under: c.under, debt: c.owed || 0, tell: null, flop: c.st === 'done' && !c.wait && !c.blown ? (flopOf(S, id) ? true : c.burst ? null : false) : null} })};   /* 和 reveal() 同一套：炸過又修好的不說「有人在用」 */
    else if (S.phase === 'review' || S.phase === 'gate') V.result = {
      cards: S.res.cards.concat(S.res.ask || []).map(id => ({id, outcome: (S.res.blocked || {})[id] ? S.res.blocked[id].how : S.cards[id].st === 'done' ? 'launched' : S.res.ask === id ? null : 'stopped', unaligned: (S.res.blocked || {})[id] ? S.res.blocked[id].who.slice() : [], truth: tr(id), signal: S.bet && S.bet.card === id ? !!S.res.sig : null, st: S.cards[id].st, over: S.cards[id].over, under: S.cards[id].under, debt: S.cards[id].st === 'done' ? S.cards[id].owed : 0, tell: S.bet && S.bet.card === id && S.res.ask !== id ? tell(id, S.bet.stop) : null, flop: S.res.ask === id ? null : S.cards[id].st === 'done' && !!real(S, id).flop})), pays: cp(S.res.pays), askStop: S.res.ask, gate: S.gate && cp(S.gate)};
    if (S.rl && !S.tut) { const h = health(S), n = k => (D.release.finale[k]); V.health = {lv: h.lv, hit: h.hit, soft: h.soft, parts: [{id: 'debt', n: h.debt, bad: h.debt * n('debt') >= n('noEval')}, {id: 'eval', n: h.noEval ? 0 : 1, bad: h.noEval}, {id: 'booms', n: h.booms, bad: h.booms > 0}]} } else if (S.rl) V.health = null;
    if (V.health && S.sprint === V3.last) for (const c of V.cards) { const m = c.kind === 'card' && ['open', 'in'].includes(c.st) ? needOf(S, c.id).filter(n => !n.soft && !aligned(S, c.id, n.who)).length : 0; c.risk = c.kind === 'card' && ['open', 'in'].includes(c.st) && !(S.ch && m) && (m || X(S).cards[c.id].value) ? health(S, m).lv : null }
    if (S.ch) V.dues = ['prep', 'plan'].includes(S.phase) ? dues(S) : [];   /* 這一輪到期的承諾，和現在定案的下場 */
    if (V.omen) { const E = X(S).events[S.omen], x = (S.chain || []).find(x => x.ev === S.omen) || {src: {}}, ok = k => has(S.cards, k) && !['done', 'gone'].includes(S.cards[k].st), now = x.due === S.sprint, fix = [].concat((E.omen || {}).put || [], now ? [] : (E.stop || {}).cards || [], now ? [] : (E.cut || {}).cards || []).find(ok) || null;   /* B14e：到期那輪只有 omen.put 當輪排了還算；stop／cut 的卡要上線才算，來不及 */   /* B14b 口風提早透露：哪張卡惹的、做哪張擋得住、誰會反對做那張、開什麼會能減輕 */
      V.hint = {ev: S.omen, card: x.src.card || E.req || null, fix, who: fix ? X(S).cards[fix].oppose || null : null, meet: (now ? (E.omen || {}).meet || [] : E.prep || (E.omen || {}).meet || [])[0] || null} } else V.hint = null;   /* B14e：prep 的會要在口風那輪開才算（hurt 只看上一輪），到期那輪只剩 omen.meet 當輪有效 */
    V.targets = S.tut ? null : {gates: Object.keys(D.gate.at).map(Number).map(n => ({at: n, flow: D.gate.at[n].flow, safe: S.rl ? 0 : D.gate.at[n].safe, broken: S.rl && n === V3.last ? D.release.goal.broken : D.gate.at[n].broken, end: n === V3.last})), ren: S.rl ? D.release.goal.ren : null, gm: S.rl ? D.release.goal.gm : null, broken: S.rl ? D.release.goal.broken : D.gate.at[V3.last].broken, fail: cp(D.fail)};   /* B14：過關目標全部從這裡拿，文字不要寫死數字 */
    if (S.ch) Object.assign(V, {ch: true, next: S.phase === 'end' ? cp(S.next || []) : [], dm: {max: dmMax(S), why: dmMax(S) < H.dm ? 'ceo' : null, left: Math.max(0, dmMax(S) - dmUsed(S)), same: H.same, who: team(S).map(id => ({id, n: S.dm.filter(x => x.who === id).length, open: S.phase === 'prep' && S.dm.filter(x => x.who === id).length < H.same && (S.dm.some(x => x.who === id) || dmUsed(S) < dmMax(S)), offers: ids(S, 'open').concat(ids(S, 'in')).filter(k => DC.cards[k].from === id).map(k => ({id: k, sp: shown(S, k).sp}))})), log: cp(S.dm)}, custom: {n: S.custom, lock: S.capLock, next: Math.min(lockN(S), Math.max(0, D.debt.max - debtAll(S))), full: Math.floor(S.custom / H.custom.per) > 0 && debtAll(S) + lockN(S) > D.debt.max, stuck: S.stuck, tpl: !!S.tpl}, vol: {n: S.vol, max: D.chain.vol}, buf: S.phase === 'plan' ? (V.cap.left >= D.chain.buf ? D.chain.buf : 0) : S.buf});
    V.steps = ['prep', 'plan', 'daily'].concat(rvFirst(S) ? ['review', 'release'] : S.rl ? ['release', 'review'] : ['review']);   /* 這一局的步驟順序 */
    if (S.ch || S.rl && S.tut) {   /* 定案前：排進去的卡，要先問的人還有誰沒點頭。blocked＝連談都沒談，上線時會被打回 */
      const L = plan ? ids(S, 'in').map(id => { const w = needOf(S, id).filter(n => !n.soft && !(S.ch ? agreed : aligned)(S, id, n.who)); return {id, who: w.map(n => n.who), blocked: (!!S.ch || !finale(S)) && w.some(n => !aligned(S, id, n.who)), untalked: w.filter(n => !aligned(S, id, n.who)).map(n => n.who), refused: w.filter(n => aligned(S, id, n.who)).map(n => n.who)} }).filter(x => x.who.length).map(x => Object.assign(x, {kind: x.untalked.length ? 'back' : 'hard'})) : [];   /* B17：back 沒談過，上線時會打回；hard 談了沒同意，可以硬上、扣默契 */
      V.unready = {n: L.length, back: L.filter(x => x.kind === 'back').length, hard: L.filter(x => x.kind === 'hard').length, cards: L}; V.ready = V.canLock && !L.length;
    }
    V.cap.freed = Math.max(0, (S.cap0 == null ? S.capDebt : S.cap0) - S.capDebt); V.cap.nextFreed = S.sprint < V3.last ? Math.max(0, S.capDebt - debtUse(S)) : 0;   /* 比開局多空出幾點；下一輪會比這一輪多空出幾點 */
    V.cap.why = [['debt', debtNow(S)], ['custom', S.capDebt - debtNow(S)]].filter(x => x[1]).map(([why, n]) => ({why, n: -n, who: null})).concat(V.cap.lost.map(x => ({why: x.why, n: -x.n, who: x.who})), V.cap.gain.map(cp));   /* 這一輪容量的全部加減，由上到下，加起來就是 room */
    V.news = S.rl ? grpNews(cp(S.news)) : []; V.share = S.ch && S.phase === 'end' ? shareOf(S) : null;   /* B14g 季末分享：類型 id 給文本寫稱號 */ V.trace = S.rl && S.phase === 'end' ? traceOf(S) : [];
    V.praise = S.ch ? cp((S.praise || []).filter(x => x.sprint === S.sprint)) : [];   /* B14h：這一輪的稱讚；n 遞增，畫面記得演到第幾則就好 */
    V.driftWarn = driftWarn(S);
    V.retro = S.phase === 'end' ? retroOf(S) : null;
    if (S.rl && S.phase === 'end') for (const h of V.hist) for (const p of h.plan || []) { const q = (h.release || []).find(q => q.card === p.card && q.boom); if (q) p.blown = q.boom }   /* 只標炸掉的那一次上線 */
    if (S.rl) {   /* B13 給畫面的欄位：都由規則算，畫面不用自己數 */
      const owedNow = Object.keys(S.cards).filter(k => (S.cards[k].prom || {}).st === 'open' && S.cards[k].due === S.sprint && !['in', 'done'].includes(S.cards[k].st)).map(id => ({id, sp: shown(S, id).sp}));
      V.cap.zero = V.cap.room <= 0; V.cap.hurt = ['prep', 'plan'].includes(S.phase) ? over1(owedNow, Math.max(0, V.cap.left)) : [];   /* A3：這輪可排 0 點；答應這輪做、剩下的點數放不下的卡 */
      V.nextSp = ['push', 'daily', 'review', 'release', 'gate'].includes(S.phase) && S.sprint < V3.last ? (() => { const A = ahead(S), sp = nextRoom(S, 0, A.use); return {sp, low: Math.min(sp, nextRoom(S, A.over, Math.min(D.debt.max, A.use + A.risky))), high: Math.max(sp, nextRoom(S, -A.under, Math.max(0, A.use - A.held))), hurt: over1(owedNext(S), sp)} })() : null;   /* A3：下一輪預計幾點；答應下一輪做、放不下的卡 */
      V.isLast = S.sprint === V3.last;   /* A9 */
      V.say = {n: S.phase === 'release' ? S.rq.length : S.plan.length, turn: S.sprint - 1};   /* B2：這場會講幾張卡、第幾次開（0 起算），文本照這兩個挑句 */
      V.settle = S.news.filter(x => x.sprint === S.sprint && (SETTLE.includes(x.src) || x.kind === 'upkeep' || x.kind === 'late') && Object.values(x.fx).some(Boolean)).map(x => Object.assign({src: x.kind === 'upkeep' || x.kind === 'late' ? x.kind : x.src, card: x.card || null, fx: cp(x.fx), n: x.src === 'custom' ? S.capDebt : x.src === 'drift' ? S.idle : null}, x.src === 'custom' ? {parts: {debt: S.capDebt - (S.capLock || 0), custom: S.capLock || 0, per: D.drift.arch}} : {}));   /* B14c 試玩 9：架構每輪扣 per × 這輪被鎖的點數（技術債＋舊客製），固定公式 */   /* B11：這一輪結算每一筆扣分從哪來 */
      if (S.phase === 'end') V.season = (S.hist || []).map(h => ({sprint: h.sprint, events: (h.events || []).map(e => Object.assign({id: e.id, opt: e.opt}, e.bump ? {bump: e.bump} : {})), release: (h.release || []).map(q => ({card: q.card, how: q.how, boom: q.boom || null})), news: S.news.filter(x => x.sprint === h.sprint && !['other', 'upkeep'].includes(x.kind)).map(x => x.n)}));   /* A4：季末時間線，每一輪都列 */
    }
    if (S.phase === 'end') V.keys = keyLog(S).sort((a, b) => a.sprint - b.sprint).map(({sprint, card, knew, bet, then, truth, boom}) => ({sprint, card, knew, bet, then: then === 'good' && S.rl && reworked(S, card) ? 'rework' : then, truth: boom && !knew ? null : truth, ...(S.rl ? {state: stateOf(S, card)} : {}), boom: boom || null, tell: bet == null ? null : tell(card, bet)}));
    return V;
  }

  const V3 = {last: 6, fresh, act, view, fit, chain: DC}; root.V3 = V3; if (typeof module !== 'undefined' && module.exports) module.exports = V3;
})(typeof window !== 'undefined' ? window : globalThis);
