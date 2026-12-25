/* V3 回報與 QA 模式（Tech Lead）。
   v3QA.report(text)＝一般玩家的「回報問題」：回傳可複製的文字，不會自動送出任何資料。
   網址加 #qa 才會出現右下角的 QA 面板：看真相、跳輪、指定事件、重播。QA 面板會劇透，一般玩家看不到。
   重現碼＝{v, seed, pick, acts}：同一版規則下，照 acts 重播一定走到同一步。S.hist0 由 rules.js 記錄。 */
(function (root) {
  const VER = 13, V = () => root.V3, T = () => root.V3T || {}, view = () => root.v3View;
  const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))), un64 = s => new TextDecoder().decode(Uint8Array.from(atob(s), c => c.charCodeAt(0)));
  const pickOf = S => Object.assign({}, S.pick, S.tut ? {mode: 'tut'} : {});

  /* 規則資料的指紋：數值、條件或順序一改就不同。舊回報重播時才知道結果可能對不上 */
  const rev = () => { let h = 5381; for (const c of JSON.stringify(root.V3D)) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36) };
  const code = S => S ? 'V3-' + b64(JSON.stringify({v: VER, d: rev(), seed: S.seed, pick: pickOf(S), acts: S.hist0 || []})) : '';
  /* 貼上的內容可能是整段回報，只取重現碼；壞掉就丟出看得懂的錯誤 */
  function parse(text) {
    const m = String(text || '').match(/V3-([A-Za-z0-9+/=]+)/); if (!m) throw new Error('找不到重現碼（V3- 開頭的那串）');
    let o; try { o = JSON.parse(un64(m[1])) } catch (e) { throw new Error('重現碼不完整，請重新複製') }
    if (o.v !== VER || !Array.isArray(o.acts) || !Number.isInteger(o.seed)) throw new Error('這是別的版本的重現碼'); return o;
  }
  function replay(text) {
    const o = parse(text), S = V().fresh(o.seed, o.pick), old = o.d !== rev();
    for (let i = 0; i < o.acts.length; i++) { const r = V().act(S, o.acts[i]); if (!r.ok) return {S, at: i, n: o.acts.length, why: r.why, old} }
    return {S, at: o.acts.length, n: o.acts.length, why: null, old};
  }
  const where = S => { if (!S) return '首頁'; const p = ((T().ui || {}).phase || {})[S.phase] || S.phase; return (S.tut ? '教學・' : 'Sprint ' + S.sprint + '・') + p };
  function report(text) {
    const S = view() && view().get(), w = root.innerWidth || 0;
    return ['【回報】' + (String(text || '').trim() || '（沒有寫說明）'), '【位置】' + where(S), '【規則版本】' + rev(), '【畫面】' + (w ? w + '×' + root.innerHeight : '不明'), S ? '【重現碼】' + code(S) : ''].filter(Boolean).join('\n');
  }

  /* 自動往前玩到第 n 個 Sprint 的準備階段。只用合法動作，結果可以重播；中途喊停就停在那裡 */
  function jump(S, n) {
    const go = a => V().act(S, a).ok;
    for (let i = 0; i < 400 && S.phase !== 'end' && !(S.sprint >= n && S.phase === 'prep'); i++) {
      const v = V().view(S);
      if (v.phase === 'intro') go({a: 'skip'});
      else if (v.phase === 'prep') { const c = v.cards.find(c => c.gap && c.st === 'open'); if (c) go({a: 'meet', id: c.gapk, card: c.id}); go({a: 'prep-done'}) }
      else if (v.phase === 'plan') {
        v.cards.filter(c => c.st === 'open').sort((a, b) => b.value - a.value || a.sp - b.sp).forEach(c => go({a: 'put', card: c.id}));
        for (const c of V().view(S).cards.filter(c => c.st === 'in')) if (go({a: 'bet', card: c.id, stop: 1})) break;
        if (!go({a: 'lock'})) break;
      } else if (v.phase === 'release') { const x = ((v.scene || {}).items || []).find(x => x.pick == null); if (x ? !go({a: 'release', card: x.card, how: x.opts.includes('ship') ? 'ship' : 'hold'}) : !go({a: 'next'})) break }   /* 事件鏈：Release 全部決定完送 next */
      else if (v.phase === 'push' || v.phase === 'daily') go({a: 'opt', i: 0});
      else if (v.result && v.result.askStop) go({a: 'go'}); else go({a: 'next'});
    }
    return S;
  }
  /* 指定下一次抽到的事件。是規則裡的正式動作，會進 hist0，所以重現碼仍然準 */
  const force = (S, id) => V().act(S, {a: 'force', id});

  root.v3QA = {code, parse, replay, report, jump, force, where};
  if (typeof module !== 'undefined' && module.exports) { module.exports = root.v3QA; return }

  /* ── 面板 ── */
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
  let box = null, msg = '', shut = false;
  const name = id => ((T().cards || {})[id] || (T().events || {})[id] || {}).name || id;
  const css = '#qa{position:fixed;right:8px;bottom:8px;z-index:99;width:min(360px,calc(100vw - 16px));max-height:70vh;overflow:auto;background:#17263A;color:#fff;border-radius:12px;padding:10px 12px;font:13px/1.5 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.4)}#qa.shut{width:auto;top:8px;bottom:auto;padding:4px 8px}#qa.shut .r{margin:0}#qa button,#qa select,#qa textarea{font:inherit;min-height:32px;border-radius:8px;border:1px solid #6C86A3;background:#24384F;color:#fff;padding:4px 8px}#qa textarea{width:100%;box-sizing:border-box;min-height:56px}#qa .r{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}#qa table{width:100%;border-collapse:collapse}#qa td{padding:2px 4px;border-top:1px solid #34506e;vertical-align:top}#qa summary{cursor:pointer;padding:4px 0}#qa .m{color:#FFC857}';
  function draw() {
    if (!box) return; const S = view() && view().get(), was = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.k)), keep = (box.querySelector('textarea') || {}).value || '';
    const d = (k, t, h) => `<details data-k="${k}"${was.has(k) ? ' open' : ''}><summary>${t}</summary>${h}</details>`;
    box.classList.toggle('shut', shut); box.innerHTML = `<div class="r"><b>QA・${esc(where(S))}</b><button data-q="shut">${shut ? '展開' : '收合'}</button></div>` + (shut ? '' : `${msg ? `<p class="m" role="status">${esc(msg)}</p>` : ''}
      ${S ? `<p>seed ${S.seed}・精力 ${S.fat}・${Object.entries(S.rel).map(([k, n]) => esc(((T().cast || {})[k] || {}).name || k) + ' ' + n).join('・')}</p>` : ''}
      <div class="r">${[1, 2, 3, 4, 5, 6].map(n => `<button data-q="jump" data-n="${n}">到第 ${n} 輪</button>`).join('')}</div>
      ${S ? `<div class="r"><select id="qaEv" aria-label="指定事件">${Object.keys(root.V3D.events).map(id => `<option value="${id}"${S.force === id ? ' selected' : ''}>${id} ${esc(name(id))}</option>`).join('')}</select><button data-q="force">這一輪抽到它</button></div>` : ''}
      ${S ? d('truth', '真相（劇透）', `<table>${Object.entries(S.cards).map(([id, c]) => `<tr><td>${id}</td><td>${esc(name(id))}<br>${esc((((((T().cards || {})[id] || {}).truth || {})[id + '-' + (c.t + 1)]) || {}).find)}</td><td>${esc(c.st)}${c.known ? '・已知' : ''}</td></tr>`).join('')}</table>`) : ''}
      ${S ? d('acts', '最近動作', `<p>${(S.hist0 || []).slice(-15).map(a => esc(Object.values(a).join(' '))).join('<br>') || '沒有'}</p>`) : ''}
      <textarea id="qaCode" aria-label="重現碼" placeholder="貼上玩家的回報或重現碼">${esc(keep)}</textarea>
      <div class="r"><button data-q="load">重播到同一步</button>${S ? '<button data-q="copy">複製目前重現碼</button>' : ''}</div>`);
  }
  function click(e) {
    const b = e.target.closest('button[data-q]'); if (!b) return; const q = b.dataset.q, W = view(), S = W && W.get(); msg = '';
    if (q === 'shut') shut = !shut;
    if (q === 'jump') { const n = +b.dataset.n, base = S && !S.tut && S.sprint < n && S.phase !== 'end' ? S : V().fresh(S ? S.seed : Date.now() % 1e9, S && !S.tut ? S.pick : {}); jump(base, n); W.set(base); W.render(); msg = base.phase === 'end' ? '自動玩到一半就結束了，換個 seed 再試' : '' }
    if (q === 'force' && S) { const id = box.querySelector('#qaEv').value; const r = force(S, id); msg = r.ok ? '下一次定案會抽到「' + name(id) + '」' : '現在不能指定事件' }
    if (q === 'load') { try { const r = replay(box.querySelector('#qaCode').value); W.set(r.S); W.render(); msg = r.why ? `第 ${r.at + 1}／${r.n} 步走不下去（${r.why}），規則可能改過` : `重播完成，共 ${r.n} 步`; if (r.old) msg += '。注意：規則數值已經改過，畫面可能和玩家當時不同' } catch (x) { msg = x.message } }
    if (q === 'copy' && S) { const c = code(S), t = box.querySelector('#qaCode'); t.value = c; t.select(); msg = '重現碼在下面的框裡'; if (navigator.clipboard) navigator.clipboard.writeText(c).then(() => { msg = '已複製'; draw() }, () => {}) }
    draw();
  }
  function toggle() {
    const on = location.hash === '#qa'; if (on === !!box) return;
    if (!on) { box.remove(); box = null; return }
    if (!document.getElementById('qaCss')) { const s = document.createElement('style'); s.id = 'qaCss'; s.textContent = css; document.head.append(s) }
    box = document.createElement('aside'); box.id = 'qa'; box.setAttribute('aria-label', 'QA 模式'); box.addEventListener('click', click); document.body.append(box); draw();
    const app = document.getElementById('app'); if (app && !app.qaSeen) { app.qaSeen = new MutationObserver(() => draw()); app.qaSeen.observe(app, {childList: true}) }
  }
  addEventListener('hashchange', toggle); if (document.readyState === 'loading') addEventListener('DOMContentLoaded', toggle); else toggle();
})(typeof window !== 'undefined' ? window : globalThis);
