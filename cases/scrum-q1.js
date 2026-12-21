/* 案例：一季 Sprint 實戰（Run 模式・Demo 版）
   6 個 Sprint，每個 Sprint 是一串會議（規劃、站會、Review 等），中間穿插突發狀況。每張是一個 PM 情境，選項都是 PM 決策，
   每個選項屬於四類行動之一：dev 推進開發・debt 還技術債・align 對齊溝通・demo 強推 Demo。
   常駐三條：交付進度（含不確定帶與目標線）、系統健康、人心。季末用動態門檻公式結算。
   另有「插播卡」（不佔回合）：每個 Sprint 開頭一幕主線「接手」，以及與同事對口累計後解鎖的個人線。
   文本（對話、回應、知識重點、主線、個人線）在 cases/_txt-*.js，設定見 docs/STORY-BIBLE.md。
   公司、人物、數據都是虛構的。文字有字數上限（npm run lint）。 */
{
const o = (cat, t, fb, fx, x) => Object.assign({cat, t, fb, fx}, x || {});
const card = (id, sp, who, q, lead, opts, x) => Object.assign({id, sp, who, q, lead, opts}, x || {});

/* ── 事件鏈：舊案例變成跨回合的連動。Daily 爆發＋調查 → 下個 Planning 取捨容量 → Review 驗證 → 沒抓到根因會二度爆發 ── */

const threads = {
  ai: {name: 'AI 客訴', sp: 2, applies: R => R.ai, init: () => ({}),
    trig: card('th-ai-0', 0, ['data', 'eng', 'ceo'], 'AI 客訴爆發', 'AI 亂說話的截圖在社群瘋傳。你先查哪？', [
      o('dev', '查 Prompt 與輸出 Log', S => S.run.th.ai.k === 'surface' ? '看到模型講了過期政策，像是 Prompt 沒擋住。' : '', {vel: -1, clar: 2}, {set: {k: 'surface'}}),
      o('debt', '查 RAG 檢索資料品質', S => S.run.th.ai.k === 'root' ? '挖到根因：新政策文件根本沒進索引。' : '查了一輪，只看到表面。', {vel: -4, clar: 6, tech: 2}, {chk: 'dat', to: 'data', set: (th, S, r) => ({k: r && !r.ok ? 'surface' : 'root'})}),
      o('align', '查 Eval 與受影響的用戶場景', '範圍清楚了：集中在退貨政策，原因還不確定。', {vel: -2, clar: 7}, {chk: 'dat', to: 'data', set: {k: 'scope'}})], {th: 'ai', adv: 'plan'}),
    plan: card('th-ai-1', 0, ['eng', 'data', 'ceo'], 'Backlog 取捨', S => ({root: '線索：RAG 索引缺了新政策文件。', scope: '線索：錯誤集中在退貨政策，原因未明。'}[S.run.th.ai.k] || '線索：Prompt 沒擋住，但不確定是根因。'), [
      o('dev', '加硬規則 Guardrail，擋掉這類回答', '很快，但只治標，還會留債。', {vel: 3, clar: -3}, {set: () => ({ok: Math.random() < .25, fix: 'guard'}), tag: {text: '硬規則 Guardrail 的債', due: 3, fx: {tech: -5, clar: -3}}}),
      o('debt', '重洗知識庫，補 Eval 防線', '慢，但健康與長線表現都拉高。', {vel: -3, tech: 6, clar: 4}, {set: th => ({ok: Math.random() < ({root: 1, scope: .6, surface: .35}[th.k] || .3), fix: 'rag'})}),
      o('dev', '先擺著，硬推新功能', '拿到速度，賭之後不再爆。', {vel: 9, trust: 2}, {set: () => ({ok: Math.random() < .12, fix: 'none'})}),
      o('align', '請資料與工程一起排修復並約驗證點', '修復排得更準，但花時間對齊。', {clar: 4, res: 2}, {chk: 'com', to: 'eng', set: th => ({ok: Math.random() < ({root: .8, scope: .5, surface: .3}[th.k] || .3), fix: 'plan'})})], {th: 'ai', adv: 'rev'}),
    rev: card('th-ai-2', 0, ['data', 'ceo'], 'Review：客訴還在嗎', '一個 Sprint 過去了，修復有沒有用？', [
      o('align', '用 Eval 與客訴量驗證修復', S => S.run.th.ai.ok ? '數據確認：同類客訴消失了。' : '客訴沒降，根因還沒抓到。', (S, th) => th.ok ? {trust: 6, clar: 6, tech: 3} : {clar: 4}, {chk: 'dat', to: 'data', more: '修復要有驗證點：用 Eval 和客訴量證明，而不是「感覺修好了」。', set: th => ({miss: !th.ok, heavy: false})}),
      o('demo', '對老闆宣布已解決', S => S.run.th.ai.ok ? '剛好真的修好了。' : '老闆信了，客訴卻還在暗處。', {trust: 5}, {set: th => ({miss: !th.ok, heavy: !th.ok})}),
      o('dev', '不驗證，繼續衝新功能', S => S.run.th.ai.ok ? '運氣好，真的修好了。' : '沒驗證，問題悄悄留著。', {vel: 6}, {set: th => ({miss: !th.ok, heavy: !th.ok})})], {th: 'ai', adv: 'done'}),
    recur: card('th-ai-3', 0, ['data', 'ceo', 'eng'], 'AI 客訴二度爆發', S => S.run.th.ai.heavy ? '同一類錯誤又上新聞，這次因為你說過解決了，更難看。' : '同一類錯誤又出現了。', [
      o('debt', '緊急重做 RAG 與 Eval', '這次補到根因，代價不小。', (S, th) => ({tech: 5, clar: 6, vel: -6, trust: th.heavy ? -9 : -5}), {chk: 'dat', to: 'data'}),
      o('align', '向老闆與客戶公開說明並附時程', '誠實面對，傷害變小。', (S, th) => ({trust: th.heavy ? -8 : -4, res: -2, clar: 3}), {chk: 'com', to: 'ceo'}),
      o('dev', '再加一條規則撐過去', '撐得過今天，債越滾越大。', (S, th) => ({vel: 2, tech: -6, trust: th.heavy ? -11 : -7}))], {th: 'ai'})},
  met: {name: '指標下滑', sp: 3, applies: () => true, init: () => { const cs = ['onb', 'perf', 'val'], cause = cs[Math.floor(Math.random() * 3)], SY = {onb: ['新用戶流失集中', '新手引導點擊率低'], perf: ['載入變慢', '低階手機流失變多'], val: ['升級頁跳出率高', '轉化掉了但活躍沒掉']}, fake = SY[cs.filter(x => x !== cause)[Math.floor(Math.random() * 2)]][0], sym = SY[cause].concat([fake]).sort(() => Math.random() - .5); return {cause, sym} },
    trig: card('th-met-0', 0, ['data', 'grow', 'design'], '指標突然掉了', S => '留存與轉化明顯掉了。徵兆：' + S.run.th.met.sym.join('、') + '。', [
      o('align', '拆新用戶 Cohort 與漏斗', S => S.run.th.met.hint === 'sure' ? '這個方向的數據明顯異常。' : '這個方向看不出明顯異常。', {clar: 3}, {chk: 'dat', to: 'data', set: (th, S, r) => ({look: 'onb', hint: th.cause === 'onb' && r && r.ok ? 'sure' : 'none'})}),
      o('debt', '看載入時間與錯誤監控', S => S.run.th.met.hint === 'sure' ? '這個方向的數據明顯異常。' : '這個方向看不出明顯異常。', {clar: 3}, {chk: 'tec', to: 'eng', set: (th, S, r) => ({look: 'perf', hint: th.cause === 'perf' && r && r.ok ? 'sure' : 'none'})}),
      o('dev', '看價格頁與升級轉換', S => S.run.th.met.hint === 'sure' ? '這個方向的數據明顯異常。' : '這個方向看不出明顯異常。', {clar: 3}, {chk: 'biz', to: 'grow', set: (th, S, r) => ({look: 'val', hint: th.cause === 'val' && r && r.ok ? 'sure' : 'none'})})], {th: 'met', adv: 'plan'}),
    plan: card('th-met-1', 0, ['data', 'eng', 'design'], '押哪個實驗', S => S.run.th.met.hint === 'sure' ? '線索：' + ({onb: '新手引導', perf: '效能', val: '價值主張'}[S.run.th.met.look]) + '那邊明顯異常。容量只夠押一個。' : '線索不明確。容量只夠押一個主實驗。', [
      o('dev', '改新手引導流程', '押在需求清晰度：讓新手更快到 Aha。', {clar: 3, vel: -2}, {set: {bet: 'onb'}}),
      o('debt', '優化效能與延遲', '押在系統健康：載入快，流失少。', {tech: 5, vel: -2}, {set: {bet: 'perf'}}),
      o('demo', '調整價值主張與定價頁', '押在高層與用戶感受：重講價值。', {trust: 3, vel: -1}, {set: {bet: 'val'}}),
      o('dev', '都不押，硬推新功能', '拿到速度，指標還在掉。', {vel: 8}, {set: {bet: 'none'}})], {th: 'met', adv: 'rev'}),
    rev: card('th-met-2', 0, ['data', 'grow'], '數據開獎', S => S.run.th.met.bet === 'none' ? '你沒押實驗，指標還在掉。' : '實驗跑完了。結果如何？', [
      o('align', '先看早期 A/B 數據，再決定全量', S => S.run.th.met.bet === S.run.th.met.cause ? '押中了：指標開始回升。' : '早期數據沒起色，你及時收手。', (S, th, x) => th.bet === th.cause ? {vel: 8 + (x.bond ? 3 : 0), clar: 5, trust: 4} : {vel: -1 + (x.bond ? 2 : 0), clar: 3}, {chk: 'dat', to: 'data', more: '一次只押一個實驗，所以先看早期 A/B 數據再全量，是用小成本降低押錯的代價。', set: th => ({miss: th.bet !== th.cause})}),
      o('demo', '直接全量上線，賭一把', S => S.run.th.met.bet === S.run.th.met.cause ? '賭贏了，回升又快又大。' : '賭輸了，全量放大了錯誤。', (S, th) => th.bet === th.cause ? {vel: 13, trust: 6, clar: 4} : {vel: -6, trust: -7, tech: -3}, {set: th => ({miss: th.bet !== th.cause})}),
      o('dev', '加碼第二個實驗再跑一輪', '多花一個 Sprint 的容量，但答案更穩。', (S, th) => th.bet === th.cause ? {vel: 5, clar: 6} : {clar: 6, vel: -3, res: -2}, {set: th => ({miss: false})})], {th: 'met', adv: 'done'}),
    recur: card('th-met-3', 0, ['data', 'ceo'], '指標還沒回來', '上次沒押中，這個月指標又被點名。', [
      o('align', '重做診斷，換個假設押', '誠實重來，信任小傷。', {clar: 5, trust: -3, vel: -3}, {chk: 'dat', to: 'data'}),
      o('demo', '拉高 Paid UA 先撐數字', '數字好看，漏水桶更大。', {vel: 3, trust: -5, clar: -4}),
      o('debt', '先修穩定性，再談指標', '穩住底盤，但指標仍待處理。', {tech: 5, trust: -4})], {th: 'met'})},
  cl: {name: '客戶續約', sp: 2, applies: R => R.prod === 'tob', init: () => ({}),
    trig: card('th-cl-0', 0, ['sales', 'eng', 'ceo'], '大客戶要客製', '一筆大年約的客戶說：不客製就不續約。先查什麼？', [
      o('align', '訪談客戶 IT：他真正要什麼', S => S.run.th.cl.k === 'root' ? '他要的是 SSO 與稽核，不是整個後台。' : '聊了一輪，只聽到「他就是要客製」。', {clar: 5, trust: 2}, {chk: 'emp', to: 'sales', set: (th, S, r) => ({k: r && !r.ok ? 'surface' : 'root'})}),
      o('debt', '請工程估客製的成本', '客製要吃掉三分之一的產能，但不知道他真正要什麼。', {clar: 4, tech: 1}, {chk: 'tec', to: 'eng', set: {k: 'scope'}}),
      o('demo', '看合約與營收占比', '這個客戶很重要，但還是不知道他要什麼。', {clar: 1, trust: 2}, {set: {k: 'surface'}})], {th: 'cl', adv: 'plan'}),
    plan: card('th-cl-1', 0, ['sales', 'eng', 'ceo'], 'Roadmap 取捨', S => ({root: '線索：真正的需求是 SSO 與稽核報表。', scope: '線索：客製很貴，但真正需求不明。'}[S.run.th.cl.k] || '線索：客戶很強勢，需求不明。'), [
      o('debt', '做成標準 SSO 與稽核功能', '所有企業客戶都受益。', {vel: -2, tech: 3, trust: 3}, {set: th => ({ok: Math.random() < ({root: .9, scope: .55, surface: .35}[th.k] || .3)})}),
      o('dev', '加簽客製，下季做', '有營收，但吃走產能。', {vel: 2, tech: -4, trust: 3}, {set: () => ({ok: Math.random() < .4})}),
      o('align', '做企業版方案，含 SSO 與支援', '用定價分層回應需求。', {clar: 3, trust: 3}, {chk: 'biz', to: 'ceo', set: th => ({ok: Math.random() < ({root: .7, scope: .5, surface: .35}[th.k] || .3)})}),
      o('demo', '婉拒：標準產品不為單一客戶改', '原則清楚，但客戶可能轉身。', {trust: -5, res: 2}, {set: () => ({ok: Math.random() < .15})})], {th: 'cl', adv: 'rev'}),
    rev: card('th-cl-2', 0, ['sales', 'ceo'], 'Review：客戶怎麼說', '續約前的最後一次對談。', [
      o('align', '帶客戶驗收：逐項對照需求', S => S.run.th.cl.ok ? '客戶點頭：這就是我要的。' : '客戶說：還是沒解決我的問題。', (S, th) => th.ok ? {trust: 7, clar: 4, vel: 3} : {clar: 3}, {chk: 'com', to: 'sales', more: '客戶說的是解法，要的是結果。驗收時對照「他要解決的問題」，而不是功能清單。', set: th => ({miss: !th.ok, heavy: false})}),
      o('demo', '直接宣布交付完成', S => S.run.th.cl.ok ? '剛好真的對上了。' : '客戶沒被說服，也沒被聽見。', {trust: 4}, {set: th => ({miss: !th.ok, heavy: !th.ok})}),
      o('dev', '先不談，專心做下個功能', S => S.run.th.cl.ok ? '運氣好，客戶還是滿意。' : '客戶默默在比價。', {vel: 6}, {set: th => ({miss: !th.ok, heavy: !th.ok})})], {th: 'cl', adv: 'done'}),
    recur: card('th-cl-3', 0, ['sales', 'ceo', 'eng'], '客戶發出比價函', S => S.run.th.cl.heavy ? '客戶說：你們說做好了，但沒有。' : '客戶開始比價，年約岌岌可危。', [
      o('align', '高層出面，帶方案重新談', '誠意到位，代價是時間。', (S, th) => ({trust: th.heavy ? -5 : -2, clar: 4, res: -2}), {chk: 'com', to: 'ceo'}),
      o('dev', '緊急加做客製，保住這單', '保住營收，團隊被榨乾。', (S, th) => ({vel: 3, tech: -6, res: -6, trust: th.heavy ? -4 : 0})),
      o('demo', '給大額折扣續約', '留住客戶，但教會他殺價。', (S, th) => ({trust: th.heavy ? -4 : -1, vel: -1}))], {th: 'cl'})}
};


/* ── Planning：每個 Sprint 開頭，決定怎麼用這兩週 ── */
const plan = [
  card('p1', 1, ['ceo', 'eng', 'design'], '怎麼起步', '季目標很大，兩週後要有東西可看。', [
    o('dev', '切出最小範圍，這兩週多扛一點', '範圍有了，但還沒跟人對齊。', {vel: 7, clar: 3, trust: -1}),
    o('debt', '少排功能，先整理環境與舊流程', '地基穩了，進度慢一步。', {tech: 8, vel: 2, trust: -3}),
    o('align', '照常排，先各談成功標準', '目標清楚了，後面少吵架。', {clar: 9, trust: 3, vel: 2}, {chk: 'com', to: 'ceo'}),
    o('demo', '照常排，先做可點的 Demo', '老闆很有感，但範圍還沒定。', {trust: 8, vel: 3, clar: -4, res: -2})]),
  card('p3', 2, ['eng', 'sales', 'ceo'], '核心功能', '這是產出最多的一段。要扛多少？', [
    o('dev', '塞滿容量，核心功能全扛', '進度漂亮，但沒留緩衝。', {vel: 10, tech: -6, res: -4}),
    o('debt', '少排一點，留三成給重構與測試', '穩健，進度比預期少一點。', {vel: 5, tech: 7, res: 2}),
    o('align', '照常排，和業務砍兩個次要功能', '範圍變小，進度更有把握。', {clar: 7, vel: 6, trust: 1}, {chk: 'com', to: 'sales'}),
    o('demo', '照常排，承諾老闆提前做亮點', '信任上去，壓力也上來。', {trust: 8, vel: 7, res: -5, tech: -3})]),
  card('p4', 3, ['eng', 'data', 'design'], '整合與測試', '各塊要接起來了，問題會一起冒出來。', [
    o('dev', '多扛一批，主流程邊接邊修', '主流程通了，細節還會再冒。', {vel: 8, tech: -4}),
    o('debt', '少排新功能，把整合測試補齊', '看得見問題，就修得了問題。', {tech: 9, vel: 2, clar: 2}),
    o('align', '照常排，和 QA、設計走一遍', '提早抓到體驗落差。', {clar: 6, vel: 4, res: 2}, {chk: 'emp', to: 'design'}),
    o('demo', '照常排，先 Canary 給內部員工', '早點拿回饋，但會有雜音。', {vel: 9, trust: 4, clar: 3, res: -1})]),
  card('p6', 4, ['ceo', 'eng', 'sales'], '上線衝刺', '最後兩週。上線門檻在等你。', [
    o('dev', '能做的全塞進首發版', '功能最多，風險也最大。', {vel: 9, tech: -8, res: -5}),
    o('debt', '少排功能，做上線檢查表', '上線穩得多，少了幾個亮點。', {tech: 9, trust: 2, vel: 2}),
    o('align', '照常排，對齊首發範圍與標準', '大家對上線的定義一致。', {clar: 8, trust: 4, exec: 3}, {chk: 'com', to: 'ceo'}),
    o('demo', '照常排，先對外預告逼大家收斂', '有動力，也沒了退路。', {trust: 6, vel: 4, res: -4})])
];

/* ── Review：每個 Sprint 結尾，驗收並跟關鍵人物對齊（對的人同場會觸發乘區） ── */
const review = [
  card('r1', 1, ['ceo', 'sales'], '給老闆看', '第一個 Sprint 的成果不多。怎麼報？', [
    o('align', '誠實報進度與風險，附下一步', '短期不亮眼，信任更穩。', {trust: 5, clar: 4}, {chk: 'com', to: 'ceo'}),
    o('demo', '把 Demo 包裝成大進展', '老闆很開心，之後預期變高。', {trust: 8, clar: -4, res: -2}),
    o('dev', '省掉報告，把時間拿去開發', '產出多一點，沒人知道你在幹嘛。', {vel: 5, trust: -4}),
    o('debt', '承認前置作業還沒好，請求寬限', '坦白，但老闆有點不安。', {tech: 4, trust: -2})]),
  card('r3', 2, ['ceo', 'eng', 'sales'], '三方角力', '三個人都想要不同的東西。', [
    o('align', '攤開目標與取捨，讓三方一起選', '有爭論，但共識會長久。', {clar: 7, trust: 5, exec: 4}, {chk: 'com', to: 'ceo'}),
    o('dev', '挑最大聲的那位，其餘延後', '進度快，另兩位不滿。', {vel: 6, trust: -3, exec: -3}),
    o('demo', '展示成果，把討論往後拖', '氣氛好，問題沒解。', {trust: 5, clar: -4}),
    o('debt', '提議先清技術債，再談新要求', '團隊鬆口氣，業務不太高興。', {tech: 7, res: 3, 'r:sales': -4})]),
  card('r4', 3, ['sales', 'design', 'data'], 'Canary 回饋', '內部 Canary 回來了，意見很雜。', [
    o('align', '把回饋分類：必修、可延、不做', '雜音變成清單，團隊知道做什麼。', {clar: 8, vel: 3, res: 2}, {chk: 'dat', to: 'data'}),
    o('dev', '全部修，一次改完', '覺得做很多，但範圍失控。', {vel: 4, tech: -5, res: -4}),
    o('demo', '挑兩個亮點，現場修給大家看', '氣氛好，其他問題還在。', {trust: 6, vel: 2, clar: -2}),
    o('debt', '先修 Bug，體驗類意見延後', '穩，但有些人覺得被敷衍。', {tech: 6, trust: -2})]),
  card('r6', 4, ['ceo', 'sales', 'eng'], '上不上', '最後一次會議。決定上不上。', [
    o('align', '用檢查表逐項過，講清楚剩餘風險', '決策有依據，大家一起承擔。', {trust: 6, clar: 5, exec: 3}, {chk: 'com', to: 'ceo'}),
    o('demo', '強調成果，說服大家直接上', '氣勢強，風險被輕描淡寫。', {trust: 5, vel: 4, tech: -4}),
    o('dev', '多擠兩天，把最後功能補上', '功能多一點，品質少一點。', {vel: 6, tech: -5, res: -4}),
    o('debt', '主張延期一週，換 Rollback 與監控', '最穩，老闆要有耐心。', {tech: 8, trust: -3, res: 2})])
];

/* ── 主線 Daily：由產品類型決定的固定事件 ── */
const main = {
  tob: [
    card('tb-1', 1, ['sales', 'ceo'], '客戶丟來一大疊需求', '客戶 Kickoff 一口氣提了三十幾條需求。', [
      o('align', '分成必要、可談、不做，回客戶', '範圍收斂，客戶有被聽見。', {clar: 8, trust: 3}, {chk: 'com', to: 'sales', more: 'MoSCoW：必須、應該、可以、這次不做。先談「不做」，才有空間做對的事。'}),
      o('dev', '全收進 Backlog，之後再排', '當下和氣，Backlog 變垃圾場。', {vel: 2, clar: -6}),
      o('demo', '做個原型，讓客戶自己選', '客戶投入了，進度晚一步。', {trust: 5, clar: 4, vel: 2})]),
    card('tb-3', 4, ['eng', 'ceo'], '資安審查來函', '客戶要求補齊稽核與資料落地文件。', [
      o('debt', '排一個 Sprint 內的專責處理', '文件過了，進度停一下。', {tech: 6, clar: 6, vel: -4}),
      o('dev', '請工程兼辦，不影響進度', '兼辦的人快撐不住了。', {vel: 2, res: -6, tech: -2}),
      o('align', '找客戶 IT 談，只做必要的部分', '範圍縮小，文件只補一半。', {vel: 4, clar: 3, trust: 2}, {chk: 'tec', to: 'sales'})]),
    card('tb-4', 3, ['sales', 'ceo'], '採購流程凍結', '客戶年度預算卡關，驗收被推後。', [
      o('align', '找客戶窗口對齊新時程與里程碑', '時程有了，客戶有安全感。', {trust: 4, clar: 4}, {chk: 'com', to: 'sales'}),
      o('dev', '趁空檔把還沒做的補上', '產出多，但沒人驗收。', {vel: 6, tech: -3}),
      o('demo', '辦線上 Demo 日給客戶高層看', '高層點頭，採購仍要等。', {vel: 6, trust: 5, res: -1})])
  ],
  toc: [
    card('tc-1', 1, ['grow', 'ceo'], '檔期提前一週', '行銷說網紅檔期只能提前，不然就沒了。', [
      o('align', '跟行銷談：只上核心，其餘延後', '檔期保住，範圍縮小。', {clar: 5, trust: 3, vel: 2}, {chk: 'com', to: 'grow'}),
      o('dev', '照做，全隊衝刺', '趕上了，品質沒人顧。', {vel: 8, tech: -6, res: -5}),
      o('demo', '拒絕：品質優先', '穩，但行銷和老闆都不爽。', {tech: 3, trust: -6, 'r:grow': -6})]),
    card('tc-3', 2, ['eng', 'grow'], '流量海嘯', '網紅推薦讓同時在線暴增十倍。', [
      o('debt', '先擴容與限流，保住主流程', '撐住了，錯過部分轉換。', {tech: 6, trust: 3}),
      o('dev', '賭一把，硬撐不動', '運氣好就賺，運氣不好就當機。', {vel: 6, tech: -8, trust: -3}, {chk: 'tec', to: 'eng'}),
      o('align', '請行銷暫停推播，分批導流', '流量平穩，行銷有怨言。', {tech: 3, 'r:grow': -4, clar: 3})]),
    card('tc-4', 4, ['grow', 'design'], '商店審查被拒', '距離上線只剩一個 Sprint，被要求改版。', [
      o('align', '查退件原因，一次改到位再送', '多花兩天，重送一次過。', {clar: 5, vel: -1, tech: 2}, {chk: 'tec', to: 'eng'}),
      o('dev', '最快改最小，馬上重送', '可能再被退。', {vel: 5, tech: -1, res: -1}),
      o('demo', '找平台窗口申訴', '要看運氣與人脈。', {trust: 3, exec: 3}, {chk: 'com', to: 'ceo'})])
  ],
  plat: [
    card('pl-1', 1, ['eng', 'data'], '兩團搶同一個 API', '兩個內部團隊都要你先排他們的需求。', [
      o('align', '拉兩邊 PM，攤開各自的商業價值', '優先順序有依據，也有人不滿。', {clar: 7, exec: 3}, {chk: 'com', to: 'eng'}),
      o('dev', '先做聲音大的那邊', '快，另一邊會記住。', {vel: 5, 'r:data': -4, exec: -2}),
      o('debt', '先抽共用層，兩邊都用得到', '慢一點，但兩邊都受益。', {vel: 5, tech: 4, clar: 2})]),
    card('pl-2', 3, ['eng', 'design'], 'SDK 要做破壞性變更', '不改就沒辦法支援新功能。', [
      o('align', '提前通知，給雙軌過渡期', '外部開發者有時間，維護成本多一段。', {trust: 3, tech: -2, clar: 4}, {chk: 'com', to: 'eng'}),
      o('dev', '直接改，在公告寫清楚', '快，開發者很火。', {vel: 5, trust: -6}),
      o('debt', '先不改，繞過去', '短期安全，債越滾越大。', {tech: -4, vel: 2})]),
    card('pl-3', 4, ['eng', 'ceo'], '舊 API 下不了線', '幾個大客戶還在用舊版。', [
      o('align', '逐一聯繫，給遷移協助與期限', '耗人力，但路走得通。', {trust: 3, clar: 4, vel: -2}, {chk: 'emp', to: 'sales'}),
      o('dev', '雙軌並行，維持舊版', '客戶沒意見，技術債變雙倍。', {tech: -6, vel: 2}),
      o('demo', '宣布日落日，不再延期', '強硬，賭客戶不會走。', {vel: 3, tech: 5, exec: 3, trust: -1})])
  ]
};

/* ── 隨機事件池：共通 ＋ 公司階段 ＋ AI ＋ 產品 ── */
const pool = [
  card('e-est', 0, ['eng'], '估點嚴重樂觀', '做到一半發現，估點少算了一半。', [
    o('dev', '硬塞進這個 Sprint', '趕上了，團隊很累。', {vel: 6, tech: -6, res: -4}),
    o('align', '砍掉非核心，跟大家講清楚', '範圍縮小，信任不掉。', {clar: 6, vel: 2, trust: 1}, {chk: 'com', to: 'eng'}),
    o('debt', '延一個 Sprint，把估點修準', '誠實，但落後目標線。', {clar: 5, tech: 3, vel: -4})]),
  card('e-pr', 0, ['eng'], 'PR 審查塞車', '功能做完，卡在沒人審。', [
    o('dev', '跳過審查直接合併', '快，之後會冒 Bug。', {vel: 5, tech: -6}),
    o('debt', '停下來全員消化 PR', '品質提升，產出少一點。', {tech: 6, vel: -2}),
    o('align', '建立每日審查時段', '之後不再塞車。', {exec: 3, tech: 2, res: 2}, {chk: 'emp', to: 'eng'})]),
  card('e-sit', 0, ['sales'], '業務旁聽 Daily', '業務突然加入站會，並當場提新需求。', [
    o('demo', '現場承諾，先留好感', '信任升，範圍開始膨脹。', {trust: 5, clar: -7}),
    o('align', '禮貌改約，會後聊需求', '站會保住，業務有點失落。', {clar: 5, vel: 1, trust: 1, 'r:sales': -1}, {chk: 'com', to: 'sales'}),
    o('dev', '放進 Backlog，之後排', '不吵架，也沒解決。', {clar: -2, vel: 1})]),
  card('e-leave', 0, ['eng'], '資深工程師休假', '關鍵人力這兩週不在。', [
    o('dev', '找人加班補位', '進度保住，團隊很累。', {vel: 5, res: -6}),
    o('align', '調整 Sprint 目標，降載', '誠實面對，進度少一點。', {res: 5, vel: -3, clar: 3}),
    o('debt', '趁空檔做不需要他的重構', '把風險轉成價值。', {tech: 6, vel: 1})]),
  card('e-retro', 0, ['design', 'eng'], 'Retro 氣氛低迷', '大家連續兩個 Sprint 都很累。', [
    o('align', '開放吐槽，不檢討進度', '情緒被接住，下週更有力氣。', {res: 8, clar: 2}, {chk: 'emp', to: 'design'}),
    o('dev', '快速帶過，直接開工', '省時間，問題累積。', {vel: 3, res: -3}),
    o('debt', '把痛點排進下個 Sprint', '被看見的痛點，才會變少。', {tech: 4, res: 4})], {if: S => S.run.st.res < 58, w: 3}),
  card('e-dep', 0, ['eng', 'data'], '外部團隊 API 延期', '依賴的團隊說要晚一週給。', [
    o('dev', '自己寫 Mock 先做', '不卡進度，之後要換掉。', {vel: 6, tech: -2}),
    o('align', '跟對方 PM 確認真實時程與風險', '資訊更準，也建立關係。', {clar: 6, exec: 3}, {chk: 'com', to: 'eng'}),
    o('debt', '順延，先做文件與重構', '整理了，進度慢了。', {tech: 4, clar: 3, vel: -3})]),
  card('e-ceo', 0, ['ceo', 'eng'], '老闆看完競品發表會', '老闆要你下個 Sprint 加一個不在計畫內的功能。', [
    o('dev', '接下來，排進這個 Sprint', '信任升，計畫亂了。', {trust: 8, clar: -9, vel: -2}),
    o('align', '拿出 Roadmap，一起排優先順序', '被聽見，也守住範圍。', {clar: 4, trust: 2}, {chk: 'com', to: 'ceo', more: 'Roadmap 是溝通取捨的工具：每個「要」，都是另一個「不要」。'}),
    o('demo', '婉拒，改排下一季', '團隊鬆口氣，老闆不太高興。', {res: 3, trust: -7})], {w: 1.4}),
  card('e-quit', 0, ['eng', 'design'], '關鍵人員有離職跡象', '你察覺到最強的工程師心不在焉。', [
    o('align', '立刻一對一，聊他在意什麼', '談開了，他願意留下。', {res: 8, trust: 1}, {chk: 'emp', to: 'eng'}),
    o('dev', '先專心衝刺，之後再說', '來不及了，下週他遞了辭呈。', {vel: 3, res: -9}),
    o('debt', '減少他的壓力，把他的債排進去', '他有喘息，但沒談心事。', {tech: 3, res: 3})], {if: S => S.run.st.res < 50, w: 4}),
  card('e-z1', 0, ['ceo', 'sales'], '資金只剩半年', '老闆要看到成長，不然下輪融資危險。', [
    o('demo', '做亮點功能，給投資人看', '故事好說，團隊更累。', {trust: 8, vel: 4, res: -6, tech: -3}),
    o('align', '跟老闆對齊：先驗證，再放大', '少一點亮點，多一點底氣。', {clar: 6, trust: 2}, {chk: 'com', to: 'ceo'}),
    o('dev', '全力推進，什麼都不管', '進度衝，品質失控。', {vel: 8, tech: -8, res: -5})], {stage: ['zero']}),
  card('e-z2', 0, ['eng', 'design'], '一人兼三職，沒有 QA', '你自己要寫需求、驗收、還兼客服。', [
    o('dev', '全部自己來，撐過這季', '產出沒少，人先累壞。', {vel: 5, res: -7, clar: 2}),
    o('align', '拉工程與設計一起驗收', '分擔了，也建立了習慣。', {res: 4, clar: 4, tech: 2}, {chk: 'emp', to: 'design'}),
    o('debt', '建簡單的自動化冒煙測試', '前期花時間，之後安心。', {tech: 7, vel: -2})], {stage: ['zero']}),
  card('e-g1', 0, ['eng', 'data'], '一批新人一起入職', '團隊變大，你的溝通成本也變大。', [
    o('align', '寫一份新人上手文件與目標', '新人很快進入狀況。', {clar: 6, res: 4, vel: -1}, {chk: 'com', to: 'eng'}),
    o('dev', '直接丟需求，邊做邊學', '快，但品質參差。', {vel: 4, tech: -4, clar: -3}),
    o('debt', '請資深帶新人，順便整理程式碼', '短期慢，長期穩。', {tech: 5, res: 2, vel: -2})], {stage: ['grow']}),
  card('e-g2', 0, ['eng'], '舊架構開始撐不住', '每加一個功能，就多一個奇怪的 Bug。', [
    o('debt', '排兩週專案重構', '長痛不如短痛，進度停一下。', {tech: 10, vel: -5, res: 2}),
    o('dev', '先補丁，之後再重構', '又撐一季，債更重。', {vel: 4, tech: -7}),
    o('align', '拿技術債數據去跟老闆談時間', '被理解，才有空間。', {clar: 4, trust: 3, tech: 3}, {chk: 'dat', to: 'ceo'})], {stage: ['grow'], if: S => S.run.st.tech < 62, w: 3}),
  card('e-i1', 0, ['ceo', 'eng'], '法務要補合規文件', '上線前要補資料保護與權限稽核文件。', [
    o('debt', '排專責處理，文件做齊', '上線更安心，進度停一下。', {tech: 6, clar: 6, vel: -4}),
    o('align', '跟法務談風險分級，只補高風險', '節省時間，多花溝通成本。', {clar: 4, vel: 0, exec: 3}, {chk: 'com', to: 'ceo'}),
    o('dev', '工程兼辦，先不影響進度', '兼辦的人要爆炸。', {vel: 3, res: -6})], {stage: ['ipo']}),
  card('e-i2', 0, ['ceo', 'sales', 'eng'], '跨部門會議塞滿日曆', '每天都有好幾場對齊會，沒時間做事。', [
    o('align', '建立週同步與決策紀錄，砍掉重複會議', '時間回來了，大家更清楚。', {exec: 5, clar: 5, res: 2}, {chk: 'com', to: 'ceo'}),
    o('dev', '只派代表出席，自己埋頭做', '進度有，資訊斷層。', {vel: 5, clar: -4, exec: -3}),
    o('demo', '辦一次大對焦會議，一次講清楚', '一次花時間，之後輕鬆。', {clar: 6, trust: 3, vel: -2})], {stage: ['ipo']}),
  card('e-ai2', 0, ['data', 'eng'], 'Eval 與真實流量落差', '線下準確率很漂亮，上線後掉了一大截。', [
    o('debt', '補真實標註資料，重做 Eval', '慢，但之後數字可信。', {clar: 7, tech: 3, vel: -4}),
    o('dev', '先上線，邊看邊修', '可以快速學，也可能傷用戶。', {vel: 5, trust: -4, clar: -3}),
    o('align', '跟老闆講清楚不確定性，改用 Canary', '風險可控，節奏放慢。', {clar: 5, trust: 2, vel: -1}, {chk: 'dat', to: 'ceo'})], {ai: 1}),
  card('e-ai3', 0, ['eng', 'ceo'], 'Token 成本失控', '爆紅功能讓 API 帳單翻了好幾倍。', [
    o('debt', '切成小模型加快取', '成本降了，品質稍降。', {tech: 5, vel: -2, clar: 2}),
    o('align', '向老闆爭取預算，並設用量上限', '短期有解，要持續追蹤。', {trust: -2, clar: 3, exec: 3}, {chk: 'biz', to: 'ceo'}),
    o('dev', '先不管，成長最重要', '帳單失控，被財務盯上。', {vel: 4, trust: -7})], {ai: 1}),
  card('e-ai4', 0, ['eng'], '上游模型一個月後下線', '廠商宣布舊模型要停用。', [
    o('debt', '馬上排遷移，同步重跑 Eval', '遷移痛，之後穩。', {tech: 6, vel: -4, clar: 3}),
    o('dev', '先拖，等下個 Sprint', '時間越來越緊。', {vel: 3, tech: -6}),
    o('align', '跟廠商要延長期限', '多一點緩衝，要看對方。', {clar: 2, exec: 3}, {chk: 'com', to: 'eng'})], {ai: 1}),
  card('e-tb', 0, ['sales', 'ceo'], '大客戶倒數續約', '客戶說這季不看到進度就要比價。', [
    o('demo', '安排客戶參加週 Demo', '看見進度，信任回來。', {trust: 6, res: -2}),
    o('align', '寫一份客戶專屬路線圖', '讓客戶知道你在做什麼。', {clar: 5, trust: 4}, {chk: 'com', to: 'sales'}),
    o('dev', '把客戶要的先做完', '壓力轉到工程。', {vel: 4, res: -4, tech: -3})], {prod: ['tob']}),
  card('e-tc', 0, ['grow', 'design'], '社群炎上', '某個定價與 UI 改動讓用戶刷一星。', [
    o('align', '48 小時內公開說明，附修正時程', '情緒被接住，團隊有方向。', {trust: 4, res: 2}, {chk: 'com', to: 'grow'}),
    o('dev', '緊急改回舊版', '止血，也錯過原先目標。', {vel: -3, tech: -2, res: -3}),
    o('demo', '沉默，等風頭過去', '炎上擴大。', {trust: -6, res: -4})], {prod: ['toc']}),
  card('e-pl', 0, ['eng', 'data'], '外部開發者抱怨文件', '好幾個合作夥伴同時說文件寫得不清楚。', [
    o('debt', '排文件與範例專案', '減少客服，增加信任。', {clar: 6, tech: 2, vel: -2}),
    o('align', '辦開發者座談，聽他們卡在哪', '問題更具體，合作更緊。', {clar: 5, trust: 3}, {chk: 'emp', to: 'eng'}),
    o('dev', '先做新功能，文件之後補', '功能多，抱怨也多。', {vel: 5, trust: -4})], {prod: ['plat']})
];

/* ── 先問清楚：有些情境藏著你還不知道的事。問一下要花一點時間，換來關鍵情報（自動存進「已儲存項目」） ── */
const HID = {
  p1: ['老闆和工程各自最在意什麼？', '王總只想季末有東西能講；林主管最怕舊流程被踩雷。先切最小範圍開工，兩邊都好交代。', 0],
  p3: ['容量真的塞得下嗎？', '林主管私下說：上個 Sprint 已經沒留緩衝，再塞滿，整合期一定爆。', 1],
  p4: ['哪一塊最容易出事？', '小蓋看過：兩個模組的資料格式不一樣，越晚接越痛。先 Canary 給內部用，早點撞出來。', 3],
  p6: ['上線前真正的風險是什麼？', 'Rollback 與監控還沒演練過。出事的時候，沒人知道怎麼退。', 1],
  r1: ['王總想聽什麼？', '王總不在意進度多快，他怕的是被意外嚇到。講風險，他反而放心。', 0],
  r3: ['三個人真正卡在哪？', '他們要的不衝突：王總要期限、陳副總要範圍、林主管要時間。取捨攤開就解了。', 0],
  r4: ['哪些意見才是真問題？', '雜音裡只有兩件真的影響上線，其他是偏好。挑那兩件現場修，其他排後面。', 2],
  r6: ['大家怎麼看上不上？', '陳副總想上、林主管想延，王總在等你的判斷。你講得清楚，他就聽你的。', 0],
  'tb-1': ['客戶真正要什麼？', '三十幾條裡，客戶 IT 只在乎兩件：登入與稽核。拿原型讓他們確認這兩件就夠。', 2],
  'tb-3': ['客戶真的要全部文件嗎？', '客戶 IT 私下說：只要高風險那幾項過，其他可以後補。', 2],
  'tb-4': ['採購為什麼卡住？', '不是預算沒了，是新主管想重新評估。辦一場 Demo 日，讓他看到價值，而不是催。', 2],
  'tc-1': ['檔期真的不能動嗎？', '行銷說檔期是一個月內都可談，只是他們沒被問過。', 0],
  'tc-3': ['撐得住嗎？', '林主管測過：主流程能撐，但搜尋和推薦會先掛。先保主流程。', 0],
  'tc-4': ['被退件的原因是什麼？', '審查意見只有一條是真的：隱私說明不完整。補上那一句，馬上重送。', 1],
  'pl-1': ['兩邊真的衝突嗎？', '兩邊要的其實是同一層共用能力，只是各自以為對方不需要。', 2],
  'pl-2': ['外部開發者受得了嗎？', '最大的幾家開發者早就在等這個改版，只要給遷移工具，他們不會抱怨。', 0],
  'pl-3': ['誰還在用舊版？', '三個客戶其實只有一個真的依賴；另兩個是忘了關。給期限，直接宣布日落日。', 2],
  'e-est': ['真的少算一半嗎？', '少算的是整合與測試，不是開發。把這兩塊拆出來就看清楚了。', 1],
  'e-ceo': ['老闆為什麼突然想要？', '他是在投資人面前被問到。要的是「有回應」，不一定是這個功能。', 1],
  'e-quit': ['他在意什麼？', '不是薪水，是他覺得自己的建議沒人聽。聽他說，就是答案。', 0],
  'e-dep': ['對方真的會延嗎？', '對方 PM 說：延期是因為人力被借走，下週會回來一半。先用 Mock 撐一週就能接上。', 0],
  'e-sit': ['業務想要的是什麼？', '他其實只要一個能給客戶的日期，不是功能本身。', 1]
};
/* R8 錦囊卡（Gameplay）：誰知道內情。問對人（而且他夠信你）才挖得到 hid 的第二段；問錯人只拿到場面話。
   挑人的原則：內情句裡提到的人、或最可能親眼看過的人；不一定是卡片上最顯眼的那位（例如問老闆在想什麼，要問陳副總）。 */
const ASKW = {p1: ['eng'], p3: ['eng'], p4: ['data'], p6: ['eng'], r1: ['sales'], r3: ['eng', 'sales'], r4: ['data'], r6: ['ceo'],
  'e-est': ['eng'], 'e-sit': ['sales'], 'e-dep': ['eng'], 'e-ceo': ['sales'], 'e-quit': ['eng'], 'tb-1': ['sales'], 'tb-3': ['sales'], 'tb-4': ['sales'],
  'tc-1': ['grow'], 'tc-3': ['eng'], 'tc-4': ['design'], 'pl-1': ['data'], 'pl-2': ['eng'], 'pl-3': ['data']};
Object.values(Object.assign({}, ...[plan, review, pool].map(a => Object.fromEntries(a.map(c => [c.id, c]))), ...Object.values(main).map(a => Object.fromEntries(a.map(c => [c.id, c]))))).forEach(c => { if (HID[c.id]) c.hid = HID[c.id]; if (ASKW[c.id]) c.askWho = ASKW[c.id]; const L = ((window.TXT || {}).lure || {})[c.id]; if (L) c.ask = {lure: L} });

/* 數值旋鈕（Gameplay，R3）：回合卡上「推進開發」的交付 +30%，代價不變。插播卡（主線、私訊）不套用。 */
const DEV_VEL = 1;   /* R7：交付改成自動推進，選項的交付效果引擎再 ×0.5；這個加成先關掉（留著當旋鈕） */
(function boostDev() {
  const up = fx => { const f = Object.assign({}, fx); if (f.vel > 0) f.vel = Math.round(f.vel * DEV_VEL); return f };
  const seen = new Set(), cards = [].concat(plan, review, pool, ...Object.values(main), (window.TXT || {}).events || []);   /* R4 新事件卡晚一點才進 pool，這裡先一起加成 */
  (function walk(t) { if (!t) return; if (Array.isArray(t)) return t.forEach(walk); if (t.id && t.opts) cards.push(t); else if (typeof t === 'object') Object.values(t).forEach(walk) })(threads);
  cards.forEach(c => { if (seen.has(c)) return; seen.add(c); c.opts.forEach(o => { if (o.cat !== 'dev' || !o.fx) return;
    if (typeof o.fx === 'function') { const f0 = o.fx; o.fx = (...a) => up(f0(...a)) } else o.fx = up(o.fx) }) });
})();

/* 文本疊加層：cases/_txt-*.js 先載入，這裡把 msgs / re / more / learn 併進卡片 */
const TXT = window.TXT || {};
(TXT.events || []).forEach(c => pool.push(c));
const cardById = {};
[].concat(plan, review, pool, ...Object.values(main)).forEach(c => cardById[c.id] = c);
(function walk(t) { if (!t) return; if (Array.isArray(t)) return t.forEach(walk); if (t.id && t.opts) cardById[t.id] = t; else if (typeof t === 'object') Object.values(t).forEach(walk) })(threads);
Object.keys(TXT.cards || {}).forEach(id => {
  const c = cardById[id], X = TXT.cards[id];
  if (!c) { console.warn('TXT.cards: no card', id); return }
  c.msgs = X.m;
  (c.opts || []).forEach((o, i) => { if (X.r && X.r[i]) o.re = X.r[i]; if (X.k && X.k[i]) o.more = X.k[i]; if (X.l && X.l[i]) o.learn = X.l[i] });
});
const HELLO = {
  ceo: {data: '聽說你很會看數字。季末，我只看數字。', eng: '工程出身？好，講話不用繞圈子。', design: '設計出身？那你要學會講結論。', sales: '業務出身的 PM？至少你懂「交期」兩個字。', general: '沒有特定背景？那就用結果說話。'},
  sales: {data: '數據派？客戶可不看報表，看交期。', eng: '工程師變 PM？拜託，別只會說「做不出來」。', design: '設計師當 PM？客戶要的是日期，不是質感。', sales: '自己人！有事直接跟我講，我幫你擋。', general: '新人好，客戶的事，多問我幾句。'},
  eng: {data: '你看數據，我看 log。希望我們講得通。', eng: '終於來了個懂系統怎麼壞的 PM。', design: '設計師當 PM…至少你會聽人說話吧。', sales: '業務出身啊…拜託，別幫我們接太多單。', general: '沒寫過程式沒關係，但別亂承諾。'},
  design: {data: '你會看數據對吧？我的設計可以拿來驗證嗎？', eng: '工程師當 PM…我的畫面，別直接叫工程師改喔。', design: '同行！太好了，你懂我說的「手感」。', sales: '業務出身？我的作品，拜託先看過再賣。', general: '你願意先聽嗎？那我就放心了。'},
  data: {data: '同行！那我就不必先解釋「樣本」了。', eng: '你看得懂 log？那我的資料你會懂。', design: '設計出身？沒關係，我可以慢慢講給你聽。', sales: '業務出身？請不要拿「大概」當數字。', general: '不懂數字沒關係，先別急著下結論。'},
  grow: {data: '你會看漏斗？太好了，我們來測一個。', eng: '工程出身？那實驗上線可以快一點吧！', design: '設計出身？我們來測，哪個畫面轉換高。', sales: '業務出身？成長跟業績，我們是同一國。', general: '新手最適合做實驗，我們沒有包袱。'}
};
const ENDQ = {
  ceo: {lost: '最後是我替你做決定。我要想想，下季誰來帶。', shadow: '你撐到了，但你看起來很累。下季我們換個做法。', debt: '現在每個人都在問我，當初是誰說的。我需要答案。', harmony: '你把人、時間、風險都顧到了。下季，我想把更大的事交給你。', allies: '大家都挺你。但清單上還有幾件事，我們得談談。', solo: '事情你都查清楚了。下次，讓我早點站在你這邊。', close: '撐過去了。下一季，我要看到你更主動。'},
  sales: {lost: '你沒有給我答案，我只好自己去跟客戶說。', shadow: '你什麼都自己扛。下次，先讓我替你擋一下。', debt: '客戶回頭問起來了。你當初說的，不是這樣。', harmony: '日期、範圍都講清楚，客戶反而更信我。謝了。', allies: '我願意替你講話。但有些話，你早該跟我說。', solo: '你一個人把它做完了。下次，叫我一起去見客戶。', close: '這次算過關。客戶還有點意見，我再補。'},
  eng: {lost: '決定不是你下的。我的人不想再猜了。', shadow: '你比我們還累。下個 Sprint，留點時間給自己。', debt: '那顆雷，我們早說過。現在你知道了。', harmony: '有留還債的時間，上線才睡得著。下季我也挺你。', allies: '大家都撐你，但舊模組還在。下季得還。', solo: '技術的事你看對了。但我想早一點被問。', close: '撐過去了。債還在，下季記得排時間。'},
  design: {lost: '我不知道誰在決定。我有點想換部門。', shadow: '你什麼都沒說，但我看得出你很累。', debt: '畫面沒變，但大家都在吵。我只想把作品顧好。', harmony: '你問過我的看法，我才敢把細節做到最後。', allies: '大家都在你身邊，我也是。但我想多參與一點。', solo: '你自己查清楚了。下次，叫我一起走一遍吧。', close: '還行吧。下次，我想早點知道方向。'},
  data: {lost: '沒有人問我數字可不可信。這季就這樣吧。', shadow: '你吞下了不少。下次，把數字交給我分擔。', debt: '我留過紀錄。現在，有人想看了。', harmony: '數字跟你說的一致，這就是我要的。下季一起做看板。', allies: '大家都信你。但數字有幾處，我還想再查。', solo: '你自己重算過了。其實，叫我一起算更快。', close: '這季的數字勉強對得上。下季，我想早點進場。'},
  grow: {lost: '你沒決定，我自己的實驗只好先停。', shadow: '你壓力這麼大，哪還有空測？我先排個小實驗。', debt: '用戶在問，數字也不好看。我們得補救。', harmony: '實話加實驗，下季我們能測更多。', allies: '大家都挺你，這很好。但驗證還沒做完。', solo: '你一個人把風險算清楚。下次，我們一起設計。', close: '過關了。我下季想先排一個實驗。'}
};
const talk = C => { Object.keys(C).forEach(k => { if (HELLO[k]) C[k].hello = HELLO[k]; if (ENDQ[k]) C[k].endq = ENDQ[k] }); C.zhe = {ghost: 1, name: '阿哲', role: '前任 PM', tag: '哲', color: '#8c8c8c', animal: '🐿'}; return C };

SIM.add({
  openLines: TXT.openLines,
  react: TXT.react,
  id: 'scrum-q1', mode: 'run', track: 'SW', level: 3, saveV: 2,
  title: '一季 Sprint 實戰',
  sub: '六個 Sprint、一場場會議。做出能上線的一季。',
  minutes: 12,
  concepts: ['prioritization', 'tradeoffs', 'tech-debt', 'stakeholder', 'root-cause', 'guardrail-metric', 'plg', 'pricing', 'north-star', 'experiment-design'],
  fine: '公司、人物、數據都是虛構的練習情境。',
  /* Slack 外殼文字，以及哪幾個回合是 Huddle（0 起算；每個 Sprint 最多一次，分散在不同位置） */
  slack: {ws: 'TWPG 產品部', ch: '季末上線', topic: '本季六個 Sprint，Demo Day 上線', goal: '本季的目標只有一個：準時、穩定地上線。中間每兩週我要看到進展，期中 Demo 我會先看一次。'},
  huddleAt: [0, 9, 18, 26],   /* R7：回合數變多（約 28），照比例放 */
  meters: [['prog', '交付進度', 0, '📈'], ['health', '系統健康', 65, '🛠'], ['people', '人心', 58, '💪']],

  setup: {
    prod: [
      {id: 'tob', name: 'To B', tag: '企業客戶、長決策鏈', icon: 'd-exec', st: {trust: -3, exec: -4}, bar: 1, g: 0, surv: s => s.trust < 40 ? [10, '高層與大客戶信任 < 40：續約被拒（−10）'] : null},
      {id: 'toc', name: 'To C', tag: '流量爆衝、留存斷崖', icon: 'd-growth', st: {res: -3}, bar: 1, g: 0, surv: s => s.tech < 50 ? [8, '流量衝擊下服務不穩（−8）'] : null},
      {id: 'plat', name: 'Platform', tag: '內外部依賴、API 與生態', icon: 'd-eng', st: {clar: 5, tech: -5}, bar: 1.15, g: 3, surv: s => s.exec < 40 ? [8, '跨團隊整合卡住，無法如期對外（−8）'] : null}
    ],
    ai: [
      {id: 'no', name: '沒有 AI', tag: '傳統功能', icon: 'd-research'},
      {id: 'yes', name: '有 AI 功能', tag: '模型不確定性、Eval 與成本', icon: 'd-ai'}
    ],
    stage: [
      {id: 'zero', name: '新創 0→1', tag: '缺錢缺人，需求最模糊', icon: 'd-pm', st: {clar: -8, tech: 8, exec: -5, res: 5}, bar: .8, g: -4, w: {vel: .28, clar: .24, exec: .14, tech: .06, trust: .16, res: .12}},
      {id: 'grow', name: '成長期 1→10', tag: '規模變大，債開始反噬', icon: 'd-ops', st: {}, bar: 1, g: 0, w: {vel: .34, clar: .14, exec: .14, tech: .16, trust: .10, res: .12}},
      {id: 'ipo', name: 'IPO 前後 10→100', tag: '層級多、合規重、動得慢', icon: 'd-legal', st: {tech: -8, exec: -6, trust: -4, clar: 6}, bar: 1.2, g: 4, w: {vel: .24, clar: .14, exec: .10, tech: .26, trust: .16, res: .10}}
    ],
    aiMod: {st: {clar: -5, tech: -3}, bar: 1.1, g: 3}
  },

  cast: talk({
    me: {name: '你', role: 'PM', tag: '你', color: '#E2C27A', animal: '🦎', art: 'pm'},
    ceo: {dom: ['trust', 'exec'], name: '王總', role: '執行長', tag: '王', color: '#2f8f83', animal: '🦉', art: 'ceo', sk: 'biz', like: {dec: 1},
      about: '看北極星與季末成績。喜歡結論先行。',
      quotes: {hi: '路徑與風險都清楚，我撐你。', mid: '可以試，每兩週要看到數字。', lo: '我看不出數字怎麼來。我在考慮換人。'}},
    sales: {dom: ['trust'], name: '陳副總', role: '業務副總', tag: '陳', color: '#2c8a9c', animal: '🦚', art: 'sales', sk: 'biz', like: {val: -1},
      about: '獎金綁大客戶，常替客戶說話。',
      quotes: {hi: '你給我日期和範圍，我就能談。', mid: '我先替你擋著，別拖太久。', lo: '你擋住大單，我只能找老闆。'}},
    eng: {dom: ['tech', 'vel'], name: '林主管', role: '工程主管', tag: '林', color: '#3d8f6a', animal: '🐨', art: 'eng', sk: 'tec', like: {val: 1},
      about: '重視品質，不喜歡臨時插單。',
      quotes: {hi: '你替我們留了還債的時間，值得拚。', mid: '做得出來，但只能擇一。', lo: '又是一個特例。我的人快撐不住了。'}},
    design: {dom: ['clar'], pref: 'private', name: '小鵝', role: '設計師', tag: '鵝', color: '#8a6fc8', animal: '🐧', art: 'design', sk: 'emp', like: {com: -1},
      about: '在意作品被否定。先肯定再談修改。',
      quotes: {hi: '你留住我的設計，只調關鍵一步。', mid: '我接受，但希望先一起看數據。', lo: '我的作品被當成問題。我有點想離開。'}},
    data: {dom: ['clar'], name: '小蓋', role: '資料分析師', tag: '蓋', color: '#4F7FA6', animal: '🦫', art: 'data', sk: 'dat', like: {dec: -1},
      about: '細心，有根據才說話。討厭急件。',
      quotes: {hi: '你問對問題，我很樂意一起查。', mid: '資料我給，但能做的有限。', lo: '每次都是急件，沒人問數字能不能信。'}},
    grow: {dom: ['vel'], name: '小狐', role: '成長主管', tag: '狐', color: '#d07a2c', animal: '🦊', art: 'grow', sk: 'dat', like: {dec: 1, com: 1},
      about: '相信實驗，年底有新增與轉換目標。',
      quotes: {hi: '你用證據談，我們一起把成長做準。', mid: '我先跟，但我要看實驗數字。', lo: '你又被業務牽著走，我自己跑實驗。'}}
  }),

  archetypes: [
    {id: 'pmf', icon: '💎', name: '破圈操盤手', hint: '拿到 S 級', desc: '指標達標、沒有短板，上線就是亮點。'},
    {id: 'steady', icon: '⚖️', name: '穩健達標者', hint: '拿到 A 級', desc: '多數指標過線，短板可控。'},
    {id: 'sprinter', icon: '🏃', name: '衝刺狂', hint: '多數回合都在推進', desc: '產出很快，累積的債之後會找你。'},
    {id: 'gardener', icon: '🌿', name: '園丁型 PM', hint: '常常還技術債', desc: '把地基顧得很穩，進度要再拚一點。'},
    {id: 'diplomat', icon: '🤝', name: '橋樑型 PM', hint: '多數回合都在對齊', desc: '大家站在同一邊，乘區常常爆發。'},
    {id: 'showman', icon: '🎤', name: 'Demo 大師', hint: '常常強推 Demo', desc: '信任拿得快，團隊也被你累得快。'},
    {id: 'juggler', icon: '🤹', name: '雜耍高手', hint: '各種行動都用過', desc: '什麼都做一點，沒有鮮明風格。'},
    {id: 'debtor', icon: '🧱', name: '債台高築', hint: '勉強上線', desc: '上線了，但技術債與維護成本很高。'},
    {id: 'late', icon: '⏳', name: '延期重做', hint: '沒過上線門檻', desc: '指標沒過線，要重排一季。'},
    {id: 'outage', icon: '🔥', name: '上線前夕翻車', hint: '系統健康見底', desc: '技術債一次爆發，沒有人能接。'},
    {id: 'burnout', icon: '🪫', name: '燒盡的團隊', hint: '團隊韌性見底', desc: '要求超過團隊撐得住的程度，人走了。'},
    {id: 'benched', icon: '🪑', name: '被調離的 PM', hint: '高層信任見底', desc: '還沒證明判斷，就失去繼續的機會。'}
  ],

  /* R6 開局自選（Gameplay）：出身沿用引擎 BGS＋這裡的 gen／st；人際 ties；開局情勢沿用 scenarios（calm 以外要解鎖）。
     lock：要哪個成就才解鎖（沒有 lock＝一開始就開放）。st：起始狀態加成。rel：起始信任加減。文字由編劇改。 */
  pick: {
    bg: [
      {id: 'design', st: {clar: 5}}, {id: 'eng', st: {tech: 5}},
      {id: 'general', icon: 'd-gen', name: '一般背景', tag: '沒有包袱', desc: '沒有特別擅長，也沒有明顯短板。', sk: {com: 3, dat: 3, tec: 3, biz: 3, emp: 2}, st: {res: 5}},
      {id: 'data', lock: 'first'}, {id: 'sales', lock: 'harmony'}],
    tie: [
      {id: 'boss', name: '跟主管較熟', desc: '王總比較信你；林主管覺得你是老闆的人。', rel: {ceo: 15, eng: -5}},
      {id: 'design', name: '跟設計團隊較熟', desc: '小鵝會先挺你；陳副總覺得你太偏設計。', rel: {design: 15, sales: -5}},
      {id: 'eng', name: '跟工程團隊較熟', desc: '林主管願意跟你講真話；陳副總怕你太護工程。', rel: {eng: 15, sales: -5}},
      {id: 'sales', name: '業務主管的朋友', desc: '陳副總會替你擋；林主管怕你幫業務插單。', rel: {sales: 15, eng: -5}},
      {id: 'data', name: '跟資料分析師較熟', desc: '小蓋願意先幫你查；小狐覺得你們太慢。', rel: {data: 15, grow: -5}, lock: 'grade-a'},
      {id: 'grow', name: '成長主管的前同事', desc: '小狐會拉你一起做實驗；陳副總覺得你不懂客戶。', rel: {grow: 15, sales: -5}, lock: 'three-ends'}],
    sc: [{id: 'calm'}, {id: 'heat', lock: 'no-gamble'}, {id: 'dev', lock: 'two-bonds'}, {id: 'allies', lock: 'three-bg'}]
  },
  /* 成就：when(J) 回傳 true 就達成；J＝{grade, story, crisis, gN, bonds, m}（m＝跨局紀錄，判定時已含這一局）。unlock 用 'bg:data' 這種寫法。 */
  ach: [
    {id: 'first', name: '第一季', hint: '完成一季，出局也算', unlock: 'bg:data', when: J => true},
    {id: 'grade-a', name: '穩穩交付', hint: '評級 A 以上', unlock: 'tie:data', when: J => !J.crisis && 'SA'.includes(J.grade)},
    {id: 'no-gamble', name: '不靠運氣', hint: '一次都沒硬衝，評級 A 以上', unlock: 'sc:heat', when: J => !J.crisis && 'SA'.includes(J.grade) && !J.gN},
    {id: 'two-bonds', name: '兩邊都挺你', hint: '同一季走完林主管和小鵝的個人線', unlock: 'sc:dev', when: J => J.bonds.eng && J.bonds.design},
    {id: 'three-ends', name: '不同的季', hint: '看過三種故事結局', unlock: 'tie:grow', when: J => Object.keys(J.m.stories || {}).length >= 3},
    {id: 'three-bg', name: '換個位子坐', hint: '設計、工程、一般三種出身都完成過一季', unlock: 'sc:allies', when: J => ['design', 'eng', 'general'].every(b => (J.m.bgs || {})[b])},
    {id: 'harmony', name: '天時地利人和', hint: '拿到「天時地利人和」結局', unlock: 'bg:sales', when: J => J.story === 'harmony'}
  ],

  scenarios: [
    {id: 'calm', icon: '☕', name: '平靜期', tag: '大家都在觀望', desc: '沒有舊帳，也沒有人情。'},
    {id: 'heat', icon: '🔥', name: '客戶施壓', tag: '業務有氣，老闆緊張', desc: '大客戶在催，內部火氣大。', rel: {sales: -12, ceo: -8}},
    {id: 'dev', icon: '🛠', name: '技術債期', tag: '工程對你有意見', desc: '上一季你沒留時間還債。', rel: {eng: -18, data: 8}},
    {id: 'allies', icon: '🤝', name: '盟友在側', tag: '設計與成長挺你', desc: '你剛替他們解過圍。', rel: {design: 20, grow: 18, ceo: -6}},
    {id: 'random', icon: '🎲', name: '隨機開局', tag: '每個人的信任都隨機', desc: '誰會挺你？進場才知道。'}
  ],

  gloss: [
    ['Sprint', '衝刺。固定兩週的開發週期，結束時要有可驗收的東西。', 'agile'],
    ['Planning', '計畫會議。決定這個 Sprint 要做哪些、扛多少。', 'sprint-planning'],
    ['Daily', '每日站會。十五分鐘同步進度與卡點。', 'agile'],
    ['Review', '檢視會議。給利害關係人看成果並收回饋。', 'stakeholder'],
    ['Retro', '回顧會議。團隊檢討做法，找出下次要改的地方。', 'agile'],
    ['Velocity', '產出速度。一個 Sprint 能完成多少工作量。', 'estimation'],
    ['Tech Debt', '技術債。為了快而欠下的維護成本，要定期還。', 'tech-debt'],
    ['Blast Radius', '爆炸半徑。問題會影響到的範圍，止血先縮小它。', 'blast-radius'],
    ['Guardrail Metric', '護欄指標。優化時不能變差的指標，例如退訂率。', 'guardrail-metric'],
    ['Go / No-Go', '上線與否的最後決策會議。', 'beta-rollout'],
    ['Backlog', '待辦清單。所有想做的事，依優先順序排好。', 'backlog'],
    ['MoSCoW', '必做、該做、可做、這次不做，四格分類法。', 'moscow'],
    ['Eval', '評測。用固定題組衡量模型表現是否達標。', 'eval'],
    ['Golden Set', '黃金題組。人工確認過答案的測試題，拿來比對版本。', 'golden-set'],
    ['A/B 測試', '同時跑兩個版本，看哪一個指標比較好。', 'ab-test'],
    ['Cohort', '同期群。把同時間進來的用戶放一起比較留存。', 'cohort'],
    ['Funnel', '漏斗。看用戶每一步掉了多少人。', 'funnel'],
    ['Retention', '留存。用戶隔一段時間之後還有沒有回來。', 'retention'],
    ['Canary', '先放給一小群用戶，沒問題再擴大。', 'beta-rollout'],
    ['Feature Flag', '功能開關。不重新部署也能開關功能，出事可立刻關。', 'feature-flag'],
    ['MVP', '最小可行產品。用最小的成本驗證最關鍵的假設。', 'mvp'],
    ['Roadmap', '路線圖。說明方向與順序，不是承諾每個日期。', 'roadmap'],
    ['SLA', '服務等級協議。對客戶承諾的可用度與回應時間。', 'reliability-sla'],
    ['PRD', '產品需求文件。寫清楚做什麼、為什麼、怎樣算完成。', 'prd'],
    ['Guardrail', '護欄。AI 或實驗不能越過的底線。', 'guardrails'],
    ['North Star', '北極星指標。代表用戶價值的單一指標。', 'north-star'],
    ['Postmortem', '事後檢討。只看流程與原因，不找人背鍋。', 'postmortem'],
    ['Deprecation', '日落。舊功能或舊介面定好期限後下線。', 'deprecation'],
    ['Dependency', '依賴。你要等別人交付才能往下走的事。', 'dependency-mgmt'],
    ['OKR', '目標與關鍵結果。目標要方向清楚，結果要能量測。', 'okr']
  ],

  segs: {
    s1: {scene: 'office', name: 'Sprint 1', sub: '對齊目標與範圍。', clock: '起步'},
    s2: {scene: 'meeting', name: 'Sprint 2', sub: '核心功能開工。', clock: '前段'},
    s3: {scene: 'lab', name: 'Sprint 3', sub: '期中 Demo。', clock: '期中'},
    s4: {scene: 'office', name: 'Sprint 4', sub: '期中之後，回顧與調整。', clock: '中後段'},
    s5: {scene: 'meeting', name: 'Sprint 5', sub: '整合與 Canary。', clock: '後段'},
    s6: {scene: 'lab', name: 'Sprint 6', sub: 'Demo Day。', clock: '衝刺'},
    post: {scene: 'after', name: '上線之後', sub: '數據回顧。', clock: '上線後'},
    after: {scene: 'after', name: '季末結算', sub: '結算。', clock: ''}
  },


  storyEnd: TXT.storyEnd,
  deck: {plan, review, main, pool, threads, bonds: TXT.bonds, story: TXT.story, meet: TXT.meet || [], dis: TXT.dis || {}},

  /* R7 排程（Gameplay）：每 Sprint 固定 Planning／Daily／Review（或里程碑）＋一個輪替會議＋0～1 個干擾（dis，Daily 擲出來才出現）。
     k＝這一格是什麼；tick＝這一格交付會自動前進；alt＝同一格的替代版本（只會出現其中一個）。 */
  beats: [].concat(...Object.entries({
    1: ['okr', 'plan', 'daily', 'dis', 'review'], 2: ['plan', 'refine', 'daily', 'dis', 'review'], 3: ['plan', 'daily', 'align', 'dis', 'mid'],
    4: ['retro', 'align-ceo', 'plan', 'daily', 'dis', 'review'], 5: ['plan', 'refine', 'daily', 'dis', 'review'], 6: ['plan', 'daily', 'align', 'dis', 'demo']
  }).map(([n, L]) => L.map(k => Object.assign({seg: 's' + n, type: 'turn', k, sp: +n, tick: !['okr', 'dis'].includes(k)},
    k === 'dis' ? {when: S => !!(S.run && S.run.disQ)} : k === 'retro' ? {when: S => !(S.run && S.run.midMiss)} : k === 'align-ceo' ? {alt: 1, when: S => !!(S.run && S.run.midMiss)} : {}))))
    .concat([{seg: 'post', type: 'turn', k: 'data', sp: 7, tick: false}, {seg: 'after', type: 'end'}]),
  intel: () => [],
  aiContext: S => '一季 Sprint 實戰，玩家的行動統計：' + JSON.stringify(S.run && S.run.cat)
});
}
