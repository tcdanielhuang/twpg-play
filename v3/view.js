/* V3 畫面：只讀 V3.view(S) 和 V3T，不直接讀 S。 */
(function () {
  const app = document.getElementById('app'), live = document.getElementById('live');
  const ART = 'img/art/', X = () => window.V3T, U = () => X().ui, IMM = () => (X().imm || {});
  /* 新圖切好前沿用舊圖：有沒有圖看 img/art/index.js */
  const has = n => (window.ART || []).includes(n), pic = (n, fb) => has(n) ? n : fb, mad = id => has(id + '-no') ? 'no' : 'lo';
  const EVPIC = {E01: 'ev-bigclient', E02: 'ev-data-down', E03: 'ev-complaint', E04: 'ev-legal', E05: 'ev-scope', E06: 'ev-data-up', E07: 'ev-overtime', E08: 'ev-data-up', E09: 'ev-bug', E10: 'ev-bigclient', E11: 'ev-fork', E12: 'ev-data-up'};
  const WHY = c => (X().why || {})[c] || '現在不能這樣做。', LOST = c => (X().capLost || {})[c] || '其他占用', SRC = () => X().src || {};
  const PU = () => X().push, DEBT = () => X().debt, KT = () => X().card;
  /* 缺口分類：部門 icon＋文字 */
  const GAPI = {client: 'd-research', data: 'd-data', legal: 'd-legal', tech: 'd-eng'};
  const gapt = c => { const g = (X().gapt || {})[c.gapt] || {name: c.gapt, where: ''}, n = pickKey(pickKey(X().cards, c.id), 'gapName'); return n ? Object.assign({}, g, {name: n}) : g };   /* 卡片自己有缺口名稱就用它的 */
  /* B19：缺口標籤是獨立按鈕，點了去開對應的會 */
  const gapBtn = (c, inner, cls) => `<button type="button" class="gpb ${cls}" data-ui="gap" data-id="${esc(c.id)}" data-testid="gap-tag">${inner}</button>`;
  const gapTag = c => { const g = c.gap && GAPI[c.gapt]; return g ? gapBtn(c, `${ico(g)}${esc(gapt(c).name)}`, `gapt ${c.gapt}`) : '' };
  let S = null, step = 0, betCard = null, meet = null, meetCard = null, note = '', reply = null, sure = false, held = null, log = [], backAsk = false, prepAsk = false, flt = 'all', bflt = 'all', planView = 'list', matCard = null;
  const GATES = [2, 4, 6];
  /* 知識庫的「回到遊戲」靠這個知道回哪一頁，預設回 v3.html */
  try { sessionStorage.setItem('twpg-game', 'v3.html') } catch (e) {}
  /* 頭像每次重畫都會用到，先載好，才不會閃空白圓圈 */
  const warm = ['pm', 'ceo', 'sales', 'eng', 'design', 'cs'].flatMap(id => ['neutral', 'hi', 'lo'].map(m => `${id}-${m}`).concat(id === 'pm' ? ['pm-z1', 'pm-z3'] : []).map(n => Object.assign(new Image(), {src: `${ART}${n}.webp`})));
  const open = new Set(), sel = {bg: 'general', tie: 'design'};   /* 出身固定一般 PM，畫面不再選 */
  let term = '', askNew = false, tut = false, panel = null, opener = null, report = '', shareCopied = false, known = new Set();
  /* chan＝中央顯示哪個頻道；chats＝開著的私訊；huddle＝開會中；meTip＝頭像的精神說明；news＝#OKR 的通知 */
  /* picks＝Daily 每張卡選了第幾個；ships＝Release 每張上線或延後；送出前只記在畫面 */
  let picks = {}, ships = {}, huddled = 0;
  /* evAt＝Daily 正在看第幾件；savedTab＝線索 0／決定 1；roundAt＝決定頁展開哪一輪（null＝最近一輪，0＝都收起） */
  let evAt = 0, evOf = '', savedTab = 0, roundAt = null;
  /* 事件鏈這一局（v.ch）：事件文字在 V3T.chain，選項用 id 對 */
  let CH = false;
  const events = () => (CH && (X().chain || {}).events) || X().events || {};
  let chan = 'main', dmWho = null, dmDraft = {}, dmSeen = {}, chats = [], introIdx = 0, finStep = 0, huddle = false, meTip = false, news = {list: [], seen: 0}, meetNotice = [], repUsed = false, tutAsk = [];   /* tutAsk＝教學局在開會準備時私訊過的 {card, who}，排進那張卡時才送給規則 */
  const store = {get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, x) => { try { localStorage.setItem(k, x) } catch (e) {} }};
  /* 本機存檔名稱都用 v3Save.NS 開頭，試玩版 A、B 才不會互蓋；玩家偏好存在獨立鍵 PREF，不動存檔 S */
  const NS = (window.v3Save || {}).NS || 'twpg-v3b:', UI = NS + 'ui', SAVE = NS + 'save', PLAYED = NS + 'played', NEWS = NS + 'news', OKR = NS + 'okr', PREF = NS + 'prefs', KB_RET = NS + 'kbReturn';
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
  const chansFor = () => ['main', 'plan', 'okr', 'saved', 'new'];   /* B12：主要工作區永遠第一個，Backlog 所有階段都在 */

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
  /* 安全讀鍵：用 in 避開 v3t-watch Proxy 誤報缺鍵 */
  const hasKey = (o, k) => !!(o && typeof o === 'object' && k != null && k in o);
  const pickKey = (o, k) => hasKey(o, k) ? o[k] : null;
  const DM_KB = {refuse: ['trust-bank', 'stakeholder'], wrong: ['stakeholder-map', 'stakeholder'], low: ['conflict', 'expectation-mgmt']};
  const kbHref = id => id ? `learn.html?from=game#${encodeURIComponent(id)}` : 'learn.html?from=game';
  const kbConcepts = (ids, max = 1) => {
    const C = window.CONCEPTS || {};
    return [...new Set((ids || []).filter(id => id && hasKey(C, id) && C[id]))].slice(0, max);
  };
  function kbTip(ids, hint, opts = {}) {
    const C = window.CONCEPTS || {};
    const head = hint ? `<div class="kb-tip-head">${ico('nav-learn')}<span class="kb-tip-hint">${esc(hint)}</span></div>` : ico('nav-learn');
    if (opts.homeLink) {
      const lbl = opts.linkLabel || '';
      if (!hint || !lbl) return '';
      return `<div class="kb-tip${opts.cls ? ' ' + opts.cls : ''}" data-testid="kb-tip">${head}<div class="kb-tip-links"><a class="kb-tip-link" href="learn.html?from=game" target="_blank" rel="noopener">${esc(lbl)} <span aria-hidden="true">↗</span></a></div></div>`;
    }
    const list = kbConcepts(ids, opts.max || 1);
    if (!list.length || (!hint && !opts.allowNoHint)) return '';
    return `<p class="kq" data-testid="kb-tip">${hint ? btn(esc(hint), {ui: 'term', kb: list.join(',')}, 'tm') : list.map(id => `<a class="kql kb-tip-link" href="${kbHref(id)}" target="_blank" rel="noopener">${esc(C[id])} <span aria-hidden="true">↗</span></a>`).join('')}</p>`;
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
  const effects = f => Object.entries(f || {}).filter(([, n]) => n).map(([k, n]) => `${met(k)} ${signed(n)}`).join('、');
  const gname = id => (U().gateItem || {})[id] ? esc(U().gateItem[id]) : (X().metrics || {})[id] ? esc(met(id)) : cardName(id);
  const srcName = id => SRC()[id] || ((X().cards || {})[id] ? C(id).name : events()[id] ? events()[id].name : (X().meetings || {})[id] ? X().meetings[id].name : '突發狀況');
  /* 發布檢查的三個條件和目前進度 */
  /* 押的停損條件分不分得出真相；null＝沒押或還沒決定 */
  const noTell = x => x.tell === false ? `<p class="sig">${esc(X().end.noisy)}</p>` : '';
  const flowReq = (h, n, w) => U().req((U().gateItem || {}).flow, h, n) + (w ? (typeof pickKey(U(), 'reqWait') === 'function' ? U().reqWait(w) : `（${U().wait} ${w}）`) : '');
  const reqs = v => { const q = v.gateReq; if (!q) return []; const t = U().gateItem || {};
    return [['flow', q.flow.have >= q.flow.need, flowReq(q.flow.have, q.flow.need, q.flow.wait)], q.safe.need && ['safe', q.safe.have >= q.safe.need, U().req(t.safe, q.safe.have, q.safe.need)], ['broken', q.broken.have <= q.broken.max, U().reqMax(q.broken.have, q.broken.max)]].concat((q.goals || []).map(g => [g.id, g.ok, U().reqGoal(met(g.id), g.have, g.need)])).filter(Boolean) };
  const reqList = v => `<ul class="req" aria-label="${esc(X().gate.title)}條件">${reqs(v).map(([, ok, t]) => `<li class="${ok ? 'ok' : ''}">${ok ? '✓' : '○'} ${esc(t)}</li>`).join('')}</ul>`;
  const ico = n => `<img class="ic" src="${ART}${n}.webp" alt="" width="20" height="20">`;
  /* 精神狀態掛在自己的頭像上：great／ok／tired／burn 四級。great 要 energy.great.on 才會出現 */
  const MOOD = {great: 'hi', ok: 'neutral', tired: 'z1', burn: 'z3'};
  const me = v => { const IH = IMM().hud || {}, lvWord = (U().mood4 || {})[v.energy.lv] || v.energy.lv, lvFull = (U().energy || {})[v.energy.lv] || lvWord, great = v.energy.lv === 'great' && X().great;
    const dot = {great: '✦', ok: '✓', tired: '•', burn: '!'}[v.energy.lv] || '•';
    const sprintTxt = IH.sprintOf ? IH.sprintOf(v.sprint, V3.last) : U().sprint(v.sprint);
    const aria = IH.meAria ? IH.meAria(lvFull, v.sprint, V3.last) : lvFull;
    const popTitle = IH.energyTitle ? IH.energyTitle(lvWord) : lvFull;
    const popDesc = [(IH.energyPop || {})[v.energy.lv] || tx('tips').energy, v.energy.carry && !v.met.length && tx('carry'), v.energy.dull && U().dull].filter(Boolean).join(' ');
    return `<span class="me ${esc(v.energy.lv)}${meTip ? ' show' : ''}"><button type="button" data-ui="me" data-testid="avatar" aria-expanded="${meTip}" aria-describedby="metip" aria-label="${esc(aria)}"><span class="av-wrap">${face('pm', 46, MOOD[v.energy.lv])}<span class="lv-dot" aria-hidden="true">${dot}</span></span><span class="me-txt"><b>${esc(lvFull)}</b><small>${esc(sprintTxt)}</small></span></button><span class="metip" id="metip" role="tooltip"><b>${esc(popTitle)}</b>${great ? `<span>${esc(line(great).text)}</span>` : ''}${esc(popDesc)}</span></span>` };
  const chanName = id => { const NC = (IMM().nav || {}).chans || {}; if (id === 'plan' || id === 'backlog') return NC.backlog || tx('chan').backlog || ''; if (id === 'main') return NC.main || tx('chan').main || ''; return tx('chan')[id] };
  const CHIC = {main: 'milestone', plan: 'ch-backlog', okr: 'nav-stats', saved: 'sl-saved', new: 'ch-newcomers'};
  const chanBtn = (v, id) => { const n = id === 'okr' ? unread() : id === 'saved' ? clueKeys(v).filter(k => !known.has(k)).length : 0, todo = id === 'main' && chan !== 'main' && v && v.phase !== 'end';   /* 這一輪：看別的頻道時加標記，提醒下一步在這裡 */
    return btn(`${ico(CHIC[id])}<span>${esc(chanName(id, v))}</span>${todo ? '<i class="dot" aria-hidden="true"></i>' : ''}${n ? `<b class="n" aria-label="${n}">${n}</b>` : ''}`, {ui: 'chan', id}, id === chan ? 'on sel' : '').replace('<button', `<button aria-current="${id === chan ? 'page' : 'false'}"`) };
  const danger = x => !(x.goal != null && x.v >= x.goal) && x.v - x.fail <= 10, under = x => !tut && x.goal != null && x.v < x.goal && !danger(x);   /* 紅＝離紅線 10 分內（已達標就不算）；黃＝還沒達標 */
  const metNote = x => { const O = IMM().okr || {}, f = danger(x) ? pickKey(O.tier3 || {}, 'nearFail') : under(x) ? pickKey(O.tier2 || {}, 'below') : null; return typeof f === 'function' ? danger(x) ? f(x.v - x.fail) : f(x.goal - x.v, x.goal) : '' };
  const endBad = (v, m) => { const K = v.end || {}, g = ((K.gate && K.gate.goals) || []).find(x => x.id === m.id), need = g ? g.need : v.win && v.win.need && v.win.need[m.id] != null ? v.win.need[m.id] : (m.goal != null && K.kind !== 'tut' ? m.goal : null);
    return !!(K.fail === m.id || (K.why || []).some(x => x.id === m.id) || (g && !g.ok) || (K.kind !== 'blow' && !g && !(K.why || []).length && need != null && m.v < need)) };
  const metDanger = (v, x) => v && v.phase === 'end' ? endBad(v, x) : danger(x);
  const shareStoryTxt = v => { if (!v || !v.win) return ''; const IF = IMM().finale || {}, have = v.win.have.length, need = v.win.need.flow;
    return 'shareStory' in IF && typeof IF.shareStory === 'function' ? IF.shareStory(have, need) : `${(IMM().okr && IMM().okr.tier1 ? IMM().okr.tier1.storyTitle : tx('dash').story)} ${have}／${need}` };
  const gateWhen = v => v.gateAt === v.sprint ? `這一輪結束就${X().gate.title}` : v.gateAt ? `下次${X().gate.title}：${U().sprint(v.gateAt)}` : '';
  /* 這一輪走到哪一步。Release 只有新規則才有 */
  const stepNow = v => v.phase === 'push' ? 'plan' : v.phase === 'gate' ? ((v.steps || [])[v.steps ? v.steps.length - 1 : 0] || 'review') : v.phase;
  /* B12 新介面：四大指標固定用同一組形狀和顏色（顏色走色票 --m-*） */
  const mline = d => `<path class="k" d="${d}"/>`;
  const MSHAPE = {ren: `<circle class="f" cx="16" cy="16" r="15"/>${mline('M9.5 14.5a7 7 0 0 1 12-3.2l1.6 1.7M23.2 8v5.2H18M22.5 17.5a7 7 0 0 1-12 3.2L8.9 19M8.8 24v-5.2H14')}`,
    gm: `<path class="f" d="M16 1l13.4 7.5v15L16 31 2.6 23.5v-15z"/>${mline('M16 7.5v17M20.5 11.5c-1-1.3-2.6-1.8-4.5-1.8-2.6 0-4.5 1.1-4.5 3.1 0 4.300 9.200 2 9.200 6.300 0 2-2 3.200-4.700 3.200-2.100 0-3.900-.7-4.900-2.100')}`,
    arch: '<rect class="f" x="1.5" y="1.5" width="29" height="29" rx="7"/><g class="kf"><rect x="7" y="17" width="8" height="8" rx="1.5"/><rect x="17" y="17" width="8" height="8" rx="1.5"/><rect x="12" y="7" width="8" height="8" rx="1.5"/></g>',
    trust: `<path class="f" d="M16 30C6 23 1 17.500 1 10.700 1 5.700 4.800 2.500 8.800 2.500c3 0 5.700 1.700 7.200 4.500 1.500-2.800 4.200-4.500 7.200-4.500 4 0 7.800 3.200 7.800 8.200C31 17.500 26 23 16 30z"/>${mline('M10.500 14.500l4 4 7.500-8')}`};
  const mic = (id, n) => MSHAPE[id] ? `<svg class="mic mic-${id}" viewBox="0 0 32 32" width="${n}" height="${n}" aria-hidden="true">${MSHAPE[id]}</svg>` : ico(id === 'debt' ? 'm-debt' : 'm-goal');
  const mshort = id => ((IMM().hud || {}).okrShort || {})[id] || met(id);
  const chip = (h, cls) => `<span class="chip${cls ? ' ' + cls : ''}">${h}</span>`;
  const num = n => `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
  const fxChips = f => Object.entries(f || {}).filter(([, n]) => n).map(([k, n]) => chip(`${mic(k, 18)}<span class="cn">${esc(mshort(k))}</span>${num(n)}`, n > 0 ? 'g' : 'r')).join('');
  const moodChips = L => (L || []).map(m => chip(face(m.who, 18, m.dir > 0 ? 'hi' : 'lo') + `<span class="cn">${esc(cast(m.who).name)}</span>` + (m.dir > 0 ? '▲' : '▼'), m.dir > 0 ? 'g' : 'r')).join('');
  const debtChip = n => chip(`${ico('m-debt')}${esc(DEBT().name)} ${num(n)}`, n > 0 ? 'r' : 'g');
  const dmChip = n => n ? chip(`${ico('mail')}<span class="cn">${esc(tx('dm'))}</span>${num(n)}`, n > 0 ? 'g' : 'r') : '';
  const txtChips = (L, cls) => L.filter(Boolean).map(t => chip(esc(t), cls)).join('');
  /* 選項下固定一行代價：看得到的是圖示加數字，完整句子給螢幕報讀 */
  const costRow = (full, chips) => { const no = pickKey(IMM().meet || {}, 'noCost') || ''; return `<span class="fx" data-testid="opt-cost">${full && chips ? `<span class="sr">${esc((pickKey(IMM().meet || {}, !/class="chip g/.test(chips || '') ? 'costLabel' : /class="chip [rw]/.test(chips) ? 'mixLabel' : 'gainLabel') || '') + full)}</span>` : ''}${chips ? `<span class="fxs" aria-hidden="true">${chips}</span>` : full ? txtChips([full]) : `<span class="mu">${esc(no)}</span>`}</span>` };
  /* 綠燈＝現在可以私訊談卡，紅燈＝忙碌或次數用完；只看規則給的階段和次數 */
  const dmFree = v => v.phase === 'prep' && (!v.ch || (v.dm && v.dm.left > 0));
  const light = on => `<i class="lt ${on ? 'go' : 'no'}" aria-hidden="true"></i>`;
  const dmState = v => { const D = IMM().dm || {}; return dmFree(v) ? D.free || '' : D.busy || '' };
  /* 立繪：--t 頭頂、--f 頭高（占圖高的比例），手機只露頭時用 */
  const HEADS = {ceo: [.12, .29], sales: [.04, .35], eng: [.1, .3], design: [.14, .26], cs: [.04, .38], pm: [.07, .31], boss: [.06, .3], 'eng-lo': [.2, .32], 'design-lo': [.24, .26], 'sales-lo': [.2, .3], 'cs-lo': [.19, .35]};
  const bodyPic = (v, id) => { const w = has('v3-body-' + id) ? id : 'pm', lo = v && moodOf(v, id) === 'lo' && has(`v3-body-${w}-lo`), h = HEADS[w + (lo ? '-lo' : '')] || HEADS[w] || HEADS.pm; return `<div class="hd5" style="--t:${h[0]};--f:${h[1]}"><img class="bd4" src="${ART}v3-body-${w}${lo ? '-lo' : ''}.webp" alt=""></div>` };
  const sayLines = L => { let was = ''; return L.filter(Boolean).map(l => { const x = line(l), n = x.who === was ? '' : `<small>${esc(cast(x.who).name)}</small>`; was = x.who; return `${n}<p>${tt(x.text)}</p>` }).join('') };
  /* 對話泡泡 .bb：全站同一種深色泡泡加黃色名牌（開場、會議、事件） */
  /* 上一段會議選完後主管的回應，接在下一個畫面的對話框最前面，不另外浮在標題上面 */
  const reps4 = () => { const L = repUsed ? [] : meetNotice.filter(x => x.kind === 'reply'); if (L.length) repUsed = true; return L.length ? `<div class="say bb re4" data-testid="meet-response">${L.map(x => { const l = line(x.re); return `<small>${esc(cast(l.who).name)}${x.ev ? `・${esc(x.ev)}` : ''}</small><p>${tt(l.text)}</p>` }).join('')}</div>` : '' };
  const scn4 = (v, who, inner) => {
    return `<section class="scn4">${bodyPic(v, who)}<div class="dlg4">${reps4()}<div class="say bb" aria-live="polite">${inner}</div></div></section>`;
  };
  const leadOf = (L, fb) => { const l = (L || []).find(x => String(x).includes('|')); return l ? line(l).who : fb };
  /* 全站一致：右上固定 ⚙️ 設定鈕，沿用 [data-ui=panel][data-id=menu] */
  const gear = () => { const ST = IMM().settings || {}, lbl = ST.gearAria || tx('menu').title;
    return btn(`${ico('nav-settings')}<span class="sr">${esc(lbl)}</span>`, {ui: 'panel', id: 'menu'}, 'gear gear-top').replace('<button', `<button title="${esc(lbl)}" aria-label="${esc(lbl)}"`) };
  const topGear = () => `<div class="top-floating-gear">${gear()}</div>`;
  function hud(v, opt) {
    const o = opt || {}, IH = IMM().hud || {};
    const m = v.metrics.map((x, i) => `<span class="m${metDanger(v, x) ? ' danger' : v.phase !== 'end' && under(x) ? ' under' : ''}" title="${esc([met(x.id), v.phase !== 'end' && metNote(x)].filter(Boolean).join('：'))}">${mic(x.id, 34)}<span class="nv"><b${i === 0 ? ' data-testid="hud-okr-value"' : ''}>${x.v}</b><em>${esc(mshort(x.id))}</em></span></span>`).join('');
    const tips = v.phase === 'end' ? [] : v.metrics.filter(metNote), tip = tips.length ? `<span class="kp-tip" aria-hidden="true">${tips.map(x => `<span class="${danger(x) ? 'rd' : 'wn'}">${esc(met(x.id))}：${esc(metNote(x))}</span>`).join('')}</span>` : '';   /* 點一下才顯示 */
    const label = v.metrics.map(x => (IH.okrAria && IH.okrAria[x.id] ? IH.okrAria[x.id](x.v, danger(x)) : `${met(x.id)} ${x.v}`) + (v.phase !== 'end' && under(x) ? `（${metNote(x)}）` : '')).join('；');
    const okrEl = o.staticOkr
      ? `<div class="kp okr" data-testid="hud-okr" role="group" aria-label="${esc(label)}">${m}</div>`
      : btn(m + tip, {ui: 'hud', testid: 'hud-okr'}, 'kp okr').replace('<button', `<button aria-label="${esc(label)}"`);
    return `<header class="hd hud" data-testid="topbar">${me(v)}${okrEl}<div class="hd-r">${o.lite ? '' : loop(v)}${gear()}</div></header>`;
  }
  const tabBar = v => { const on = chan === 'dm', free = dmFree(v), un = team(v).some(id => dmUnread(v, id)), D = IMM().dm || {};
    return `<div class="tb"><nav class="tabs" data-testid="tabs" aria-label="${esc((IMM().nav || {}).chansHead || '')}">${chansFor(v).map(id => chanBtn(v, id)).join('')}</nav>${btn(`${light(free)}${ico('mail')}<span>${esc(tx('dm'))}${free && v.ch && v.dm ? ` ${v.dm.left}` : ''}</span><span class="sr">${esc(dmState(v))}</span>${un ? '<i class="dot" aria-hidden="true"></i>' : ''}`, {ui: 'panel', id: 'team', testid: 'dm-pin'}, 'pin' + (on ? ' on' : ''))}</div>` };
  /* 步驟循環：圓角矩形外圈一步一段箭頭，走過和現在的亮起，中間寫現在這一步。整圈＝一個 Sprint */
  const ringArcs = n => { const W = 80, H = 34, r = 10, P = [], at = [0], c = (x, y, a) => { for (let i = 0; i <= 12; i++) { const t = (a + i * 7.5) * Math.PI / 180; P.push([x + r * Math.cos(t), y + r * Math.sin(t)]) } }, to = (x, y) => { const [a, b] = P[P.length - 1], m = Math.ceil(Math.hypot(x - a, y - b)); for (let i = 1; i <= m; i++) P.push([a + (x - a) * i / m, b + (y - b) * i / m]) };
    P.push([4 + W / 2, 5]); to(4 + W - r, 5); c(4 + W - r, 5 + r, -90); to(4 + W, 5 + H - r); c(4 + W - r, 5 + H - r, 0); to(4 + r, 5 + H); c(4 + r, 5 + H - r, 90); to(4, 5 + r); c(4 + r, 5 + r, 180); to(4 + W / 2, 5);
    const M = P.length - 1; for (let i = 1; i <= M; i++) at.push(at[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const L = at[M], pt = d => P[Math.max(0, at.findIndex(x => x >= d))], xy = p => p.map(x => x.toFixed(1)).join(' ');
    return Array.from({length: n}, (_, k) => { const s0 = L * k / n + 3, e = L * (k + 1) / n - 6, tip = pt(e + 6), q = pt(e), l = Math.hypot(tip[0] - q[0], tip[1] - q[1]), nx = -(tip[1] - q[1]) / l * 5, ny = (tip[0] - q[0]) / l * 5;
      return `<path class="ln" d="M${Array.from({length: 31}, (_, i) => xy(pt(s0 + (e - s0) * i / 30))).join('L')}"/><path class="hd-a" d="M${xy([q[0] + nx, q[1] + ny])}L${xy(tip)}L${xy([q[0] - nx, q[1] - ny])}Z"/>` }) };
  const loop = v => { const ids = v.steps || ['prep', 'plan', 'daily', 'review'], at = ids.indexOf(stepNow(v)), T = (IMM().flow || {}).steps || tx('steps'), name = id => T[id] || tx('steps')[id];
    return `<div class="lp" data-testid="phase-progress" title="${esc(ids.map(name).join(' → '))}"><svg viewBox="0 0 88 44" aria-hidden="true">${ringArcs(ids.length).map((d, i) => `<g class="${i < at ? 'p' : i === at ? 'c' : ''}">${d}</g>`).join('')}</svg><b aria-hidden="true">${esc(name(ids[at]) || '')}</b><ol class="sr">${ids.map((id, i) => `<li${i === at ? ' aria-current="step"' : ''}>${esc(name(id))}</li>`).join('')}</ol></div>` };
  /* 底列：左邊點數（算式收進 ⓘ），右邊唯一的主按鈕 */
  function meter(v) {
    const K = v.cap || {all: 0, room: 0, used: 0, left: 0}, SP = IMM().sp || {}, PS = (IMM().plan || {}).short || {}, lock = v.custom ? v.custom.lock : 0, buf = v.buf != null ? v.buf : 0, isPlan = chan === 'main' && v.phase === 'plan';
    const up = tut ? 0 : K.freed || 0, hurt = (K.hurt || []).length > 0, op = [...v.cards.filter(c => c.promise && c.promise.st === 'open').reduce((m, c) => { const t = promiseText(c.promise); return m.set(t, (m.get(t) || []).concat(C(c.id).name)) }, new Map())];
    const slots = Array.from({length: K.all}, (_, i) => `<i class="${i < K.used ? 'u' : up && i < K.room && i >= K.room - up ? 'g' : i >= K.room ? 'l' : buf > 0 && i >= K.room - buf ? 'b' : ''}"></i>`).join('');
    const sum = `${K.all}${(K.why || []).map(x => ` ${x.n > 0 ? '＋' : '−'} ${(x.who && (x.why === 'cut' || x.why === 'help') ? cast(x.who).name : '') + (X().capWhy[x.why] || LOST(x.why))} ${Math.abs(x.n)}`).join('')} ＝ ${SP.avail || ''} ${K.room} SP`;
    const msT = pickKey(IMM().flow || {}, 'mustShip'), more = [v.mustShip > 0 && typeof msT === 'function' && msT(v.mustShip), up > 0 && freeText('bar', up), K.ate && K.ate.saved > 0 && typeof U().bufSaved === 'function' && `${U().bufSaved(K.ate.saved)}・${X().capWhy.event} ${K.ate.n}${K.ate.lost ? `（${U().cap} −${K.ate.lost}）` : ''}`, lock > 0 && SP.lockTag && SP.lockTag(lock), ].filter(Boolean), bufT = v.ch && buf > 0 && !(isPlan && !K.used) && SP.bufOk ? SP.bufOk(buf, K.left) : '';
    const isOpen = open.has('sp-why'), ins = isPlan ? v.cards.filter(c => c.st === 'in') : [], n1 = isPlan && v.ready === false && v.unready ? v.unready.n : 0;
    const todo = !isPlan ? '' : `<p class="todo${n1 ? ' wn' : ''}" data-testid="plan-todo">${n1 ? prepAsk ? '' : esc(unsaid(v.unready.cards)[0][0]) : !ins.length && v.canLock ? esc(U().empty) : v.canLock && v.ready !== false ? '✓ 可以定案' : esc(v.why ? WHY(v.why) : '')}</p>`;   // hardcode-ok：原本就有的字，只是搬位置
    return `<div class="mt" data-testid="sp-meter" data-used="${K.used}" data-room="${K.room}" aria-label="${esc(SP.barAria ? SP.barAria(K.room, K.used, lock, buf) : `${K.used}／${K.room}`)}"><p class="mt-h"><b>${esc(PS.used ? PS.used(K.used, K.room) : `${K.used}／${K.room} SP`)}</b>${up > 0 ? `<em class="up" title="${esc(freeText('bar', up))}">+${up}</em>` : ''}${btn('<span aria-hidden="true">i</span><span class="sr">SP</span>', {ui: 'sp-why'}, 'mt-i' + (hurt ? ' hot' : '')).replace('<button', `<button aria-expanded="${isOpen}"`)}</p><div class="slt" aria-hidden="true">${slots}</div>${todo}<div class="mt-pop${isOpen ? ' on' : ''}"><p data-testid="cap-line">${esc(sum)}</p>${op.map(([t, L]) => `<p class="${hurt ? 'rd' : ''}">${esc(t)}：${esc(L.join('、'))}</p>`).join('')}${more.map(t => `<p class="mu">${esc(t)}</p>`).join('')}${bufT ? `<p class="mu">${esc(bufT)}${info((tx('strip') || {}).bufTip)}</p>` : ''}</div></div>`;
  }
  /* B13 A3：散會後預告下一輪剩幾點；答應的卡放不下就用紅字 */
  const nextSp = v => { const n = v.nextSp; if (!n || tut || !['review', 'release', 'gate'].includes(v.phase)) return ''; const wide = n.low !== n.high, lo = wide ? `≈${n.sp}` : n.sp;   /* 只寫最可能的數字；範圍放提示 */
    const hurt = (n.hurt || []).length > 0;
    return `<p class="nx" data-testid="next-sp"${hurt || wide ? ` title="${esc([wide && `${n.low}～${n.high} SP`, hurt && n.hurt.map(id => C(id).name).join('、')].filter(Boolean).join('・'))}"` : ''}><b${hurt ? ' class="rd"' : ''}>${esc(U().sprint(v.sprint + 1))} ${esc((IMM().sp || {}).avail || '')} ${lo} SP</b></p>` };
  function foot(v, sc) {
    const FC = (IMM().flow || {}).cta || {}; let cta = sc.cta || '';
    if (chan !== 'main') cta = btn(esc(FC.backMain || FC.backNow || U().next), {ui: 'back-main', testid: 'back-main'}, 'cta1');
    else if (v.phase === 'prep' && !cta) cta = btn(esc(FC.prep || U().prepDone), {a: 'prep-done'}, 'cta1');
    else if (v.phase === 'plan') cta = (prepAsk ? lockWarnBox(v) : '') + btn(esc(FC.plan || U().lockPlan), {a: 'lock', off: !!v.canLock}, 'cta1 lock');
    return `<footer class="ft foot" data-testid="bottombar" data-phase="${esc(v.phase)}">${['prep', 'plan'].includes(v.phase) && !sc.meet ? meter(v) : `<div class="ft-l">${sc.left || (chan === 'main' ? nextSp(v) : '')}</div>`}<div class="foot-cta">${cta}</div></footer>`;
  }
  /* 全部步驟和頻道共用同一個骨架；會議時加 .huddle（主管追問、Huddle 事件再加 .mini） */
  function shell(v, sc, msg) {
    const M = chan === 'main' && sc.meet, bg = sc.bg && has(sc.bg) ? ` style="--scene:url(../${ART}${sc.bg}.webp)"` : '';
    return `<div class="shell${M ? ' huddle' + (sc.mini ? ' mini' : '') : ''}"${M ? ` data-testid="${sc.mini ? 'huddle-mini' : 'huddle'}"` : ''}>${hud(v)}<nav class="side sd" data-testid="side" aria-label="${esc((IMM().nav || {}).chansHead || '')}">${nav(v)}</nav>${tabBar(v)}<div class="msgs">${msg}</div><div class="stage wk${sc.bg ? ' st4' : ''}${sc.cls ? ' ' + sc.cls : ''}" data-testid="stage" data-keep="stage"${bg}>${M ? `<h2 class="sr">${esc(((IMM().flow || {}).steps || tx('steps'))[stepNow(v)] || '')}</h2><div class="mbody" data-testid="huddle-body" data-keep="mbody">${meetNoticeBar()}${sc.html}</div><p class="sr" data-testid="huddle-title">${esc(`${tx('kind')[sc.mini ? 'huddle' : 'meet']}・${sc.title || ''}`)}</p>` : sc.html}</div>${foot(v, sc)}</div>`;
  }
  /* 動作回饋：非會議畫面最多一行，不擋操作；會議／Huddle 改用內嵌 .meet-notice，不跳浮動通知 */
  const toaster = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'toast'})); toaster.setAttribute('role', 'status');
  let toastTimer = 0;
  const inMeet = v => !!v && chan === 'main' && (['daily', 'push', 'release', 'review', 'gate'].includes(v.phase) || (v.phase === 'prep' && (huddle || !!meet)));
  const toast = L => { clearTimeout(toastTimer); const v = S ? V3.view(S) : null, ph = v ? v.phase : ''; if (!v || (ph === 'end' && !tut && finStep < 2) || inMeet(v)) L = []; else L = L.slice(0, 1); toaster.dataset.phase = ph; toaster.innerHTML = L.map(t => `<p>${t}</p>`).join(''); toaster.classList.toggle('on', !!L.length); toaster.classList.toggle('low', ['release', 'end', 'push', 'gate'].includes(ph)); if (L.length && !L[0].includes('data-late')) toastTimer = setTimeout(() => toast([]), ['prep', 'plan'].includes(ph) ? 1800 : 2600) };
  const talkN = (v, id) => talkLog(v, id).filter(x => !x.pr).length;
  const dmUnread = (v, id) => !(chan === 'dm' && dmWho === id) && (talkN(v, id) > (dmSeen[id] || 0) || praiseNew(id));
  const team = v => v.people.map(p => p.id);
  /* 默契三級視覺：直接讀規則 v.people[].mood（hi≥65／neutral 35-64／lo<35），零數字、不自算 */
  const rapportOf = p => { const m = (p || {}).mood || 'neutral'; return m === 'hi' ? {lv: '3', cls: 'hi', key: 'hi', mood: 'hi'} : m === 'lo' ? {lv: '1', cls: 'lo', key: 'lo', mood: 'lo'} : {lv: '2', cls: 'mid', key: 'mid', mood: 'neutral'} };
  /* 側欄：頻道＋五位主管。燈號只代表現在能不能談 */
  const people = v => team(v).map(id => { const p = v.people.find(x => x.id === id) || {}, rp = rapportOf(p), isOn = chan === 'dm' && dmWho === id, unDm = dmUnread(v, id);
    return btn(`<span class="av3">${face(id, 28, rp.mood)}${light(dmFree(v))}</span><span>${esc(cast(id).name)}</span>${unDm ? '<i class="dot" aria-hidden="true"></i>' : ''}`, {ui: 'dm', id}, `srow${isOn ? ' on' : ''}`).replace('<button', `<button aria-current="${isOn ? 'page' : 'false'}"`) }).join('');
  const nav = v => { const IN = IMM().nav || {}, IDM = IMM().dm || {}, free = dmFree(v);
    return `${chansFor(v).map(id => chanBtn(v, id)).join('')}<h2 class="dmh3">${ico('mail')}<span>${esc(IN.dmHead || tx('dm'))}</span></h2><p class="dms">${light(free)}<span>${esc(dmState(v))}</span>${free && v.ch && v.dm.max ? `<b data-testid="dm-left">${esc(IDM.leftTag ? IDM.leftTag(v.dm.left, v.dm.max) : `${v.dm.left}／${v.dm.max}`)}</b>` : ''}</p><div class="dm-switcher" data-testid="dm-switcher">${people(v)}</div>` };

  /* 上線門檻與勝利判定：數字直接讀 data，規則由 Gameplay 定 */
  function winBox() {
    const D = window.V3D, N = X().win, end = D.gate.at[V3.last], tg = (S && V3.view(S).targets) || V3.view(V3.fresh(1, {})).targets;
    const mid = Object.keys(D.gate.at).filter(n => +n < V3.last).map(n => U().sprint(+n)).join('、');
    return `<div class="winbox"><h3>${ico('m-goal')}${esc(N.title)}</h3><ul><li><b>${esc(N.goal(end.flow))}</b></li>${[N.safe(tg ? tg.broken : end.broken, tg), N.mid(mid), N.blow].map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`;
  }

  /* 口風、原因、卡片互相影響：欄位還沒有就什麼都不畫 */
  /* 提醒各回各的位置：疲勞在頭像、SP 和承諾在下方點數、健康度和失信在 OKR、口風在私訊紅點。最上面只留最後一輪這一句 */
  const lastLine = v => v.isLast && !tut ? pickKey(IMM().flow || {}, 'lastRound') || '' : '';
  const dueNames = L => L.map(d => `${C(d.id).name}（${promiseText(d)}）`).join('、');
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
  /* 到期那一輪改說「這一輪要做」；at＝看的是哪一輪 */
  const promiseText = (p, at) => !p ? '' : p.st === 'broken' && p.why && promiseWhyText(p.why) || (p.st === 'open' && p.due && p.due <= (at || (S || {}).sprint) && hasKey(U().promise, 'openNow') ? U().promise.openNow : p.st === 'freed'
    ? (p.why === 'over' ? (promiseWhyText('over') || U().promise.freed)
      : p.why === 'cap' ? (U().promise.freedFit || promiseWhyText('cap') || U().promise.freed)
      : p.why === 'gone' ? (U().promise.freedGone || promiseWhyText('gone') || U().promise.freed)
      : U().promise.freed)
    : U().promise[p.st] || (p.st === 'held' ? tx('outcome').held : ''));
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
  const pushDrop = (v, id) => { const T = v.ch && X().chain || {}, from = (v.cards.find(c => c.id === id) || {}).from, by = pickKey(pickKey(T, 'dropBy'), from) || T.drop; return by ? by(C(id).name) : C(id).drop };   /* 替誰來問就用誰的說法 */
  const pushSay = p => { const R = PU().reason[p.opt]; return typeof R === 'string' ? R : p.opt === 'evid' && p.bad && R && R[p.bad] ? R[p.bad] : (p.opt === 'swap' || p.opt === 'debt') && p.with && typeof R === 'function' ? R(C(p.with).name) : PU().basis[p.opt] };
  /* 必修 5：選項下固定一行代價。私訊次數、下一輪 SP 的字在 imm.meet.dmCost(n)／spNext(n)，沒有就不印 */
  const dmTxt = n => n && typeof pickKey(IMM().meet || {}, 'dmCost') === 'function' ? pickKey(IMM().meet || {}, 'dmCost')(n) : '';
  const spTxt = n => n && typeof pickKey(IMM().meet || {}, 'spNext') === 'function' ? pickKey(IMM().meet || {}, 'spNext')(n) : '';
  const vowTxt = () => pickKey(IMM().meet || {}, 'vowCost') || (PU().basis || {}).later || '';
  const pushCost = i => i ? [i.vow ? vowTxt() : '', (i.mood || []).map(m => U().moodChange(cast(m.who).name, m.dir)).join('、'), spTxt(i.sp), dmTxt(i.dm)].filter(Boolean).join('・') : '';
  const askNote = (ask, id) => ask ? [U().ask(ask.sp, ask.left, ask.low, ask.high, ask.more), ask.fits === false && (U().askOver || (id && typeof U().vowTight === 'function' && U().vowTight([C(id).name]))), ask.more && U().dailyMayEat].filter(Boolean).join('；') : '';
  function push(v) {
    const s = v.scene, P = PU(), drop = pushDrop(v, s.id), who = line(drop).who;
    const say = o => o.id === 'evid' ? P.reason.evid[o.bad] : o.id === 'swap' || o.id === 'debt' ? P.reason[o.id](C(o.card).name) : P.reason[o.id];
    const basis = o => [P.basis[o.id], o.needs && P.needs[o.needs]].filter(Boolean).join('；');
    const one = (o, k) => { const i = o.info || {}; return btn(`<b>${esc(say(o))}</b>${i.vow ? '' : `<small>${esc(basis(o))}</small>`}${costRow([pushCost(o.info), askNote(o.ask, s.id)].filter(Boolean).join('・'), txtChips([i.vow && vowTxt(), askNote(o.ask, s.id)], 'w') + moodChips(i.mood) + txtChips([spTxt(i.sp)], i.sp > 0 ? 'g' : 'r') + dmChip(i.dm))}`, {a: 'opt', i: o.i, testid: 'meeting-col', col: k + 1}, 'op') };
    return {html: `<section class="mg"><header class="hb4">${ico('huddle-join')}<div><h1 tabindex="-1">${esc(P.title)}</h1><p>${esc(C(s.id).name)}${s.skips > 1 ? `・${esc(P.skips(s.skips))}` : ''}</p></div></header>${scn4(v, who, sayLines([drop]))}<div class="meeting-cols" data-testid="meeting-cols"><div class="ans row3" data-n="${s.opts.length}" data-testid="ans">${s.opts.map(one).join('')}</div></div></section>`, cta: `<button type="button" class="cta1" disabled>${esc((IMM().intro || {}).choicePrompt || '')}</button>`};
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
    const goals = v.targets && typeof pickKey(page, 'goalBy') === 'function' ? page.goalBy(v.targets) : page.goal;   /* 目標數字讀規則資料，教學局沒有 targets */
    const progCur = reply ? total : Math.min(total, introIdx + 1);
    const progTxt = II.prog ? II.prog(progCur, total) : page.title;
    const skipLbl = II.skip || U().skip;
    const nextLbl = reply ? (v.act + 1 >= pages.length ? (FC.introDone || U().next) : (FC.introNext || U().next)) : (FC.introNext || U().next);
    const spk = cast(activeWho), boxHint = choosing ? '' : (II.tapNext || '');
    const footMid = choosing ? (II.choiceHint || '') : (FS.intro || '');
    const footCta = choosing ? '' : btn(esc(nextLbl), {ui: 'go'}, 'gbtn cta sm');
    return `<section class="talk vn-screen${choosing ? ' choosing' : ''}"><div class="vn-main"><div class="vn-top"><span class="vn-chap">${esc(progTxt)}</span><h1 class="sr" tabindex="-1">${esc(page.title)}</h1>${goalBar ? `<span class="vn-goal">${esc(goalBar)}</span>` : ''}${btn(sure && choosing ? esc(skipLbl + '？') : esc(skipLbl), {ui: 'skip'}, 'gbtn ghost sm vn-skip')}${gear()}</div>
      <div class="vn-stage"><div class="cast vn-cast">${who.map(body).join('')}</div></div>
      <div class="vn-box say bb${choosing ? '' : ' vn-clickable'}"${choosing ? '' : ' data-ui="vn-next" role="button" tabindex="0"'} aria-live="polite"><div class="vn-name">${esc(spk.name)}${spk.role ? ` <small>${esc(spk.role)}</small>` : ''}</div><p class="vn-text">${esc(cur.text)}</p>${goals && choosing ? `<ul class="winbox vn-winbox">${goals.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${boxHint ? `<span class="vn-next" title="${esc(boxHint)}" aria-hidden="true">▾</span>` : ''}</div>${choosing ? `<div class="vn-choices ans" data-testid="ans" role="group" aria-label="${esc(II.choicePrompt || '')}">${opts.map((t, i) => btn(`<b>${esc(t)}</b>`, {ui: 'say', i}, 'op')).join('')}</div>` : ''}</div>
      <footer class="gfoot vn-foot"><div class="foot-mid">${esc(footMid)}</div><div class="foot-cta">${footCta}</div></footer></section>`;
  }

  const STORY = {E01: 'sc-story-bigclient', E02: 'sc-story-prompt', E10: 'sc-story-bigclient', E11: 'sc-story-fork'};
  /* Daily：事件卡並列（最多 3 張），每張都選完才能結束。舊規則只有一張（scene 本身） */
  const dailyItems = v => (v.scene || {}).items || [Object.assign({key: v.scene.id, kind: 'event', pic: STORY[v.scene.id], icon: EVPIC[v.scene.id]}, v.scene)];
  /* B13：「拿數據回」多累一點（B10）；插單答應下一輪做，到期沒上線會扣續約率（A2） */
  const fatTxt = o => { const w = o.fat && pickKey(IMM().prep || {}, 'fatOpt'); if (w) return w; const t = o.fat && pickKey(IMM().prep || {}, 'costEnergy'); return t ? `${t} ${o.fat}` : '' }, rushTxt = o => o.vow && ((window.V3D.chain || {}).rush || {cards: []}).cards.includes(o.vow) ? pickKey(IMM().meet || {}, 'rushLater') || '' : '';
  const missTxt = o => o.miss && typeof pickKey(U(), 'vowMiss') === 'function' ? U().vowMiss(o.miss) : '';   /* 答應了沒做到的代價，句子由文本給 */
  /* 之後的代價：文字給 ui.then[kind](x)；下一輪吃掉的點數已有現成的句子 */
  const thenTxt = o => [].concat(o.then || []).map(x => { const f = pickKey(pickKey(U(), 'then') || {}, x.kind); return typeof f === 'function' ? f(x) : x.kind === 'eat' && typeof pickKey(U(), 'eatNext') === 'function' ? U().eatNext(x.sp) : x.kind === 'vol' ? U().volUp(x.n) : `${U().later || ''}${x.fx ? `：${effects(x.fx)}` : ''}` });
  const optCost = o => o ? [effects(o.fx), thenTxt(o).join('・'), o.add && [U().addCard(C(o.add.id).name, o.add.sp), o.add.est && KT().est(o.add.est[0], o.add.est[1]), o.add.debt && `${DEBT().name} +${o.add.debt}`, o.add.mayOwe && typeof pickKey(U(), 'mayOwe') === 'function' && U().mayOwe(o.add.mayOwe)].filter(Boolean).join('・'), (o.mood || []).map(m => U().moodChange(cast(m.who).name, m.dir)).join('、'), dmTxt(o.dm), fatTxt(o), rushTxt(o), missTxt(o), askNote(o.ask), (o.hurts || []).length && typeof U().vowTight === 'function' && U().vowTight(o.hurts.map(id => C(id).name)), o.late > 0 ? pickKey(U(), 'lateLast') || '' : o.sp && typeof pickKey(U(), 'eatNext') === 'function' ? U().eatNext(o.sp) : '', o.debt ? `${DEBT().name} +${o.debt}` : '', o.vol ? U().volUp(o.vol) : '', o.free ? U().freeCustom(o.free) : '', o.vow ? U().vow(C(o.vow).name) : '', o.broke ? U().broke : '', o.later ? U().later : ''].filter(Boolean).join('・') : '';
  const optExtra = o => o ? [o.enter && hasKey(U(), 'enterCard') && [U().enterCard(C(o.enter.id).name, o.enter.sp), o.enter.est && KT().est(o.enter.est[0], o.enter.est[1])].filter(Boolean).join('・'), o.stuck && hasKey(U(), 'stuckCustom') && U().stuckCustom(o.stuck)].filter(Boolean).join('・') : '';
  /* 選項上只留一行：圖示加數字；要用句子講的放 (i) */
  const optLine = o => fxChips(o.fx) + moodChips(o.mood) + dmChip(o.dm) + (o.sp && !(o.late > 0) ? chip(`${num(-o.sp)} SP`, 'r') : '') + (o.add || o.enter ? chip(`${ico('ch-backlog')}${(o.add || o.enter).sp} SP`, 'w') : '') + (o.broke ? txtChips([U().broke], 'r') : '') + (o.debt ? chip(`${ico('m-debt')}${num(o.debt)}`, o.debt > 0 ? 'r' : 'g') : '') + (o.fat ? chip(ico('m-energy'), 'r') : '') + txtChips(thenTxt(o), 'w') + txtChips([o.vol && U().volUp(o.vol)], 'r') + txtChips([o.free && U().freeCustom(o.free)], 'g')
    + (o.miss || o.later ? chip(`${ico('st-time')}${o.miss ? `${esc(U().broke)}${o.miss.ren ? ` ${mic('ren', 18)}${num(o.miss.ren)}` : ''}` : ''}`, 'w') : '');   /* 時鐘＝之後才會來的代價 */
  const optMore = (o, extra) => [o.add && U().addCard(C(o.add.id).name, o.add.sp), o.vow && U().vow(C(o.vow).name), missTxt(o), askNote(o.ask), (o.hurts || []).length && typeof U().vowTight === 'function' && U().vowTight(o.hurts.map(id => C(id).name)), o.late > 0 && pickKey(U(), 'lateLast'), o.add && o.add.mayOwe && typeof pickKey(U(), 'mayOwe') === 'function' && U().mayOwe(o.add.mayOwe), o.enter && hasKey(U(), 'enterCard') && U().enterCard(C(o.enter.id).name, o.enter.sp), o.stuck && hasKey(U(), 'stuckCustom') && U().stuckCustom(o.stuck), fatTxt(o), o.later && U().later].concat(extra || []).filter(Boolean).join('\n');
  /* 擋下事件的原因：卡、會議、默契、緩衝 */
  const savedBy = (why, part, hasEv) => { const T = (X().chain || {}).saved; if (!T || !why) return '';
    if (why.kind === 'buffer') { if (why.n && typeof U().bufSaved === 'function') return U().bufSaved(why.n); if (!hasEv) return T.buffer }
    const r = why.kind === 'card' ? T.card[why.id] || T.other(C(why.id).name) : why.kind === 'buffer' ? T.buffer : (T[why.kind] || {})[why.id] || T.other(why.kind === 'meet' ? meeting(why.id).name : cast(why.id).name);
    return T[part ? 'part' : 'full'](r) };
  /* 寫進合約：台詞直接點名是哪家客戶 */
  const evLines = (E, card) => (card && typeof pickKey(E, 'linesBy') === 'function' ? E.linesBy(C(card).name) : E.lines) || [];
  function dailyCard(v, it) {
    const base = {big: it.pic, pic: it.icon, who: it.who};
    if (it.kind === 'bug') { const B = X().bug, src = it.cause || {};
      return Object.assign(base, {name: B.name, lines: B.lines(C(it.card).name), cause: src.sprint && (B.cause[src.qa] || B.cause.ok)(src.sprint),
        opts: it.opts.map(o => { const bo = B.opts[o.id] || {}, re = v.sprint >= V3.last && hasKey(bo, 'reLast') ? bo.reLast : bo.re; return Object.assign({}, bo, {re, chips: optLine(o), more: optMore(o, [o.safe && B.safe(C(o.safe).name)]), cost: [optCost(o), optExtra(o), o.safe && B.safe(C(o.safe).name)].filter(Boolean).join('・')}) })}) }
    const E = events()[it.id] || {name: '突發狀況', lines: [], opts: []};
    const text = (o, i) => { const x = (E.opts || {})[CH ? o.id : i] || {}; return Object.assign({}, x, {t: (typeof x.t === 'function' ? x.t(C(o.card).name) : x.t) || `做法 ${i + 1}`, cost: optCost(o), chips: optLine(o), more: optMore(o)}) };   /* hardcode-ok 原本就有的備用字 */
    const why = it.cause && (CH ? fromText(it.cause) && U().because(it.cause.sprint, fromText(it.cause)) : causeText(it.cause));
    /* 只有一個選項：事件本身扣的就是代價，不能寫「沒有代價」 */
    return Object.assign(base, {name: E.name, lines: evLines(E, it.client), cause: [it.client && !hasKey(E, 'linesBy') && C(it.client).name, why, savedBy(it.by, true), it.eat > 0 && typeof pickKey(U(), 'eatNext') === 'function' && U().eatNext(it.eat)].filter(Boolean), opts: (it.opts || []).map((o, i) => { const own = text(o, i), r = it.opts.length === 1 && !own.cost && !own.chips ? Object.assign({}, own, {cost: effects(it.fx || {}), chips: fxChips(it.fx || {})}) : own, ex = optExtra(o); return ex ? Object.assign({}, r, {cost: [r.cost, ex].filter(Boolean).join('・')}) : r })});
  }
  /* 這次畫哪幾張：有 Huddle 事件就先只畫它們 */
  const dailyNow = v => { const all = dailyItems(v).map((it, k) => ({it, k})), hu = huddled === v.sprint ? [] : all.filter(x => x.it.huddle);
    return {list: hu.length ? hu : huddled === v.sprint ? all.filter(x => !x.it.huddle) : all, mini: hu.length > 0, rest: hu.length ? all.length - hu.length : 0} };
  const fitNow = v => { if (!v.ch || !v.scene || !v.scene.items || typeof V3.fit !== 'function') return null; const m = {}; dailyItems(v).forEach((it, k) => { if (it.pick == null && picks[k] != null) m[it.key] = picks[k] }); return Object.keys(m).length ? V3.fit(S, m) : null };
  const moodEv = it => { const e = ((window.V3 && V3.chain && V3.chain.events) || {})[it.id]; return it.kind !== 'bug' && e && e.mood ? {who: e.mood[0], lv: e.mood[1]} : null };
  const moodSteps = (rp, who) => { const M = (IMM().dm || {}).mood || {}, on = M[rp.key] || {}; return `<div class="md4"><ol aria-hidden="true">${['lo', 'mid', 'hi'].map(k => `<li class="${k}${k === rp.key ? ' on' : ''}">${esc((M[k] || {}).icon || '')}</li>`).join('')}</ol><b>${esc(String(on.label || '').replace(on.icon || '', '').trim())}</b>${(t => t ? `<p>${esc(t)}</p>` : '')(((pickKey(IMM().dm || {}, 'moodBy') || {})[who] || {})[rp.key] || on.tip)}</div>` };
  const onePick = v => { const L = dailyNow(v).list, x = L[evOf === `${v.sprint}-${L.length}` && evAt < L.length ? evAt : 0]; if (x && x.it.pick == null && picks[x.k] == null && x.it.opts.length === 1) picks[x.k] = 0 };   /* 只有一個選項：看到那件事就先選好，不用多點一下 */
  function daily(v) {
    onePick(v);
    const H = tx('huddle'), IM = IMM().meet || {}, FC = (IMM().flow || {}).cta || {}, now = dailyNow(v), cards = now.list.map(x => dailyCard(v, x.it)), left = now.list.filter(x => x.it.pick == null && picks[x.k] == null).length, fit = fitNow(v), n = cards.length;
    const at = `${v.sprint}-${n}`; if (evOf !== at || evAt >= n) { evOf = at; evAt = 0 }   /* 換一輪就從第一件看起 */
    let tipShown = false;
    const pickOf = x => x.it.pick != null ? x.it.pick : hasKey(picks, x.k) ? picks[x.k] : null;
    const one = (c, i) => { ttSeen = new Set(); const {it, k} = now.list[i], sent = it.pick != null, at = pickOf(now.list[i]), o = at != null ? c.opts[at] : null, re = sent && o && o.re, who = leadOf(c.lines, (c.who || [])[0] || 'eng'), B = moodEv(it);   /* sent＝已結束會議：這時才給主管回應 */
      const tip = !tut && sent && o && !tipShown ? dailyKbTip(it) : ''; if (tip) tipShown = true;
      const talk = `${sayLines(c.lines || [])}${re ? `<div data-testid="meet-response">${sayLines([o.re])}</div>` : ''}${tip}`;
      const ans = `<div class="meeting-cols" data-testid="meeting-cols"><div class="ans row3 slim" data-testid="ans" data-n="${sent ? 1 : c.opts.length}">${sent ? `<p class="picked">✓ ${esc(o.t)}</p>` : c.opts.map((x, j) => '<div class="opw">' + btn(`<b>${esc(x.t)}</b>${costRow(x.cost, x.chips)}`, {ui: 'say', i: j, k, testid: 'meeting-col', col: j + 1}, 'op' + (at === j ? ' sel' : '')).replace('<button', `<button aria-pressed="${at === j}"`) + (x.more ? info(x.more).replace('class="i"', 'class="i opi"').replace(/<img[^>]*>|<svg[^]*<\/svg>/, '<span aria-hidden="true">i</span>') : '') + '</div>').join('')}</div></div>`;
      const cls = `ev${sent ? ' done' : o ? ' chosen' : ''}`, keep = `data-testid="ev" data-keep="ev${k}"`;
      if (B) { const rp = rapportOf({mood: B.lv}), D = IMM().dm || {}, art = (B.lv === 'hi' ? 'sc-bond-' : 'sc-tense-') + B.who, ic = ((D.mood || {})[rp.key] || {}).icon || '';
        return `<article class="${cls} bn4" ${keep}>${has(art) ? `<img class="bimg" src="${ART}${art}.webp" alt="">` : ''}<div class="bd5">${chip(`${esc(ic)} ${esc(D.moodEv || '')}`, B.lv === 'hi' ? 'g' : 'r')}<h2>${esc(c.name)}</h2><div class="say bb">${talk}</div><div class="b54"><span class="who4">${face(B.who, 40, rp.mood)}${esc(cast(B.who).name)}</span>${moodSteps(rp, B.who)}</div>${ans}</div></article>` }
      const pic = has(c.big) ? c.big : c.pic;
      const [cz, ...more] = [].concat(c.cause || []);
      return `<article class="${cls} mg ev6" ${keep}><header class="eh6">${has(pic) ? `<img src="${ART}${pic}.webp" alt="">` : ''}<div><h2>${esc(c.name)}</h2>${cz ? `<p>${tt(cz)}${info(more.join('\n'))}</p>` : ''}</div></header>${scn4(v, who, talk)}${ans}</article>` };
    const fitMsg = fit ? txtChips([(fit.hurts || []).length && typeof U().vowTight === 'function' && U().vowTight(fit.hurts.map(id => C(id).name))], 'r') + txtChips([fit.buf > 0 && typeof U().bufSaved === 'function' && U().bufSaved(fit.buf)], 'g') : '';
    const go2 = now.mini && now.rest, cta = btn(esc(left ? H.left(left) : go2 ? H.endH : (FC.daily || H.end)), {ui: go2 ? 'huddled' : 'go', off: !left}, 'cta1');
    const h1 = `<h1 class="sr" tabindex="-1">${esc(now.mini ? cards[0].name : H.today(n))}</h1>`;
    const tabs = n > 1 ? `<div class="evnav">${h1}<div class="st5" role="group" aria-label="${esc(H.today(n))}">${now.list.map((x, i) => btn(`<i>${pickOf(x) != null ? '✓' : i + 1}</i><span class="sr">${esc(cards[i].name)}</span>`, {ui: 'evtab', k: i}, `${i === evAt ? 'c' : ''}${pickOf(x) != null ? ' p' : ''}${moodEv(x.it) ? ' bd' : ''}`).replace('<button', `<button aria-current="${i === evAt}"`)).join('')}</div></div>` : h1;
    return {html: `<section class="daily${n > 1 ? ' multi' : ''}">${tabs}<div class="evs" data-count="${n}">${cards.map(one).join('')}</div></section>`, cta, left: fitMsg};
  }
  const dailyActs = v => dailyItems(v).map((it, k) => ({it, k})).filter(({it}) => it.pick == null).map(({it, k}) => Object.assign({a: 'opt', i: it.opts[picks[k]].i}, v.scene.items ? {ev: it.key} : {}));
  /* 私訊：誰要點頭、談了沒、同不同意 */
  const freeWhy = n => n && n.free && pickKey(pickKey((X().chain || {}).dm, 'free') || {}, n.free) || '';   /* 不用談就同意的原因 */
  const needText = (c, only) => c.need.filter(n => !only || n.who === only).map(n => { const desc = [tx('role')[n.role], n.soft && U().soft].filter(Boolean).join('，'); return `<span class="nb">${only ? '' : n.who ? esc(cast(n.who).name) : '<span aria-label="還不知道是誰">？</span>'}${desc ? `<small>（${esc(desc)}）</small>` : ''}${n.aligned ? ' ' + (n.role === 'help' ? (n.ok ? (U().helpOk ? '✓ ' + esc(U().helpOk) : '✓') : esc(U().helpNo || U().disagree)) : n.ok ? '✓' : esc(U().disagree)) : ''}</span>` }).join('、');
  /* 私訊視窗裡的「談卡片」和這一輪的回覆 */
  /* k＝同一位主管第幾次這樣回；第二次起輪流用別的句子 */
  const dmReply = (x, id, k, at) => { const T0 = X().chain.dm, T = at >= V3.last && hasKey(T0, 'refuseLast') ? Object.assign({}, T0, {refuse: T0.refuseLast}) : T0, bag = x.role === 'ask' ? (x.ok ? T.askOk : T.askNo) : x.role === 'help' ? (x.ok ? T.helpOk || T.agree : T.helpNo || T.refuse) : x.role ? (x.ok ? T.agree : T.refuse) : T.wrong; const alt = x.ok && x.role && x.role !== 'help' && k > 0 && ((pickKey(T, 'alt') || {})[x.role === 'ask' ? 'askOk' : 'agree'] || {})[id]; return [alt ? alt[(k - 1) % alt.length] : (bag || {})[id], x.hint && T.hint[x.hint]].filter(Boolean).map(l => line(l).text) };

  /* 出包：一定會、還是可能（帶機率）。規則沒給就照舊 */
  const boomTxt = (o, b) => { const f = b && pickKey(U(), b.sure ? 'boomSure' : 'boomMay'); return !b ? o.risk.lv ? U().risk(o.risk.lv) : tx('news').bugTitle : typeof f === 'function' ? f(b.pct) : f || (b.sure ? tx('news').bugTitle : `${tx('news').bugTitle} ${b.pct}%`) };
  const relOptNote = (o, b) => {
    if (!o) return '';
    const riskTxt = o.risk
      ? [boomTxt(o, b), effects(o.risk.fx)].filter(Boolean).join('：')
      : '';
    const againTxt = o.again ? [U().later, effects(o.again.fx)].filter(Boolean).join('：') : '';
    return [
      effects(o.fx),
      (o.mood || []).map(m => U().moodChange(cast(m.who).name, m.dir)).join('、'),
      dmTxt(o.dm),
      o.wrap ? U().wrap(o.wrap) : '',
      againTxt,
      riskTxt
    ].filter(Boolean).join('・');
  };
  const relChips = (o, b) => { if (!o) return ''; const R = o.risk; return fxChips(o.fx) + moodChips(o.mood) + dmChip(o.dm) + txtChips([o.wrap && U().wrap(o.wrap)])
    + (o.again ? txtChips([U().later], 'w') + fxChips(o.again.fx) : '') + (R ? txtChips([boomTxt(o, b)], b ? b.sure ? 'r' : 'w' : R.lv === 'good' ? '' : 'r') + fxChips(R.fx) : '') };
  const bigTwo = L => `<div class="big2">${L.map(([t, n, cls]) => `<span><strong class="${cls}">${esc(n)}</strong>${esc(t)}</span>`).join('')}</div>`;
  /* Release 會議：逐張決定；沒談的人會擋下來，第 6 輪全部上線；無卡可上線時送出 next 進結算 */
  function release(v) {
    const s = v.scene || {items: []}, items = s.items || [], R = X().release, H = tx('huddle'), IM = IMM().meet || {}, FC = (IMM().flow || {}).cta || {}, last = s.last;
    const say = v.say || {n: 0, turn: 0}, opens = [R.open].concat(pickKey(R, 'openAlt') || []);
    const openLines = [last ? R.last : v.sprint === 1 ? R.first : say.n === 1 && pickKey(R, 'openOne') ? R.openOne : opens[say.turn % opens.length]].concat(last ? R.final.health : []).filter(Boolean), who = leadOf(openLines, 'eng');
    for (const it of items) if (!it.pick && it.opts.length === 1 && !ships[it.card]) ships[it.card] = it.opts[0];   /* 只能打回：先選好 */
    const at = it => it.pick || ships[it.card], n0 = items.filter(at).length, left = items.length - n0;
    const HT = tx('health'), riskWhy = ((v.health || {}).parts || []).filter(p => p.bad || p.id === 'debt' && p.n > 0).map(p => HT[p.id](p.n));   /* 為什麼風險高：整場只講一次 */
    const head = `<header class="hb4 rs4"><h1 tabindex="-1">${esc(H.release)}</h1>${items.length && IM.shipDone ? `<b class="cnt5">${esc(IM.shipDone(n0, items.length))}</b>` : ''}${riskWhy.length && items.some(x => x.risk) ? `<small class="rk6">${esc(riskWhy.join('・'))}</small>` : ''}</header>`;
    const wrap = b => `<section class="mg rel4">${head}${scn4(v, who, sayLines(openLines))}${b}</section>`;
    if (!items.length) {
      const planned = s.planned || [], has1 = planned.length > 0 && hasKey(R, 'noShip'), msg = has1 ? R.noShip : (R.empty || U().releaseEmpty || (((X().imm || {}).meet || {}).releaseEmpty) || U().empty);
      return {html: wrap(`<div class="pn"><p class="release-empty">${esc(line(msg).text)}</p>${has1 ? `<ul class="list row3" data-n="3">${planned.map(id => `<li class="pn2">${face((v.cards.find(c => c.id === id) || {}).from || 'eng', 32)}${cardName(id)}</li>`).join('')}</ul>` : ''}</div>`), cta: btn(esc(U().next), {ui: 'send'}, 'cta1')};
    }
    const one = (it, k) => { const ok = it.qa === 'ok' && !(it.missing || []).length && it.why !== 'against', a1 = at(it), cd = v.cards.find(c => c.id === it.card) || {need: []}, o = cd.need.find(n => n.role === 'oppose' && n.who), a = cd.need.find(n => n.role === 'ask');
      const lines = R.talk({debt: it.debt || 0, gap: it.gap || null, qa: it.qa, why: it.why, last, risk: it.risk, k, miss: it.missing || [], opp: o && {who: o.who, ok: !!o.ok, soft: !!o.soft, talked: !!o.aligned}, ask: a && a.who}).filter(Boolean);
      const P = R.pusher({ask: a && a.who}), engOpp = !!(o && o.who === 'eng' && !o.ok && !o.soft), re = a1 && (a1 === 'hold' ? R.re.hold[P] : ok ? R.re.ok[P] : engOpp && hasKey(R.re, 'riskOppose') ? R.re.riskOppose : R.re.risk);
      const tag = !it.opts.includes('ship') ? chip(esc(IM.noPass || ''), 'r') : it.risk ? chip(esc(U().risk(it.risk, it.hit && met(it.hit))), it.risk === 'bad' ? 'r' : it.risk === 'ok' ? 'w' : 'g') : '';
      const mf = id => id === 'eng' ? (ok ? 'qa-pass' : 'qa-block') : ok ? 'hi' : mad(id), qs = l => { const x = line(l); return `<div class="qs">${face(x.who, 32, x.who === 'eng' && !has('eng-qa-pass') ? (ok ? 'hi' : 'lo') : mf(x.who))}<p>${esc(x.text)}</p></div>` };
      return `<article class="ev pn rc rel-card${a1 ? ' done' : ''}" data-testid="ev"><div class="hh"><h2>${esc(C(it.card).name)}</h2>${tag}</div><div class="say" aria-live="polite">${lines.map(qs).join('')}${re ? qs(re) : ''}</div>
        <div class="pair bt" data-testid="ev-pair" data-opts="${it.opts.length}" role="group" aria-label="${esc(C(it.card).name)}">${it.opts.map(how => { const io = it.optInfo && it.optInfo[how], back = how === 'hold' && (it.missing || []).length > 0;   /* 沒談好的只剩打回，不叫「延後」 */
          return btn(`<b>${esc(back ? pickKey(R.opts, 'back') || tx('outcome').rejected : R.opts[how])}</b>${costRow(relOptNote(io, how === 'ship' && it.boom), relChips(io, how === 'ship' && it.boom))}`, {ui: 'ship', k: it.card, i: how}, 'rel-opt' + (a1 === how ? ' sel' : '')).replace('<button', `<button aria-pressed="${a1 === how}"`) }).join('')}</div></article>` };
    return {html: wrap(`<div class="evs row2" data-count="${items.length}" data-n="${items.length}">${items.map(one).join('')}</div>`), cta: btn(esc(left ? (IM.shipLeft ? IM.shipLeft(left) : H.left(left)) : (FC.release || H.send)), {ui: 'send', off: !left}, 'cta1')};
  }


  const got = (v, id) => (v.cards.find(c => c.id === id) || {}).truth;
  const sized = c => c && c.was ? esc(KT().was(c.was[0], c.was[1], c.sp)) : '';
  const MPIC = {user: 'd-research', data: 'd-data', legal: 'd-legal', spike: 'd-eng', pbr: 'm-spec', sync: 'd-exec'};
  const meetWhy = m => m.can ? '' : m.id === 'spike' && m.why === 'cap' ? U().spikeCap(m.eats, window.V3D.cap.min) : WHY(m.why);   /* 這場會現在不能開的原因 */
  /* 開會：六張會議卡 → 挑一張卡 → 看結果 */
  function prep(v) {
    const IP = IMM().prep || {}, IDM = IMM().dm || {}, m0 = meet || (held && held.id), M = m0 ? meeting(m0) : null, L = M ? M.lines || [] : [], who = leadOf(L.filter(l => line(l).who !== 'pm'), 'eng');
    if (meet) {   /* 必修 4：這個會查得到的排前面，查不到的灰掉並寫要用哪個會 */
      const mi = v.meets.find(x => x.id === meet) || {}, no = c => meet !== 'pbr' && c.gapk && c.gapk !== meet;
      const list = v.cards.filter(c => c.st === 'open' && c.kind !== 'debt' && (meet === 'pbr' ? !c.was && !c.redo && !c.wrap : c.gap)).sort((a, b) => (b.id === meetCard) - (a.id === meetCard) || ((meet === 'pbr') ? !!b.lock - !!a.lock : no(a) - no(b))), pre = list.find(c => c.id === meetCard && !no(c));
      const chk = c => { const f = c.spCheck && pickKey(U(), 'spCheck'); return typeof f === 'function' ? `<em class="chk6">${esc(f(c.spCheck))}</em>` : '' };
      const row = c => { const sub = no(c) ? (typeof pickKey(IP, 'needMeet') === 'function' ? pickKey(IP, 'needMeet')(meeting(c.gapk).name) : gapt(c).where) : meet === 'pbr' ? (c.lock ? U().lock : c.est ? `${c.est[0]}–${c.est[1]} SP` : `${c.sp} SP`) : C(c.id).gap;
        const inner = `${face(c.from, 48)}<span><b>${esc(C(c.id).name)}</b><small${no(c) ? ' class="pick-need"' : ''}>${esc(sub)}${no(c) || meet === 'pbr' ? '' : chk(c)}</small></span><i aria-hidden="true">›</i>`;
        return no(c) ? `<button type="button" class="pk4 pick-no" disabled aria-disabled="true" data-testid="pick-no" data-for="${esc(c.id)}">${inner}</button>` : btn(inner, {a: 'meet', id: meet, card: c.id}, 'pk4' + (c === pre ? ' sel' : '')).replace('<button', c === pre ? '<button aria-current="true"' : '<button') };
      const note1 = [mi.risk && U().tiredRisk, mi.deep && IP.deepTag].filter(Boolean);
      return {meet: true, title: M.name, bg: 'sc-huddle-ask', html: `<section class="mg sp4">${scn4(v, who, sayLines(L.filter(l => line(l).who === who)))}<div class="pickcard pl4" data-testid="pick-card" role="group" aria-label="${esc(IP.pickTitle ? IP.pickTitle(M.name) : M.name)}"><header><img src="${ART}${MPIC[meet]}.webp" alt=""><div><h1 tabindex="-1">${esc(M.name)}</h1><p>${esc(IP.pickSub || '')}</p></div>${btn(esc(IP.other || IP.pickCancel || ''), {ui: 'nomeet'}, 'bk4')}</header>${txtChips(note1, mi.risk ? 'r' : 'g')}<div class="ls5" data-keep="ls5">${list.map(row).join('')}</div></div></section>`, cta: pre ? btn(`${esc(M.name)} →`, {a: 'meet', id: meet, card: pre.id}, 'cta1') : `<button type="button" class="cta1" disabled>${esc(IP.pickSub || '')}</button>`};
    }
    if (held && huddle && M) {
      const nt = (tag, name, text, cls) => `<article class="nt4${cls || ''}" role="status">${ico('sl-pin').replace('class="ic"', 'class="pn4"')}<small>${esc(tag)}</small><p>${esc(text)}</p>${name ? `<footer>${ico('ch-backlog')}${esc(name)}</footer>` : ''}</article>`;
      const alsoFn = pickKey(IP, 'alsoFound'), res = [];
      if (held.miss) res.push(`<article class="pn ms4" role="status">${ico('st-warn')}<div><b>${esc(C(held.miss).name)}</b><p>${esc(held.tired ? line(X().missTired).text : line(X().miss || '').text)}</p></div></article>`);
      else if (held.unlock) res.push(nt(IP.foundTitle || '', C(held.unlock).name, `${U().unlocked(C(held.unlock).name)}${sized(v.cards.find(c => c.id === held.unlock)) ? ' ' + sized(v.cards.find(c => c.id === held.unlock)) : ''}`));
      else if (got(v, held.card)) res.push(nt(IP.foundTitle || '', C(held.card).name, truth(got(v, held.card)).find + (held.deep ? ' ' + line(X().deep(C(held.card).name)).text : '')));
      else if (held.id === 'sync' && IP.doneSync) res.push(`<article class="pn ms4 ok" role="status">${ico('st-done')}<div><p>${esc(IP.doneSync(M.name))}</p></div></article>`);
      if (held.extra && typeof alsoFn === 'function' && got(v, held.extra)) res.push(nt(alsoFn(C(held.extra).name), '', truth(got(v, held.extra)).find).replace('role="status"', 'role="status" data-testid="also-found"'));   /* 順帶查到別張卡：寫是哪張、查到什麼 */
      const kept = !held.miss && got(v, held.card) && IP.kept ? `<p class="kp4">${ico('sl-saved')}${esc(IP.kept)}</p>` : '';
      return {meet: true, title: M.name, bg: 'sc-huddle-ask', html: `<section class="mg rs1"><header class="hb4"><img src="${ART}${MPIC[held.id]}.webp" alt=""><div><h1 tabindex="-1">${esc(M.name)}</h1>${held.card ? `<p>${esc(C(held.card).name)}</p>` : ''}</div></header>${scn4(v, who, sayLines(L))}<div class="fd4">${res.join('')}${kept}</div></section>`, cta: btn(esc(tx('leave')), {ui: 'leave'}, 'cta1')};
    }
    const ord = {user: 0, data: 1, legal: 2, spike: 3, pbr: 4, sync: 5};
    const enTag = bad => { const t = bad ? U().riskShort : IP.costEnergy || ''; return chip(`${ico('m-energy')}${bad ? '<b aria-hidden="true">!</b>' : ''}<span class="sr">${esc(t)}</span>`, 'en' + (bad ? ' r' : '')).replace('<span', `<span title="${esc(t)}"`) };
    const mCard = m => {
      const M2 = meeting(m.id), why = meetWhy(m);
      const tired1 = m.cost != null ? m.cost > 0 : m.id !== 'spike', n = pickKey(m, 'waiting');
      const tags = txtChips([m.can && m.eats && IP.costSp && IP.costSp(m.eats)], 'r') + (m.risk || (tired1 && m.can) ? enTag(m.risk) : '');   /* 電池＝耗體力；紅底加驚嘆號＝累到可能問不出結果 */
      return btn(`<span class="pic"><img src="${ART}${MPIC[m.id]}.webp" alt=""></span><span class="tx3"><b>${esc(M2.name)}</b><span class="mu">${esc(m.can ? pickKey(M2, 'short') || '' : '')}${why ? `<em class="${m.can ? 'rd' : ''}">${esc(why)}</em>` : ''}</span></span>${m.can && n && typeof IP.waiting === 'function' ? `<span class="cnt" title="${esc(IP.waiting(n))}"><span aria-hidden="true">${n}</span><span class="sr">${esc(IP.waiting(n))}</span></span>` : ''}<span class="cst">${tags}</span>`, !m.can ? {off: false} : m.id === 'sync' ? {a: 'meet', id: m.id} : {ui: 'meet', id: m.id}, 'm3').replace('<button', `<button title="${esc(M2.hint)}"`) };
    const L6 = v.meets.slice().sort((a, b) => (ord[a.id] ?? 9) - (ord[b.id] ?? 9));
    return {cls: 'wk-prep', html: `<div class="pt"><h1 tabindex="-1">${esc(IP.short || IP.title || '')}</h1><span class="${lastLine(v) ? 'wn' : 'mu'}">${esc(lastLine(v) || IP.onceHint || '')}</span></div><div class="ans m3s" data-testid="ans">${L6.map(mCard).join('')}</div>`};
  }

  /* Planning：收合時只有來源頭像、名稱、SP、狀態；其餘點開看 */
  /* 回準備階段開 Refinement：先講清楚代價，再按一次 */
  /* 必修 3：進排卡後這輪就不能私訊。還有私訊次數、又有卡要人點頭還沒談好，進去前先提醒（文字沒有就不提醒） */
  const lockWarn = v => !tut && v && v.ch && v.phase === 'plan' && v.unready ? v.unready.cards : [];   /* 排進去、還沒談好的卡 */
  const prepNow = (v, c) => !c.lock && c.sp <= v.cap.room;
  /* 沒談過：會打回；談了沒同意：可以硬上。兩種分開講 */
  const unsaid = L => { const no = L.filter(x => x.blocked), ref = L.filter(x => !x.blocked), f = pickKey(U(), 'unagreed'); return [no.length && [U().unready(no.length), no], ref.length && [typeof f === 'function' ? f(ref.length) : `${U().disagree} ${ref.length}`, ref]].filter(Boolean) };
  const lockWarnBox = v => { const L = lockWarn(v); return L.length ? `<div class="prep-warn" role="status" data-testid="prep-warn"><div>${unsaid(L).map(([t, M], i) => `<p>${i ? '' : ico('st-info')}${esc(t)}</p><small>${M.map(x => esc(`${C(x.id).name}（${x.who.map(w => cast(w).name).join('、')}）`)).join('<br>')}</small>`).join('')}</div>${btn(esc((IMM().dm || {}).cancel || ''), {ui: 'prep-cancel', testid: 'prep-cancel'}, 'ghost sm')}</div>` : '' };
  const BK = () => IMM().flow || {};
  const backLbl = v => typeof pickKey(BK(), 'back') === 'function' ? pickKey(BK(), 'back')(meeting('pbr').name) : ((pickKey(BK(), 'steps') || {}).prep || '');
  const back = v => !v.ch && v.met.includes('pbr') ? `<p class="hint">${esc(typeof U().metDone === 'function' ? U().metDone(meeting('pbr').name) : WHY('met'))}</p>` : backAsk ? `<div class="back" role="group" data-testid="back-warn" aria-label="${esc(backLbl(v))}">${(w => w ? `<p>${esc(w)}</p>` : '')(pickKey(BK(), 'backWarn'))}${btn(esc(pickKey(BK(), 'backGo') || ''), {a: 'back', testid: 'back-go'})}${btn(esc((IMM().dm || {}).cancel || ''), {ui: 'noback'}, 'ghost')}</div>` : btn(esc(backLbl(v)), {ui: 'back', testid: 'back-prep'}, v.ch ? 'ghost sm' : '');   /* 必修 3：文字鍵 imm.flow.back／backWarn／backGo，沒有就用原本的字 */
  const names = ids => ids.map(id => esc(cast(id).name)).join('、');
  const gainOf = c => { const good = Object.entries(c.fx || {}).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])[0], later = Object.entries(c.tax || {}).filter(x => x[1] > 0)[0]; return c.free ? freeText('card', c.free) : good ? `${met(good[0])} +${good[1]}` : later ? `每輪 ${met(later[0])} +${later[1]}` : '' };
  /* 技術債＝灰色鎖住的 ticket，占著 Sprint 容量；還得掉的才有按鈕 */
  const lockIc = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"/></svg>';
  const DIM = {client: 'user', data: 'data', legal: 'legal', tech: 'spike'};
  const impactVal = c => { if (c.kind === 'debt') return (c.pays || 1) * 3; const fx = Object.values(c.fx || {}).reduce((a, n) => a + (n > 0 ? n : 0), 0), tx0 = Object.values(c.tax || {}).reduce((a, n) => a + (n > 0 ? n : 0), 0); return fx + tx0 * 2 + (c.free || 0) * 3 };
  const planGapCell = c => { const IP = IMM().plan || {}, DR = IP.drawer || {};
    if (c.kind === 'debt') return `<span class="tag good">${esc(DEBT().name)}</span>`;
    if (c.lock) return `<span class="tag danger">${esc(U().lock)}</span>`;
    if (c.gap && GAPI[c.gapt]) return gapTag(c);
    if (c.truth) { const NS = (IMM().saved || {}).noteState || {}; return c.bad ? `<span class="tag warn" data-testid="found-bad">${esc(pickKey(NS, 'foundBad') || NS.found || U().clues.found)}</span>` : `<span class="tag good">${esc(NS.found || U().clues.found)}</span>` }   /* 查到的是壞消息，不再用綠色 */
    return `<span class="tag">${esc(DR.notGap || '')}</span>` };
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
  /* Backlog 的狀態：純文字，不像按鈕 */
  const roStatus = c => { const PS = (IMM().plan || {}).status || {}; return c.st === 'in' ? PS.in || cardStatusText(c) : c.st === 'open' && c.lock ? PS.lock || cardStatusText(c) : c.st === 'open' ? PS.open || cardStatusText(c) : c.st === 'stopped' ? PS.stopped || cardStatusText(c) : cardStatusText(c) };
  /* 排不進去的原因和出路（B12 第 8 項）：有專屬句子就用，沒有退回現有的短句 */
  const whyNot = (v, c) => { if (c.st !== 'open') return ''; const IP = IMM().plan || {}, W = pickKey(IP, 'whyNot') || {}, PS = IP.status || {}, cant = pickKey(IP, 'cantFit') || WHY('cap');
    if (c.lock) return typeof W.lock === 'function' ? W.lock() : W.lock || PS.lock || U().lock;
    if (c.sp > v.cap.left) return c.promise && c.promise.st === 'open' ? (typeof W.promise === 'function' ? W.promise(v.cap.left, c.sp) : cant) : typeof W.room === 'function' ? W.room(v.cap.left, c.sp) : cant;
    return '' };
  /* 還沒查的卡：卡面只寫「≈+5」，範圍點開卡片才看；查過的寫真的數字 */
  const span = r => r[0] === r[1] ? num(r[0]) : r.map(n => n ? num(n) : '0').join('～');
  const rangeOf = (c, k) => c.gap && c.st !== 'done' && c.fxRange && c.fxRange[k] || null;
  const fxText = c => c.gap && c.st !== 'done' && c.fxRange ? Object.entries(c.fxRange).filter(([, r]) => r[0] || r[1]).map(([k, r]) => `${met(k)} ${span(r)}`).join('、') : effects(c.fx);
  /* B17 第 5 項：最壞的那一項。沒查過看所有真相的下限，查過看實際數字 */
  const topLoss = c => { if (c.st === 'done') return ''; const x = Object.entries(c.fx || {}).concat(Object.keys(c.fxRange || {}).filter(k => rangeOf(c, k)).map(k => [k, rangeOf(c, k)[0]])).filter(x => x[1] < 0).sort((a, b) => a[1] - b[1])[0]; return x ? `<span class="gn ls" data-testid="worst" title="${esc(`${met(x[0])} ${num(x[1])}`)}">${mic(x[0], 20)}${num(x[1])}</span>` : '' };
  const topGain = c => { const g = o => Object.entries(o || {}).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])[0], a = g(c.fx), b = g(c.tax), x = a || b; return x ? `<span class="gn" title="${esc(gainOf(c))}">${mic(x[0], 20)}${a && rangeOf(c, x[0]) && rangeOf(c, x[0])[0] !== rangeOf(c, x[0])[1] ? '≈' : ''}+${x[1]}</span>` : c.free ? `<span class="gn" title="${esc(gainOf(c))}">+${c.free} SP</span>` : '' };
  const gapIc = c => c.gap && GAPI[c.gapt] ? `<span class="gp" title="${esc(gapt(c).name)}"><img src="${ART}${GAPI[c.gapt]}.webp" alt="${esc(gapt(c).name)}"></span>` : '';
  const gapTx = c => c.gap && GAPI[c.gapt] ? gapBtn(c, `${ico(GAPI[c.gapt])}${esc(gapt(c).name)}`, 'gx') : '';
  const needOpen = (v, c) => v.aligns.on ? (c.need || []).filter(n => !(v.ch ? n.ok : n.aligned || tutAsk.some(x => x.card === c.id && x.who === n.who))) : [];
  const softTip = n => { const f = pickKey(U(), 'softTip'); return typeof f === 'function' ? f(cast(n.who).name) : `${cast(n.who).name}：${U().soft}` };
  const softOf = (v, c) => c.kind === 'debt' || ['done', 'gone'].includes(c.st) ? [] : needOpen(v, c).filter(n => n.soft && n.role === 'oppose' && n.who && !n.aligned);   /* 沒談過，上線後會扣他默契 */
  const mgrIc = (v, c, nm) => { const IP = IMM().plan || {}; return needOpen(v, c).filter(n => !n.soft).map(n => { const t = n.who ? (IP.unalignedTip ? IP.unalignedTip(cast(n.who).name) : cast(n.who).name) : '?'; const ic = `<span class="mg1" title="${esc(t)}">${n.who ? face(n.who, 24) : '<b>?</b>'}</span>`; return nm ? `<span class="mgn">${ic}<span class="gx">${esc(n.who ? cast(n.who).name : tx('role')[n.role] || '')}</span></span>` : ic }).join('') + softOf(v, c).map(n => `<span class="mg1 sf" data-testid="soft-need" data-who="${n.who}" title="${esc(softTip(n))}">${face(n.who, 24)}<span class="sr">${esc(softTip(n))}</span></span>`).join('') };
  /* 只講例外：承諾、收尾、新進、快到期 */
  const exChips = c => { const p = c.promise && promiseText(c.promise), bad = p && (c.promise.st === 'broken' || (c.promise.st === 'freed' && c.promise.why === 'over'));
    return (p ? chip(esc(p), bad ? 'r' : c.promise.st === 'kept' ? 'g' : 'w') : '') + (c.due && !(c.promise && c.promise.st === 'open') ? chip(ico('st-time') + esc(KT().due), 'w') : '') + (c.wrap && typeof U().wrap === 'function' ? chip(esc(U().wrap(c.wrap))).replace('<span', '<span data-testid="wrap-tag"') : '') + (c.isNew ? chip(esc(U().isNew), 'a') : '') };
  const archTag = c => c.arch > 0 && !c.wrap && typeof pickKey(U(), 'archTax') === 'function' ? `<span class="ax">${esc(U().archTax(c.arch))}</span>` : '';
  const archInfo = c => { const T = (window.V3D.chain || {}).archTax; return c.arch > 0 && !c.wrap && T && typeof pickKey(U(), 'archTip') === 'function' ? `・${archTag(c)}${info(U().archTip(T.at, T.sp))}` : '' };
  const rqFace = c => c.kind === 'debt' ? `<img class="face dbt" src="${ART}m-debt.webp" alt="">` : face(c.from, 40);
  /* 需求卡：全遊戲只有這一種。right＝右格，只放一樣東西 */
  /* 名稱是展開詳情的按鈕；點卡片空白處也會展開（data-tk） */
  const tkName = (c, isOpen) => `<button type="button" class="tkb" data-ui="ticket" data-id="${c.id}" aria-expanded="${isOpen}"><b>${esc(C(c.id).name)}</b></button>`;
  function reqCard(v, c, right, cls) {
    const isOpen = open.has('tk-' + c.id), ex = exChips(c);
    return `<article class="card rq ${c.st}${c.lock ? ' locked' : ''}${c.kind === 'debt' ? ' debt' : ''}${cls ? ' ' + cls : ''}${isOpen ? ' expanded' : ''}"><div class="tk" data-tk="${c.id}" data-id="${c.id}" data-testid="plan-item">${rqFace(c)}<span class="rq-b">${tkName(c, isOpen)}<span class="mm"><span>${c.sp} SP</span>${archTag(c)}${topGain(c)}${topLoss(c)}${gapTx(c)}${mgrIc(v, c, true)}</span>${ex ? `<span class="ex">${ex}</span>` : ''}</span></div><div class="rq-r">${right}</div>${isOpen ? ticketDetail(v, c) : ''}</article>`;
  }
  const st1 = (t, tip, off) => `<span class="st1 wn"${off ? '' : ' data-testid="put-why"'} title="${esc(tip || t)}">${esc(t)}</span>`;
  const needSp = (c, room) => { const f = ((IMM().plan || {}).short || {}).need; return f ? f(c.sp - room) : (IMM().plan || {}).cantFit || '' };
  function planActionBtn(v, c, ro) {
    const IP = IMM().plan || {};
    if (ro || (c.st !== 'open' && c.st !== 'in')) return `<span class="ro-st" data-testid="ro-status">${esc(roStatus(c))}</span>`;
    if (c.st === 'in') return btn(esc(IP.out ? IP.out(c.sp) : U().out), {a: 'out', card: c.id}, 'act out');
    if (c.lock) return st1((IP.status || {}).lock || U().lock, whyNot(v, c), true);
    if (c.sp > v.cap.left) return st1(needSp(c, v.cap.left), whyNot(v, c));
    return btn(esc(c.kind === 'debt' ? U().payDebt(c.sp) : IP.put ? IP.put(c.sp) : U().put), {a: 'put', card: c.id}, 'act');
  }
  function ticketDetail(v, c) {
    const K = C(c.id), IP = IMM().plan || {}, DR = IP.drawer || {}, DF = DR.fields || {};
    const row = (t, x) => x ? `<dt>${t}</dt><dd>${x}</dd>` : '';
    if (c.kind === 'debt') return `<div class="tk-detail" data-testid="ticket-detail"><dl class="dt">${row(esc(DF.debt || DEBT().name), esc(`${c.pays || c.sp} SP`))}</dl></div>`;
    const fxLines = [fxText(c), effects(c.tax), c.free ? freeText('card', c.free) : '', goalNote(c.goal)].filter(Boolean).map((t, i) => esc(t) + (!i && Object.keys(c.fxRange || {}).some(k => rangeOf(c, k) && c.fxRange[k][0] !== c.fxRange[k][1]) ? info(pickKey(U(), 'rangeTip')) : '')).join('<br>');
    const size = `${c.sp} SP` + (c.was ? `・${esc(KT().was(c.was[0], c.was[1], c.sp))}` : c.est ? `・${esc(KT().est(c.est[0], c.est[1]))}` : '') + (c.spCheck && typeof pickKey(U(), 'spCheck') === 'function' ? `・${esc(U().spCheck(c.spCheck))}` : '');
    const lv = c.risk && c.risk.legal, riskT = lv ? U().risk(({low: 'good', mid: 'ok', high: 'bad'})[lv] || 'ok') : typeof c.risk === 'string' ? U().risk(c.risk) : '';
    const alignHtml = !v.aligns.on || !c.need || !c.need.length ? '' : c.need.map(n => { const ok = v.ch ? !!n.ok : !!n.aligned, nm = n.who ? cast(n.who).name : '?', role = n.role && tx('role')[n.role];
      return `<span class="dr-al">${n.who ? face(n.who, 24, ok ? 'hi' : 'neutral') : ''}<b>${esc(nm)}</b>${role ? `<small>${esc(role)}</small>` : ''}${chip(esc(ok ? DR.okTag || '✓' : DR.waitTag || ''), ok ? 'g' : n.soft ? '' : 'w')}</span>` }).join('') + [...new Set(c.need.map(freeWhy).concat(softOf(v, c).map(softTip)).filter(Boolean))].map(t => `<small class="fw">${esc(t)}</small>`).join('');
    const t0 = v.ch && v.phase === 'prep' && c.st === 'open' && (c.need || []).find(n => n.who && !n.ok), notes = txtChips([c.skips > 1 && KT().skips(c.skips), c.redo && U().redo, c.oneway && U().oneway]);
    return `<div class="tk-detail" data-testid="ticket-detail"><dl class="dt">${row(esc(DF.what || ''), tt(K.one) + (c.truth ? `<br>${tt(truth(c.truth).find)}` : ''))}${row(esc(DF.from || U().from), `${esc(cast(c.from).name)}${K.who ? `｜${esc(DF.who || U().who)}：${tt(K.who)}` : ''}`)}${row(esc((IP.cols || {}).impact || ''), fxLines)}${row(esc(DF.tech || U().field.tech), size + archInfo(c))}${row(esc(DF.legal || U().field.legal), esc(riskT))}${row(esc(DF.debt || DEBT().name), c.debt || c.mayOwe ? esc([c.debt && `+${c.debt}`, c.mayOwe && typeof pickKey(U(), 'mayOwe') === 'function' && U().mayOwe(c.mayOwe), c.debtCut && DEBT().cut].filter(Boolean).join('・')) : '')}${row(esc(DF.need || tx('align').need), alignHtml)}</dl>${notes ? `<div class="tk-notes">${notes}</div>` : ''}${(c.links || []).length ? `<ul class="links">${linkText(c)}</ul>` : ''}${t0 ? btn(`${ico('mail')}<span>${esc(DR.goDm || '')}</span>`, {ui: 'dm', id: t0.who}, 'act dr-go') : ''}</div>`;
  }
  /* 還不能還的債：只在清單裡列出來 */
  const lockedDebts = v => v.debt.list.filter(x => !v.cards.some(k => k.id === 'D-' + x.src));
  const lockedDebtHtml = v => lockedDebts(v).map(x => `<article class="card rq debt locked"><div class="tk"><img class="face dbt" src="${ART}m-debt.webp" alt=""><span class="rq-b"><b>${esc(debtTitle(x.src))}</b><span class="mm"><span>${x.n} SP</span></span></span></div><div class="rq-r">${lockIc}</div>${x.src === 'prompt' ? `<p class="rq-x mu">${esc(U().debtBlock(C('B10').name))}</p>` : ''}</article>`).join('');
  /* 看全部效果，不只卡面那一項；沒查過的看範圍上限 */
  const canUp = (c, k) => c.kind !== 'debt' && ((c.fx || {})[k] > 0 || (c.tax || {})[k] > 0 || (rangeOf(c, k) || [0, 0])[1] > 0);
  const FILTERS = [['all', '全部', () => true], ['fit', '排得進去', (c, v) => c.st === 'open' && !c.lock && c.sp <= v.cap.left], ['gap', '還有缺口', c => c.gap], ['lock', '要先 Refinement', c => !!c.lock]];
  FILTERS.push(['ren', '能加續約', c => canUp(c, 'ren')], ['gm', '能加毛利', c => canUp(c, 'gm')], ['story', '算上線的 Story', c => c.kind !== 'debt' && c.goal === 'launch']);   // hardcode-ok：B19 規格指定的選項名稱
  const pick = (name, val, cards, v) => `<label class="flt"><span class="sr">篩選</span><select data-ui="${name}">${FILTERS.map(([id, t, ok]) => `<option value="${id}"${id === val ? ' selected' : ''}>${t}（${cards.filter(c => ok(c, v)).length}）</option>`).join('')}</select></label>`;   // hardcode-ok：原本就有的字，改成給讀屏用
  const shownBy = (val, v, cards) => cards.filter(c => FILTERS.find(f => f[0] === val)[2](c, v));
  /* Backlog 清單：電腦攤成表格，手機同一份資料排成需求卡 */
  function planListView(v, cards, debtItems) {
    const IP = IMM().plan || {}, CL = IP.cols || {}, BC = IP.boardCols || {}, no = c => c.st === 'open' && (!!c.lock || c.sp > v.cap.room);
    const shown = shownBy(flt, v, cards).sort((a, b) => no(a) - no(b) || !!b.wrap - !!a.wrap).concat(flt === 'all' ? debtItems : []);
    const cell = (c, t) => `<span class="${c}">${t || '<span class="mu" aria-hidden="true">—</span>'}</span>`;
    const row = c => { const isOpen = open.has('tk-' + c.id), ex = exChips(c); return `<article class="card tr1 ${c.st}${c.lock ? ' locked' : ''}${c.kind === 'debt' ? ' debt' : ''}"><div class="tk" data-tk="${c.id}" data-id="${c.id}" data-testid="plan-item"><span class="nm">${rqFace(c)}<span>${tkName(c, isOpen)}${ex ? `<span class="ex">${ex}</span>` : ''}</span></span>${cell('c-imp', topGain(c) + topLoss(c))}${cell('c-sp', `${c.sp} SP`)}${cell('c-gap', c.gap && GAPI[c.gapt] ? gapBtn(c, `${gapIc(c)}<span class="gt" aria-hidden="true">${esc(gapt(c).name)}</span>`, 'gc') : '')}${cell('c-mg', mgrIc(v, c))}<span class="c-st"><span class="ro-st" data-testid="ro-status">${esc(roStatus(c))}</span></span></div>${isOpen ? ticketDetail(v, c) : ''}</article>` };
    return `<div class="tbl1"><div class="tr1 h" aria-hidden="true"><div class="tk"><span class="nm">${esc(CL.idea || '')}</span><span class="c-imp">${esc(CL.impact || '')}</span><span class="c-sp">${esc(CL.effort || '')}</span><span class="c-gap">${esc(CL.gap || '')}</span><span class="c-mg">${esc(CL.align || '')}</span><span class="c-st">${esc(CL.status || CL.action || '')}</span></div></div>${shown.map(row).join('') || `<p class="hint">${esc(BC.empty || '')}</p>`}${flt === 'all' ? lockedDebtHtml(v) : ''}</div>`;
  }
  function planBoardView(v, cards, debts) {
    const IP = IMM().plan || {}, BC = IP.boardCols || {}, PS = IP.short || {}, all = cards.concat(debts), left = v.cap.left;
    const no = c => c.st === 'open' && !c.promise && (!!c.lock || c.sp > v.cap.room);   /* 這一輪怎麼排都排不了：要先 Refinement，或比整輪點數還大。答應過的卡不收起來 */
    const todo = all.filter(c => c.st === 'open' && !no(c)).sort((a, b) => (a.sp > left || !!a.lock) - (b.sp > left || !!b.lock)), blocked = all.filter(no), ins = all.filter(c => c.st === 'in'), dl = lockedDebts(v);
    const nB = blocked.length + dl.length, bOpen = open.has('plan-blocked');
    const right = c => c.lock ? planActionBtn(v, c) : st1(needSp(c, v.cap.room), whyNot(v, c));
    const blk = nB ? `<details class="plan-blocked" data-id="plan-blocked" data-testid="plan-blocked"${bOpen ? ' open' : ''}><summary class="fold"><span>${lockIc}${esc(BC.blocked || U().lock)}<b>${nB}</b></span><span><span class="t-open">${esc(BC.blockedOpen || '')} ▾</span><span class="t-close">${esc(BC.blockedClose || '')} ▴</span></span></summary><div class="blk">${blocked.map(c => reqCard(v, c, right(c), 'no')).join('')}${lockedDebtHtml(v)}</div></details>` : '';
    const legend = pickKey(IP, 'alignLegend');
    return `<section class="col sprint" data-testid="bcol-sprint"><header><h2>${esc(BC.sprint || '')}</h2><b>${ins.length}</b></header>${ins.map(c => reqCard(v, c, planActionBtn(v, c))).join('')}<div class="ph">${left > 0 && PS.free ? esc(PS.free(left)) : `${v.cap.used}／${v.cap.room} SP`}</div></section><section class="col pool" data-testid="bcol-todo"><header><h2>${esc(BC.backlog || U().backlog)}</h2><b>${todo.length}</b>${info(legend, tx('tips').cap, tx('tips').oneway)}</header>${todo.map(c => reqCard(v, c, planActionBtn(v, c))).join('') || `<p class="hint">${esc(BC.empty || '')}</p>`}${blk}<div class="plan-back">${back(v)}</div></section>`;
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
    const selC = matCard && v.cards.find(c => c.id === matCard), cantFitTxt = pickKey(IP, 'cantFit') || WHY('cap');
    const selNoFit = selC && (!ro || v.phase === 'prep') && selC.st === 'open' && !selC.lock && selC.sp > v.cap.room ? `<span class="tag warn">${esc(cantFitTxt)}</span>` : '';
    const det = selC ? `<div class="mat-detail"><div class="mat-head">${selC.kind === 'debt' ? lockIc : face(selC.from, 30)}<b>${esc(C(selC.id).name)}</b><span class="tag accent">${selC.sp} SP</span>${selNoFit}${planGapCell(selC)}<div class="mat-acts">${planActionBtn(v, selC, ro)}${btn(`<span aria-hidden="true">✕</span><span class="sr">${esc(DR.close || '')}</span>`, {ui: 'mat-close'}, 'cx5')}</div></div>${!ro && !v.ch ? alignRow(v, selC) : ''}${ticketDetail(v, selC)}</div>` : '';
    return `${det}<div class="jpd-matrix-wrap"><div class="jpd-matrix" data-testid="plan-matrix" style="height:${totalH}px;--mid-y:${topH}px"><span class="mquad tl">${esc(Q.tl || '')}</span><span class="mquad tr">${esc(Q.tr || '')}</span><span class="mquad bl">${esc(Q.bl || '')}</span><span class="mquad br">${esc(Q.br || '')}</span>${bubbles}</div></div>`;
  }
  function plan(v, opt) {
    const ro = !!(opt && opt.readonly) || v.phase !== 'plan', IP = IMM().plan || {}, VW = IP.views || {};
    const cards = v.cards.filter(c => c.kind !== 'debt' && (c.st === 'open' || c.st === 'in')), debtItems = v.cards.filter(c => c.kind === 'debt'), archived = v.cards.filter(c => c.kind !== 'debt' && c.st !== 'open' && c.st !== 'in');
    if (v.rl) step = 0;
    if (!ro) {
      const ins = v.cards.filter(c => c.st === 'in'), can = ins.filter(c => c.canBet !== false), bc = can.some(c => c.id === betCard) ? betCard : v.bet ? v.bet.card : can[0] && can[0].id;
      const bet = v.rl || !can.length ? '' : `<div class="p-bet pn" data-testid="plan-bet"><h2>${esc(tx('hist').bet)}${info(U().betHint)}</h2><div class="chips" role="group">${can.map(c => btn(esc(C(c.id).name), {ui: 'betcard', id: c.id}, 'act' + (c.id === bc ? '' : ' out'))).join('')}</div><p class="hint">${esc(U().stopCost(((X().stopAsk || {}).costs || [])[0]))}</p><div class="row3" data-n="3">${[0, 1, 2].map(i => btn(`<b>${esc(stopText(bc, i))}</b>`, {a: 'bet', card: bc, stop: i}, 'op' + (v.bet && v.bet.card === bc && v.bet.stop === i ? ' sel' : ''))).join('')}</div></div>`;
      return `<section class="plan board" data-testid="plan" data-step="${step}"><h1 class="sr" tabindex="-1">${esc(U().sprint(v.sprint))}・${esc(((IMM().flow || {}).steps || {}).plan || chanName('main', v))}</h1>${lastLine(v) ? `<p class="ln1">${esc(lastLine(v))}</p>` : ''}<div class="p-list bd2" id="backlog" data-testid="backlog"><div class="cols2" data-testid="plan-board">${planBoardView(v, cards, debtItems)}</div></div>${bet}</section>`;
    }
    const pv = planView === 'matrix' ? 'matrix' : 'list', viewBtns = [['list', VW.list], ['matrix', VW.matrix]].map(([k, lbl]) => btn(esc(lbl || k), {ui: 'plan-view', v: k}, pv === k ? 'on' : '').replace('<button', `<button aria-pressed="${pv === k}"`)).join('');
    const arch = archived.length && flt === 'all' ? `<details class="plan-arch" data-id="plan-arch"${open.has('plan-arch') ? ' open' : ''}><summary class="fold"><span>${esc(tx('outcome').done)}<b>${archived.length}</b></span><span aria-hidden="true">▾</span></summary><div class="blk">${archived.map(c => reqCard(v, c, planActionBtn(v, c, true))).join('')}</div></details>` : '';
    const ban = IP.roHint ? `<div class="plan-ro-bar" role="note" data-testid="plan-ro-bar"><p class="mu">${esc(IP.roHint)}</p>${IP.roBtn ? btn(esc(IP.roBtn), {ui: 'back-main', testid: 'ro-go-main'}, 'lnk') : ''}</div>` : '';   /* 按鈕回這一輪；開會步驟就回開會畫面，不替玩家跳過 */
    return `<section class="plan ro" data-testid="plan" data-step="${step}"><h1 class="sr" tabindex="-1">${esc(chanName('plan', v))}</h1><div class="tl1"><div class="seg" data-testid="plan-views" role="group" aria-label="${esc(chanName('plan', v))}">${viewBtns}</div>${pick('flt', flt, cards, v)}${ban}</div><div class="p-list" id="backlog" data-testid="backlog">${pv === 'matrix' ? planMatrixView(v, cards, debtItems, ro) : planListView(v, cards, debtItems)}${arch}</div></section>`;
  }

  /* 指標為什麼動：把這一步的 ev 照來源列出來 */
  /* 事件本身和你選的做法分開列：act() 在 Daily 選做法那一步就把那筆標成 by:'opt'，不靠紀錄順序猜 */
  const why = (skip = []) => { const by = new Map(), E = X().events || {}, F = (X().okr || {}).fx; log.forEach(e => { if (e.t !== 'fx' || skip.includes(e.src)) return; const key = (e.by === 'opt' ? '>' : '') + e.src, f = by.get(key) || {}; for (const [k, n] of Object.entries(e.fx)) f[k] = (f[k] || 0) + n; by.set(key, f) });
    const name = key => { if (key[0] !== '>') return srcName(key); const v = V3.view(S), h = (v.hist.find(h => h.sprint === v.sprint) || {}).event; return U().choice((((E[key.slice(1)] || {}).opts || [])[h && h.opt] || {}).t || '') };
    return by.size ? `<h2>指標怎麼變的</h2><ul class="why">${[...by].map(([key, fx]) => { const b = `<b>${esc(name(key))}</b>`; return `<li>${F ? F(b, esc(effects(fx))) : b + esc(effects(fx))}</li>` }).join('')}</ul>` : '' };
  /* B13 A1：上線幾張、目標幾張寫成一句，不用「3／1」 */
  /* 結果比卡面差：帶著 bug 上線的寫只拿一半；沒先查的寫開哪個會查得到 */
  const diffWhy = d => d && d.cut === 'bug' && hasKey(U(), 'diffCut') ? U().diffCut : d && d.bad && !d.checked && d.gap && (X().meetings || {})[d.gap] ? U().unlockBy(meeting(d.gap).name) : '';
  const diffOf = (v, id) => { const x = v.news.find(x => x.sprint === v.sprint && x.card === id && x.diff && !lateNews(v, x)); return x ? diffWhy(x.diff) : '' };
  /* 扣分的數字一直在，原因按一下才展開（open 記住，換階段就收回） */
  const whyTxt = () => esc(pickKey(U(), 'fxMore') || '原因');   // hardcode-ok：PM 的字到之前的備用字
  const whyBtn = id => btn(`<span>${whyTxt()}</span><i aria-hidden="true">${open.has(id) ? '▴' : '▾'}</i>`, {ui: 'fx-more', id, testid: 'fx-more'}, 'fxm').replace('<button', `<button aria-expanded="${open.has(id)}"`);
  const whyBox = (id, html) => open.has(id) ? `<div class="fxw" data-testid="fx-why">${html}</div>` : '';
  /* 這一輪結算扣了什麼：同一類加在一起，名稱只取第一段；沒有扣分就不出現 */
  const settleRow = (v, L, id = 'why-settle') => { const by = new Map(), idleF = pickKey(U(), 'upkeepIdle'), idle = x => x.kind === 'upkeep' && typeof idleF === 'function' && ((v.win || {}).drop || []).some(d => d.id === x.card && d.why === 'flop') && idleF(C(x.card).name); let tip = ''; for (const x of L) { const P = x.src === 'custom' && ((v.settle || []).find(y => y.parts) || {}).parts, t = P && typeof pickKey(U(), 'debtParts') === 'function' ? U().debtParts(P) : idle(x) || newsTitle(x).split(/[，｜]/)[0], f = by.get(t) || {}; for (const [k, n] of Object.entries(x.fx || {})) f[k] = (f[k] || 0) + n; by.set(t, f); if (P && typeof DEBT().tip === 'function') tip = [t, DEBT().tip(Math.abs(P.per))] }
    const G = [...by].filter(([, f]) => Object.values(f).some(Boolean)); if (!G.some(([, f]) => Object.values(f).some(n => n < 0))) return '';
    const rows = G.map(([t, f]) => `<span>${esc(t)}<span class="sr">${esc(effects(f))}</span><span class="stl-n" aria-hidden="true">${fxChips(f)}</span>${tip && tip[0] === t ? info(tip[1]) : ''}</span>`).join('');
    if (L[0].src === 'gate') return `<div class="stl" data-testid="settle-row">${rows}</div>`;   /* 發布檢查只有一項，名字就是標題 */
    const sum = {}; for (const [, f] of G) for (const [k, n] of Object.entries(f)) sum[k] = (sum[k] || 0) + n;   /* 同一個指標只寫一個數字，各項原因收在「看原因」 */
    return `<div class="stl" data-testid="settle-row"><b>${esc(settleLabel())}</b><span><span class="sr">${esc(effects(sum))}</span><span class="stl-n" aria-hidden="true">${fxChips(sum)}</span></span>${whyBtn(id)}${whyBox(id, rows)}</div>` };
  const flowTxt = (have, need, final) => { const f = pickKey(IMM().meet || {}, 'flowNow'); return typeof f === 'function' ? f(have, need, final) : `${tx('huddle').ship} ${have}／${need}` };
  const scoreOf = v => { const q = v.gateReq; if (!q) return ''; const wait = v.phase === 'review' && v.result && (v.result.pending || []).filter(id => (v.cards.find(c => c.id === id) || {}).goal === 'launch').length, f = pickKey(IMM().meet || {}, 'flowWait');
    if (wait && q.flow.have < q.flow.need) return `<div class="sc2"><b data-testid="flow-wait">${esc(typeof f === 'function' ? f(q.flow.have, wait, q.flow.need) : `${flowTxt(q.flow.have, q.flow.need, v.gateAt >= V3.last)}・${tx('steps').release} ${wait}`)}</b>${q.broken.have > 0 ? `<b class="rd">${esc(tx('dash').broken)} ${q.broken.have}／${q.broken.max}</b>` : ''}</div>`;   /* 還有卡等 Release：不標黃 */
    return `<div class="sc2"><b class="${q.flow.have >= q.flow.need ? 'ok' : 'wn'}">${esc(flowTxt(q.flow.have, q.flow.need, v.gateAt >= V3.last))}</b>${q.broken.have > 0 ? `<b class="rd">${esc(tx('dash').broken)} ${q.broken.have}／${q.broken.max}</b>` : ''}</div>` };
  function review(v, title) {
    const r = v.result || {cards: []}, ask = X().stopAsk, q = r.askStop, FC = (IMM().flow || {}).cta || {}, IM = IMM().meet || {}, steps = v.steps || [], toRel = v.phase === 'review' && steps.indexOf('release') > steps.indexOf('review');
    const RV = meeting('review'), turns = [RV.lines || []].concat(tut ? [] : pickKey(RV, 'alt') || []), lines = turns[(((v.say || {}).turn || 0) * 2 + (toRel || v.phase === 'review' ? 0 : 1)) % turns.length].filter(Boolean), who = leadOf(lines, 'ceo');
    const head = `<header class="hb4 rs4"><h1 tabindex="-1">${esc(title || (IM.reviewTitle ? IM.reviewTitle(v.sprint) : meeting('review').name))}</h1>${scoreOf(v)}</header>`;
    const nextCta = btn(esc((toRel && FC.toRelease) || FC.review || U().next), {a: 'next'}, 'cta1');
    const fromOf = id => (v.cards.find(c => c.id === id) || {}).from, li = (id, st, body, cls) => `<li class="pn rr${cls ? ' ' + cls : ''}" data-testid="result-row">${String(id).startsWith('D-') ? `<img class="face dbt" src="${ART}m-debt.webp" alt="">` : face(fromOf(id) || 'eng', 40)}<div class="rr-b">${cardName(id)}${body}</div>${st}</li>`;
    const pays = (r.pays || []).map(p => li(p.id, debtChip(-p.n), '')).join(''), empty = `<li class="pn rr" data-testid="result-row"><div class="rr-b">${esc(U().empty)}</div></li>`;
    const wrap = (rows, extra, after) => `<section class="mg rv4">${head}${scn4(v, who, sayLines([lines.find(l => line(l).who === who) || lines[0]]))}<div>${extra || ''}<ul class="list row3" data-n="3">${rows}</ul>${after || ''}${v.rl && !r.made ? settleRow(v, v.news.filter(x => x.sprint === v.sprint && isSettle(x))) : ''}</div></section>`;
    if (r.made) {
      const pend = r.pending || [], T = tx('steps').release, row = c => { const t = [(c.over || c.eased) && (typeof pickKey(U(), 'overEased') === 'function' ? U().overEased(c.over || 0, c.eased || 0) : `+${c.over} SP`), c.willOwe > (c.over ? 1 : 0) && `${T}：${DEBT().name} +${c.willOwe}`], good = [c.under && KT().under(c.under)];
        const tags = txtChips(t, 'w') + txtChips(good, 'g') + (c.debt > (c.over ? 1 : 0) ? debtChip(c.debt) : ''); return li(c.id, pend.includes(c.id) ? chip('→ ' + esc(T), 'w') : chip(esc(tx('outcome').done), 'g'), tags ? `<p class="tags">${tags}</p>` : '') };
      const W = v.driftWarn, warnFn = W && pickKey(U(), 'driftWarn'), warn = typeof warnFn === 'function' ? `<p class="dw6" data-testid="drift-warn">${mic('ren', 20)}<span>${esc(warnFn(W.ren, W.next))}</span></p>` : '';   /* 只在會扣的那輪有 */
      return {html: wrap(pays + (r.made.map(row).join('') || (pays ? '' : empty)), '', warn), cta: nextCta};
    }
    const L = window.V3L || {}, LH = pickKey(X(), 'learnHint'), cardHints = pickKey(LH, 'cards'), tipForCard = id => kbTip(pickKey(L.cards, id), pickKey(cardHints, id), {max: 1});
    const isBad = c => c.verdict === 'blown' || c.state === 'blown' || c.verdict === 'flop' || c.flop === true || ['rejected', 'blocked', 'failed', 'boomed'].includes(c.outcome);
    const tipCard = !tut && !(q && v.bet) && r.cards.length ? r.cards.filter(isBad).concat(r.cards.filter(c => !isBad(c))).find(c => tipForCard(c.id)) : null;
    const item = c => { const miss = c.unaligned || [], vt = verdictText(v, c), fixed = c.verdict === 'fixed', up1 = c.outcome === 'launched' || fixed, tag = fixed ? tx('outcome').fixed : c.outcome === 'launched' && c.verdict === 'internal' ? tx('outcome').done : tx('outcome')[c.outcome] || (c.st === 'done' ? tx('outcome').done : c.st === 'stopped' ? U().stopped : '');
      const said = c.verdict === 'wait' || c.wait ? `<p>${esc(vt || U().waitNext)}</p>` : c.verdict === 'blown' || c.state === 'blown' || fixed ? `<p>${esc(vt)}</p>` : `${c.truth ? `<p>${tt(truth(c.truth).signal)}</p>` : ''}${vt ? `<p class="mu">${esc(vt)}</p>` : ''}`;
      const own = {}; for (const x of v.rl ? v.news : []) if (x.sprint === v.sprint && x.card === c.id && !isSettle(x) && !lateNews(v, x)) for (const [k, n] of Object.entries(x.fx || {})) own[k] = (own[k] || 0) + n;
      const tags = (Object.values(own).some(Boolean) ? `<span class="sr">${esc(effects(own))}</span>${fxChips(own)}` : '') + (c.hit ? chip(esc(U().hit(met(c.hit))), 'r') : '') + txtChips([c.under && KT().under(c.under)], 'g') + (c.debt ? debtChip(c.debt) : '');
      const why = diffOf(v, c.id), more = `${c.over && typeof pickKey(U(), 'overEased') === 'function' ? `<p>${esc(U().overEased(c.over, c.eased || 0))}</p>` : ''}${why ? `<p class="wn">${esc(why)}</p>` : ''}${said}${noTell(c)}${tipCard && tipCard.id === c.id ? tipForCard(c.id) : ''}`;   /* 卡上只留名字、數字、標籤；說明和問句點開才看；沒先談是打回票的主因，留在卡面 */
      return li(c.id, chip(esc(tag), up1 ? 'g' : c.outcome === 'held' ? 'w' : isBad(c) ? 'r' : ''), `${miss.length ? `<p class="rd">${esc(tx('align').missed)}：${names(miss)}</p>` : ''}${tags || more ? `<div class="tags">${tags}${more ? whyBtn('why-' + c.id) : ''}</div>` : ''}${more ? whyBox('why-' + c.id, more) : ''}`, isBad(c) ? 'bad' : '') };
    const stop = q && v.bet ? `<div class="pn stop" role="group" aria-label="${esc(tx('hist').bet)}"><h2>${esc(ask.title)}</h2><p>${cardName(q)}：${esc(stopText(q, v.bet.stop))}</p><div class="row2" data-n="2">${['stop', 'go'].map((a, i) => btn(`<b>${esc(ask.opts[i])}</b><small>${esc((ask.costs || [])[i])}</small>`, {a}, 'op')).join('')}</div></div>` : '';
    return {html: wrap(pays + (r.cards.map(item).join('') || (pays ? '' : empty)), stop), cta: q && v.bet ? '' : nextCta};
  }
  function gate(v) {
    const g = (v.result || {}).gate || {pass: false, kept: [], broken: []}, FC = (IMM().flow || {}).cta || {}, RS = (IMM().saved || {}).roundStatus || {};
    const range = g.cards && g.cards.from != null && hasKey(U(), 'gateRange') ? U().gateRange(g.cards.from, v.sprint) : '';
    const cells = (g.goals || []).map(x => [x.ok, x.id === 'flow' ? flowTxt(x.have, x.need, v.isLast) : met(x.id), x.id === 'flow' ? '' : `${x.have}／${x.need}`, x.id === 'flow' ? flowReq(x.have, x.need, x.wait) : U().reqGoal(met(x.id), x.have, x.need)]), q = v.gateReq;
    if (q && q.broken) cells.push([q.broken.have <= q.broken.max, tx('dash').broken, `${q.broken.have}／${q.broken.max}`, U().reqMax(q.broken.have, q.broken.max)]);
    const list = (t, L, ok) => `<div class="pn kb4"><h2 data-testid="section-head">${esc(t)}</h2><ul>${L.length ? L.map(id => `<li class="${ok === 1 ? 'ok' : ok === 0 ? 'rd' : ''}"><i aria-hidden="true">${ok === 1 ? '✓' : ok === 0 ? '✕' : '・'}</i>${gname(id)}</li>`).join('') : `<li class="mu">${esc(tx('dash').empty)}</li>`}</ul></div>`;
    const cs = g.cards || {kept: g.kept, broken: g.broken, held: []}, held = cs.held || [];
    const lists = list(`${U().kept}・${U().cardsT}`, cs.kept.filter(id => (v.cards.find(c => c.id === id) || {}).state !== 'blown'), 1) + list(`${U().broken}・${U().cardsT}`, cs.broken, 0) + (held.length && hasKey(U(), 'gateHeld') ? list(U().gateHeld, held, 2) : '');
    const by = !g.pass && g.main ? pickKey((v.isLast && pickKey(X().gate, 'failLastBy')) || pickKey(X().gate, 'failBy') || {}, g.main) : null, lines = by && [].concat(by) || (v.isLast && pickKey(X().gate, g.pass ? 'passLast' : 'failLast')) || X().gate[g.pass ? 'pass' : 'fail'] || [];
    return {html: `<section class="mg gt4"><header class="hb4 rs4"><div><h1 tabindex="-1">${esc(X().gate.title)}</h1><p>${esc(range)}</p></div><span class="gt5 ${g.pass ? 'ok' : 'rd'}">${esc(g.pass ? RS.pass || '' : RS.fail || '')}</span></header>${scn4(v, leadOf(lines, 'ceo'), sayLines(lines.slice(0, 1)))}<div><ul class="row3 gr5" data-n="3">${cells.map(([ok, n, x, full]) => `<li class="pn" title="${esc(full)}"><i class="${ok ? 'y' : 'n'}" aria-hidden="true">${ok ? '✓' : '✕'}</i><b>${esc(n)}</b>${x ? `<strong>${esc(x)}</strong>` : ''}</li>`).join('')}</ul>${settleRow(v, v.news.filter(x => x.sprint === v.sprint && x.src === 'gate'))}<div class="row3 kbs" data-n="${held.length ? 3 : 2}">${lists}</div></div></section>`, cta: btn(esc(v.sprint >= V3.last ? (FC.gateEnd || U().next) : (FC.gateNext || U().next)), {a: 'next'}, 'cta1')};
  }
  const nextSeason = v => { const ids = (v.next || []).map(x => x.event), L = ((X().chain || {}).nextSeason || []).filter(n => n.events.some(e => ids.includes(e)));
    return L.length ? `<ul class="list">${L.map(n => { const x = v.next.find(x => n.events.includes(x.event)), from = x && fromText(x.from); return `<li>${esc(n.line)}${from ? `<small>${esc(U().because(x.from.sprint, from))}</small>` : ''}</li>` }).join('')}</ul>` : '' };
  const extraText = x => (x.extra || []).map(e => { const fx = effects(e.fx); return typeof U().slaExtra === 'function' ? U().slaExtra(fx) : `${e.event && events()[e.event] ? events()[e.event].name : srcName(e.event)}：${fx}` }).join('；');
  const traceList = v => (v.trace || []).length ? `<h2>${esc(U().trace)}</h2><ol class="trace">${v.trace.map(t => `<li><p><b>${esc(U().sprint(t.from.sprint))}</b> ${esc(fromText(t.from))}</p><ul>${t.steps.map(s => `<li><small>${esc(U().sprint(s.sprint))}</small>${esc(newsTitle(s))}${Object.keys(s.fx).length ? `<small>${esc(effects(s.fx))}</small>` : ''}${extraText(s) ? `<small>${esc(extraText(s))}</small>` : ''}</li>`).join('')}</ul></li>`).join('')}</ol>` : '';
  /* B13 A4：季末時間線，每一輪都列，點開看那一輪每一件事 */
  const gateTag = (v, n) => { const g = v.gates[n], RS = (IMM().saved || {}).roundStatus || {}; return g == null ? '' : `<em class="${g ? 'ok' : 'rd'}" title="${esc(X().gate.title)}"><span class="sr">${esc(X().gate.title)}</span>${esc(g ? RS.pass || '✓' : RS.fail || '✕')}</em>` };
  const seasonList = v => { const S1 = v.season || []; if (!S1.length) return traceList(v); const by = new Map(v.news.map(x => [x.n, x]));
    return `<h2>${esc(U().trace)}</h2><ol class="sea" data-testid="season">${S1.map(r => { const L = tidy(r.news.map(n => by.get(n)).filter(Boolean)), up = r.release.filter(q => q.how === 'ship').map(q => C(q.card).name), head = [...new Set(r.events.map(e => (events()[e.id] || {}).name).filter(Boolean))].concat(up.length ? `${tx('huddle').ship}「${up.join('、')}」` : []).join('・');
      return `<li><details data-id="sea${r.sprint}"${open.has('sea' + r.sprint) ? ' open' : ''}><summary><b>${esc(U().sprint(r.sprint))}</b><span>${esc(head || tx('dash').empty)}</span>${gateTag(v, r.sprint)}</summary><ul>${L.map(x => `<li>${esc(newsTitle(x))}${Object.values(x.fx || {}).some(Boolean) ? `<small>${esc(effects(x.fx))}</small>` : ''}</li>`).join('')}</ul></details></li>` }).join('')}</ol>` };
  /* 評語：規則說重工過，分成「沒上線」和「上線但出過狀況」 */
  const thenOf = (v, k) => k.then !== 'rework' ? k.then : (v.cards.find(c => c.id === k.card) || {}).st === 'done' ? 'rough' : 'bounced';
  /* 停掉的卡沒上線，不能寫上線後的訊號；查過的卡，「當時知道」已經寫過了 */
  const bounced = (v, k) => ((v.hist.find(h => h.sprint === k.sprint) || {}).unaligned || []).find(u => u.card === k.card);
  const seen = (k, no) => { const t = no ? (k.knew ? '' : '查出來：' + truth(k.truth).find) : k.then === 'saved' || k.then === 'missed' ? (k.knew ? '' : '停下來才看清楚：' + truth(k.truth).find) : truth(k.truth).signal; return t ? `<p>${esc(t)}</p>` : '' };
  /* 季末分享圖：1080×1350，在瀏覽器裡畫，不傳到任何地方；不放個人資料 */
  const GAME_URL = 'https://tcdanielhuang.github.io/twpg-play/';
  const FEEDBACK_URL = 'https://forms.gle/PxfpxjjWfEWmPeUh6';
  /* 玩家回饋表單：選單和季末檢討各放一個連結；網址空的時候都不顯示 */
  const feedback = cls => FEEDBACK_URL ? `<a class="btn gbtn sm ${cls}" data-testid="feedback" href="${esc(FEEDBACK_URL)}" target="_blank" rel="noopener">${ico('btn-community')}${esc(pickKey(pickKey(IMM().settings, 'feedback'), 'label') || '給回饋')}</a>` : '';   /* hardcode-ok：等文本補鍵 */
  let shareImg = {key: '', url: '', blob: null}, shareBusy = '';
  const shareCan = () => { try { return !!navigator.canShare && navigator.canShare({files: [new File([''], 'a.png', {type: 'image/png'})]}) && matchMedia('(pointer:coarse)').matches } catch (e) { return false } };
  function shareInfo(v, title, tone, endTitle) { const IF = IMM().finale || {}, id = (v.share || {}).type, T = pickKey(pickKey(IF, 'shareTypes') || {}, id) || {}, game = (IMM().home || {}).title || '';
    const x = {game, name: T.name || endTitle || title, line: T.line || (T.name || endTitle ? title : ''), art: 'share-' + (/^(research|align|ship|debt|omen|yes)$/.test(id) ? id : 'balanced'), ok: tone === 'win', stamp: tone === 'win' ? IF.stampPass || '' : tone === 'lost' ? IF.stampBlow || '' : IF.stampMiss || '', mets: v.metrics.map(m => [mshort(m.id), m.v, m.id]), story: shareStoryTxt(v)};
    x.stats = x.mets.map(m => `${m[0]} ${m[1]}`).join('・'); const fn = pickKey(IF, 'shareText'); x.text = [typeof fn === 'function' ? '' : [x.game, x.name].filter(Boolean).join('｜'), T.line, [x.stats, x.story].filter(Boolean).join('・'), typeof fn === 'function' ? fn(x.name, GAME_URL) : GAME_URL].filter(Boolean).join('\n'); x.key = JSON.stringify([x.art, x.name, x.line, x.stats, x.story, x.stamp]); return x }
  const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src });
  async function shareDraw(x) {
    const put = () => app.querySelectorAll('[data-share]').forEach(e => { if (e.dataset.share === shareImg.key) e.src = shareImg.url });
    if (shareImg.key === x.key || shareBusy === x.key) return; shareBusy = x.key;
    try {
      const svg = id => MSHAPE[id] ? loadImg('data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="96" height="96"><style>.f{fill:${getComputedStyle(document.documentElement).getPropertyValue('--m-' + id).trim()}}.k{fill:none;stroke:#0B111C;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}.kf{fill:#0B111C}</style>${MSHAPE[id]}</svg>`)).catch(() => null) : null;
      const [art, ...ics] = await Promise.all([loadImg(`${ART}${x.art}.webp`), ...x.mets.map(m => svg(m[2]))]); if (document.fonts) await document.fonts.ready;
      const W = 1080, H = 1350, c = Object.assign(document.createElement('canvas'), {width: W, height: H}), g = c.getContext('2d'), F = getComputedStyle(document.body).fontFamily;
      const font = (n, w) => { g.font = `${w || 900} ${n}px ${F}` }, box = (a, b, w, h, r, col) => { g.beginPath(); g.roundRect(a, b, w, h, r); g.fillStyle = col; g.fill() };
      const wrap = (t, w) => { const L = ['']; for (const ch of String(t).match(/[A-Za-z0-9%.]+|[^]/g) || []) { if (g.measureText(L[L.length - 1] + ch).width > w && !/[，。、！？」）]/.test(ch)) L.push(''); L[L.length - 1] += ch } return L.map(q => q.trim()) };
      const say = (t, n, lo, w, col, y, lh, max) => { let L; for (; n >= lo; n -= 4) { font(n); L = wrap(t, w); if (L.length <= max) break } g.fillStyle = col; g.textAlign = 'center'; L.slice(0, max).forEach((q, i) => g.fillText(q, W / 2, y + i * lh)); return y + (Math.min(L.length, max) - 1) * lh };
      g.fillStyle = '#0B111C'; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic';
      /* 底圖上方四成是留白：稱號和數字都放那裡，最下面只留一條網址，不蓋到人 */
      const k = Math.max(W / art.width, H / art.height), fade = (y0, y1, a0, a1) => { const q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, `rgba(11,17,28,${a0})`); q.addColorStop(1, `rgba(11,17,28,${a1})`); g.fillStyle = q; g.fillRect(0, y0, W, y1 - y0) };
      g.drawImage(art, (W - art.width * k) / 2, (H - art.height * k) / 2, art.width * k, art.height * k); fade(0, 300, .9, .74); fade(300, 540, .74, 0); fade(1150, H, 0, 1);
      font(34); g.textAlign = 'left'; g.fillStyle = '#F2F6FC'; g.fillText(x.game, 48, 84);
      if (x.stamp) { const sw = g.measureText(x.stamp).width; box(W - 40 - sw - 48, 40, sw + 48, 64, 20, x.ok ? '#1F7A4D' : '#A8382C'); g.fillStyle = '#fff'; g.fillText(x.stamp, W - 40 - sw - 24, 84) }
      font(68); const one = g.measureText(x.name).width <= W - 96; let y = say(x.name, one ? 104 : 64, one ? 68 : 48, W - 96, '#FFC857', one ? 208 : 176, 72, one ? 1 : 2); if (x.line) y = say(x.line, 42, 28, W - 96, '#F2F6FC', y + 64, 50, 1);
      const mw = (W - 80) / 4, my = y + 28; box(40, my, W - 80, 116, 24, 'rgba(23,34,54,.92)');
      x.mets.forEach(([n, q], i) => { const l = 40 + i * mw; if (ics[i]) g.drawImage(ics[i], l + 26, my + 32, 52, 52); g.textAlign = 'left'; g.fillStyle = '#F2F6FC'; font(52); g.fillText(q, l + 94, my + 58); g.fillStyle = '#BACCE2'; font(28, 700); g.fillText(n, l + 94, my + 96) });
      if (x.story) say(x.story, 38, 26, W - 96, '#F2F6FC', 1262, 46, 1);
      say(GAME_URL.replace(/^https:\/\/|\/$/g, ''), 34, 26, W - 80, '#AEEBFF', 1314, 46, 1);
      const blob = await new Promise(ok => c.toBlob(ok, 'image/png')); if (shareBusy !== x.key) return; if (shareImg.url) URL.revokeObjectURL(shareImg.url); shareImg = {key: x.key, url: URL.createObjectURL(blob), blob, text: x.text}; put();
    } catch (e) { shareImg = {key: x.key, url: '', blob: null, text: x.text} } finally { if (shareBusy === x.key) shareBusy = '' }
  }
  const copyShare = () => { if (navigator.clipboard && shareImg.text) navigator.clipboard.writeText(shareImg.text).catch(() => {}); shareCopied = true; render() };
  /* 手機開系統分享選單；不支援就下載圖片並複製文字 */
  function sendShare() { if (!shareImg.blob) return; const file = new File([shareImg.blob], 'pm-simulator.png', {type: 'image/png'}), save = () => { const a = Object.assign(document.createElement('a'), {href: shareImg.url, download: 'pm-simulator.png'}); document.body.append(a); a.click(); a.remove(); copyShare() };
    if (shareCan()) return navigator.share({files: [file], text: shareImg.text}).catch(e => { if (e.name !== 'AbortError') save() }); save() }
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
      const sub = need != null ? (bad ? (IF.goalMiss ? IF.goalMiss(need) : '') : ok ? (IF.goalOk ? IF.goalOk(need) : '') : '') : (bad ? (IF.failHit ? IF.failHit(m.fail) : '') : (IF.failOk && m.fail ? IF.failOk(m.fail) : ''));   /* 紅線 0（架構）沒碰到就不寫 */
      return `<li class="${bad ? 'danger' : ok ? 'ok' : ''}"><span>${esc(met(m.id))}</span><b>${m.v}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</li>` };
    const badgeTxt = tone === 'win' ? (IF.badgePass || '') : tone === 'lost' ? (IF.badgeBlow || '') : (IF.badgeMiss || '');
    const stampTxt = tone === 'win' ? (IF.stampPass || '') : tone === 'lost' ? (IF.stampBlow || '') : (IF.stampMiss || '');
    const badgeCls = tone === 'win' ? 'good' : tone === 'lost' ? 'danger' : 'warn';
    const endTitle = K.title ? ('titles' in E && E.titles && K.title in E.titles ? E.titles[K.title] : 'titles' in IF && IF.titles && K.title in IF.titles ? IF.titles[K.title] : K.title) : '';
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
        <div class="vn-box say bb vn-clickable" data-ui="fin-next" data-testid="end-reason" role="button" tabindex="0" aria-live="polite"><div class="vn-name">${esc(spk.name)}${spk.role ? ` <small>${esc(spk.role)}</small>` : ''}</div><p class="vn-text">${esc(cur.text)}</p><span class="vn-next" title="${esc(IF.tapNext || '')}" aria-hidden="true">▾</span></div></div>
        <footer class="gfoot vn-foot"><div class="foot-mid">${esc(FS.endVn || '')}</div><div class="foot-cta">${footCta}</div></footer></section>`;
    }
    const renM = v.metrics.find(x => x.id === 'ren'), gmM = v.metrics.find(x => x.id === 'gm');
    const shareStats = [renM && `${met('ren')} ${renM.v}`, gmM && `${met('gm')} ${gmM.v}`, shareStoryTxt(v)].filter(Boolean).join('・');
    const traceCard = (v.season || v.trace || []).length || (v.next || []).length ? `<div class="fin-card">${seasonList(v)}${nextSeason(v)}</div>` : '';
    const L = window.V3L || {}, LH = pickKey(X(), 'learnHint'), cardHints = pickKey(LH, 'cards');
    const keysCard = `<div class="fin-card"><h2>${esc(IF.keysTitle || E.keys)}</h2><ol class="keys">${v.keys.map(k => { const no = bounced(v, k); return `<li class="${!no && (k.then === 'good' || k.then === 'saved') ? 'ok' : 'no'}"><h3>${esc(U().sprint(k.sprint))}・${cardName(k.card)}</h3><p>${esc(E.knew(k.knew ? truth(k.truth).find || '' : '', v.keys.indexOf(k)))}</p>${v.rl ? (k.boom ? `<p>${esc(U().boomAt(k.boom))}</p>` : '') : `<p>${esc(E.bet(k.bet == null ? '' : stopText(k.card, k.bet)))}</p>`}${k.state === 'blown' || k.boom ? '' : seen(k, no)}${noTell(k)}<p class="verdict">${esc(no ? tx('align')[no.how] : E.then(thenOf(v, k)))}</p>${kbTip(pickKey(L.cards, k.card), pickKey(cardHints, k.card), {max: 2, cls: 'kb-tip-end'})}</li>` }).join('') || `<li>${esc(U().empty)}</li>`}</ol></div>`;
    const R = 'retro' in X() ? X().retro : null;
    const retroItems = R && Array.isArray(v.retro) ? v.retro.map(r => { if (!r || !r.id || !(r.id in R) || !R[r.id]) return ''; const t = R[r.id], did = typeof t.did === 'function' ? t.did(r.n, r.later, r.now) : (t.did || ''), tip = t.tip || ''; if (!did && !tip) return ''; return `<li class="${r.good ? 'retro-ok' : 'retro-warn'}">${did ? `<p class="retro-did">${esc(did)}</p>` : ''}${tip ? `<p class="retro-tip">${esc(tip)}</p>` : ''}${kbTip([r.concept, t.concept], '', {max: 2, allowNoHint: true, cls: 'kb-tip-compact'})}</li>` }).filter(Boolean) : [];
    const retroCard = retroItems.length ? `<div class="fin-card retro-card" data-testid="retro">${'title' in R && R.title ? `<h2>${esc(R.title)}</h2>` : ''}<ul class="retro-list">${retroItems.join('')}</ul></div>` : '';
    const SH = shareInfo(v, title, tone, endTitle), canS = shareCan(), ext = (href, t, ic, cls) => `<a class="btn gbtn sm${cls || ''}" href="${href}" target="_blank" rel="noopener">${ic ? ico(ic) : ''}${esc(t)}</a>`;
    const shareBox = `<aside class="share-box" data-testid="share-box"><h2${canS ? ' class="sr"' : ''}>${esc(IF.shareTitle || '')}</h2><img class="shr" data-share="${esc(SH.key)}" src="${shareImg.key === SH.key && shareImg.url || 'data:,'}" width="1080" height="1350" alt="${esc([SH.name, SH.line, SH.stats, SH.story].filter(Boolean).join('・'))}"><div class="share-btns">${btn(`${ico(canS ? 'btn-share' : 'btn-download')}${esc(canS ? pickKey(IF, 'shareSend') || IF.shareTitle || '' : pickKey(IF, 'shareSave') || IF.btnDownload || '')}`, {ui: 'share-img', testid: 'share-img'}, 'gbtn cta sm wd')}${btn(`${ico('btn-copy')}${esc(shareCopied ? (IF.btnCopied || '') : (IF.btnCopy || ''))}`, {ui: 'share-copy'}, 'gbtn sm wd')}${ext('https://www.threads.com/@twpg_2025', pickKey(IF, 'threads') || 'Threads', 'btn-community')}${ext('https://medium.com/@tc.daniel.huang', pickKey(IF, 'medium') || 'Medium', 'nav-learn')}${ext('https://danielhuang.bobaboba.me', pickKey(IF, 'boba') || IF.btnKofi || '', 'btn-kofi', ' boba wd')}</div></aside>`;
    shareDraw(SH);
    const replayBtn = IF.replayVn ? btn(esc(IF.replayVn), {ui: 'fin-replay'}, 'gbtn ghost sm fin-replay') : '', RS = (IMM().saved || {}).roundStatus || {};
    return `<section class="page end-page fin-report fin-report-screen">${hud(v, {lite: true, staticOkr: true})}<div class="fin-report-body"><div class="end-inner"><div class="fh6 ${tone}" data-testid="end-reason"><div class="fh6-pic"><img src="${ART}${v.ch ? 'v3-body-boss' : 'v3-body-pm'}.webp" alt="">${stampTxt ? `<span class="fh6-st${shareCopied ? ' still' : ''}">${esc(stampTxt)}</span>` : ''}</div><div class="fh6-tx">${v.ch && bossLine ? `<p class="nm6">${esc(cast('boss').name)}</p><p class="q6">${esc(line(bossLine).text)}</p>` : ''}<h1 tabindex="-1">${esc(title)}${endTitle ? `<span class="tag purple fin-title" data-testid="end-title">${esc(endTitle)}</span>` : ''}</h1>${endNote ? `<p>${esc(endNote)}</p>` : ''}${w && w.cards && w.cards.length ? `<p>${esc(E.missCards(w.cards.map(id => C(id).name).join('、')))}</p>` : ''}${K.fail && (E.fail || {})[K.fail] ? `<p>${esc(E.fail[K.fail])}</p>` : ''}${why.length > 1 ? `<ul>${why.slice(1).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${replayBtn}</div></div>${!(v.season || []).length && Object.keys(v.gates).length ? `<ul class="checks" aria-label="${esc(X().gate.title)}">${Object.entries(v.gates).map(([n, ok]) => `<li class="${ok ? 'ok' : 'no'}">${esc(U().sprint(+n))} ${esc(X().gate.title)} ${esc(ok ? (RS.pass || '✓') : (RS.fail || '✕'))}</li>`).join('')}</ul>` : ''}
      <div class="fin-cols"><div class="fin-left">${traceCard}${keysCard}${retroCard}</div>${shareBox}</div></div></div>
      <footer class="gfoot fin-foot"><div class="foot-mid">${esc(FS.endReport || '')}</div><div class="foot-cta">${feedback('ghost')}${btn(ico('nav-retry') + esc(FC.restart || U().restart), {ui: 'restart'}, 'gbtn cta')}</div></footer></section>`;
  }

  /* 用語：直接在句子裡畫底線，點了出小說明，完整的再去知識庫。長的先比；同一個畫面同一個詞只畫一次 */
  let ttSeen = new Set(), ttRe = null, ttKey = null;
  function tt(text) {
    const T = (window.V3L || {}).terms || {}; if (!text) return '';
    if (!ttRe) { ttKey = new Map(Object.keys(T).filter(k => k !== 'PM').flatMap(k => [k].concat(T[k].also || []).map(n => [n, k])));
      if (!ttKey.size) return esc(text);
      ttRe = new RegExp([...ttKey.keys()].sort((a, b) => b.length - a.length).map(n => { const q = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); return /^[\x20-\x7e]+$/.test(n) ? `(?<![A-Za-z])${q}(?![A-Za-z])` : q }).join('|'), 'g') }
    let out = '', at = 0;
    for (const m of String(text).matchAll(ttRe)) { const k = ttKey.get(m[0]); out += esc(text.slice(at, m.index)); at = m.index + m[0].length; if (ttSeen.has(k)) out += esc(m[0]); else { ttSeen.add(k); out += btn(esc(m[0]), {ui: 'term', k}, 'tm') } }
    return out + esc(text.slice(at));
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
      const contBtn = at ? btn(`${ico('milestone')}<span>${esc(IH.cont || U().cont)}<small>${esc(U().sprint(at.sprint))}・${esc(((IMM().flow || {}).steps || {})[at.phase === 'push' ? 'plan' : at.phase] || U().phase[at.phase] || ((IMM().flow || {}).status || {})[at.phase] || '')}</small></span>`, {ui: 'resume'}, 'gbtn cta wide') : '';
      const learnBtn = `<a class="btn gbtn ghost wide" href="learn.html?from=game" target="_blank" rel="noopener">${ico('nav-learn')}<span>${esc(IH.learn || tx('menu').learn)}</span><span class="sub">${esc(IH.learnSub ? IH.learnSub(nLearn) : '')}</span></a>`;
      const rulesOpen = open.has('rules');
      const rulesPop = rulesOpen ? `<div class="win-pop open"><b>${esc(IH.rulesTitle || '')}</b><ul>${(IH.rules || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul>${winBox()}</div>` : '';
      return `<section class="home-screen home">${topGear()}<div class="home-stage"><div class="home-in"><span class="home-badge">${esc(IH.badge || '')}</span><h1 class="home-title" tabindex="-1"><span>${esc(IH.eyebrow || '')}</span>${esc(IH.title || '')}</h1><p class="home-lead">${esc(IH.lead || tx('home').line)}</p>${stale ? '<p class="miss" role="status">遊戲更新了，上次的進度接不上，請重新開始。</p>' : ''}<div class="acts home-acts">${contBtn}${isNew ? tutBtn + startBtn : startBtn + tutBtn}${learnBtn}</div>${rulesPop}</div></div>
        <footer class="gfoot"><div class="foot-mid">${btn(`${ico('m-goal')}${esc(IH.rulesBtn || X().win.title)}`, {ui: 'rules'}, 'gbtn ghost sm').replace('<button', `<button aria-expanded="${rulesOpen}"`)}</div></footer></section>`;
    }
    const tracks = IS.tracks || {}, tob = tracks.tob || {name: '', short: '', desc: '', meta: n => `${n}`}, st = IS.status || {};
    const tieMap = IS.tie || {}, curTie = tieMap[sel.tie] || {name: '', who: '', desc: ''};
    const tieBtns = [['design', 'design-hi'], ['eng', 'eng-hi'], ['sales', 'sales-hi']].map(([id, ic]) => { const x = tieMap[id] || {}; return btn(`<img src="${ART}${ic}.webp" alt=""><div><b>${esc(x.name || id)}</b><small>${esc(x.who || '')}</small></div>`, {ui: 'sel', k: 'tie', id}, 'copt' + (sel.tie === id ? ' sel' : '')).replace('<button', `<button aria-pressed="${sel.tie === id}"`) }).join('');
    const soonBtns = [['toc', 'd-growth'], ['platform', 'd-ops']].map(([k, ic]) => { const x = tracks[k] || {}; return `<button type="button" class="copt locked" disabled aria-disabled="true"><img src="${ART}${ic}.webp" alt=""><div><b>${esc(x.name || k)}</b><small>${esc(st.soon || x.status || '')}</small></div></button>` }).join('');
    const go = btn(esc(askNew ? U().newSeason + '？' : (FC.setup || U().begin)), {ui: 'start'}, 'gbtn cta');
    return `<section class="setup-screen">${topGear()}<div class="setup-body"><div class="setup-art"><div class="setup-art-card"><b>${esc(IS.selected ? IS.selected(tob.name) : tob.name)}</b><h2>${esc(curTie.name)}</h2><p>${esc(curTie.desc)}</p></div></div>
      <div id="custom" class="setup-panel"><h1 tabindex="-1">${esc(IS.title || tx('home').custom)} ${btn(esc(IS.backHome || ''), {ui: 'expand'}, 'gbtn ghost sm')}</h1>
        <div class="setup-group"><h3>${esc(IS.trackTitle || '')} <small>${esc(IS.trackHint || '')}</small></h3><div class="choice-grid"><button type="button" class="copt sel" aria-pressed="true"><img src="${ART}d-ai.webp" alt=""><div><b>${esc(tob.name)} <span class="tag good">${esc(st.open || tob.status || '')}</span></b><small>${esc((tob.meta ? tob.meta(V3.last) + '・' : '') + (tob.desc || ''))}</small></div></button><div class="tracks-soon">${soonBtns}</div></div></div>
        <div class="setup-group"><h3>${esc(IS.tieTitle || '')}</h3><div class="choice-grid cols3">${tieBtns}</div></div>
      </div></div>
      <footer class="gfoot"><div class="foot-mid"><span>${esc([tob.short, curTie.name].filter(Boolean).join('｜'))}</span>${askNew ? warnNew : ''}</div><div class="foot-cta">${go}</div></footer></section>`;
  }

  /* 線索：查到的東西貼成便利貼。紫＝口風還沒處理、黃＝查到的、綠＝處理掉的 */
  /* 口風可以先準備什麼：排哪張、開哪個會 */
  const hintTxt = v => { const h = v.hint, f = pickKey(IMM().meet || {}, 'hint'); return h && v.omen && typeof f === 'function' ? f({fix: h.fix ? C(h.fix).name : '', who: h.who ? cast(h.who).name : '', meet: h.meet ? meeting(h.meet).name : ''}) : '' };
  const clueKeys = v => v.cards.filter(c => c.truth).map(c => c.truth).concat(v.omen ? [v.omen.id] : []);
  const foundIn = (v, id) => { for (const h of v.hist || []) for (const m of h.meets || []) if (m.card === id && !m.miss && !m.tired) return meeting(m.id).name; return '' };
  function clues(v) {
    const ISV = IMM().saved || {}, notes = [], nt = (cls, pic1, tag, text, name, side, more) => notes.push(`<article class="nt4 ${cls}"><img class="pn4" src="${ART}sl-pin.webp" alt=""><small>${pic1}<span>${esc(tag)}</span></small><p>${esc(text)}</p>${more ? `<p class="nt-h">${esc(more)}</p>` : ''}${name || side ? `<footer>${name ? ico('ch-backlog') : ''}<span>${esc(name)}</span>${side || ''}</footer>` : ''}</article>`);
    if (v.omen) { const x = line((X().omens || {})[v.omen.id] || (v.omen.who || 'pm') + '|'); nt('omen', face(x.who, 28), ISV.omenFrom ? ISV.omenFrom(cast(x.who).name) : cast(x.who).name, x.text, '', `<em>${esc(ISV.tagUnresolved || '')}</em>`, hintTxt(v)) }
    for (const c of v.cards.filter(c => c.truth)) { const m = foundIn(v, c.id), k = GAPI[c.gapt];
      nt('found', k ? ico(k) : '', m && ISV.foundBy ? ISV.foundBy(m) : gapt(c).name || U().gap, truth(c.truth).find, C(c.id).name, c.bad ? `<em class="bad">${esc((ISV.noteState || {}).foundBad || '')}</em>` : '') }
    for (const h of (v.hist || []).slice().reverse()) if (h.calm) nt('calm', ico('st-done'), U().sprint(h.sprint), newsTitle({kind: 'calm', event: h.calm, sprint: h.sprint}), '', `<em>${esc(ISV.tagResolved || '')}</em>`);
    return `<div class="wl4" data-testid="saved-notes"${savedTab ? ' hidden' : ''}>${notes.join('') || `<p class="hint">${esc(tx('clues').none)}</p>`}</div>`;
  }
  /* 獨立 Prod Backlog 已併入 Planning，共用單一清單來源 */
  /* 每個 Sprint 最後看到的指標值，存在這台裝置上（rules 的 hist 還沒帶指標） */
  const okrLog = () => { try { return JSON.parse(store.get(OKR)) || {} } catch (e) { return {} } };
  const okrSave = v => { if (tut || v.phase === 'intro') return; const L = okrLog(); L[v.sprint] = Object.assign(Object.fromEntries(v.metrics.map(m => [m.id, m.v])), {debt: v.debt.all}); store.set(OKR, JSON.stringify(L)) };
  /* 舊規則 opts 是陣列（用順序），事件鏈是物件（用 id） */
  const optText = (E, o, bump) => { const t = (((E || {}).opts || {})[o] || {}).t; return typeof t === 'function' ? t(bump ? C(bump).name : '').replace('「」', '') : t };   /* bump＝被擠掉的卡 */
  /* 一則通知的標題；回顧的步驟也用它 */
  /* 看口風先處理、事件還是來了：規則會記「傷害變小」「風險解除」「回報」三則，畫面只留有回報數字的那一則，寫傷害變小的原因 */
  const eased = x => S && (S.news || []).find(y => y.kind === 'saved' && y.part && y.event === x.event && y.sprint === x.sprint);
  const tidy = L => L.filter(x => !(x.kind === 'calm' && !Object.values(x.fx || {}).some(Boolean) || x.kind === 'saved' && x.part) || !L.some(y => y !== x && y.kind === 'calm' && y.event === x.event && y.sprint === x.sprint && Object.values(y.fx || {}).some(Boolean)));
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
    if (x.kind === 'choice') return ['rollback', 'fix', 'ride'].includes(x.opt) ? O[x.opt](nm) : !E ? srcName(x.src) : U().choice(optText(E, x.opt == null ? (x.from || {}).opt : x.opt, (x.from || {}).bump) || E.name);
    if (x.kind === 'calm' && eased(x)) return newsTitle(eased(x));
    if (x.kind === 'calm') return (X().calm || {})[x.event] || T.calm(srcName(x.event || x.src));
    if (x.kind === 'solved') return T.solved(E ? E.name : nm || srcName(x.src));
    if (x.kind === 'bite') return E ? T.bite(E.name) : T.waited(nm);
    if (x.kind === 'event') return T.event(E ? E.name : nm);
    if (x.kind === 'late') return hasKey(O, 'rushLate') ? O.rushLate(C(x.src).name) : srcName(x.src);
    if (x.kind === 'upkeep') return T.upkeep(nm);
    if (x.kind === 'gate') return X().gate.title;
    return x.src === 'spared' ? T.spared : srcName(x.src);
  }
  /* 當初是哪一步 */
  function fromText(f) {
    if (!f || f.step === 'market') return '';
    const T = tx('via'), nm = f.card ? C(f.card).name : '', E = f.event && events()[f.event];
    if (f.step === 'mood') return T.mood(cast(f.who).name, f.how, f.rel, f.line, f.start);
    if (f.step === 'arch') return pickKey(T, 'arch') || '';
    if (f.step === 'daily') return T.daily(E ? E.name : nm, E ? optText(E, f.opt, f.bump) : ((X().bug.opts || {})[f.opt] || {}).t);
    if (['full', 'custom', 'vol'].includes(f.how) && f.step === 'plan') return T[f.how];
    if (f.step === 'release') return f.how === 'hold' ? T.hold(nm) : f.qa === 'bug' ? T.shipBug(nm) : f.qa === 'untested' ? T.shipRaw(nm) : T.ship(nm);
    return !nm ? '' : f.how === 'skip' ? T.skip(nm) : T.did(nm);
  }
  const causes = (v, n, k) => v.rl ? v.news.filter(x => x.sprint === n && x.fx[k]).map(x => { const ex = (x.extra || []).filter(e => e.fx && e.fx[k]).map(e => typeof U().slaExtra === 'function' ? U().slaExtra(signed(e.fx[k])) : `${e.event && events()[e.event] ? events()[e.event].name : srcName(e.event)} ${signed(e.fx[k])}`).join('、'); return `${newsTitle(x)} ${signed(x.fx[k])}${ex ? `（${ex}）` : ''}` }) : news.list.filter(x => x.sprint === n).flatMap(x => x.d || []).filter(([, fx]) => fx[k]).map(([who, fx]) => `${who} ${signed(fx[k])}`);
  /* 趨勢：每輪最後的指標在 hist[].m；技術債還是看本機記的。不讀比現在晚的輪次 */
  const trend = v => { const L = {}; if (!tut) for (const [k, x] of Object.entries(okrLog())) if (+k <= v.sprint) L[k] = x; for (const h of v.hist || []) if (h.m && h.sprint <= v.sprint) L[h.sprint] = Object.assign({}, L[h.sprint], h.m); return L };
  /* 小折線：x 固定 6 輪；大圖把目標和紅線直接寫在線上 */
  function spark(v, k, name, L, max, fail, goal) {
    const at = n => 3 + (n - 1) / (V3.last - 1) * 94, Y = x => 100 - Math.max(0, Math.min(max, x)) / max * 100, G = tx('dash');
    const pts = Object.keys(L).map(Number).filter(n => n <= v.sprint && L[n][k] != null).sort((a, b) => a - b).map(n => ({n, v: L[n][k]}));
    const line = (y, cls) => y ? `<line class="${cls}" x1="0" x2="100" y1="${Y(y)}" y2="${Y(y)}"/>` : '';
    return `<div class="spark spk"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${line(goal, 'gl')}${line(fail, 'fl')}<polyline points="${pts.map(p => at(p.n) + ',' + Y(p.v)).join(' ')}"/></svg>${goal ? `<em class="gt" style="top:${Y(goal)}%">${esc(G.goal)} ${goal}</em>` : ''}${goal && fail ? `<em class="ftg" style="top:${Y(fail)}%">${esc(G.fail)} ${fail}</em>` : ''}${pts.map(p => { const why = causes(v, p.n, k), t = `${U().sprint(p.n)}：${p.v}${why.length ? '｜' + why.join('、') : ''}`;
      return `<button type="button" class="pt${p.n > V3.last / 2 ? ' end' : ''}" style="left:${at(p.n)}%;top:${Y(p.v)}%" aria-label="${esc(name + ' ' + t)}" data-tip="${esc(t)}"></button>` }).join('')}</div>`;
  }
  function dashboard(v) {
    const L = trend(v), G = tx('dash'), IO = IMM().okr || {}, T1 = IO.tier1 || {}, T2 = IO.tier2 || {}, T3 = IO.tier3 || {}, T4 = IO.tier4 || {}, main = x => x.id === 'ren' || x.id === 'gm', w = v.win, q = v.gateReq;
    const layer = (n, t, h) => `<section class="okl okl${n}" data-testid="okr-layer" data-layer="${n}" aria-label="${esc(t || '')}">${h}</section>`;
    let goal = '';
    if (w) {   /* win.have 已含 win.wait，不重複相加；去重只為相容舊規則 */
      const wait = new Set(w.wait || []), burst = new Set(w.burst || []), list = w.have.concat((w.wait || []).filter(id => !w.have.includes(id))), max = w.need.broken, used = v.rl ? w.broken : (q ? q.broken.have : 0), WD = pickKey(U(), 'winDrop') || {};
      const slots = Array.from({length: Math.max(w.need.flow, list.length)}, (_, i) => { const id = list[i]; return id ? `<li class="${burst.has(id) ? 'bst' : wait.has(id) ? 'wait' : 'ok'}" title="${esc(C(id).name)}">${burst.has(id) ? '!' : wait.has(id) ? '⏱' : '✓'}<span class="sr">${esc(C(id).name)}</span></li>` : '<li></li>' }).join('');
      const drop = (w.drop || []).map(d => { const fn = pickKey(WD, d.why); return fn ? `<li>${esc(fn(C(d.id).name))}</li>` : '' }).join('');
      const h = v.health, HT = tx('health'), D = v.dues || [], bad = D.filter(d => d.st === 'broken' || (d.st === 'freed' && d.why === 'over')), free = D.filter(d => d.st === 'freed' && d.why !== 'over'), dueList = bad.length || free.length ? `<ul class="mu">${bad.length ? `<li class="rd">${esc(dueNames(bad))}</li>` : ''}${free.length ? `<li>${esc(dueNames(free))}</li>` : ''}</ul>` : '';
      goal = `<article class="pn goal3"><div class="g1"><b class="${w.have.length >= w.need.flow ? 'ok' : 'wn'}">${esc(flowTxt(w.have.length, w.need.flow, true))}</b><ol class="sl3">${slots}</ol></div>${[...wait].some(id => !burst.has(id)) ? `<p class="mu">${esc(G.wait)}：${[...wait].filter(id => !burst.has(id)).map(id => esc(C(id).name)).join('、')}</p>` : ''}${burst.size ? `<p class="wn" data-testid="okr-burst">${esc(pickKey(G, 'burst') || tx('outcome').boomed)}：${[...burst].map(id => esc(C(id).name)).join('、')}</p>` : ''}${drop ? `<ul class="mu">${drop}</ul>` : ''}<div class="g1"><strong class="${used ? 'rd' : 'mu'}">${used}／${max}</strong><span>${esc(G.broken)}</span><ol class="sl3" role="img" aria-label="${esc(G.left(Math.max(0, max - used)))}">${Array.from({length: max}, (_, i) => `<li class="${i < used ? 'x' : ''}">${i < used ? '✕' : ''}</li>`).join('')}</ol></div>${dueList}${v.ch && v.vol || h ? `<div class="g2">${v.ch && v.vol ? `<span data-testid="okr-vol"><b class="${v.vol.n >= v.vol.max ? 'rd' : ''}">${esc(tx('strip').vol(v.vol.n, v.vol.max))}</b>${info(tx('strip').volTip)}</span>` : ''}${h ? `<span data-testid="okr-health"><b class="${h.lv === 'bad' ? 'rd' : ''}">${esc(`${HT.title}：${HT.lv[h.lv]}`)}</b>${info(`${h.parts.filter(p => p.bad || (p.id === 'debt' && p.n)).map(p => HT[p.id](p.n)).join('・')}。${HT.tip(met(h.hit))}`.replace(/^。/, ''))}</span>` : ''}</div>` : ''}</article>`;
    }
    const near = v.metrics.find(danger), warn = near && T1.headDanger ? `<p class="chip r near">${mic(near.id, 18)}${esc(T1.headDanger(met(near.id)))}</p>` : '';
    const big = v.metrics.filter(main).map(x => { const g = x.goal, t = g == null ? '' : x.v > g ? T2.above && T2.above(x.v - g, g) : x.v < g ? T2.below && T2.below(g - x.v, g) : T2.atGoal && T2.atGoal(g);
      return `<article class="pn kp3 k-${x.id}" id="kpi-${x.id}"><h3>${mic(x.id, 40)}<span>${tt(met(x.id))}</span><b>${x.v}</b></h3>${t ? `<p class="${x.v >= g ? 'ok' : 'wn'}">${esc(t)}</p>` : ''}${spark(v, x.id, met(x.id), L, 100, x.fail, g)}</article>` }).join('');
    const small = v.metrics.filter(x => !main(x)).map(x => `<article class="pn ks3 k-${x.id}${danger(x) ? ' bad' : ''}" id="kpi-${x.id}"><h3>${mic(x.id, 32)}<span>${tt(met(x.id))}</span><b>${x.v}</b></h3><p class="${danger(x) ? 'rd' : 'mu'}">${esc(danger(x) ? (T3.nearFail ? T3.nearFail(x.v - x.fail) : '') : T3.safe || '')}</p>${spark(v, x.id, met(x.id), L, 100, x.fail, null)}</article>`).join('')
      + `<article class="pn ks3 k-debt" id="kpi-debt"><h3>${mic('debt', 32)}<span>${tt(DEBT().name)}</span><b>${v.debt.all}</b></h3><p class="${v.debt.all ? 'wn' : 'mu'}">${esc(v.debt.all && T3.debtCost ? T3.debtCost(v.debt.all) : '')}</p>${spark(v, 'debt', DEBT().name, L, Math.max(window.V3D.debt.max, v.debt.all), null, null)}</article>`;
    const ss = Object.keys(L).map(Number).filter(n => n <= v.sprint).sort((a, b) => a - b);
    const table = ss.length ? `<details class="tbl" data-id="okr-tbl"${open.has('okr-tbl') ? ' open' : ''}><summary class="fold"><span>${esc(G.table)}</span><span aria-hidden="true">▾</span></summary><table class="okrh"><thead><tr><th scope="col"></th>${ss.map(n => `<th scope="col">S${n}</th>`).join('')}</tr></thead><tbody>${v.metrics.map(m => `<tr><th scope="row">${esc(met(m.id))}</th>${ss.map(n => `<td>${L[n][m.id] == null ? '' : L[n][m.id]}</td>`).join('')}</tr>`).join('')}</tbody></table></details>` : '';
    const gate1 = q && v.sprint === v.gateAt ? `<article class="pn gatebox"><h3>${esc(gateWhen(v))}</h3>${reqList(v)}</article>` : '';
    return `<div class="dash okr-dashboard" data-testid="okr-dashboard">${warn}${layer(2, T2.title, big)}${layer(1, T1.title, goal)}${layer(3, T3.title, small)}${layer(4, T4.title, gate1 + newsList(v))}${table}</div>`;
  }

  /* 主管的稱讚：規則只給這一輪的，收過的記在本機（n 整季遞增，不會重複），重新整理也在；ps＝每位主管看到第幾則 */
  const praiseIn = v => { if (!v.praise) return; const L = news.pr = news.pr || [], add = v.praise.filter(p => !L.some(x => x.n === p.n)); if (add.length) { L.push(...add.map(p => ({n: p.n, sprint: p.sprint, id: p.id, who: p.who, card: p.card, num: p.num, phase: p.phase}))); newsSave() } };
  const praiseSeen = id => { const n = Math.max(0, ...(news.pr || []).filter(p => p.who === id).map(p => p.n)); if (n > ((news.ps || {})[id] || 0)) { news.ps = Object.assign({}, news.ps, {[id]: n}); newsSave() } };
  const praiseNew = id => (news.pr || []).some(p => p.who === id && p.n > ((news.ps || {})[id] || 0));
  const praiseSay = (p, k) => { const T = pickKey(pickKey((X().chain || {}).dm, 'praise') || {}, p.id), B = Array.isArray(T) ? T : pickKey(T || {}, p.who) || []; if (!B.length) return ''; const t = B[k % B.length]; return line(typeof t === 'function' ? t(p.card ? C(p.card).name : p.num) : t).text };
  /* 私訊內容：這個人問過的、插播時講過的、你回了什麼，加上他提的需求。全部從決策紀錄重建，重新整理也在 */
  function talkLog(v, id) {
    /* 同一輪照發生順序：口風、開會時的稱讚、私訊、Huddle、Daily、之後的稱讚 */
    const at = {omen: 0, prep: 1, dm: 2, plan: 4, push: 4, huddle: 5, daily: 6}, rank = x => x.src === 'omen' ? 0 : x.pr ? x.id === 'hi' && x.phase === 'prep' ? 3 : at[x.phase] || 7 : at[x.src] || 6;
    const L = [], om = v.omen && (X().omens || {})[v.omen.id], H = (v.hist || []).slice().sort((a, b) => a.sprint - b.sprint);
    const chEv = (window.V3 && V3.chain && V3.chain.events) || {};
    const nth = {};
    for (const h of H) {
      for (const x of h.dm || []) if (x.who === id) { const b = x.role + !!x.ok, k = nth[b] || 0; nth[b] = k + 1; L.push({s: h.sprint, src: 'dm', me: true, t: C(x.card).name}); for (const t of dmReply(x, id, k, h.sprint)) L.push({s: h.sprint, src: 'dm', t}) }
      const p = h.push; if (p) { const drop = pushDrop(v, p.card), d = drop && line(drop), from = d ? d.who : p.who; if (from === id && d) L.push({s: h.sprint, src: 'huddle', t: d.text}); if (p.who === id) { L.push({s: h.sprint, src: 'huddle', me: true, t: pushSay(p)}); const re = (PU().re[id] || {})[p.power === 'later' || p.opt === 'later' ? 'later' : p.power]; if (re) L.push({s: h.sprint, src: 'huddle', t: line(re).text}) } }
      for (const e of h.events || (h.event ? [h.event] : [])) {
        const ev = e && events()[e.id]; if (!ev) continue;
        const said = evLines(ev, (e.cause || {}).card).map(line).filter(x => x.who === id), B = v.ch ? moodEv(e) : null, evSrc = v.ch && chEv[e.id] && chEv[e.id].huddle ? 'huddle' : 'daily';
        if (B && B.who === id) L.push({s: h.sprint, src: evSrc, ev: {lv: B.lv, art: (B.lv === 'hi' ? 'sc-bond-' : 'sc-tense-') + id, name: ev.name}});
        if (!said.length) continue;
        said.forEach(x => L.push({s: h.sprint, src: evSrc, t: x.text})); const t = optText(ev, e.opt, e.bump); if (t) L.push({s: h.sprint, src: evSrc, me: true, t});
      }
    }
    if (tut) tutAsk.filter(x => x.who === id).forEach((x, k) => { const n = ((v.cards.find(c => c.id === x.card) || {}).need || []).find(n => n.who === id) || {}; L.push({s: v.sprint, src: 'dm', me: true, t: C(x.card).name}); for (const t of dmReply({role: n.role, ok: true}, id, k, v.sprint)) L.push({s: v.sprint, src: 'dm', t}) });
    const pk = {}; for (const p of v.ch && !tut ? news.pr || [] : []) if (p.who === id) { const k = pk[p.id] || 0; pk[p.id] = k + 1; L.push({s: p.sprint, src: 'dm', pr: true, id: p.id, phase: p.phase, t: praiseSay(p, k)}) }
    if (om && line(om).who === id) L.unshift({s: v.sprint, src: 'omen', t: line(om).text, hint: hintTxt(v)});   /* 口風是這一輪開頭聽到的，排在這一輪的私訊前面 */
    return L.filter(x => x.t || x.ev).sort((a, b) => a.s - b.s || rank(a) - rank(b));
  }
  /* 對話：同一輪同一場合一個日期列；頭像只放在一串的最後一則 */
  const logRows = (L, id, rp) => { const D = IMM().dm || {}, src = pickKey(D, 'src') || {}; let was = '';
    return L.map((x, i) => { const day = x.s + x.src, n = L[i + 1], last = !n || !!n.me !== !!x.me || n.s + n.src !== day || !!n.ev, head = day === was ? '' : `<p class="dy5">${esc(U().sprint(x.s))}${x.src && hasKey(src, x.src) ? ` ${esc(src[x.src])}` : ''}</p>`; was = day;
      if (x.ev) return `${head}<article class="ev5 ${x.ev.lv}">${has(x.ev.art) ? `<img src="${ART}${x.ev.art}.webp" alt="">` : ''}<p><b>${esc(((D.mood || {})[x.ev.lv] || {}).icon || '')} ${esc(D.moodEv || '')}</b>${esc(x.ev.name)}</p></article>`;
      const av = last || !x.me ? face(x.me ? 'pm' : id, 32, x.me ? 'neutral' : rp.mood) : '<i class="gap5"></i>';
      return `${head}<div class="ms5${x.me ? ' me5' : ''}">${x.me ? '' : av}<p class="bub${x.me ? ' mine' : ''}">${x.me ? esc(x.t) : tt(x.t)}</p>${x.me ? av : ''}</div>${x.hint ? `<p class="hint" data-testid="omen-hint">${esc(x.hint)}</p>` : ''}` }).join('') };
  const tutWho = v => (((v.cards.find(c => c.id === 'B02') || {}).need || [])[0] || {}).who || 'cs';   /* 教學要先談的主管，跟著卡片走 */
  /* 教學局的規則沒有私訊，給私訊視窗補上同樣的欄位，畫面和正式局同一套 */
  const tutDm = v => { const max = v.aligns.max, left = max - new Set(tutAsk.map(x => x.who)).size, did = (c, n) => n.aligned || tutAsk.some(x => x.card === c.id && x.who === n.who);
    return Object.assign({}, v, {ch: true, dm: {left, max, same: max, who: team(v).map(id => ({id, n: tutAsk.filter(x => x.who === id).length, offers: v.cards.filter(c => c.from === id && c.st === 'open' && c.kind !== 'debt')}))}, cards: v.cards.map(c => Object.assign({}, c, {need: c.need.map(n => Object.assign({}, n, {why: did(c, n) ? 'card-done' : left > 0 || tutAsk.some(x => x.who === n.who) ? null : 'dm-max'}))}))}) };
  /* 主管私訊（跟頻道同層切換）：勾最多 3 張卡一起問，勾選不扣次數；按送出才扣 1 次。默契三級，不寫數字 */
  function dmWin(v, id) {
    if (tut) v = tutDm(v);
    const p = v.people.find(x => x.id === id) || {}, rp = rapportOf(p), IDM = IMM().dm || {}, M = (IDM.mood || {})[rp.key] || {}, free = dmFree(v);
    const his = v.dm ? ((v.dm.who || []).find(x => x.id === id) || {}).offers || [] : v.cards.filter(c => c.kind !== 'debt' && (c.st === 'open' || c.st === 'in') && c.from === id);
    const L = talkLog(v, id), off = t => `<div class="in5 off5"><span>${esc(t)}</span></div>`;
    let composer = '';
    if (v.ch) {
      const mine = c => c.need.find(n => n.who === id) || {}, talked = c => mine(c).why === 'card-done';
      const openPrep = v.phase === 'prep', list = openPrep ? v.cards.filter(c => c.st === 'open' && c.kind !== 'debt' && c.need.some(n => n.who === id)) : [];
      const same = v.dm.same || 3, room = Math.max(0, same - (((v.dm.who || []).find(x => x.id === id) || {}).n || 0)), cur = (dmDraft[id] || []).filter(k => list.some(c => c.id === k && mine(c).why === null)).slice(0, room);
      if (cur.length) dmDraft[id] = cur; else delete dmDraft[id];
      if (!openPrep) composer = off(U().dmClosed);
      else if (!list.length) composer = off(U().dmNone);
      else if (list.every(c => mine(c).why !== null && !freeWhy(mine(c)))) { const no = list.map(mine).find(n => n.why !== 'card-done'); composer = off(no ? WHY(no.why) : IDM.doneTag || U().talked) }   /* 沒有能勾的了：收成一行，把位置讓給回覆 */
      else {
        const roleOf = c => { const n = mine(c); return n.soft ? U().soft : tx('role')[n.role] || '' }, rank = c => mine(c).why !== null ? 2 : prepNow(v, c) ? 0 : 1;
        const chips = list.filter(c => !talked(c) || freeWhy(mine(c))).sort((a, b) => rank(a) - rank(b)).map(c => { const nm = esc(C(c.id).name);
          if (mine(c).why !== null) return `<button type="button" class="dm-chip" disabled><b>${nm}</b><small>${talked(c) ? esc(freeWhy(mine(c)) || IDM.doneTag || U().talked) : esc(WHY(mine(c).why))}</small></button>`;
          const on = cur.includes(c.id), full = !on && cur.length >= room;
          return btn(`<i class="ck5" aria-hidden="true">${on ? '✓' : ''}</i><b>${nm}</b><small data-testid="dm-chip-meta">${c.sp} SP ${topGain(c)}${roleOf(c) ? `<em>${esc(roleOf(c))}</em>` : ''}</small><span class="sr">${needText(c, id)}</span>`, {ui: 'dm-preview', testid: 'dm-preview', who: id, card: c.id, off: !full}, `dm-chip${on ? ' on sel' : ''}`).replace('<button', `<button aria-pressed="${on}"`) }).join('');
        const send = `${ico('nav-share')}<span class="sr">${esc(IDM.send ? IDM.send(v.dm.left, v.dm.max) : '')}</span>`;
        composer = `<header><b>${esc(IDM.pickShort || IDM.pickTitle || '')}</b><span class="mu">${esc(IDM.freeNote ? IDM.freeNote(same) : '')}</span></header><div class="cs4" data-keep="cs4">${chips}</div>${cur.length
          ? `<div class="in5 on5"><span class="dm-preview-txt">${esc((IDM.previewCard || String)(cur.map(k => C(k).name).join('、')))}</span>${btn(`<span aria-hidden="true">✕</span><span class="sr">${esc(IDM.cancel || '')}</span>`, {ui: 'dm-cancel', who: id}, 'cx5')}${btn(send, {a: tut ? 'align' : 'dm', card: cur[0], cards: cur.join(), who: id}, 'snd5')}</div>`
          : `<div class="in5"><span class="mu">${esc(IDM.previewIdle || '')}</span><button type="button" class="snd5" disabled aria-label="${esc(IDM.send ? IDM.send(v.dm.left, v.dm.max) : '')}">${ico('nav-share')}</button></div>`}`;
      }
      composer = `<div class="cp5 dm-composer">${composer}</div>`;
    }
    const offers = his.length ? `<details class="dm-offers" data-id="dm-offers"${open.has('dm-offers') ? ' open' : ''}><summary>${esc(U().asked)}<b>${his.length}</b><i aria-hidden="true">▾</i></summary><div class="dm-offer-list">${his.map(c => btn(`${esc(C(c.id).name)}<small>${c.sp} SP</small>`, {ui: 'ticket', id: c.id}, 'ofr')).join('')}</div></details>` : '';
    const left = free && v.ch && v.dm && v.dm.max ? `<b class="dm-left-mob" data-testid="dm-left">${esc(IDM.leftTag ? IDM.leftTag(v.dm.left, v.dm.max) : `${v.dm.left}／${v.dm.max}`)}</b>` : '';
    const sw = team(v).map(w => { const q = v.people.find(x => x.id === w) || {}; return btn(`${face(w, 40, rapportOf(q).mood)}${light(free)}<span>${esc(cast(w).name)}</span>${dmUnread(v, w) ? '<i class="dot" aria-hidden="true"></i>' : ''}`, {ui: 'dm', id: w}, w === id ? 'on' : '').replace('<button', `<button aria-current="${w === id ? 'page' : 'false'}"`) }).join('');
    return `<div class="chat dm-panel" data-testid="chat" data-who="${esc(id)}"><nav class="who5 sw3" data-testid="who5">${sw}</nav>
      <section class="dmL">${bodyPic(v, id)}<header class="dmhd"><div class="dmn"><small>${esc(cast(id).role)}</small><h1 tabindex="-1">${esc(cast(id).name)}</h1></div><div class="rp5" data-testid="rapport" data-level="${rp.lv}"><span class="tg5 ${rp.cls}">${esc(M.label || '')}</span>${moodSteps(rp, id)}</div><p class="stt3 ${free ? 'go' : 'no'}">${light(free)}<span>${esc(dmState(v))}</span>${left}</p></header></section>
      <section class="dmR"><div class="dm-log log5">${L.length ? logRows(L, id, rp) : `<p class="hint">${esc(tx('noChat') || IDM.empty)}</p>`}${dmKbTip(v, id, p)}</div>${offers}${composer}</section>${btn(`<span aria-hidden="true">✕</span><span class="sr">${esc((IMM().settings || {}).close || '')}</span>`, {ui: 'unchat', id}, 'x5')}</div>`;
  }
  const tpop = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'tpop'})); tpop.setAttribute('role', 'dialog'); tpop.hidden = true;
  let tpopBy = null;
  function openTerm(b) {
    const T = (window.V3L || {}).terms || {}, N = window.CONCEPTS || {}, k = b.dataset.k, was = tpopBy === b; closeTerm(); if (was) return;
    const link = id => `<a href="${kbHref(id)}" target="_blank" rel="noopener">${esc(pickKey(U(), 'seeKb') || tx('menu').learn)} <span aria-hidden="true">↗</span></a>`;
    const item = (name, short, id) => `<b>${esc(name)}</b>${short ? `<p>${esc(short)}</p>` : ''}${id ? link(id) : ''}`;
    tpop.innerHTML = k ? item(k, T[k].short, T[k].concept) : String(b.dataset.kb).split(',').map(id => item(N[id], (Object.values(T).find(t => t.concept === id) || {}).short, id)).join('');
    tpop.setAttribute('aria-label', k || b.textContent); tpop.hidden = false; tpopBy = b; term = '1'; b.setAttribute('aria-expanded', 'true');
    tpopAt(b);
  }
  function tpopAt(b) {
    const r = b.getBoundingClientRect(), w = tpop.offsetWidth, h = tpop.offsetHeight, up = r.top - h - 8;
    tpop.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left + Math.min(r.width, 160) / 2 - w / 2)) + 'px';
    tpop.style.top = (up > 12 ? up : Math.min(innerHeight - h - 12, r.bottom + 8)) + 'px';
  }
  /* B19：缺口標籤。那場會現在開得了就直接進挑卡並選好這張；開不了只說用什麼查和原因 */
  function openGap(b) {
    const v = S && V3.view(S), c = v && v.cards.find(x => x.id === b.dataset.id); if (!c) return;
    const m = v.meets.find(x => x.id === (c.gapk || DIM[c.gapt])), prepNow = v.phase === 'prep' && c.st === 'open';
    if (prepNow && m && m.can) { closeTerm(); if (chan !== 'main') go('main'); huddle = false; meet = m.id; meetCard = c.id; render(true); const e = app.querySelector('.pk4.sel'); if (e) e.focus({preventScroll: true}); return }
    const was = tpopBy === b; closeTerm(); if (was) return;
    tpop.innerHTML = `<b>${esc(gapt(c).name)}</b><p>${esc([gapt(c).where, prepNow && m && meetWhy(m)].filter(Boolean).join(''))}</p>`;
    tpop.setAttribute('aria-label', gapt(c).name); tpop.hidden = false; tpopBy = b; term = '1'; b.setAttribute('aria-expanded', 'true'); tpopAt(b);
  }
  document.addEventListener('scroll', () => closeTerm(), true);
  /* 說明框靠右邊時改成往左展開，才不會被畫面切掉 */
  for (const t of ['pointerover', 'focusin']) document.addEventListener(t, e => { const b = e.target.closest && e.target.closest('[data-tip]'); if (b) b.classList.toggle('tip-r', b.getBoundingClientRect().left + 200 > innerWidth) });
  const chatBox = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'chats'}));
  function drawChats() { chatBox.innerHTML = '' }
  const isSettle = x => x && (['upkeep', 'late'].includes(x.kind) || ['drift', 'expect', 'custom'].includes(x.src));
  const settleLabel = () => U().roundSettle || '';
  const isBufNoEv = x => x && x.kind === 'saved' && !x.event && x.why && x.why.kind === 'buffer';
  /* 一輪一張：規則的通知在前，本機記的攻防回應、連動接在後面，每輪結算分開列 */
  const newsList = v => { const rounds = [...new Set(v.news.concat(news.list).map(x => x.sprint))].sort((a, b) => b - a);
    return rounds.length ? rounds.map(n => { const mine = tidy(v.news.filter(x => x.sprint === n)), extra = news.list.filter(x => x.sprint === n);
      const G = new Map(); for (const x of mine.filter(x => !isSettle(x))) { const k = x.grp || 'n' + x.n; G.set(k, (G.get(k) || []).concat(x)) }   /* 同一張卡同一輪合成一則（規則給 grp），數字加總 */
      const settled = mine.filter(isSettle), srow = settled.length ? settleRow(v, settled, 'why-st' + n) : '';
      const li = g => { const x = g[0], sum = {}, id = 'why-n' + x.n; for (const y of g) for (const [k, q] of Object.entries(y.fx || {})) sum[k] = (sum[k] || 0) + q;
        const why = g.map((y, i) => [i ? newsTitle(y) + (Object.values(y.fx || {}).some(Boolean) ? `（${effects(y.fx)}）` : '') : '', extraText(y), diffWhy(y.diff), ['bite', 'bug', 'solved'].includes(y.kind) && fromText(y.from) && U().because(y.from.sprint, fromText(y.from))]).flat().filter(Boolean).map(t => `<p>${tt(t)}</p>`).join(''), fx = fxChips(sum);
        return `<li class="${['calm', 'solved', 'saved'].includes(x.kind) ? 'ok' : ''}"><b>${tt(newsTitle(x))}</b>${fx || why ? `<span class="fx"><span class="sr">${esc(effects(sum))}</span>${fx}${why ? whyBtn(id) : ''}</span>` : ''}${why ? whyBox(id, why) : ''}</li>` };
      return `<article class="pn noti${n === v.sprint ? ' now' : ''}" data-testid="noti-list"><h3><i aria-hidden="true">${n}</i>${esc(U().sprint(n))}${gateTag(v, n)}</h3>${G.size ? `<ul class="why">${[...G.values()].map(li).join('')}</ul>` : ''}${extra.map(x => x.html).join('')}${srow || (settled.length ? `<ul class="why settle">${settled.map(x => li([x])).join('')}</ul>` : '')}</article>` }).join('') : `<p class="hint">${esc(tx('noNoti'))}</p>` };
  const newcomers = v => {
    const NC = IMM().newcomers || {}, cards = NC.cards || [];
    const media = [['sc-huddle-ask', 'design-hi'], ['v3-scenario', 'eng-hi'], ['sc-huddle-daily', 'sales-hi'], ['sc-release-faceoff', 'ceo-hi']];
    let big = 0; const step = c => /^STEP/.test(c.step), grid = [...cards.filter(step), ...cards.filter(c => !step(c))].map(c => { if (!step(c)) return `<article class="nc-big nc-sm"><div class="nc-body"><span class="face">${ico(c.icon || 'act-write')}</span><div><h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p></div></div></article>`;   /* 機制說明：一個圖示一段話，不放場景圖 */
      const [bg, av] = media[big++ % media.length];
      return `<article class="nc-big"><div class="pic" style="background-image:url(${ART}${bg}.webp)"><span class="step-num">${esc(c.step)}</span></div><div class="nc-body"><img class="face" src="${ART}${av}.webp" alt="" width="38" height="38"><div><h3>${esc(c.title)}</h3><p>${esc(c.desc)}</p></div></div></article>` }).join('');
    return `<div class="nc-head"><p class="pin">${ico('sl-pin')}${esc(X().newcomers.pinned)}</p><span class="hint">${esc(NC.tutHint || '')}</span></div><div class="nc-grid">${grid}</div>${winBox()}`;
  };
  const PAGES = {okr: v => `<h1 class="sr" tabindex="-1">${esc(chanName('okr', v))}</h1>${dashboard(v)}`, saved: v => savedPage(v), new: v => `<h1 class="sr" tabindex="-1">${esc(chanName('new', v))}</h1>${newcomers(v)}`};
  const page = v => chan === 'dm' ? {cls: 'stage-dm', bg: 'sc-huddle-daily', html: `<section class="dm-page">${dmWin(v, dmWho || team(v)[0])}</section>`} : chan === 'plan' || chan === 'backlog' ? {html: plan(v, {readonly: true})} : {html: `<section class="chanpage pg-${chan}">${PAGES[chan](v)}</section>`};
  /* 正式會議（Meeting）：大立繪＋氣泡撐滿、底欄含主 CTA。非正式會面（Huddle）：角落小視窗 */
  /* 必修 8：結束會議後才給主管回應。only：h＝只算 Huddle 那幾件，rest＝Huddle 以外 */
  const meetReplies = (v, only) => dailyItems(v).map((it, k) => ({it, k})).filter(({it, k}) => it.pick == null && picks[k] != null && (only === 'h' ? it.huddle : only === 'rest' ? !it.huddle : true)).map(({it, k}) => { const c = dailyCard(v, it), o = c.opts[picks[k]], x = o && o.re && line(o.re); return x ? {kind: 'reply', re: o.re, ev: c.name, html: `<b class="mn-src">${esc(cast(x.who).name)}</b><span data-testid="meet-response">${esc(x.text)}</span>`} : null }).filter(Boolean);
  /* 必修 2：上一輪的決定這一輪才回來的結果（上線結果、炸開、客戶等太久），另外一張卡，不接在 Huddle 回答後面 */
  const lateNews = (v, x) => !!v && v.rl && x.sprint === v.sprint && !!x.from && x.from.sprint < v.sprint && ['result', 'bug', 'bite'].includes(x.kind) && Object.values(x.fx || {}).some(Boolean);
  const meetNoticeBar = () => {
    if (!meetNotice.some(x => x.kind !== 'reply' || !repUsed)) return '';
    const reps = meetNotice.filter(x => x.kind === 'reply' && !repUsed), fxs = meetNotice.filter(x => x.kind !== 'reply'), shown = reps.concat(fxs.slice(0, 2)), rest = fxs.length - Math.min(2, fxs.length);
    const moreFn = pickKey(U(), 'toastMore'), moreTxt = rest > 0 && typeof moreFn === 'function' ? moreFn(rest) : '';
    const moreBtn = moreTxt ? `<button type="button" class="mn-more" data-ui="chan" data-id="okr">${esc(moreTxt)}</button>` : '';
    return `<div class="meet-notice" role="status" data-testid="meet-notice">${shown.map((x, i) => `<div class="mn-row mn-${esc(x.kind)}"${x.kind === 'reply' ? '' : ' data-testid="meet-delta"'}>${x.html}${i === shown.length - 1 ? moreBtn : ''}</div>`).join('')}</div>`;
  };
  /* 這一輪的畫面：開會和排卡用整個工作區；Daily、Release、Review、發布檢查是會議 */
  function scene(v) {
    const M = (title, bg, r, mini) => Object.assign({meet: true, title, bg, mini: !!mini}, r);
    if (v.phase === 'prep') return prep(v);
    if (v.phase === 'plan') return {html: plan(v)};
    if (v.phase === 'daily') { const now = dailyNow(v), d = daily(v); return now.mini ? M(dailyCard(v, now.list[0].it).name, 'sc-huddle-ask', d, true) : M(meeting('daily').name, 'sc-huddle-daily', d) }
    if (v.phase === 'push') return M(PU().title, 'sc-huddle-ask', push(v), true);
    if (v.phase === 'release') return M(tx('huddle').release, 'sc-huddle-release', v.result ? review(v, U().released) : release(v));
    if (v.phase === 'review') return M(meeting('review').name, 'sc-huddle-review', review(v));
    return M(X().gate.title, 'sc-huddle-review', gate(v));
  }
  /* 決定：左邊時間軸挑一輪，右邊看那一輪排了什麼、決定了什麼、結果如何；手機就地展開 */
  function history(v) {
    const H = v.hist || [], L = tx('hist'), ISV = IMM().saved || {}, RT = ISV.roundTag || {}, RS = ISV.roundStatus || {}, PT = ISV.parts || [], ns = H.map(h => h.sprint);
    const nm = id => esc(C(id).name), ST = {done: tx('outcome').done, stopped: U().stopped, in: (IMM().sp || {}).used};
    const cur = roundAt === 0 ? 0 : ns.includes(roundAt) ? roundAt : ns.length ? Math.max(...ns) : 0;
    const gateOf = h => h.gate != null ? h.gate : (v.gates && Object.prototype.hasOwnProperty.call(v.gates, h.sprint) ? v.gates[h.sprint] : null);
    const burst = (h, p) => { const rel = (h.release || []).find(r => r.card === p.card); return p.blown || (rel && rel.boom) || null };
    const stOf = h => { const g = gateOf(h), past = h.sprint < v.sprint || v.phase === 'end' || (h.sprint === v.sprint && !!(v.result && v.result.settled)); return g === true ? 'pass' : g === false ? 'fail' : past ? 'done' : 'now' };
    const detail = h => { const S0 = [[], [], []], add = (k, t, x) => { if (x) S0[k].push(`<dt>${t}</dt><dd>${x}</dd>`) }, e = h.event, U0 = h.unaligned || [], hit = id => U0.find(u => u.card === id), R = h.release || [], relOf = id => R.find(r => r.card === id);
      add(0, L.meets, (h.meets || []).map(m => esc(meeting(m.id).name) + (m.card ? `（${nm(m.card)}${m.deep ? `・${esc(U().deepHist)}` : ''}${m.tired || m.miss ? '・✕' : ''}）` : '')).join('、'));
      add(0, U().dmHist, (h.dm || []).map(x => `${esc(cast(x.who).name)}：${nm(x.card)}${x.role === 'help' ? `（${esc(x.ok ? U().helpOk || '✓' : U().helpNo || U().disagree)}）` : x.role ? (x.ok ? ' ✓' : `（${esc(U().disagree)}）`) : `（${esc(U().wrongOne)}）`}`).join('<br>'));
      add(0, L.plan, (h.plan || []).map(p => { const rel = relOf(p.card), boom = burst(h, p), t = hit(p.card) ? tx('align').short[hit(p.card).how] : boom ? tx('outcome').boomed : rel && (rel.how === 'rejected' || rel.how === 'blocked') ? tx('outcome')[rel.how] : p.st === 'held' ? tx('outcome').held : ST[p.st], bad = hit(p.card) || boom || (rel && ['rejected', 'blocked'].includes(rel.how));
        return `<span class="ln4">${String(p.card).startsWith('D-') ? `<img class="face dbt" src="${ART}m-debt.webp" alt="">` : face((v.cards.find(c => c.id === p.card) || {}).from || 'eng', 32)}<b>${nm(p.card)}</b>${t ? chip(esc(t), bad ? 'r' : p.st === 'done' ? 'g' : 'w') : ''}${p.over && typeof pickKey(U(), 'overEased') === 'function' ? `<small>${esc(U().overEased(p.over, 0))}</small>` : ''}${boom ? `<small>${esc(U().boomAt(boom))}</small>` : p.truth && p.st === 'done' ? `<small>${tt(truth(p.truth).signal)}</small>` : ''}</span>` }).join(''));
      add(0, DEBT().name, (h.pay || []).map(nm).join('、'));
      add(1, L.push, h.push && `${esc(cast(h.push.who).name)}・${nm(h.push.card)}<span class="an4">${esc(pushSay(h.push))}</span>`);
      add(1, L.bet, h.bet && `${nm(h.bet.card)}：${esc(stopText(h.bet.card, h.bet.stop))}${h.bet.hit == null ? '' : h.bet.hit ? ' ✓' : ' ✕'}`);
      add(1, L.event, (h.events || (e ? [e] : [])).map(e => { const ev = events()[e.id] || {name: srcName(e.id), opts: []}, ct = e.cause && causeText(e.cause), a = optText(ev, e.opt, e.bump); return `${esc(ev.name)}${a ? `<span class="an4">${tt(a)}</span>` : ''}${ct ? `<small>${tt(ct)}</small>` : ''}` }).join('<br>'));
      add(1, tx('news').bugTitle, (h.bugs || []).map(b => `${nm(b.card)}<span class="an4">${esc(((X().bug.opts || {})[b.opt] || {}).t)}</span>`).join('<br>'));
      add(1, tx('steps').release, R.map(r => `${nm(r.card)}：${esc(tx('outcome')[{ship: 'launched', hold: 'held'}[r.how] || r.how])}${r.boom ? `<small>${esc(U().boomAt(r.boom))}</small>` : ''}`).join('<br>'));
      add(2, L.calm, h.calm && esc((X().calm || {})[h.calm] || srcName(h.calm)));
      const proms = (v.cards || []).filter(c => c.promise && ((c.promise.st !== 'open' && c.promise.due === h.sprint) || (c.promise.st === 'open' && c.promise.at === h.sprint)));
      add(2, esc(U().cardsT), proms.map(c => `${nm(c.id)}：${esc(promiseText(c.promise, h.sprint))}`).join('<br>'));
      add(2, tx('align').missed, U0.map(u => `${nm(u.card)}：${names(u.who)}`).join('<br>'));
      const g = gateOf(h), pv = (H.find(x => x.sprint === h.sprint - 1) || {}).m, mt = h.m ? `<div class="mt5">${v.metrics.map(m => { const d = pv ? h.m[m.id] - pv[m.id] : 0; return `<span title="${esc(met(m.id))}">${mic(m.id, 28)}<em>${esc(mshort(m.id))}</em><b>${h.m[m.id]}</b>${d ? `<strong class="${d < 0 ? 'rd' : 'ok'}">${num(d)}</strong>` : ''}</span>` }).join('')}</div>` : '';
      const body = S0.map((r, k) => r.length || (k === 2 && mt) ? `<section><h2>${esc(PT[k] || '')}</h2>${r.length ? `<dl class="dt">${r.join('')}</dl>` : ''}${k === 2 ? mt : ''}</section>` : '').join('');
      return `<article class="dt4"><header><h2>${esc(U().sprint(h.sprint))}</h2>${g == null ? '' : chip(`${esc(L.gate)} ${esc(g ? RS.pass || '' : RS.fail || '')}`, g ? 'g' : 'r')}</header>${body || `<p class="hint">${esc(stOf(h) === 'now' ? RS.now : L.none)}</p>`}</article>` };
    const node = n => { const h = H.find(x => x.sprint === n), on = h && n === cur, tag = n === 1 ? RT.start : n === V3.last ? RT.final : GATES.includes(n) ? RT.gate : '', title = tag && ISV.roundTitle ? ISV.roundTitle(n, tag) : U().sprint(n);
      if (!h) return `<div class="nd4 ${n === v.sprint ? 'nw4' : 'ft4'}"><i>${n}</i><b>${esc(title)}</b><span>${esc(n === v.sprint ? RS.now : ISV.future || '')}</span></div>`;
      const st = stOf(h), done = (h.plan || []).filter(p => p.st === 'done').length, rel = (h.release || []).filter(r => ['rejected', 'blocked'].includes(r.how)).map(r => r.card), back1 = new Set(rel.concat((h.unaligned || []).map(u => u.card))).size;
      const sum = st === 'now' ? RS.now : `${ISV.count ? ISV.count(done, back1) : done}${st === 'pass' || st === 'fail' ? `・${RS[st]}` : ''}`;
      return btn(`<i>${n}</i><b>${esc(title)}</b><span>${esc(sum)}</span><em aria-hidden="true">${on ? '▴' : '▾'}</em>`, {ui: 'round', k: n}, `nd4 ${st === 'now' ? 'nw4' : st === 'fail' ? 'dn4 fl4' : 'dn4'}${on ? ' on' : ''}`).replace('<button', `<button aria-expanded="${!!on}"`) + (on ? detail(h) : '') };
    return `<div class="tm4" data-testid="saved-timeline"${savedTab ? '' : ' hidden'}>${Array.from({length: V3.last}, (_, i) => node(i + 1)).join('')}</div>`;
  }
  const savedPage = v => { const T = (IMM().saved || {}).tabs || [tx('clues').title, tx('hist').title]; return `<h1 class="sr" tabindex="-1">${esc(chanName('saved', v))}</h1><div class="tl1"><div class="seg" role="group" aria-label="${esc(chanName('saved', v))}">${T.map((t, i) => btn(esc(t), {ui: 'savetab', k: i}, savedTab === i ? 'on' : '').replace('<button', `<button aria-pressed="${savedTab === i}"`)).join('')}</div></div>${clues(v)}${history(v)}` };
  function menu() {
    const M = tx('menu'), ST = IMM().settings || {}, nLearn = Object.keys(window.CONCEPTS || {}).length || 192;
    const sw = (k, tid, on, infoObj) => `<div class="set-row"><div><b>${esc(infoObj.label)}</b><small>${esc(infoObj.desc)}</small></div><button type="button" class="sw${on ? ' on' : ''}" data-ui="pref" data-k="${k}" data-testid="${tid}" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${esc(infoObj.label)}"></button></div>`;
    const snd = ST.sound || {label: '', desc: ''}, mot = ST.motion || {label: '', desc: ''};
    const learnTxt = ST.learn ? (ST.learn.labelCount ? ST.learn.labelCount(nLearn) : ST.learn.label) : M.learn;
    return `<div class="set-body">${sw('sound', 'sound-toggle', !!prefs.sound, snd)}${sw('reduceMotion', 'reduce-motion', !!prefs.reduceMotion, mot)}<div class="set-links">${btn(`${ico('milestone')}${esc((ST.tut || {}).label || M.tut)}`, {ui: 'tut'}, 'gbtn sm wide')}<a class="btn gbtn sm wide" href="learn.html?from=game" target="_blank" rel="noopener">${ico('nav-learn')}${esc(learnTxt)}</a>${btn(`${ico('mail')}${esc((ST.report || {}).label || M.report)}`, {ui: 'panel', id: 'report'}, 'gbtn sm wide')}${feedback('wide')}${btn(`${ico('nav-home')}${esc(tut ? tx('home').exit : ((ST.home || {}).label || M.home))}`, {ui: 'home'}, 'gbtn ghost sm wide')}</div>${tut ? '' : `<p class="hint">${esc((ST.home || {}).desc || M.keep)}</p>`}</div>`;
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
    if (id === 'team' && S) return (v => openChat(tut ? tutWho(v) : team(v)[0]))(V3.view(S));
    if (!panel) opener = id; panel = id; report = '';
    render(); drawPanel(); layer.querySelector('h2').focus();
  }
  function go(id) {
    if (id === 'backlog') id = 'plan';
    chan = id; dmWho = null; meTip = false; chats = []; dmDraft = {}; if (id === 'okr') { news.seen = newsCount(); newsSave(); meetNotice = []; toast([]) } if (id === 'saved') clueKeys(V3.view(S)).forEach(k => known.add(k));
    render(true); drawChats();
  }
  function openTicket(id) {
    const v = S && V3.view(S), onPlan = v && (chan === 'plan' || (chan === 'main' && v.phase === 'plan'));
    if (panel) { panel = null; drawPanel() }
    if (onPlan) {
      if (chan === 'plan' && planView === 'matrix') { matCard = matCard === id ? null : id; return render(), focusSel() }
      const k = 'tk-' + id; open.has(k) ? open.delete(k) : open.add(k); return render();
    }
    flt = 'all'; open.add('tk-' + id); matCard = id;
    if (v && v.cards.some(c => c.id === id && c.st !== 'open' && c.st !== 'in')) open.add('plan-arch');
    go(v && v.phase === 'plan' && v.cards.some(c => c.id === id && (c.st === 'open' || c.st === 'in')) ? 'main' : 'plan');
    const t = app.querySelector(`[data-ui=ticket][data-id="${id}"]`); if (t) { t.scrollIntoView({block: 'center'}); t.focus({preventScroll: true}) }
  }
  /* 9：矩陣點泡泡，詳情捲到看得見 */
  const focusSel = () => { const d = app.querySelector('.mat-detail'); if (d) d.scrollIntoView({block: 'nearest'}) };
  function openChat(id) { if (panel) { panel = null; drawPanel() } chan = 'dm'; dmWho = id; meTip = false; if (S) dmSeen[id] = talkN(V3.view(S), id); render(true); drawChats() }
  function closePanel() { if (!panel) return; const targetId = opener === 'report' ? 'menu' : opener; panel = null; drawPanel(); const b = [...app.querySelectorAll(`[data-ui=panel][data-id="${targetId}"]`)].find(x => x.getClientRects().length > 0) || app.querySelector('h1'); if (b) b.focus() }

  /* 教學：一次只提示一件事，並標出要按的地方 */
  const TUT = {start: '這是一個 Sprint 的縮小版，跟著做一次。', prep: '先開會查清楚再排。按「使用者訪談」挑一張卡。', go: '查到了。現在去排 Sprint。', put: '點數有限。按「排進來」挑要做的。', lock: '都選好了，按「定案」。', daily: '做到一半有突發狀況，選一個回法。', review: '看結果。', end: '教學完成。'};
  /* 打開別的頁：還是講目前這一步，只把要按的地方換成「回到這一輪」 */
  function coach(v) { if (!tut || v.phase === 'end') return null; const was = chan; if (was === 'main' || was === 'dm' && v.phase === 'prep') return coachAt(v); chan = 'main'; const c = coachAt(v); chan = was; return c && Object.assign(c, {sel: '[data-ui=back-main]'}) }
  function coachAt(v) {
    const narrow = window.matchMedia('(max-width:899px)').matches, T = Object.assign({}, TUT, X().tut || {});
    const at = (k, sel, n) => ({text: T[k], sel: narrow && !v.rl && n != null && n !== step ? `[data-ui=step][data-i="${n}"]` : sel});
    /* 固定示範：訪談查 B02 → 私訊要點頭的主管談 B02 → 排 B02、B08 → 定案 → 用 B02 回業務 → 突發選第 2 個。按別的也會被帶回來 */
    const card = id => v.cards.find(c => c.id === id) || {};
    const W = tutWho(v), asked = tutAsk.some(x => x.card === 'B02' && x.who === W), needDm = (card('B02').need || []).some(n => n.who === W && !n.aligned) && !asked, dm = T.dm ? 'dm' : 'alignDesign';
    if (chan === 'dm' && v.phase === 'prep' && needDm && !card('B02').gap) return at(dm, dmWho !== W ? `[data-ui=dm][data-id=${W}]` : !(dmDraft[W] || []).includes('B02') ? '[data-ui=dm-preview][data-card=B02]' : '.snd5[data-a=align]');
    const done = 'go';   /* 私訊談好了 */
    if (chan !== 'main') return at(needDm ? 'prep' : done, '[data-ui=back-main]');
    if (v.phase === 'prep') {
      if (huddle && !meet) return at(needDm ? T.found ? 'found' : dm : done, '[data-ui=leave]');
      if (!card('B02').gap && needDm) return at(dm, narrow ? '[data-ui=panel][data-id=team]' : `.side [data-ui=dm][data-id=${W}]`);
      if (!(card('B02').gap && v.meets.some(m => m.id === 'user' && m.can))) return at(done, '[data-a=prep-done]');
      return at('prep', !meet ? '[data-ui=meet][data-id=user]' : meet === 'user' ? '.pickcard [data-card=B02]' : '[data-ui=nomeet]') }
    if (v.phase === 'plan') {
      const list = (a, id) => at('put', `.p-list [data-a=${a}][data-card=${id}]`, 0);
      if (card('B01').st === 'in') return list('out', 'B01');
      for (const id of ['B02', 'B08']) if (card(id).st !== 'in') return list('put', id);
      if (needDm && !v.met.includes('pbr')) return at(dm, backAsk ? '[data-a=back]' : '[data-ui=back]');   /* 跳過私訊就排卡：帶回去談 */
      const L = at('lock', '[data-a=lock]', 1); if (T.early) L.text = T.early + T.lock; return L }
    if (v.phase === 'push') return at('push', '.ans [data-a=opt][data-i="0"]');
    if (v.phase === 'daily') return at('daily', picks[0] != null ? '[data-ui=go]' : '.ans [data-ui=say][data-k="0"][data-i="1"]');
    if (v.phase === 'release') { if (v.result) return at(T.released ? 'released' : 'review', '[data-a=next]'); const it = v.scene.items.find(x => !x.pick && !ships[x.card]); return at('release', it ? `[data-ui=ship][data-k="${it.card}"][data-i="${it.opts[0]}"]` : '[data-ui=send]') }
    if (v.phase === 'review') return at('review', '[data-a=stop],[data-a=next]');
    return at('start', '[data-a=next]');
  }

  /* B12：選過就算數。Daily／Huddle／開場回應／Release 的選擇、頻道、季末第幾步存在本機；種子、輪次、階段、動作數都對上才還原 */
  const uiKey = X => X ? [X.seed, X.sprint, X.phase, (X.hist0 || []).length].join('|') : '';
  let mine = null, mineUi = null, staleTab = false;   /* mine／mineUi＝這個分頁最後寫的存檔和已選；別的分頁寫了更新的，就停手 */
  /* 只比「選了什麼」：看別的頻道、開場翻到第幾句不算衝突 */
  const picksOf = raw => { try { const u = JSON.parse(raw); return u ? JSON.stringify([u.k, u.picks, u.ships, u.huddled, u.reply]) : '' } catch (e) { return '' } };
  const uiSave = () => { if (!S || tut || staleTab) return; if (otherTab()) { staleTab = true; return } store.set(UI, JSON.stringify({k: uiKey(S), chan, dmWho, picks, ships, huddled, finStep, introIdx, reply})); mineUi = picksOf(store.get(UI)) };
  const uiLoad = () => { if (!S || tut) return; let u = null; try { u = JSON.parse(store.get(UI)) } catch (e) {} if (!u || u.k !== uiKey(S)) return;
    if (['main', 'plan', 'okr', 'saved', 'new'].includes(u.chan)) chan = u.chan; else if (u.chan === 'dm' && u.dmWho) { chan = 'dm'; dmWho = u.dmWho }
    for (const [k, o] of [['picks', picks], ['ships', ships]]) if (u[k] && typeof u[k] === 'object') Object.assign(o, u[k]);
    if (typeof u.huddled === 'number') huddled = u.huddled; if (typeof u.finStep === 'number') finStep = u.finStep; if (typeof u.introIdx === 'number') introIdx = u.introIdx; if (u.reply && u.reply.a) reply = u.reply };
  const resumeSave = () => { const x = window.v3Save && v3Save.load(); if (!x) return false; reset(x); mine = store.get(SAVE); mineUi = picksOf(store.get(UI)); staleTab = false; uiLoad(); return true };
  const toHome = () => { mine = mineUi = null; staleTab = false; reset(null) };
  const putSave = () => { if (window.v3Save && !tut) { v3Save.put(S); mine = store.get(SAVE) } };
  const otherTab = () => !tut && S && ((mine != null && store.get(SAVE) !== mine) || (mineUi != null && picksOf(store.get(UI)) !== mineUi));
  const checkTab = () => { if (!staleTab && otherTab()) { staleTab = true; render() } };
  window.addEventListener('storage', e => { if (e.key === SAVE || e.key === UI) checkTab() });
  window.addEventListener('pageshow', e => { if (e.persisted) checkTab() });   /* 按瀏覽器上一頁回來時，畫面是舊的 */
  /* 別的分頁有更新的進度：停手，給一個載入最新進度的按鈕（文字缺鍵就只用「繼續」） */
  const staleBar = () => { const R = IMM().resume || {}; return `<div class="stale-tab" role="alert" data-testid="stale-tab">${R.stale ? `<p>${esc(R.stale)}</p>` : ''}${btn(esc(R.latest || (IMM().home || {}).cont || U().cont), {ui: 'latest'}, 'gbtn cta')}</div>` };
  function render(top) {
    closeTerm(); ttSeen = new Set(); repUsed = false;
    uiSave();
    const a = document.activeElement, keep = a && app.contains(a) ? [...a.attributes].filter(x => x.name.startsWith('data-')).map(x => `[${x.name}="${x.value}"]`).join('') : '';
    const was = app.dataset.phase, at0 = {}, ev0 = app.querySelector('.evs'), evX = ev0 ? ev0.scrollLeft : 0; for (const e of app.querySelectorAll('[data-keep]')) at0[e.dataset.keep] = [e.scrollTop, e.scrollLeft];
    let html, phase = 'setup';
    if (!S) html = setup();
    else { const v = V3.view(S); phase = v.phase; CH = !!v.ch;
      const c = coach(v), coachBar = c ? `<div class="coach" role="status"><p>${esc(c.text)}</p>${btn(esc(tx('home').exit), {ui: 'home'}, 'ghost')}</div>` : '', alert = note ? `<p class="note" role="alert">${esc(note)}</p>` : '';
      /* 正在看的頻道／私訊不留未讀 */
      if (chan === 'okr' && unread()) { news.seen = newsCount(); newsSave() } if (chan === 'saved') clueKeys(v).forEach(k => known.add(k)); praiseIn(v); if (chan === 'dm' && dmWho) { dmSeen[dmWho] = talkN(v, dmWho); praiseSeen(dmWho) }
      okrSave(v);
      /* 開場和季末用整頁；遊戲中全部用同一個骨架，只有工作區自己捲 */
      html = v.phase === 'intro' ? coachBar + talk(v) + alert : v.phase === 'end' ? coachBar + end(v) + alert : shell(v, chan === 'main' ? scene(v) : page(v), coachBar + alert) }
    app.dataset.phase = phase; app.innerHTML = (staleTab ? staleBar() : '') + html;
    const stage = app.querySelector('.stage');
    if (!top && was === phase) { for (const e of app.querySelectorAll('[data-keep]')) { const p = at0[e.dataset.keep]; if (p) { e.scrollTop = p[0]; e.scrollLeft = p[1] } } const ev1 = app.querySelector('.evs'); if (ev1) ev1.scrollLeft = evX }
    for (const b of app.querySelectorAll('.dm-log')) b.scrollTop = b.scrollHeight;
    const tabs = app.querySelector('.tabs'), cur = tabs && tabs.querySelector('.sel'); if (cur) tabs.scrollLeft = cur.offsetLeft - (tabs.clientWidth - cur.offsetWidth) / 2 - tabs.offsetLeft;
    const tip = S && phase !== 'end' && coach(V3.view(S)), next = tip && app.querySelector(tip.sel); if (next) { next.setAttribute('data-coach', ''); const r = next.getBoundingClientRect(), bar = app.querySelector('.foot');
      /* 被固定底欄或畫面邊緣擋住就捲到中間 */
      if (!next.closest('.foot, .coach, .hud, .side, .tb') && (r.top < (stage ? stage.getBoundingClientRect().top : 0) + 8 || r.bottom > (bar ? bar.getBoundingClientRect().top : innerHeight))) next.scrollIntoView({block: 'center'}) }
    const h = app.querySelector('.stage h1') || app.querySelector('h1');
    if (top || was !== phase) { window.scrollTo(0, 0); if (stage && !next) stage.scrollTop = 0; if (h) h.focus({preventScroll: true}); live.textContent = h ? h.textContent : '' }
    else { const el = keep && app.querySelector('button' + keep + ':not(:disabled)'); if (el || h) (el || h).focus({preventScroll: true}) }
  }
  /* 多件 Daily：換到第 k 件，左右滑到那一張 */
  const evGo = (k, smooth) => { evAt = k; const box = app.querySelector('.evs'), el = box && box.children[k]; if (!el) return; box.scrollTo({left: el.offsetLeft - box.children[0].offsetLeft, behavior: smooth && !prefs.reduceMotion ? 'smooth' : 'auto'}); evMark() };
  let oneT = 0;
  let nmT = 0; const narrowHud = () => window.matchMedia('(max-width:899px)').matches;
  const evMark = () => { app.querySelectorAll('[data-ui=evtab]').forEach((b, i) => { b.classList.toggle('c', i === evAt); b.setAttribute('aria-current', i === evAt) }); clearTimeout(oneT); oneT = setTimeout(() => { if (!S || chan !== 'main') return; const v = V3.view(S); if (v.phase !== 'daily') return; const n = Object.keys(picks).length; onePick(v); if (Object.keys(picks).length > n) render() }, 500) };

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
    if (tut && a.a === 'align' && S.phase === 'prep') { tutAsk.push(...list.map(x => ({card: x.card, who: x.who}))); dmDraft = {}; sfx('promise'); return render() }
    if (tut && a.a === 'put') list.push(...tutAsk.filter(x => x.card === a.card).map(x => ({a: 'align', card: x.card, who: x.who})));
    const choosing = S.phase === 'daily' && a.a === 'opt', sprint = S.sprint, had = links(), before = V3.view(S);
    if (otherTab()) { staleTab = true; return render() }   /* 別的分頁玩得比較新：不能用舊進度蓋掉 */
    let r; const all = []; for (const x of list) { r = V3.act(S, x); if (!r.ok) { if (x.a === 'dm' && all.length && r.why === 'card-done') { r = {ok: true}; continue } break } all.push(...r.ev) }   /* 一起問時，前一張談完後面就直接同意的，不用再談 */ r.ev = all;
    note = r.ok ? '' : WHY(r.why);
    let toastLines = [];
    if (r.ok) { putSave(); meet = null; reply = null; introIdx = 0; finStep = 0; picks = {}; ships = {}; dmDraft = {}; huddled = 0; evAt = 0; sure = false; backAsk = false; prepAsk = false; meetNotice = [];
      CH = !!V3.view(S).ch; const ev = r.ev || []; if (choosing) ev.forEach(e => { if (e.t === 'fx' && events()[e.src]) e.by = 'opt' }); const find = t => ev.find(e => e.t === t);
      if (a.a === 'meet') held = {id: a.id, card: a.card, miss: (find('miss') || {}).card, tired: (find('miss') || {}).why === 'tired', unlock: (find('unlock') || {}).card, deep: !!find('deep'), extra: (ev.find(e => e.t === 'truth' && e.card && e.card !== a.card) || {}).card || null};
      if (a.a === 'meet') huddle = true; if (a.a === 'prep-done' || a.a === 'next') { held = null; huddle = false }
      if (['prep-done', 'lock', 'next', 'back'].includes(a.a)) { chan = 'main'; dmWho = null }
      notify(ev, sprint, had, before.cap.nextFreed); if (a.a === 'lock' || a.a === 'next' || a.a === 'back') { flt = 'all'; step = 0; betCard = null; matCard = null; open.clear() } }
    const now0 = S ? V3.view(S) : null;
    if (r.ok && !tut && now0) {
      const added = tidy(now0.news.slice(before.news.length));
      if (!(now0.phase === 'end' && finStep < 2)) {
        const fxLine = fx => now0.metrics.map(m => fx[m.id] ? `<span>${mic(m.id, 18)}${esc(met(m.id))} ${signed(fx[m.id])}</span>` : '').join('');
        const fxShort = fx => now0.metrics.map(m => fx[m.id] ? `<span>${mic(m.id, 18)}${num(fx[m.id])}</span>` : '').join('');
        const hasKnownSrc = x => {
          if (!x) return false;
          if (x.card && hasKey(X().cards, x.card)) return true;
          if (x.event && hasKey(events(), x.event)) return true;
          if (x.kind === 'gate') return true;
          return !!(x.src && (hasKey(SRC(), x.src) || hasKey(X().cards, x.src) || hasKey(events(), x.src) || hasKey(X().meetings, x.src) || x.src === 'spared'));
        };
        const isChoiceAct = ['opt', 'release', 'stop', 'go'].includes(a.a);
        const srcList = now0.rl ? added : (r.ev || []).filter(e => e.t === 'fx');
        const choiceMap = new Map(), otherMap = new Map(), lateL = []; let hasUnknown = false;
        for (const x of srcList) {
          const fx = x.fx || {}; if (!Object.values(fx).some(Boolean)) continue;
          if (isSettle(x)) continue;   /* 每輪結算只放 OKR */
          if (now0.phase === 'prep' && lateNews(now0, x)) { lateL.push({kind: 'late', html: `<b class="mn-src">${esc(newsTitle(x))}</b><span class="sr">${esc(effects(fx))}</span><span class="mn-fx" aria-hidden="true">${fxShort(fx)}</span>`}); continue }   /* 上一輪上線的結果：一句提示，全文在 OKR */
          if (!hasKnownSrc(x)) { hasUnknown = true; continue }
          const isChoice = now0.rl ? x.kind === 'choice' : x.by === 'opt';
          const lbl = now0.rl ? newsTitle(x) : (isChoice ? U().choice(srcName(x.src)) : srcName(x.src));
          const bag = isChoice ? choiceMap : otherMap;
          const acc = bag.get(lbl) || {}; for (const [k, n] of Object.entries(fx)) acc[k] = (acc[k] || 0) + n; bag.set(lbl, acc);
        }
        const choiceL = [], otherL = [];
        for (const [lbl, fx] of choiceMap) { const s = fxLine(fx); if (s) choiceL.push({kind: 'choice', html: `<b class="mn-src">${esc(lbl)}</b><span class="mn-fx">${s}</span>`}) }
        for (const [lbl, fx] of otherMap) { const s = fxLine(fx); if (s) otherL.push({kind: 'other', html: `<b class="mn-src">${esc(lbl)}</b><span class="mn-fx">${s}</span>`}) }
        if (hasUnknown && !choiceMap.size && !otherMap.size && !isChoiceAct) {
          const unkFx = {}; for (const x of srcList) if (!isSettle(x) && !hasKnownSrc(x)) for (const [k, n] of Object.entries(x.fx || {})) unkFx[k] = (unkFx[k] || 0) + n;
          const uStr = fxLine(unkFx); if (uStr) otherL.push({kind: 'other', html: `<span class="mn-fx">${uStr}</span>`});
        }
        for (const x of added) if (['calm', 'solved', 'saved'].includes(x.kind) && !Object.values(x.fx || {}).some(Boolean)) otherL.push({kind: 'good', html: `<b class="mn-src">${isBufNoEv(x) ? '' : '✓ '}${esc(newsTitle(x))}</b>`});
        /* 上一輪散會時「沒有新東西上線」扣的續約：不屬於任何一張卡，跟上線結果放同一則 */
        const drift = before.sprint < now0.sprint && now0.phase === 'prep' ? now0.news.find(x => x.sprint === before.sprint && x.src === 'drift' && x.fx.ren < 0) : null;
        const inM = inMeet(now0);
        if (!inM && clueKeys(now0).some(k => !clueKeys(before).includes(k))) otherL.push({kind: 'good', html: `${ico('sl-saved')}<b class="mn-src">${esc(tx('toast').clue)}</b>`});
        const items = lateL.length ? lateL.concat(choiceL, otherL) : choiceL.length && otherL.length ? [choiceL[0], otherL[0], ...choiceL.slice(1), ...otherL.slice(1)] : choiceL.concat(otherL);
        if (inM) { meetNotice = now0.result ? [] : items; toastLines = [] }   /* 結果畫面：影響寫在各張卡上 */
        else if (items.length || drift) {
          const rest = Math.max(0, items.length - 1), stay = lateL.length || drift, lineOf = x => `<b class="mn-src">${esc(U().sprint(x.sprint))}・${esc(newsTitle(x))}</b><span class="sr">${esc(effects(x.fx))}</span><span class="mn-fx" aria-hidden="true">${fxShort(x.fx)}</span>`, moreFn = pickKey(U(), 'toastMore'), moreTxt = rest > 0 && typeof moreFn === 'function' ? moreFn(rest) : '';
          toastLines = [(stay ? '<i data-late></i>' : '') + (drift && !lateL.length ? lineOf(drift) : items[0].html) + (drift && lateL.length ? lineOf(drift) : '')
            + (moreTxt ? stay ? btn(esc(moreTxt), {ui: 'chan', id: 'okr'}, 'toast-more') : `<span class="toast-more">・${esc(moreTxt)}</span>` : '') + (stay ? btn(`<span aria-hidden="true">✕</span><span class="sr">${esc((IMM().settings || {}).close || '')}</span>`, {ui: 'toast-x'}, 'tx7') : '')];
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
    S = next; tut = !!isTut; askNew = false; step = 0; betCard = meet = reply = held = null; note = term = ''; picks = {}; ships = {}; huddled = evAt = savedTab = 0; roundAt = null; sure = backAsk = shareCopied = false; log = []; flt = bflt = 'all'; planView = 'list'; matCard = null; panel = null; report = ''; open.clear(); chan = 'main'; dmWho = null; dmDraft = {}; dmSeen = {}; chats = []; introIdx = 0; finStep = 0; huddle = meTip = false; meetNotice = []; tutAsk = []; news = S && !tut ? newsLoad() : {list: [], seen: 0}; toast([]);
    try { sessionStorage.removeItem(KB_RET) } catch (e) {}
    const v0 = S ? V3.view(S) : null;
    if (v0) { CH = !!v0.ch; team(v0).forEach(id => { dmSeen[id] = talkN(v0, id) }) }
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
    term = ''; tpop.hidden = true; if (tpopBy) { tpopBy.setAttribute('aria-expanded', 'false'); if (tpop.contains(document.activeElement)) tpopBy.focus() } tpopBy = null;
    return true;
  };
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (closeTerm()) return; if (panel) return closePanel(); if (meTip) { meTip = false; return render() } if (chan === 'dm') return go('main'); return }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.closest && e.target.closest('#app [data-ui=vn-next]')) { e.preventDefault(); advanceIntro(); return }
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.closest && e.target.closest('#app [data-ui=fin-next]')) { e.preventDefault(); advanceFinale() }
  });
  document.addEventListener('click', e => {
    if (term && !e.target.closest('#tpop, .tm, .gpb')) closeTerm();
    const inToast = !!e.target.closest('#toast'), toOkr = !!e.target.closest('#toast [data-ui=chan]');
    if (toaster.querySelector('[data-late]') && (inToast || e.target.closest('[data-a], [data-ui]'))) toast([]);   /* 停著的提示：點掉，或做第一個動作就收 */
    if (inToast) return toOkr ? go('okr') : undefined;
    const kbLink = e.target.closest('a[href]');
    if (kbLink && /^(?:learn|graph)\.html(?:$|[?#])/.test(kbLink.getAttribute('href') || '')) {
      try {
        sessionStorage.setItem('twpg-game', 'v3.html');
        if (S && !tut) { sessionStorage.setItem(KB_RET, JSON.stringify({k: uiKey(S), chan, dmWho})); uiSave(); if (kbLink.target !== '_blank') window.history.replaceState(null, '', 'v3.html?resume=1') }
      } catch (err) {}
      return;
    }
    if (e.target.closest('#layer [data-ui=close]')) return closePanel();
    const b = e.target.closest('#app button, #layer button, #chats button'); if (meTip && !(b && b.dataset.ui === 'me')) { meTip = false; const m = app.querySelector('.me.show'); if (m) m.classList.remove('show') }
    if (!b && e.target.closest('#app [data-ui=vn-next]')) { advanceIntro(); return }
    if (!b && e.target.closest('#app [data-ui=fin-next]')) { advanceFinale(); return }
    const tk = !b && e.target.closest('#app .tk[data-tk]'); if (tk) { sfx('card'); return openTicket(tk.dataset.tk) }
    if (!b || b.disabled) return;
    const d = b.dataset;
    if ((d.a || ['say', 'ship', 'send', 'go', 'skip', 'huddled', 'restart'].includes(d.ui)) && (staleTab || otherTab())) { staleTab = true; return render(true) }   /* 別的分頁有新進度：這裡不能再選，先載入最新 */
    if (d.a === 'lock' && !prepAsk && lockWarn(V3.view(S)).length) { sfx('click'); prepAsk = true; return render(true) }   /* 每次定案都提醒；再按一次才送出 */
    if (d.a) { const a = {a: d.a}; if (d.i != null) a.i = +d.i; if (d.stop != null) a.stop = +d.stop; if (d.card) a.card = d.card; if (d.who) a.who = d.who; if (d.id) a.id = d.id;
      const v0 = V3.view(S), skipRel = a.a === 'next' && v0.phase === 'review' && v0.result && v0.result.pending && !v0.result.pending.length;   /* 沒有卡要決定上線：Release 會議直接看結果，不多按一次 */
      return act(skipRel ? [a, a] : d.cards ? d.cards.split(',').map(k => Object.assign({}, a, {card: k})) : a) }
    note = '';
    if (d.ui === 'say') { sfx('card'); const v = V3.view(S), i = +d.i;
      if (v.phase === 'intro') { const re = ((X().intro || [])[v.act] || {re: []}).re[i]; if (!re) return act({a: 'say', i}); reply = {re, a: {a: 'say', i}} }
      else picks[+d.k] = i;
      const sib = v.phase === 'daily' ? dailyNow(v).list : [], was = v.phase === 'daily' && sib.findIndex(x => x.k === +d.k); if (was >= 0) evAt = was;
      render(); if (sib.length > 1) { const nx = sib.findIndex(x => x.it.pick == null && picks[x.k] == null); evGo(evAt); if (nx >= 0) setTimeout(() => { if (S && V3.view(S).phase === 'daily') evGo(nx, true) }, 350) }
      const go = app.querySelector('[data-ui=go]:not(:disabled)'); if (go) go.focus({preventScroll: true}); return }
    if (d.ui === 'evtab') { sfx('click'); return evGo(+d.k, true) }
    if (d.ui === 'fx-more') { sfx('click'); open.has(d.id) ? open.delete(d.id) : open.add(d.id); return render() }
    if (d.ui === 'sp-why') { sfx('click'); open.has('sp-why') ? open.delete('sp-why') : open.add('sp-why'); return render() }
    if (d.ui === 'savetab') { sfx('click'); savedTab = +d.k; return render() }
    if (d.ui === 'round') { sfx('click'); const cur = app.querySelector('.tm4 .nd4.on'); roundAt = cur && cur.dataset.k === d.k && window.matchMedia('(max-width:899px)').matches ? 0 : +d.k; return render() }
    if (d.ui === 'ship') { sfx('card'); ships[d.k] = d.i; return render() }
    if (d.ui === 'send') { const L = ((V3.view(S).scene || {}).items || []).filter(x => !x.pick); return act(L.length ? L.map(x => ({a: 'release', card: x.card, how: ships[x.card]})) : {a: 'next'}) }
    if (d.ui === 'go') { const v = V3.view(S); if (v.phase === 'intro' && !reply && advanceIntro()) return; if (v.phase !== 'daily') return act(reply.a); const reps = meetReplies(v, huddled === v.sprint ? 'rest' : ''); act(dailyActs(v)); if (S && V3.view(S).phase !== 'daily') { meetNotice = reps.concat(meetNotice); render() } return }
    if (d.ui === 'skip') { sfx('click'); const v = S && V3.view(S); if (v && v.phase === 'intro' && !reply) { const pages = X().intro || [], pg = pages[v.act] || {lines: []}; const total = ((!v.act && !tut && (X().boss || {}).open || []).concat(pg.lines || [])).length; if (introIdx < total - 1) { introIdx = total - 1; sure = true; return render() } } if (sure) return act({a: 'skip'}); sure = true; return render() }
    if (d.ui === 'panel') { sfx('click'); return openPanel(d.id) }
    if (d.ui === 'pref') { prefs[d.k] = !prefs[d.k]; prefSave(); if (d.k === 'sound') { if (prefs.sound) sfx('ping') } else sfx('click'); drawPanel(); return }
    if (d.ui === 'hud' && narrowHud() && !b.classList.contains('nm')) { sfx('click'); b.classList.add('nm'); clearTimeout(nmT); nmT = setTimeout(() => app.querySelectorAll('.kp.nm').forEach(x => x.classList.remove('nm')), 3000); return }   /* 手機：先看名稱，再點一下才開 OKR */
    if (d.ui === 'hud') { sfx('click'); return go('okr') }
    if (d.ui === 'chan') { sfx('click'); return go(d.id) }
    if (d.ui === 'back-main') { sfx('click'); if (S && V3.view(S).phase === 'prep' && huddle && !meet) { huddle = false; held = null } return go('main') }   /* 開會準備時從會議結果去私訊，回來就回開會準備頁，不再跳回會議視窗 */
    if (d.ui === 'kpi') { sfx('click'); const el = app.querySelector('#kpi-' + d.id); if (el) { el.scrollIntoView({block: 'center'}); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600) } return }
    if (d.ui === 'dm') { sfx('click'); return openChat(d.id) }
    if (d.ui === 'dm-preview') { sfx('card'); const L = dmDraft[d.who] || []; dmDraft[d.who] = L.includes(d.card) ? L.filter(k => k !== d.card) : L.concat(d.card); return render() }
    if (d.ui === 'dm-cancel') { sfx('click'); delete dmDraft[d.who]; return render() }
    if (d.ui === 'unchat') { sfx('click'); return go('main') }
    if (d.ui === 'me') { sfx('click'); meTip = !meTip; const m = app.querySelector('.me'); m.classList.toggle('show', meTip); b.setAttribute('aria-expanded', meTip); return }
    if (d.ui === 'huddled') { sfx('click'); const v = V3.view(S); meetNotice = meetReplies(v, 'h'); huddled = v.sprint; evAt = 0; return render(true) }
    if (d.ui === 'leave') { sfx('click'); huddle = false; held = null; meetNotice = []; return render(true) }
    if (d.ui === 'copy') { sfx('click'); return copy() }
    if (d.ui === 'fin-next') { toast([]); advanceFinale(); return }
    if (d.ui === 'fin-report') { sfx('click'); toast([]); finStep = 2; return render(true) }
    if (d.ui === 'fin-replay') { sfx('click'); toast([]); finStep = 0; return render(true) }
    if (d.ui === 'share-copy') { sfx('ping'); return copyShare() }
    if (d.ui === 'share-img') { sfx('ping'); return sendShare() }
    if (d.ui === 'start') { sfx('click'); if (!askNew && window.v3Save && v3Save.load()) { askNew = true; return render() } store.set(PLAYED, '1'); store.set(OKR, '{}'); store.set(NEWS, ''); store.set(UI, ''); toHome(); reset(V3.fresh(Date.now() % 1e9, {...sel})); putSave(); return render(true) }   /* 開局就存：開場選的回應，重整後也要在 */
    if (d.ui === 'tut') { sfx('click'); store.set(PLAYED, '1'); reset(V3.fresh(7, {...sel, mode: 'tut'}), true); return render(true) }
    if (d.ui === 'home') { sfx('click'); toHome(); return render(true) }
    if (d.ui === 'resume') { sfx('click'); resumeSave(); return render(true) }
    if (d.ui === 'latest') { sfx('click'); if (!resumeSave()) toHome(); return render(true) }   /* 別的分頁已經重新開始：沒有存檔就回首頁 */
    if (d.ui === 'restart') { sfx('click'); if (window.v3Save) v3Save.clear(); toHome(); return render(true) }
    if (d.ui === 'term') { sfx('click'); return openTerm(e.target.closest('.tm')) }
    if (d.ui === 'gap') { sfx('click'); return openGap(b) }
    if (d.ui === 'ticket') { sfx('card'); return openTicket(d.id) }
    if (d.ui === 'plan-view') { sfx('click'); planView = d.v || 'list'; return render() }

    if (d.ui === 'mat-close') { sfx('click'); matCard = null; return render() }
    if (d.ui === 'expand') { sfx('click'); open.has('custom') ? open.delete('custom') : open.add('custom'); askNew = false; return render(true) }
    if (d.ui === 'rules') { sfx('click'); open.has('rules') ? open.delete('rules') : open.add('rules'); return render() }
    if (d.ui === 'step') { sfx('card'); step = +d.i; return render(true) }
    if (d.ui === 'sel') { sfx('card'); sel[d.k] = d.id }
    if (d.ui === 'betcard') { sfx('card'); betCard = d.id }
    if (d.ui === 'meet') { sfx('click'); huddle = false; meet = d.id; meetCard = null; return render(true) }
    if (d.ui === 'nomeet') { sfx('click'); meet = null; huddle = false; held = null }
    if (d.ui === 'back') { sfx('click'); backAsk = true }
    if (d.ui === 'noback') { sfx('click'); backAsk = false }
    if (d.ui === 'prep-cancel') { sfx('click'); prepAsk = false }
    render(); if (panel) drawPanel();
  });
  document.addEventListener('change', e => { const d = e.target.dataset; if (d.ui !== 'flt' && d.ui !== 'bflt') return;
    if (d.ui === 'flt') { flt = e.target.value; render(); const s = app.querySelector('select[data-ui=flt]'); if (s) s.focus({preventScroll: true}) } else { bflt = e.target.value; render(); const s = app.querySelector('select[data-ui=bflt]'); if (s) s.focus({preventScroll: true}) } });
  for (const el of [app, layer]) el.addEventListener('toggle', e => { const id = e.target.dataset.id; if (id) e.target.open ? open.add(id) : open.delete(id) }, true);
  /* 手指左右滑 Daily：跟著更新右上的 1、2、3 */
  app.addEventListener('scroll', e => { const b = e.target; if (!b.classList || !b.classList.contains('evs') || b.children.length < 2) return; const k = Math.round(b.scrollLeft / Math.max(1, b.children[1].offsetLeft - b.children[0].offsetLeft)); if (k !== evAt) { evAt = k; evMark() } }, true);
  /* 從知識庫回來、網址帶 resume=1：都走「繼續」同一條路，已選和分頁保護才會一起回來。頻道用離開前這個分頁的 */
  try {
    const kbBack = sessionStorage.getItem(KB_RET), direct = /[?&]resume=1/.test(location.search);
    if (direct) window.history.replaceState(null, '', 'v3.html');
    if (kbBack || direct) { sessionStorage.removeItem(KB_RET);
      if (resumeSave() && kbBack) { const st = JSON.parse(kbBack); if (st && st.k === uiKey(S)) { if (['main', 'plan', 'okr', 'saved', 'new'].includes(st.chan)) chan = st.chan; else if (st.chan === 'dm' && st.dmWho) { chan = 'dm'; dmWho = st.dmWho } } } }
  } catch (err) {}
  render(true);
})();
