/* V3 畫面：只讀 V3.view(S) 和 V3T，不直接讀 S。 */
(function () {
  const app = document.getElementById('app'), live = document.getElementById('live');
  const ART = 'img/art/', X = () => window.V3T, U = () => X().ui;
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
  let S = null, step = 0, betCard = null, meet = null, note = '', reply = null, sure = false, held = null, log = [], backAsk = false, flt = 'all', bflt = 'all';
  const GATES = [2, 4, 6];
  /* 知識庫的「回到遊戲」靠這個知道回哪一頁 */
  try { sessionStorage.setItem('twpg-game', location.pathname.endsWith('v3.html') ? 'v3.html' : 'index.html') } catch (e) {}
  /* 頭像每次重畫都會用到，先載好，才不會閃空白圓圈 */
  const warm = ['pm', 'ceo', 'sales', 'eng', 'design', 'cs'].flatMap(id => ['neutral', 'hi', 'lo'].map(m => `${id}-${m}`).concat(`v3-body-${id}`, id === 'pm' ? ['pm-z1', 'pm-z3'] : []).map(n => Object.assign(new Image(), {src: `${ART}${n}.webp`})));
  const open = new Set(), sel = {bg: 'general', tie: 'design'};
  let term = '', askNew = false, tut = false, panel = null, opener = null, report = '', known = new Set();
  /* chan＝中央顯示哪個頻道；chats＝開著的私訊；huddle＝開會中；meTip＝頭像的精神說明；news＝#OKR 的通知 */
  /* picks＝Daily 每張卡選了第幾個；ships＝Release 每張上線或延後；送出前只記在畫面 */
  let picks = {}, ships = {}, huddled = 0;
  /* 事件鏈這一局（v.ch）：事件文字在 V3T.chain，選項用 id 對 */
  let CH = false;
  const events = () => (CH && (X().chain || {}).events) || X().events || {};
  let chan = 'main', chats = [], huddle = false, meTip = false, news = {list: [], seen: 0};
  const store = {get: k => { try { return localStorage.getItem(k) } catch (e) { return null } }, set: (k, x) => { try { localStorage.setItem(k, x) } catch (e) {} }};
  /* 本機存檔名稱都用 v3Save.NS 開頭，試玩版 A、B 才不會互蓋 */
  const NS = (window.v3Save || {}).NS || 'twpg-v3b:', PLAYED = NS + 'played', NEWS = NS + 'news', OKR = NS + 'okr', TIPS = NS + 'tips';
  const newsLoad = () => { try { const n = JSON.parse(store.get(NEWS)); return n && Array.isArray(n.list) ? n : {list: [], seen: 0} } catch (e) { return {list: [], seen: 0} } };
  const newsSave = () => { if (!tut) store.set(NEWS, JSON.stringify(news)) };
  /* 規則給的通知（v.news）加上本機記的攻防回應、連動 */
  const newsCount = () => news.list.length + (S ? V3.view(S).news.length : 0);
  const unread = () => Math.max(0, newsCount() - news.seen);
  const CHANS = ['main', 'okr', 'backlog', 'saved', 'new'];

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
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
  const me = v => { const great = v.energy.lv === 'great' && X().great;
    return `<span class="me ${esc(v.energy.lv)}${meTip ? ' show' : ''}"><button type="button" data-ui="me" aria-expanded="${meTip}" aria-describedby="metip">${face('pm', 40, MOOD[v.energy.lv])}<b><span class="sr">精神狀態：</span>${esc((U().mood4 || {})[v.energy.lv] || v.energy.lv)}</b></button><span class="metip" id="metip" role="tooltip">${great ? `<b>${esc(line(great).text)}</b>` : ''}${esc(tx('tips').energy)}</span></span>` };
  const chanName = id => tx('chan')[id];
  const chanBtn = (v, id) => { const n = id === 'okr' ? unread() : id === 'saved' ? clueKeys(v).filter(k => !known.has(k)).length : 0;
    const ch = {main: 'ch-main', backlog: 'ch-backlog', new: 'ch-newcomers'}[id];
    return btn(`<span>${has(ch) ? ico(ch) : '# '}${esc(chanName(id))}</span>${n ? `<b class="badge" aria-label="${n} 則新的">${n}</b>` : ''}`, {ui: 'chan', id}, id === chan ? 'sel' : '').replace('<button', `<button aria-current="${id === chan ? 'page' : 'false'}"`) };
  const danger = x => x.v - x.fail <= 10;
  const spNow = v => `SP 已排 <b>${v.cap.used}</b>／可用 <b>${v.cap.room}</b>`;
  const gateWhen = v => v.gateAt === v.sprint ? `這一輪結束就${X().gate.title}` : v.gateAt ? `下次${X().gate.title}：${U().sprint(v.gateAt)}` : '';
  /* 這一輪走到哪一步。Release 只有新規則才有 */
  const stepNow = v => v.phase === 'push' ? 'plan' : v.phase === 'gate' ? ((v.steps || [])[v.steps ? v.steps.length - 1 : 0] || 'review') : v.phase;
  const flow = v => { const ids = v.steps || ['prep', 'plan', 'daily', 'review'], at = ids.indexOf(stepNow(v)), T = tx('steps');
    return `<ol class="flow" aria-label="這一輪的步驟">${ids.map((id, i) => `<li class="${i < at ? 'past' : i === at ? 'now' : ''}"${i === at ? ' aria-current="step"' : ''}>${esc(T[id])}</li>`).join('')}</ol>` };
  function hud(v) {
    const q = v.gateReq, have = q ? q.flow.have + '／' + q.flow.need : '', waitNote = q && q.flow.wait ? `（${U().wait} ${q.flow.wait}）` : '';
    const m = v.metrics.map(x => `<span class="m${danger(x) ? ' danger' : ''}" title="${esc(met(x.id))}">${ico(MICON[x.id] || 'm-goal')}<b>${x.v}</b><small>${esc(met(x.id))}</small></span>`).join('');
    const label = 'OKR：' + v.metrics.map(x => met(x.id) + ' ' + x.v).join('、') + (q ? '、上線 ' + have + waitNote : '');
    return `<header class="hud">${me(v)}<div class="where"><b>${esc(U().sprint(v.sprint))}${tut ? '・教學' : ''}</b>${tut ? '' : track(v)}${flow(v)}</div>
      ${btn(m + (q ? `<span class="m" title="${esc(gateWhen(v) + waitNote)}">${ico(v.gateAt === v.sprint ? 'milestone' : 'm-goal')}<b>${have}</b><small>${esc((U().gateItem || {}).flow || '上線')}</small></span>` : ''), {ui: 'chan', id: 'okr'}, 'okr').replace('<button', `<button aria-label="${esc(label)}"`)}
      <nav class="tabs" aria-label="頻道">${CHANS.map(id => chanBtn(v, id)).join('')}</nav></header>`;
  }
  /* 底列：設定在左下角、提示、手機的私訊 */
  const gear = () => btn(`${ico('nav-settings')}<span class="sr">${esc(tx('menu').title)}</span>`, {ui: 'panel', id: 'menu'}, 'gear');
  const foot = v => `<footer class="foot">${gear()}${tipBar(v)}${btn(`${ico('mail')}<span class="sr">${esc(tx('dm'))}</span>`, {ui: 'panel', id: 'team'}, 'narrow')}</footer>`;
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
  /* 動作回饋：一次一則，2 到 3 秒自己消失，不擋操作 */
  const toaster = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'toast'})); toaster.setAttribute('role', 'status');
  let toastTimer = 0;
  const toast = L => { clearTimeout(toastTimer); const ph = S ? V3.view(S).phase : ''; toaster.dataset.phase = ph; toaster.innerHTML = L.map(t => `<p><span>${t}</span></p>`).join(''); toaster.classList.toggle('on', !!L.length); toaster.classList.toggle('low', ['release', 'end', 'push', 'gate'].includes(ph)); if (L.length) toastTimer = setTimeout(() => toast([]), 2600) };
  const team = v => v.people.map(p => p.id);
  /* 默契 65／35 的提示：只放在 i 圖示裡 */
  const relTip = v => v.ch ? info(U().relTip) : '';
  const arrow = p => p.dir ? `<i class="${p.dir > 0 ? 'up' : 'down'}" role="img" aria-label="好感${p.big ? '明顯' : ''}${p.dir > 0 ? '上升' : '下降'}">${(p.dir > 0 ? '▲' : '▼').repeat(p.big ? 2 : 1)}</i>` : '';
  /* Slack 式側欄：頻道＋每個人一個私訊。手機的頻道在狀態列下面，私訊收在「私訊」 */
  const people = v => team(v).map(id => { const p = v.people.find(x => x.id === id) || {}; return btn(`${face(id, 28, p.mood)}<span>${esc(cast(id).name)}<small>${esc(cast(id).role)}</small></span>`, {ui: 'dm', id}) }).join('');
  const nav = v => `<h2>頻道</h2>${CHANS.map(id => chanBtn(v, id)).join('')}<h2>${ico('mail')}${esc(v.ch && v.dm.max ? U().dmTitle(v.dm.left, v.dm.max) : tx('dm'))}${relTip(v)}</h2>${v.ch && v.dm.why ? `<p class="hint">${esc(U().dmCeo)}</p>` : ''}${people(v)}`;

  /* 上線門檻與勝利判定：數字直接讀 data，規則由 Gameplay 定 */
  function winBox() {
    const D = window.V3D, N = X().win, end = D.gate.at[V3.last];
    const mid = Object.keys(D.gate.at).filter(n => +n < V3.last).map(n => U().sprint(+n)).join('、');
    return `<div class="winbox"><h3>${ico('trophy')}${esc(N.title)}</h3><ul><li><b>${esc(N.goal(end.flow))}</b></li>${[N.safe(end.broken), N.mid(mid), N.blow].map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`;
  }

  /* 口風、原因、卡片互相影響：欄位還沒有就什麼都不畫 */
  const omenLine = v => { const t = v.omen && (X().omens || {})[v.omen.id]; if (!v.omen) return ''; const x = line(t || (v.omen.who || 'pm') + '|有件事好像不太對勁。'); return `<div class="omen" role="note">${face(x.who, 36)}<p><b>聽到的口風・${esc(cast(x.who).name)}</b>${esc(x.text)}</p></div>` };
  const causeText = c => { if (!c) return ''; const T = X().cause;
    if (typeof T === 'function') return T(c.kind, c.id, c.sprint); if (T && T[c.kind] && T[c.kind][c.id]) return T[c.kind][c.id];
    return `因為${c.sprint ? `第 ${c.sprint} 輪` : '之前'}${c.kind === 'did' ? '做了' : '沒做'}「${srcName(c.id)}」。` };
  const linkText = c => (c.links || []).map(l => `<li>${esc(X().link ? X().link(l.from, l.sp) : srcName(l.from))}</li>`).join('');
  const tx = k => U()[k] || {};
  /* 上線項目看 cards[].goal；value 欄位查過之後會因為沒人用變成 false，不能拿來判斷 */
  const goalOf = (v, id) => (v.cards.find(c => c.id === id) || {}).goal;
  const goalNote = goal => goal === 'launch' ? U().counts : goal === 'safe' ? U().safeNote : U().internal;
  const verdictOf = (k, fb) => (U().verdict && U().verdict[k]) || fb || U()[k] || '';
  const verdictText = (v, c) => c.verdict !== undefined ? (!c.verdict ? '' : verdictOf(c.verdict, c.verdict === 'blown' ? U().boomedNote(goalOf(v, c.id) === 'launch') : c.verdict === 'wait' ? U().waitNext : '')) : (c.st === 'stopped' ? verdictOf('stopped') : c.st !== 'done' ? '' : c.flop === true ? verdictOf('flop') : goalOf(v, c.id) === 'launch' ? verdictOf('used') : verdictOf('internal'));
  const promiseText = p => !p ? '' : p.st === 'freed' ? (p.why === 'cap' && U().promise.freedFit ? U().promise.freedFit : p.why === 'gone' && U().promise.freedGone ? U().promise.freedGone : U().promise.freed) : U().promise[p.st] || (p.st === 'held' ? tx('outcome').held : '');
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

  const dueLine = () => log.filter(e => e.t === 'due' && !e.kept).map(e => `<p class="hit">${esc(PU().dueMissed(C(e.card).name))}</p>`).join('');
  const pushLine = () => dueLine() + log.filter(e => e.t === 'push').map(e => { const x = line(PU().re[e.who][e.power === 'later' || e.opt === 'later' ? 'later' : e.power]); return `<p class="miss${e.power === 'weak' ? '' : ' ok'}">${esc(cast(x.who).name)}：${esc(x.text)}${e.sp ? `<br>${esc(cast(e.who).name)}・${esc(e.sp > 0 ? X().capGain.help : X().capLost.cut)}，下一輪 ${signed(e.sp)} SP` : ''}</p>` }).join('');
  /* 攻防：每個選項下面寫依據，不寫哪個比較好 */
  const pushDrop = (v, id) => v.ch && (X().chain || {}).drop ? X().chain.drop(C(id).name) : C(id).drop;
  const pushSay = p => { const R = PU().reason[p.opt]; return typeof R === 'string' ? R : p.opt === 'evid' && p.bad && R && R[p.bad] ? R[p.bad] : (p.opt === 'swap' || p.opt === 'debt') && p.with && typeof R === 'function' ? R(C(p.with).name) : PU().basis[p.opt] };
  const askNote = (ask, id) => ask ? [U().ask(ask.sp, ask.left), ask.fits === false && id && typeof U().vowTight === 'function' && U().vowTight([C(id).name]), ask.more && U().dailyMayEat].filter(Boolean).join('；') : '';
  function push(v) {
    const s = v.scene, P = PU();
    const say = o => o.id === 'evid' ? P.reason.evid[o.bad] : o.id === 'swap' || o.id === 'debt' ? P.reason[o.id](C(o.card).name) : P.reason[o.id];
    const basis = o => [P.basis[o.id], o.needs && P.needs[o.needs]].filter(Boolean).join('；');
    return `<section class="talk"><div class="top"><h1 tabindex="-1">${esc(P.title)}</h1></div><p class="cause">${cardName(s.id)}${s.skips > 1 ? `・${esc(P.skips(s.skips))}` : ''}</p>
      <div class="say" aria-live="polite">${says(v, [pushDrop(v, s.id)], mad)}</div>
      <div class="ans dock">${s.opts.map(o => btn(`${esc(say(o))}<small>${esc([basis(o), askNote(o.ask, s.id)].filter(Boolean).join(' '))}</small>`, {a: 'opt', i: o.i})).join('')}</div></section>`;
  }

  /* 開場對話：先選一句，看到回應，再按繼續 */
  function talk(v) {
    const s = v.scene || {}, page = (X().intro || [])[v.act] || {title: ((X().intro || [])[0] || {}).title, lines: [], re: []};
    const L = reply ? [reply.re] : page.lines, lines = (!reply && !v.act && !tut && (X().boss || {}).open || []).concat(L), spoke = [...new Set(lines.map(l => line(l).who))];
    const who = [...new Set(spoke.concat(page.lines.map(l => line(l).who), s.who || []))].slice(0, Math.max(3, spoke.length));
    const body = id => `<figure class="who${spoke.includes(id) ? ' on' : ''}"><img src="${ART}v3-body-${(X().cast || {})[id] ? id : 'pm'}.webp" alt="" width="480" height="720"><figcaption>${esc(cast(id).name)}<small>${esc(cast(id).role)}</small></figcaption></figure>`;
    const opts = page.say || (s.opts || []).map(() => '繼續');
    return `<section class="talk"><div class="top"><span class="dots" aria-label="開場第 ${v.act + 1} 段">${'●'.repeat(v.act + 1)}${'○'.repeat(Math.max(0, (X().intro || []).length - v.act - 1))}</span><h1 tabindex="-1">${esc(page.title)}</h1>${btn(sure ? '真的要跳過？' : esc(U().skip), {ui: 'skip'})}</div>
      <div class="cast">${who.map(body).join('')}</div>
      <div class="say" aria-live="polite">${says(v, lines)}</div>${page.goal ? `<ul class="winbox">${page.goal.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      <div class="ans dock">${reply ? btn('繼續', {ui: 'go'}, 'cta') : `<p class="hint">你要怎麼回？</p>${opts.map((t, i) => btn(esc(t), {ui: 'say', i})).join('')}`}</div></section>`;
  }

  const STORY = {E01: 'sc-story-bigclient', E02: 'sc-story-prompt', E10: 'sc-story-bigclient', E11: 'sc-story-fork'};
  /* Daily：事件卡並列（最多 3 張），每張都選完才能結束。舊規則只有一張（scene 本身） */
  const dailyItems = v => (v.scene || {}).items || [Object.assign({key: v.scene.id, kind: 'event', pic: STORY[v.scene.id], icon: EVPIC[v.scene.id]}, v.scene)];
  const optCost = o => o ? [effects(o.fx), o.add && [U().addCard(C(o.add.id).name, o.add.sp), o.add.est && KT().est(o.add.est[0], o.add.est[1]), (o.add.debt || o.add.mayOwe) && `${DEBT().name} +${o.add.debt || o.add.mayOwe}${o.add.debt && o.add.mayOwe ? `（+${o.add.mayOwe}？）` : o.add.debt ? '' : '？'}`].filter(Boolean).join('・'), (o.mood || []).map(m => U().moodChange(cast(m.who).name, m.dir)).join('、'), askNote(o.ask), (o.hurts || []).length && typeof U().vowTight === 'function' && U().vowTight(o.hurts.map(id => C(id).name)), o.late > 0 ? '季末沒有下一輪：東西會晚到，續約率跟著掉' : o.sp ? `吃掉下輪 ${o.sp} 點` : '', o.debt ? `${DEBT().name} +${o.debt}` : '', o.vol ? U().volUp(o.vol) : '', o.free ? U().freeCustom(o.free) : '', o.vow ? U().vow(C(o.vow).name) : '', o.broke ? U().broke : '', o.later ? U().later : ''].filter(Boolean).join('・') : '';
  /* 擋下事件的原因：卡、會議、默契、緩衝 */
  const savedBy = (why, part, hasEv) => { const T = (X().chain || {}).saved; if (!T || !why) return '';
    if (why.kind === 'buffer') { if (why.n && typeof U().bufSaved === 'function') return U().bufSaved(why.n); if (!hasEv) return T.buffer }
    const r = why.kind === 'card' ? T.card[why.id] || T.other(C(why.id).name) : why.kind === 'buffer' ? T.buffer : (T[why.kind] || {})[why.id] || T.other(why.kind === 'meet' ? meeting(why.id).name : cast(why.id).name);
    return T[part ? 'part' : 'full'](r) };
  function dailyCard(v, it) {
    const base = {big: it.pic, pic: it.icon, who: it.who};
    if (it.kind === 'bug') { const B = X().bug, src = it.cause || {};
      return Object.assign(base, {name: B.name, lines: B.lines(C(it.card).name), cause: src.sprint && (B.cause[src.qa] || B.cause.ok)(src.sprint),
        opts: it.opts.map(o => Object.assign({}, B.opts[o.id], {cost: [optCost(o), o.safe && B.safe(C(o.safe).name)].filter(Boolean).join('・')}))}) }
    const E = events()[it.id] || {name: '突發狀況', lines: [], opts: []};
    const text = (o, i) => { const x = (E.opts || {})[CH ? o.id : i] || {}; return Object.assign({}, x, {t: (typeof x.t === 'function' ? x.t(C(o.card).name) : x.t) || `做法 ${i + 1}`, cost: optCost(o)}) };
    const why = it.cause && (CH ? fromText(it.cause) && U().because(it.cause.sprint, fromText(it.cause)) : causeText(it.cause));
    return Object.assign(base, {name: E.name, lines: E.lines, cause: [why, savedBy(it.by, true)].filter(Boolean).join(' '), opts: (it.opts || []).map(text)});
  }
  /* 這次畫哪幾張：有 Huddle 事件就先只畫它們 */
  const dailyNow = v => { const all = dailyItems(v).map((it, k) => ({it, k})), hu = huddled === v.sprint ? [] : all.filter(x => x.it.huddle);
    return {list: hu.length ? hu : huddled === v.sprint ? all.filter(x => !x.it.huddle) : all, mini: hu.length > 0, rest: hu.length ? all.length - hu.length : 0} };
  const fitNow = v => { if (!v.ch || !v.scene || !v.scene.items || typeof V3.fit !== 'function') return null; const m = {}; dailyItems(v).forEach((it, k) => { if (it.pick == null && picks[k] != null) m[it.key] = picks[k] }); return Object.keys(m).length ? V3.fit(S, m) : null };
  function daily(v) {
    const H = tx('huddle'), now = dailyNow(v), cards = now.list.map(x => dailyCard(v, x.it)), idx = now.list.map(x => x.k), left = now.list.filter(x => x.it.pick == null && picks[x.k] == null).length, fit = fitNow(v);
    const one = (c, n) => { const k = idx[n], who = (c.who || [])[0] || line((c.lines || [''])[0]).who, at = now.list[n].it.pick != null ? now.list[n].it.pick : picks[k], o = c.opts[at];
      return `<article class="ev${o ? ' done' : ''}">${has(c.big) ? `<img class="evbig" src="${ART}${c.big}.webp" alt="">` : ''}<h2>${has(c.big) ? '' : has(c.pic) ? ico(c.pic) : face(who, 28, moodOf(v, who))}<span>${esc(c.name)}</span></h2>${c.cause ? `<p class="cause">${esc(c.cause)}</p>` : ''}<div class="say" aria-live="polite">${says(v, c.lines || [])}${o && o.re ? says(v, [o.re]) : ''}</div>
        <div class="ans">${o ? `<p class="picked">✓ ${esc(o.t)}</p>` : c.opts.map((x, i) => btn(esc(x.t) + (x.cost ? `<small>${esc(x.cost)}</small>` : ''), {ui: 'say', i, k})).join('')}</div></article>` };
    const fitMsg = (fit && (fit.hurts || []).length && typeof U().vowTight === 'function' ? `<p class="warn">${ico('st-warn')}${esc(U().vowTight(fit.hurts.map(id => C(id).name)))}</p>` : '') + (fit && fit.buf > 0 && typeof U().bufSaved === 'function' ? `<p class="hint">${esc(U().bufSaved(fit.buf))}</p>` : '');
    return `<section class="talk daily"><div class="top">${now.mini ? '' : `<span class="tag">${esc(meeting('daily').name)}・突發</span>`}<h1 tabindex="-1">${esc(now.mini ? cards[0].name : H.today(cards.length))}</h1></div><div class="evs${cards.length > 1 ? ' multi' : ''}">${cards.map(one).join('')}</div>${dock(fitMsg + btn(esc(left ? H.left(left) : now.mini && now.rest ? H.endH : H.end), {ui: now.mini && now.rest ? 'huddled' : 'go', off: !left}, 'cta wide'))}</section>`;
  }
  const dailyActs = v => dailyItems(v).map((it, k) => ({it, k})).filter(({it}) => it.pick == null).map(({it, k}) => Object.assign({a: 'opt', i: it.opts[picks[k]].i}, v.scene.items ? {ev: it.key} : {}));
  /* 上一輪剛上線、卡著的狀況：舊客製、緩衝、客服量 */
  const strip = v => { if (!v.ch) return ''; const T = tx('strip');
    return `<ul class="strip">${[[T.custom(v.custom.n, v.custom.lock, v.custom.stuck), T.customTip], [T.buf(v.buf), T.bufTip], [T.vol(v.vol.n, v.vol.max), T.volTip]].map(([t, tip], i) => `<li class="${i === 0 && v.custom.full ? 'mid' : i === 2 && v.vol.n >= v.vol.max ? 'no' : ''}">${esc(t)}${info(tip)}</li>`).join('')}</ul>` };
  /* 私訊：誰要點頭、談了沒、同不同意 */
  const needText = (c, only) => c.need.filter(n => !only || n.who === only).map(n => { const desc = [tx('role')[n.role], n.soft && U().soft].filter(Boolean).join('，'); return `<span class="nb">${only ? '' : n.who ? esc(cast(n.who).name) : '<span aria-label="還不知道是誰">？</span>'}${desc ? `<small>（${esc(desc)}）</small>` : ''}${n.aligned ? ' ' + (n.role === 'help' ? (n.ok ? (U().helpOk ? '✓ ' + esc(U().helpOk) : '✓') : esc(U().helpNo || U().disagree)) : n.ok ? '✓' : esc(U().disagree)) : ''}</span>` }).join('、');
  const dmBox = v => v.ch || tut ? `<div class="dmbox"><h2>${ico('mail')}${esc(v.ch && v.dm.max ? U().dmTitle(v.dm.left, v.dm.max) : tx('dm'))}${v.ch ? info(U().dmTip, U().relTip) : ''}</h2>${v.ch && v.dm.why ? `<p class="hint">${esc(U().dmCeo)}</p>` : ''}<div class="who5">${team(v).map(id => { const p = v.people.find(x => x.id === id) || {}; return btn(`${face(id, 36, p.mood)}<small>${esc(cast(id).name)}</small>`, {ui: 'dm', id}) }).join('')}</div></div>` : '';
  /* 私訊視窗裡的「談卡片」和這一輪的回覆 */
  const dmReply = (x, id) => { const T = X().chain.dm, bag = x.role === 'ask' ? (x.ok ? T.askOk : T.askNo) : x.role === 'help' ? (x.ok ? T.helpOk || T.agree : T.helpNo || T.refuse) : x.role ? (x.ok ? T.agree : T.refuse) : T.wrong; return [(bag || {})[id], x.hint && T.hint[x.hint]].filter(Boolean).map(l => line(l).text) };
  const dmTalk = (v, id) => { if (!v.ch) return ''; const said = '';
    const mine = c => c.need.find(n => n.who === id) || {}, talked = c => mine(c).why === 'card-done';
    const open = v.phase === 'prep', list = open ? v.cards.filter(c => c.st === 'open' && c.kind !== 'debt' && c.need.some(n => n.who === id)) : [];
    return said + (!open ? `<p class="hint">${esc(U().dmClosed)}</p>` : !list.length ? `<p class="hint">${esc(U().dmNone)}</p>` : '') + (list.length ? `<h3>${esc(U().talkCard(v.dm.left))}</h3>${list.map(c => btn(`${esc(C(c.id).name)}<small>${talked(c) ? '✓ ' + esc(U().talked) : mine(c).why ? esc(WHY(mine(c).why)) : needText(c, id)}</small>`, Object.assign({a: 'dm', card: c.id, who: id}, mine(c).why === null ? {} : {off: false}), 'wide talk-card')).join('')}` : '') };

  /* Release 會議：工程和業務各說一句，逐張決定；沒談的人會擋下來，第 6 輪全部上線 */
  function release(v) {
    const s = v.scene, R = X().release, H = tx('huddle'), last = s.last;
    const stance = ok => has('eng-qa-pass') ? (ok ? 'qa-pass' : 'qa-block') : (ok ? 'hi' : 'lo');
    const nth = (L, k) => [].concat(L || [])[k % [].concat(L || []).length];
    const one = (it, k) => { const ok = it.qa === 'ok' && !(it.missing || []).length && it.why !== 'against', at = it.pick || ships[it.card], cd = v.cards.find(c => c.id === it.card) || {need: []}, o = cd.need.find(n => n.role === 'oppose' && n.who), a = cd.need.find(n => n.role === 'ask');
      const lines = R.talk({qa: it.qa, why: it.why, last, risk: it.risk, k, miss: it.missing || [], opp: o && {who: o.who, ok: !!o.ok, soft: !!o.soft, talked: !!o.aligned}, ask: a && a.who});
      const P = R.pusher({ask: a && a.who}), re = at && (at === 'hold' ? R.re.hold[P] : ok ? R.re.ok[P] : R.re.risk);
      return `<article class="ev${at ? ' done' : ''}"><h2><span>${esc(C(it.card).name)}</span></h2>${it.risk ? `<p class="risk ${esc(it.risk)}">${esc(U().risk(it.risk, it.hit && met(it.hit)))}</p>` : ''}
        <div class="say" aria-live="polite">${says(v, lines.filter(Boolean), id => id === 'eng' ? stance(ok) : id === 'sales' ? (ok ? 'hi' : mad('sales')) : (ok ? 'hi' : mad(id)))}${re ? says(v, [re]) : ''}</div>
        <div class="pair" role="group" aria-label="${esc(C(it.card).name)}">${it.opts.map(how => btn(esc(R.opts[how]), {ui: 'ship', k: it.card, i: how}, at === how ? 'sel' : '').replace('<button', `<button aria-pressed="${at === how}"`)).join('')}</div></article>` };
    const left = s.items.filter(it => !it.pick && !ships[it.card]).length;
    return `<section class="page faceoff"><h1 tabindex="-1">${esc(H.release)}</h1>${says(v, [last ? R.last : v.sprint === 1 ? R.first : R.open].concat(last ? R.final.health : []))}<div class="evs${s.items.length > 1 ? ' multi' : ''}">${s.items.map(one).join('')}</div>${dock(btn(esc(left ? H.left(left) : H.send), {ui: 'send', off: !left}, 'cta wide'))}</section>`;
  }

  /* 上線健康度：欠的債、有沒有 Eval、炸過幾次 */
  const healthBox = v => { const h = v.health, T = tx('health'); if (!h) return '';
    return `<div class="health ${esc(h.lv)}"><h2>${ico(h.lv === 'bad' ? 'st-warn' : 'st-info')}${esc(T.title)}<b>${esc(T.lv[h.lv])}</b>${info(T.tip(met(h.hit)))}</h2><ul>${h.parts.map(p => `<li class="${p.bad ? 'no' : p.id === 'debt' && p.n ? 'mid' : 'ok'}">${p.bad ? '✕' : p.id === 'debt' && p.n ? '△' : '✓'} ${esc(T[p.id](p.n))}</li>`).join('')}</ul></div>` };

  const got = (v, id) => (v.cards.find(c => c.id === id) || {}).truth;
  const tired = v => { const e = v.energy, carry = e.carry && !v.met.length && tx('carry'), L = [e.dull && U().dull, (e.lv === 'tired' || e.lv === 'burn') && tx('tips').energy, e.lv === 'burn' && U().burnCan].filter(Boolean); return (carry ? `<p class="hit">${ico('m-energy')}${esc(carry)}</p>` : '') + L.map(t => `<p class="hit">${ico('m-energy')}${esc(t)}</p>`).join('') };
  const sized = c => c && c.was ? `<br>${esc(KT().was(c.was[0], c.was[1], c.sp))}` : '';
  /* 準備：會議格狀。開了哪場會、有沒有查到，從 act 回傳的 ev 來 */
  function prep(v) {
    const M = held ? meeting(held.id) : null, L = M ? M.lines : [];
    const targets = v.cards.filter(c => c.st === 'open' && c.kind !== 'debt' && (meet === 'pbr' ? !c.was && !c.redo && !c.wrap : c.gap)).sort((a, b) => (meet === 'pbr') && !!b.lock - !!a.lock);
    const ask = meet ? `<div class="pickcard" role="group" aria-label="${esc(meeting(meet).name)}：查哪一張"><p><b>${esc(meeting(meet).name)}</b>：要${meet === 'pbr' ? '整理' : '查'}哪一張？${meet === 'pbr' ? '' : '方法不對查不到，體力一樣扣。'}</p>${targets.map(c => btn(`${esc(C(c.id).name)}${meet === 'pbr' ? '' : gapTag(c)}<small>${esc(meet === 'pbr' ? (c.lock ? U().lock : '先寫清楚，比較不會做超過') : C(c.id).gap)}</small>${meet === 'pbr' ? '' : `<small>${esc(gapt(c).where)}</small>`}`, {a: 'meet', id: meet, card: c.id})).join('')}${btn('取消', {ui: 'nomeet'}, 'ghost')}</div>` : '';
    const result = held && held.miss ? `<div class="miss" role="status">${cardName(held.miss)}：${esc(held.tired ? line(X().missTired).text : line(X().miss || '').text)}</div>` : held && held.unlock ? `<p class="miss ok" role="status">${esc(U().unlocked(C(held.unlock).name))}${sized(v.cards.find(c => c.id === held.unlock))}</p>` : held && got(v, held.card) ? `<p class="miss ok" role="status">${cardName(held.card)}查到了：${esc(truth(got(v, held.card)).find)}${held.deep ? `<br>${esc(line(X().deep(C(held.card).name)).text)}` : ''}</p>` : '';
    const room = ask || (M && huddle ? `<h1 tabindex="-1">${esc(M.name)}</h1>${M.hint ? `<p class="hint">這個會要做的：${esc(M.hint)}</p>` : ''}<div class="sub" tabindex="0" role="group" aria-label="${esc(M.name)}的對話">${says(v, L)}</div>${result}${tired(v)}${dock(btn(esc(tx('leave')), {ui: 'leave'}, 'cta wide'))}` : '');
    const base = `<section class="meet"><h1 tabindex="-1">開工前，要開哪些會？${info('每種會一個 Sprint 只能開一次。', tx('tips').gap)}</h1>${omenLine(v)}${strip(v)}${healthBox(v)}${dmBox(v)}${tired(v)}
      <div class="ans">${[true, false].map(can => v.meets.filter(m => m.can === can).map(m => { const M2 = meeting(m.id), tail = m.can ? (m.risk ? U().riskShort : '') : m.id === 'spike' && m.why === 'cap' ? U().spikeCap(m.eats, window.V3D.cap.min) : WHY(m.why); return btn(`${MEET[m.id] ? ico(MEET[m.id]) : ''}${esc(M2.name)}${tail ? `<em class="cost ${m.can ? 'tired' : 'no'}">${esc(tail)}</em>` : ''}${m.deep ? `<em class="cost ok">${esc(U().deepShort)}</em>` : ''}${m.can && m.eats ? `<em class="cost burn">吃掉本輪 ${m.eats} SP</em>` : ''}<small>${esc(M2.hint)}</small>`, !m.can ? {off: false} : m.id === 'sync' ? {a: 'meet', id: m.id} : {ui: 'meet', id: m.id}) }).join('')).join(btn('不開了，直接排 Sprint', {a: 'prep-done'}, 'cta'))}</div></section>`;
    return {base, room: room && `<section class="meet${meet ? ' picking' : ''}">${room}</section>`};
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
  function card(v, c) {
    /* 剩下的點數裝不下就按不了，原因寫在卡上 */
    const fits = c.sp <= v.cap.left, noRoom = c.st === 'open' && !c.lock && !fits ? `<em class="st drop">剩 ${v.cap.left} SP，排不下</em>` : '';
    const acts = c.st === 'in' ? btn(esc(U().out), {a: 'out', card: c.id}) : c.lock ? '' : btn(esc(U().put), fits ? {a: 'put', card: c.id} : {a: 'put', card: c.id, off: false}, 'cta');
    const K = C(c.id);
    const state = goalTag(c) + gapTag(c) + (c.due ? `<em class="st drop">${ico('st-time')}${esc(KT().due)}</em>` : '') + (c.wrap ? `<em class="st">${esc(U().wrap(c.sp))}</em>` : '') + (c.risk ? `<em class="st ${c.risk === 'bad' ? 'drop' : ''}">${esc(U().risk(c.risk))}</em>` : '') + (c.redo ? '<em class="st">停過，重做省點數</em>' : '') + ((c.links || []).length ? '<em class="st in">有連動</em>' : '') + (c.isNew ? `<em class="st new">${esc(U().isNew)}</em>` : '') + (c.loud ? `<em class="st">${ico('urgent')}很多人在催</em>` : '') + (c.lock ? `<em class="st lock">${esc(U().lock)}</em>` : '') + (c.promise && promiseText(c.promise) ? `<em class="st ${c.promise.st === 'broken' ? 'drop' : c.promise.st === 'kept' ? 'in' : ''}">${esc(promiseText(c.promise))}</em>` : '') + (c.st === 'in' ? '<em class="st in">已排入</em>' : noRoom);
    const size = c.was ? KT().was(c.was[0], c.was[1], c.sp) : '', gain = gainOf(c);
    /* Planning 只留排卡要看的；詳細欄位在 Backlog */
    return `<div class="card ${c.st}${c.lock ? ' locked' : ''}"><button type="button" class="tk" data-ui="ticket" data-id="${c.id}">${face(c.from, 36)}<span class="c-main">${cardName(c.id)}<span class="c-sub">${size ? `<span class="was">${esc(size)}</span>` : ''}${gain ? `<span class="gain">${c.gap ? '提案：' : ''}${esc(gain)}</span>` : ''}${c.debt ? `<em class="st drop">${ico('m-debt')}+${c.debt}${c.mayOwe ? `（+${c.mayOwe}？）` : ''} ${esc(DEBT().name)}</em>` : c.mayOwe ? `<em class="st">${ico('m-debt')}${esc(DEBT().name)} +${c.mayOwe}？</em>` : ''}${state}</span></span><span class="sp">${c.sp}<small>SP</small>${c.est ? `<small class="est">${c.est[0]}～${c.est[1]}</small>` : ''}</span></button>${acts ? `<div class="c-act">${acts}</div>` : ''}${alignRow(v, c)}</div>`;
  }
  const gainOf = c => { const good = Object.entries(c.fx || {}).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])[0], later = Object.entries(c.tax || {}).filter(x => x[1] > 0)[0]; return c.free ? freeText('card', c.free) : good ? `${met(good[0])} +${good[1]}` : later ? `每輪 ${met(later[0])} +${later[1]}` : '' };
  /* 技術債＝灰色鎖住的 ticket，占著 Sprint 容量；還得掉的才有按鈕 */
  const lockIc = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z"/></svg>';
  function debtCards(v, acts) {
    return v.debt.list.map(x => { const c = v.cards.find(k => k.id === 'D-' + x.src), isIn = c && c.st === 'in', fits = c && c.sp <= v.cap.left;
      const why = isIn ? '已排入還債' : !c ? (x.src === 'prompt' ? U().debtBlock(C('B10').name) : '') : fits ? '' : `剩 ${v.cap.left} SP，還不了`;
      return `<div class="card debt${isIn ? ' in' : ''}"><div class="d-row">${lockIc}<span class="c-main"><b>${esc(debtTitle(x.src))}</b><span class="c-sub"><span>${esc(DEBT().name)}・鎖住 ${x.n} SP</span>${why ? `<em class="st">${esc(why)}</em>` : ''}</span></span><span class="sp">${x.n}<small>SP</small></span></div>${acts && c ? `<div class="c-act">${isIn ? btn(esc(U().out), {a: 'out', card: c.id}) : btn(esc(U().payDebt(c.sp)), fits ? {a: 'put', card: c.id} : {a: 'put', card: c.id, off: false})}</div>` : ''}</div>` }).join('');
  }
  /* Jira 式欄位：沒查到的掛灰色「未知」，滑過或點開看怎麼解鎖 */
  const DIM = {client: 'user', data: 'data', legal: 'legal', tech: 'spike'};
  const unk = how => `<details class="unk"><summary title="${esc(how)}">未知</summary>${esc(how)}</details>`;
  const dim = (c, d) => c.gapt !== d ? '<span class="na">未列為缺口</span>' : c.truth ? esc(truth(c.truth).find) : unk(U().unlockBy(meeting(DIM[d]).name));
  function ticket(v, c) {
    const K = C(c.id), risk = c.risk && c.risk.legal, st = c.state === 'blown' ? U().outcome.boomed : c.state === 'fixed' ? U().outcome.fixed : c.st === 'in' ? '已排入' : c.st === 'done' ? (c.wait ? `做完・${U().wait}` : '做完' + (c.counts === false ? '・' + U().internal : '')) : c.st === 'stopped' ? '停掉' : c.st === 'held' ? U().outcome.held : c.lock ? U().lock : '待排';
    const size = `<b>${c.sp} SP</b>` + (c.was ? `・${esc(KT().was(c.was[0], c.was[1], c.sp))}` : c.est ? `・${esc(KT().est(c.est[0], c.est[1]))}${c.gapt === 'tech' && !c.truth ? '' : ' ' + unk(U().unlockBy(meeting('pbr').name))}` : '');
    const row = (t, x) => x ? `<dt>${t}</dt><dd>${x}</dd>` : '';
    return `<details class="ticket ${c.st}" data-id="bk-${c.id}"${open.has('bk-' + c.id) ? ' open' : ''}><summary>${face(c.from, 28)}<span class="c-main"><b>${esc(K.name)}</b><span class="c-sub"><span class="status">${esc(st)}</span>${goalTag(c)}${gapTag(c)}</span></span><span class="sp">${c.sp}<small>SP</small></span></summary>
      <dl>${row(U().field.research, dim(c, 'client'))}${row(U().field.data, dim(c, 'data'))}${row(U().field.tech, size + (c.gapt === 'tech' ? `<br>${dim(c, 'tech')}` : ''))}${row(ico('d-legal') + U().field.legal, risk ? `<em class="risk ${esc(risk)}">${esc(({low: '低', mid: '中', high: '高'})[risk] || risk)}</em>` : c.gapt !== 'legal' ? unk(U().noLegal) : dim(c, 'legal'))}
      ${row(U().from, `${esc(cast(c.from).name)}・${esc(cast(c.from).role)}`)}${row('做什麼', esc(K.one))}${row(U().who, K.who ? `${esc(K.who)}｜${esc(goalNote(c.goal))}` : '')}${row(U().gap, c.truth ? '' : esc(K.gap))}${row(c.gap ? '提案寫的' : '查過後', [effects(c.fx) && '上線時 ' + effects(c.fx), effects(c.tax) && '之後每輪 ' + effects(c.tax), c.free ? freeText('card', c.free) : ''].filter(Boolean).map(esc).join('<br>') || '指標不會直接變')}${row(esc(DEBT().name), esc(DEBT().add(c.debt)) + (c.debtCut ? `<br>${esc(DEBT().cut)}` : ''))}${row('被放', c.skips > 1 ? esc(KT().skips(c.skips)) : '')}${row('重做', c.redo ? esc(U().redo) : '')}${row('回頭', c.oneway ? `<b class="ow">${esc(U().oneway)}</b>` : '還能回頭')}</dl>
      ${terms(c.id, K.name, K.one, K.who, c.truth ? truth(c.truth).find : K.gap, c.lock && meeting('pbr').name)}${(c.links || []).length ? `<ul class="links">${linkText(c)}</ul>` : ''}</details>`;
  }
  const FILTERS = [['all', '全部', () => true], ['fit', '排得進去', (c, v) => c.st === 'open' && !c.lock && c.sp <= v.cap.left], ['gap', '還有缺口', c => c.gap], ['lock', '要先 Refinement', c => !!c.lock]];
  const pick = (name, val, cards, v) => `<label class="flt">篩選<select data-ui="${name}">${FILTERS.map(([id, t, ok]) => `<option value="${id}"${id === val ? ' selected' : ''}>${t}（${cards.filter(c => ok(c, v)).length}）</option>`).join('')}</select></label>`;
  const shownBy = (val, v, cards) => cards.filter(c => FILTERS.find(f => f[0] === val)[2](c, v));
  function list(v, cards) {
    /* 這一輪排不了的（上鎖、比可用點數還大）放最後；用 room 不用 left，排卡時順序才不會跳 */
    const no = c => c.st === 'open' && (!!c.lock || c.sp > v.cap.room), shown = shownBy(flt, v, cards).sort((a, b) => no(a) - no(b) || !!b.wrap - !!a.wrap);   /* 上一輪沒做完的自己排進來了，放最前面 */
    /* 技術債放在排得進去的後面、排不進去的前面：能還的時候一眼看得到 */
    const rows = L => L.map(c => card(v, c)).join(''), debt = flt === 'all' ? debtCards(v, true) : '';
    return `${pick('flt', flt, cards, v)}${shown.length ? rows(shown.filter(c => !no(c))) + debt + rows(shown.filter(no)) : '<p class="hint">這個分類現在沒有卡。</p>' + debt}${cards.some(c => c.lock && c.st === 'open') ? `<div class="backrow">${back(v)}</div>` : ''}`;
  }
  function plan(v) {
    const cards = v.cards.filter(c => c.kind !== 'debt' && (c.st === 'open' || c.st === 'in')), ins = v.cards.filter(c => c.st === 'in');
    const can = ins.filter(c => c.canBet !== false), bc = can.some(c => c.id === betCard) ? betCard : v.bet ? v.bet.card : can[0] && can[0].id;
    const bet = !ins.length ? `<p class="hint">${esc(U().empty)}沒排卡就不用設停損。</p>` : !can.length ? '<p class="hint">這一輪排的東西不用設停損。</p>' : `<div class="chips" role="group" aria-label="哪一張要設停損">${can.map(c => btn(esc(C(c.id).name), {ui: 'betcard', id: c.id}, c.id === bc ? 'sel' : '')).join('')}</div><p class="hint"><b>${esc(U().stopCost(((X().stopAsk || {}).costs || [])[0]))}</b></p><div class="opts">${[0, 1, 2].map(i => btn(esc(stopText(bc, i)), {a: 'bet', card: bc, stop: i}, v.bet && v.bet.card === bc && v.bet.stop === i ? 'sel' : '')).join('')}</div>`;
    const K = v.cap, more = K.freed || 0, slots = Array.from({length: K.all}, (_, i) => `<i class="${i < K.used ? 'on' : i >= K.room ? 'tax' : i >= K.room - more ? 'freed' : ''}"></i>`).join('');
    /* SP 加減的原因（含技術債）全部列出，名字和下面扣點的說明一致 */
    const why3 = (K.why || []).map(x => ({t: (x.who && (x.why === 'cut' || x.why === 'help') ? cast(x.who).name : '') + (X().capWhy[x.why] || LOST(x.why)), n: x.n}));
    const sum = `${K.all}${why3.map(x => ` ${x.n > 0 ? '＋' : '−'} ${x.t} ${Math.abs(x.n)}`).join('')}`;
    const done = [K.used, v.bet || (ins.length && !can.length)], steps = v.rl ? '' : `<nav class="steps" aria-label="步驟">${STEPS.map((t, i) => btn(`${i + 1} ${t}${done[i] ? ' ✓' : ''}`, {ui: 'step', i}, i === step ? 'sel' : '')).join('')}</nav>`;
    if (v.rl) step = 0;
    const open1 = v.ready === false && v.unready ? v.unready.n : 0;
    const brokenDues = (v.dues || []).filter(d => d.st === 'broken'), freedDues = (v.dues || []).filter(d => d.st === 'freed');
    const dueWarn = brokenDues.length ? `<p class="warn due-warn">${ico('st-warn')}${esc(brokenDues.map(d => C(d.id).name).join('、'))}：${esc(U().promise.broken)}</p>` : freedDues.length ? `<p class="hint due-warn">${esc(freedDues.map(d => `${C(d.id).name}（${promiseText(d)}）`).join('、'))}</p>` : '';
    const ateLine = K.ate && K.ate.saved > 0 && typeof U().bufSaved === 'function' ? `<p class="freed ate">${esc(X().capWhy.event)} ${K.ate.n} → ${esc(U().bufSaved(K.ate.saved))}${K.ate.lost ? `（${esc(U().cap)} −${K.ate.lost}）` : ''}</p>` : '';
    const planNotes = ateLine || dueWarn ? `<div class="plan-notes">${ateLine}${dueWarn}</div>` : '';
    return `<section class="plan s${step}${v.rl ? ' rl' : ''}"><h1 tabindex="-1">${esc(U().sprint(v.sprint))}・${esc(U().phase.plan)}${info(tx('tips').cap, tx('tips').oneway)}</h1>
      ${omenLine(v)}${v.sprint === v.gateAt && v.gateReq ? `<div class="gatebox"><h2>${ico('milestone')}這一輪結束就${esc(X().gate.title)}${info(tx('tips').gate)}</h2>${reqList(v)}</div>` : ''}
      ${strip(v)}${healthBox(v)}${steps}
      <div class="p-list"><h2>${esc(U().backlog)}<small>已排 ${ins.length} 張・${K.used} SP</small></h2>${list(v, cards)}</div>
      ${planNotes}
      ${v.rl ? '' : `<div class="p-bet box"><h2>停損${info(U().betHint, '定案前都能改。條件出現的話，Review 會問你：照講好的停，還是繼續做。')}</h2>${bet}</div>`}
      <div class="bar"><div class="cap"><p>${esc(sum)} ＝ <b>可用 ${K.room} SP</b>・已排 ${K.used}</p>${ateLine}${more ? `<p class="freed">${esc(freeText('bar', more))}</p>` : ''}<div class="slots" role="img" aria-label="已排 ${K.used}，還能放 ${K.left}，不能用 ${Math.max(0, K.all - K.room)}">${slots}</div></div>
        ${btn(esc(U().lockPlan), {a: 'lock', off: !!v.canLock}, 'cta lock')}${step < 1 && !v.rl ? btn('下一步：' + STEPS[step + 1], {ui: 'step', i: step + 1}, 'cta next') : ''}${open1 ? `<p class="warn">${ico('st-warn')}${esc(U().unready(open1))}</p>` : ''}${dueWarn}<p class="todo">${!ins.length && v.canLock ? esc(U().empty) : v.canLock && v.ready !== false ? '✓ 可以定案' : esc(v.why ? WHY(v.why) : '')}</p></div></section>`;
  }

  /* 指標為什麼動：把這一步的 ev 照來源列出來 */
  /* 事件本身和你選的做法分開列：act() 在 Daily 選做法那一步就把那筆標成 by:'opt'，不靠紀錄順序猜 */
  const why = (skip = []) => { const by = new Map(), E = X().events || {}, F = (X().okr || {}).fx; log.forEach(e => { if (e.t !== 'fx' || skip.includes(e.src)) return; const key = (e.by === 'opt' ? '>' : '') + e.src, f = by.get(key) || {}; for (const [k, n] of Object.entries(e.fx)) f[k] = (f[k] || 0) + n; by.set(key, f) });
    const name = key => { if (key[0] !== '>') return srcName(key); const v = V3.view(S), h = (v.hist.find(h => h.sprint === v.sprint) || {}).event; return U().choice((((E[key.slice(1)] || {}).opts || [])[h && h.opt] || {}).t || '') };
    return by.size ? `<h2>指標怎麼變的</h2><ul class="why">${[...by].map(([key, fx]) => { const b = `<b>${esc(name(key))}</b>`; return `<li>${F ? F(b, esc(effects(fx))) : b + esc(effects(fx))}</li>` }).join('')}</ul>` : '' };
  function review(v, title) {
    const r = v.result || {cards: []}, ask = X().stopAsk, q = r.askStop;
    if (r.made) return `<section class="page"><h1 tabindex="-1">${esc(U().sprint(v.sprint))}・${esc(meeting('review').name)}</h1>${v.gateReq ? `<p class="hint">${esc(U().before)}</p>${reqList(v)}${(r.pending || []).length ? `<p class="hint">${esc(U().pending(r.pending.length))}</p>` : ''}` : ''}<h2>${esc(U().made)}</h2><ul class="list">${(r.pays || []).map(p => `<li class="ok">✓ ${cardName(p.id)}<p>${esc(DEBT().name)} −${p.n}</p></li>`).join('')}${r.made.map(c => `<li>${cardName(c.id)}<p class="tags">${[c.over && `比預期多花 ${c.over} 點${v.sprint >= V3.last ? '' : '，下輪扣'}`, c.eased && typeof U().bufSaved === 'function' && U().bufSaved(c.eased), c.under && KT().under(c.under), c.debt && `${DEBT().name} +${c.debt}`, c.willOwe && `${tx('steps').release}：${DEBT().name} +${c.willOwe}`].filter(Boolean).join('・')}</p></li>`).join('') || `<li>${esc(U().empty)}</li>`}</ul>${dock(btn(esc(U().next), {a: 'next'}, 'cta wide'))}</section>`;
    const item = c => { const no = ['rejected', 'failed'].includes(c.outcome) && tx('align')[c.outcome], vt = verdictText(v, c);
      if (v.rl) { const miss = c.unaligned || [], tag = c.verdict === 'fixed' ? tx('outcome').fixed : c.outcome === 'launched' && c.verdict === 'internal' ? tx('outcome').done : tx('outcome')[c.outcome];
        return `<li>${cardName(c.id)}<em class="st ${c.outcome === 'launched' || c.verdict === 'fixed' ? 'in' : 'drop'}">${esc(tag)}${c.hit ? `・${esc(U().hit(met(c.hit)))}` : ''}</em>${miss.length ? `<p class="hit">${miss.map(id => face(id, 28, mad(id))).join('')}${ico(pic('n-reject', 'st-warn'))}${esc(tx('align').missed)}：${names(miss)}</p>` : ''}${c.verdict === 'wait' || c.wait ? `<p>${esc(vt || U().waitNext)}</p>` : c.verdict === 'blown' || c.state === 'blown' || c.verdict === 'fixed' ? `<p class="result">${esc(vt)}</p>` : `${c.truth ? `<p>${esc(truth(c.truth).signal)}</p>` : ''}${vt ? `<p class="result">${esc(vt)}</p>` : ''}`}<p class="tags">${[c.over && `比預期多花 ${c.over} 點${v.sprint >= V3.last ? '' : '，下輪扣'}`, c.eased && typeof U().bufSaved === 'function' && U().bufSaved(c.eased), c.under && KT().under(c.under), c.debt && `${DEBT().name} +${c.debt}`].filter(Boolean).join('・')}</p>${terms('r' + c.id, C(c.id).name, c.truth && truth(c.truth).signal)}</li>` }
      return `<li>${cardName(c.id)}${no ? `<p class="hit">${c.unaligned.map(id => face(id, 28, mad(id))).join('')}${ico(pic('n-reject', 'st-warn'))}${esc(no)}<br>${esc(tx('align').missed)}：${names(c.unaligned)}</p>` : ''}<p>${!c.truth ? '結果還不知道，先決定停不停。' : no ? '查出來：' + esc(truth(c.truth).find) : c.st === 'stopped' ? '停下來才看清楚：' + esc(truth(c.truth).find) : esc(truth(c.truth).signal)}</p>${!no && vt ? `<p class="${c.st === 'done' && c.flop !== true && goalOf(v, c.id) === 'launch' ? 'miss ok' : 'result'}">${esc(vt)}</p>` : ''}<p class="tags">${[c.signal === false && '停損條件沒出現', c.over && `比預期多花 ${c.over} 點${v.sprint >= V3.last ? '' : '，下輪扣'}`, c.under && KT().under(c.under), c.debt && `${DEBT().name} +${c.debt}`].filter(Boolean).join('・')}</p>${noTell(c)}${terms('r' + c.id, C(c.id).name, c.truth && truth(c.truth).signal, c.truth && c.st === 'stopped' && truth(c.truth).find)}</li>` };
    const head = `<h1 tabindex="-1">${esc(U().sprint(v.sprint))}・${esc(title || meeting('review').name)}</h1>`;
    return `<section class="page">${head}${q && v.bet ? `<div class="box stop" role="group" aria-label="停損"><h2>${ico('st-warn')}${esc(ask.title)}</h2><p>${cardName(q)}：${esc(stopText(q, v.bet.stop))}</p><div class="opts">${['stop', 'go'].map((a, i) => btn(`${esc(ask.opts[i])}<small>${esc((ask.costs || [])[i])}</small>`, {a})).join('')}</div>${says(v, ask.lines)}${terms('stop', C(q).name, stopText(q, v.bet.stop))}</div>` : ''}${v.gateReq ? `<p class="goalnow">${esc(flowReq(v.gateReq.flow.have, v.gateReq.flow.need, v.gateReq.flow.wait))}</p>` : ''}<ul class="list">${(r.pays || []).map(p => `<li class="ok">✓ ${cardName(p.id)}<p>${esc(DEBT().name)} −${p.n}</p></li>`).join('')}${r.cards.length ? r.cards.map(item).join('') : (r.pays || []).length ? '' : `<li>${esc(U().empty)}</li>`}</ul>
      ${q && v.bet ? '' : dock(btn(esc(U().next), {a: 'next'}, 'cta wide'))}</section>`;
  }
  function gate(v) {
    const g = (v.result || {}).gate || {pass: false, kept: [], broken: []};
    const list = (t, L, ok) => `<h2>${t}</h2><ul class="list">${L.length ? L.map(id => `<li class="${ok ? 'ok' : 'no'}">${ico(ok ? 'st-done' : 'st-warn')}${gname(id)}</li>`).join('') : '<li>沒有</li>'}</ul>`;
    const goalLine = x => [x.ok, x.id === 'flow' ? flowReq(x.have, x.need, x.wait) : U().reqGoal(met(x.id), x.have, x.need)], gl = (g.goals || []).map(goalLine);
    const lists = g.goals ? `<h2>${esc(U().goalsT)}</h2><ul class="list">${gl.map(([ok, s]) => `<li class="${ok ? 'ok' : 'no'}">${ico(ok ? 'st-done' : 'st-warn')}${esc(s)}</li>`).join('')}</ul>${list(U().kept + '・' + U().cardsT, g.cards.kept.filter(id => (v.cards.find(c => c.id === id) || {}).state !== 'blown'), true)}${list(U().broken + '・' + U().cardsT, g.cards.broken, false)}` : list(U().kept, g.kept, true) + list(U().broken, g.broken, false);
    return `<section class="page"><h1 tabindex="-1">${esc(U().sprint(v.sprint))} ${esc(X().gate.title)}：${g.pass ? '放行' : '沒過'}</h1>${says(v, X().gate[g.pass ? 'pass' : 'fail'])}${lists}${dock(btn(v.sprint >= V3.last ? '看回顧' : '進下一個 Sprint', {a: 'next'}, 'cta wide'))}</section>`;
  }
  const nextSeason = v => { const ids = (v.next || []).map(x => x.event), L = ((X().chain || {}).nextSeason || []).filter(n => n.events.some(e => ids.includes(e)));
    return L.length ? `<ul class="list">${L.map(n => { const x = v.next.find(x => n.events.includes(x.event)), from = x && fromText(x.from); return `<li>${esc(n.line)}${from ? `<small>${esc(U().because(x.from.sprint, from))}</small>` : ''}</li>` }).join('')}</ul>` : '' };
  const extraText = x => (x.extra || []).map(e => { const fx = effects(e.fx); return typeof U().slaExtra === 'function' ? U().slaExtra(fx) : `${e.event && events()[e.event] ? events()[e.event].name : srcName(e.event)}：${fx}` }).join('；');
  const traceList = v => (v.trace || []).length ? `<h2>${esc(U().trace)}</h2><ol class="trace">${v.trace.map(t => `<li><p><b>${esc(U().sprint(t.from.sprint))}</b> ${esc(fromText(t.from))}</p><ul>${t.steps.map(s => `<li><small>${esc(U().sprint(s.sprint))}</small>${esc(newsTitle(s))}${Object.keys(s.fx).length ? `<small>${esc(effects(s.fx))}</small>` : ''}${extraText(s) ? `<small>${esc(extraText(s))}</small>` : ''}</li>`).join('')}</ul></li>`).join('')}</ol>` : '';
  /* 停掉的卡沒上線，不能寫上線後的訊號；查過的卡，「當時知道」已經寫過了 */
  const bounced = (v, k) => ((v.hist.find(h => h.sprint === k.sprint) || {}).unaligned || []).find(u => u.card === k.card);
  const seen = (k, no) => { const t = no ? (k.knew ? '' : '查出來：' + truth(k.truth).find) : k.then === 'saved' || k.then === 'missed' ? (k.knew ? '' : '停下來才看清楚：' + truth(k.truth).find) : truth(k.truth).signal; return t ? `<p>${esc(t)}</p>` : '' };
  const learn = ids => { const id = (ids || [])[0]; return id ? `<a class="learn" href="learn.html#${encodeURIComponent(id)}">延伸閱讀：${esc((window.CONCEPTS || {})[id] || '知識庫')}</a>` : '' };
  function end(v) {
    const E = X().end, K = v.end || {kind: 'demo'};
    if (tut) return `<section class="page"><div class="hero win">${face('pm', 96, 'hi')}<h1 tabindex="-1">${esc(E.kind.tut)}</h1><p>${esc(E.note.tut)}</p><p>${esc((X().tut || {}).end)}</p></div>${dock(btn(askNew ? '確定開新的一季？' : esc(tx('home').first), {ui: 'start'}, 'cta wide') + (askNew ? warnNew : ''))}${btn(esc(tx('menu').home), {ui: 'home'}, 'wide')}</section>`;
    const tone = K.kind === 'pass' || K.kind === 'demo' ? 'win' : K.kind === 'blow' ? 'lost' : 'short';
    const why = (K.why || []).map(w => w.id === 'flow' ? U().endWhy.flow(w.have, w.need) : w.id === 'broken' ? U().endWhy.broken(w.have, w.need, (w.cards || []).map(id => C(id).name)) : U().endWhy.goal(met(w.id), w.have, w.need)), w = K.kind === 'miss' && (K.why || [])[0], title = w && (E.missWhy || {})[w.id] ? E.missWhy[w.id](w.have, w.need) : why[0] || E.kind[K.kind] || (K.kind === 'demo-miss' ? '第一次發布沒過' : K.kind);
    const endNote = (w && (E.missNote || {})[w.id]) || (E.note || {})[K.kind], B = X().boss && X().boss.end, bossLine = B && ((w && (B.missWhy || {})[w.id]) || B[K.kind]);
    const finalMet = m => { const g = ((K.gate && K.gate.goals) || []).find(x => x.id === m.id), need = g ? g.need : v.win && v.win.need && v.win.need[m.id] != null ? v.win.need[m.id] : null;
      const bad = K.fail === m.id || (K.why || []).some(x => x.id === m.id) || (g && !g.ok) || (K.kind !== 'blow' && !g && !(K.why || []).length && need != null && m.v < need);
      const ok = !bad && (g ? g.ok : K.kind !== 'blow' && need != null);
      const sub = need != null ? `${bad ? '✕ ' : ok ? '✓ ' : ''}目標 ${need}` : `${bad ? '✕ ' : ''}失敗線 ${m.fail}`;
      return `<li class="${bad ? 'danger' : ok ? 'ok' : ''}"><span>${esc(met(m.id))}</span><b>${m.v}</b><small>${esc(sub)}</small></li>` };
    return `<section class="page"><div class="hero ${tone}">${face('pm', 96, {win: 'hi', lost: 'lo', short: 'neutral'}[tone])}<h1 tabindex="-1">${esc(title)}</h1>${endNote ? `<p>${esc(endNote)}</p>` : ''}${w && w.cards && w.cards.length ? `<p>${esc(E.missCards(w.cards.map(id => C(id).name).join('、')))}</p>` : ''}${K.fail && (E.fail || {})[K.fail] ? `<p>${esc(E.fail[K.fail])}</p>` : ''}</div>${v.ch && bossLine ? says(v, [bossLine], () => 'neutral') : ''}${why.length > 1 ? `<ul class="list">${why.slice(1).map(s => `<li class="no">${ico('st-warn')}${esc(s)}</li>`).join('')}</ul>` : ''}${nextSeason(v)}${Object.keys(v.gates).length ? `<ul class="checks" aria-label="${esc(X().gate.title)}結果">${Object.entries(v.gates).map(([n, ok]) => `<li class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '✕'} ${esc(U().sprint(+n))} ${esc(X().gate.title)}${ok ? '過了' : '沒過'}</li>`).join('')}</ul>` : ''}
      <ul class="met final" aria-label="最後指標">${v.metrics.map(finalMet).join('')}</ul>${traceList(v)}<h2>${esc(E.keys)}</h2><ol class="keys">${v.keys.map(k => { const no = bounced(v, k); return `<li class="${!no && (k.then === 'good' || k.then === 'saved') ? 'ok' : 'no'}"><h2>${esc(U().sprint(k.sprint))}・${cardName(k.card)}</h2><p>${esc(E.knew(k.knew ? truth(k.truth).find || '（內容補上中）' : '', v.keys.indexOf(k)))}</p>${v.rl ? (k.boom ? `<p>${esc(U().boomAt(k.boom))}</p>` : '') : `<p>${esc(E.bet(k.bet == null ? '' : stopText(k.card, k.bet)))}</p>`}${k.state === 'blown' || k.boom ? '' : seen(k, no)}${noTell(k)}<p class="verdict">${esc(no ? tx('align')[no.how] : E.then(k.then))}</p>${learn(((window.V3L || {}).cards || {})[k.card])}</li>` }).join('') || '<li>這一季沒有排任何東西。</li>'}</ol>${dock(btn(ico('nav-retry') + esc(U().restart), {ui: 'restart'}, 'cta wide'))}</section>`;
  }

  /* 用語：從畫面上的字比對 V3L.terms（含 also），長的先比；一次只開一個。w＝開在哪一塊 */
  function terms(w, ...texts) {
    const T = (window.V3L || {}).terms || {}; let s = texts.filter(Boolean).join(' ');
    const names = Object.keys(T).filter(k => k !== 'PM').flatMap(k => [k].concat(T[k].also || []).map(n => [n, k])).sort((a, b) => b[0].length - a[0].length), hit = [];
    for (const [n, k] of names) if (s.includes(n)) { s = s.split(n).join('　'); if (!hit.includes(k)) hit.push(k) }
    if (!hit.length) return '';
    const open1 = hit.find(k => term === w + ':' + k);
    return `<div class="terms">${hit.map(k => btn(T[k].concept ? esc(k) : `${esc(k)} ？`, {ui: 'term', k, w}, T[k].concept ? 'kb' : '').replace('<button', `<button aria-expanded="${k === open1}"`)).join('')}${open1 ? `<p>${esc(T[open1].short)}${T[open1].concept ? ` <a class="learn" href="learn.html#${encodeURIComponent(T[open1].concept)}">看知識庫</a>` : ''}</p>` : ''}</div>`;
  }
  const dock = h => `<div class="dock">${h}</div>`;
  const warnNew = '<p class="miss" role="status">目前的進度會不見。再按一次才開始。</p>';
  function setup() {
    const saved = window.v3Save && v3Save.load(), stale = window.v3Save && v3Save.stale;
    const row = (k, title, list) => `<fieldset><legend>${title}</legend>${list.map(([id, t, d]) => btn(`${t}${d ? `<small>${d}</small>` : ''}`, {ui: 'sel', k, id}, sel[k] === id ? 'sel' : '').replace('<button', `<button aria-pressed="${sel[k] === id}"`)).join('')}</fieldset>`;
    const at = saved && V3.view(saved), isNew = !at && !store.get(PLAYED);
    const teach = btn(esc(tx('home').tut), {ui: 'tut'}, isNew ? 'cta wide' : 'wide'), more = open.has('custom');
    const start = btn(esc(at ? U().newSeason : U().start), {ui: 'expand'}, !at && !isNew ? 'cta wide' : 'wide').replace('<button', `<button aria-expanded="${more}"`);
    const go = btn(esc(askNew ? '確定開新的一季？' : U().begin), {ui: 'start'}, 'cta wide');
    return `<section class="page home"><picture><source media="(min-width:900px)" srcset="${ART}v3-home-wide.webp"><img src="${ART}v3-home-tall.webp" alt=""></picture><h1 tabindex="-1">PM 判斷力模擬器</h1><p class="lead">${esc(tx('home').line)}</p>${stale ? '<p class="miss" role="status">遊戲更新了，上次的進度接不上，請重新開始。</p>' : ''}
      <div class="acts">${at ? btn(`${esc(U().cont)}<small>${esc(U().sprint(at.sprint))}・${esc(U().phase[at.phase] || at.phase)}</small>`, {ui: 'resume'}, 'cta wide') : ''}${isNew ? teach + start : start + teach}<a class="btn wide" href="learn.html">${ico('nav-learn')}${esc(tx('menu').learn)}</a></div>
      ${more ? `<div id="custom" class="custom"><h2>${esc(tx('home').custom)}</h2>${row('bg', '你的出身', [['general', '一般', '沒有特別加成'], ['eng', '工程師', '比較看得懂架構風險'], ['design', '設計', '比較看得出使用者行為']])}${row('tie', '跟誰比較熟', [['design', '設計團隊'], ['eng', '工程團隊'], ['sales', '業務團隊']])}${dock((askNew ? warnNew : '') + go)}</div>` : ''}${winBox()}</section>`;
  }

  /* 線索區只放線索：口風＋查到的事 */
  const clueKeys = v => v.cards.filter(c => c.truth).map(c => c.truth).concat(v.omen ? [v.omen.id] : []);
  function clues(v) {
    const found = v.cards.filter(c => c.truth);
    return `${omenLine(v)}<h3>${esc(tx('clues').found)}</h3>${found.length ? `<ul>${found.map(c => `<li>${cardName(c.id)}<span>${esc(truth(c.truth).find)}</span></li>`).join('')}</ul>` : `<p class="hint">${esc(tx('clues').none)}</p>`}`;
  }
  function backlog(v) {
    const cards = v.cards.filter(c => c.kind !== 'debt');
    return `<p class="spnow">${esc(U().sprint(v.sprint))}・${spNow(v)}</p>${pick('bflt', bflt, cards, v)}${shownBy(bflt, v, cards).map(c => ticket(v, c)).join('') || '<p class="hint">這個分類現在沒有卡。</p>'}${bflt === 'all' ? debtCards(v, false) : ''}`;
  }
  /* 每個 Sprint 最後看到的指標值，存在這台裝置上（rules 的 hist 還沒帶指標） */
  const okrLog = () => { try { return JSON.parse(store.get(OKR)) || {} } catch (e) { return {} } };
  const okrSave = v => { if (tut || v.phase === 'intro') return; const L = okrLog(); L[v.sprint] = Object.assign(Object.fromEntries(v.metrics.map(m => [m.id, m.v])), {debt: v.debt.all}); store.set(OKR, JSON.stringify(L)) };
  /* 舊規則 opts 是陣列（用順序），事件鏈是物件（用 id） */
  const optText = (E, o) => { const t = (((E || {}).opts || {})[o] || {}).t; return typeof t === 'function' ? t('') : t };
  /* 一則通知的標題；回顧的步驟也用它 */
  function newsTitle(x) {
    const T = tx('news'), O = X().okr, nm = x.card ? C(x.card).name : '', E = x.event && events()[x.event];
    if (x.kind === 'saved') return `${savedBy(x.why, x.part, !!E)}${E ? `（${E.name}）` : ''}`;
    if (x.kind === 'result') { const st = ((S ? V3.view(S).cards : []).find(c => c.id === x.card) || {}).state; return st === 'used' ? O.used(nm) : st === 'unused' ? O.flop(nm) : st === 'fixed' && O.fixed ? O.fixed(nm) : T.done(nm) }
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
    if (f.step === 'mood') return T.mood(cast(f.who).name, f.how);
    if (f.step === 'daily') return T.daily(E ? E.name : nm, E ? optText(E, f.opt) : ((X().bug.opts || {})[f.opt] || {}).t);
    if (['full', 'custom', 'vol'].includes(f.how) && f.step === 'plan') return T[f.how];
    if (f.step === 'release') return f.how === 'hold' ? T.hold(nm) : f.qa === 'bug' ? T.shipBug(nm) : f.qa === 'untested' ? T.shipRaw(nm) : T.ship(nm);
    return f.how === 'skip' ? T.skip(nm) : T.did(nm);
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
    const L = trend(v), G = tx('dash'), goalAt = x => x.goal;
    const head = (icon, name, val) => `<h3>${ico(icon)}<span>${esc(name)}</span>${val == null ? '' : `<b>${val}</b>`}</h3>`;
    const main = x => x.id === 'ren' || x.id === 'gm';
    const big = v.metrics.filter(main).map(x => { const g = goalAt(x), mark = (pos, cls) => pos == null ? '' : `<s class="${cls}" style="left:${pos}%"></s>`;
      return `<article class="kpi" id="kpi-${x.id}">${head(MICON[x.id], met(x.id), x.v)}<div class="bullet" role="img" aria-label="${esc(met(x.id))} ${x.v}，${esc(G.fail)} ${x.fail}${g ? `，${esc(G.goal)} ${g}` : ''}"><u style="width:${Math.max(0, Math.min(100, x.v))}%"></u>${mark(x.fail, 'red')}${mark(g, 'purple')}</div><p class="marks"><span><i class="red"></i>${esc(G.fail)} ${x.fail}</span>${g ? `<span><i class="purple"></i>${esc(G.goal)} ${g}</span>` : ''}</p>${spark(v, x.id, met(x.id), L, 100, x.fail, g)}</article>` }).join('');
    const debtMax = Math.max(window.V3D.debt.max, v.debt.all);
    const small = v.metrics.filter(x => !main(x)).map(x => `<article class="kpi" id="kpi-${x.id}">${head(MICON[x.id], met(x.id), x.v)}${spark(v, x.id, met(x.id), L, 100, x.fail, null)}</article>`).join('')
      + `<article class="kpi" id="kpi-debt">${head('m-debt', DEBT().name, v.debt.all)}${spark(v, 'debt', DEBT().name, L, debtMax, null, null)}</article>`;
    const w = v.win, q = v.gateReq; let goals = '';
    if (w) {
      const waitSet = new Set(w.wait || []), list = w.have.concat((w.wait || []).filter(id => !w.have.includes(id)));
      const slots = Array.from({length: w.need.flow}, (_, i) => { const id = list[i]; if (!id) return `<li><span class="sr">${esc(G.empty)}</span></li>`; const isW = waitSet.has(id); return `<li class="${isW ? 'wait' : 'ok'}" tabindex="0" data-tip="${esc(C(id).name)}${isW ? `（${esc(G.wait)}）` : ''}">${ico(isW ? 'st-time' : 'st-done')}<span class="sr">${esc(C(id).name)}${isW ? `・${esc(G.wait)}` : ''}</span></li>` }).join('');
      const max = w.need.broken, used = v.rl ? w.broken : q ? q.broken.have : 0;
      goals = `<div class="goals"><article class="kpi">${head('milestone', G.story, `${w.have.length}／${w.need.flow}`)}${(w.wait || []).length ? `<p class="marks">${esc(G.wait)} ${w.wait.length}</p>` : ''}<ol class="slot3">${slots}</ol></article><article class="kpi">${head('scale', G.broken, null)}<p class="token" role="img" aria-label="${esc(G.left(Math.max(0, max - used)))}">${Array.from({length: max}, (_, i) => `<i class="${i < used ? 'spent' : ''}"></i>`).join('')}${used > max ? `<b>+${used - max}</b>` : ''}</p></article></div>` }
    const ss = Object.keys(L).map(Number).filter(n => n <= v.sprint).sort((a, b) => a - b);
    const table = ss.length ? `<details class="tbl"><summary>${esc(G.table)}</summary><table class="okrh"><thead><tr><th scope="col">指標</th>${ss.map(n => `<th scope="col">S${n}</th>`).join('')}</tr></thead><tbody>${v.metrics.map(m => `<tr><th scope="row">${esc(met(m.id))}</th>${ss.map(n => `<td>${L[n][m.id] == null ? '' : L[n][m.id]}</td>`).join('')}</tr>`).join('')}</tbody></table></details>` : '';
    return `<div class="dash"><div class="kpis">${big}</div>${goals}<div class="kpis small">${small}</div>${q && v.sprint === v.gateAt ? `<h3>${esc(gateWhen(v))}</h3>${reqList(v)}` : ''}${table}</div>`;
  }

  /* 私訊內容：這個人問過的、插播時講過的、你回了什麼，加上他提的需求。全部從決策紀錄重建，重新整理也在 */
  function talkLog(v, id) {
    const L = [], om = v.omen && (X().omens || {})[v.omen.id], H = (v.hist || []).slice().sort((a, b) => a.sprint - b.sprint);
    for (const h of H) {
      for (const x of h.dm || []) if (x.who === id) { L.push({s: h.sprint, me: true, t: C(x.card).name}); for (const t of dmReply(x, id)) L.push({s: h.sprint, t}) }
      const p = h.push; if (p) { const drop = pushDrop(v, p.card), d = drop && line(drop), from = d ? d.who : p.who; if (from === id && d) L.push({s: h.sprint, t: d.text}); if (p.who === id) { L.push({s: h.sprint, me: true, t: pushSay(p)}); const re = (PU().re[id] || {})[p.power === 'later' || p.opt === 'later' ? 'later' : p.power]; if (re) L.push({s: h.sprint, t: line(re).text}) } }
      for (const e of h.events || (h.event ? [h.event] : [])) {
        const ev = e && events()[e.id]; if (!ev) continue;
        const said = (ev.lines || []).map(line).filter(x => x.who === id); if (!said.length) continue;
        said.forEach(x => L.push({s: h.sprint, t: x.text})); const t = optText(ev, e.opt); if (t) L.push({s: h.sprint, me: true, t});
      }
    }
    if (om && line(om).who === id) L.push({s: v.sprint, t: line(om).text});
    return L.filter(x => x.t);
  }
  function dmWin(v, id) {
    const p = v.people.find(x => x.id === id) || {}, his = v.dm ? ((v.dm.who || []).find(x => x.id === id) || {}).offers || [] : v.cards.filter(c => c.kind !== 'debt' && (c.st === 'open' || c.st === 'in') && c.from === id), L = talkLog(v, id), name = esc(cast(id).name);
    return `<section class="chat" role="dialog" aria-label="${name}" data-who="${id}"><div class="chead">${face(id, 32, p.mood)}<p><b>${name}</b><small>${esc(cast(id).role)}</small></p>${arrow(p)}${btn(`${ico('nav-close')}<span class="sr">關閉</span>`, {ui: 'unchat', id})}</div>
      <div class="cbody">${L.length ? L.map(x => `<p class="bubble${x.me ? ' mine' : ''}"><small>${esc(U().sprint(x.s))}</small>${esc(x.t)}</p>`).join('') : `${has('sc-bond-' + id) ? `<img class="bond" src="${ART}sc-bond-${id}.webp" alt="">` : ''}${L.length ? '' : `<p class="hint">${esc(tx('noChat'))}</p>`}`}${dmTalk(v, id)}
      <h3>${esc(U().asked)}</h3>${his.length ? his.map(c => btn(`${esc(C(c.id).name)}<small>${c.sp} SP</small>`, {ui: 'ticket', id: c.id}, 'wide')).join('') : '<p class="hint">目前沒有。</p>'}</div></section>`;
  }
  const bubble = (v, id) => btn(`${face(id, 44, (v.people.find(x => x.id === id) || {}).mood)}<span class="sr">${esc(cast(id).name)}</span>`, {ui: 'dm', id}, 'head');
  const chatBox = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'chats'}));
  function drawChats() {
    const v = S && V3.view(S); if (!v || ['intro', 'end'].includes(v.phase)) { chatBox.innerHTML = ''; return }
    chatBox.inert = !!panel;
    /* 手機一次展開一個，其餘縮成頭像；桌機並排 */
    const few = window.matchMedia('(max-width:899px)').matches ? 1 : 2, shown = chats.slice(-few), heads = chats.slice(0, -few);
    chatBox.innerHTML = (heads.length ? `<div class="heads">${heads.map(id => bubble(v, id)).join('')}</div>` : '') + shown.map(id => dmWin(v, id)).join('');
    for (const b of chatBox.querySelectorAll('.cbody')) b.scrollTop = 0;
  }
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
      return `<article class="noti">${face('pm', 32)}<div><h3>${esc(U().sprint(n))}</h3>${picked.length ? `<ul class="why">${picked.map(li).join('')}</ul>` : ''}${extra.map(x => x.html).join('')}${settled.length ? `${sl ? `<h4 class="settle-h">${esc(sl)}</h4>` : ''}<ul class="why settle">${settled.map(li).join('')}</ul>` : ''}${kpiChips(mine.map(x => x.fx).concat(extra.flatMap(x => (x.d || []).map(d => d[1]))))}</div></article>` }).join('') : `<p class="hint">${esc(tx('noNoti'))}</p>` };
  const newcomers = v => `<p class="pin">${ico('sl-pin')}${esc(X().newcomers.pinned)}</p>${says(v, X().newcomers.posts)}${btn(esc(tx('menu').tut), {ui: 'tut'}, 'wide')}${winBox()}`;
  const PAGES = {
    okr: v => `${dashboard(v)}<h3>${esc(tx('noti'))}</h3>${newsList(v)}`,
    backlog,
    saved: v => `${clues(v)}<h3>${esc(tx('hist').title)}</h3>${history(v)}`,
    new: newcomers};
  const page = v => `<section class="chanpage"><h1 tabindex="-1"># ${esc(chanName(chan))}</h1>${PAGES[chan](v)}</section>`;
  /* 正式會議（Meeting）：全螢幕視訊（docs/design/ref-v3/2-meeting）。非正式會面（Huddle）：角落小視窗，後面看得到原本的畫面 */
  const huddleBox = (title, inner, art, who, coachBar, mini) => {
    const ids = [...new Set((who || []).filter(id => id !== 'pm'))].slice(0, 3).concat('pm'), bg = has(art) ? ` style="background-image:url(${ART}${art}.webp)"` : '';
    const tiles = art === 'sc-release-faceoff' && has(art) ? `<div class="tiles one"><img src="${ART}${art}.webp" alt=""></div>`
      : `<div class="tiles">${ids.map((id, i) => `<figure class="${i ? '' : 'on'}"${bg}><img src="${ART}v3-body-${(X().cast || {})[id] ? id : 'pm'}.webp" alt=""><figcaption>${esc(cast(id).name)}</figcaption></figure>`).join('')}</div>`;
    const name = `${tx('kind')[mini ? 'huddle' : 'meet']}・${title}`;
    return `<div class="huddle${mini ? ' mini' : ''}" role="dialog" aria-label="${esc(name)}">${coachBar}${tiles}<div class="mbody"><div class="mwrap">${inner}</div></div>
      <div class="mbar">${gear()}<p>${ico(pic('huddle-join', 'sl-threads'))}${esc(name)}</p>${btn(ico('m-goal') + '<span class="sr">OKR</span>', {ui: 'chan', id: 'okr'})}${btn(ico(pic('ch-backlog', 'm-spec')) + `<span class="sr">${esc(chanName('backlog'))}</span>`, {ui: 'chan', id: 'backlog'})}${btn(ico('mail') + `<span class="sr">${esc(tx('dm'))}</span>`, {ui: 'panel', id: 'team'})}</div></div>` };
  const speakers = lines => (lines || []).map(l => line(l).who);
  const doing = v => `<section class="meet"><h2># ${esc(chanName('main'))}</h2><ul class="list">${v.cards.filter(c => c.st === 'in').map(c => `<li>${esc(C(c.id).name)}</li>`).join('')}</ul></section>`;
  function scene(v, coachBar) {
    const box = (title, inner, art, who) => ({base: doing(v), over: huddleBox(title, inner, art, who, coachBar)});
    if (v.phase === 'prep') { const p = prep(v); if (!p.room) return {base: p.base}; const m = meeting(meet || held.id); return {base: p.base, over: huddleBox(m.name, p.room, 'sc-huddle-ask', speakers(m.lines), coachBar)} }
    if (v.phase === 'daily') { const now = dailyNow(v), who = now.list.flatMap(x => [...speakers(dailyCard(v, x.it).lines), ...(x.it.who || [])]);
      return now.mini ? {base: doing(v), mini: true, over: huddleBox(dailyCard(v, now.list[0].it).name, daily(v), 'sc-huddle-ask', who, coachBar, true)} : box(meeting('daily').name, daily(v), 'sc-huddle-daily', who) }
    if (v.phase === 'push') return {base: doing(v), mini: true, over: huddleBox(PU().title, push(v), 'sc-huddle-ask', [line(pushDrop(v, v.scene.id)).who, v.scene.who], coachBar, true)};
    if (v.phase === 'release') return box(tx('huddle').release, v.result ? review(v, U().released) : release(v), 'sc-release-faceoff', (v.scene && v.scene.who) || ['eng', 'sales']);
    if (v.phase === 'review') return box(meeting('review').name, review(v), 'sc-huddle-review', ['ceo', 'design']);
    if (v.phase === 'gate') return box(X().gate.title, gate(v), 'sc-huddle-release', speakers(X().gate[((v.result || {}).gate || {}).pass ? 'pass' : 'fail']));
    return {base: {intro: talk, plan, end}[v.phase](v)};
  }
  function history(v) {
    const H = v.hist || [], L = tx('hist'); if (!H.length) return `<p class="hint">${esc(L.none)}</p>`;
    const nm = id => esc(C(id).name), ST = {done: '做完了', stopped: '停下來了', in: '排進去了'};
    return H.slice().reverse().map(h => { const rows = [], add = (t, x) => { if (x) rows.push(`<dt>${t}</dt><dd>${x}</dd>`) }, e = h.event, ev = e && (events()[e.id] || {name: '突發狀況', opts: []});
      add(L.meets, (h.meets || []).map(m => esc(meeting(m.id).name) + (m.card ? `（${nm(m.card)}${m.deep ? `・${esc(U().deepHist)}` : ''}${m.tired ? '・太累沒問到' : m.miss ? '・沒查到' : ''}）` : '')).join('、'));
      const U0 = h.unaligned || [], hit = id => U0.find(u => u.card === id), short = how => tx('align').short[how], R = h.release || [], relOf = id => R.find(r => r.card === id), burstOf = p => { const rel = relOf(p.card); return p.blown || (rel && rel.boom) || null };
      add(L.plan, (h.plan || []).map(p => { const rel = relOf(p.card), boom = burstOf(p), stLabel = hit(p.card) ? short(hit(p.card).how) : boom ? tx('outcome').boomed : rel && (rel.how === 'rejected' || rel.how === 'blocked') ? tx('outcome')[rel.how] : p.st === 'held' ? tx('outcome').held : ST[p.st];
        return `${nm(p.card)}${stLabel ? `：${esc(stLabel)}` : ''}${p.over ? `，多花 ${p.over} 點` : ''}${boom ? `<small>${esc(U().boomAt(boom))}</small>` : p.truth && p.st === 'done' ? `<small>${esc(truth(p.truth).signal)}</small>` : ''}` }).join('<br>'));
      add('還債', (h.pay || []).map(nm).join('、'));
      add(L.push, h.push && `${esc(cast(h.push.who).name)}問「${nm(h.push.card)}」：${esc(pushSay(h.push))}`);
      add(L.bet, h.bet && `${nm(h.bet.card)}：${esc(stopText(h.bet.card, h.bet.stop))}${h.bet.hit == null ? '' : h.bet.hit ? '（出現了）' : '（沒出現）'}`);
      add(L.event, (h.events || (e ? [e] : [])).map(e => { const ev = events()[e.id] || {name: '突發狀況', opts: []}; return `${esc(ev.name)}${optText(ev, e.opt) ? `：${esc(optText(ev, e.opt))}` : ''}${e.cause ? `<small>${esc(causeText(e.cause))}</small>` : ''}` }).join('<br>'));
      add(tx('steps').release, (h.release || []).map(r => `${nm(r.card)}：${esc(tx('outcome')[{ship: 'launched', hold: 'held'}[r.how] || r.how])}${r.boom ? `<small>${esc(U().boomAt(r.boom))}</small>` : ''}`).join('<br>'));
      add(tx('news').bugTitle, (h.bugs || []).map(b => `${nm(b.card)}：${esc(((X().bug.opts || {})[b.opt] || {}).t)}`).join('<br>'));
      add(L.calm, h.calm && esc((X().calm || {})[h.calm] || srcName(h.calm)));
      add(U().dmHist, (h.dm || []).map(x => `${esc(cast(x.who).name)}：${nm(x.card)}${x.role === 'help' ? `（${esc(x.ok ? U().helpOk || '✓' : U().helpNo || U().disagree)}）` : x.role ? (x.ok ? ' ✓' : `（${esc(U().disagree)}）`) : `（${esc(U().wrongOne)}）`}`).join('<br>'));
      add(tx('align').missed, U0.map(u => `${nm(u.card)}：${names(u.who)}`).join('<br>'));
      add(L.gate, h.gate == null ? '' : h.gate ? '過了' : '沒過');
      const P = h.plan || [], count = st => P.filter(p => p.st === st).length, heldN = R.length ? R.filter(r => r.how === 'hold').length : count('held'), boomN = P.filter(burstOf).length;
      const rejN = U0.filter(u => u.how === 'rejected').length + R.filter(r => r.how === 'rejected').length, failN = U0.filter(u => u.how === 'failed').length, blkN = R.filter(r => r.how === 'blocked').length;
      /* 收合時只看一行：做完、延後、炸過、停下、打回／擋下、檢查過不過 */
      const sum = [count('done') && `做完 ${count('done')} 張`, heldN && `${tx('outcome').held} ${heldN} 張`, boomN && `${tx('outcome').boomed} ${boomN} 張`, count('stopped') > U0.length && `停下 ${count('stopped') - U0.length} 張`, rejN && `${short('rejected')} ${rejN} 張`, failN && `${short('failed')} ${failN} 張`, blkN && `${tx('outcome').blocked} ${blkN} 張`, h.gate != null && `檢查${h.gate ? '過了' : '沒過'}`].filter(Boolean).join('・') || '進行中';
      return `<details class="round"><summary><b>${esc(U().sprint(h.sprint))}</b><span>${sum}</span></summary><dl>${rows.join('') || '<dd>還在進行。</dd>'}</dl></details>` }).join('');
  }
  function menu() {
    const M = tx('menu');
    return `<div class="acts"><a class="btn wide" href="learn.html">${ico('nav-learn')}${esc(M.learn)}</a>${btn(esc(M.report), {ui: 'panel', id: 'report'}, 'wide')}${btn(ico('nav-home') + esc(tut ? tx('home').exit : M.home), {ui: 'home'}, 'wide')}</div>${tut ? '' : `<p class="hint">${esc(M.keep)}</p>`}`;
  }
  const reportBox = () => { const R = tx('report'); return `<label for="rtext">${esc(R.hint)}</label><textarea id="rtext" rows="3"></textarea><p class="hint">${esc(R.note)}</p>${btn(esc(R.copy), {ui: 'copy'}, 'cta wide')}<p id="rmsg" class="hint" role="status"></p>${report ? `<textarea id="rout" rows="7" readonly aria-label="回報內容">${esc(report)}</textarea>` : ''}` };
  const PANELS = {menu, report: reportBox, team: v => `<div class="nav">${people(v)}</div>`};
  const title = id => ({report: tx('menu').report, team: tx('dm'), menu: tx('menu').title})[id];
  const layer = document.body.appendChild(Object.assign(document.createElement('div'), {id: 'layer', hidden: true}));
  function drawPanel() {
    app.inert = !!panel; layer.hidden = !panel; if (!panel) { layer.innerHTML = ''; layer.dataset.at = ''; return }
    const body = PANELS[panel], name = esc(title(panel)), v = S && V3.view(S);
    /* 同一個面板重畫（換篩選、展開用語）要停在原地 */
    const old = layer.querySelector('aside'), top = old && layer.dataset.at === panel ? old.scrollTop : 0, a = document.activeElement;
    const keep = a && layer.contains(a) ? [...a.attributes].filter(x => x.name.startsWith('data-')).map(x => `[${x.name}="${x.value}"]`).join('') : '';
    layer.dataset.at = panel;
    layer.innerHTML = `<div class="shade" data-ui="close"></div><aside role="dialog" aria-modal="true" aria-label="${name}"><div class="ptop"><h2 tabindex="-1">${name}</h2>${btn(`${ico('nav-close')}關閉`, {ui: 'close'})}</div>${body(v)}</aside>`;
    layer.querySelector('aside').scrollTop = top; const el = keep && layer.querySelector(keep); if (el) el.focus({preventScroll: true});
  }
  function openPanel(id) {
    if (!panel) opener = id; panel = id; report = '';
    render(); drawPanel(); layer.querySelector('h2').focus();
  }
  function go(id) {
    chan = id; meTip = false; if (id === 'okr') { news.seen = newsCount(); newsSave() } if (id === 'saved') clueKeys(V3.view(S)).forEach(k => known.add(k));
    render(true); drawChats();
  }
  function openTicket(id) {
    bflt = 'all'; open.add('bk-' + id); if (panel) { panel = null; drawPanel() } if (window.matchMedia('(max-width:899px)').matches) chats = [];
    go('backlog');
    const t = app.querySelector(`[data-id="bk-${id}"]`); if (t) { t.scrollIntoView({block: 'start'}); t.querySelector('summary').focus({preventScroll: true}) }
  }
  function openChat(id) { if (panel) { panel = null; drawPanel(); render() } chats = chats.filter(x => x !== id).concat(id).slice(-4); drawChats(); const h = chatBox.querySelector(`.chat[data-who="${id}"] [data-ui=unchat]`); if (h) h.focus() }
  function closePanel() { if (!panel) return; panel = null; drawPanel(); const b = [...app.querySelectorAll(`[data-id="${opener === 'report' ? 'menu' : opener}"]`)].find(x => x.offsetParent) || app.querySelector('h1'); if (b) b.focus() }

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
      /* 正在看的頻道不留未讀 */
      if (chan === 'okr' && unread()) { news.seen = newsCount(); newsSave() } if (chan === 'saved') clueKeys(v).forEach(k => known.add(k));
      const sc = chan === 'main' || ['intro', 'end'].includes(v.phase) ? scene(v, coachBar) : {base: page(v)}, body = sc.base;
      const alert = note ? `<p class="note" role="alert">${esc(note)}</p>` : '';
      okrSave(v);
      /* 開場和回顧用整頁；遊戲中三欄：狀態列、側欄、中央一次一個場景，只有中央自己捲 */
      const full = bar => `<div class="shell">${hud(v)}<nav class="side nav" aria-label="團隊">${nav(v)}</nav><div class="stage"${sc.mini ? ' inert' : ''}>${bar}${body}${sc.mini ? '' : alert}</div>${foot(v)}</div>`;
      html = v.phase === 'intro' || v.phase === 'end' ? coachBar + body + alert : sc.mini ? full('') + sc.over + alert : sc.over ? `<div class="shell"><div class="behind" inert>${body}</div>${sc.over}${alert}</div>` : full(coachBar) }
    const was = app.dataset.phase; app.dataset.phase = phase; app.innerHTML = html;
    const stage = app.querySelector('.stage'); if (stage && !top && was === phase) stage.scrollTop = y;
    const room = app.querySelector('.huddle .mbody'); if (room && !top && was === phase) room.scrollTop = hy;
    const tabs = app.querySelector('.tabs'), cur = tabs && tabs.querySelector('.sel'); if (cur) tabs.scrollLeft = cur.offsetLeft - (tabs.clientWidth - cur.offsetWidth) / 2 - tabs.offsetLeft;
    const tip = S && phase !== 'end' && coach(V3.view(S)); const next = tip && app.querySelector(tip.sel); if (next) { next.setAttribute('data-coach', ''); const r = next.getBoundingClientRect(), bar = app.querySelector('.bar');
      /* 被固定底欄或畫面邊緣擋住就捲到中間 */
      if (!next.closest('.bar, .coach, .dock, .hud, .side, .huddle') && (r.top < (stage ? stage.getBoundingClientRect().top : 0) + 60 || r.bottom > (bar ? bar.getBoundingClientRect().top : innerHeight))) next.scrollIntoView({block: 'center'}) }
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
    /* 新規則的指標變化、追因在 v.news，這裡只記它沒有的 */
    const html = dueLine() + pushLine() + (v.rl ? '' : calmLine() + why(calmIds())) + capNews(v, v.sprint === sprint ? prevFreed : 0) + linked + (cause ? `<p>${esc(causeText(cause))}</p>` : '') + (v.phase === 'daily' && v.scene && v.scene.eat > 0 ? `<p class="hit">口風沒處理，下一輪少 ${v.scene.eat} SP</p>` : '');
    const d = v.rl ? [] : ev.filter(e => e.t === 'fx').map(e => [srcName(e.src), e.fx]);
    if (html) { news.list.push({sprint, html, d}); newsSave() }
  }
  function act(a) {
    const list = [].concat(a); a = list[0];
    const choosing = S.phase === 'daily' && a.a === 'opt', sprint = S.sprint, had = links(), before = V3.view(S), chats0 = team(before).map(id => talkLog(before, id).length);
    let r; const all = []; for (const x of list) { r = V3.act(S, x); if (!r.ok) break; all.push(...r.ev) } r.ev = all;
    note = r.ok ? '' : WHY(r.why);
    if (r.ok) { if (window.v3Save && !tut) v3Save.put(S); meet = null; reply = null; picks = {}; ships = {}; huddled = 0; sure = false; backAsk = false;
      CH = !!V3.view(S).ch; const ev = r.ev || []; if (choosing) ev.forEach(e => { if (e.t === 'fx' && events()[e.src]) e.by = 'opt' }); const find = t => ev.find(e => e.t === t);
      if (a.a === 'meet') held = {id: a.id, card: a.card, miss: (find('miss') || {}).card, tired: (find('miss') || {}).why === 'tired', unlock: (find('unlock') || {}).card, deep: !!find('deep')};
      if (a.a === 'meet') huddle = true; if (a.a === 'prep-done' || a.a === 'next') { held = null; huddle = false }
      notify(ev, sprint, had, before.cap.nextFreed); if (a.a === 'lock' || a.a === 'next' || a.a === 'back') { flt = 'all'; step = 0; betCard = null; open.clear() } }
    render(a.a === 'say' || a.a === 'opt' || a.a === 'meet' || a.a === 'release' || a.a === 'next'); drawChats(); if (note) live.textContent = note;
    if (r.ok && !tut) { const now = V3.view(S), L = [], added = now.news.slice(before.news.length);
      const sumFx = list => { const f = {}; for (const x of list) for (const [k, n] of Object.entries(x.fx || {})) f[k] = (f[k] || 0) + n; return f };
      const fxLine = fx => now.metrics.map(m => fx[m.id] ? `<span>${ico(MICON[m.id] || 'm-goal')}${esc(met(m.id))} ${signed(fx[m.id])}</span>` : '').join('');
      const srcList = now.rl ? added : (r.ev || []).filter(e => e.t === 'fx');
      const pickStr = fxLine(sumFx(srcList.filter(x => !isSettle(x)))), endStr = fxLine(sumFx(srcList.filter(isSettle)));
      if (pickStr) L.push(pickStr);
      if (endStr) L.push((settleLabel() ? `<b>${esc(settleLabel())}</b>` : '') + endStr);
      for (const x of added) if (['calm', 'solved', 'saved'].includes(x.kind)) L.push((isBufNoEv(x) ? '' : '✓ ') + esc(newsTitle(x)));
      if (clueKeys(now).some(k => !clueKeys(before).includes(k))) L.push(ico('sl-saved') + esc(tx('toast').clue));
      team(now).forEach((id, i) => { if (talkLog(now, id).length > chats0[i]) L.push(ico('mail') + esc(tx('toast').dm(cast(id).name))) });
      if (unread() && !pickStr && !endStr) L.push(ico('sl-mention') + esc(tx('toast').noti));
      toast(L.slice(0, 3)) }
  }
  /* 換一局時清掉所有暫存狀態 */
  function reset(next, isTut) {
    S = next; tut = !!isTut; askNew = false; step = 0; betCard = meet = reply = held = null; note = term = ''; picks = {}; ships = {}; huddled = 0; sure = backAsk = false; log = []; flt = bflt = 'all'; panel = null; report = ''; open.clear(); chan = 'main'; chats = []; huddle = meTip = false; news = S && !tut ? newsLoad() : {list: [], seen: 0}; tipAt = null; clearTimeout(idle); toast([]);
    known = new Set(S ? clueKeys(V3.view(S)) : []); drawPanel(); drawChats();
  }
  window.v3View = {get: () => S, set: x => reset(x, x && x.tut), render: () => render(true)};
  function copy() {
    const t = layer.querySelector('#rtext').value; report = window.v3QA ? v3QA.report(t) : t.trim() || '（沒有寫說明）'; drawPanel(); layer.querySelector('#rtext').value = t;
    const out = layer.querySelector('#rout'), msg = layer.querySelector('#rmsg'), manual = () => { out.focus(); out.select(); msg.textContent = '沒辦法自動複製，內容已選取，請手動複製。' };
    layer.querySelector('[data-ui=copy]').focus();
    if (!navigator.clipboard) return manual(); navigator.clipboard.writeText(report).then(() => { msg.textContent = tx('report').copied }, manual);
  }
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (panel) return closePanel(); if (meTip) { meTip = false; return render() } if (chats.length) { chats.pop(); drawChats() } });
  document.addEventListener('click', e => {
    if (e.target.closest('#layer [data-ui=close]')) return closePanel();
    const b = e.target.closest('#app button, #layer button, #chats button'); if (meTip && !(b && b.dataset.ui === 'me')) { meTip = false; const m = app.querySelector('.me.show'); if (m) m.classList.remove('show') } if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.a) { const a = {a: d.a}; if (d.i != null) a.i = +d.i; if (d.stop != null) a.stop = +d.stop; if (d.card) a.card = d.card; if (d.who) a.who = d.who; if (d.id) a.id = d.id; return act(a) }
    note = '';
    if (d.ui === 'say') { const v = V3.view(S), i = +d.i;
      if (v.phase === 'intro') { const re = ((X().intro || [])[v.act] || {re: []}).re[i]; if (!re) return act({a: 'say', i}); reply = {re, a: {a: 'say', i}} }
      else picks[+d.k] = i;
      render(); const go = app.querySelector('[data-ui=go]:not(:disabled)'); if (go) go.focus(); return }
    if (d.ui === 'ship') { ships[d.k] = d.i; return render() }
    if (d.ui === 'send') return act(V3.view(S).scene.items.filter(x => !x.pick).map(x => ({a: 'release', card: x.card, how: ships[x.card]})));
    if (d.ui === 'go') { const v = V3.view(S); return act(v.phase === 'daily' ? dailyActs(v) : reply.a) }
    if (d.ui === 'skip') { if (sure) return act({a: 'skip'}); sure = true; return render() }
    if (d.ui === 'panel') return openPanel(d.id);
    if (d.ui === 'chan') return go(d.id);
    if (d.ui === 'tip') return showTip(!tipOpen);
    if (d.ui === 'kpi') { const el = app.querySelector('#kpi-' + d.id); if (el) { el.scrollIntoView({block: 'center'}); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600) } return }
    if (d.ui === 'dm') return openChat(d.id);
    if (d.ui === 'unchat') { chats = chats.filter(x => x !== d.id); return drawChats() }
    if (d.ui === 'me') { meTip = !meTip; const m = app.querySelector('.me'); m.classList.toggle('show', meTip); b.setAttribute('aria-expanded', meTip); return }
    if (d.ui === 'huddled') { huddled = V3.view(S).sprint; return render(true) }
    if (d.ui === 'leave') { huddle = false; held = null; return render(true) }
    if (d.ui === 'copy') return copy();
    if (d.ui === 'start') { if (!askNew && window.v3Save && v3Save.load()) { askNew = true; return render() } store.set(PLAYED, '1'); store.set(OKR, '{}'); store.set(NEWS, ''); reset(V3.fresh(Date.now() % 1e9, {...sel})); return render(true) }
    if (d.ui === 'tut') { store.set(PLAYED, '1'); reset(V3.fresh(7, {...sel, mode: 'tut'}), true); return render(true) }
    if (d.ui === 'home') { reset(null); return render(true) }
    if (d.ui === 'resume') { reset(v3Save.load()); return render(true) }
    if (d.ui === 'restart') { if (window.v3Save) v3Save.clear(); reset(null); return render(true) }
    if (d.ui === 'term') term = term === d.w + ':' + d.k ? '' : d.w + ':' + d.k;
    if (d.ui === 'ticket') return openTicket(d.id);
    if (d.ui === 'expand') { open.has('custom') ? open.delete('custom') : open.add('custom'); askNew = false; render(); const c = document.getElementById('custom'); if (c) c.scrollIntoView({block: 'nearest'}); return }
    if (d.ui === 'step') { step = +d.i; return render(true) }
    if (d.ui === 'sel') sel[d.k] = d.id;
    if (d.ui === 'betcard') betCard = d.id;
    if (d.ui === 'meet') huddle = false;
    if (d.ui === 'meet') { meet = d.id; return render(true) }
    if (d.ui === 'nomeet') { meet = null; huddle = false; held = null }
    if (d.ui === 'back') backAsk = true;
    if (d.ui === 'noback') backAsk = false;
    render(); if (panel) drawPanel();
  });
  document.addEventListener('change', e => { const d = e.target.dataset; if (d.ui !== 'flt' && d.ui !== 'bflt') return;
    if (d.ui === 'flt') { flt = e.target.value; render(); const s = app.querySelector('select[data-ui=flt]'); if (s) s.focus({preventScroll: true}) } else { bflt = e.target.value; render(); const s = app.querySelector('select[data-ui=bflt]'); if (s) s.focus({preventScroll: true}) } });
  for (const el of [app, layer]) el.addEventListener('toggle', e => { const id = e.target.dataset.id; if (id) e.target.open ? open.add(id) : open.delete(id) }, true);
  render(true);
})();
