/* 文本：主線「接手」四幕（插播卡，不佔回合）與故事結局。設定見 docs/STORY-BIBLE.md。
   四幕各有一個關鍵結果 k（0／1／2）；人物時刻（who＋need）要有交情才看得到；結局由引擎 storyJudge 判定。 */
window.TXT = window.TXT || {};
(() => {
  const PR = {
    tob: {day: '客戶驗收日', prom: 'SSO 與稽核報表', keep: 'sales', ext: '客戶 IT'},
    toc: {day: '網紅首發日', prom: '「分享拿獎勵」', keep: 'grow', ext: '行銷'},
    plat: {day: '夥伴整合日', prom: '舊版 SDK 相容到年底', keep: 'eng', ext: '外部夥伴'}
  };
  const AUD = {zero: '投資人', grow: '董事會', ipo: '法說會'};
  const P = S => PR[S.run.prod], F = S => S.run.story.f, scn = S => S.open && S.open.sc;
  const o = (cat, t, fb, fx, x) => Object.assign({cat, t, fb, fx}, x);

  /* k：這個做法讓這一幕的結果落在 0 差／1 中／2 好。who＋need：人物時刻，要有交情才看得到；miss：沒看到時結局頁的提示。
     選項文字只寫做法，不寫立場。判定在引擎（storyJudge），這裡只給文案。 */
  const mo = (who, need, miss, cat, t, fb, fx, x) => o(cat, t, fb, fx, Object.assign({who, by: who, need, miss, k: 2}, x));

  const story = [
    /* 第一幕：交接 */
    {id: 'st-1', story: 1, act: '第一幕・交接', q: '阿哲留下的交接文件', sp: 1,
      msgs: [
        S => 'zhe|' + {calm: '抱歉突然走，新工作下週報到。文件都在這了。', heat: '我被調走了，來不及講完。文件盡量補了。', dev: '上一季的事我扛了，這季交給你。文件在這。', allies: '我升上去了，點名你接。這季拜託了。'}[scn(S)],
        S => 'ceo|' + {zero: '我已經跟投資人說了，', grow: '我已經跟董事會報告了，', ipo: '法說會簡報都寫好了，'}[S.run.stage] + P(S).day + '準時上線。',
        'eng|@hello',
        S => ({tob: 'sales|上線就是客戶簽驗收單，其他都是細節。', toc: 'grow|上線就是檔期準時，素材一個字都不能換。', plat: 'sales|上線就是夥伴簽收整合，其他我不管。'})[S.run.prod],
        'sys|每個人嘴裡的「上線」，意思都不一樣。'],
      opts: [
        o('align', '逐項盤點文件，標出缺口', '缺口比想像多，但你心裡有底了。', {clar: 6, vel: -2, 'r:data': 3},
          {k: 2, flag: 'audit', learn: 'stakeholder', more: '接手的第一件事，是把「已知、未知、沒寫下來」分開。沒寫下來的承諾，最容易在季末變成意外。',
            re: ['sys|你逐行對過一遍，三處寫著「之後補」。', 'data|缺口我先整理成表，貼在頻道。']}),
        o('align', '直接問王總：你到底承諾了什麼', '他給了日期，範圍卻說不清。', {trust: 2, clar: 4, 'r:ceo': 3},
          {k: 1, flag: 'askceo', learn: 'expectation-mgmt', more: '承諾要拆成「日期」與「範圍」來問。日期是結果，範圍才是你能管理的東西。',
            re: ['ceo|日期不能動。範圍，你去跟大家談。', 'sys|他沒說錯，但也沒說清楚。']}),
        o('dev', '先照文件開工，之後再補', '進度先動起來，缺口留著。', {vel: 6, clar: -5},
          {k: 0, flag: 'skip', learn: 'tradeoffs', more: '照單全收，等於連前任的隱藏風險一起繼承。盤點花的時間，通常比救火便宜。',
            re: ['eng|文件寫什麼就做什麼？好，我先開工。', 'sys|缺口還在，只是你暫時沒看它。']}),
        mo('data', {any: [{rel: {data: 55}}, {fit: {data: 1}}]}, '你還沒找小蓋聊過。她的疑問，只給信任的人。',
          'align', '請小蓋把文件的數字對一遍，缺的列成表', '她早就懷疑幾個數字，這次有人願意聽。', {clar: 8, 'r:data': 6},
          {flag: 'audit', learn: 'trust-bank', more: '把「問題最清楚的人」拉進盤點，比自己讀一遍快，也讓對方成為你這邊的人。找對的人，是接手第一週最划算的投資。',
            re: ['data|我早就想講了。第四頁的數字，有三處對不上。', 'sys|缺口列成了表，每一行都有負責的人。']}),
        mo('design', {rel: {design: 55}}, '小鵝沒被問過看法。她看到問題，不會先說。',
          'align', '請小鵝把文件裡的畫面與流程，對照現有版本走一遍', '她一邊走，一邊指出三個文件沒寫的地方。', {clar: 8, 'r:design': 6},
          {flag: 'audit', learn: 'trust-bank', more: '設計師最清楚「實際長什麼樣」與「文件寫什麼」的落差。讓她走一遍流程，比讀十頁規格更快看到缺口。',
            re: ['design|可不可以讓我一起看？這幾個畫面，其實早就改過了。', 'sys|文件與現況的差距，一張一張標了出來。']})
      ]},

    /* 第二幕：暗諾 */
    {id: 'st-2', story: 1, act: '第二幕・暗諾', q: '一件沒寫下來的承諾', sp: 2,
      msgs: [
        S => P(S).keep + '|' + ({tob: '阿哲跟客戶 IT 說過，驗收日就有 SSO 和稽核報表。', toc: '素材已經印上「分享拿獎勵」。阿哲說，首發就有。', plat: '阿哲答應夥伴，舊版 SDK 會相容到年底。我們沒排。'})[S.run.prod],
        'sys|你翻了 Backlog。這一項，從來沒出現過。',
        S => F(S).audit ? 'data|盤點的時候，我就看到這一行是空白的。' : F(S).askceo ? 'ceo|這件事我聽過。我以為阿哲排好了。' : 'sys|你開工時沒看到這一項。現在它自己找上門了。',
        S => P(S).keep + '|' + ({tob: '客戶下週就要看日期。你給我一個說法。', toc: '素材明天要送印。能不能做，現在說。', plat: '夥伴群組已經在問了。要嘛排，要嘛正式講不做。'})[S.run.prod]],
      opts: [
        o('align', '查證範圍，寫進 Backlog 再回覆', '承諾變成能管理的事，但佔了容量。', S => ({clar: 6, vel: -3, trust: 1, ['r:' + P(S).keep]: 5}),
          {k: 2, flag: 'logged', learn: 'backlog', more: '口頭承諾沒進 Backlog，就不存在於優先順序裡。先查證，再拆範圍，才談得到取捨。',
            re: S => [P(S).keep + '|謝謝你願意寫進去。我來跟' + P(S).ext + '講範圍。', 'sys|它變成了一張真的工作項目。']}),
        o('demo', '先答應下來，之後再想辦法', '氣氛很好，容量卻被悄悄吃掉。', S => ({trust: 4, vel: 2, clar: -6, tech: -2, ['r:' + P(S).keep]: 6}),
          {k: 1, dl: [{in: 3, fx: {trust: -6, clar: -3}, t: '暗諾被追問'}], learn: 'scope-cutting', more: '答應之前不評估，等於把風險延到之後。承諾不是不能給，而是要連同範圍與代價一起給。',
            re: S => [P(S).keep + '|太好了！我就知道你靠得住。', 'sys|Backlog 沒有變，承諾卻多了一個。']}),
        o('dev', '回覆：Backlog 裡沒有任何紀錄', '你守住範圍，對方卻覺得被背叛。', S => ({clar: 2, trust: -2, ['r:' + P(S).keep]: -8}),
          {k: 0, flag: 'deny', learn: 'conflict', more: '「沒寫下來就不算」在制度上說得通，但承諾的對象不這麼想。先承認有人說過，再談怎麼處理，關係才不會斷。',
            re: S => [P(S).keep + '|沒有紀錄？所以阿哲說的，都不算數？', 'sys|你說得沒錯，但關係斷了一截。']}),
        mo('sales', {prod: 'tob', k: {1: 1}, any: [{rel: {sales: 60}}, {bond: {sales: 1}}]}, '陳副總還沒把你當自己人，範圍他不肯談。',
          'align', '邀陳副總一起拆範圍：哪些先做、哪些談不做', '他沒有擋你，反而替你把話帶給客戶 IT。', {clar: 8, trust: 3, 'r:sales': 8},
          {flag: 'logged', learn: 'stakeholder', more: '承諾的「保管人」最清楚對方期待什麼。邀他一起拆範圍，他就從要求你的人，變成替你講話的人。',
            re: ['sales|我跟客戶 IT 講過了，先做登入，報表第二批。', 'sys|承諾沒有消失，只是被拆成了兩段。']}),
        mo('grow', {prod: 'toc', k: {1: 1}, any: [{rel: {grow: 60}}, {bond: {grow: 1}}]}, '小狐還沒把你當自己人，範圍她不肯談。',
          'align', '邀小狐一起拆範圍：哪些先上、哪些談不做', '她馬上給了一個換素材的備案。', {clar: 8, trust: 3, 'r:grow': 8},
          {flag: 'logged', learn: 'stakeholder', more: '承諾的「保管人」最清楚對方期待什麼。邀她一起拆範圍，她就從要求你的人，變成替你想辦法的人。',
            re: ['grow|來測！先換一張素材，分享獎勵放二期。', 'sys|承諾沒有消失，只是被拆成了兩段。']}),
        mo('eng', {prod: 'plat', k: {1: 1}, any: [{rel: {eng: 60}}, {bond: {eng: 1}}]}, '林主管還沒把你當自己人，範圍他不肯談。',
          'align', '邀林主管一起拆範圍：哪些相容、哪些談下線', '他給了一份清楚的相容清單。', {clar: 8, trust: 3, 'r:eng': 8},
          {flag: 'logged', learn: 'deprecation', more: '承諾的「保管人」最清楚真正的成本。邀他一起拆範圍，相容與下線才能用同一套事實談。',
            re: ['eng|相容層先保三個舊介面，其他定日落日。', 'sys|承諾沒有消失，只是被拆成了兩段。']})
      ]},

    /* 第三幕：真相 */
    {id: 'st-3', story: 1, act: '第三幕・真相', q: '阿哲的私人筆記', sp: 3,
      msgs: [
        'data|我整理共用資料夾，翻到阿哲的私人筆記。',
        S => 'data|' + {calm: '他寫：「這份工作不是不好，是我撐不下去。」', heat: '他寫：「跟客戶吵那次，是我先說了做不到。」', dev: '他寫：「上線那晚，我押了時程，沒押測試。」', allies: '他寫：「我能升上去，是因為壞消息藏得很好。」'}[scn(S)],
        'data|更糟的是：他估的產能，比實際高了三成。',
        S => S.run.ai ? 'data|而且他的 Eval，只跑過手選的漂亮樣本。' : null,
        'sys|這些數字，王總還沒看過。'],
      opts: [
        o('align', '拿重算的真實數字，找王總談新排程', '短期不好看，但信任是真的。', {trust: -2, clar: 6, vel: -2, 'r:ceo': 4, 'r:data': 5},
          {k: 2, flag: 'truth', learn: 'exec-comms', more: '壞消息要早、要帶方案：先講現況、再講影響、最後給選項。越晚講，越像隱瞞。',
            re: ['ceo|產能少三成…好。把方案帶來，我們一起排。', 'data|謝謝你相信這些數字。']}),
        o('debt', '先在內部消化，不往上報', '壓力放到底層，往上沒人知道。', {tech: 3, res: -3, clar: 3, 'r:eng': 3},
          {k: 1, flag: 'sat', learn: 'ownership', more: '把壞消息吞在中間層，短期能保護團隊，但決策者拿不到真實資訊，之後的承諾都建立在錯的數字上。',
            re: ['eng|我們自己吞下來？好，但別拖太久。', 'sys|王總還不知道。這會是你的祕密。']}),
        o('demo', '沿用阿哲的產能，撐到下個 Review', '會議很順，債卻留下了。', {trust: 4, vel: 3, clar: -5, 'r:data': -4},
          {k: 0, flag: 'oldnum', dl: [{in: 3, fx: {vel: -6, trust: -6}, t: '舊數字被拆穿'}], learn: 'estimation', more: '沿用灌水的產能，等於替未來的自己借錢。估點要用實測的產能，也就是過去幾個 Sprint 真正完成的量，而不是期望。',
            re: ['ceo|數字沒問題就好。這季穩穩的。', 'data|…我先不說話。紀錄我自己留著。']}),
        mo('eng', {rel: {eng: 60}, fit: {eng: 2}, st: {tech: 45}}, '前兩個 Sprint 沒留時間給林主管。他不替你開口。',
          'align', '請林主管在現場講真實產能，並一起排還債時間', '工程的人親口講，比你轉述更有分量。', {clar: 6, tech: 5, trust: 2, 'r:eng': 8, 'r:ceo': 3},
          {flag: 'truth', learn: 'tech-debt', more: '壞消息由第一線的人親口說，決策者才信。你要做的，是先替他留出還債的時間，他才願意站出來。',
            re: ['eng|真實產能是七成。換我來講，我的人能做到的。', 'ceo|好。你們一起來的，我就照這個排。']}),
        mo('sales', {rel: {sales: 60}, bond: {sales: 1}}, '陳副總沒帶你進過客戶的門。客戶只認他。',
          'align', '請陳副總帶你去見客戶窗口，一起講新的日期與範圍', '他陪你坐下來，替你鋪好第一句話。', {clar: 6, trust: 4, 'r:sales': 8, 'r:ceo': 2},
          {flag: 'truth', learn: 'b2b-sales', more: '客戶信的是人。有信任的人陪你出面，壞消息也能談成「一起想辦法」。沒有他，你只是另一個傳話的。',
            re: ['sales|我先講：我們把日期說實在，換你們更穩的上線。', 'sys|客戶沒有鬆口，但肯聽你的新排程。']})
      ]},

    /* 第四幕：抉擇 */
    {id: 'st-4', story: 1, act: '第四幕・抉擇', q: 'Go / No-Go 會議', sp: 4,
      msgs: [
        S => 'ceo|' + P(S).day + '就在眼前。能照承諾上線嗎？',
        S => P(S).keep + '|' + ({tob: '客戶都盯著。你給我一個肯定的答案。', toc: '素材與預算都鎖了。要延，現在說。', plat: '我的人準備好了。你說了算。'})[S.run.prod],
        S => 'sys|' + (S.run.st.tech < 50 ? '系統有幾個地方，還站不穩。' : S.run.st.clar < 50 ? '範圍有一塊，還沒完全講清楚。' : '大部分都準備好了，只剩一些風險。'),
        S => F(S).logged ? P(S).keep + '|' + P(S).prom + '已經排進去了，這邊沒問題。' : F(S).deny ? P(S).keep + '|' + P(S).prom + '那件事，我們還沒談完。' : null,
        'sys|所有人都在看你。'],
      opts: [
        o('align', '整理風險與備案，交給王總決定', '你把選項攤開，決定由他下。', {trust: 3, clar: 4, exec: 3, 'r:ceo': 4},
          {k: 1, learn: 'launch-plan', more: 'Go/No-Go 不是問「準備好了嗎」，而是問「風險是什麼、誰接、怎麼退」。把退路講在前面，決策者才敢放手。',
            re: ['ceo|選項我看了。我來決定。', 'eng|有退路，我才睡得著。']}),
        o('demo', '說可以準時，把風險留在清單裡', '氣氛很好，風險全壓在你身上。', {trust: 5, vel: 3, tech: -4, res: -3},
          {k: 1, dl: [{in: 2, fx: {trust: -7, tech: -4}, t: '風險在上線後浮現'}], learn: 'stakeholder', more: '把風險壓下去，上線當天任何小事故都會被放大成「你沒說」。',
            re: ['ceo|好！就照原定上線。你辛苦了。', 'sys|你的手心在冒汗，但表情很穩。']}),
        o('dev', '請王總自己決定要不要上線', '決定權交了出去，責任也一起交了。', {vel: 2, trust: -4, exec: -3, clar: -2},
          {k: 0, learn: 'ownership', more: 'PM 的責任是把選項與風險整理好，交給決策者，而不是把判斷丟回去。「你決定」會讓人覺得你沒有觀點。',
            re: ['ceo|你沒有意見？那我來決定。', 'sys|會議結束時，你發現自己什麼都沒決定。']}),
        mo('ceo', {rel: {ceo: 60}, bond: {ceo: 2}, st: {clar: 55}}, '王總沒對你說過他真正怕什麼。這一刻你只能猜。',
          'align', '帶日期不動、範圍分兩批的方案，連同對外說法給王總', '他在你的方案裡，看到了能對外講的版本。', {trust: 4, clar: 4, exec: 3, 'r:ceo': 8},
          {flag: 'plan', learn: 'launch-plan', more: '決策者怕的不是壞消息，是沒有路。日期不動、範圍切兩批，再附上對外說法，他就能替你扛。前提是你早就聽過他怕什麼。',
            re: ['ceo|日期守住，範圍分兩批。對外這樣說，我來講。', 'eng|有退路，我才睡得著。']}),
        mo('grow', {rel: {grow: 55, data: 55}}, '你只跟其中一邊走得近。另一邊不想替你調和。',
          'align', '請小狐與小蓋合出一份 Canary 驗證計畫，兩邊用同一套口徑', '兩個人坐下來，把數字對成同一個版本。', {clar: 6, tech: 3, trust: 3, 'r:grow': 6, 'r:data': 6},
          {flag: 'plan', learn: 'beta-rollout', more: 'Canary 加上同一套口徑，讓「能不能上」變成可以驗證的事，而不是誰的意見。前提是兩邊都願意替你坐下來。',
            re: ['grow|我們先放一成用戶，看這三個指標。', 'data|口徑我跟小狐對好了，數字不會再打架。']})
      ]}
  ];

  /* 故事結局文案：判定在引擎（storyJudge），這裡只管 id → 文字。
     id：lost 被接管／shadow 阿哲的影子／debt 舊帳翻開／harmony 天時地利人和／allies 眾志成城／solo 孤勇上線／close 驚險過關 */
  /* 結局對應的知識（主概念、副概念），對照表見 docs/KB-R3-MAP.md */
  const LEARN = {lost: ['exec-comms', 'ownership'], shadow: ['burnout', 'saying-no'], debt: ['expectation-mgmt', 'tech-debt'], harmony: ['trust-bank', 'stakeholder'], allies: ['stakeholder', 'dependency-mgmt'], solo: ['influence-without-authority', 'trust-bank'], close: ['tradeoffs', 'expectation-mgmt']};
  /* 轉折點：結局頁最後一行，說「因為你在第幾幕做了什麼」。J.k＝四幕結果（0／1／2），J.won＝贏到人物時刻的人 */
  const NM = {ceo: '王總', sales: '陳副總', eng: '林主管', design: '小鵝', data: '小蓋', grow: '小狐'}, CN = ['零', '一', '二', '三', '四'];
  const ACT = ['第一幕', '第二幕', '第三幕', '第四幕'];
  const DID = [['蒙眼開工', '只問了日期', '先摸清家底'], ['否認有紀錄', '口頭先答應', '把暗諾寫進清單'], ['沿用舊數字', '把壞消息吞下', '帶真數字找王總'], ['把決定丟回去', '決定交給王總', '有人替你說話']];
  const turnOf = (id, J, S) => {
    const K = (J && J.k) || null, won = (J && J.won) || []; if (!K) return null;
    const d = i => ACT[i] + DID[i][K[i]], low = K.findIndex(x => x === 0), top = K.findIndex(x => x === 2);
    return {
      lost: S.crisis ? '轉折：撐不到上線日，主導權在中途就交了出去。' : '轉折：' + d(3) + '，主導權從這裡換了手。',
      shadow: '轉折：' + d(2) + '，人也跟著被耗盡。',
      debt: '轉折：' + d(1) + '，' + ACT[2] + DID[2][K[2]] + '。',
      harmony: '轉折：' + d(0) + '，' + d(3) + '。',
      allies: '轉折：' + won.map(x => NM[x]).slice(0, 3).join('、') + '站在你這邊；' + (low >= 0 ? d(low) + '，帳還在。' : '清單上還有事。'),
      solo: '轉折：' + (top >= 0 ? d(top) : '事情你做對了') + '，但站在你旁邊的只有' + CN[Math.min(4, won.length)] + '位。',
      close: '轉折：' + (top >= 0 ? d(top) + '是最接近的一刻。' : '每一幕你都做了一點，沒有一幕做到底。')
    }[id];
  };
  const storyEnd = (S, J) => {
    const p = P(S), aud = AUD[S.run.stage], k = p.keep;
    const id = (J && J.id) || (S.crisis ? 'lost' : 'close');
    const L = {
      lost: {name: '被接管', lines: [
        'sys|' + (S.crisis ? '你沒撐到上線日。專案交給了別人。' : '上線日到了，但決定不是你下的。'),
        'ceo|我自己做了決定。' + aud + '那邊，我來交代。',
        k + '|你沒給我答案，我只好自己處理。',
        'sys|你還在這個專案裡，但已經不是主導的人。']},
      shadow: {name: '阿哲的影子', lines: [
        'sys|上線順利。你一個人把壞消息吞下來，走得很安靜。',
        'ceo|你撐到了。只是你看起來，比阿哲走之前還累。',
        'eng|你什麼都自己扛。下次，讓我們一起扛。',
        'zhe|兄弟，我懂這種累。下一個，別學我。']},
      debt: {name: '舊帳翻開', lines: [
        'sys|上線後第一週，舊的說法一條條被追問。',
        k + '|' + ({tob: '客戶 IT 問起報表，我答不出來。', toc: '用戶到處在問分享獎勵。我沒話講。', plat: '夥伴問舊版 SDK 的日期。我們沒有答案。'})[S.run.prod],
        'ceo|' + aud + '問我：這些是誰說的？我需要答案。',
        'zhe|兄弟，那些帳，我留的，你也沒還。']},
      harmony: {name: '天時地利人和', lines: [
        'sys|對的時間、撐得住的局面，還有站在你這邊的人。',
        'ceo|我跟' + aud + '說了實話，也給了方案。沒人意外。',
        k + '|' + ({tob: 'SSO 與稽核報表，客戶同意分兩批。', toc: '「分享拿獎勵」改成二期，素材換好了。', plat: '舊版 SDK 相容層排進下個月，夥伴同意。'})[S.run.prod],
        'zhe|聽說你全做到了。比我厲害，兄弟。']},
      allies: {name: '眾志成城', lines: [
        'sys|上線那天，每個人都替你說了一句話。',
        'ceo|大家都挺你，這很難得。',
        k + '|' + ({tob: '客戶那邊我來收尾。報表你放心。', toc: '素材我補。分享獎勵下個月上。', plat: '相容層我來排。夥伴那邊我談。'})[S.run.prod],
        'sys|只是有一件事，還躺在清單裡，沒人處理。']},
      solo: {name: '孤勇上線', lines: [
        'sys|事情你都查清楚了，上線也很穩。',
        'ceo|你把風險講完了。只是會議上，我沒看到誰站在你旁邊。',
        'data|你自己重算過。其實，叫我一起算更快。',
        'sys|下一季，記得先把人帶進來。']},
      close: {name: '驚險過關', lines: [
        'sys|上線了。每個人都留了一點保留。',
        'ceo|撐過去了。下一季，我要看到你更主動。',
        k + '|' + ({tob: '客戶還有些意見，我再補。', toc: '用戶回饋不少，我來整理。', plat: '夥伴有些問題，下個月談。'})[S.run.prod],
        'sys|你過關了，但下一季，這些都要重新談。']}
    }[id];
    const tp = turnOf(id, J, S), lines = tp ? L.lines.concat('sys|' + tp) : L.lines;
    return {id, name: L.name, lines, learn: LEARN[id]};
  };

  /* gap：人物時刻選項的條件不成立時，UI 接在插播訊息最後的一行（沒有數字，只讓人感覺到少了誰） */
  const GAP = {
    'st-1:data': 'data|有幾處數字怪怪的…我先確認，之後再說。',
    'st-1:design': 'sys|小鵝只回了一個表情符號，沒有多說。',
    'st-2:sales': 'sales|所以呢？你的答案是？',
    'st-2:grow': 'grow|所以呢？能不能做，你給我個答案。',
    'st-2:eng': 'eng|所以呢？要排還是不排，你說。',
    'st-3:eng': 'eng|我的人說了算，我不替誰背書。',
    'st-3:sales': 'sales|我去講吧，你別出面。',
    'st-4:ceo': 'ceo|我只要一個答案：準時，還是不準時？',
    'st-4:grow': 'sys|小狐與小蓋各丟了一份數字，沒人要先讓步。'
  };
  story.forEach(c => c.opts.forEach(x => { if (x.who) x.gap = GAP[c.id + ':' + x.who] }));
  window.TXT.story = story;
  window.TXT.storyEnd = storyEnd;
})();
