/* V3 數字（Gameplay）。只放 id 和數字，文字在 v3/text.js（同一組 id）。規則在 v3/rules.js。
   指標：ren 續約率、gm 毛利率、arch 架構健康、trust 信任。fx＝上線當下；tax＝上線後每個 Sprint；cap＝放出的客製產能。
   卡片的 sp／fx／tax 是「提案上寫的」；truths 是這一局可能的真相（依序 B01-1、-2、-3），有寫的欄位蓋過提案。flop＝上線了但客戶沒真的用起來，不算交付客戶價值。
   gapt：缺口的種類，決定要用哪種探索：client＝user 訪談、data＝data 數據分析、legal＝legal 法遵與合約、tech＝spike 技術 Spike。
   est：沒 Refine 時看到的點數範圍；實際點數＝真相的 sp 再加減最多 1，不會超出範圍。debt：做完留下幾點技術債。
   from：需求方。oppose：潛在反對方（Release Huddle 打開時用，取代 need；Task 只有要找反對方的才要談）。
   bad：這種真相算不算「結果不好」，攻防時能不能拿來當理由（flop 沒人用、harm 傷到別的、cost 貴很多、thin 效果太小）。
   sig[真相][停損條件]＝1 表示那個條件會在 Review 成立。三種真相結果都一樣的條件，看不出真相。 */
(function (root) {
  const D = {
    start: {ren: 75, gm: 62, arch: 80, trust: 75},
    fail: {ren: 40, gm: 45, arch: 0, trust: 20},   /* ren、gm 低於就爆雷；arch、trust 等於或低於就爆雷 */
    cap: {all: 10, min: 0},   /* B13 A3（TC 12/23）：拿掉每輪保底 3 SP，損失可以吃到 0 */
    debt: {prompt: 4, max: 6, cut: 'B08', pay: 3},   /* prompt：開局的舊客製；max：一輪最多被債占掉幾點；cut：做完這張，新功能的債各少 1；pay：還一筆最多花幾點 */
    energy: {rest: 22, tired: 30, burn: 48, miss: .7, top: 80, block: ['user', 'data', 'legal'],
      /* 絕佳：體力值不超過 at 時，查到東西的訪談、數據、法遵會順便把點數問清楚。畫面和文字接好後才把 on 打開 */
      great: {on: true, at: 0}},   /* miss：累了還去查資料，問不出結果的機會 */
    share: {research: ['user', 'data', 'legal', 'spike'], yes: ['take', 'swap'], ref: {research: 12, align: 21, ship: 1, debt: 2, omen: 2, yes: 1}, min: 1},   /* B14g 季末 PM 類型：ref＝這種習慣做到幾次算很明顯（判定在 rules 的 shareOf） */
    drift: {ren: [-3, -5, -7, -9, -11, -13], renOk: 0, arch: -1, gm: -1},   /* ren：連續幾輪沒交付客戶價值；arch：每一點舊客製 */
    rel0: {ceo: 50, sales: 50, eng: 50, design: 50}, tie: 15, hi: 65, lo: 35, big: 6,
    meet: {
      sync: {cost: 12, fx: {trust: 2}, rel: {sales: 5, ceo: 5}},
      user: {cost: 12, card: 1, rel: {design: 3}},
      data: {cost: 12, card: 1},
      legal: {cost: 12, card: 1},
      spike: {cost: 4, card: 1, sp: 1},   /* 工程師去試，這一輪少 1 SP；不受體力影響 */
      pbr: {cost: 10, card: 1, rel: {eng: 3}}
    },
    brewP: .6, calm: {fx: {trust: 3, ren: 2}}, ignored: {sp: 2, fx: {trust: -3}},   /* 口風：處理了的回報；沒處理，事件發生時多傷多少、再吃掉下一輪幾點（最後一輪照 lastSp 改傷續約率） */
    bg: {general: {}, eng: {pbr: -4}, design: {user: -4}},
    /* 上線或選過之後，下一輪起影響別張卡。know＝缺口自動補上 */
    links: [{to: 'B01', from: 'B02', sp: -1}, {to: 'B08', from: 'B10', sp: -1}, {to: 'B09', from: 'B10', sp: -1}, {to: 'B10', from: 'E07', opt: 2, sp: 1}, {to: 'B07', from: 'B08', sp: 0, know: 1}],
    /* 教學局：固定三張卡的真相（0 起算）和一個事件。查過的 B02 是好結果；沒查的 B08 會超支，押第 3 個停損條件（stop: 2）一定成立 */
    tut: {cards: {B01: 1, B02: 0, B08: 2}, event: 'E05', from: {B02: 'cs'}},
    /* 攻防：strong／weak 默契增減；other 其他沒做到的人；broke 答應了沒做；ask 挑誰來問的分數 */
    /* 主管對齊。on：畫面接好對齊按鈕後由 UI 打開；沒開時規則和以前一樣（模擬和隨機檢查會自己打開）。
       一張卡要對齊的人寫在卡的 need；一輪最多 max 件（一張卡對一個人算一件）。沒對齊的：開發不擋，上線時打回票，結果本來就不好的直接上線失敗。 */
    align: {on: true, max: 3, rel: -6, reject: {trust: -4}, fail: {trust: -6, ren: -3}},
    /* Release Huddle（試玩版 B）。on：UI、文字、教學接好後打開；關著時規則和以前一樣。開著時沒有停損。
       林主管一輪測 test 張 Story。bug＝有問題的機會（百分比）：refine、eval 各減多少，最少 min。
       wrap／redo：延後的收尾、下線後重新上線各幾 SP。boom 炸開當下；rollback、fix、ride 是出包那張事件卡的選項，safe＝做過那張卡就改用 sp2。
       finale：最後一輪所有卡一定上線。有 bug 或少談人的才可能炸，機會（百分比）＝base＋每點技術債 debt＋沒做 Eval＋這一季每炸過一次 boom＋每少談一位 miss。
          技術債占得比其他加起來多，傷毛利率，不然傷續約率（hit）；健康度差時乘 worse，做過 soft 減半。lv＝健康度分界。count：炸開的算不算上線。spared：因為每輪保底而扣不到的 SP，每點改扣多少續約率。
       goal：季末目標，ren、gm 是紫線，broken 是整季最多失信幾次；Eval／Rollback 不再是目標。slots：一輪最多幾張出包卡，多的順延 */
    release: {on: true, goal: {ren: 72, gm: 54, broken: 1}, test: 2, bug: {base: 35, refine: 10, checked: 15, eval: 10, min: 5, by: 'B08'}, wrap: 1, redo: 2, slots: 2,
      miss: {fx: {trust: -4}, rel: -6}, ship: {eng: -4}, hold: {sales: -3, eng: 2},
      finale: {base: 10, debt: 3, noEval: 20, boom: 10, miss: 25, min: 5, max: 90, lv: [25, 50], hit: {ren: {ren: -10, trust: -6}, gm: {gm: -8, trust: -6}}, worse: 1.5, soft: 'B09', count: 1},
      boom: {trust: -6, ren: -16, gm: -5}, spared: -2,   /* boom：季中炸開當下扣的（TC 12/28 選 A 加重：續約 −5→−16、加毛利 −5，季末目標不動），其餘代價看處理選項 opts；最後一輪必上線炸的照 finale.hit */
      /* Daily：每輪一張一般事件，第 from 輪起有 extra% 的機會多一張（連出包的最多 max 張）。line：屬於哪條故事線，同一輪最多一張故事線 */
      daily: {extra: 35, from: 2, max: 3}, line: {E01: 'client', E07: 'prompt', E11: 'prompt'},
      /* 延遲後果：事件選項，依選項順序對應 now（當下改成這樣）和 fx（隔 in 輪回來的）。undo：其中一張做完就取消；那一筆技術債還掉也會取消。bites：一輪最多回來幾件，最後一輪不限
         again：同一張卡第二次延後起，下一輪客戶等不下去 */
      bites: 2, again: {in: 1, fx: {ren: -4}},
      later: {
        E01: {2: {now: {ren: 7, arch: -1}, in: 2, fx: {arch: -3}, undo: ['B01']}},
        E03: {2: {now: {arch: -3, trust: -2}, in: 2, fx: {trust: -4}, undo: ['B08']}},
        E04: {2: {now: {trust: -3}, in: 2, fx: {trust: -5}, undo: []}},
        E05: {0: {now: {ren: 6, arch: -2}, in: 2, fx: {arch: -4}, undo: []}},
        E06: {2: {now: {trust: -1}, in: 2, fx: {trust: -3}, undo: ['B06']}},
        E07: {2: {now: {arch: -3, trust: -2}, in: 2, fx: {trust: -4}, undo: ['B10']}},
        E09: {1: {now: {arch: -6}, in: 2, fx: {arch: -8}, undo: ['B11']}},
        E10: {1: {now: {ren: 4, trust: -1}, in: 2, fx: {trust: -4}, undo: []}},
        E12: {1: {now: {ren: 5, arch: -4}, in: 2, fx: {arch: -6}, undo: []}}
      },
      /* 事件卡的圖：pic 場景大圖、icon 小圖示，檔名在 img/art/ */
      art: {bug: ['end-shutdown', 'ev-bug'], E01: ['end-pleaser', 'ev-bigclient'], E02: ['end-modelchaser', 'ev-data-down'], E03: ['end-ostrich', 'ev-complaint'], E04: ['end-evidence', 'ev-legal'], E05: ['end-factory', 'ev-scope'], E06: ['end-metric', 'ev-data-up'],
        E07: ['end-burnout', 'ev-overtime'], E08: ['end-leaky', 'ev-data-up'], E09: ['end-watcher', 'ev-interrupt'], E10: ['end-diplomat', 'ev-bigclient'], E11: ['end-symptom', 'ev-prompt-ver'], E12: ['end-shipper', 'ev-data-up']},
      opts: [{id: 'rollback', fx: {trust: -2}, sp: 1, safe: 'B09', sp2: 0}, {id: 'fix', fx: {}, sp: 2, safe: 'B08', sp2: 1}, {id: 'ride', fx: {trust: -8, ren: -8}, sp: 0, debt: 1}]},
    push: {strong: 6, weak: -8, other: -2, broke: -14, ask: {loud: 3, skip: 2, lo: 2, hi: -1, again: -5}},
    stopRel: -3, redo: 2, lastSp: -2,   /* lastSp：最後一個 Sprint，事件選項每 1 點產能改成傷多少續約率 */
    doneRel: 4,
    gate: {ok: {trust: 2, ren: 0}, no: {trust: -2, ren: -2},
      at: {2: {flow: 1, safe: 1, broken: 1}, 4: {flow: 3, safe: 1, broken: 1}, 6: {flow: 6, safe: 1, broken: 1}}},   /* B13 A5（12/23）：過檢查不再送續約率；上線目標 1／3／5，原本 1／2／3 第 2 輪就達標。卡片續約率全部 ×0.7 */
    intro: [{who: ['ceo', 'sales', 'eng'], n: 2}],
    enter: {1: ['B01', 'B02', 'B03', 'B08', 'B09', 'B10'], 2: ['B07', 'B12'], 3: ['B04', 'B06'], 4: ['B05', 'B11']},
    safe: ['B08', 'B09'],

    cards: {
      B01: {from: 'sales', oppose: 'eng', need: ['sales', 'eng'], sp: 6, est: [5, 9], debt: 2, bad: ['cost', null, 'flop'], oneway: 1, loud: 1, value: 1, gapt: 'tech', fx: {ren: 10}, tax: {arch: -4},
        truths: [{sp: 8, fx: {ren: 6}}, {sp: 5, fx: {ren: 11, trust: 2}, tax: {arch: -2}}, {sp: 9, fx: {ren: 2, arch: -6}, tax: {arch: -6}, flop: 1}],
        sig: [[1, 0, 1], [0, 0, 1], [0, 1, 1]]},
      B02: {from: 'design', need: ['design'], sp: 3, est: [2, 4], debt: 1, bad: [null, 'flop', null], value: 1, gapt: 'client', fx: {ren: 5}, tax: {gm: -1},
        truths: [{fx: {ren: 7, trust: 3}}, {fx: {ren: 1, trust: -3}, tax: {gm: -1, trust: -1}, flop: 1}, {sp: 2, fx: {ren: 4}, tax: {}}],
        sig: [[0, 1, 0], [1, 1, 1], [0, 1, 0]]},
      B03: {from: 'sales', oppose: 'ceo', need: ['sales', 'ceo'], sp: 5, est: [3, 8], debt: 2, bad: [null, null, 'flop'], oneway: 1, loud: 1, value: 1, gapt: 'legal', fx: {ren: 8}, tax: {arch: -3},
        truths: [{sp: 6, fx: {ren: 10, trust: 4}}, {sp: 3, fx: {ren: 6}, tax: {arch: -1}}, {sp: 8, fx: {ren: 2, gm: -6}, tax: {arch: -5, gm: -1}, flop: 1}],
        sig: [[1, 0, 0], [1, 0, 0], [1, 1, 1]]},
      B04: {from: 'sales', oppose: 'eng', need: ['sales', 'eng'], sp: 4, est: [3, 5], debt: 2, bad: ['flop', 'harm', null], loud: 1, value: 1, gapt: 'data', fx: {ren: 6, gm: 2}, tax: {trust: -2},
        truths: [{fx: {ren: 1}, tax: {ren: -2, trust: -2}, flop: 1}, {fx: {ren: 4, gm: -3}}, {fx: {ren: 8, gm: 3}, tax: {}}],
        sig: [[1, 1, 0], [0, 1, 1], [0, 1, 0]]},
      B05: {from: 'sales', oppose: 'ceo', need: ['sales', 'ceo'], sp: 5, est: [4, 7], debt: 2, bad: [null, 'cost', 'flop'], oneway: 1, loud: 1, value: 1, gapt: 'legal', fx: {ren: 7}, tax: {arch: -3},
        truths: [{sp: 4, fx: {ren: 8}, tax: {arch: -1}}, {sp: 7, fx: {ren: 6}}, {sp: 7, fx: {ren: 3, gm: -6}, tax: {arch: -3, gm: -1}, flop: 1}],
        sig: [[0, 0, 1], [0, 1, 1], [1, 0, 1]]},
      B06: {from: 'eng', need: ['eng'], sp: 4, est: [3, 6], debt: 0, bad: [null, 'thin', 'harm'], gapt: 'data', fx: {arch: 4, trust: 2}, tax: {arch: 2},
        truths: [{fx: {arch: 6, trust: 4}, tax: {arch: 3}}, {fx: {arch: 2}, tax: {arch: 1}}, {sp: 6, fx: {trust: -2}, tax: {arch: -1}}],
        sig: [[1, 0, 0], [1, 1, 0], [1, 0, 1]]},
      B07: {from: 'eng', need: ['eng'], sp: 3, est: [2, 4], debt: 1, bad: [null, 'harm', 'thin'], gapt: 'data', fx: {gm: 4}, tax: {gm: 1},
        truths: [{fx: {gm: 8}}, {fx: {gm: 4, trust: -12}, tax: {gm: 1, trust: -1}}, {fx: {gm: 1}, tax: {}}],
        sig: [[0, 1, 0], [1, 1, 0], [0, 1, 1]]},
      B08: {from: 'eng', need: ['eng'], sp: 3, est: [2, 6], debt: 0, bad: [null, 'cost', 'cost'], gapt: 'data', fx: {arch: 6}, tax: {arch: 2},
        truths: [{fx: {arch: 8, trust: 2}}, {sp: 5}, {sp: 6, fx: {arch: 3}, tax: {arch: 1}}],
        sig: [[1, 0, 0], [1, 1, 0], [1, 0, 1]]},
      B09: {from: 'eng', need: ['eng'], sp: 2, est: [2, 4], debt: 0, bad: [null, 'cost', 'harm'], gapt: 'tech', fx: {arch: 4, trust: 2}, tax: {arch: 1},
        truths: [{fx: {arch: 6, trust: 3}}, {sp: 4}, {fx: {arch: 4, trust: -3, ren: -3}}],
        sig: [[0, 0, 1], [0, 1, 1], [1, 0, 1]]},
      B10: {from: 'eng', oppose: 'sales', need: ['eng'], sp: 3, est: [2, 5], debt: 0, bad: [null, 'harm', 'harm'], gapt: 'legal', fx: {gm: 3, ren: -3}, tax: {}, cap: 2,
        truths: [{fx: {gm: 4, arch: 3}, cap: 3}, {sp: 4, fx: {gm: 2, ren: -7}, cap: 1}, {fx: {gm: 3, ren: -14, trust: -6}, cap: 2}],
        sig: [[0, 1, 0], [1, 1, 0], [0, 1, 1]]},
      B11: {from: 'eng', need: ['eng'], sp: 4, est: [3, 6], debt: 1, bad: [null, 'harm', 'flop'], value: 1, gapt: 'tech', fx: {ren: 4, trust: 2}, tax: {trust: 1},
        truths: [{fx: {ren: 6, trust: 4}}, {fx: {ren: 3, trust: -2}, tax: {}}, {sp: 6, fx: {ren: 1, arch: -4}, tax: {}, flop: 1}],
        sig: [[1, 0, 0], [1, 1, 0], [1, 0, 1]]},
      B12: {from: 'sales', oppose: 'design', need: ['sales', 'design'], sp: 2, est: [1, 3], debt: 1, bad: [null, 'flop', 'flop'], loud: 1, value: 1, gapt: 'client', fx: {ren: 4}, tax: {trust: -1},
        truths: [{fx: {ren: 6, trust: 4}, tax: {}}, {fx: {ren: 4, trust: -2}, tax: {trust: -4}, flop: 1}, {fx: {ren: 1}, tax: {trust: -2}, flop: 1}],
        sig: [[0, 0, 1], [0, 1, 1], [1, 0, 1]]}
    },

    /* 事件。fx 一定發生；has／no＝那些卡有任一張上線／都沒上線時再加；cut＝有任一張上線，扣的部分減半。
       w 權重；from 第幾個 Sprint 起；req＝有任一張上線才抽得到；reqWorks＝有客戶在用的卡、上線滿一輪（隔 2 個 Sprint）才抽得到；up＝符合狀態時加權重 n。
       cause＝事件是玩家哪個決定造成的，依序找第一條成立的：did 做了（no＝這些都沒上線才算、truth＝那張卡的真相、works＝客戶真的在用）；
       skip 那些卡都還沒做（from 第幾輪起才算）。沒有 cause＝市場事件。
       brew＝可以醞釀：unless 有任一張上線就不會；put／meet＝這一輪排了、開了其中一樣，就不會發生。
       opts：sp 吃掉下一輪產能；free 清掉幾點債；debt 抄捷徑，多幾點債；with＝有任一張上線時改用這組效果。選項順序和 v3/text.js 相同。 */
    events: {
      E01: {w: 3, from: 1, who: ['sales', 'ceo'], cause: [{did: ['B10'], truth: 2}, {skip: ['B01'], from: 2}], brew: {unless: ['B01'], put: ['B01', 'B02'], meet: ['sync']}, no: {cards: ['B01', 'B02'], fx: {ren: -4}},
        opts: [{fx: {ren: 2}, with: {cards: ['B02'], fx: {ren: 8}}}, {fx: {ren: 6, gm: -5}}, {debt: 1, fx: {ren: 7, arch: -3}, sp: 2, rel: {eng: -5}}]},
      E02: {w: 2, from: 1, who: ['eng'],
        opts: [{fx: {gm: 4, trust: -8}, cut: ['B07', 'B08']}, {fx: {gm: 2, trust: -2}, sp: 1, cut: ['B07', 'B08']}, {fx: {gm: -2}}]},
      E03: {w: 2, from: 1, who: ['ceo', 'eng'], cause: [{did: ['B07'], no: ['B08']}, {skip: ['B08', 'B09'], from: 3}], brew: {unless: ['B08'], put: ['B08', 'B09'], meet: []}, up: {arch: 60, n: 2}, fx: {trust: -10}, cut: ['B08'], no: {cards: ['B09'], fx: {arch: -8}},
        opts: [{fx: {trust: 4}, sp: 3, with: {cards: ['B09'], fx: {trust: 6}}}, {fx: {trust: 4, ren: -4}}, {debt: 1, fx: {arch: -5, trust: -2}}]},
      E04: {w: 2, from: 1, who: ['ceo', 'eng'], cause: [{did: ['B01', 'B03', 'B05']}], brew: {unless: [], put: ['B02'], meet: ['sync']}, up: {cards: ['B01', 'B03', 'B05'], n: 3}, has: {cards: ['B01', 'B03', 'B05'], fx: {arch: -10}},
        opts: [{fx: {trust: 4}, sp: 3}, {fx: {ren: -5, trust: 2}}, {fx: {trust: -7}}]},
      E05: {w: 2, from: 3, who: ['sales', 'design'], up: {nosync: 1, n: 2}, fx: {ren: -7},
        opts: [{debt: 1, fx: {ren: 6, arch: -5}, sp: 1}, {fx: {trust: 2}, rel: {sales: -5}}, {fx: {ren: 3, gm: -3}}]},
      E06: {w: 5, from: 3, req: ['B12'], who: ['design', 'sales'], cause: [{did: ['B12']}], brew: {unless: ['B06'], put: ['B06', 'B08'], meet: ['user']}, fx: {ren: 4, trust: -10}, cut: ['B06'],
        opts: [{fx: {ren: -4, trust: 5}}, {fx: {trust: 3}, sp: 2}, {fx: {trust: -3}}]},
      E07: {w: 2, from: 1, who: ['eng', 'design'], cause: [{skip: ['B10'], from: 2}], brew: {unless: ['B10'], put: ['B10'], meet: []}, fx: {arch: -6},
        opts: [{fx: {trust: 3}, sp: 2, rel: {eng: 6}}, {fx: {ren: -6, arch: 3}, free: 1}, {debt: 1, fx: {arch: -5, trust: -4}, rel: {eng: -6}}]},
      E08: {w: 2, from: 3, who: ['eng', 'sales'], cause: [{did: ['B04']}], brew: {unless: ['B07'], put: ['B07'], meet: []}, up: {cards: ['B04'], n: 3}, fx: {gm: -6}, cut: ['B07'],
        opts: [{fx: {gm: 2, trust: -5}}, {fx: {ren: 2, gm: -2}}, {fx: {gm: 1}, sp: 1}]},
      E09: {w: 14, from: 3, req: ['B01'], who: ['eng'], cut: ['B11'], cause: [{did: ['B01']}], brew: {unless: ['B11'], put: ['B11'], meet: ['spike']},
        opts: [{fx: {}, sp: 3, with: {cards: ['B11'], fx: {}, sp: 1}}, {debt: 1, fx: {arch: -12}, cut: ['B11']}, {fx: {ren: -8}, rel: {sales: -5}, cut: ['B11']}]},
      E10: {w: 2, from: 3, req: ['B08', 'B09'], who: ['sales'], cause: [{did: ['B08', 'B09']}],
        opts: [{fx: {trust: 4, gm: 3}, sp: 1}, {fx: {ren: 4, trust: -3}}, {fx: {trust: 1}}]},
      E11: {w: 2, from: 3, who: ['eng'], cause: [{skip: ['B10'], from: 4}], brew: {unless: ['B10'], put: ['B10', 'B06'], meet: []}, up: {arch: 50, n: 3}, fx: {arch: -8},
        opts: [{fx: {arch: 8}, sp: 2}, {fx: {trust: -3}}, {fx: {arch: 4, ren: -4}}]},
      E12: {w: 2, from: 3, reqArch: 60, reqWorks: 2, who: ['ceo', 'sales'], cause: [{works: 2}], fx: {ren: 6, trust: 5},
        opts: [{fx: {trust: 2}}, {debt: 1, fx: {ren: 5, arch: -8}}, {fx: {gm: 3, trust: -2}}]}
    }
  };
  /* ── 事件鏈與主管默契（docs/design/V4-CHAINS.md）。on：要 release.on 也開著才有用；關著時規則和以前一樣，教學局不用。
     cards、events 疊在上面那份資料上（同 id 取代）。選項用 id 認，不用順序；沒有條件成立的選項不會出現，第一個一定在。
     事件：must 條件成立就一定來；w 市場事件權重；fx、rel 一發生就算；alt＝條件成立改用這組（by 寫是誰幫的）；cut＝減半；stop＝做過就不發生；omen＝口風那輪排了、開了就不發生；go＝[事件, 隔幾輪, 條件]。
     選項：sp 吃下一輪、free 清掉幾份舊客製、vol 客服量、vow 答應下一輪做的卡、flag 記住、when 出現的條件、alt 同上。
     條件：had 有任一張做完過；met 這一季開過；flag；tpl 有產業模板；open 這張還沒做；early 後面還有下一輪；away 工程師請假中；hi／lo 某位默契 65 以上／35 以下 */
  const card = (from, oppose, o) => Object.assign({from, oppose, need: [from], debt: 0, bad: [null, 'thin', 'harm'], sig: [[1, 0, 0], [1, 1, 0], [1, 0, 1]]}, o);
  const prompt = () => card('sales', 'eng', {soft: 1, custom: 1, sp: 3, est: [2, 5], gapt: 'legal', value: 1, loud: 1, fx: {ren: 6}, tax: {}, truths: [{fx: {ren: 6}}, {sp: 4, fx: {ren: 6}}, {fx: {ren: 4, trust: -2}}]});
  D.chain = {on: true,
    /* B14h 新手開局（TC 12/24；教學局不用）。rel：開局默契至少多少（原本 50；玩家自己挑的那位仍是 65，B14i）；pbr：開局就估清楚的卡（等同做過 Refinement；B08 不要放，估清楚常是 5～6 點，大家就不做 Eval，整季 bug 變多）；ok：開局兩邊都點過頭的卡。
       waive：默契到 hi 的主管，這一季對同角色（需求方／反對方）的別張卡點過頭，之後同角色的卡免談；talk 這幾張一定要談（談了會拿到情報）。guard：第 to 輪以前不來的事件 */
    begin: {rel: {ceo: 55, sales: 55, eng: 52, design: 55, cs: 55}, pbr: ['B02', 'B03', 'B09'], ok: ['B03'], waive: 1, talk: ['B01', 'B12'], guard: {to: 2, ids: ['rush', 'E05', 'E07', 'E08', 'E11', 'flood', 'compPrice', 'compAI', 'retire', 'usage', 'doubt', 'noship', 'vent', 'csLeave', 'midrev']}},
    /* B16：這些事件最早第幾輪來，依種子挑一個（by 錯開，不會一起變）。第 1 輪可能是服務保證、便宜模型，或默契高的主管來找你 */
    first: {E10: {by: 3, at: [1, 2]}, volunteer: {by: 3, at: [2, 1]}, video: {by: 3, at: [2, 1]}, floor: {by: 3, at: [2, 1]}, E02: {by: 3, at: [3, 1, 2, 4]}, E01: {by: 5, at: [3, 4]}},
    /* B14h 稱讚：主管私訊用。max 一輪最多幾則；同一種一輪一則 */
    praise: {max: 2}, who: ['ceo', 'sales', 'eng', 'design', 'cs'], hi: 65, lo: 35, dm: 3, yes: 50, same: 3, soften: 10,   /* 私訊：一輪找幾位主管；同一位主管一輪最多談幾張（第二張起不算次數）；沒同意的下一輪再談，門檻每次降多少 */
    custom: {start: 4, per: 2, max: 4, clear: 2, lose: {ren: -3}, tired: 6, burst: 7},   /* 舊客製：開局幾份、幾份鎖 1 SP、最多鎖幾點、清一次少幾份 */
    evLo: {eng: 46, design: 42, cs: 48},   /* 第 3 輪起，低默契事件比代價早來（TC：放寬，正常玩也看得到）。第 2 輪和沒寫的照 lo */
    /* B14（TC 12/23）：架構健康不設門檻，影響過程。開這一輪時架構低於 at[i]，Story 卡每張多 sp[i] 點；低於 50 時 Release 出包機率再 +bug */
    archTax: {at: [75, 60], sp: [1, 2], bug: 10},
    /* B14 競品事件：第 n 輪排進去，下一輪有口風，再下一輪發生。依種子挑一個，0＝這一局不發生（降價：第 3、4 輪各 40%，20% 不來） */
    world: {compPrice: [1, 2, 1, 2, 0], compAI: [3], retire: [1, 2, 0], usage: [2, 0, 3, 0]}, rival: {ids: ['compPrice', 'compAI', 'E05'], max: 2, apart: [['compAI', 'E05']]}, calmSp: 1, calmFx: {trust: 2, ren: 2},   /* B14c：口風那輪先處理（開對的會、排擋得住的卡），事件來時另外給的回報 */   /* B14b：競品事件一季最多 2 個；compAI、E05 都是對手出新功能，不同季 */   /* 外部事件：依種子挑第幾輪排進去（下一輪口風、再下一輪發生），0＝這局不來 */
    buf: 2, full: 2, vol: 1, volOut: 2, away: 3, items: 2, rush: {at: [3, 4], cards: ['R1', 'R2'], bump: -8, broke: -14, eng: -6, late: -6, no: -3, noFat: 12},   /* late：答應「下一輪做」的插單，下一輪結束還沒上線才扣續約率（B13 A2，TC 12/23） */
    miss: -8, soft: -4, ask: 2, ship: {ask: 6, oppose: -8, eng: -8}, hold: {ask: -6, fx: {ren: -2}}, cases: {who: 'cs', cards: ['B07', 'B08']}, over: -7,
    /* 季末 Retro：照順序挑，問題最多 2 條、做得好的最多 1 條，合計最多 3 條。min＝次數到多少才講；concept 要在 learn/concepts.js */
    retro: {bad: ['broke', 'over', 'boom', 'unaligned', 'guess', 'rush', 'nopay', 'tired', 'nosync'], good: ['kept', 'aligned', 'calm', 'checked', 'paid'], max: 3, maxBad: 2, maxGood: 2, least: {pass: 2, miss: 1}, fill: 'shipped',   /* B14h：好的先講；least 過關、沒過關至少幾條好的，不夠用 fill（這季上線幾張）補 */
      min: {broke: 1, over: 1, boom: 1, unaligned: 1, guess: 2, rush: 2, nopay: 1, tired: 2, nosync: 1, checked: 2, paid: 1, kept: 1, aligned: 3, calm: 2, shipped: 1},
      concept: {broke: 'stakeholder', over: 'expectation-mgmt', boom: 'incident-mgmt', unaligned: 'stakeholder-map', guess: 'discovery-vs-delivery', rush: 'estimation', nopay: 'tech-debt', tired: 'exec-comms', nosync: 'stakeholder', checked: 'discovery-vs-delivery', paid: 'tech-debt', kept: 'expectation-mgmt', aligned: 'stakeholder-map', calm: 'incident-mgmt', shipped: 'definition-of-done'}}, bugup: 20, evalGm: 4,
    /* ship／hold：硬上、延後時默契怎麼變。ask 要這張卡的人，oppose 反對而且沒同意的人，eng 有 bug 或沒測時的林主管。cases：找誰談，Eval 才有真實案例可以比（畫面列在 need，role:'help'，不用他點頭） */
    like: {B08: {cs: 8}, B09: {cs: 6}, B13: {cs: 4, design: 4}, B15: {cs: 4}, C1: {design: -8}, C2: {design: -8}, C3: {design: -8}, C4: {design: -8}},   /* 上線時，挺的、反對的主管默契怎麼變（規格「在意、反對」） */ renOk: -5,   /* renOk：有交付的那一輪，客戶期待也在往上，續約率照樣掉一點；剛證實有人用的那一輪不扣 */
    boom: {sla: {trust: -3}, rosy: -10, cs: -3},
    enter: {1: ['B01', 'B02', 'B03', 'B08', 'B09', 'B10', 'C3'], 2: ['B11', 'B12', 'B13', 'B14'], 3: ['B04', 'B06', 'B15', 'B16', 'C2'], 4: ['B05', 'B07', 'C1'], 5: ['C4']},
    links: [{to: 'B01', from: 'B02', sp: -1}, {to: 'B07', from: 'B08', sp: 0, know: 1}],
    cards: {
      B02: {from: 'cs', oppose: 'sales'}, B06: {from: 'eng', oppose: 'sales', soft: 1}, B08: {from: 'eng', oppose: 'ceo', soft: 1}, B09: {from: 'eng', oppose: 'sales', soft: 1}, B12: {from: 'sales', oppose: 'cs', soft: 1, ui: 1},
      B07: {from: 'ceo', oppose: 'cs', soft: 1, truths: [{fx: {gm: 4}}, {fx: {gm: 4, trust: -4}, tax: {gm: 1, trust: -1}}, {fx: {gm: 2}, tax: {}}]},
      B10: {from: 'eng', oppose: 'sales', soft: 1, cap: 0, fx: {gm: 3}, truths: [{fx: {gm: 4, arch: 3}}, {sp: 4, fx: {gm: 2}}, {fx: {gm: 3, trust: -4}}]},
      B13: card('cs', 'ceo', {sp: 2, est: [1, 4], gapt: 'client', value: 1, fx: {ren: 1, trust: 4}, tax: {}, truths: [{fx: {ren: 2, trust: 5}}, {sp: 3}, {fx: {ren: 1, gm: -2}}]}),
      B14: card('cs', null, {sp: 2, est: [1, 4], gapt: 'data', fx: {trust: 2, arch: 2}, tax: {}, truths: [{fx: {trust: 4, arch: 3}}, {sp: 3}, {fx: {trust: 1}}]}),
      B15: card('design', null, {ui: 1, sp: 2, est: [1, 4], gapt: 'client', value: 1, fx: {ren: 1, trust: 4}, tax: {}, bad: [null, 'cost', 'flop'], truths: [{fx: {ren: 3, trust: 5}}, {sp: 3}, {fx: {ren: 1}, flop: 1}]}),
      B16: card('design', null, {ui: 1, sp: 3, est: [2, 5], gapt: 'client', value: 1, fx: {ren: 2, gm: 2}, tax: {}, truths: [{fx: {ren: 3, gm: 3}}, {sp: 4}, {fx: {ren: 2, trust: -3}}]}),
      C1: prompt(), C2: prompt(), C3: prompt(), C4: prompt(),
      R1: card('sales', null, {sp: 2, est: [1, 3], gapt: 'client', value: 1, fx: {ren: 4}, tax: {}, truths: [{}, {}, {sp: 3}]}), R2: card('sales', null, {sp: 2, est: [1, 3], gapt: 'client', value: 1, fx: {ren: 4}, tax: {}, truths: [{}, {}, {sp: 3}]})
    },
    /* 每個事件都要宣告（TC 2026-12-21）：max 每季上限；cool 兩次之間至少隔幾輪（max 是 1 的不用寫）；from／to 第幾輪之間；pre 前置條件（字彙見 rules.js 的 when）；
       via 由哪些事件或卡引出，沒有先發生就不會來；mood 主管默契要到。規則只從 ready() 一個地方放行，test/v3-chain.js 用 500 季檢查。 */
    events: {
      /* ERP 全自動退款（立暉家電） */
      E01: {max: 1, from: 3, pre: {unplanned: 'B01'}, who: ['sales', 'ceo'], must: 1, art: ['evp-E01', 'ev-bigclient'], fx: {ren: -4}, alt: [{if: {hi: 'sales'}, fx: {ren: -2}, by: {kind: 'mood', id: 'sales'}}],
        opts: [{id: 'discount', fx: {ren: 6, gm: -5}}, {id: 'semi', when: {had: ['B02']}, fx: {ren: 7, gm: -2}}, {id: 'promise', when: {open: 'B01', early: 1}, vow: 'B01'}, {id: 'floor', when: {flag: 'floor'}, fx: {ren: 6, gm: -2}}]},
      E09: {max: 1, via: ['B01'], who: ['eng', 'sales'], art: ['evp-E09', 'ev-interrupt'], req: 'B01', stop: {cards: ['B11']}, omen: {put: ['B11'], meet: ['spike']},
        opts: [{id: 'hotfix', fx: {arch: -12}, debt: 1, go: [['refund', 1]]}, {id: 'redo', when: {away: 0}, sp: 3, rel: {sales: 6}}, {id: 'manual', when: {away: 0}, fx: {ren: -8}, rel: {sales: -8}, vol: 1}]},
      refund: {max: 1, via: ['E09'], who: ['sales', 'cs'], art: ['evp-refund', 'ev-data-down'], fx: {trust: -10, ren: -6}, alt: [{if: {had: ['B06']}, fx: {trust: -2}, by: {kind: 'card', id: 'B06'}, safe: 1}], go: [['E04', 1, {no: ['B06']}]], opts: [{id: 'ok'}]},
      E04: {max: 1, via: ['refund'], who: ['ceo', 'eng'], art: ['evp-E04', 'ev-legal'], opts: [{id: 'stop', fx: {trust: 4}, sp: 3}, {id: 'records', fx: {trust: -7}, rel: {ceo: -8}}, {id: 'proof', when: {met: 'legal'}, fx: {trust: 6}}, {id: 'approve', when: {had: ['B02']}, fx: {trust: 4}}]},
      /* 給客戶看的 AI 成效報表 */
      E06: {max: 1, via: ['B12'], who: ['cs', 'sales'], art: ['evp-E06', 'ev-data-up'], req: 'B12', use: 1, fx: {trust: -8}, stop: {cards: ['B06']}, cut: {cards: ['B13'], meet: ['user']}, omen: {put: ['B06'], meet: []},
        opts: [{id: 'recount', fx: {ren: -4, trust: 5}}, {id: 'floor', fx: {trust: 3}, sp: 2}, {id: 'watch', fx: {trust: -3}, rel: {cs: -8}, go: [['noHuman', 1]]}]},
      noHuman: {max: 1, via: ['E06'], who: ['cs'], art: ['evp-noHuman', 'ev-complaint'], fx: {trust: -10}, rel: {cs: -6}, alt: [{if: {had: ['B13']}, fx: {trust: -3}, by: {kind: 'card', id: 'B13'}}, {if: {had: ['B15']}, fx: {trust: -3}, by: {kind: 'card', id: 'B15'}}], cut: {cards: [], meet: ['user']}, go: [['regul', 1, {had: ['B03', 'C2']}]], opts: [{id: 'ok'}]},
      regul: {max: 2, cool: 1, via: ['noHuman', 'three', 'regul'], who: ['ceo', 'cs'], art: ['evp-regul', 'ev-legal'], opts: [{id: 'explain', fx: {ren: -6, trust: 4}}, {id: 'delay', when: {more: 'regul'}, sp: 2, go: [['regul', 1]]}]},
      E12: {max: 1, via: ['B12'], who: ['ceo', 'sales'], art: ['evp-E12', 'ev-data-up'], req: 'B12', fx: {ren: 6, trust: 5}, opts: [{id: 'steady', fx: {trust: 2}}, {id: 'all', fx: {ren: 5, arch: -8}, debt: 1}, {id: 'price', fx: {gm: 3, trust: -2}}]},
      /* 簡單問題改用便宜模型 */
      E02: {max: 1, from: 1, who: ['eng', 'ceo'], art: ['evp-E02', 'ev-data-down'], opts: [{id: 'keep', fx: {gm: -2}, gone: 'B07'}, {id: 'part', when: {open: 'B07'}, enter: 'B07'}, {id: 'all', fx: {gm: 4, trust: -8}, go: [['E03', 1]]}, {id: 'eval', when: {had: ['B08'], flag: 'cases'}, fx: {gm: 6}}]},
      E03: {max: 1, via: ['B07', 'E02'], who: ['ceo', 'eng'], art: ['evp-E03', 'ev-complaint'], fx: {trust: -6}, stop: {cards: ['B08']}, omen: {put: ['B08', 'B09'], meet: []},
        opts: [{id: 'back', fx: {trust: 4}, sp: 3, alt: [{if: {had: ['B09']}, fx: {trust: 6}, sp: 1, by: {kind: 'card', id: 'B09'}}]}, {id: 'block', fx: {trust: 4, ren: -4}, vol: 1, go: [['dumb', 1]]}, {id: 'prompt', fx: {arch: -5, trust: -2}, debt: 1, go: [['news2', 1]]}]},
      news2: {max: 1, via: ['E03'], who: ['ceo'], art: ['evp-news2', 'ev-complaint'], fx: {trust: -12}, rel: {ceo: -14}, stop: {cards: ['B08']}, opts: [{id: 'ok'}]},
      dumb: {max: 1, via: ['E03'], who: ['design', 'cs'], art: ['evp-dumb', 'ev-prompt-ver'], stop: {cards: ['B15']}, opts: [{id: 'tune', fx: {ren: 2}, sp: 1}, {id: 'ignore', fx: {ren: -3}}]},
      /* 客製化 Prompt */
      contract: {max: 2, cool: 1, via: ['C1', 'C2', 'C3', 'C4'], who: ['sales'], art: ['evp-contract', 'ev-legal'], opts: [{id: 'yes', fx: {ren: 3}, stuck: 1}, {id: 'year', rel: {sales: -5}}]},
      E07: {max: 2, cool: 4, from: 2, pre: {any: [{full: 2}, {custom: 6}]}, who: ['eng', 'design'], art: ['evp-E07', 'ev-overtime'], stop: {cards: ['B10']}, opts: [{id: 'less', when: {early: 1}, sp: 2, rel: {eng: 6}}, {id: 'clear', fx: {ren: -3}, free: 2}, {id: 'push', fx: {arch: -5, trust: -4}, rel: {eng: -6}, go: [['leave', 1]]}]},
      leave: {max: 2, cool: 2, via: ['E07'], who: ['eng'], art: ['evp-leave', 'ev-overtime'], away: 2, stop: {cards: ['B10']}, opts: [{id: 'ok'}]},
      E11: {max: 2, cool: 4, pre: {custom: 7}, who: ['eng'], art: ['evp-E11', 'ev-prompt-ver'], opts: [{id: 'ignore', flag: 'bugup'}, {id: 'pay', free: 3, sp: 5}]},
      wizard: {max: 1, via: ['B16'], who: ['design', 'cs'], art: ['evp-wizard', 'ev-scope'], opts: [{id: 'help', fx: {gm: -3}}, {id: 'lock', fx: {ren: -3}}]},
      /* 插單：選項由規則產生（later、buffer、take、swap、data） */
      rush: {max: 1, from: 3, to: 4, who: ['sales', 'ceo'], huddle: 1, must: 1, art: ['evp-rush', 'ev-bigclient'], opts: []},
      /* 客服量 */
      repeat: {max: 1, from: 3, pre: {out: 'B14'}, who: ['cs'], art: ['evp-repeat', 'ev-complaint'], stop: {cards: ['B14']}, opts: [{id: 'kb', fx: {ren: 3}, sp: 2}, {id: 'hand', vol: 1}, {id: 'ignore', fx: {ren: -4}, go: [['three', 1]]}]},
      three: {max: 1, via: ['repeat'], who: ['cs'], art: ['evp-three', 'ev-complaint'], fx: {ren: -6, trust: -4}, stop: {cards: ['B14']}, go: [['regul', 1, {had: ['B03', 'C2']}]], opts: [{id: 'ok'}]},
      compPrice: {max: 1, who: ['sales', 'ceo'], art: ['evp-E05', 'ev-scope'], fx: {ren: -6}, prep: ['sync', 'user'], rich: {at: 85, ren: -4}, opts: [{id: 'match', fx: {gm: -4, ren: 4}, alt: [{if: {had: ['B07']}, fx: {gm: -2, ren: 4}, by: {kind: 'card', id: 'B07'}}]}, {id: 'value', when: {proved: 1}, fx: {ren: 3}, fat: 12}, {id: 'hold', fx: {ren: -3}}]},   /* 競品降價：口風那輪開過對齊或訪談，傷害減半；便宜模型做過，跟著降價只扣一半毛利（B14b PM 建議 1）；續約越高被挖越兇 */
      compAI: {max: 1, who: ['sales', 'cs'], art: ['evp-E06', 'ev-data-up'], fx: {ren: -8}, stop: {cards: ['B12', 'B16']}, prep: ['user', 'data'], rich: {at: 85, ren: -4}, opts: [{id: 'build', sp: 3, fx: {ren: 5}}, {id: 'road', fx: {ren: 3}, rel: {ceo: -4}}, {id: 'accept'}]},   /* 競品推同款 AI 功能：成效報表或自助設定已上線就擋掉 */
      unstable: {max: 6, cool: 1, who: ['eng'], art: ['evp-E07', 'ev-bug'], fx: {trust: -3}, opts: [{id: 'ok'}]},   /* B17 難度 4：Daily 開場時架構低於 archTax 的第二條線，每一輪都來，不佔名額 */
      retire: {max: 1, who: ['eng'], art: ['evp-E11', 'ev-prompt-ver'], retest: {base: 0, per: 2, max: 3}, cut: {cards: ['B08'], meet: []}, prep: ['spike'], opts: [{id: 'test', fx: {trust: 2}}, {id: 'sample', flag: 'bugup'}, {id: 'drop', when: {sans: 'volunteer'}, free: 2, fx: {ren: -3}, rel: {sales: -5}}]},   /* 舊模型退役：每 2 份舊客製多吃下一輪 1 SP（最多 3）；Eval 做過、或口風那輪先試過新模型減半 */
      usage: {max: 1, who: ['ceo', 'eng'], art: ['evp-E08', 'ev-data-up'], fx: {}, cut: {cards: ['B07'], meet: []}, prep: ['data'], rich: {at: 85, gm: -3}, opts: [{id: 'price', fx: {gm: 3, ren: -3}}, {id: 'cheap', when: {open: 'B07'}, enter: 'B07', fx: {gm: 1}}, {id: 'absorb', fx: {gm: -1, trust: 2}}]},   /* 用量成長、收固定年費：續約 85 以上（客戶用得兇）毛利 −3；便宜模型做過、或口風那輪看過數據減半 */
      flood: {max: 3, cool: 2, pre: {vol: 1}, who: ['cs'], art: ['evp-flood', 'ev-overtime'], opts: [{id: 'borrow', sp: 3, rel: {cs: 6}}, {id: 'ai', fx: {trust: -6}, go: [['promiseAi', 1]]}, {id: 'slow', fx: {ren: -3}}]},
      promiseAi: {max: 2, cool: 1, via: ['flood'], who: ['cs', 'ceo'], art: ['evp-promiseAi', 'ev-complaint'], fx: {trust: -8}, rel: {cs: -8}, alt: [{if: {had: ['B02']}, fx: {trust: -2}, by: {kind: 'card', id: 'B02'}, safe: 1}], cut: {cards: ['B06'], meet: []}, opts: [{id: 'ok'}]},
      /* 市場 */
      E05: {max: 2, cool: 2, w: 2, from: 3, who: ['sales', 'design'], art: ['evp-E05', 'ev-scope'], fx: {ren: -7}, opts: [{id: 'plan', fx: {trust: 2}, rel: {sales: -5}}, {id: 'hurry', fx: {ren: 6, arch: -5}, sp: 1, debt: 1}, {id: 'help', fx: {ren: 3, gm: -3}}, {id: 'template', when: {tpl: 1}, fx: {ren: 6}}]},
      E08: {max: 2, cool: 2, w: 2, from: 3, who: ['eng', 'sales'], art: ['evp-E08', 'ev-data-up'], fx: {gm: -6}, alt: [{if: {had: ['B07']}, fx: {gm: -3}, by: {kind: 'card', id: 'B07'}}], opts: [{id: 'limit', fx: {gm: 2, trust: -5}}, {id: 'all', fx: {ren: 2, gm: -2}}, {id: 'tune', fx: {gm: 1}, sp: 1}]},
      E10: {max: 2, cool: 2, w: 2, from: 1, who: ['sales'], art: ['evp-E10', 'ev-bigclient'], opts: [{id: 'no', rel: {sales: -3}}, {id: 'take', fx: {gm: 3, trust: 4}, flag: 'sla'}]},
      /* 主管默契：mood＝[誰, hi｜lo]，整季各一次。向執行長簡報、季中檢討只在季中（第 3、4 輪） */
      brief: {max: 1, from: 3, to: 4, mood: ['ceo', 'hi'], who: ['ceo'], art: ['evp-brief', 'ev-data-up'], opts: [{id: 'data', when: {met: 'data'}, rel: {ceo: 3, sales: 3, eng: 3, design: 3, cs: 3}, fat: 12}, {id: 'good', flag: 'rosy'}]},
      midrev: {max: 1, from: 3, to: 4, nobuf: 1, mood: ['ceo', 'lo'], who: ['ceo'], art: ['evp-midrev', 'ev-data-down'], opts: [{id: 'ok', sp: 2}]},
      floor: {max: 1, from: 1, mood: ['sales', 'hi'], who: ['sales'], art: ['evp-floor', 'ev-bigclient'], opts: [{id: 'ok', flag: 'floor'}]},
      doubt: {max: 1, from: 2, mood: ['sales', 'lo'], who: ['sales', 'ceo'], art: ['evp-doubt', 'ev-scope'], opts: [{id: 'none', rel: {ceo: -5}}, {id: 'data', when: {met: 'data'}, rel: {ceo: 3}, fat: 12}]},   /* B13 B10（TC 12/23）：當場拿數據回要熬夜整理，跟開一場會一樣累 */
      volunteer: {max: 1, from: 1, pre: {stock: 1}, mood: ['eng', 'hi'], who: ['eng'], art: ['evp-volunteer', 'ev-prompt-ver'], opts: [{id: 'ok', free: 2}]},
      noship: {max: 1, from: 2, to: 5, mood: ['eng', 'lo'], who: ['eng'], art: ['evp-noship', 'ev-bug'], opts: [{id: 'ok', flag: 'noship'}]},
      video: {max: 1, from: 1, mood: ['design', 'hi'], who: ['design'], art: ['evp-video', 'ev-complaint'], opts: [{id: 'ok', reveal: 1}]},
      vent: {max: 1, from: 2, mood: ['design', 'lo'], who: ['design', 'ceo'], art: ['evp-vent', 'ev-complaint'], rel: {ceo: -4}, opts: [{id: 'ok'}]},
      listen: {max: 1, from: 2, mood: ['cs', 'hi'], who: ['cs'], art: ['evp-listen', 'ev-complaint'], opts: [{id: 'ok', reveal: 1}]},
      csLeave: {max: 1, from: 2, to: 5, mood: ['cs', 'lo'], who: ['cs'], art: ['evp-csLeave', 'ev-overtime'], stop: {cards: ['B13']}, opts: [{id: 'ignore', flag: 'volUp'}, {id: 'promise', when: {can: 'B13', early: 1}, vow: 'B13'}]}
    }
  };
  root.V3D = D; if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
