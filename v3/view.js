/* V3 畫面：只讀 V3.view(S) 和 V3T，不直接讀 S。 */
(function () {
  const app = document.getElementById('app'), live = document.getElementById('live');
  const ART = 'img/art/', X = () => window.V3T, U = () => X().ui, IMM = () => (X().imm || {});
  /* 新圖切好前沿用舊圖：有沒有圖看 img/art/index.js */
  const has = n => (window.ART || []).includes(n), pic = (n, fb) => has(n) ? n : fb, mad = id => has(id + '-no') ? 'no' : 'lo';
  const EVPIC = {E01: 'ev-bigclient', E02: 'ev-data-down', E03: 'ev-complaint', E04: 'ev-legal', E05: 'ev-scope', E06: 'ev-data-up', E07: 'ev-overtime', E08: 'ev-data-up', E09: 'ev-bug', E10: 'ev-bigclient', E11: 'ev-fork', E12: 'ev-data-up'};
  const WHY = c => (X().why || {})[c] || '現在不能這樣做。', LOST = c => (X().capLost || {})[c] || '其他占用', SRC = () => X().src || {};
  const PU = () => X().push, DEBT = () => X().debt, KT = () => X().card;
  const STEPS = ['排卡', '停損'];
  /* 缺口分類：部門 icon＋文字 */
  const GAPI = {client: 'd-research', data: 'd-data', legal: 'd-legal', tech: 'd-eng'};
  const MEET = {user: 'd-research', data: 'd-data', legal: 'd-legal', spike: 'd-eng', pbr: 'm-spec', sync: 'm-users'};
  const gapt = c => (X().gapt || {})[c.gapt] || {name: c.gapt, where: ''};
  const gapTag = c => { const g = c.gap && GAPI[c.gapt]; return g ? `<em class="gapt ${c.gapt}">${ico(g)}${esc(gapt(c).name)}</em>` : '' };
  let S = null, step = 0, betCard = null, meet = null, note = '', reply = null, sure = false, held = null, log = [], backAsk = false, flt = 'all', bflt = 'all', planView = 'list', matCard = null;
  const GATES = [2, 4, 6];
  /* 知識庫的「回到遊戲」靠這個知道回哪一頁，預設回 v3.html */
  try { sessionStorage.setItem('twpg-game', 'v3.html') } catch (e) {}
  /* 頭像每次重畫都會用到，先載好，才不會閃空白圓圈 */
  const warm = ['pm', 'ceo', 'sales', 'eng', 'design', 'cs'].flatMap(id => ['neutral', 'hi', 'lo'].map(m => `${id}-${m}`).concat(`v3-body-${id}`, id === 'pm' ? ['pm-z1', 'pm-z3'] : []).map(n => Object.assign(new Image(), {src: `${ART}${n}.webp`})));
  const open = new Set(), sel = {bg: 'general', tie: 'design'};
  let term = '', askNew = false, tut = false, panel = null, opener = null, report = '', shareCopied = false, known = new Set();
  /* chan＝中央顯示哪個頻道；chats＝開著的私訊；huddle＝開會中；meTip＝頭像的精神說明；news＝#OKR 的通知 */
  /* picks＝Daily 每張卡選了第幾個；ships＝Release 每張上線或延後；送出前只記在畫面 */
  let picks = {}, ships = {}, huddled = 0;
  /* 事件鏈這一局（v.ch）：事件文字在 V3T.chain，選項用 id 對 */
  let CH = false;
  const events = () => (CH && (X().chain || {}).events) || X().events || {};
  let chan = 'main', dmWho = null, dmDraft = {}, dmSeen = {}, chats = [], introIdx = 0, finStep = 0, huddle = false, meTip = false, news = {list: [], seen: 0}, meetNotice = [];
  const store = {get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, x) => { try { localStorage.setItem(k, x) } catch (e) {} }};
  /* 本機存檔名稱都用 v3Save.NS 開頭，試玩版 A、B 才不會互蓋；玩家偏好存在獨立鍵 PREF，不動存檔 S */
  const NS = (window.v3Save || {}).NS || 'twpg-v3b:', PLAYED = NS + 'played', NEWS = NS + 'news', OKR = NS + 'okr', TIPS = NS + 'tips', PREF = NS + 'prefs', KB_RET = NS + 'kbReturn';
  const sysReduce = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) } catch (e) { return false } };
  const prefLoad = () => { const def = {sound: false, reduceMotion: sysReduce()}; try { const p = JSON.parse(store.get(PREF)); return p && typeof p === 'object' ? Object.assign(def, p) : def } catch (e) { return def } };
  let prefs = prefLoad();
  const applyPrefs = () => { if (prefs.reduceMotion) document.documentElement.dataset.motion = 'reduce'; else delete document.documentElement.dataset.motion; if (window.v3Sfx) v3Sfx.set(!!prefs.sound) };
  const sfx = k => { if (window.v3Sfx && prefs.sound) v3Sfx.play(k) };
  const prefSave = () => { store.set(PREF, JSON.stringify(prefs)); applyPrefs() };
  applyPrefs();
  const newsLoad = () => { try { const n = JSON.parse(store.get(NEWS)); return n && Array.isArray(n.list) ? n : {list: [], seen: 0} } catch (e) { return {list: [], seen: 0} } };
  const newsSave = () => { if (!tut) store.set(NEWS, JSON.stringify(news)) };
  /* 規則給的通知（v.news）加上本機記的攻防回應、連動 */
  const newsCount = () => news.list.length + (S ? V3.view(S).news.length : 0);
  const unread = () => Math.max(0, newsCount() - news.seen);
  const chansFor = v => v && v.phase === 'plan' ? ['main', 'okr', 'saved', 'new'] : ['main', 'plan', 'okr', 'saved', 'new'];

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
  /* 安全讀鍵：用 in 避開 v3t-watch Proxy 誤報缺鍵 */
  const hasKey = (o, k) => !!(o && typeof o === 'object' && k != null && k in o);
  const pickKey = (o, k) => hasKey(o, k) ? o[k] : null;
  const DM_KB = {refuse: ['trust-bank', 'stakeholder'], wrong: ['stakeholder-map', 'stakeholder'], low: ['conflict', 'expectation-mgmt']};
  const kbHref = id => id ? `learn.html#${encodeURIComponent(id)}` : 'learn.html';
  const kbConcepts = (ids, max = 1) => {
    const C = window.CONCEPTS || {};
    return [...new Set((ids || []).filter(id => id && hasKey(C, id) && C[id]))].slice(0, max);
  };
  function kbTip(ids, hint, opts = {}) {
    const C = window.CONCEPTS || {}, pre = pickKey(U(), 'learnMore') || '';
    const head = hint ? `<div class="kb-tip-head">${ico('nav-learn')}<span class="kb-tip-hint">${esc(hint)}</span></div>` : ico('nav-learn');
    if (opts.homeLink) {
      const lbl = opts.linkLabel || '';
      if (!hint || !lbl) return '';
      return `<div class="kb-tip${opts.cls ? ' ' + opts.cls : ''}" data-testid="kb-tip">${head}<div class="kb-tip-links"><a class="kb-tip-link" href="learn.html" target="_blank" rel="noopener">${esc(lbl)} <span aria-hidden="true">↗</span></a></div></div>`;
    }
    const list = kbConcepts(ids, opts.max || 1);
    if (!list.length || (!hint && !opts.allowNoHint)) return '';
    const preBase = pre.replace(/[：:]\s*$/, '');
    const preEl = pre && (!hint || !preBase || !hint.includes(preBase)) ? `<span class="kb-tip-pre">${esc(pre)}</span>` : '';
    const links = list.map(id => `<a class="kb-tip-link" href="${kbHref(id)}" target="_blank" rel="noopener">${esc(C[id])} <span aria-hidden="true">↗</span></a>`).join('');
    return `<div class="kb-tip${opts.cls ? ' ' + opts.cls : ''}" data-testid="kb-tip">${head}<div class="kb-tip-links">${preEl}${links}</div></div>`;
  }
  function dailyKbTip(it) {
    const L = window.V3L || {}, LH = pickKey(X(), 'learnHint');
    if (!it || !LH) return '';
    if (it.kind === 'bug') {
      const cIds = pickKey(L.cards, it.card), cHint = pickKey(pickKey(LH, 'cards'), it.card);
      if (cIds && cHint) return kbTip(cIds, cHint, {max: 1});
      const bHint = pickKey(LH, 'bug');
      return bHint ? kbTip(['incident-mgmt'], bHint, {max: 1}) : '';
    }
    return kbTip(pickKey(L.events, it.id), pickKey(pickKey(LH, 'events'), it.id), {max: 1});
  }
  function dmKbTip(v, id, p) {
    if (tut || !v.ch) return '';
    const myLog = ((v.dm && v.dm.log) || []).filter(x => x.who === id);
    const kind = myLog.some(x => x.role === 'oppose' && !x.ok) ? 'refuse'
      : myLog.some(x => x.role === null) ? 'wrong'
      : p && p.mood === 'lo' ? 'low' : null;
    if (!kind) return '';
    const L = window.V3L || {}, LH = pickKey(X(), 'learnHint');
    const ids = pickKey(pickKey(L, 'dm'), kind) || DM_KB[kind];
    return kbTip(ids, pickKey(pickKey(LH, 'dm'), kind), {max: 1, cls: 'kb-tip-dm'});
  }
  /* 文字一律從 V3T 讀；還沒到的用 id 代替 */
  const cast = id => (X().cast || {})[id] || {name: id, role: ''};
  const debtName = src => src === 'prompt' ? DEBT().promptShort : ((X().cards || {})[src] || events()[src] || {name: src}).name;
  const debtTitle = src => src === 'prompt' ? DEBT().prompt : DEBT().event[src] || DEBT().card(debtName(src));
  const C = id => String(id).startsWith('D-') ? {name: debtTitle(String(id).slice(2)), truth: {}, stops: []} : (X().cards || {})[id] || {name: '新需求（說明補上中）', truth: {}, stops: []};
  const met = id => ((X().metrics || {})[id] || {name: id}).name;
  const meeting = id => (X().meetings || {})[id] || {name: id, lines: []};
  const truth = id => (id && (C(String(id).split('-')[0]).truth || {})[id]) || {find: '', signal: ''};
  const stopText = (card, i) => (C(card).stops || [])[i] || '停損條件 ' + 'ABC'[i];
  const line = l => { const [who, ...t] = String(l).split('|'); return {who: t.length ? who : 'pm', text: t.length ? t.join('|') : who} };
  const face = (id, size, mood) => `<img class="face" src="${ART}${(X().cast || {})[id] ? id : 'pm'}-${mood || 'neutral'}.webp" alt="${esc(cast(id).name)}" width="${size}" height="${size}">`;
  /* data 值給 false＝停用 */
  const btn = (label, data, cls) => `<button type="button" class="${cls || ''}" ${Object.entries(data).map(([k, v]) => v === false ? 'disabled' : v === true ? '' : `data-${k}="${esc(v)}"`).join(' ')}>${label}</button>`;
  const cardName = id => `<b>${esc(C(id).name)}</b>`;
  const moodOf = (v, id) => (v.people.find(p => p.id === id) || {}).mood;
  const says = (v, L, mood) => L.map(l => { const x = line(l); return `<div class="msg">${face(x.who, 40, mood ? mood(x.who) : moodOf(v, x.who))}<p><b>${esc(cast(x.who).name)}<small>${esc(cast(x.who).role)}</small></b>${esc(x.text)}</p></div>` }).join('');
  const signed = n => (n > 0 ? '+' : '') + n;
  const effects = f => Object.entries(f || {}).map(([k, n]) => `${met(k)} ${signed(n)}`).join('、');
  const gname = id => (U().gateItem || {})[id] ? esc(U().gateItem[id]) : (X().metrics || {})[id] ? esc(met(id)) : cardName(id);
  const srcName = id => SRC()[id] || ((X().cards || {})[id] ? C(id).name : events()[id] ? events()[id].name : (X().meetings || {})[id] ? X().meetings[id].name : '突發狀況');
  /* 發布檢查的三個條件和目前進度 */
  /* 押的停損條件分不分得出真相；null＝沒押或還沒決定 */
  const noTell = x => x.tell === false ? `<p class="sig">${esc(X().end.noisy)}</p>` : '';
  const flowReq = (h, n, w) => U().req((U().gateItem || {}).flow, h, n) + (w ? `（${U().wait} ${w}）` : '');
  const reqs = v => { const q = v.gateReq; if (!q) return []; const t = U().gateItem || {};
    return [['flow', q.flow.have >= q.flow.need, flowReq(q.flow.have, q.flow.need, q.flow.wait)], q.safe.need && ['safe', q.safe.have >= q.safe.need, U().req(t.safe, q.safe.have, q.safe.need)], ['broken', q.broken.have <= q.broken.max, U().reqMax(q.broken.have, q.broken.max)]].concat((q.goals || []).map(g => [g.id, g.ok, U().reqGoal(met(g.id), g.have, g.need)])).filter(Boolean) };
  const reqList = v => `<ul class="req" aria-label="${esc(X().gate.title)}條件">${reqs(v).map(([, ok, t]) => `<li class="${ok ? 'ok' : ''}">${ok ? '✓' : '○'} ${esc(t)}</li>`).join('')}</ul>`;
  /* 一格一個 Sprint；旗子＝那一輪結束要發布檢查 */
  const track = v => `<ol class="sprints" aria-hidden="true">${Array.from({length: V3.last}, (_, i) => `<li class="${i + 1 < v.sprint ? 'past' : i + 1 === v.sprint ? 'now' : ''}${GATES.includes(i + 1) ? ' gate' : ''}">${i + 1}${GATES.includes(i + 1) ? '⚑' : ''}</li>`).join('')}</ol>`;
  const ico = n => `<img class="ic" src="${ART}${n}.webp" alt="" width="20" height="20">`;
  const MICON = {ren: 'm-users', gm: 'm-revenue', arch: 'm-eng', trust: 'm-sentiment'};
  /* 精神狀態掛在自己的頭像上：great／ok／tired／burn 四級。great 要 energy.great.on 才會出現 */
  const MOOD = {great: 'hi', ok: 'neutral', tired: 'z1', burn: 'z3'};
  const me = v => { const IH = IMM().hud || {}, lvWord = (U().mood4 || {})[v.energy.lv] || v.energy.lv, lvFull = (U().energy || {})[v.energy.lv] || lvWord, great = v.energy.lv === 'great' && X().great;
    const dot = {great: '✦', ok: '✓', tired: '•', burn: '!'}[v.energy.lv] || '•';
    const sprintTxt = IH.sprintOf ? IH.sprintOf(v.sprint, V3.last) : U().sprint(v.sprint);
    const aria = IH.meAria ? IH.meAria(lvFull, v.sprint, V3.last) : lvFull;
    const popTitle = IH.energyTitle ? IH.energyTitle(lvWord) : lvFull;
    const popDesc = (IH.energyPop || {})[v.energy.lv] || tx('tips').energy;
    return `<span class="me ${esc(v.energy.lv)}${meTip ? ' show' : ''}"><button type="button" data-ui="me" data-testid="avatar" aria-expanded="${meTip}" aria-describedby="metip" aria-label="${esc(aria)}"><span class="av-wrap">${face('pm', 46, MOOD[v.energy.lv])}<span class="lv-dot" aria-hidden="true">${dot}</span></span><span class="me-txt"><b>${esc(lvFull)}</b><small>${esc(sprintTxt)}</small></span></button><span class="metip" id="metip" role="tooltip"><b>${esc(popTitle)}</b>${great ? `<span>${esc(line(great).text)}</span>` : ''}${esc(popDesc)}</span></span>` };
  const chanName = (id, v) => { const NC = (IMM().nav || {}).chans || {}; if (id === 'plan') return NC.plan || tx('steps').plan; if (id === 'main' && v) { if (v.phase === 'plan') return NC.plan || tx('steps').plan; if (v.phase === 'prep') return NC.prep || tx('chan').main } return tx('chan')[id] };
  const chanBtn = (v, id) => { const n = id === 'okr' ? unread() : id === 'saved' ? clueKeys(v).filter(k => !known.has(k)).length : 0;
    const ch = {main: v && v.phase === 'plan' ? 'ch-backlog' : 'ch-main', plan: 'ch-backlog', new: 'ch-newcomers'}[id];
    return btn(`<span>${has(ch) ? ico(ch) : '# '}${esc(chanName(id, v))}</span>${n ? `<b class="badge" aria-label="${n}">${n}</b>` : ''}`, {ui: 'chan', id}, id === chan ? 'sel' : '').replace('<button', `<button aria-current="${id === chan ? 'page' : 'false'}"`) };
  const danger = x => x.v - x.fail <= 10;
  const endBad = (v, m) => { const K = v.end || {}, g = ((K.gate && K.gate.goals) || []).find(x => x.id === m.id), need = g ? g.need : v.win && v.win.need && v.win.need[m.id] != null ? v.win.need[m.id] : (m.goal != null && K.kind !== 'tut' ? m.goal : null);
    return !!(K.fail === m.id || (K.why || []).some(x => x.id === m.id) || (g && !g.ok) || (K.kind !== 'blow' && !g && !(K.why || []).length && need != null && m.v < need)) };
  const metDanger = (v, x) => v && v.phase === 'end' ? endBad(v, x) : danger(x);
  const shareStoryTxt = v => { if (!v || !v.win) return ''; const IF = IMM().finale || {}, have = v.win.have.length, need = v.win.need.flow;
    return 'shareStory' in IF && typeof IF.shareStory === 'function' ? IF.shareStory(have, need) : `${(IMM().okr && IMM().okr.tier1 ? IMM().okr.tier1.storyTitle : tx('dash').story)} ${have}/${need}` };
  const spNow = v => `SP 已排 <b>${v.cap.used}</b>／可用 <b>${v.cap.room}</b>`;
  const gateWhen = v => v.gateAt === v.sprint ? `這一輪結束就${X().gate.title}` : v.gateAt ? `下次${X().gate.title}：${U().sprint(v.gateAt)}` : '';
  /* 這一輪走到哪一步。Release 只有新規則才有 */
  const stepNow = v => v.phase === 'push' ? 'plan' : v.phase === 'gate' ? ((v.steps || [])[v.steps ? v.steps.length - 1 : 0] || 'review') : v.phase;
  const flow = v => { const ids = v.steps || ['prep', 'plan', 'daily', 'review'], at = ids.indexOf(stepNow(v)), F = IMM().flow || {}, T = F.steps || tx('steps');
    return `<ol class="flow" aria-label="這一輪的步驟">${ids.map((id, i) => `<li class="${i < at ? 'past' : i === at ? 'now' : ''}"${i === at ? ' aria-current="step"' : ''}>${esc(F.stepNum ? F.stepNum(i + 1, T[id] || tx('steps')[id]) : (T[id] || tx('steps')[id]))}</li>`).join('')}</ol>` };
  /* 全站一致：右上固定 ⚙️ 設定鈕，沿用 [data-ui=panel][data-id=menu] */
  const gear = () => { const ST = IMM().settings || {}, lbl = ST.gearAria || tx('menu').title;
    return btn(`${ico('nav-settings')}<span class="sr">${esc(lbl)}</span>`, {ui: 'panel', id: 'menu'}, 'gear gear-top').replace('<button', `<button title="${esc(lbl)}" aria-label="${esc(lbl)}"`) };
  const topGear = () => `<div class="top-floating-gear">${gear()}</div>`;
  function hud(v, opt) {
    const o = opt || {}, IH = IMM().hud || {}, okrS = IH.okrShort || {};
    const m = v.metrics.map((x, i) => `<span class="m${metDanger(v, x) ? ' danger' : ''}" title="${esc(met(x.id))}">${ico(MICON[x.id] || 'm-goal')}<span class="lbl">${esc(okrS[x.id] || met(x.id))}</span><b${i === 0 ? ' data-testid="hud-okr-value"' : ''}>${x.v}</b></span>`).join('');
    const label = v.metrics.map(x => (IH.okrAria && IH.okrAria[x.id] ? IH.okrAria[x.id](x.v, metDanger(v, x)) : `${met(x.id)} ${x.v}`)).join('；');
    const okrEl = o.staticOkr
      ? `<div class="okr" data-testid="hud-okr" role="group" aria-label="${esc(label)}">${m}</div>`
      : btn(m, {ui: 'chan', id: 'okr', testid: 'hud-okr'}, 'okr').replace('<button', `<button aria-label="${esc(label)}"`);
    const mobDm = team(v).map(id => { const p = v.people.find(x => x.id === id) || {}, rp = rapportOf(p), M = ((IMM().dm || {}).mood || {})[rp.key] || {}, isOn = chan === 'dm' && dmWho === id, unDm = dmUnread(v, id);
      return btn(`${face(id, 18, rp.mood)}<span>${esc(cast(id).name)}</span>${rp.cls !== 'mid' ? `<span class="m-ind m-${rp.cls}" aria-hidden="true">${esc(M.icon || '')}</span>` : ''}${unDm ? '<span class="dm-dot" aria-hidden="true"></span>' : ''}`, {ui: 'dm', id}, `mob-dm m-${rp.cls}${isOn ? ' sel on' : ''}${unDm ? ' has-dot' : ''}`).replace('<button', `<button aria-current="${isOn ? 'page' : 'false'}"`) }).join('');
    const mob = o.lite ? '' : `<div class="mob-bar"><nav class="tabs" data-testid="tabs" aria-label="${esc((IMM().nav || {}).chansHead || '')}">${chansFor(v).map(id => chanBtn(v, id)).join('')}<span class="who5" data-testid="who5">${mobDm}</span></nav></div>`;
    return `<header class="hud${o.lite ? ' hud-lite' : ''}" data-testid="topbar">${me(v)}${okrEl}<div class="hud-right">${gear()}</div>${mob}</header>`;
  }
  /* 底列：只放該階段進度、SP 能量條（整合可用／已排／舊客製鎖／緩衝，全讀規則欄位）、右下唯一主 CTA */
  function foot(v) {
    const K = v.cap || {all: 0, room: 0, used: 0, left: 0}, SP = IMM().sp || {}, FC = (IMM().flow || {}).cta || {};
    const customLock = v.custom ? v.custom.lock : 0, buf = v.buf != null ? v.buf : 0, freed = K.freed || 0;
    const isPlan = chan === 'main' && v.phase === 'plan';
    const slots = Array.from({length: K.all}, (_, i) => `<i class="${i < K.used ? 'used' : i >= K.room ? 'lock' : buf > 0 && i >= K.room - buf ? 'buf' : freed > 0 && i >= K.room - buf - freed ? 'freed' : ''}"></i>`).join('');
    const why3 = (K.why || []).map(x => ({t: (x.who && (x.why === 'cut' || x.why === 'help') ? cast(x.who).name : '') + (X().capWhy[x.why] || LOST(x.why)), n: x.n}));
    const sum = `${K.all}${why3.map(x => ` ${x.n > 0 ? '＋' : '−'} ${x.t} ${Math.abs(x.n)}`).join('')}`;
    const spAria = SP.barAria ? SP.barAria(K.room, K.used, customLock, buf) : `${K.used}/${K.room}`;
    const spHead = isPlan
      ? `<p class="sp-eq" data-testid="cap-line">${esc(sum)} ＝ <b>${esc(SP.avail || '可用')} ${K.room} SP</b>・${esc(SP.used || '已排')} ${K.used}</p>`
      : `<span class="sp-sum">${esc(SP.summary ? SP.summary(K.room, K.used) : `${K.used}/${K.room}`)}</span>`;
    const lockTag = customLock > 0 ? `<span class="tag ${v.custom && v.custom.full ? 'warn' : 'lock-t'}" title="${esc((tx('strip') || {}).customTip || '')}"><span aria-hidden="true">🔒</span>${esc(SP.lockTag ? SP.lockTag(customLock) : '')}</span>` : '';
    const bufTag = v.ch ? `<span class="tag ${buf > 0 ? 'warn buf-ok' : 'danger'}"${buf > 0 ? ' data-testid="buf-tag"' : ''} title="${esc((tx('strip') || {}).bufTip || '')}">${buf > 0 ? `<span aria-hidden="true">🛡</span>${esc(SP.bufOk ? SP.bufOk(buf) : '')}` : esc(SP.bufNone || '')}</span>` : '';
    const ins = isPlan ? v.cards.filter(c => c.st === 'in') : [], open1 = isPlan && v.ready === false && v.unready ? v.unready.n : 0;
    const planSt = isPlan ? `<div class="plan-foot-st">${open1 ? `<p class="warn">${ico('st-warn')}${esc(U().unready(open1))}</p>` : ''}<p class="todo" data-testid="plan-todo">${!ins.length && v.canLock ? esc(U().empty) : v.canLock && v.ready !== false ? '✓ 可以定案' : esc(v.why ? WHY(v.why) : '')}</p></div>` : '';
    const meter = `<div class="sp-meter" data-testid="sp-meter" data-used="${K.used}" data-room="${K.room}" aria-label="${esc(spAria)}"><div class="sp-meta">${spHead}${lockTag}${bufTag}</div><div class="sp-slots" aria-hidden="true">${slots}</div>${planSt}</div>`;
    const prog = `<div class="phase-progress" data-testid="phase-progress">${flow(v)}</div>`;
    let cta = '';
    if (chan !== 'main') cta = btn(esc(v.phase === 'plan' ? (FC.backPlan || U().phase.plan) : v.phase === 'prep' ? (FC.backPrep || U().phase.prep) : (FC.backNow || U().next)), {ui: 'back-main'}, 'gbtn cta');
    else if (v.phase === 'prep') cta = btn(esc(FC.prep || U().prepDone), {a: 'prep-done'}, 'gbtn cta');
    else if (v.phase === 'plan') cta = btn(esc(FC.plan || U().lockPlan), {a: 'lock', off: !!v.canLock}, 'gbtn cta lock') + (!v.rl && step < 1 ? btn('下一步：' + STEPS[step + 1], {ui: 'step', i: step + 1}, 'gbtn cta next') : '');
    return `<footer class="foot" data-testid="bottombar"><div class="foot-mid">${meter}${prog}</div>${cta ? `<div class="foot-cta">${cta}</div>` : ''}</footer>`;
  }
  /* 提示列：只說下一步能做什麼；每種情境第一次打開，看過收起，卡住再出現 */
  const tipsSeen = () => { try { return JSON.parse(store.get(TIPS)) || [] } catch (e) { return [] } };
  const tipKey = v => {
    const ins = v.cards.filter(c => c.st === 'in').length, main = v.phase !== 'plan' ? v.phase : !ins ? 'put' : !v.rl && !v.bet ? 'bet' : 'lock';
    const extra = clueKeys(v).some(k => !known.has(k)) ? 'clue' : unread() ? 'news' : null;
    return tipsSeen().includes(main) && extra && !tipsSeen().includes(extra) ? extra : main };
  let tipAt = null, tipOpen = false, idle = 0;
  const tipBar = v => { const k = !tut && tipKey(v), t = k && tx('tipbar')[k]; if (!t) return '<span class="tipbar"></span>';
    if (k !== tipAt) { const seen = tipsSeen(); if (tipAt && !seen.includes(tipAt)) store.set(TIPS, JSON.stringify(seen.concat(tipAt))); tipAt = k; tipOpen = !tipsSeen().includes(k) }
    return `<div class="tipbar${tipOpen ? ' open' : ''}">${btn(`${ico('st-info')}<span class="sr">提示</span>`, {ui: 'tip'}).replace('<button', `<button aria-expanded="${tipOpen}"`)}<p>${esc(t)}</p></div>` };
  const showTip = on => { tipOpen = on; const b = document.querySelector('#app div.tipbar'); if (b) { b.classList.toggle('open', on); b.querySelector('button').setAttribute('aria-expanded', on) } };
  const waitStuck = () => { clearTimeout(idle); idle = setTimeout(() => showTip(true), 25000) };
  /* 動作回饋：非會議畫面最多一行，不擋操作；會議／Huddle 改用內嵌 .meet-notice，不跳浮動通知 */
  const toaster = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'toast'})); toaster.setAttribute('role', 'status');
  let toastTimer = 0;
  const inMeet = v => !!v && chan === 'main' && (['daily', 'push', 'release', 'review', 'gate'].includes(v.phase) || (v.phase === 'prep' && (huddle || !!meet)));
  const toast = L => { clearTimeout(toastTimer); const v = S ? V3.view(S) : null, ph = v ? v.phase : ''; if (!v || (ph === 'end' && !tut && finStep < 2) || inMeet(v)) L = []; else L = L.slice(0, 1); toaster.dataset.phase = ph; toaster.innerHTML = L.map(t => `<p>${t}</p>`).join(''); toaster.classList.toggle('on', !!L.length); toaster.classList.toggle('low', ['release', 'end', 'push', 'gate'].includes(ph)); if (L.length) toastTimer = setTimeout(() => toast([]), ['prep', 'plan'].includes(ph) ? 1800 : 2600) };
  const dmUnread = (v, id) => !(chan === 'dm' && dmWho === id) && talkLog(v, id).length > (dmSeen[id] || 0);
  const team = v => v.people.map(p => p.id);
  /* 默契 65／35 的提示：只放在 i 圖示裡 */
  const relTip = v => v.ch ? info(U().relTip) : '';
  const arrow = p => p.dir ? `<i class="${p.dir > 0 ? 'up' : 'down'}" role="img" aria-label="好感${p.big ? '明顯' : ''}${p.dir > 0 ? '上升' : '下降'}">${(p.dir > 0 ? '▲' : '▼').repeat(p.big ? 2 : 1)}</i>` : '';
  /* 默契三級視覺：直接讀規則 v.people[].mood（hi≥65／neutral 35-64／lo<35），零數字、不自算 */
  const rapportOf = p => { const m = (p || {}).mood || 'neutral'; return m === 'hi' ? {lv: '3', cls: 'hi', key: 'hi', mood: 'hi'} : m === 'lo' ? {lv: '1', cls: 'lo', key: 'lo', mood: 'lo'} : {lv: '2', cls: 'mid', key: 'mid', mood: 'neutral'} };
  /* Slack 式側欄：頻道＋5 位主管同層切換（dm-switcher）；側欄僅列頭像、名字與默契標記，避免與面板職稱連寫重複 */
  const people = v => team(v).map(id => { const p = v.people.find(x => x.id === id) || {}, rp = rapportOf(p), M = ((IMM().dm || {}).mood || {})[rp.key] || {}, isOn = chan === 'dm' && dmWho === id, unDm = dmUnread(v, id);
    return btn(`${face(id, 28, rp.mood)}<span>${esc(cast(id).name)}</span>${rp.cls !== 'mid' ? `<span class="m-ind m-${rp.cls}" aria-hidden="true">${esc(M.icon || '')}</span>` : ''}${unDm ? '<span class="dm-dot" aria-hidden="true"></span>' : ''}`, {ui: 'dm', id}, `srow m-${rp.cls}${isOn ? ' on' : ''}${unDm ? ' has-dot' : ''}`).replace('<button', `<button aria-current="${isOn ? 'page' : 'false'}"`) }).join('');
  const nav = v => { const IN = IMM().nav || {}, IDM = IMM().dm || {};
    return `<h2>${esc(IN.chansHead || '')}</h2>${chansFor(v).map(id => chanBtn(v, id)).join('')}<h2>${ico('mail')}<span>${esc(IN.dmHead || tx('dm'))}</span>${v.ch && v.dm.max ? `<span class="tag accent" data-testid="dm-left">${esc(IDM.leftTag ? IDM.leftTag(v.dm.left, v.dm.max) : `${v.dm.left}/${v.dm.max}`)}</span>` : ''}${relTip(v)}</h2>${v.ch && v.dm.why ? `<p class="hint">${esc(U().dmCeo)}</p>` : ''}<div class="dm-switcher" data-testid="dm-switcher">${people(v)}</div>` };

  /* 上線門檻與勝利判定：數字直接讀 data，規則由 Gameplay 定 */
  function winBox() {
    const D = window.V3D, N = X().win, end = D.gate.at[V3.last];
    const mid = Object.keys(D.gate.at).filter(n => +n < V3.last).map(n => U().sprint(+n)).join('、');
    return `<div class="winbox"><h3>${ico('trophy')}${esc(N.title)}</h3><ul><li><b>${esc(N.goal(end.flow))}</b></li>${[N.safe(end.broken), N.mid(mid), N.blow].map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`;
  }

  /* 口風、原因、卡片互相影響：欄位還沒有就什麼都不畫 */
  const omenLine = v => { const t = v.omen && (X().omens || {})[v.omen.id]; if (!v.omen) return ''; const x = line(t || (v.omen.who || 'pm') + '|有件事好像不太對勁。'); return `<div class="omen" role="note">${face(x.who, 36)}<p><b>聽到的口風・${esc(cast(x.who).name)}</b>${esc(x.text)}</p></div>` };
  const causeText = c => { if (!c) return '';
    if (c.step || (CH && !c.kind)) { const f = fromText(c); return f ? U().because(c.sprint, f) : '' }
    if (!c.kind && !c.id) return '';
    const T = X().cause;
    if (typeof T === 'function') return T(c.kind, c.id, c.sprint); if (T && T[c.kind] && T[c.kind][c.id]) return T[c.kind][c.id];
    return `因為${c.sprint ? `第 ${c.sprint} 輪` : '之前'}${c.kind === 'did' ? '做了' : '沒做'}「${srcName(c.id)}」。` };
  const linkText = c => (c.links || []).map(l => `<li>${esc(X().link ? X().link(l.from, l.sp) : srcName(l.from))}</li>`).join('');
  const tx = k => U()[k] || {};
  /* 上線項目看 cards[].goal；value 欄位查過之後會因為沒人用變成 false，不能拿來判斷 */
  const goalOf = (v, id) => (v.cards.find(c => c.id === id) || {}).goal;
  const goalNote = goal => goal === 'launch' ? U().counts : goal === 'safe' ? U().safeNote : U().internal;
  const verdictOf = (k, fb) => (U().verdict && U().verdict[k]) || fb || U()[k] || '';
  const verdictText = (v, c) => c.verdict !== undefined ? (!c.verdict ? '' : verdictOf(c.verdict, c.verdict === 'blown' ? U().boomedNote(goalOf(v, c.id) === 'launch') : c.verdict === 'wait' ? U().waitNext : '')) : (c.st === 'stopped' ? verdictOf('stopped') : c.st !== 'done' ? '' : c.flop === true ? verdictOf('flop') : goalOf(v, c.id) === 'launch' ? verdictOf('used') : verdictOf('internal'));
  const promiseWhyText = why => why && U().promiseWhy && U().promiseWhy[why];
  const promiseText = p => !p ? '' : p.st === 'freed'
    ? (p.why === 'over' ? (promiseWhyText('over') || U().promise.freed)
      : p.why === 'cap' ? (U().promise.freedFit || promiseWhyText('cap') || U().promise.freed)
      : p.why === 'gone' ? (U().promise.freedGone || promiseWhyText('gone') || U().promise.freed)
      : U().promise.freed)
    : U().promise[p.st] || (p.st === 'held' ? tx('outcome').held : '');
  const goalTag = c => c.goal ? `<em class="st goalt">${esc(tx('goal')[c.goal])}</em>` : '';
  /* 還舊客製的說法；編劇給了 ui.free.{card,review,bar} 就用編劇的 */
  const FREE = {card: n => `做完後每輪約多 ${n} SP`, review: n => `舊客製少占 ${n} 點，下一輪起多 ${n} SP`, bar: n => `還債讓你這輪多 ${n} SP（綠格）`};
  const freeText = (k, n) => ((tx('free'))[k] || FREE[k])(n);
  const capNews = (v, prev) => { const n = Math.max(0, (v.cap.nextFreed || 0) - (prev || 0)); return n > 0 ? `<p class="miss ok">${esc(freeText('review', n))}</p>` : '' };
  /* 點圖示看說明 */
  const info = (...t) => { const x = t.filter(Boolean).join(' '); return x ? `<span class="i" tabindex="0" role="note" aria-label="${esc(x)}" data-tip="${esc(x)}">${ico('st-info')}</span>` : '' };
  const calmIds = () => log.filter(e => e.t === 'calm').map(e => e.id);
  /* 處理掉口風的好處：指標在同一步的 fx，舊客製少幾點在緊接著的 cap */
  const calmLine = () => log.map((e, i) => { if (e.t !== 'calm') return '';
    const f = log.slice(i + 1, i + 3).find(x => x.t === 'fx' && x.src === e.id), got = f && effects(f.fx);
    return `<p class="miss ok">✓ ${esc((X().calm || {})[e.id] || srcName(e.id))}${got ? `<br>${esc(got)}` : ''}</p>` }).join('');

  const dueLine = () => log.filter(e => e.t === 'due' && (!e.kept || e.why === 'over')).map(e => !e.kept ? `<p class="hit">${esc(PU().dueMissed(C(e.card).name))}</p>` : `<p class="miss">${cardName(e.card)}：${esc(promiseWhyText('over') || U().promise.freed)}</p>`).join('');
  const pushLine = () => dueLine() + log.filter(e => e.t === 'push').map(e => { const x = line(PU().re[e.who][e.power === 'later' || e.opt === 'later' ? 'later' : e.power]); return `<p class="miss${e.power === 'weak' ? '' : ' ok'}">${esc(cast(x.who).name)}：${esc(x.text)}${e.sp ? `<br>${esc(cast(e.who).name)}・${esc(e.sp > 0 ? X().capGain.help : X().capLost.cut)}，下一輪 ${signed(e.sp)} SP` : ''}</p>` }).join('');
  /* 攻防：每個選項下面寫依據，不寫哪個比較好 */
  const pushDrop = (v, id) => v.ch && (X().chain || {}).drop ? X().chain.drop(C(id).name) : C(id).drop;
  const pushSay = p => { const R = PU().reason[p.opt]; return typeof R === 'string' ? R : p.opt === 'evid' && p.bad && R && R[p.bad] ? R[p.bad] : (p.opt === 'swap' || p.opt === 'debt') && p.with && typeof R === 'function' ? R(C(p.with).name) : PU().basis[p.opt] };
  const askNote = (ask, id) => ask ? [U().ask(ask.sp, ask.left, ask.low, ask.high, ask.more), ask.fits === false && (U().askOver || (id && typeof U().vowTight === 'function' && U().vowTight([C(id).name]))), ask.more && U().dailyMayEat].filter(Boolean).join('；') : '';
  function push(v) {
    const s = v.scene, P = PU();
    const say = o => o.id === 'evid' ? P.reason.evid[o.bad] : o.id === 'swap' || o.id === 'debt' ? P.reason[o.id](C(o.card).name) : P.reason[o.id];
    const basis = o => [P.basis[o.id], o.needs && P.needs[o.needs]].filter(Boolean).join('；');
    return `<section class="talk"><div class="top"><h1 tabindex="-1">${esc(P.title)}</h1></div><p class="cause">${cardName(s.id)}${s.skips > 1 ? `・${esc(P.skips(s.skips))}` : ''}</p>
      <div class="say" aria-live="polite">${says(v, [pushDrop(v, s.id)], mad)}</div>
      <div class="meeting-cols" data-testid="meeting-cols"><div class="ans dock" data-testid="ans">${s.opts.map((o, idx) => btn(`${esc(say(o))}<small>${esc([basis(o), askNote(o.ask, s.id)].filter(Boolean).join(' '))}</small>`, {a: 'opt', i: o.i, testid: 'meeting-col', col: idx + 1}, 'gbtn ev-opt')).join('')}</div></div></section>`;
  }

  /* 開場對話：VN 舞台逐句演出，最後一句才反灰並浮出正中央選項（無 HUD，頂部僅留章節名＋跳過＋設定） */
  function talk(v) {
    const s = v.scene || {}, pages = X().intro || [], page = pages[v.act] || {title: (pages[0] || {}).title, lines: [], re: []};
    const II = IMM().intro || {}, FL = IMM().flow || {}, FC = FL.cta || {}, FS = FL.status || {};
    const allLines = (!v.act && !tut && (X().boss || {}).open || []).concat(page.lines || []);
    const total = Math.max(1, allLines.length);
    if (introIdx >= total) introIdx = total - 1;
    const cur = line(reply ? reply.re : (allLines[introIdx] || '')), activeWho = cur.who;
    const choosing = !reply && introIdx >= total - 1;
    const baseWho = [...new Set(allLines.map(l => line(l).who).concat(s.who || []))];
    const who = (baseWho.includes(activeWho) ? baseWho : baseWho.slice(0, 2).concat(activeWho)).slice(0, Math.max(3, baseWho.length));
    const body = id => `<figure class="who vn-char${id === activeWho ? ' on' : ''}" data-who="${esc(id)}"><img src="${ART}v3-body-${(X().cast || {})[id] ? id : 'pm'}.webp" alt="" width="480" height="720"></figure>`;
    const opts = page.say || (s.opts || []).map(() => U().next);
    const D = window.V3D, endGate = D && D.gate && D.gate.at && D.gate.at[V3.last], goalMap = D && D.release && D.release.goal;
    const goalBar = endGate && goalMap && II.goalBar ? II.goalBar(endGate.flow, goalMap.ren, goalMap.gm, endGate.broken) : '';
    const progCur = reply ? total : Math.min(total, introIdx + 1);
    const progTxt = II.prog ? II.prog(progCur, total) : page.title;
    const skipLbl = II.skip || U().skip;
    const nextLbl = reply ? (v.act + 1 >= pages.length ? (FC.introDone || U().next) : (FC.introNext || U().next)) : (FC.introNext || U().next);
    const spk = cast(activeWho), boxHint = choosing ? '' : (II.tapNext || '');
    const footMid = choosing ? (II.choiceHint || '') : (FS.intro || '');
    const footCta = choosing ? '' : btn(esc(nextLbl), {ui: 'go'}, 'gbtn cta sm');
    return `<section class="talk vn-screen${choosing ? ' choosing' : ''}"><div class="vn-main"><div class="vn-top"><span class="vn-chap">${esc(progTxt)}</span><h1 class="sr" tabindex="-1">${esc(page.title)}</h1>${goalBar ? `<span class="vn-goal">${esc(goalBar)}</span>` : ''}${btn(sure && choosing ? esc(skipLbl + '？') : esc(skipLbl), {ui: 'skip'}, 'gbtn ghost sm vn-skip')}${gear()}</div>
      <div class="vn-stage"><div class="cast vn-cast">${who.map(body).join('')}</div>${choosing ? `<div class="vn-choice-overlay ans" data-testid="ans"><p class="vn-prompt">${esc(II.choicePrompt || '')}</p><div class="vn-choices">${opts.map((t, i) => btn(esc(t), {ui: 'say', i}, i === 0 ? 'gbtn cta' : 'gbtn')).join('')}</div></div>` : ''}</div>
      <div class="vn-box say${choosing ? '' : ' vn-clickable'}"${choosing ? '' : ' data-ui="vn-next" role="button" tabindex="0"'} aria-live="polite"><div class="vn-name">${esc(spk.name)}${spk.role ? ` <small>${esc(spk.role)}</small>` : ''}</div><p class="vn-text">${esc(cur.text)}</p>${page.goal && choosing ? `<ul class="winbox vn-winbox">${page.goal.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${boxHint ? `<span class="vn-next">${esc(boxHint)}</span>` : ''}</div></div>
      <footer class="gfoot vn-foot"><div class="foot-mid">${esc(footMid)}</div><div class="foot-cta">${footCta}</div></footer></section>`;
  }

  const STORY = {E01: 'sc-story-bigclient', E02: 'sc-story-prompt', E10: 'sc-story-bigclient', E11: 'sc-story-fork'};
  /* Daily：事件卡並列（最多 3 張），每張都選完才能結束。舊規則只有一張（scene 本身） */
  const dailyItems = v => (v.scene || {}).items || [Object.assign({key: v.scene.id, kind: 'event', pic: STORY[v.scene.id], icon: EVPIC[v.scene.id]}, v.scene)];
  const optCost = o => o ? [effects(o.fx), o.add && [U().addCard(C(o.add.id).name, o.add.sp), o.add.est && KT().est(o.add.est[0], o.add.est[1]), (o.add.debt || o.add.mayOwe) && `${DEBT().name} +${o.add.debt || o.add.mayOwe}${o.add.debt && o.add.mayOwe ? `（+${o.add.mayOwe}？）` : o.add.debt ? '' : '？'}`].filter(Boolean).join('・'), (o.mood || []).map(m => U().moodChange(cast(m.who).name, m.dir)).join('、'), askNote(o.ask), (o.hurts || []).length && typeof U().vowTight === 'function' && U().vowTight(o.hurts.map(id => C(id).name)), o.late > 0 ? '季末沒有下一輪：東西會晚到，續約率跟著掉' : o.sp ? `吃掉下輪 ${o.sp} 點` : '', o.debt ? `${DEBT().name} +${o.debt}` : '', o.vol ? U().volUp(o.vol) : '', o.free ? U().freeCustom(o.free) : '', o.vow ? U().vow(C(o.vow).name) : '', o.broke ? U().broke : '', o.later ? U().later : ''].filter(Boolean).join('・') : '';
  const optExtra = o => o ? [o.enter && hasKey(U(), 'enterCard') && [U().enterCard(C(o.enter.id).name, o.enter.sp), o.enter.est && KT().est(o.enter.est[0], o.enter.est[1])].filter(Boolean).join('・'), o.stuck && hasKey(U(), 'stuckCustom') && U().stuckCustom(o.stuck)].filter(Boolean).join('・') : '';
  /* 擋下事件的原因：卡、會議、默契、緩衝 */
  const savedBy = (why, part, hasEv) => { const T = (X().chain || {}).saved; if (!T || !why) return '';
    if (why.kind === 'buffer') { if (why.n && typeof U().bufSaved === 'function') return U().bufSaved(why.n); if (!hasEv) return T.buffer }
    const r = why.kind === 'card' ? T.card[why.id] || T.other(C(why.id).name) : why.kind === 'buffer' ? T.buffer : (T[why.kind] || {})[why.id] || T.other(why.kind === 'meet' ? meeting(why.id).name : cast(why.id).name);
    return T[part ? 'part' : 'full'](r) };
  function dailyCard(v, it) {
    const base = {big: it.pic, pic: it.icon, who: it.who};
    if (it.kind === 'bug') { const B = X().bug, src = it.cause || {};
      return Object.assign(base, {name: B.name, lines: B.lines(C(it.card).name), cause: src.sprint && (B.cause[src.qa] || B.cause.ok)(src.sprint),
        opts: it.opts.map(o => { const bo = B.opts[o.id] || {}, re = v.sprint >= V3.last && hasKey(bo, 'reLast') ? bo.reLast : bo.re; return Object.assign({}, bo, {re, cost: [optCost(o), optExtra(o), o.safe && B.safe(C(o.safe).name)].filter(Boolean).join('・')}) })}) }
    const E = events()[it.id] || {name: '突發狀況', lines: [], opts: []};
    const text = (o, i) => { const x = (E.opts || {})[CH ? o.id : i] || {}; return Object.assign({}, x, {t: (typeof x.t === 'function' ? x.t(C(o.card).name) : x.t) || `做法 ${i + 1}`, cost: optCost(o)}) };
    const why = it.cause && (CH ? fromText(it.cause) && U().because(it.cause.sprint, fromText(it.cause)) : causeText(it.cause));
    return Object.assign(base, {name: E.name, lines: E.lines, cause: [why, savedBy(it.by, true)].filter(Boolean).join(' '), opts: (it.opts || []).map((o, i) => { const r = text(o, i), ex = optExtra(o); return ex ? Object.assign({}, r, {cost: [r.cost, ex].filter(Boolean).join('・')}) : r })});
  }
  /* 這次畫哪幾張：有 Huddle 事件就先只畫它們 */
  const dailyNow = v => { const all = dailyItems(v).map((it, k) => ({it, k})), hu = huddled === v.sprint ? [] : all.filter(x => x.it.huddle);
    return {list: hu.length ? hu : huddled === v.sprint ? all.filter(x => !x.it.huddle) : all, mini: hu.length > 0, rest: hu.length ? all.length - hu.length : 0} };
  const fitNow = v => { if (!v.ch || !v.scene || !v.scene.items || typeof V3.fit !== 'function') return null; const m = {}; dailyItems(v).forEach((it, k) => { if (it.pick == null && picks[k] != null) m[it.key] = picks[k] }); return Object.keys(m).length ? V3.fit(S, m) : null };
  /* Meeting 大立繪＋整片對話氣泡舞台（1280 滿寬，390 緊湊橫排） */
  const meetStage = (whoId, art, headHtml, bodyHtml, cls) => {
    const spk = cast(whoId), bg = has(art) ? ` style="background-image:url(${ART}${art}.webp)"` : '';
    const img = `v3-body-${(X().cast || {})[whoId] ? whoId : 'pm'}`;
    return `<div class="speaker-stage${cls ? ' ' + cls : ''}"><div class="cam"${bg}><img src="${ART}${img}.webp" alt=""><span class="cname">${esc(spk.name)}</span><span class="wave" aria-hidden="true"><i></i><i></i><i></i></span></div><div class="speech-box">${headHtml}${bodyHtml}</div></div>`;
  };
  function daily(v) {
    const H = tx('huddle'), IM = IMM().meet || {}, FC = (IMM().flow || {}).cta || {}, now = dailyNow(v), cards = now.list.map(x => dailyCard(v, x.it)), idx = now.list.map(x => x.k), left = now.list.filter(x => x.it.pick == null && picks[x.k] == null).length, fit = fitNow(v), narrow = !!(window.matchMedia && window.matchMedia('(max-width:899px)').matches);
    let dailyTipShown = false;
    const pickedOnlyTxt = pickKey(IM, 'pickedOnly') || (IM.pickedTag ? IM.pickedTag.split('\uFF0C')[0] : '');
    const one = (c, n) => { const it = now.list[n].it, k = idx[n], firstLine = (c.lines || []).find(Boolean), lineWho = firstLine && String(firstLine).includes('|') ? line(firstLine).who : '', who = lineWho || (c.who || [])[0] || 'eng', at = it.pick != null ? it.pick : (Object.prototype.hasOwnProperty.call(picks, k) ? picks[k] : null), o = at != null ? c.opts[at] : null, spk = cast(who);
      const pickedLbl = o ? (left ? pickedOnlyTxt : IM.pickedTag) : '';
      const tags = `${!now.mini && IM.dailyTag ? `<span class="tag danger">${esc(IM.dailyTag)}</span>` : ''}${pickedLbl ? `<span class="tag good">${esc(pickedLbl)}</span>` : ''}`;
      const picEl = has(c.big) ? `<figure class="ev-polaroid"><img src="${ART}${c.big}.webp" alt=""></figure>` : has(c.pic) ? `<figure class="ev-polaroid ev-ico-card">${ico(c.pic)}</figure>` : '';
      const banner = `<div class="ev-banner">${picEl}<div class="ev-banner-info">${tags ? `<div class="ev-tags">${tags}</div>` : ''}<h2>${esc(c.name)}</h2>${c.cause ? `<p class="cause">${esc(c.cause)}</p>` : ''}</div></div>`;
      const speech = now.mini
        ? `<div class="say" aria-live="polite">${says(v, c.lines || [])}${o && o.re ? says(v, [o.re]) : ''}</div>`
        : meetStage(who, 'sc-huddle-daily', spk.role ? `<div class="speech-who">${esc(spk.role)}</div>` : '', `<div class="say" aria-live="polite">${(c.lines || []).map(l => { const x = line(l); return x.who === who ? `<p class="quote">${esc(x.text)}</p>` : says(v, [l]) }).join('')}${o && o.re ? `<div class="reply show">${says(v, [o.re])}</div>` : ''}</div>`, cards.length > 1 ? 'compact' : '');
      const evTip = !tut && !left && o && !dailyTipShown ? dailyKbTip(it) : '';
      if (evTip) dailyTipShown = true;
      const evTerms = narrow && left && o ? '' : terms('d-' + (it.key || k), c.name, ...(c.lines || []).map(l => line(l).text), c.cause, ...(o && o.re ? [line(o.re).text] : []), ...(c.opts || []).flatMap(x => [x.t, x.cost]));
      return `<article class="ev${o ? ' done' : ''}${now.mini ? '' : ' meet-card'}" data-testid="ev">${banner}${speech}
        <div class="meeting-cols" data-testid="meeting-cols"><div class="ans" data-testid="ans" data-opts="${o ? 1 : c.opts.length}">${o ? `<p class="picked">✓ ${esc(o.t)}</p>${evTip}` : c.opts.map((x, i) => btn(`<b>${esc(x.t)}</b>${x.cost ? `<small>${esc(x.cost)}</small>` : ''}`, {ui: 'say', i, k, testid: 'meeting-col', col: i + 1}, 'gbtn ev-opt')).join('')}</div></div>${evTerms}</article>` };
    const fitMsg = (fit && (fit.hurts || []).length && typeof U().vowTight === 'function' ? `<p class="warn">${ico('st-warn')}${esc(U().vowTight(fit.hurts.map(id => C(id).name)))}</p>` : '') + (fit && fit.buf > 0 && typeof U().bufSaved === 'function' ? `<p class="hint">${esc(U().bufSaved(fit.buf))}</p>` : '');
    const cta = btn(esc(left ? H.left(left) : now.mini && now.rest ? H.endH : (FC.daily || H.end)), {ui: now.mini && now.rest ? 'huddled' : 'go', off: !left}, 'gbtn cta');
    const html = `<section class="talk daily${now.mini ? '' : ' meet-full'}${left ? ' has-left' : ''}"><div class="top"><h1 class="${now.mini ? '' : 'sr'}" tabindex="-1">${esc(now.mini ? cards[0].name : H.today(cards.length))}</h1></div><div class="evs${cards.length > 1 ? ' multi' : ''}" data-count="${cards.length}">${cards.map(one).join('')}</div>${fitMsg ? `<div class="meet-fit-msg">${fitMsg}</div>` : ''}</section>`;
    return {html, cta};
  }
  const dailyActs = v => dailyItems(v).map((it, k) => ({it, k})).filter(({it}) => it.pick == null).map(({it, k}) => Object.assign({a: 'opt', i: it.opts[picks[k]].i}, v.scene.items ? {ev: it.key} : {}));
  /* 上一輪卡著的客服量（舊客製鎖與緩衝已整合至底欄 SP 能量條，不再散落於上方） */
  const strip = v => { if (!v.ch) return ''; const T = tx('strip');
    return `<ul class="strip"><li class="${v.vol.n >= v.vol.max ? 'no' : ''}">${esc(T.vol(v.vol.n, v.vol.max))}${info(T.volTip)}</li></ul>` };
  /* 私訊：誰要點頭、談了沒、同不同意 */
  const needText = (c, only) => c.need.filter(n => !only || n.who === only).map(n => { const desc = [tx('role')[n.role], n.soft && U().soft].filter(Boolean).join('，'); return `<span class="nb">${only ? '' : n.who ? esc(cast(n.who).name) : '<span aria-label="還不知道是誰">？</span>'}${desc ? `<small>（${esc(desc)}）</small>` : ''}${n.aligned ? ' ' + (n.role === 'help' ? (n.ok ? (U().helpOk ? '✓ ' + esc(U().helpOk) : '✓') : esc(U().helpNo || U().disagree)) : n.ok ? '✓' : esc(U().disagree)) : ''}</span>` }).join('、');
  const dmBox = v => v.ch || tut ? `<div class="dmbox"><h2>${ico('mail')}${esc(v.ch && v.dm.max ? U().dmTitle(v.dm.left, v.dm.max) : tx('dm'))}${v.ch ? info(U().dmTip, U().relTip) : ''}</h2>${v.ch && v.dm.why ? `<p class="hint">${esc(U().dmCeo)}</p>` : ''}<div class="who5" data-testid="who5">${team(v).map(id => { const p = v.people.find(x => x.id === id) || {}; return btn(`${face(id, 36, p.mood)}<small>${esc(cast(id).name)}</small>`, {ui: 'dm', id}) }).join('')}</div></div>` : '';
  /* 私訊視窗裡的「談卡片」和這一輪的回覆 */
  const dmReply = (x, id) => { const T = X().chain.dm, bag = x.role === 'ask' ? (x.ok ? T.askOk : T.askNo) : x.role === 'help' ? (x.ok ? T.helpOk || T.agree : T.helpNo || T.refuse) : x.role ? (x.ok ? T.agree : T.refuse) : T.wrong; return [(bag || {})[id], x.hint && T.hint[x.hint]].filter(Boolean).map(l => line(l).text) };
  const dmTalk = (v, id) => { if (!v.ch) return ''; const said = '';
    const mine = c => c.need.find(n => n.who === id) || {}, talked = c => mine(c).why === 'card-done';
    const open = v.phase === 'prep', list = open ? v.cards.filter(c => c.st === 'open' && c.kind !== 'debt' && c.need.some(n => n.who === id)) : [];
    return said + (!open ? `<p class="hint">${esc(U().dmClosed)}</p>` : !list.length ? `<p class="hint">${esc(U().dmNone)}</p>` : '') + (list.length ? `<h3>${esc(U().talkCard(v.dm.left))}</h3>${list.map(c => btn(`${esc(C(c.id).name)}<small>${talked(c) ? '✓ ' + esc(U().talked) : mine(c).why ? esc(WHY(mine(c).why)) : needText(c, id)}</small>`, Object.assign({a: 'dm', card: c.id, who: id}, mine(c).why === null ? {} : {off: false}), 'wide talk-card')).join('')}` : '') };

  const relOptNote = o => {
    if (!o) return '';
    const riskTxt = o.risk
      ? (o.risk.lv ? [U().risk(o.risk.lv), effects(o.risk.fx)].filter(Boolean).join('・')
        : [tx('news').bugTitle, effects(o.risk.fx)].filter(Boolean).join('：'))
      : '';
    const againTxt = o.again ? [U().later, effects(o.again.fx)].filter(Boolean).join('：') : '';
    return [
      effects(o.fx),
      (o.mood || []).map(m => U().moodChange(cast(m.who).name, m.dir)).join('、'),
      o.wrap ? U().wrap(o.wrap) : '',
      againTxt,
      riskTxt
    ].filter(Boolean).join('・');
  };
  /* Release 會議：工程和業務各說一句，逐張決定；沒談的人會擋下來，第 6 輪全部上線；無卡可上線時顯示空會議並送出 next 進結算 */
  function release(v) {
    const s = v.scene || {items: []}, items = s.items || [], R = X().release, H = tx('huddle'), FC = (IMM().flow || {}).cta || {}, last = s.last;
    const stance = ok => has('eng-qa-pass') ? (ok ? 'qa-pass' : 'qa-block') : (ok ? 'hi' : 'lo');
    const openLines = [last ? R.last : v.sprint === 1 ? R.first : R.open].concat(last ? R.final.health : []).filter(Boolean);
    const leadWho = openLines.length ? line(openLines[0]).who : 'eng', leadSpk = cast(leadWho);
    const leadStage = meetStage(leadWho, 'sc-release-faceoff', `<h1 tabindex="-1">${esc(H.release)}</h1>${leadSpk.role ? `<div class="speech-who">${esc(leadSpk.role)}</div>` : ''}`, `<div class="say" aria-live="polite">${openLines.map(l => { const x = line(l); return x.who === leadWho ? `<p class="quote">${esc(x.text)}</p>` : says(v, [l]) }).join('')}</div>`, 'compact rel-stage');
    const one = (it, k) => { const ok = it.qa === 'ok' && !(it.missing || []).length && it.why !== 'against', at = it.pick || ships[it.card], cd = v.cards.find(c => c.id === it.card) || {need: []}, o = cd.need.find(n => n.role === 'oppose' && n.who), a = cd.need.find(n => n.role === 'ask');
      const lines = R.talk({qa: it.qa, why: it.why, last, risk: it.risk, k, miss: it.missing || [], opp: o && {who: o.who, ok: !!o.ok, soft: !!o.soft, talked: !!o.aligned}, ask: a && a.who}).filter(Boolean);
      const P = R.pusher({ask: a && a.who}), engOpp = !!(o && o.who === 'eng' && !o.ok && !o.soft), re = at && (at === 'hold' ? R.re.hold[P] : ok ? R.re.ok[P] : engOpp && hasKey(R.re, 'riskOppose') ? R.re.riskOppose : R.re.risk);
      const cardHead = `<div class="rel-card-head"><h2><span>${esc(C(it.card).name)}</span></h2>${it.risk ? `<p class="risk ${esc(it.risk)}">${esc(U().risk(it.risk, it.hit && met(it.hit)))}</p>` : ''}</div>`;
      const cardSay = `<div class="say" aria-live="polite">${says(v, lines, id => id === 'eng' ? stance(ok) : id === 'sales' ? (ok ? 'hi' : mad('sales')) : (ok ? 'hi' : mad(id)))}${re ? `<div class="reply show">${says(v, [re])}</div>` : ''}</div>`;
      return `<article class="ev rel-card${at ? ' done' : ''}" data-testid="ev">${cardHead}${cardSay}
        <div class="pair" data-testid="ev-pair" data-opts="${it.opts.length}" role="group" aria-label="${esc(C(it.card).name)}">${it.opts.map(how => { const infoTxt = relOptNote(it.optInfo && it.optInfo[how]); return btn(`<b>${esc(R.opts[how])}</b>${infoTxt ? `<small>${esc(infoTxt)}</small>` : ''}`, {ui: 'ship', k: it.card, i: how}, 'gbtn rel-opt' + (at === how ? ' sel' : '')).replace('<button', `<button aria-pressed="${at === how}"`) }).join('')}</div></article>` };
    if (!items.length) {
      const planned = s.planned || [], hasPlanned = planned.length > 0 && hasKey(R, 'noShip');
      const emptyMsg = hasPlanned ? R.noShip : (R.empty || U().releaseEmpty || (((X().imm || {}).meet || {}).releaseEmpty) || U().empty);
      const body = (String(emptyMsg).includes('|') ? says(v, [emptyMsg]) : `<p class="hint release-empty">${esc(emptyMsg)}</p>`) + (hasPlanned ? `<ul class="list meet-list">${planned.map(id => `<li>${cardName(id)}</li>`).join('')}</ul>` : '');
      return {html: `<section class="page faceoff meet-full">${leadStage}${body}</section>`, cta: btn(esc(U().next), {ui: 'send'}, 'gbtn cta')};
    }
    const left = items.filter(it => !it.pick && !ships[it.card]).length;
    return {html: `<section class="page faceoff meet-full">${leadStage}<div class="evs${items.length > 1 ? ' multi' : ''}" data-count="${items.length}">${items.map(one).join('')}</div></section>`, cta: btn(esc(left ? H.left(left) : (FC.release || H.send)), {ui: 'send', off: !left}, 'gbtn cta')};
  }

  /* 上線健康度：欠的債、有沒有 Eval、炸過幾次 */
  const healthBox = v => { const h = v.health, T = tx('health'); if (!h) return '';
    return `<div class="health ${esc(h.lv)}"><h2>${ico(h.lv === 'bad' ? 'st-warn' : 'st-info')}${esc(T.title)}<b>${esc(T.lv[h.lv])}</b>${info(T.tip(met(h.hit)))}</h2><ul>${h.parts.map(p => `<li class="${p.bad ? 'no' : p.id === 'debt' && p.n ? 'mid' : 'ok'}">${p.bad ? '✕' : p.id === 'debt' && p.n ? '△' : '✓'} ${esc(T[p.id](p.n))}</li>`).join('')}</ul></div>` };

  const got = (v, id) => (v.cards.find(c => c.id === id) || {}).truth;
  const tired = v => { const e = v.energy, carry = e.carry && !v.met.length && tx('carry'), L = [e.dull && U().dull, (e.lv === 'tired' || e.lv === 'burn') && tx('tips').energy, e.lv === 'burn' && U().burnCan].filter(Boolean); return (carry ? `<p class="hit">${ico('m-energy')}${esc(carry)}</p>` : '') + L.map(t => `<p class="hit">${ico('m-energy')}${esc(t)}</p>`).join('') };
  const sized = c => c && c.was ? `<br>${esc(KT().was(c.was[0], c.was[1], c.sp))}` : '';
  /* 準備：會議 3×2 卡片（1280）／單欄（390），頂部小標籤列＋私訊對齊鈕 */
  function prep(v) {
    const M = held ? meeting(held.id) : null, L = M ? M.lines : [], IP = IMM().prep || {}, IDM = IMM().dm || {};
    const targets = v.cards.filter(c => c.st === 'open' && c.kind !== 'debt' && (meet === 'pbr' ? !c.was && !c.redo && !c.wrap : c.gap)).sort((a, b) => (meet === 'pbr') && !!b.lock - !!a.lock);
    const ask = meet ? `<div class="pickcard" data-testid="pick-card" role="group" aria-label="${esc(IP.pickTitle ? IP.pickTitle(meeting(meet).name) : meeting(meet).name)}"><p><b>${esc(IP.pickTitle ? IP.pickTitle(meeting(meet).name) : meeting(meet).name)}</b></p>${targets.map(c => btn(`${esc(C(c.id).name)}${meet === 'pbr' ? '' : gapTag(c)}<small>${esc(meet === 'pbr' ? (c.lock ? U().lock : (IP.pbrTag || '')) : C(c.id).gap)}</small>${meet === 'pbr' ? '' : `<small>${esc(gapt(c).where)}</small>`}`, {a: 'meet', id: meet, card: c.id})).join('')}${btn(esc(IP.pickCancel || ''), {ui: 'nomeet'}, 'ghost')}</div>` : '';
    const result = held && held.miss ? `<div class="miss" role="status">${cardName(held.miss)}：${esc(held.tired ? line(X().missTired).text : line(X().miss || '').text)}</div>` : held && held.unlock ? `<p class="miss ok" role="status">${esc(U().unlocked(C(held.unlock).name))}${sized(v.cards.find(c => c.id === held.unlock))}</p>` : held && got(v, held.card) ? `<p class="miss ok" role="status">${esc(IP.doneMeet ? IP.doneMeet(M.name, C(held.card).name, held.deep) : C(held.card).name)}<br>${esc(truth(got(v, held.card)).find)}${held.deep ? `<br>${esc(line(X().deep(C(held.card).name)).text)}` : ''}</p>` : held && held.id === 'sync' && IP.doneSync ? `<p class="miss ok" role="status">${esc(IP.doneSync(M.name))}</p>` : '';
    const roomLead = M && L.length ? line(L[0]).who : 'eng';
    const room = ask || (M && huddle ? `${meetStage(roomLead, 'sc-huddle-ask', `<h1 tabindex="-1">${esc(M.name)}</h1>${M.hint ? `<p class="hint">${esc(M.hint)}</p>` : ''}`, `<div class="sub" tabindex="0" role="group" aria-label="${esc(M.name)}">${says(v, L)}</div>`, 'compact')}${result}${tired(v)}` : '');
    const roomCta = !ask && M && huddle ? btn(esc(tx('leave')), {ui: 'leave'}, 'gbtn cta') : '';
    const h = v.health, HT = tx('health');
    const hBad = h ? h.parts.filter(p => p.bad || (p.id === 'debt' && p.n)).map(p => HT[p.id](p.n)).join('・') : '';
    const hCls = h ? (h.lv === 'good' ? 'good' : h.lv === 'bad' ? 'danger' : 'warn') : '';
    const hTag = h ? `<span class="tag ${hCls}" title="${esc(HT.tip(met(h.hit)))}">${esc(HT.title)}：${esc(HT.lv[h.lv])}${hBad ? `（${esc(hBad)}）` : ''}</span>` : '';
    const vTag = v.ch ? `<span class="tag ${v.vol.n >= v.vol.max ? 'danger' : 'accent'}" title="${esc(tx('strip').volTip)}">${esc(tx('strip').vol(v.vol.n, v.vol.max))}</span>` : '';
    const dmBtn = v.ch && v.dm.max ? btn(`${ico('mail')}<span>${esc(IDM.openFromPrep ? IDM.openFromPrep(v.dm.left, v.dm.max) : U().dmTitle(v.dm.left, v.dm.max))}</span>`, {ui: 'dm', id: team(v)[0]}, 'gbtn sm prep-dm-btn') : '';
    const metaBar = hTag || vTag || dmBtn ? `<div class="prep-meta">${hTag}${vTag}${dmBtn}</div>` : '';
    const ord = {user: 0, data: 1, legal: 2, spike: 3, pbr: 4, sync: 5};
    const mCard = m => {
      const M2 = meeting(m.id), tail = m.can ? (m.risk ? U().riskShort : '') : m.id === 'spike' && m.why === 'cap' ? U().spikeCap(m.eats, window.V3D.cap.min) : WHY(m.why);
      const headTag = !m.can && tail ? `<span class="tag">${esc(tail)}</span>` : m.deep && IP.deepTag ? `<span class="tag good">${esc(IP.deepTag)}</span>` : m.risk && tail ? `<span class="tag danger">${esc(tail)}</span>` : m.can && m.eats && IP.costSp ? `<span class="tag danger">${esc(IP.costSp(m.eats))}</span>` : '';
      const checkTxt = 'check' in IP && IP.check && m.id in IP.check ? IP.check[m.id] : '';
      const extraTag = m.id === 'pbr' ? IP.pbrTag : m.id === 'sync' ? IP.syncTag : '';
      const energyTag = m.cost != null
        ? (m.cost > 0 ? IP.costEnergy && `<span class="tag">${esc(IP.costEnergy)}</span>` : IP.noEnergy && `<span class="tag good">${esc(IP.noEnergy)}</span>`)
        : (m.id === 'spike' ? IP.noEnergy && `<span class="tag good">${esc(IP.noEnergy)}</span>` : IP.costEnergy && `<span class="tag">${esc(IP.costEnergy)}</span>`);
      const footTags = [checkTxt && `<span class="tag accent mcheck">${esc(checkTxt)}</span>`, extraTag && `<span class="tag">${esc(extraTag)}</span>`, energyTag].filter(Boolean).join('');
      const inner = `<div class="mhead">${MEET[m.id] ? ico(MEET[m.id]) : ''}<b>${esc(M2.name)}</b>${headTag}</div><p>${esc(M2.hint)}</p>${footTags ? `<div class="mfoot">${footTags}</div>` : ''}`;
      return btn(inner, !m.can ? {off: false} : m.id === 'sync' ? {a: 'meet', id: m.id} : {ui: 'meet', id: m.id}, 'mcard');
    };
    const ordered = [true, false].flatMap(can => v.meets.filter(m => m.can === can).sort((a, b) => (ord[a.id] ?? 9) - (ord[b.id] ?? 9)));
    const base = `<section class="meet prep-page">${omenLine(v)}${metaBar}${tired(v)}<div class="prep-head"><h1 tabindex="-1">${esc(IP.title || '')}</h1>${IP.onceHint ? `<span class="prep-once">（${esc(IP.onceHint)}）</span>` : ''}${info(tx('tips').gap)}</div>
      <div class="ans meet-grid" data-testid="ans">${ordered.map(mCard).join('')}</div></section>`;
    return {base, room: room && `<section class="meet meet-full${meet ? ' picking' : ''}">${room}</section>`, cta: roomCta};
  }

  /* Planning：收合時只有來源頭像、名稱、SP、狀態；其餘點開看 */
  /* 回準備階段開 Refinement：先講清楚代價，再按一次 */
  const back = v => v.met.includes('pbr') ? `<p class="hint">${esc(typeof U().metDone === 'function' ? U().metDone(meeting('pbr').name) : WHY('met'))}</p>` : backAsk ? `<div class="back" role="group" aria-label="回去開 ${esc(meeting('pbr').name)}"><p>回去的話，排好的卡和停損都要重選；開過的會不能再開。</p>${btn('確定回去', {a: 'back'})}${btn('取消', {ui: 'noback'}, 'ghost')}</div>` : btn(`回去開 ${esc(meeting('pbr').name)}`, {ui: 'back'});
  /* 主管對齊：卡上寫要誰點頭（默契差看不到名字＝？），排進去的卡才能挑人談；猜錯也算一次 */
  const names = ids => ids.map(id => esc(cast(id).name)).join('、');
  function alignRow(v, c) {
    if (!v.aligns.on || !c.need.length) return '';
    if (v.ch) return `<div class="al"><p><b>${esc(tx('align').need)}</b>：${needText(c)}</p></div>`;
    const A = tx('align'), left = v.aligns.max - v.aligns.used;
    const need = c.need.map(n => (n.who ? esc(cast(n.who).name) : '<span aria-label="還不知道是誰">？</span>') + (n.role && tx('role')[n.role] ? `<small>（${esc(tx('role')[n.role])}）</small>` : '') + (n.aligned ? ' ✓' : '')).join('、');
    const pickWho = c.st !== 'in' ? '' : `<p class="al-left">${esc(A.left(left))}</p><div class="al-pick" role="group" aria-label="${esc(C(c.id).name)}：${esc(A.talk)}">${team(v).map(id => { const on = c.aligned.includes(id) || c.need.some(n => n.who === id && n.aligned);   /* 談過的人再按一次會被規則擋，直接停用 */
      return btn(esc(cast(id).name) + (on ? ' ✓' : ''), Object.assign({a: 'align', card: c.id, who: id}, !on && left > 0 ? {} : {off: false}), on ? 'sel' : '').replace('<button', `<button aria-pressed="${on}"`) }).join('')}</div>`;
    return `<div class="al"><p><b>${esc(A.need)}</b>：${need}</p>${pickWho}</div>`;
  }
  const gainOf = c => { const good = Object.entries(c.fx || {}).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])[0], later = Object.entries(c.tax || {}).filter(x => x[1] > 0)[0]; return c.free ? freeText('card', c.free) : good ? `${met(good[0])} +${good[1]}` : later ? `每輪 ${met(later[0])} +${later[1]}` : '' };
  /* 技術債＝灰色鎖住的 ticket，占著 Sprint 容量；還得掉的才有按鈕 */
  const lockIc = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"/></svg>';
  const DIM = {client: 'user', data: 'data', legal: 'legal', tech: 'spike'};
  const impactVal = c => { if (c.kind === 'debt') return (c.pays || 1) * 3; const fx = Object.values(c.fx || {}).reduce((a, n) => a + (n > 0 ? n : 0), 0), tx0 = Object.values(c.tax || {}).reduce((a, n) => a + (n > 0 ? n : 0), 0); return fx + tx0 * 2 + (c.free || 0) * 3 };
  const impactLevel = c => { const n = impactVal(c); return n >= 12 ? 5 : n >= 7 ? 4 : n >= 5 ? 3 : n >= 3 ? 2 : 1 };
  const dotsHtml = c => { const n = impactLevel(c), g = gainOf(c); return `<span class="dots" role="img" aria-label="${esc(g || `${n}/5`)}" title="${esc(g)}">${Array.from({length: 5}, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>` };
  const planGapCell = c => { const IP = IMM().plan || {}, DR = IP.drawer || {};
    if (c.kind === 'debt') return `<span class="tag good">${esc(DEBT().name)}</span>`;
    if (c.lock) return `<span class="tag danger">${esc(U().lock)}</span>`;
    if (c.gap && GAPI[c.gapt]) return gapTag(c);
    if (c.truth) return `<span class="tag good">${esc(((IMM().saved || {}).noteState || {}).found || U().clues.found)}</span>`;
    return `<span class="tag">${esc(DR.notGap || '')}</span>` };
  const planAlignCell = (v, c) => { const IP = IMM().plan || {};
    if (!v.aligns.on || !c.need || !c.need.length) return `<span class="tag">${esc(IP.noAlign || '')}</span>`;
    return `<div class="avatars">${c.need.map(n => { const ok = v.ch ? !!n.ok : !!n.aligned;
      if (!n.who) return '<span class="av-chip no"><span class="av-unk">?</span><span>!</span></span>';
      const nm = cast(n.who).name, tip = ok ? (IP.alignedTip ? IP.alignedTip(nm) : nm) : (IP.unalignedTip ? IP.unalignedTip(nm) : nm);
      return `<span class="av-chip${ok ? '' : n.soft ? ' soft' : ' no'}" title="${esc(tip)}">${face(n.who, 25, ok ? 'hi' : 'neutral')}<span>${ok ? '✓' : n.soft ? '•' : '!'}</span></span>` }).join('')}</div>` };
  const cardStatusText = c => { const IP = IMM().plan || {}, BC = IP.boardCols || {}, OC = tx('outcome');
    if (c.state === 'blown') return OC.boomed;
    if (c.state === 'fixed') return OC.fixed;
    if (c.state === 'unused') return OC.unused;
    if (c.st === 'in') return (IMM().sp || {}).used || BC.sprint || '';
    if (c.st === 'done') return c.wait ? `${OC.done}・${U().wait}` : OC.done + (c.counts === false ? '・' + U().internal : '');
    if (c.st === 'stopped') return U().stopped;
    if (c.st === 'held') return OC.held;
    if (c.lock) return U().lock;
    return BC.backlog || U().backlog };
  function planActionBtn(v, c, ro) {
    const IP = IMM().plan || {};
    if (ro || (c.st !== 'open' && c.st !== 'in')) return `<span class="tag">${esc(cardStatusText(c))}</span>`;
    const fits = c.sp <= v.cap.left;
    if (c.kind === 'debt') return c.st === 'in' ? btn(esc(IP.out ? IP.out(c.sp) : U().out), {a: 'out', card: c.id}, 'gbtn row-btn') : btn(esc(U().payDebt(c.sp)), fits ? {a: 'put', card: c.id} : {a: 'put', card: c.id, off: false}, 'gbtn row-btn cta');
    if (c.st === 'in') return btn(esc(IP.out ? IP.out(c.sp) : U().out), {a: 'out', card: c.id}, 'gbtn row-btn');
    if (c.lock) return `<span class="sp-lock-ic" aria-hidden="true">${lockIc}</span>`;
    return btn(esc(IP.put ? IP.put(c.sp) : U().put), fits ? {a: 'put', card: c.id} : {a: 'put', card: c.id, off: false}, 'gbtn row-btn cta');
  }
  function ticketDetail(v, c) {
    const K = C(c.id), IP = IMM().plan || {}, DR = IP.drawer || {}, DF = DR.fields || {};
    const row = (t, x) => x ? `<dt>${t}</dt><dd>${x}</dd>` : '';
    const dimV = d => c.gapt !== d ? `<span class="na">${esc(DR.notGap || '')}</span>` : c.truth ? esc(truth(c.truth).find) : `<details class="unk"><summary title="${esc(U().unlockBy(meeting(DIM[d]).name))}">${esc(U().gap)}</summary>${esc(U().unlockBy(meeting(DIM[d]).name))}</details>`;
    const size = `<b>${c.sp} SP</b>` + (c.was ? `・${esc(KT().was(c.was[0], c.was[1], c.sp))}` : c.est ? `・${esc(KT().est(c.est[0], c.est[1]))}` : '');
    const risk = c.risk && c.risk.legal, riskLv = risk ? ({low: 'good', mid: 'ok', high: 'bad'})[risk] || 'ok' : '';
    const legalVal = risk ? `<em class="risk ${esc(risk)}">${esc(U().risk(riskLv))}</em>` : c.gapt !== 'legal' ? `<span class="na">${esc(U().noLegal)}</span>` : dimV('legal');
    const fxLines = [effects(c.fx), effects(c.tax), c.free ? freeText('card', c.free) : ''].filter(Boolean).map(esc).join('<br>');
    const alignHtml = !v.aligns.on || !c.need || !c.need.length ? `<span class="na">${esc(DR.noAlignNote || IP.noAlign || '')}</span>` : c.need.map(n => {
      const ok = v.ch ? !!n.ok : !!n.aligned, nm = n.who ? cast(n.who).name : '?', roleTxt = n.role && tx('role')[n.role] ? tx('role')[n.role] : '';
      return `<span class="dr-al">${n.who ? face(n.who, 22, ok ? 'hi' : 'neutral') : ''}<b>${esc(nm)}</b>${roleTxt ? `<span class="tag">${esc(roleTxt)}</span>` : ''}<span class="tag ${ok ? 'good' : 'warn'}">${esc(ok ? (DR.okTag || '') : (DR.waitTag || ''))}</span></span>` }).join('');
    const dmTarget = v.ch && v.phase === 'prep' && c.st === 'open' && (c.need || []).find(n => n.who && !n.ok);
    const dmGoBtn = dmTarget ? `<div class="dr-actions">${btn(`${ico('mail')}<span>${esc(DR.goDm || '')}</span>`, {ui: 'dm', id: dmTarget.who}, 'gbtn ghost sm')}</div>` : '';
    const notes = [c.skips > 1 && `<span class="tag">${esc(KT().skips(c.skips))}</span>`, c.redo && `<span class="tag accent">${esc(U().redo)}</span>`, c.oneway && `<span class="tag danger">${esc(U().oneway)}</span>`].filter(Boolean).join('');
    if (c.kind === 'debt') return `<div class="tk-detail" data-testid="ticket-detail"><dl>${row(esc(DF.debt || DEBT().name), esc(`${c.pays || c.sp} SP`))}</dl></div>`;
    return `<div class="tk-detail" data-testid="ticket-detail"><dl>${row(esc(DF.what || ''), esc(K.one))}${row(esc(DF.from || U().from), `${esc(cast(c.from).name)}${cast(c.from).role ? `・${esc(cast(c.from).role)}` : ''}`)}${row(esc(DF.who || U().who), K.who ? `${esc(K.who)}｜${esc(goalNote(c.goal))}` : '')}${row(esc(DF.found || U().gap), c.truth ? esc(truth(c.truth).find) : esc(K.gap))}${row(esc((IP.cols || {}).impact || ''), fxLines)}${row(esc(DF.user || U().field.research), dimV('client'))}${row(esc(DF.data || U().field.data), dimV('data'))}${row(esc(DF.tech || U().field.tech), size + (c.gapt === 'tech' ? `<br>${dimV('tech')}` : ''))}${row(ico('d-legal') + esc(DF.legal || U().field.legal), legalVal)}${row(esc(DF.need || tx('align').need), alignHtml)}${row(esc(DF.debt || DEBT().name), esc(DEBT().add(c.debt)) + (c.debtCut ? `<br>${esc(DEBT().cut)}` : ''))}${row(esc(U().cardsT), c.promise && promiseText(c.promise) ? esc(promiseText(c.promise)) : '')}</dl>${notes ? `<div class="tk-notes">${notes}</div>` : ''}${terms(c.id, K.name, K.one, K.who, c.truth ? truth(c.truth).find : K.gap, c.lock && meeting('pbr').name)}${(c.links || []).length ? `<ul class="links">${linkText(c)}</ul>` : ''}${dmGoBtn}</div>`;
  }
  function card(v, c, ro) {
    const K = C(c.id), isOpen = open.has('tk-' + c.id), gain = gainOf(c), size = c.was ? KT().was(c.was[0], c.was[1], c.sp) : '';
    const isTask = c.kind === 'card' && !c.goal, IP = IMM().plan || {}, cantFitTxt = pickKey(IP, 'cantFit') || WHY('cap');
    const prom = c.promise && promiseText(c.promise) ? `<em class="st ${c.promise.st === 'broken' || (c.promise.st === 'freed' && c.promise.why === 'over') ? 'drop' : c.promise.st === 'kept' ? 'in' : ''}">${esc(promiseText(c.promise))}</em>` : '';
    const noFit = !ro && c.st === 'open' && !c.lock && c.sp > v.cap.room ? `<span class="tag warn">${esc(cantFitTxt)}</span>` : '';
    const sub = goalTag(c)
      + noFit
      + (size ? `<span class="was">${esc(size)}</span>` : '')
      + (gain ? `<span class="gain">${esc(gain)}</span>` : '')
      + (c.debt ? `<em class="st drop">${ico('m-debt')}+${c.debt}${c.mayOwe ? ` (+${c.mayOwe}?)` : ''} ${esc(DEBT().name)}</em>` : c.mayOwe ? `<em class="st">${ico('m-debt')}${esc(DEBT().name)} +${c.mayOwe}?</em>` : '')
      + (c.due ? `<em class="st drop">${ico('st-time')}${esc(KT().due)}</em>` : '')
      + (c.wrap ? `<em class="st">${esc(U().wrap(c.sp))}</em>` : '')
      + (c.risk ? `<em class="st ${c.risk === 'bad' ? 'drop' : ''}">${esc(U().risk(c.risk))}</em>` : '')
      + (c.isNew ? `<em class="st new">${esc(U().isNew)}</em>` : '')
      + (c.loud ? `<em class="st" aria-hidden="true">${ico('urgent')}</em>` : '')
      + prom;
    const actHtml = planActionBtn(v, c, ro);
    const cls = `card jpd-row ${c.st}${c.lock ? ' locked' : ''}${c.kind === 'debt' ? ' debt' : isTask ? ' task' : ''}${isOpen ? ' expanded' : ''}`;
    const spMob = `<span class="sp-pill sp-mob">${c.sp} SP${c.est ? `<small class="est"> ${c.est[0]}–${c.est[1]}</small>` : ''}</span>`;
    return `<div class="${cls}"><button type="button" class="tk idea-title" data-ui="ticket" data-id="${c.id}" data-testid="plan-item" aria-expanded="${isOpen}">${c.kind === 'debt' ? lockIc : face(c.from, 28)}<span class="c-main"><b>${esc(K.name)}</b><span class="c-sub">${sub}</span></span></button><div class="col-meta">${spMob}<div class="col-imp">${dotsHtml(c)}</div><div class="col-gap">${planGapCell(c)}</div><div class="col-al">${planAlignCell(v, c)}</div></div><div class="col-sp"><span class="sp-pill">${c.sp} SP</span>${c.est ? `<small class="est">${c.est[0]}–${c.est[1]}</small>` : ''}</div><div class="col-act">${actHtml}</div>${!ro && !v.ch ? alignRow(v, c) : ''}${isOpen ? ticketDetail(v, c) : ''}</div>`;
  }
  const lockedDebtRows = v => v.debt.list.filter(x => !v.cards.some(k => k.id === 'D-' + x.src)).map(x => {
    const why = x.src === 'prompt' ? U().debtBlock(C('B10').name) : '';
    return `<div class="card debt locked jpd-row"><div class="idea-title">${lockIc}<span class="c-main"><b>${esc(debtTitle(x.src))}</b><span class="c-sub"><span>${esc(DEBT().name)}・${x.n} SP</span>${why ? `<em class="st">${esc(why)}</em>` : ''}</span></span></div><div class="col-meta"><span class="sp-pill sp-mob">${x.n} SP</span><div class="col-imp"></div><div class="col-gap"><span class="tag danger">${esc(DEBT().name)}</span></div><div class="col-al"></div></div><div class="col-sp"><span class="sp-pill">${x.n} SP</span></div><div class="col-act"><span class="sp-lock-ic" aria-hidden="true">${lockIc}</span></div></div>` }).join('');
  const FILTERS = [['all', '全部', () => true], ['fit', '排得進去', (c, v) => c.st === 'open' && !c.lock && c.sp <= v.cap.left], ['gap', '還有缺口', c => c.gap], ['lock', '要先 Refinement', c => !!c.lock]];
  const pick = (name, val, cards, v) => `<label class="flt">篩選<select data-ui="${name}">${FILTERS.map(([id, t, ok]) => `<option value="${id}"${id === val ? ' selected' : ''}>${t}（${cards.filter(c => ok(c, v)).length}）</option>`).join('')}</select></label>`;
  const shownBy = (val, v, cards) => cards.filter(c => FILTERS.find(f => f[0] === val)[2](c, v));
  function planListView(v, cards, debtItems, ro) {
    const IP = IMM().plan || {}, CL = IP.cols || {}, BC = IP.boardCols || {};
    const no = c => c.st === 'open' && (!!c.lock || c.sp > v.cap.room);
    const shown = shownBy(flt, v, cards).sort((a, b) => no(a) - no(b) || !!b.wrap - !!a.wrap);
    const head = `<div class="jpd-head"><span>${esc(CL.idea || '')}</span><span>${esc(CL.impact || '')}</span><span>${esc(CL.gap || '')}</span><span>${esc(CL.align || '')}</span><span>${esc(CL.effort || '')}</span><span>${esc(CL.action || '')}</span></div>`;
    const rows = L => L.map(c => card(v, c, ro)).join('');
    const debt = flt === 'all' ? rows(debtItems) + lockedDebtRows(v) : '';
    return `${head}${shown.length ? rows(shown.filter(c => !no(c))) + debt + rows(shown.filter(no)) : `<p class="hint">${esc(BC.empty || '')}</p>${debt}`}`;
  }
  function planBoardView(v, cards, debtItems, ro) {
    const IP = IMM().plan || {}, BC = IP.boardCols || {}, cantFitTxt = pickKey(IP, 'cantFit') || WHY('cap');
    const shown = shownBy(flt, v, cards), debts = flt === 'all' ? debtItems : [];
    const needPbr = c => c.st === 'open' && c.lock === 'pbr';
    const cantFit = c => c.st === 'open' && !needPbr(c) && c.sp > v.cap.room;
    const bCard = c => { const K = C(c.id), isOpen = open.has('tk-' + c.id), gain = gainOf(c);
      const prom = c.promise && promiseText(c.promise) ? `<em class="st ${c.promise.st === 'broken' || (c.promise.st === 'freed' && c.promise.why === 'over') ? 'drop' : c.promise.st === 'kept' ? 'in' : ''}">${esc(promiseText(c.promise))}</em>` : '';
      const noFitTag = cantFit(c) ? `<span class="tag warn">${esc(cantFitTxt)}</span>` : '';
      return `<div class="card bcard ${c.st}${c.lock ? ' locked' : ''}${c.kind === 'debt' ? ' debt' : ''}"><button type="button" class="tk idea-title" data-ui="ticket" data-id="${c.id}" data-testid="plan-item" aria-expanded="${isOpen}">${c.kind === 'debt' ? lockIc : face(c.from, 24)}<span class="c-main"><b>${esc(K.name)}</b>${prom ? `<span class="c-sub">${prom}</span>` : ''}</span></button><div class="btags"><span class="sp-pill">${c.sp} SP</span>${noFitTag}${gain ? `<span class="tag good">${esc(gain)}</span>` : ''}${planGapCell(c)}${dotsHtml(c)}</div><div class="bfoot">${planAlignCell(v, c)}<div class="bact">${planActionBtn(v, c, ro)}</div></div>${!ro && !v.ch ? alignRow(v, c) : ''}${isOpen ? ticketDetail(v, c) : ''}</div>` };
    const unpayList = flt === 'all' ? v.debt.list.filter(x => !v.cards.some(k => k.id === 'D-' + x.src)) : [];
    const unpayHtml = x => `<div class="card bcard debt locked"><div class="idea-title">${lockIc}<b>${esc(debtTitle(x.src))}</b></div><div class="btags"><span class="tag danger">${esc(DEBT().name)}・${x.n} SP</span></div></div>`;
    const openBacklog = shown.filter(c => c.st === 'open' && !needPbr(c)).sort((a, b) => (a.sp > v.cap.room) - (b.sp > v.cap.room));
    const cols = [
      [BC.backlog || U().backlog, openBacklog.concat(debts.filter(c => c.st === 'open')), unpayList],
      [BC.sprint || '', shown.filter(c => c.st === 'in').concat(debts.filter(c => c.st === 'in')), []],
      [U().lock, shown.filter(needPbr), []]
    ];
    return `<div class="jpd-board-wrap"><div class="jpd-board" data-testid="plan-board">${cols.map(([t, L, ex]) => `<div class="bcol"><h3><span>${esc(t)}</span><span class="tag">${L.length + ex.length}</span></h3>${L.map(bCard).join('')}${ex.map(unpayHtml).join('')}${!L.length && !ex.length ? `<span class="bcol-empty">${esc(BC.empty || '')}</span>` : ''}</div>`).join('')}</div></div>`;
  }
  function planMatrixView(v, cards, debtItems, ro) {
    const IP = IMM().plan || {}, Q = IP.quads || {}, DR = IP.drawer || {}, all = shownBy(flt, v, cards).concat(flt === 'all' ? debtItems : []);
    const maxSp = Math.max(6, ...all.map(c => c.sp || 1)), midSp = (1 + maxSp) / 2;
    const maxImp = Math.max(14, ...all.map(impactVal)), midImp = maxImp / 2;
    const groups = {tl: [], tr: [], bl: [], br: []};
    all.forEach(c => {
      const sp = Math.max(1, c.sp || 1), imp = Math.min(maxImp, impactVal(c));
      const right = sp >= midSp, top = imp >= midImp, q = (top ? 't' : 'b') + (right ? 'r' : 'l');
      const uRaw = right ? (sp - midSp) / Math.max(.5, maxSp - midSp) : (sp - 1) / Math.max(.5, midSp - 1);
      const vRaw = top ? (imp - midImp) / Math.max(.5, maxImp - midImp) : imp / Math.max(.5, midImp);
      groups[q].push({c, right, u: Math.max(0, Math.min(1, uRaw)), vf: Math.max(0, Math.min(1, vRaw))});
    });
    const ROW = 80, LBL = 28, PAD = 8, HALF = 38;
    const topRows = Math.max(groups.tl.length, groups.tr.length), botRows = Math.max(groups.bl.length, groups.br.length);
    const halfNeed = n => Math.max(168, LBL + PAD + HALF * 2 + Math.max(0, n - 1) * ROW + PAD * 2);
    const topH = halfNeed(topRows), botH = halfNeed(botRows), totalH = topH + botH;
    const placeQuad = (list, yMin, yMax) => {
      list.sort((a, b) => (b.vf - a.vf) || ((a.c.sp || 0) - (b.c.sp || 0)) || String(a.c.id).localeCompare(String(b.c.id)));
      const span = Math.max(0, yMax - yMin);
      const ys = list.map(it => yMin + (1 - it.vf) * span);
      for (let i = 1; i < ys.length; i++) if (ys[i] < ys[i - 1] + ROW) ys[i] = ys[i - 1] + ROW;
      if (ys.length && ys[ys.length - 1] > yMax) {
        ys[ys.length - 1] = yMax;
        for (let i = ys.length - 2; i >= 0; i--) if (ys[i] > ys[i + 1] - ROW) ys[i] = ys[i + 1] - ROW;
      }
      return list.map((it, i) => Object.assign({}, it, {y: Math.round(ys[i]), u: Math.round(it.u * 1000) / 1000}));
    };
    const pts = [
      ...placeQuad(groups.tl, LBL + PAD + HALF, topH - PAD - HALF),
      ...placeQuad(groups.tr, LBL + PAD + HALF, topH - PAD - HALF),
      ...placeQuad(groups.bl, topH + PAD + HALF, totalH - LBL - PAD - HALF),
      ...placeQuad(groups.br, topH + PAD + HALF, totalH - LBL - PAD - HALF)
    ];
    const bubbles = pts.map(({c, right, u, y}) => {
      const K = C(c.id), ur = Math.round((1 - u) * 1000) / 1000;
      const pTxt = c.promise && promiseText(c.promise);
      const promCls = c.promise && (c.promise.st === 'broken' || (c.promise.st === 'freed' && c.promise.why === 'over') ? 'danger' : c.promise.st === 'kept' ? 'good' : 'warn');
      const prom = pTxt ? `<span class="mb-prom ${promCls}" title="${esc(pTxt)}" aria-hidden="true">${ico('st-time')}</span><span class="sr">${esc(pTxt)}</span>` : '';
      const lk = c.kind !== 'debt' && c.lock ? `<span class="mb-lk" aria-hidden="true">${lockIc}</span>` : '';
      const isSel = matCard === c.id;
      return `<div class="mb-lane ${right ? 'q-r' : 'q-l'}${isSel ? ' sel' : ''}" style="--u:${u};--ur:${ur};top:${y}px"><button type="button" class="tk mbubble ${right ? 'q-r' : 'q-l'}${c.st === 'in' ? ' in' : ''}${c.lock ? ' locked' : ''}${c.kind === 'debt' ? ' debt' : ''}${isSel ? ' sel' : ''}" data-ui="ticket" data-id="${c.id}" data-testid="plan-item" aria-expanded="${isSel}"><span class="mb-name">${esc(K.name)}</span><span class="mb-meta">${c.kind === 'debt' ? lockIc : face(c.from, 16)}<span class="tag ${c.st === 'in' ? 'warn' : 'accent'}">${c.sp} SP</span>${lk}${prom}</span></button></div>`;
    }).join('');
    const selC = matCard && v.cards.find(c => c.id === matCard);
    const det = selC ? `<div class="mat-detail"><div class="mat-head">${selC.kind === 'debt' ? lockIc : face(selC.from, 30)}<b>${esc(C(selC.id).name)}</b><span class="tag accent">${selC.sp} SP</span>${planGapCell(selC)}<div class="mat-acts">${planActionBtn(v, selC, ro)}${btn(`<span aria-hidden="true">✕</span><span class="sr">${esc(DR.close || '')}</span>`, {ui: 'mat-close'}, 'gbtn ghost sm')}</div></div>${!ro && !v.ch ? alignRow(v, selC) : ''}${ticketDetail(v, selC)}</div>` : '';
    return `<div class="jpd-matrix-wrap"><div class="jpd-matrix" data-testid="plan-matrix" style="height:${totalH}px;--mid-y:${topH}px"><span class="mquad tl">${esc(Q.tl || '')}</span><span class="mquad tr">${esc(Q.tr || '')}</span><span class="mquad bl">${esc(Q.bl || '')}</span><span class="mquad br">${esc(Q.br || '')}</span>${bubbles}</div></div>${det}`;
  }
  function plan(v, opt) {
    const ro = !!(opt && opt.readonly) || v.phase !== 'plan';
    const IP = IMM().plan || {}, VW = IP.views || {}, SP = IMM().sp || {};
    const cards = v.cards.filter(c => c.kind !== 'debt' && (c.st === 'open' || c.st === 'in'));
    const debtItems = v.cards.filter(c => c.kind === 'debt');
    const archived = v.cards.filter(c => c.kind !== 'debt' && c.st !== 'open' && c.st !== 'in');
    const ins = v.cards.filter(c => c.st === 'in');
    const can = ins.filter(c => c.canBet !== false), bc = can.some(c => c.id === betCard) ? betCard : v.bet ? v.bet.card : can[0] && can[0].id;
    const bet = !ins.length ? `<p class="hint">${esc(U().empty)}沒排卡就不用設停損。</p>` : !can.length ? '<p class="hint">這一輪排的東西不用設停損。</p>' : `<div class="chips" role="group" aria-label="哪一張要設停損">${can.map(c => btn(esc(C(c.id).name), {ui: 'betcard', id: c.id}, c.id === bc ? 'sel' : '')).join('')}</div><p class="hint"><b>${esc(U().stopCost(((X().stopAsk || {}).costs || [])[0]))}</b></p><div class="opts">${[0, 1, 2].map(i => btn(esc(stopText(bc, i)), {a: 'bet', card: bc, stop: i}, v.bet && v.bet.card === bc && v.bet.stop === i ? 'sel' : '')).join('')}</div>`;
    const K = v.cap, more = K.freed || 0;
    const done = [K.used, v.bet || (ins.length && !can.length)], steps = ro || v.rl ? '' : `<nav class="steps" data-testid="plan-steps" aria-label="${esc(chanName('plan', v))}">${STEPS.map((t, i) => btn(`${i + 1} ${t}${done[i] ? ' ✓' : ''}`, {ui: 'step', i}, i === step ? 'sel' : '')).join('')}</nav>`;
    if (v.rl) step = 0;
    const brokenDues = (v.dues || []).filter(d => d.st === 'broken'), overDues = (v.dues || []).filter(d => d.st === 'freed' && d.why === 'over'), freedDues = (v.dues || []).filter(d => d.st === 'freed' && d.why !== 'over');
    const dueWarn = [
      brokenDues.length && `<p class="warn due-warn">${ico('st-warn')}${esc(brokenDues.map(d => C(d.id).name).join('、'))}：${esc(U().promise.broken)}</p>`,
      overDues.length && `<p class="warn due-warn">${ico('st-warn')}${esc(overDues.map(d => `${C(d.id).name}（${promiseText(d)}）`).join('、'))}</p>`,
      freedDues.length && `<p class="hint due-warn">${esc(freedDues.map(d => `${C(d.id).name}（${promiseText(d)}）`).join('、'))}</p>`
    ].filter(Boolean).join('');
    const ateLine = K.ate && K.ate.saved > 0 && typeof U().bufSaved === 'function' ? `<p class="freed ate">${esc(X().capWhy.event)} ${K.ate.n} → ${esc(U().bufSaved(K.ate.saved))}${K.ate.lost ? `（${esc(U().cap)} −${K.ate.lost}）` : ''}</p>` : '';
    const moreLine = more ? `<p class="freed">${esc(freeText('bar', more))}</p>` : '';
    const planNotes = !ro && (ateLine || moreLine || dueWarn) ? `<div class="plan-notes">${ateLine}${moreLine}${dueWarn}</div>` : '';
    const viewBtns = [['list', '☰', VW.list], ['board', '▤', VW.board], ['matrix', '◫', VW.matrix]].map(([k, ic, lbl]) => btn(`${ic} ${esc(lbl || k)}`, {ui: 'plan-view', v: k}, planView === k ? 'on' : '').replace('<button', `<button aria-pressed="${planView === k}"`)).join('');
    const bar = `<div class="jpd-bar"><div class="jpd-views" id="jpdViews" data-testid="plan-views" role="group" aria-label="${esc(chanName('plan', v))}">${viewBtns}</div>${pick('flt', flt, cards, v)}${IP.barHint ? `<span class="jpd-hint">${esc(IP.barHint)}</span>` : ''}</div>`;
    const viewBody = planView === 'board' ? planBoardView(v, cards, debtItems, ro) : planView === 'matrix' ? planMatrixView(v, cards, debtItems, ro) : planListView(v, cards, debtItems, ro);
    const backRow = !ro && cards.some(c => c.lock && c.st === 'open') ? `<div class="backrow">${back(v)}</div>` : '';
    const archHtml = archived.length && flt === 'all' ? `<details class="plan-arch" data-id="plan-arch"${open.has('plan-arch') ? ' open' : ''}><summary><span>${esc(tx('outcome').done)}</span><span class="tag">${archived.length}</span></summary><div class="plan-arch-list">${archived.map(c => card(v, c, true)).join('')}</div></details>` : '';
    const roBanner = ro && v.phase === 'prep' && hasKey(IP, 'roHint') ? `<div class="plan-ro-bar" role="note"><p>${esc(IP.roHint)}</p>${btn(esc(((IMM().flow || {}).cta || {}).prep || U().prepDone), {a: 'prep-done'}, 'gbtn cta sm')}</div>` : '';
    return `<section class="plan s${step}${v.rl || ro ? ' rl' : ''}${ro ? ' ro' : ''}" data-testid="plan" data-step="${step}"><h1 tabindex="-1">${esc(U().sprint(v.sprint))}・${esc(chanName('plan', v))}${ro ? '' : info(tx('tips').cap, tx('tips').oneway)}</h1>
      ${roBanner}${ro ? '' : omenLine(v)}${!ro && v.sprint === v.gateAt && v.gateReq ? `<div class="gatebox"><h2>${ico('milestone')}${esc(gateWhen(v))}${info(tx('tips').gate)}</h2>${reqList(v)}</div>` : ''}
      ${ro ? '' : strip(v)}${ro ? '' : healthBox(v)}${steps}
      <div class="p-list jpd" id="backlog" data-testid="backlog">${bar}<div class="jpd-content">${viewBody}${backRow}${archHtml}</div></div>
      ${planNotes}
      ${ro || v.rl ? '' : `<div class="p-bet box" data-testid="plan-bet"><h2>${esc(tx('hist').bet)}${info(U().betHint)}</h2>${bet}</div>`}</section>`;
  }

  /* 指標為什麼動：把這一步的 ev 照來源列出來 */
  /* 事件本身和你選的做法分開列：act() 在 Daily 選做法那一步就把那筆標成 by:'opt'，不靠紀錄順序猜 */
  const why = (skip = []) => { const by = new Map(), E = X().events || {}, F = (X().okr || {}).fx; log.forEach(e => { if (e.t !== 'fx' || skip.includes(e.src)) return; const key = (e.by === 'opt' ? '>' : '') + e.src, f = by.get(key) || {}; for (const [k, n] of Object.entries(e.fx)) f[k] = (f[k] || 0) + n; by.set(key, f) });
    const name = key => { if (key[0] !== '>') return srcName(key); const v = V3.view(S), h = (v.hist.find(h => h.sprint === v.sprint) || {}).event; return U().choice((((E[key.slice(1)] || {}).opts || [])[h && h.opt] || {}).t || '') };
    return by.size ? `<h2>指標怎麼變的</h2><ul class="why">${[...by].map(([key, fx]) => { const b = `<b>${esc(name(key))}</b>`; return `<li>${F ? F(b, esc(effects(fx))) : b + esc(effects(fx))}</li>` }).join('')}</ul>` : '' };
  function review(v, title) {
    const r = v.result || {cards: []}, ask = X().stopAsk, q = r.askStop, FC = (IMM().flow || {}).cta || {};
    const rvLines = (meeting('review').lines || []).filter(Boolean), rvWho = rvLines.length ? line(rvLines[0]).who : 'ceo';
    const rvHead = `<h1 tabindex="-1">${esc(U().sprint(v.sprint))}・${esc(title || meeting('review').name)}</h1>`;
    const rvStage = extra => meetStage(rvWho, 'sc-huddle-review', rvHead, extra || `<div class="say">${rvLines.map(l => { const x = line(l); return x.who === rvWho ? `<p class="quote">${esc(x.text)}</p>` : says(v, [l]) }).join('')}</div>`, 'compact');
    const nextCta = btn(esc(FC.review || U().next), {a: 'next'}, 'gbtn cta');
    if (r.made) {
      const madeRows = r.made.map(c => `<li data-testid="result-row">${cardName(c.id)}<p class="tags">${[c.over && `+${c.over} SP`, c.eased && typeof U().bufSaved === 'function' && U().bufSaved(c.eased), c.under && KT().under(c.under), c.debt && `${DEBT().name} +${c.debt}`, c.willOwe && `${tx('steps').release}：${DEBT().name} +${c.willOwe}`].filter(Boolean).join('・')}</p></li>`).join('') || `<li data-testid="result-row">${esc(U().empty)}</li>`;
      return {html: `<section class="page meet-full">${rvStage(v.gateReq ? `<p class="hint">${esc(U().before)}</p>${reqList(v)}${(r.pending || []).length ? `<p class="hint">${esc(U().pending(r.pending.length))}</p>` : ''}` : '')}<h2>${esc(U().made)}</h2><ul class="list meet-list">${(r.pays || []).map(p => `<li class="ok" data-testid="result-row">✓ ${cardName(p.id)}<p>${esc(DEBT().name)} −${p.n}</p></li>`).join('')}${madeRows}</ul></section>`, cta: nextCta};
    }
    const item = c => { const no = ['rejected', 'failed'].includes(c.outcome) && tx('align')[c.outcome], vt = verdictText(v, c);
      if (v.rl) { const miss = c.unaligned || [], tag = c.verdict === 'fixed' ? tx('outcome').fixed : c.outcome === 'launched' && c.verdict === 'internal' ? tx('outcome').done : tx('outcome')[c.outcome];
        return `<li data-testid="result-row">${cardName(c.id)}<em class="st ${c.outcome === 'launched' || c.verdict === 'fixed' ? 'in' : 'drop'}">${esc(tag)}${c.hit ? `・${esc(U().hit(met(c.hit)))}` : ''}</em>${miss.length ? `<p class="hit">${miss.map(id => face(id, 28, mad(id))).join('')}${ico(pic('n-reject', 'st-warn'))}${esc(tx('align').missed)}：${names(miss)}</p>` : ''}${c.verdict === 'wait' || c.wait ? `<p>${esc(vt || U().waitNext)}</p>` : c.verdict === 'blown' || c.state === 'blown' || c.verdict === 'fixed' ? `<p class="result">${esc(vt)}</p>` : `${c.truth ? `<p>${esc(truth(c.truth).signal)}</p>` : ''}${vt ? `<p class="result">${esc(vt)}</p>` : ''}`}<p class="tags">${[c.over && `比預期多花 ${c.over} 點${v.sprint >= V3.last ? '' : '，下輪扣'}`, c.eased && typeof U().bufSaved === 'function' && U().bufSaved(c.eased), c.under && KT().under(c.under), c.debt && `${DEBT().name} +${c.debt}`].filter(Boolean).join('・')}</p>${terms('r' + c.id, C(c.id).name, c.truth && truth(c.truth).signal)}</li>` }
      return `<li data-testid="result-row">${cardName(c.id)}${no ? `<p class="hit">${c.unaligned.map(id => face(id, 28, mad(id))).join('')}${ico(pic('n-reject', 'st-warn'))}${esc(no)}<br>${esc(tx('align').missed)}：${names(c.unaligned)}</p>` : ''}<p>${!c.truth ? '結果還不知道，先決定停不停。' : no ? '查出來：' + esc(truth(c.truth).find) : c.st === 'stopped' ? '停下來才看清楚：' + esc(truth(c.truth).find) : esc(truth(c.truth).signal)}</p>${!no && vt ? `<p class="${c.st === 'done' && c.flop !== true && goalOf(v, c.id) === 'launch' ? 'miss ok' : 'result'}">${esc(vt)}</p>` : ''}<p class="tags">${[c.signal === false && '停損條件沒出現', c.over && `比預期多花 ${c.over} 點${v.sprint >= V3.last ? '' : '，下輪扣'}`, c.under && KT().under(c.under), c.debt && `${DEBT().name} +${c.debt}`].filter(Boolean).join('・')}</p>${noTell(c)}${terms('r' + c.id, C(c.id).name, c.truth && truth(c.truth).signal, c.truth && c.st === 'stopped' && truth(c.truth).find)}</li>` };
    const isBadCard = c => c.verdict === 'blown' || c.state === 'blown' || c.verdict === 'flop' || c.flop === true || ['rejected', 'blocked', 'failed', 'boomed'].includes(c.outcome);
    const L = window.V3L || {}, LH = pickKey(X(), 'learnHint'), cardHints = pickKey(LH, 'cards');
    const tipForCard = id => kbTip(pickKey(L.cards, id), pickKey(cardHints, id), {max: 1});
    const tipCard = !tut && !(q && v.bet) && r.cards.length ? r.cards.filter(isBadCard).concat(r.cards.filter(c => !isBadCard(c))).find(c => tipForCard(c.id)) : null;
    let revTipShown = false;
    const itemRow = c => { const h = item(c), t = tipCard && c.id === tipCard.id && !revTipShown ? tipForCard(c.id) : ''; if (!t) return h; revTipShown = true; return h.replace(/<\/li>$/, t + '</li>') };
    return {html: `<section class="page meet-full">${rvStage(v.gateReq ? `<p class="goalnow">${esc(flowReq(v.gateReq.flow.have, v.gateReq.flow.need, v.gateReq.flow.wait))}</p>` : '')}${q && v.bet ? `<div class="box stop" role="group" aria-label="${esc(tx('hist').bet)}"><h2>${ico('st-warn')}${esc(ask.title)}</h2><p>${cardName(q)}：${esc(stopText(q, v.bet.stop))}</p><div class="opts">${['stop', 'go'].map((a, i) => btn(`${esc(ask.opts[i])}<small>${esc((ask.costs || [])[i])}</small>`, {a}, 'gbtn')).join('')}</div>${says(v, ask.lines)}${terms('stop', C(q).name, stopText(q, v.bet.stop))}</div>` : ''}<ul class="list meet-list">${(r.pays || []).map(p => `<li class="ok" data-testid="result-row">✓ ${cardName(p.id)}<p>${esc(DEBT().name)} −${p.n}</p></li>`).join('')}${r.cards.length ? r.cards.map(itemRow).join('') : (r.pays || []).length ? '' : `<li data-testid="result-row">${esc(U().empty)}</li>`}</ul></section>`, cta: q && v.bet ? '' : nextCta};
  }
  function gate(v) {
    const g = (v.result || {}).gate || {pass: false, kept: [], broken: []}, FC = (IMM().flow || {}).cta || {}, RS = (IMM().saved || {}).roundStatus || {};
    const list = (t, L, ok) => `<h2 data-testid="section-head">${t}</h2><ul class="list meet-list">${L.length ? L.map(id => `<li class="${ok ? 'ok' : 'no'}">${ico(ok ? 'st-done' : 'st-warn')}${gname(id)}</li>`).join('') : `<li>${esc(tx('dash').empty)}</li>`}</ul>`;
    const goalLine = x => [x.ok, x.id === 'flow' ? flowReq(x.have, x.need, x.wait) : U().reqGoal(met(x.id), x.have, x.need)], gl = (g.goals || []).map(goalLine);
    const range = g.cards && g.cards.from != null && hasKey(U(), 'gateRange') ? `（${U().gateRange(g.cards.from, v.sprint)}）` : '';
    const heldL = (g.cards && g.cards.held) || [];
    const heldHtml = heldL.length && hasKey(U(), 'gateHeld') ? `<h2 data-testid="section-head">${esc(U().gateHeld)}${esc(range)}</h2><ul class="list meet-list">${heldL.map(id => `<li>${ico('st-info')}${gname(id)}</li>`).join('')}</ul>` : '';
    const lists = g.goals ? `<h2 data-testid="section-head">${esc(U().goalsT)}</h2><ul class="list meet-list">${gl.map(([ok, s]) => `<li class="${ok ? 'ok' : 'no'}">${ico(ok ? 'st-done' : 'st-warn')}${esc(s)}</li>`).join('')}</ul>${list(esc(U().kept + '・' + U().cardsT + range), g.cards.kept.filter(id => (v.cards.find(c => c.id === id) || {}).state !== 'blown'), true)}${heldHtml}${list(esc(U().broken + '・' + U().cardsT + range), g.cards.broken, false)}` : list(esc(U().kept), g.kept, true) + list(esc(U().broken), g.broken, false);
    const gLines = X().gate[g.pass ? 'pass' : 'fail'] || [], gWho = gLines.length ? line(gLines[0]).who : 'ceo';
    const gStage = meetStage(gWho, 'sc-huddle-release', `<h1 tabindex="-1">${esc(U().sprint(v.sprint))} ${esc(X().gate.title)}：${esc(g.pass ? (RS.pass || '') : (RS.fail || ''))}</h1>`, `<div class="say">${says(v, gLines)}</div>`, 'compact');
    return {html: `<section class="page meet-full">${gStage}${lists}</section>`, cta: btn(esc(v.sprint >= V3.last ? (FC.gateEnd || U().next) : (FC.gateNext || U().next)), {a: 'next'}, 'gbtn cta')};
  }
  const nextSeason = v => { const ids = (v.next || []).map(x => x.event), L = ((X().chain || {}).nextSeason || []).filter(n => n.events.some(e => ids.includes(e)));
    return L.length ? `<ul class="list">${L.map(n => { const x = v.next.find(x => n.events.includes(x.event)), from = x && fromText(x.from); return `<li>${esc(n.line)}${from ? `<small>${esc(U().because(x.from.sprint, from))}</small>` : ''}</li>` }).join('')}</ul>` : '' };
  const extraText = x => (x.extra || []).map(e => { const fx = effects(e.fx); return typeof U().slaExtra === 'function' ? U().slaExtra(fx) : `${e.event && events()[e.event] ? events()[e.event].name : srcName(e.event)}：${fx}` }).join('；');
  const traceList = v => (v.trace || []).length ? `<h2>${esc(U().trace)}</h2><ol class="trace">${v.trace.map(t => `<li><p><b>${esc(U().sprint(t.from.sprint))}</b> ${esc(fromText(t.from))}</p><ul>${t.steps.map(s => `<li><small>${esc(U().sprint(s.sprint))}</small>${esc(newsTitle(s))}${Object.keys(s.fx).length ? `<small>${esc(effects(s.fx))}</small>` : ''}${extraText(s) ? `<small>${esc(extraText(s))}</small>` : ''}</li>`).join('')}</ul></li>`).join('')}</ol>` : '';
  /* 停掉的卡沒上線，不能寫上線後的訊號；查過的卡，「當時知道」已經寫過了 */
  const bounced = (v, k) => ((v.hist.find(h => h.sprint === k.sprint) || {}).unaligned || []).find(u => u.card === k.card);
  const seen = (k, no) => { const t = no ? (k.knew ? '' : '查出來：' + truth(k.truth).find) : k.then === 'saved' || k.then === 'missed' ? (k.knew ? '' : '停下來才看清楚：' + truth(k.truth).find) : truth(k.truth).signal; return t ? `<p>${esc(t)}</p>` : '' };
  function end(v) {
    const E = X().end, K = v.end || {kind: 'demo'};
    if (tut) {
      const SL = (IMM().settings || {}).learn || {};
      const tutTip = kbTip([], SL.desc || '', {homeLink: true, linkLabel: SL.label || tx('menu').learn, cls: 'kb-tip-tut'});
      return `<section class="page end-page end-tut">${hud(v, {lite: true, staticOkr: true})}<div class="end-inner"><div class="hero win" data-testid="end-reason">${face('pm', 96, 'hi')}<h1 tabindex="-1">${esc(E.kind.tut)}</h1><p>${esc(E.note.tut)}</p><p>${esc((X().tut || {}).end)}</p></div>${dock(btn(askNew ? esc(U().newSeason + '？') : esc(tx('home').first), {ui: 'start'}, 'cta wide') + (askNew ? warnNew : ''))}${btn(esc(tx('menu').home), {ui: 'home'}, 'wide')}${tutTip}</div></section>`;
    }
    const tone = K.kind === 'pass' || K.kind === 'demo' ? 'win' : K.kind === 'blow' ? 'lost' : 'short';
    const why = (K.why || []).map(w => w.id === 'flow' ? U().endWhy.flow(w.have, w.need) : w.id === 'broken' ? U().endWhy.broken(w.have, w.need, (w.cards || []).map(id => C(id).name)) : U().endWhy.goal(met(w.id), w.have, w.need)), w = K.kind === 'miss' && (K.why || [])[0], title = w && (E.missWhy || {})[w.id] ? E.missWhy[w.id](w.have, w.need) : why[0] || E.kind[K.kind] || (K.kind === 'demo-miss' ? '第一次發布沒過' : K.kind);
    const endNote = (w && w.id === 'flow' && hasKey(E, 'missNoteFlow') ? E.missNoteFlow(w.have) : (w && (E.missNote || {})[w.id])) || (E.note || {})[K.kind], B = X().boss && X().boss.end, bossLine = B && (w && w.id === 'flow' && hasKey(B, 'missWhyFlow') ? B.missWhyFlow(w.have) : (w && (B.missWhy || {})[w.id]) || B[K.kind]);
    const IF = IMM().finale || {}, FL = IMM().flow || {}, FC = FL.cta || {}, FS = FL.status || {};
    const finalMet = m => { const g = ((K.gate && K.gate.goals) || []).find(x => x.id === m.id), need = g ? g.need : v.win && v.win.need && v.win.need[m.id] != null ? v.win.need[m.id] : null;
      const bad = endBad(v, m);
      const ok = !bad && (g ? g.ok : K.kind !== 'blow' && need != null);
      const sub = need != null ? (bad ? (IF.goalMiss ? IF.goalMiss(need) : '') : ok ? (IF.goalOk ? IF.goalOk(need) : '') : '') : (bad ? (IF.failHit ? IF.failHit(m.fail) : '') : (IF.failOk ? IF.failOk(m.fail) : ''));
      return `<li class="${bad ? 'danger' : ok ? 'ok' : ''}"><span>${esc(met(m.id))}</span><b>${m.v}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</li>` };
    const badgeTxt = tone === 'win' ? (IF.badgePass || '') : tone === 'lost' ? (IF.badgeBlow || '') : (IF.badgeMiss || '');
    const stampTxt = tone === 'win' ? (IF.stampPass || '') : tone === 'lost' ? (IF.stampBlow || '') : (IF.stampMiss || '');
    const badgeCls = tone === 'win' ? 'good' : tone === 'lost' ? 'danger' : 'warn';
    const endTitle = K.title ? ('titles' in E && E.titles && K.title in E.titles ? E.titles[K.title] : 'titles' in IF && IF.titles && K.title in IF.titles ? IF.titles[K.title] : K.title) : '';
    const shareArt = tone === 'win' ? 'end-builder' : tone === 'lost' ? 'end-shutdown' : 'end-steady';
    const bossMood = tone === 'win' ? 'hi' : tone === 'lost' ? 'lo' : 'neutral';
    const vnLines = [
      {who: 'ceo', text: K.kind === 'blow' ? ((K.fail && (E.fail || {})[K.fail]) || title) : K.kind === 'miss' ? [title, endNote].filter(Boolean).join('。') : (endNote || title)},
      {who: 'boss', text: bossLine ? line(bossLine).text : (endNote || title), stamp: stampTxt}
    ];
    if (finStep < vnLines.length) {
      const cur = vnLines[finStep], spk = cast(cur.who);
      const bodyChar = id => `<figure class="who vn-char${id === cur.who ? ' on' : ''}" data-who="${esc(id)}"><img src="${ART}v3-body-${id}.webp" alt="${esc(cast(id).name)}" width="480" height="720"></figure>`;
      const progTxt = IF.prog ? IF.prog(finStep + 1, vnLines.length) : '';
      const footCta = btn(esc(finStep === vnLines.length - 1 ? (FC.endReport || U().next) : (FC.endNext || U().next)), {ui: 'fin-next'}, 'gbtn cta sm');
      return `<section class="talk vn-screen fin-vn-screen"><div class="vn-main"><div class="vn-top">${progTxt ? `<span class="vn-chap">${esc(progTxt)}</span>` : ''}${endTitle ? `<span class="vn-chap fin-title" data-testid="end-title">${esc(endTitle)}</span>` : ''}<h1 class="sr" tabindex="-1">${esc(title)}</h1>${IF.skip ? btn(esc(IF.skip), {ui: 'fin-report'}, 'gbtn ghost sm vn-skip') : ''}${gear()}</div>
        <ul class="met final fin-stage-mets" data-testid="end-metrics">${v.metrics.map(finalMet).join('')}</ul>
        ${cur.stamp ? `<div class="vn-stamp-over show ${tone}" role="status">${esc(cur.stamp)}</div>` : ''}
        <div class="vn-stage"><div class="cast vn-cast">${['boss', 'ceo'].map(bodyChar).join('')}</div></div>
        <div class="vn-box say vn-clickable" data-ui="fin-next" data-testid="end-reason" role="button" tabindex="0" aria-live="polite"><div class="vn-name">${esc(spk.name)}${spk.role ? ` <small>${esc(spk.role)}</small>` : ''}</div><p class="vn-text">${esc(cur.text)}</p>${IF.tapNext ? `<span class="vn-next">${esc(IF.tapNext)}</span>` : ''}</div></div>
        <footer class="gfoot vn-foot"><div class="foot-mid">${esc(FS.endVn || '')}</div><div class="foot-cta">${footCta}</div></footer></section>`;
    }
    const renM = v.metrics.find(x => x.id === 'ren'), gmM = v.metrics.find(x => x.id === 'gm');
    const shareStats = [renM && `${met('ren')} ${renM.v}`, gmM && `${met('gm')} ${gmM.v}`, shareStoryTxt(v)].filter(Boolean).join('・');
    const traceCard = (v.trace || []).length || (v.next || []).length ? `<div class="fin-card">${traceList(v)}${nextSeason(v)}</div>` : '';
    const L = window.V3L || {}, LH = pickKey(X(), 'learnHint'), cardHints = pickKey(LH, 'cards');
    const keysCard = `<div class="fin-card"><h2>${esc(IF.keysTitle || E.keys)}</h2><ol class="keys">${v.keys.map(k => { const no = bounced(v, k); return `<li class="${!no && (k.then === 'good' || k.then === 'saved') ? 'ok' : 'no'}"><h3>${esc(U().sprint(k.sprint))}・${cardName(k.card)}</h3><p>${esc(E.knew(k.knew ? truth(k.truth).find || '' : '', v.keys.indexOf(k)))}</p>${v.rl ? (k.boom ? `<p>${esc(U().boomAt(k.boom))}</p>` : '') : `<p>${esc(E.bet(k.bet == null ? '' : stopText(k.card, k.bet)))}</p>`}${k.state === 'blown' || k.boom ? '' : seen(k, no)}${noTell(k)}<p class="verdict">${esc(no ? tx('align')[no.how] : E.then(k.then))}</p>${kbTip(pickKey(L.cards, k.card), pickKey(cardHints, k.card), {max: 2, cls: 'kb-tip-end'})}</li>` }).join('') || `<li>${esc(U().empty)}</li>`}</ol></div>`;
    const R = 'retro' in X() ? X().retro : null, retroOk = {checked: 1, paid: 1};
    const retroItems = R && Array.isArray(v.retro) ? v.retro.map(r => { if (!r || !r.id || !(r.id in R) || !R[r.id]) return ''; const t = R[r.id], did = typeof t.did === 'function' ? t.did(r.n) : (t.did || ''), tip = t.tip || ''; if (!did && !tip) return ''; return `<li class="${retroOk[r.id] ? 'retro-ok' : 'retro-warn'}">${did ? `<p class="retro-did">${esc(did)}</p>` : ''}${tip ? `<p class="retro-tip">${esc(tip)}</p>` : ''}${kbTip([r.concept, t.concept], '', {max: 2, allowNoHint: true, cls: 'kb-tip-compact'})}</li>` }).filter(Boolean) : [];
    const retroCard = retroItems.length ? `<div class="fin-card retro-card" data-testid="retro">${'title' in R && R.title ? `<h2>${esc(R.title)}</h2>` : ''}<ul class="retro-list">${retroItems.join('')}</ul></div>` : '';
    const shareBox = `<aside class="share-box"><h2>${esc(IF.shareTitle || '')}</h2><div class="share-card-preview">${has(shareArt) ? `<img class="art" src="${ART}${shareArt}.webp" alt="">` : ''}<div class="share-tags"><span class="tag ${badgeCls}">${esc(IF.shareBadge ? IF.shareBadge(tone === 'win') : '')}</span>${endTitle ? `<span class="tag purple fin-title">${esc(endTitle)}</span>` : ''}</div><h3>${esc(title)}</h3><p>${esc(shareStats)}</p></div><div class="share-btns">${btn(`${ico('btn-copy')}${esc(shareCopied ? (IF.btnCopied || '') : (IF.btnCopy || ''))}`, {ui: 'share-copy'}, 'gbtn cta sm')}<button type="button" class="gbtn sm" disabled>${ico('btn-download')}${esc(IF.btnDownload || '')}</button><button type="button" class="gbtn sm comm-btn" disabled>${ico('btn-community')}${esc(IF.btnCommunity || '')}</button><button type="button" class="gbtn sm kofi-btn" disabled>${ico('btn-kofi')}${esc(IF.btnKofi || '')}</button></div></aside>`;
    const replayBtn = IF.replayVn ? btn(esc(IF.replayVn), {ui: 'fin-replay'}, 'gbtn ghost sm fin-replay') : '', RS = (IMM().saved || {}).roundStatus || {};
    return `<section class="page end-page fin-report fin-report-screen">${hud(v, {lite: true, staticOkr: true})}<div class="fin-report-body"><div class="end-inner"><div class="hero fin-hero ${tone}" data-testid="end-reason">${face(v.ch && has('boss-' + bossMood) ? 'boss' : 'pm', 84, bossMood)}<div class="fin-hero-txt">${badgeTxt ? `<span class="tag ${badgeCls}">${esc(badgeTxt)}</span>` : ''}${endTitle ? `<span class="tag purple fin-title" data-testid="end-title">${esc(endTitle)}</span>` : ''}<h1 tabindex="-1">${esc(title)}</h1>${endNote ? `<p>${esc(endNote)}</p>` : ''}${w && w.cards && w.cards.length ? `<p>${esc(E.missCards(w.cards.map(id => C(id).name).join('、')))}</p>` : ''}${K.fail && (E.fail || {})[K.fail] ? `<p>${esc(E.fail[K.fail])}</p>` : ''}</div>${replayBtn}</div>${v.ch && bossLine ? says(v, [bossLine], () => bossMood) : ''}${why.length > 1 ? `<ul class="list">${why.slice(1).map(s => `<li class="no" data-testid="end-reason">${ico('st-warn')}${esc(s)}</li>`).join('')}</ul>` : ''}${Object.keys(v.gates).length ? `<ul class="checks" aria-label="${esc(X().gate.title)}">${Object.entries(v.gates).map(([n, ok]) => `<li class="${ok ? 'ok' : 'no'}">${esc(U().sprint(+n))} ${esc(X().gate.title)} ${esc(ok ? (RS.pass || '✓') : (RS.fail || '✕'))}</li>`).join('')}</ul>` : ''}
      <ul class="met final fin-mets" data-testid="end-metrics">${v.metrics.map(finalMet).join('')}</ul>
      <div class="fin-cols"><div class="fin-left">${traceCard}${keysCard}${retroCard}</div>${shareBox}</div></div></div>
      <footer class="gfoot fin-foot"><div class="foot-mid">${esc(FS.endReport || '')}</div><div class="foot-cta">${btn(ico('nav-retry') + esc(FC.restart || U().restart), {ui: 'restart'}, 'gbtn cta')}</div></footer></section>`;
  }

  /* 用語：從畫面上的字比對 V3L.terms（含 also），長的先比；一次只開一個。w＝開在哪一塊 */
  function terms(w, ...texts) {
    const T = (window.V3L || {}).terms || {}; let s = texts.filter(Boolean).join(' ');
    const names = Object.keys(T).filter(k => k !== 'PM').flatMap(k => [k].concat(T[k].also || []).map(n => [n, k])).sort((a, b) => b[0].length - a[0].length), hit = [];
    for (const [n, k] of names) if (s.includes(n)) { s = s.split(n).join('　'); if (!hit.includes(k)) hit.push(k) }
    if (!hit.length) return '';
    const open1 = hit.find(k => term === w + ':' + k);
    const seeKb = pickKey(U(), 'seeKb') || tx('menu').learn;
    return `<div class="terms">${hit.map(k => btn(T[k].concept ? esc(k) : `${esc(k)}<span class="term-i" aria-hidden="true">ⓘ</span>`, {ui: 'term', k, w}, T[k].concept ? 'kb' : 'term-chip').replace('<button', `<button aria-expanded="${k === open1}"`)).join('')}${open1 ? `<p>${esc(T[open1].short)}${T[open1].concept ? ` <a class="learn" href="${kbHref(T[open1].concept)}" target="_blank" rel="noopener">${esc(seeKb)} <span aria-hidden="true">↗</span></a>` : ''}</p>` : ''}</div>`;
  }
  const dock = h => `<div class="dock">${h}</div>`;
  const warnNew = '<p class="miss" role="status">目前的進度會不見。再按一次才開始。</p>';
  function setup() {
    const saved = window.v3Save && v3Save.load(), stale = window.v3Save && v3Save.stale;
    const at = saved && V3.view(saved), isNew = false, more = open.has('custom');
    const IH = IMM().home || {}, IS = IMM().setup || {}, FC = (IMM().flow || {}).cta || {};
    const nLearn = Object.keys(window.CONCEPTS || {}).length || 192;
    if (!more) {
      const startLbl = at ? U().newSeason : (IH.start || U().start);
      const startBtn = btn(`${ico('milestone')}<span>${esc(startLbl)}</span><span class="sub">${esc(IH.startSub || '')}</span>`, {ui: 'expand'}, !at ? 'gbtn cta wide' : 'gbtn wide').replace('<button', '<button aria-expanded="false"');
      const tutBtn = btn(`${ico('m-goal')}<span>${esc(IH.tut || tx('home').tut)}</span><span class="sub">${esc(IH.tutSub || '')}</span>`, {ui: 'tut'}, 'gbtn wide');
      const contBtn = at ? btn(`${ico('milestone')}<span>${esc(IH.cont || U().cont)}<small>${esc(U().sprint(at.sprint))}・${esc(U().phase[at.phase] || at.phase)}</small></span>`, {ui: 'resume'}, 'gbtn cta wide') : '';
      const learnBtn = `<a class="btn gbtn ghost wide" href="learn.html" target="_blank" rel="noopener">${ico('nav-learn')}<span>${esc(IH.learn || tx('menu').learn)}</span><span class="sub">${esc(IH.learnSub ? IH.learnSub(nLearn) : '')}</span></a>`;
      const rulesOpen = open.has('rules');
      const rulesPop = rulesOpen ? `<div class="win-pop open"><b>${esc(IH.rulesTitle || '')}</b><ul>${(IH.rules || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>${winBox()}</div>` : '';
      return `<section class="home-screen home">${topGear()}<div class="home-stage"><div class="home-in"><span class="home-badge">${esc(IH.badge || '')}</span><h1 class="home-title" tabindex="-1"><span>${esc(IH.eyebrow || '')}</span>${esc(IH.title || '')}</h1><p class="home-lead">${esc(IH.lead || tx('home').line)}</p>${stale ? '<p class="miss" role="status">遊戲更新了，上次的進度接不上，請重新開始。</p>' : ''}<div class="acts home-acts">${contBtn}${isNew ? tutBtn + startBtn : startBtn + tutBtn}${learnBtn}</div>${rulesPop}</div></div>
        <footer class="gfoot"><div class="foot-mid">${btn(`${ico('trophy')}${esc(IH.rulesBtn || X().win.title)}`, {ui: 'rules'}, 'gbtn ghost sm').replace('<button', `<button aria-expanded="${rulesOpen}"`)}</div></footer></section>`;
    }
    const tracks = IS.tracks || {}, tob = tracks.tob || {name: '', short: '', desc: '', meta: n => `${n}`}, st = IS.status || {};
    const bgMap = IS.bg || {}, tieMap = IS.tie || {}, curBg = bgMap[sel.bg] || {name: '', short: '', desc: ''}, curTie = tieMap[sel.tie] || {name: '', who: '', desc: ''};
    const bgBtns = [['general', 'pm-hi'], ['eng', 'd-eng'], ['design', 'd-design']].map(([id, ic]) => { const x = bgMap[id] || {}; return btn(`<img src="${ART}${ic}.webp" alt=""><div><b>${esc(x.short || x.name || id)}</b><small>${esc(x.tag || '')}</small></div>`, {ui: 'sel', k: 'bg', id}, 'copt' + (sel.bg === id ? ' sel' : '')).replace('<button', `<button aria-pressed="${sel.bg === id}"`) }).join('');
    const tieBtns = [['design', 'design-hi'], ['eng', 'eng-hi'], ['sales', 'sales-hi']].map(([id, ic]) => { const x = tieMap[id] || {}; return btn(`<img src="${ART}${ic}.webp" alt=""><div><b>${esc(x.name || id)}</b><small>${esc(x.who || '')}</small></div>`, {ui: 'sel', k: 'tie', id}, 'copt' + (sel.tie === id ? ' sel' : '')).replace('<button', `<button aria-pressed="${sel.tie === id}"`) }).join('');
    const soonBtns = [['toc', 'd-growth'], ['platform', 'd-ops']].map(([k, ic]) => { const x = tracks[k] || {}; return `<button type="button" class="copt locked" disabled aria-disabled="true"><img src="${ART}${ic}.webp" alt=""><div><b>${esc(x.name || k)}</b><small>${esc(st.soon || x.status || '')}</small></div></button>` }).join('');
    const go = btn(esc(askNew ? U().newSeason + '？' : (FC.setup || U().begin)), {ui: 'start'}, 'gbtn cta');
    return `<section class="setup-screen">${topGear()}<div class="setup-body"><div class="setup-art"><div class="setup-art-card"><b>${esc(IS.selected ? IS.selected(tob.name) : tob.name)}</b><h2>${esc(IS.summary ? IS.summary(curBg.name, curTie.name) : '')}</h2><p>${esc(curBg.desc)} ${esc(curTie.desc)}</p></div></div>
      <div id="custom" class="setup-panel"><h1 tabindex="-1">${esc(IS.title || tx('home').custom)} ${btn(esc(IS.backHome || ''), {ui: 'expand'}, 'gbtn ghost sm')}</h1>
        <div class="setup-group"><h3>${esc(IS.trackTitle || '')} <small>${esc(IS.trackHint || '')}</small></h3><div class="choice-grid"><button type="button" class="copt sel" aria-pressed="true"><img src="${ART}d-ai.webp" alt=""><div><b>${esc(tob.name)} <span class="tag good">${esc(st.open || tob.status || '')}</span></b><small>${esc((tob.meta ? tob.meta(V3.last) + '・' : '') + (tob.desc || ''))}</small></div></button><div class="tracks-soon">${soonBtns}</div></div></div>
        <div class="setup-group"><h3>${esc(IS.bgTitle || '')}</h3><div class="choice-grid cols3">${bgBtns}</div></div>
        <div class="setup-group"><h3>${esc(IS.tieTitle || '')}</h3><div class="choice-grid cols3">${tieBtns}</div></div>
      </div></div>
      <footer class="gfoot"><div class="foot-mid"><span>${esc(IS.footHint ? IS.footHint(tob.short, curBg.short, curTie.name) : '')}</span>${askNew ? warnNew : ''}</div><div class="foot-cta">${go}</div></footer></section>`;
  }

  /* 線索牆：Post-it 便利貼（淡紫＝口風未處理、暖黃＝已查證線索、薄荷綠＝已處理口風） */
  const clueKeys = v => v.cards.filter(c => c.truth).map(c => c.truth).concat(v.omen ? [v.omen.id] : []);
  function clues(v) {
    const ISV = IMM().saved || {}, notes = [];
    if (v.omen) {
      const t = (X().omens || {})[v.omen.id], x = line(t || (v.omen.who || 'pm') + '|');
      notes.push(`<article class="postit omen"><div class="ptag"><span>${esc(ISV.omenFrom ? ISV.omenFrom(cast(x.who).name) : cast(x.who).name)}</span><span>${esc(ISV.tagUnresolved || '')}</span></div><b>${esc((ISV.noteState || {}).omen || tx('clues').omen)}</b><p>${esc(x.text)}</p></article>`);
    }
    for (const c of v.cards.filter(c => c.truth)) {
      const how = gapt(c).name || U().gap;
      notes.push(`<article class="postit found"><div class="ptag"><span>${esc(ISV.tagFound ? ISV.tagFound(how) : how)}</span><span>${esc(c.goal ? tx('goal')[c.goal] : '')}</span></div><b>${esc(C(c.id).name)}</b><p>${esc(truth(c.truth).find)}</p></article>`);
    }
    for (const h of (v.hist || []).slice().reverse()) {
      if (!h.calm) continue;
      notes.push(`<article class="postit calm"><div class="ptag"><span>${esc(U().sprint(h.sprint))}</span><span>${esc(ISV.tagResolved || '')}</span></div><b>${esc((X().calm || {})[h.calm] || srcName(h.calm))}</b></article>`);
    }
    return `<div class="saved-head"><h2>${esc(ISV.wallTitle || tx('clues').found)}</h2><span class="saved-legend">${esc(ISV.legend || '')}</span></div><div class="postit-wall" data-testid="saved-notes">${notes.length ? notes.join('') : `<p class="hint">${esc(tx('clues').none)}</p>`}</div>`;
  }
  /* 獨立 Prod Backlog 已併入 Planning，共用單一清單來源 */
  /* 每個 Sprint 最後看到的指標值，存在這台裝置上（rules 的 hist 還沒帶指標） */
  const okrLog = () => { try { return JSON.parse(store.get(OKR)) || {} } catch (e) { return {} } };
  const okrSave = v => { if (tut || v.phase === 'intro') return; const L = okrLog(); L[v.sprint] = Object.assign(Object.fromEntries(v.metrics.map(m => [m.id, m.v])), {debt: v.debt.all}); store.set(OKR, JSON.stringify(L)) };
  /* 舊規則 opts 是陣列（用順序），事件鏈是物件（用 id） */
  const optText = (E, o) => { const t = (((E || {}).opts || {})[o] || {}).t; return typeof t === 'function' ? t('') : t };
  /* 一則通知的標題；回顧的步驟也用它 */
  function newsTitle(x) {
    const T = tx('news'), O = X().okr, nm = x.card ? C(x.card).name : '', E = x.event && events()[x.event];
    if (x.kind === 'saved') return `${savedBy(x.why, x.part, !!E)}${E ? `（${E.name}）` : ''}`;
    if (x.kind === 'result') {
      if (x.flop === true) return O.flop(nm);
      if (x.opt === 'fix' && hasKey(O, 'resFix')) return O.resFix(nm);
      if (x.opt === 'ride' && hasKey(O, 'resRide')) return O.resRide(nm);
      const st = ((S ? V3.view(S).cards : []).find(c => c.id === x.card) || {}).state;
      return x.flop === false ? O.used(nm) : st === 'used' ? O.used(nm) : st === 'unused' ? O.flop(nm) : st === 'fixed' && O.fixed ? O.fixed(nm) : T.done(nm);
    }
    if (x.kind === 'bug') return O.boom(nm) + (E ? `（${E.name}）` : '');
    if (x.kind === 'choice') return ['rollback', 'fix', 'ride'].includes(x.opt) ? O[x.opt](nm) : !E ? srcName(x.src) : U().choice(optText(E, x.opt == null ? (x.from || {}).opt : x.opt) || E.name);
    if (x.kind === 'calm') return (X().calm || {})[x.event] || T.calm(srcName(x.event || x.src));
    if (x.kind === 'solved') return T.solved(E ? E.name : nm || srcName(x.src));
    if (x.kind === 'bite') return E ? T.bite(E.name) : T.waited(nm);
    if (x.kind === 'event') return T.event(E ? E.name : nm);
    if (x.kind === 'upkeep') return T.upkeep(nm);
    if (x.kind === 'gate') return X().gate.title;
    return x.src === 'spared' ? T.spared : srcName(x.src);
  }
  /* 當初是哪一步 */
  function fromText(f) {
    if (!f || f.step === 'market') return '';
    const T = tx('via'), nm = f.card ? C(f.card).name : '', E = f.event && events()[f.event];
    if (f.step === 'mood') return T.mood(cast(f.who).name, f.how, f.rel, f.line, f.start);
    if (f.step === 'daily') return T.daily(E ? E.name : nm, E ? optText(E, f.opt) : ((X().bug.opts || {})[f.opt] || {}).t);
    if (['full', 'custom', 'vol'].includes(f.how) && f.step === 'plan') return T[f.how];
    if (f.step === 'release') return f.how === 'hold' ? T.hold(nm) : f.qa === 'bug' ? T.shipBug(nm) : f.qa === 'untested' ? T.shipRaw(nm) : T.ship(nm);
    return !nm ? '' : f.how === 'skip' ? T.skip(nm) : T.did(nm);
  }
  const causes = (v, n, k) => v.rl ? v.news.filter(x => x.sprint === n && x.fx[k]).map(x => { const ex = (x.extra || []).filter(e => e.fx && e.fx[k]).map(e => typeof U().slaExtra === 'function' ? U().slaExtra(signed(e.fx[k])) : `${e.event && events()[e.event] ? events()[e.event].name : srcName(e.event)} ${signed(e.fx[k])}`).join('、'); return `${newsTitle(x)} ${signed(x.fx[k])}${ex ? `（${ex}）` : ''}` }) : news.list.filter(x => x.sprint === n).flatMap(x => x.d || []).filter(([, fx]) => fx[k]).map(([who, fx]) => `${who} ${signed(fx[k])}`);
  /* 趨勢：每輪最後的指標在 hist[].m；技術債還是看本機記的。不讀比現在晚的輪次 */
  const trend = v => { const L = {}; if (!tut) for (const [k, x] of Object.entries(okrLog())) if (+k <= v.sprint) L[k] = x; for (const h of v.hist || []) if (h.m && h.sprint <= v.sprint) L[h.sprint] = Object.assign({}, L[h.sprint], h.m); return L };
  /* 同比例小折線：x 固定 6 個 Sprint。紅紫只給門檻線 */
  function spark(v, k, name, L, max, fail, goal) {
    const at = n => (n - 1) / (V3.last - 1) * 100, Y = x => 100 - Math.max(0, Math.min(max, x)) / max * 100;
    const pts = Object.keys(L).map(Number).filter(n => n <= v.sprint && L[n][k] != null).sort((a, b) => a - b).map(n => ({n, v: L[n][k]}));
    const line = (y, cls) => y == null ? '' : `<line class="${cls}" x1="0" x2="100" y1="${Y(y)}" y2="${Y(y)}"/>`;
    return `<div class="spark"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${line(fail, 'red')}${line(goal, 'purple')}<polyline points="${pts.map(p => at(p.n) + ',' + Y(p.v)).join(' ')}"/></svg>${pts.map(p => { const why = causes(v, p.n, k), t = `${U().sprint(p.n)}：${p.v}${why.length ? '｜' + why.join('、') : ''}`;
      return `<button type="button" class="pt${p.n > V3.last / 2 ? ' end' : ''}" style="left:${at(p.n)}%;top:${Y(p.v)}%" aria-label="${esc(name + ' ' + t)}" data-tip="${esc(t)}"></button>` }).join('')}</div>`;
  }
  function dashboard(v) {
    const L = trend(v), G = tx('dash'), IO = IMM().okr || {};
    const T1 = IO.tier1 || {}, T2 = IO.tier2 || {}, T3 = IO.tier3 || {}, T4 = IO.tier4 || {};
    const main = x => x.id === 'ren' || x.id === 'gm';
    const ren = v.metrics.find(x => x.id === 'ren'), gm = v.metrics.find(x => x.id === 'gm'), near = v.metrics.find(danger);
    const w = v.win, q = v.gateReq;
    const bothOk = ren && gm && ren.goal != null && gm.goal != null && ren.v >= ren.goal && gm.v >= gm.goal;
    const needMore = w ? Math.max(0, w.need.flow - w.have.length) : 0;
    const execTitle = near && T1.headDanger ? T1.headDanger(met(near.id)) : bothOk && T1.headLead ? T1.headLead(needMore) : (T1.headBehind || G.story);
    const execDesc = near && T3.nearFail ? `${met(near.id)}（${near.v}）：${T3.nearFail(near.v - near.fail)}` : (T1.desc || '');
    let storyCard = '', brokenCard = '';
    if (w) {
      /* win.have 已含 win.wait，絕不重複相加；去重只為相容舊規則 */
      const waitSet = new Set(w.wait || []), list = w.have.concat((w.wait || []).filter(id => !w.have.includes(id)));
      const slots = Array.from({length: w.need.flow}, (_, i) => {
        const id = list[i]; if (!id) return `<li><span>${esc(T1.storyEmpty || G.empty)}</span></li>`;
        const isW = waitSet.has(id), nm = C(id).name;
        const lbl = isW ? (T1.storyWait ? T1.storyWait(nm) : nm) : (T1.storyOk ? T1.storyOk(nm) : nm);
        return `<li class="${isW ? 'wait' : 'ok'}" tabindex="0" data-tip="${esc(nm)}${isW ? `（${esc(G.wait)}）` : ''}"><span>${esc(lbl)}</span></li>`;
      }).join('');
      const max = w.need.broken, used = v.rl ? w.broken : (q ? q.broken.have : 0), left = Math.max(0, max - used);
      const WD = pickKey(U(), 'winDrop') || {};
      const waitNames = (w.wait || []).map(id => esc(C(id).name)).join('、');
      const dropHtml = (w.drop || []).length ? `<ul class="win-drop">${w.drop.map(d => { const fn = pickKey(WD, d.why); return fn ? `<li>${esc(fn(C(d.id).name))}</li>` : '' }).filter(Boolean).join('')}</ul>` : '';
      storyCard = `<article class="kpi kpi-card"><h3>${ico('milestone')}<span>${esc(T1.storyTitle || G.story)}</span><b>${w.have.length} / ${w.need.flow}</b></h3>${(w.wait || []).length ? `<p class="marks">${esc(G.wait)}（${w.wait.length}）：${waitNames}</p>` : ''}<ol class="slot3">${slots}</ol>${dropHtml}</article>`;
      brokenCard = `<article class="kpi kpi-card"><h3>${ico('scale')}<span>${esc(T1.brokenTitle || G.broken)}</span><b>${esc(T1.brokenLeft ? T1.brokenLeft(left) : String(left))}</b></h3><div class="token-row"><p class="token" role="img" aria-label="${esc(G.left(left))}">${Array.from({length: max}, (_, i) => `<i class="${i < used ? 'spent' : ''}"></i>`).join('')}${used > max ? `<b>+${used - max}</b>` : ''}</p><span class="hint">${esc(T1.brokenCount ? T1.brokenCount(used) : '')}</span></div></article>`;
    }
    const tier1 = `<section class="okr-layer dash-exec" data-testid="okr-layer" data-layer="1" aria-label="${esc(T1.title || '')}"><div class="exec-summary${near ? ' alert' : bothOk ? ' good' : ''}"><h2>${esc(execTitle)}</h2><p>${esc(execDesc)}</p></div>${storyCard}${brokenCard}</section>`;

    const big = v.metrics.filter(main).map(x => {
      const g = x.goal, mark = (pos, cls) => pos == null ? '' : `<s class="${cls}" style="left:${pos}%"></s>`;
      const diffTag = g == null ? '' : x.v > g ? `<span class="tag good">${esc(T2.above ? T2.above(x.v - g, g) : `+${x.v - g}`)}</span>` : x.v < g ? `<span class="tag warn">${esc(T2.below ? T2.below(g - x.v, g) : `-${g - x.v}`)}</span>` : `<span class="tag accent">${esc(T2.atGoal ? T2.atGoal(g) : String(g))}</span>`;
      return `<article class="kpi kpi-card" id="kpi-${x.id}"><h3>${ico(MICON[x.id])}<span>${esc(met(x.id))}</span>${diffTag}<b>${x.v}</b></h3><div class="bullet" role="img" aria-label="${esc(met(x.id))} ${x.v}，${esc(G.fail)} ${x.fail}${g ? `，${esc(G.goal)} ${g}` : ''}"><u style="width:${Math.max(0, Math.min(100, x.v))}%"></u>${mark(x.fail, 'red')}${mark(g, 'purple')}</div><p class="marks"><span><i class="red"></i>${esc(G.fail)} ${x.fail}</span>${g ? `<span><i class="purple"></i>${esc(G.goal)} ${g}</span>` : ''}</p>${spark(v, x.id, met(x.id), L, 100, x.fail, g)}</article>`;
    }).join('');
    const tier2 = `<section class="okr-layer okr-grid2" data-testid="okr-layer" data-layer="2" aria-label="${esc(T2.title || '')}">${big}</section>`;

    const debtMax = Math.max(window.V3D.debt.max, v.debt.all);
    const guardrails = v.metrics.filter(x => !main(x)).map(x => {
      const warn = danger(x), stTag = warn ? `<span class="tag danger">${esc(T3.nearFail ? T3.nearFail(x.v - x.fail) : '')}</span>` : `<span class="tag good">${esc(T3.safe || '')}</span>`;
      return `<article class="kpi kpi-card${warn ? ' warn-card' : ''}" id="kpi-${x.id}"><h3>${ico(MICON[x.id])}<span>${esc(met(x.id))}</span><b>${x.v}</b></h3>${stTag}${spark(v, x.id, met(x.id), L, 100, x.fail, null)}</article>`;
    }).join('') + `<article class="kpi kpi-card" id="kpi-debt"><h3>${ico('m-debt')}<span>${esc(DEBT().name)}</span><b>${v.debt.all}</b></h3><span class="tag ${v.debt.all ? 'warn' : 'good'}">${esc(v.debt.all ? (T3.debtCost ? T3.debtCost(v.debt.all) : '') : (T3.safe || ''))}</span>${spark(v, 'debt', DEBT().name, L, debtMax, null, null)}</article>`;
    const tier3 = `<section class="okr-layer okr-grid3" data-testid="okr-layer" data-layer="3" aria-label="${esc(T3.title || '')}">${guardrails}</section>`;

    const ss = Object.keys(L).map(Number).filter(n => n <= v.sprint).sort((a, b) => a - b);
    const table = ss.length ? `<details class="tbl"><summary>${esc(G.table)}</summary><table class="okrh"><thead><tr><th scope="col">指標</th>${ss.map(n => `<th scope="col">S${n}</th>`).join('')}</tr></thead><tbody>${v.metrics.map(m => `<tr><th scope="row">${esc(met(m.id))}</th>${ss.map(n => `<td>${L[n][m.id] == null ? '' : L[n][m.id]}</td>`).join('')}</tr>`).join('')}</tbody></table></details>` : '';
    const jumps = ['ren', 'gm'].map(id => btn(esc(T4.jump ? T4.jump(met(id)) : met(id)), {ui: 'kpi', id}, 'tag accent')).join('');
    const tier4 = `<section class="okr-layer okr-feed" data-testid="okr-layer" data-layer="4" aria-label="${esc(T4.title || '')}"><div class="okr-feed-head"><h3>${esc(T4.roundTitle ? T4.roundTitle(v.sprint) : tx('noti'))}</h3><div class="okr-jumps">${jumps}</div></div>${newsList(v)}${q && v.sprint === v.gateAt ? `<div class="gatebox"><h3>${esc(gateWhen(v))}</h3>${reqList(v)}</div>` : ''}${table}</section>`;

    const okrTerms = terms('okr', chanName('okr', v), ...v.metrics.map(m => met(m.id)), DEBT().name);
    return `<div class="dash okr-dashboard" data-testid="okr-dashboard">${tier1}${tier2}${tier3}${okrTerms ? `<div class="okr-terms">${okrTerms}</div>` : ''}${tier4}</div>`;
  }

  /* 私訊內容：這個人問過的、插播時講過的、你回了什麼，加上他提的需求。全部從決策紀錄重建，重新整理也在 */
  function talkLog(v, id) {
    const L = [], om = v.omen && (X().omens || {})[v.omen.id], H = (v.hist || []).slice().sort((a, b) => a.sprint - b.sprint);
    const chEv = (window.V3 && V3.chain && V3.chain.events) || {};
    for (const h of H) {
      for (const x of h.dm || []) if (x.who === id) { L.push({s: h.sprint, src: 'dm', me: true, t: C(x.card).name}); for (const t of dmReply(x, id)) L.push({s: h.sprint, src: 'dm', t}) }
      const p = h.push; if (p) { const drop = pushDrop(v, p.card), d = drop && line(drop), from = d ? d.who : p.who; if (from === id && d) L.push({s: h.sprint, src: 'huddle', t: d.text}); if (p.who === id) { L.push({s: h.sprint, src: 'huddle', me: true, t: pushSay(p)}); const re = (PU().re[id] || {})[p.power === 'later' || p.opt === 'later' ? 'later' : p.power]; if (re) L.push({s: h.sprint, src: 'huddle', t: line(re).text}) } }
      for (const e of h.events || (h.event ? [h.event] : [])) {
        const ev = e && events()[e.id]; if (!ev) continue;
        const said = (ev.lines || []).map(line).filter(x => x.who === id); if (!said.length) continue;
        const evSrc = v.ch && chEv[e.id] && chEv[e.id].huddle ? 'huddle' : 'daily';
        said.forEach(x => L.push({s: h.sprint, src: evSrc, t: x.text})); const t = optText(ev, e.opt); if (t) L.push({s: h.sprint, src: evSrc, me: true, t});
      }
    }
    if (om && line(om).who === id) L.push({s: v.sprint, src: 'omen', t: line(om).text});
    return L.filter(x => x.t);
  }
  /* 主管私訊主面板（與頻道同層切換，呈現於中央 .stage；點卡片晶片 data-ui=dm-preview 預覽不扣次數，按 data-a=dm 確認送出才扣次數；默契三級零數字） */
  function dmWin(v, id) {
    const p = v.people.find(x => x.id === id) || {}, rp = rapportOf(p), IDM = IMM().dm || {}, M = (IDM.mood || {})[rp.key] || {};
    const his = v.dm ? ((v.dm.who || []).find(x => x.id === id) || {}).offers || [] : v.cards.filter(c => c.kind !== 'debt' && (c.st === 'open' || c.st === 'in') && c.from === id);
    const L = talkLog(v, id), name = esc(cast(id).name), emptyOffer = (U().dash || {}).empty || '';
    let composer = '';
    if (v.ch) {
      const mine = c => c.need.find(n => n.who === id) || {}, talked = c => mine(c).why === 'card-done';
      const openPrep = v.phase === 'prep', list = openPrep ? v.cards.filter(c => c.st === 'open' && c.kind !== 'debt' && c.need.some(n => n.who === id)) : [];
      if (dmDraft[id] && !list.some(c => c.id === dmDraft[id] && mine(c).why === null)) delete dmDraft[id];
      const curDraft = dmDraft[id] || null;
      if (!openPrep) composer = `<div class="dm-composer"><p class="hint">${esc(U().dmClosed)}</p></div>`;
      else if (!list.length) composer = `<div class="dm-composer"><p class="hint">${esc(U().dmNone)}</p></div>`;
      else {
        const sendLbl = IDM.send ? IDM.send(v.dm.left, v.dm.max) : '';
        const chips = list.map(c => {
          if (mine(c).why !== null) return `<button type="button" class="dm-chip" disabled>${esc(C(c.id).name)}<small>${talked(c) ? esc(IDM.doneTag || U().talked) : esc(WHY(mine(c).why))}</small></button>`;
          const isSel = curDraft === c.id;
          return btn(`${esc(C(c.id).name)}<small>${needText(c, id)}</small>`, {ui: 'dm-preview', testid: 'dm-preview', who: id, card: c.id}, `dm-chip${isSel ? ' sel' : ''}`).replace('<button', `<button aria-pressed="${isSel}"`);
        }).join('');
        const confirm = curDraft
          ? `<span class="dm-preview-txt">${esc(IDM.previewCard ? IDM.previewCard(C(curDraft).name) : C(curDraft).name)}</span><div class="dm-confirm-acts">${btn(esc(IDM.cancel || ''), {ui: 'dm-cancel', who: id}, 'gbtn ghost sm')}${btn(esc(sendLbl), {a: 'dm', card: curDraft, who: id}, 'gbtn cta sm')}</div>`
          : `<span class="hint">${esc(IDM.previewIdle || '')}</span><button type="button" class="gbtn cta sm" disabled>${esc(IDM.sendIdle ? IDM.sendIdle(v.dm.left, v.dm.max) : '')}</button>`;
        composer = `<div class="dm-composer"><div class="dm-comp-head"><b>${esc(IDM.pickTitle || '')}</b><span class="hint">${esc(IDM.freeNote ? IDM.freeNote(v.dm.same || 3) : '')}</span></div><div class="dm-chips">${chips}</div><div class="dm-confirm">${confirm}</div></div>`;
      }
    }
    const srcLbl = pickKey(IDM, 'src') || {};
    const logHtml = L.length
      ? L.map(x => { const st = x.src && hasKey(srcLbl, x.src) ? `<span class="bub-src src-${esc(x.src)}">${esc(srcLbl[x.src])}</span>` : ''; return `<p class="bub${x.me ? ' mine' : ''}"><small>${esc(U().sprint(x.s))}${st}</small>${esc(x.t)}</p>` }).join('')
      : `${has('sc-bond-' + id) ? `<img class="dm-bond bond" src="${ART}sc-bond-${id}.webp" alt="">` : ''}<p class="hint">${esc(IDM.empty || tx('noChat'))}</p>`;
    const offers = `<details class="dm-offers"><summary>${esc(U().asked)}（${his.length}）</summary><div class="dm-offer-list">${his.length ? his.map(c => btn(`${esc(C(c.id).name)}<small>${c.sp} SP</small>`, {ui: 'ticket', id: c.id}, 'wide')).join('') : `<p class="hint">${esc(emptyOffer)}</p>`}</div></details>`;
    const leftBadge = v.ch && v.dm ? `<span class="tag accent dm-left-mob" data-testid="dm-left">${esc(IDM.leftTag ? IDM.leftTag(v.dm.left, v.dm.max) : `${v.dm.left}/${v.dm.max}`)}</span>` : '';
    const dmTip = dmKbTip(v, id, p);
    return `<div class="chat dm-panel" data-testid="chat" data-who="${esc(id)}">
      <div class="dm-chead"><div class="av-ring ${rp.cls}">${face(id, 46, rp.mood)}</div><div class="dm-who"><small>${esc(cast(id).role)}</small><h1 tabindex="-1">${name}</h1></div>${arrow(p)}${leftBadge}<div class="mood-banner ${rp.cls}" data-testid="rapport" data-level="${rp.lv}"><b>${esc(M.label || '')}</b>${M.tip ? `<small>${esc(M.tip)}</small>` : ''}</div>${btn(`${ico('nav-close')}<span class="sr">${esc((IMM().settings || {}).close || '')}</span>`, {ui: 'unchat', id}, 'gbtn ghost sm dm-close')}</div>
      <div class="dm-log">${logHtml}${dmTip}</div>${composer}${offers}</div>`;
  }
  const chatBox = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'chats'}));
  function drawChats() { chatBox.innerHTML = '' }
  const kpiChips = d => { const ids = [...new Set(d.flatMap(fx => Object.keys(fx)))]; return ids.length ? `<p class="chips">${ids.map(k => btn(`${ico(MICON[k] || 'm-goal')}<span>${esc(met(k))}</span>`, {ui: 'kpi', id: k})).join('')}</p>` : '' };
  const isSettle = x => x && (x.kind === 'upkeep' || ['drift', 'expect', 'custom'].includes(x.src));
  const settleLabel = () => U().roundSettle || '';
  const isBufNoEv = x => x && x.kind === 'saved' && !x.event && x.why && x.why.kind === 'buffer';
  /* 一輪一則：規則的通知在前，本機記的攻防回應、連動接在後面，每輪結算分開列 */
  const newsList = v => { const rounds = [...new Set(v.news.concat(news.list).map(x => x.sprint))].sort((a, b) => b - a);
    return rounds.length ? rounds.map(n => { const mine = v.news.filter(x => x.sprint === n), extra = news.list.filter(x => x.sprint === n);
      const picked = mine.filter(x => !isSettle(x)), settled = mine.filter(isSettle), sl = settleLabel();
      const li = x => { const from = ['bite', 'bug', 'solved'].includes(x.kind) && fromText(x.from), good = ['calm', 'solved', 'saved'].includes(x.kind);
        return `<li class="${good ? 'ok' : ''}">${good && !isBufNoEv(x) ? '✓ ' : ''}<b>${esc(newsTitle(x))}</b>${Object.keys(x.fx).length ? `：${esc(effects(x.fx))}` : ''}${extraText(x) ? `<small>${esc(extraText(x))}</small>` : ''}${from ? `<small>${esc(U().because(x.from.sprint, from))}</small>` : ''}</li>` };
      return `<article class="noti" data-testid="noti-list">${face('pm', 32)}<div><h3>${esc(U().sprint(n))}</h3>${picked.length ? `<ul class="why">${picked.map(li).join('')}</ul>` : ''}${extra.map(x => x.html).join('')}${settled.length ? `${sl ? `<h4 class="settle-h">${esc(sl)}</h4>` : ''}<ul class="why settle">${settled.map(li).join('')}</ul>` : ''}${kpiChips(mine.map(x => x.fx).concat(extra.flatMap(x => (x.d || []).map(d => d[1]))))}</div></article>` }).join('') : `<p class="hint">${esc(tx('noNoti'))}</p>` };
  const newcomers = v => {
    const NC = IMM().newcomers || {}, cards = NC.cards || [];
    const media = [['sc-huddle-ask', 'design-hi'], ['v3-scenario', 'eng-hi'], ['sc-huddle-daily', 'sales-hi'], ['sc-release-faceoff', 'ceo-hi']];
    const grid = cards.map((c, i) => { const [bg, av] = media[i % media.length];
      return `<article class="nc-big"><div class="pic" style="background-image:url(${ART}${bg}.webp)"><span class="step-num">${esc(c.step)}</span></div><div class="nc-body"><img class="face" src="${ART}${av}.webp" alt="" width="38" height="38"><div><h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p></div></div></article>` }).join('');
    return `<div class="nc-head"><p class="pin">${ico('sl-pin')}${esc(X().newcomers.pinned)}</p><span class="hint">${esc(NC.tutHint || '')}</span></div><div class="nc-grid">${grid}</div>${winBox()}`;
  };
  const PAGES = {
    okr: v => dashboard(v),
    plan: v => plan(v, {readonly: true}),
    backlog: v => plan(v, {readonly: true}),
    saved: v => `${clues(v)}${history(v)}`,
    new: newcomers,
    dm: v => dmWin(v, dmWho || team(v)[0])};
  const page = v => chan === 'dm' ? `<section class="chanpage dm-page">${PAGES.dm(v)}</section>` : chan === 'plan' || chan === 'backlog' ? PAGES.plan(v) : `<section class="chanpage"><h1 tabindex="-1"># ${esc(chanName(chan, v))}</h1>${PAGES[chan](v)}</section>`;
  /* 正式會議（Meeting）：大立繪＋氣泡撐滿、底欄含主 CTA。非正式會面（Huddle）：角落小視窗 */
  const meetNoticeBar = () => {
    if (!meetNotice.length) return '';
    const shown = meetNotice.slice(0, 2), rest = meetNotice.length - shown.length;
    const moreFn = pickKey(U(), 'toastMore'), moreTxt = rest > 0 && typeof moreFn === 'function' ? moreFn(rest) : '';
    const moreBtn = moreTxt ? `<button type="button" class="mn-more" data-ui="chan" data-id="okr">${esc(moreTxt)}</button>` : '';
    return `<div class="meet-notice" role="status" data-testid="meet-notice">${shown.map((x, i) => `<p class="mn-row mn-${esc(x.kind)}">${x.html}${i === shown.length - 1 ? moreBtn : ''}</p>`).join('')}</div>`;
  };
  const huddleBox = (v, title, inner, art, who, coachBar, mini, cta, noTiles) => {
    const ids = [...new Set((who || []).filter(id => id !== 'pm'))].slice(0, 3).concat('pm'), bg = has(art) ? ` style="background-image:url(${ART}${art}.webp)"` : '';
    const tiles = !mini && noTiles ? ''
      : art === 'sc-release-faceoff' && has(art) ? `<div class="tiles one"><img src="${ART}${art}.webp" alt=""></div>`
      : `<div class="tiles">${ids.map((id, i) => `<figure class="${i ? '' : 'on'}"${bg}><img src="${ART}v3-body-${(X().cast || {})[id] ? id : 'pm'}.webp" alt=""><figcaption>${esc(cast(id).name)}</figcaption></figure>`).join('')}</div>`;
    const name = `${tx('kind')[mini ? 'huddle' : 'meet']}・${title}`;
    const dmBtns = team(v).map(id => { const p = v.people.find(x => x.id === id) || {}, rp = rapportOf(p), nm = cast(id).name, unDm = dmUnread(v, id);
      return btn(`${face(id, 28, rp.mood)}<span class="sr">${esc(nm)}</span>${unDm ? '<span class="dm-dot" aria-hidden="true"></span>' : ''}`, {ui: 'dm', id}, `mbar-dm-btn m-${rp.cls}${unDm ? ' has-dot' : ''}`).replace('<button', `<button title="${esc(nm)}" aria-label="${esc(nm)}"`) }).join('');
    const dmGroup = `<div class="mbar-dm${mini ? '' : ' who5'}"${mini ? '' : ' data-testid="dm-switcher"'} role="group" aria-label="${esc(tx('dm'))}"><span class="mbar-dm-lbl" aria-hidden="true">${ico('mail')}<span>${esc(tx('dm'))}</span></span>${dmBtns}</div>`;
    const un = unread();
    const tools = `<div class="mbar-tools">${btn(ico('m-goal') + '<span class="sr">OKR</span>' + (un ? `<b class="badge mbar-badge" aria-label="${un}">${un}</b>` : ''), {ui: 'chan', id: 'okr'}, 'mbar-ic')}${btn(ico(pic('ch-backlog', 'm-spec')) + `<span class="sr">${esc(chanName('plan', v))}</span>`, {ui: 'chan', id: 'plan'}, 'mbar-ic')}${dmGroup}</div>`;
    return `<div class="huddle${mini ? ' mini' : ''}" data-testid="${mini ? 'huddle-mini' : 'huddle'}" role="dialog" aria-label="${esc(name)}">${mini ? '' : hud(v, {lite: true})}${coachBar}${tiles}<div class="mbody" data-testid="huddle-body"><div class="mwrap">${meetNoticeBar()}${inner}</div></div>
      <div class="mbar"><p data-testid="huddle-title">${ico(pic('huddle-join', 'sl-threads'))}${esc(name)}</p>${tools}${cta ? `<div class="mbar-cta">${cta}</div>` : ''}</div></div>` };
  const speakers = lines => (lines || []).map(l => line(l).who);
  const doing = v => `<section class="meet"><h2># ${esc(chanName('main'))}</h2><ul class="list">${v.cards.filter(c => c.st === 'in').map(c => `<li>${esc(C(c.id).name)}</li>`).join('')}</ul></section>`;
  function scene(v, coachBar) {
    const box = (title, res, art, who, noTiles) => ({base: doing(v), over: huddleBox(v, title, typeof res === 'string' ? res : res.html, art, who, coachBar, false, typeof res === 'string' ? '' : res.cta, noTiles)});
    if (v.phase === 'prep') { const p = prep(v); if (!p.room) return {base: p.base}; const m = meeting(meet || held.id); return {base: p.base, over: huddleBox(v, m.name, p.room, 'sc-huddle-ask', speakers(m.lines), coachBar, false, p.cta, !meet)} }
    if (v.phase === 'daily') { const now = dailyNow(v), who = now.list.flatMap(x => [...speakers(dailyCard(v, x.it).lines), ...(x.it.who || [])]), d = daily(v);
      return now.mini ? {base: doing(v), mini: true, over: huddleBox(v, dailyCard(v, now.list[0].it).name, d.html, 'sc-huddle-ask', who, coachBar, true, d.cta, false)} : box(meeting('daily').name, d, 'sc-huddle-daily', who, true) }
    if (v.phase === 'push') return {base: doing(v), mini: true, over: huddleBox(v, PU().title, push(v), 'sc-huddle-ask', [line(pushDrop(v, v.scene.id)).who, v.scene.who], coachBar, true, '', false)};
    if (v.phase === 'release') return box(tx('huddle').release, v.result ? review(v, U().released) : release(v), 'sc-release-faceoff', (v.scene && v.scene.who) || ['eng', 'sales'], true);
    if (v.phase === 'review') return box(meeting('review').name, review(v), 'sc-huddle-review', ['ceo', 'design'], true);
    if (v.phase === 'gate') return box(X().gate.title, gate(v), 'sc-huddle-release', speakers(X().gate[((v.result || {}).gate || {}).pass ? 'pass' : 'fail']), true);
    return {base: {intro: talk, plan, end}[v.phase](v)};
  }
  function history(v) {
    const H = v.hist || [], L = tx('hist'), ISV = IMM().saved || {}, RT = ISV.roundTag || {}, RS = ISV.roundStatus || {};
    const head = `<h2 class="tl-head">${esc(ISV.timelineTitle || L.title)}</h2>`;
    if (!H.length) return `${head}<div class="timeline" data-testid="saved-timeline"><p class="hint">${esc(L.none)}</p></div>`;
    const nm = id => esc(C(id).name), ST = {done: '做完了', stopped: '停下來了', in: '排進去了'};
    const nodes = H.slice().reverse().map((h, idx) => { const rows = [], add = (t, x) => { if (x) rows.push(`<dt>${t}</dt><dd>${x}</dd>`) }, e = h.event;
      add(L.meets, (h.meets || []).map(m => esc(meeting(m.id).name) + (m.card ? `（${nm(m.card)}${m.deep ? `・${esc(U().deepHist)}` : ''}${m.tired ? '・太累沒問到' : m.miss ? '・沒查到' : ''}）` : '')).join('、'));
      const U0 = h.unaligned || [], hit = id => U0.find(u => u.card === id), short = how => tx('align').short[how], R = h.release || [], relOf = id => R.find(r => r.card === id), burstOf = p => { const rel = relOf(p.card); return p.blown || (rel && rel.boom) || null };
      add(L.plan, (h.plan || []).map(p => { const rel = relOf(p.card), boom = burstOf(p), stLabel = hit(p.card) ? short(hit(p.card).how) : boom ? tx('outcome').boomed : rel && (rel.how === 'rejected' || rel.how === 'blocked') ? tx('outcome')[rel.how] : p.st === 'held' ? tx('outcome').held : ST[p.st];
        return `${nm(p.card)}${stLabel ? `：${esc(stLabel)}` : ''}${p.over ? `，多花 ${p.over} 點` : ''}${boom ? `<small>${esc(U().boomAt(boom))}</small>` : p.truth && p.st === 'done' ? `<small>${esc(truth(p.truth).signal)}</small>` : ''}` }).join('<br>'));
      add('還債', (h.pay || []).map(nm).join('、'));
      add(L.push, h.push && `${esc(cast(h.push.who).name)}問「${nm(h.push.card)}」：${esc(pushSay(h.push))}`);
      add(L.bet, h.bet && `${nm(h.bet.card)}：${esc(stopText(h.bet.card, h.bet.stop))}${h.bet.hit == null ? '' : h.bet.hit ? '（出現了）' : '（沒出現）'}`);
      add(L.event, (h.events || (e ? [e] : [])).map(e => { const ev = events()[e.id] || {name: '突發狀況', opts: []}; const ct = e.cause && causeText(e.cause); return `${esc(ev.name)}${optText(ev, e.opt) ? `：${esc(optText(ev, e.opt))}` : ''}${ct ? `<small>${esc(ct)}</small>` : ''}` }).join('<br>'));
      add(tx('steps').release, (h.release || []).map(r => `${nm(r.card)}：${esc(tx('outcome')[{ship: 'launched', hold: 'held'}[r.how] || r.how])}${r.boom ? `<small>${esc(U().boomAt(r.boom))}</small>` : ''}`).join('<br>'));
      add(tx('news').bugTitle, (h.bugs || []).map(b => `${nm(b.card)}：${esc(((X().bug.opts || {})[b.opt] || {}).t)}`).join('<br>'));
      add(L.calm, h.calm && esc((X().calm || {})[h.calm] || srcName(h.calm)));
      add(U().dmHist, (h.dm || []).map(x => `${esc(cast(x.who).name)}：${nm(x.card)}${x.role === 'help' ? `（${esc(x.ok ? U().helpOk || '✓' : U().helpNo || U().disagree)}）` : x.role ? (x.ok ? ' ✓' : `（${esc(U().disagree)}）`) : `（${esc(U().wrongOne)}）`}`).join('<br>'));
      const proms = (v.cards || []).filter(c => c.promise && ((c.promise.st !== 'open' && c.promise.due === h.sprint) || (c.promise.st === 'open' && c.promise.at === h.sprint)));
      add(esc(U().cardsT || '承諾'), proms.map(c => `${nm(c.id)}：${esc(promiseText(c.promise))}`).join('<br>'));
      add(tx('align').missed, U0.map(u => `${nm(u.card)}：${names(u.who)}`).join('<br>'));
      add(L.gate, h.gate == null ? '' : h.gate ? '過了' : '沒過');
      const P = h.plan || [], count = st => P.filter(p => p.st === st).length, heldN = R.length ? R.filter(r => r.how === 'hold').length : count('held'), boomN = P.filter(burstOf).length;
      const rejN = U0.filter(u => u.how === 'rejected').length + R.filter(r => r.how === 'rejected').length, failN = U0.filter(u => u.how === 'failed').length, blkN = R.filter(r => r.how === 'blocked').length;
      const sum = [count('done') && `做完 ${count('done')} 張`, heldN && `${tx('outcome').held} ${heldN} 張`, boomN && `${tx('outcome').boomed} ${boomN} 張`, count('stopped') > U0.length && `停下 ${count('stopped') - U0.length} 張`, rejN && `${short('rejected')} ${rejN} 張`, failN && `${short('failed')} ${failN} 張`, blkN && `${tx('outcome').blocked} ${blkN} 張`, h.gate != null && `檢查${h.gate ? '過了' : '沒過'}`].filter(Boolean).join('・') || (RS.now || '進行中');
      const rTag = h.sprint === 1 ? RT.start : h.sprint === V3.last ? RT.final : GATES.includes(h.sprint) ? RT.gate : RT.normal;
      const rTitle = ISV.roundTitle ? ISV.roundTitle(h.sprint, rTag) : U().sprint(h.sprint);
      const gateRes = h.gate != null ? h.gate : (v.gates && Object.prototype.hasOwnProperty.call(v.gates, h.sprint) ? v.gates[h.sprint] : null);
      const isPast = h.sprint < v.sprint || v.phase === 'end' || (h.sprint === v.sprint && !!(v.result && v.result.settled));
      const stKey = gateRes === true ? 'pass' : gateRes === false ? 'fail' : isPast ? 'done' : 'now';
      const stCls = {pass: 'good', fail: 'danger', done: 'done', now: 'accent'}[stKey];
      const stTxt = RS[stKey] || '';
      const dotCls = {pass: ' gate', fail: ' fail', done: ' done', now: ' now'}[stKey];
      const sumTxt = sum === RS.now ? '' : sum;
      return `<div class="tl-node"><span class="tl-dot${dotCls}">${esc(ISV.roundDot ? ISV.roundDot(h.sprint) : 'S' + h.sprint)}</span><details class="round tl-item"${idx === 0 ? ' open' : ''}><summary><b>${esc(rTitle)}</b><span class="sum">${sumTxt}</span>${stTxt ? `<span class="tag ${stCls}" data-status="${stKey}">${esc(stTxt)}</span>` : ''}</summary><div class="tl-body"><dl>${rows.join('') || `<dd>${esc(isPast ? L.none : (RS.now || L.none))}</dd>`}</dl></div></details></div>` }).join('');
    return `${head}<div class="timeline" data-testid="saved-timeline">${nodes}</div>`;
  }
  function menu() {
    const M = tx('menu'), ST = IMM().settings || {}, nLearn = Object.keys(window.CONCEPTS || {}).length || 192;
    const sw = (k, tid, on, infoObj) => `<div class="set-row"><div><b>${esc(infoObj.label)}</b><small>${esc(infoObj.desc)}</small></div><button type="button" class="sw${on ? ' on' : ''}" data-ui="pref" data-k="${k}" data-testid="${tid}" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${esc(infoObj.label)}"></button></div>`;
    const snd = ST.sound || {label: '', desc: ''}, mot = ST.motion || {label: '', desc: ''};
    const learnTxt = ST.learn ? (ST.learn.labelCount ? ST.learn.labelCount(nLearn) : ST.learn.label) : M.learn;
    return `<div class="set-body">${sw('sound', 'sound-toggle', !!prefs.sound, snd)}${sw('reduceMotion', 'reduce-motion', !!prefs.reduceMotion, mot)}<div class="set-links">${btn(`${ico('milestone')}${esc((ST.tut || {}).label || M.tut)}`, {ui: 'tut'}, 'gbtn sm wide')}<a class="btn gbtn sm wide" href="learn.html" target="_blank" rel="noopener">${ico('nav-learn')}${esc(learnTxt)}</a>${btn(`${ico('mail')}${esc((ST.report || {}).label || M.report)}`, {ui: 'panel', id: 'report'}, 'gbtn sm wide')}${btn(`${ico('nav-home')}${esc(tut ? tx('home').exit : ((ST.home || {}).label || M.home))}`, {ui: 'home'}, 'gbtn ghost sm wide')}</div>${tut ? '' : `<p class="hint">${esc((ST.home || {}).desc || M.keep)}</p>`}</div>`;
  }
  const reportBox = () => { const R = tx('report'); return `<label for="rtext">${esc(R.hint)}</label><textarea id="rtext" rows="3"></textarea><p class="hint">${esc(R.note)}</p>${btn(esc(R.copy), {ui: 'copy'}, 'cta wide')}<p id="rmsg" class="hint" role="status"></p>${report ? `<textarea id="rout" rows="7" readonly aria-label="回報內容">${esc(report)}</textarea>` : ''}` };
  const PANELS = {menu, report: reportBox, team: v => `<div class="nav">${people(v)}</div>`};
  const title = id => ({report: ((IMM().settings || {}).report || {}).label || tx('menu').report, team: tx('dm'), menu: (IMM().settings || {}).title || tx('menu').title})[id];
  const layer = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'layer', hidden: true}));
  function drawPanel() {
    app.inert = !!panel; layer.hidden = !panel; if (!panel) { layer.innerHTML = ''; layer.dataset.at = ''; return }
    const body = PANELS[panel], ST = IMM().settings || {}, name = esc(title(panel)), dialogName = esc(panel === 'menu' && ST.dialogAria ? ST.dialogAria : title(panel)), closeTxt = esc(ST.close || '關閉'), v = S && V3.view(S);
    /* 同一個面板重畫（換篩選、切換開關、展開用語）要停在原地 */
    const old = layer.querySelector('aside'), top = old && layer.dataset.at === panel ? old.scrollTop : 0, a = document.activeElement;
    const keep = a && layer.contains(a) ? [...a.attributes].filter(x => x.name.startsWith('data-')).map(x => `[${x.name}="${x.value}"]`).join('') : '';
    layer.dataset.at = panel;
    layer.innerHTML = `<div class="shade" data-ui="close"></div><aside class="set-modal" role="dialog" aria-modal="true" aria-label="${dialogName}"><div class="ptop set-head"><h2 tabindex="-1">${panel === 'menu' ? ico('nav-settings') : ''}${name}</h2>${btn(`<span aria-hidden="true">✕</span><span class="sr">${closeTxt}</span>`, {ui: 'close'}, 'gbtn ghost sm set-close')}</div>${body(v)}</aside>`;
    layer.querySelector('aside').scrollTop = top; const el = keep && layer.querySelector(keep); if (el) el.focus({preventScroll: true});
  }
  function openPanel(id) {
    if (id === 'team' && S) return openChat(team(V3.view(S))[0]);
    if (!panel) opener = id; panel = id; report = '';
    render(); drawPanel(); layer.querySelector('h2').focus();
  }
  function go(id) {
    if (id === 'backlog' || (id === 'plan' && S && V3.view(S).phase === 'plan')) id = S && V3.view(S).phase === 'plan' ? 'main' : 'plan';
    chan = id; dmWho = null; meTip = false; chats = []; dmDraft = {}; if (id === 'okr') { news.seen = newsCount(); newsSave(); meetNotice = []; toast([]) } if (id === 'saved') clueKeys(V3.view(S)).forEach(k => known.add(k));
    render(true); drawChats();
  }
  function openTicket(id) {
    const v = S && V3.view(S), onPlan = v && (chan === 'plan' || (chan === 'main' && v.phase === 'plan'));
    if (panel) { panel = null; drawPanel() }
    if (onPlan) {
      if (planView === 'matrix') { matCard = matCard === id ? null : id; return render() }
      const k = 'tk-' + id; open.has(k) ? open.delete(k) : open.add(k); return render();
    }
    flt = 'all'; open.add('tk-' + id); matCard = id;
    if (v && v.cards.some(c => c.id === id && c.st !== 'open' && c.st !== 'in')) open.add('plan-arch');
    go(v && v.phase === 'plan' ? 'main' : 'plan');
    const t = app.querySelector(`[data-testid="plan-item"][data-id="${id}"]`); if (t) { t.scrollIntoView({block: 'center'}); t.focus({preventScroll: true}) }
  }
  function openChat(id) { if (panel) { panel = null; drawPanel() } chan = 'dm'; dmWho = id; meTip = false; if (S) dmSeen[id] = talkLog(V3.view(S), id).length; render(true); drawChats() }
  function closePanel() { if (!panel) return; const targetId = opener === 'report' ? 'menu' : opener; panel = null; drawPanel(); const b = [...app.querySelectorAll(`[data-ui=panel][data-id="${targetId}"]`)].find(x => x.getClientRects().length > 0 && !x.closest('.behind')) || app.querySelector('h1'); if (b) b.focus() }

  /* 教學：一次只提示一件事，並標出要按的地方 */
  const TUT = {start: '這是一個 Sprint 的縮小版，跟著做一次。', prep: '先開會查清楚再排。按「使用者訪談」挑一張卡。', go: '查到了。現在去排 Sprint。', put: '點數有限。按「排進來」挑要做的。', bet: '挑一個停損條件：看到什麼就停。', lock: '都選好了，按「定案」。', daily: '做到一半有突發狀況，選一個回法。', review: '看結果。停損條件出現就照約定決定。', end: '教學完成。'};
  function coach(v) {
    if (!tut || v.phase === 'end') return null;
    const narrow = window.matchMedia('(max-width:899px)').matches, T = Object.assign({}, TUT, X().tut || {});
    const at = (k, sel, n) => ({text: T[k], sel: narrow && !v.rl && n != null && n !== step ? `[data-ui=step][data-i="${n}"]` : sel});
    /* 固定示範：訪談查 B02 → 排 B02、B08 → 停損押 B08 第 3 項 → 定案 → 用 B02 回業務 → 突發選第 2 個。按別的也會被帶回來 */
    const card = id => v.cards.find(c => c.id === id) || {};
    if (chan !== 'main') return at('start', `${narrow ? '.tabs' : '.side'} [data-ui=chan][data-id=main]`);
    if (v.phase === 'prep') {
      if (huddle && !meet) return at('go', '[data-ui=leave]');
      if (!(card('B02').gap && v.meets.some(m => m.id === 'user' && m.can))) return at('go', '[data-a=prep-done]');
      return at('prep', !meet ? '[data-ui=meet][data-id=user]' : meet === 'user' ? '.pickcard [data-card=B02]' : '[data-ui=nomeet]') }
    if (v.phase === 'plan') {
      if (planView !== 'list') return at('put', '[data-ui=plan-view][data-v=list]', 0);
      const list = (a, id) => at('put', flt !== 'all' ? 'select[data-ui=flt]' : `.p-list [data-a=${a}][data-card=${id}]`, 0);
      if (card('B01').st === 'in') return list('out', 'B01');
      for (const id of ['B02', 'B08']) if (card(id).st !== 'in') return list('put', id);
      if (v.aligns.on) for (const [id, who, k] of [['B02', 'design', 'alignDesign'], ['B08', 'eng', 'alignEng']]) if ((card(id).need || []).some(n => n.who === who) && !card(id).aligned.includes(who)) return at(k, flt !== 'all' ? 'select[data-ui=flt]' : `.p-list [data-a=align][data-card=${id}][data-who=${who}]`, 0);
      if (!v.rl && !(v.bet && v.bet.card === 'B08' && v.bet.stop === 2)) return at('bet', betCard === 'B08' ? '.p-bet [data-a=bet][data-card=B08][data-stop="2"]' : '.p-bet [data-ui=betcard][data-id=B08]', 1);
      const L = at('lock', '[data-a=lock]', 1); if (T.early) L.text = T.early + T.lock; return L }
    if (v.phase === 'push') return at('push', '.ans [data-a=opt][data-i="0"]');
    if (v.phase === 'daily') return at('daily', picks[0] != null ? '[data-ui=go]' : '.ans [data-ui=say][data-k="0"][data-i="1"]');
    if (v.phase === 'release') { if (v.result) return at('review', '[data-a=next]'); const it = v.scene.items.find(x => !x.pick && !ships[x.card]); return at('release', it ? `[data-ui=ship][data-k="${it.card}"][data-i="${it.opts[0]}"]` : '[data-ui=send]') }
    if (v.phase === 'review') return at('review', '[data-a=stop],[data-a=next]');
    return at('start', '[data-a=next]');
  }

  function render(top) {
    const a = document.activeElement, keep = a && app.contains(a) ? [...a.attributes].filter(x => x.name.startsWith('data-')).map(x => `[${x.name}="${x.value}"]`).join('') : '';
    const st = app.querySelector('.stage'), y = st ? st.scrollTop : 0;
    const hu = app.querySelector('.huddle .mbody'), hy = hu ? hu.scrollTop : 0;
    let html, phase = 'setup';
    if (!S) html = setup();
    else { const v = V3.view(S); phase = v.phase; CH = !!v.ch;
      const c = coach(v);
      const coachBar = c ? `<div class="coach" role="status"><p>${esc(c.text)}</p>${btn(esc(tx('home').exit), {ui: 'home'}, 'ghost')}</div>` : '';
      /* 正在看的頻道／私訊不留未讀 */
      if (chan === 'okr' && unread()) { news.seen = newsCount(); newsSave() } if (chan === 'saved') clueKeys(v).forEach(k => known.add(k)); if (chan === 'dm' && dmWho) dmSeen[dmWho] = talkLog(v, dmWho).length;
      const sc = chan === 'main' || ['intro', 'end'].includes(v.phase) ? scene(v, coachBar) : {base: page(v)}, body = sc.base;
      const alert = note ? `<p class="note" role="alert">${esc(note)}</p>` : '';
      okrSave(v);
      /* 開場和回顧用整頁；遊戲中三欄：狀態列、側欄、中央一次一個場景，只有中央自己捲 */
      const planS0 = chan === 'main' && v.phase === 'plan' && !v.rl && step === 0 ? ' plan-s0' : '';
      const full = bar => `<div class="shell${planS0}">${hud(v)}<nav class="side nav" data-testid="side" aria-label="${esc((IMM().nav || {}).chansHead || '')}">${nav(v)}</nav><div class="stage${chan === 'dm' ? ' stage-dm' : ''}" data-testid="stage"${sc.mini ? ' inert' : ''}>${bar}${body}${sc.mini ? '' : alert}</div>${foot(v)}</div>`;
      html = v.phase === 'intro' || v.phase === 'end' ? coachBar + body + alert : sc.mini ? full('') + sc.over + alert : sc.over ? `<div class="shell"><div class="behind" inert>${body}</div>${sc.over}${alert}</div>` : full(coachBar) }
    const was = app.dataset.phase; app.dataset.phase = phase; app.innerHTML = html;
    const stage = app.querySelector('.stage'); if (stage && !top && was === phase) stage.scrollTop = y;
    for (const b of app.querySelectorAll('.dm-log')) b.scrollTop = b.scrollHeight;
    const room = app.querySelector('.huddle .mbody'); if (room && !top && was === phase) room.scrollTop = hy;
    const tabs = app.querySelector('.tabs'), cur = tabs && tabs.querySelector('.sel'); if (cur) tabs.scrollLeft = cur.offsetLeft - (tabs.clientWidth - cur.offsetWidth) / 2 - tabs.offsetLeft;
    const tip = S && phase !== 'end' && coach(V3.view(S)); const next = tip && app.querySelector(tip.sel); if (next) { next.setAttribute('data-coach', ''); const r = next.getBoundingClientRect(), bar = app.querySelector('.foot, .bar');
      /* 被固定底欄或畫面邊緣擋住就捲到中間 */
      if (!next.closest('.foot, .bar, .coach, .dock, .hud, .side, .huddle') && (r.top < (stage ? stage.getBoundingClientRect().top : 0) + 60 || r.bottom > (bar ? bar.getBoundingClientRect().top : innerHeight))) next.scrollIntoView({block: 'center'}) }
    if (S && !tut) waitStuck();
    const h = app.querySelector('.huddle h1') || app.querySelector('h1');
    if (top || was !== phase) { window.scrollTo(0, 0); if (stage && !next) stage.scrollTop = 0; if (h) h.focus({preventScroll: true}); live.textContent = h ? h.textContent : '' }
    else { const el = keep && app.querySelector('button' + keep + ':not(:disabled)'); if (el || h) (el || h).focus({preventScroll: true}) }
  }

  /* 這一步造成的影響寫成一則通知，主畫面不講 */
  const links = () => V3.view(S).cards.flatMap(c => (c.links || []).map(l => JSON.stringify([c.id, l.from, l.sp])));
  function notify(ev, sprint, had, prevFreed) {
    log = ev; const v = V3.view(S), cause = v.phase === 'daily' && v.scene && v.scene.cause;
    const linked = links().filter(k => !had.includes(k)).map(k => { const [id, from, sp] = JSON.parse(k); return `<p>${cardName(id)}：${esc(X().link(from, sp))}</p>` }).join('');
    /* 新規則的指標變化、追因在 v.news，這裡只記它沒有的；pushLine 開頭已含 dueLine，不重複串接 */
    const ct = cause && causeText(cause);
    const html = pushLine() + (v.rl ? '' : calmLine() + why(calmIds())) + capNews(v, v.sprint === sprint ? prevFreed : 0) + linked + (ct ? `<p>${esc(ct)}</p>` : '') + (v.phase === 'daily' && v.scene && v.scene.eat > 0 ? `<p class="hit">口風沒處理，下一輪少 ${v.scene.eat} SP</p>` : '');
    const d = v.rl ? [] : ev.filter(e => e.t === 'fx').map(e => [srcName(e.src), e.fx]);
    if (html) { news.list.push({sprint, html, d}); newsSave() }
  }
  function act(a) {
    const list = [].concat(a); a = list[0];
    const choosing = S.phase === 'daily' && a.a === 'opt', sprint = S.sprint, had = links(), before = V3.view(S);
    let r; const all = []; for (const x of list) { r = V3.act(S, x); if (!r.ok) break; all.push(...r.ev) } r.ev = all;
    note = r.ok ? '' : WHY(r.why);
    let toastLines = [];
    if (r.ok) { if (window.v3Save && !tut) v3Save.put(S); meet = null; reply = null; introIdx = 0; finStep = 0; picks = {}; ships = {}; dmDraft = {}; huddled = 0; sure = false; backAsk = false; meetNotice = [];
      CH = !!V3.view(S).ch; const ev = r.ev || []; if (choosing) ev.forEach(e => { if (e.t === 'fx' && events()[e.src]) e.by = 'opt' }); const find = t => ev.find(e => e.t === t);
      if (a.a === 'meet') held = {id: a.id, card: a.card, miss: (find('miss') || {}).card, tired: (find('miss') || {}).why === 'tired', unlock: (find('unlock') || {}).card, deep: !!find('deep')};
      if (a.a === 'meet') huddle = true; if (a.a === 'prep-done' || a.a === 'next') { held = null; huddle = false }
      if (['prep-done', 'lock', 'next', 'back'].includes(a.a)) { chan = 'main'; dmWho = null }
      notify(ev, sprint, had, before.cap.nextFreed); if (a.a === 'lock' || a.a === 'next' || a.a === 'back') { flt = 'all'; step = 0; betCard = null; matCard = null; open.clear() } }
    const now0 = S ? V3.view(S) : null;
    if (r.ok && !tut && now0) {
      const added = now0.news.slice(before.news.length);
      if (!(now0.phase === 'end' && finStep < 2)) {
        const fxLine = fx => now0.metrics.map(m => fx[m.id] ? `<span>${ico(MICON[m.id] || 'm-goal')}${esc(met(m.id))} ${signed(fx[m.id])}</span>` : '').join('');
        const hasKnownSrc = x => {
          if (!x) return false;
          if (x.card && hasKey(X().cards, x.card)) return true;
          if (x.event && hasKey(events(), x.event)) return true;
          if (x.kind === 'gate') return true;
          return !!(x.src && (hasKey(SRC(), x.src) || hasKey(X().cards, x.src) || hasKey(events(), x.src) || hasKey(X().meetings, x.src) || x.src === 'spared'));
        };
        const isChoiceAct = ['opt', 'release', 'stop', 'go'].includes(a.a);
        const srcList = now0.rl ? added : (r.ev || []).filter(e => e.t === 'fx');
        const choiceMap = new Map(), otherMap = new Map(), settleFx = {}; let hasUnknown = false;
        for (const x of srcList) {
          const fx = x.fx || {}; if (!Object.values(fx).some(Boolean)) continue;
          if (isSettle(x)) { for (const [k, n] of Object.entries(fx)) settleFx[k] = (settleFx[k] || 0) + n; continue }
          if (!hasKnownSrc(x)) { hasUnknown = true; continue }
          const isChoice = now0.rl ? x.kind === 'choice' : x.by === 'opt';
          const lbl = now0.rl ? newsTitle(x) : (isChoice ? U().choice(srcName(x.src)) : srcName(x.src));
          const bag = isChoice ? choiceMap : otherMap;
          const acc = bag.get(lbl) || {}; for (const [k, n] of Object.entries(fx)) acc[k] = (acc[k] || 0) + n; bag.set(lbl, acc);
        }
        const choiceL = [], otherL = [];
        for (const [lbl, fx] of choiceMap) { const s = fxLine(fx); if (s) choiceL.push({kind: 'choice', html: `<b class="mn-src">${esc(lbl)}</b><span class="mn-fx">${s}</span>`}) }
        for (const [lbl, fx] of otherMap) { const s = fxLine(fx); if (s) otherL.push({kind: 'other', html: `<b class="mn-src">${esc(lbl)}</b><span class="mn-fx">${s}</span>`}) }
        const endStr = fxLine(settleFx);
        if (endStr) otherL.push({kind: 'settle', html: (settleLabel() ? `<b class="mn-src">${esc(settleLabel())}</b>` : '') + `<span class="mn-fx">${endStr}</span>`});
        if (hasUnknown && !choiceMap.size && !otherMap.size && !isChoiceAct) {
          const unkFx = {}; for (const x of srcList) if (!isSettle(x) && !hasKnownSrc(x)) for (const [k, n] of Object.entries(x.fx || {})) unkFx[k] = (unkFx[k] || 0) + n;
          const uStr = fxLine(unkFx); if (uStr) otherL.push({kind: 'other', html: `<span class="mn-fx">${uStr}</span>`});
        }
        for (const x of added) if (['calm', 'solved', 'saved'].includes(x.kind)) otherL.push({kind: 'good', html: `<b class="mn-src">${isBufNoEv(x) ? '' : '✓ '}${esc(newsTitle(x))}</b>`});
        const inM = inMeet(now0);
        if (!inM && clueKeys(now0).some(k => !clueKeys(before).includes(k))) otherL.push({kind: 'good', html: `${ico('sl-saved')}<b class="mn-src">${esc(tx('toast').clue)}</b>`});
        const items = choiceL.length && otherL.length ? [choiceL[0], otherL[0], ...choiceL.slice(1), ...otherL.slice(1)] : choiceL.concat(otherL);
        if (inM) { meetNotice = items; toastLines = [] }
        else if (items.length) {
          const rest = items.length - 1, moreFn = pickKey(U(), 'toastMore'), moreTxt = rest > 0 && typeof moreFn === 'function' ? moreFn(rest) : '';
          toastLines = [items[0].html + (moreTxt ? `<span class="toast-more">・${esc(moreTxt)}</span>` : '')];
        }
      }
    }
    render(a.a === 'say' || a.a === 'opt' || a.a === 'meet' || a.a === 'release' || a.a === 'next'); drawChats(); if (note) live.textContent = note;
    if (!r.ok) sfx('reject');
    else if (now0) {
      const ev = r.ev || [], resCards = (now0.result && now0.result.cards) || [];
      if (now0.phase === 'end') sfx(now0.end && (now0.end.kind === 'pass' || now0.end.kind === 'demo') ? 'endWin' : 'endLoss');
      else if (ev.some(e => e.t === 'reveal' && e.kind === 'bug') || resCards.some(c => c.outcome === 'boomed' || c.verdict === 'blown') || (now0.phase === 'gate' && now0.result && now0.result.gate && !now0.result.gate.pass)) sfx('boom');
      else if (resCards.some(c => ['rejected', 'blocked', 'failed'].includes(c.outcome)) || ev.some(e => e.t === 'miss' || (e.t === 'due' && (!e.kept || e.why === 'over')) || (e.t === 'dm' && !e.ok))) sfx('reject');
      else if (a.a === 'release' || a.a === 'lock' || (now0.phase === 'gate' && now0.result && now0.result.gate && now0.result.gate.pass) || ev.some(e => e.t === 'truth' || e.t === 'unlock' || e.t === 'calm')) sfx('ship');
      else if (a.a === 'dm' || ev.some(e => e.t === 'push' && (e.opt === 'later' || e.power === 'later'))) sfx('promise');
      else if (a.a === 'put' || a.a === 'out' || a.a === 'bet') sfx('card');
      else sfx('click');
    }
    if (r.ok && !tut) toast(toastLines);
  }
  /* 換一局時清掉所有暫存狀態 */
  function reset(next, isTut) {
    S = next; tut = !!isTut; askNew = false; step = 0; betCard = meet = reply = held = null; note = term = ''; picks = {}; ships = {}; huddled = 0; sure = backAsk = shareCopied = false; log = []; flt = bflt = 'all'; planView = 'list'; matCard = null; panel = null; report = ''; open.clear(); chan = 'main'; dmWho = null; dmDraft = {}; dmSeen = {}; chats = []; introIdx = 0; finStep = 0; huddle = meTip = false; meetNotice = []; news = S && !tut ? newsLoad() : {list: [], seen: 0}; tipAt = null; clearTimeout(idle); toast([]);
    try { sessionStorage.removeItem(KB_RET) } catch (e) {}
    const v0 = S ? V3.view(S) : null;
    if (v0) { CH = !!v0.ch; team(v0).forEach(id => { dmSeen[id] = talkLog(v0, id).length }) }
    known = new Set(v0 ? clueKeys(v0) : []); drawPanel(); drawChats();
  }
  window.v3View = {get: () => S, set: x => reset(x, x && x.tut), render: () => render(true)};
  function copy() {
    const t = layer.querySelector('#rtext').value; report = window.v3QA ? v3QA.report(t) : t.trim() || '（沒有寫說明）'; drawPanel(); layer.querySelector('#rtext').value = t;
    const out = layer.querySelector('#rout'), msg = layer.querySelector('#rmsg'), manual = () => { out.focus(); out.select(); msg.textContent = '沒辦法自動複製，內容已選取，請手動複製。' };
    layer.querySelector('[data-ui=copy]').focus();
    if (!navigator.clipboard) return manual(); navigator.clipboard.writeText(report).then(() => { msg.textContent = tx('report').copied }, manual);
  }
  const advanceIntro = () => {
    const v = S && V3.view(S); if (!v || v.phase !== 'intro') return false;
    if (reply) { act(reply.a); return true }
    const pages = X().intro || [], pg = pages[v.act] || {lines: []};
    const total = ((!v.act && !tut && (X().boss || {}).open || []).concat(pg.lines || [])).length;
    if (introIdx < total - 1) { introIdx++; sfx('click'); render(); return true }
    return false;
  };
  const advanceFinale = () => {
    const v = S && V3.view(S); if (!v || v.phase !== 'end' || tut) return false;
    if (finStep < 2) { toast([]); finStep++; const K = v.end || {}; sfx(finStep === 1 ? (K.kind === 'pass' || K.kind === 'demo' ? 'endWin' : 'endLoss') : 'click'); render(true); return true }
    return false;
  };
  const closeTerm = () => {
    if (!term) return false;
    term = '';
    document.querySelectorAll('.terms > p').forEach(p => p.remove());
    document.querySelectorAll('.terms button[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false'));
    return true;
  };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (closeTerm()) return; if (panel) return closePanel(); if (meTip) { meTip = false; return render() } if (chan === 'dm') return go('main'); return }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.closest && e.target.closest('#app [data-ui=vn-next]')) { e.preventDefault(); advanceIntro(); return }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.closest && e.target.closest('#app [data-ui=fin-next]')) { e.preventDefault(); advanceFinale() }
  });
  document.addEventListener('click', e => {
    if (term && !e.target.closest('.terms')) closeTerm();
    const kbLink = e.target.closest('a[href]');
    if (kbLink && /^(?:learn|graph)\.html(?:$|[?#])/.test(kbLink.getAttribute('href') || '')) {
      try {
        sessionStorage.setItem('twpg-game', 'v3.html');
        if (S && !tut) sessionStorage.setItem(KB_RET, JSON.stringify({sprint: S.sprint, phase: S.phase, chan, dmWho, picks, ships, huddled, finStep}));
      } catch (err) {}
      return;
    }
    if (e.target.closest('#layer [data-ui=close]')) return closePanel();
    const b = e.target.closest('#app button, #layer button, #chats button'); if (meTip && !(b && b.dataset.ui === 'me')) { meTip = false; const m = app.querySelector('.me.show'); if (m) m.classList.remove('show') }
    if (!b && e.target.closest('#app [data-ui=vn-next]')) { advanceIntro(); return }
    if (!b && e.target.closest('#app [data-ui=fin-next]')) { advanceFinale(); return }
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.a) { const a = {a: d.a}; if (d.i != null) a.i = +d.i; if (d.stop != null) a.stop = +d.stop; if (d.card) a.card = d.card; if (d.who) a.who = d.who; if (d.id) a.id = d.id; return act(a) }
    note = '';
    if (d.ui === 'say') { sfx('card'); const v = V3.view(S), i = +d.i;
      if (v.phase === 'intro') { const re = ((X().intro || [])[v.act] || {re: []}).re[i]; if (!re) return act({a: 'say', i}); reply = {re, a: {a: 'say', i}} }
      else picks[+d.k] = i;
      render(); const go = app.querySelector('[data-ui=go]:not(:disabled)'); if (go) go.focus(); return }
    if (d.ui === 'ship') { sfx('card'); ships[d.k] = d.i; return render() }
    if (d.ui === 'send') { const L = ((V3.view(S).scene || {}).items || []).filter(x => !x.pick); return act(L.length ? L.map(x => ({a: 'release', card: x.card, how: ships[x.card]})) : {a: 'next'}) }
    if (d.ui === 'go') { const v = V3.view(S); if (v.phase === 'intro' && !reply && advanceIntro()) return; return act(v.phase === 'daily' ? dailyActs(v) : reply.a) }
    if (d.ui === 'skip') { sfx('click'); const v = S && V3.view(S); if (v && v.phase === 'intro' && !reply) { const pages = X().intro || [], pg = pages[v.act] || {lines: []}; const total = ((!v.act && !tut && (X().boss || {}).open || []).concat(pg.lines || [])).length; if (introIdx < total - 1) { introIdx = total - 1; sure = true; return render() } } if (sure) return act({a: 'skip'}); sure = true; return render() }
    if (d.ui === 'panel') { sfx('click'); return openPanel(d.id) }
    if (d.ui === 'pref') { prefs[d.k] = !prefs[d.k]; prefSave(); if (d.k === 'sound') { if (prefs.sound) sfx('ping') } else sfx('click'); drawPanel(); return }
    if (d.ui === 'chan') { sfx('click'); return go(d.id) }
    if (d.ui === 'back-main') { sfx('click'); return go('main') }
    if (d.ui === 'tip') { sfx('click'); return showTip(!tipOpen) }
    if (d.ui === 'kpi') { sfx('click'); const el = app.querySelector('#kpi-' + d.id); if (el) { el.scrollIntoView({block: 'center'}); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600) } return }
    if (d.ui === 'dm') { sfx('click'); return openChat(d.id) }
    if (d.ui === 'dm-preview') { sfx('card'); dmDraft[d.who] = dmDraft[d.who] === d.card ? null : d.card; return render() }
    if (d.ui === 'dm-cancel') { sfx('click'); delete dmDraft[d.who]; return render() }
    if (d.ui === 'unchat') { sfx('click'); return go('main') }
    if (d.ui === 'me') { sfx('click'); meTip = !meTip; const m = app.querySelector('.me'); m.classList.toggle('show', meTip); b.setAttribute('aria-expanded', meTip); return }
    if (d.ui === 'huddled') { sfx('click'); huddled = V3.view(S).sprint; meetNotice = []; return render(true) }
    if (d.ui === 'leave') { sfx('click'); huddle = false; held = null; meetNotice = []; return render(true) }
    if (d.ui === 'copy') { sfx('click'); return copy() }
    if (d.ui === 'fin-next') { toast([]); advanceFinale(); return }
    if (d.ui === 'fin-report') { sfx('click'); toast([]); finStep = 2; return render(true) }
    if (d.ui === 'fin-replay') { sfx('click'); toast([]); finStep = 0; return render(true) }
    if (d.ui === 'share-copy') { sfx('ping'); const v = S && V3.view(S); const txt = v ? [IMM().home && IMM().home.title, v.metrics.map(m => `${met(m.id)} ${m.v}`).concat(shareStoryTxt(v)).filter(Boolean).join('・')].filter(Boolean).join('｜') : ''; if (navigator.clipboard && txt) navigator.clipboard.writeText(txt).catch(() => {}); shareCopied = true; return render() }
    if (d.ui === 'start') { sfx('click'); if (!askNew && window.v3Save && v3Save.load()) { askNew = true; return render() } store.set(PLAYED, '1'); store.set(OKR, '{}'); store.set(NEWS, ''); reset(V3.fresh(Date.now() % 1e9, {...sel})); return render(true) }
    if (d.ui === 'tut') { sfx('click'); store.set(PLAYED, '1'); reset(V3.fresh(7, {...sel, mode: 'tut'}), true); return render(true) }
    if (d.ui === 'home') { sfx('click'); reset(null); return render(true) }
    if (d.ui === 'resume') { sfx('click'); reset(v3Save.load()); return render(true) }
    if (d.ui === 'restart') { sfx('click'); if (window.v3Save) v3Save.clear(); reset(null); return render(true) }
    if (d.ui === 'term') { sfx('click'); term = term === d.w + ':' + d.k ? '' : d.w + ':' + d.k }
    if (d.ui === 'ticket') { sfx('card'); return openTicket(d.id) }
    if (d.ui === 'plan-view') { sfx('click'); planView = d.v || 'list'; return render() }
    if (d.ui === 'mat-close') { sfx('click'); matCard = null; return render() }
    if (d.ui === 'expand') { sfx('click'); open.has('custom') ? open.delete('custom') : open.add('custom'); askNew = false; return render(true) }
    if (d.ui === 'rules') { sfx('click'); open.has('rules') ? open.delete('rules') : open.add('rules'); return render() }
    if (d.ui === 'step') { sfx('card'); step = +d.i; return render(true) }
    if (d.ui === 'sel') { sfx('card'); sel[d.k] = d.id }
    if (d.ui === 'betcard') { sfx('card'); betCard = d.id }
    if (d.ui === 'meet') { sfx('click'); huddle = false; meet = d.id; return render(true) }
    if (d.ui === 'nomeet') { sfx('click'); meet = null; huddle = false; held = null }
    if (d.ui === 'back') { sfx('click'); backAsk = true }
    if (d.ui === 'noback') { sfx('click'); backAsk = false }
    render(); if (panel) drawPanel();
  });
  document.addEventListener('change', e => { const d = e.target.dataset; if (d.ui !== 'flt' && d.ui !== 'bflt') return;
    if (d.ui === 'flt') { flt = e.target.value; render(); const s = app.querySelector('select[data-ui=flt]'); if (s) s.focus({preventScroll: true}) } else { bflt = e.target.value; render(); const s = app.querySelector('select[data-ui=bflt]'); if (s) s.focus({preventScroll: true}) } });
  for (const el of [app, layer]) el.addEventListener('toggle', e => { const id = e.target.dataset.id; if (id) e.target.open ? open.add(id) : open.delete(id) }, true);
  try {
    const kbBack = sessionStorage.getItem(KB_RET);
    if (kbBack) {
      sessionStorage.removeItem(KB_RET);
      const saved = window.v3Save && v3Save.load();
      if (saved) {
        reset(saved);
        try {
          const st = JSON.parse(kbBack);
          if (st && st.sprint === saved.sprint && st.phase === saved.phase) {
            if (st.chan && ['main', 'plan', 'okr', 'saved', 'new', 'dm'].includes(st.chan)) chan = st.chan;
            if (chan === 'dm') { if (st.dmWho) dmWho = st.dmWho; else chan = 'main' }
            if (st.picks && typeof st.picks === 'object') picks = st.picks;
            if (st.ships && typeof st.ships === 'object') ships = st.ships;
            if (typeof st.huddled === 'number') huddled = st.huddled;
            if (typeof st.finStep === 'number') finStep = st.finStep;
          }
        } catch (err) {}
      }
    }
  } catch (err) {}
  render(true);
})();
