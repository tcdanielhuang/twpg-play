/* V3 接回知識庫（知識庫）：卡、事件、停損／放棄／調研各最多 2 個概念，最相關的在前。id 在 learn/concepts.js。檢查：node learn/check-v3.js */
(function (root) {
  const V3L = {
    cards: {
      B01: ['human-in-loop', 'decision-frameworks'], B02: ['human-in-loop', 'ai-ux'], B03: ['privacy-compliance', 'b2b-sales'],
      B04: ['opportunity-assessment', 'cloud-cost'], B05: ['privacy-compliance', 'opportunity-assessment'], B06: ['guardrails', 'tech-debt'],
      B07: ['model-selection', 'latency-cost'], B08: ['eval', 'golden-set'], B09: ['beta-rollout', 'feature-flag'],
      B10: ['tech-debt', 'deprecation'], B11: ['build-buy-partner', 'dependency-mgmt'], B12: ['metrics-trap', 'guardrail-metric']
    },
    events: {
      E01: ['b2b-sales', 'expectation-mgmt'], E02: ['model-selection', 'eval'], E03: ['incident-mgmt', 'hallucination'],
      E04: ['decision-log', 'privacy-compliance'], E05: ['competitive-analysis', 'saying-no'], E06: ['metrics-trap', 'guardrail-metric'],
      E07: ['burnout', 'scope-cutting'], E08: ['cloud-cost', 'scalability'], E09: ['dependency-mgmt', 'tech-debt'],
      E10: ['reliability-sla', 'pricing'], E11: ['tech-debt', 'tradeoffs'], E12: ['saying-no', 'prioritization']
    },
    general: {stop: ['experiment-design', 'decision-log'], drop: ['saying-no', 'tradeoffs'], research: ['assumption-mapping', 'interview-skills']},
    /* 遊戲裡的專有名詞。key＝建議的畫面寫法；also＝同一個詞的其他寫法；concept＝知識庫頁（null＝沒有頁）；short＝就地解釋；note 只給編劇看，不顯示。 */
    terms: {
      "Spike": {"concept":"estimation","short":"限定時間先做小實驗，弄清楚做不做得到、要花多久。"},
      "Scope Creep": {"concept":"scope-cutting","short":"範圍一點一點變大，時程和人力卻沒跟著加。","also":["範圍蔓延"]},
      "Sprint": {"concept":"agile","short":"團隊固定的一小段工作週期，這段要做什麼先講好。"},
      "Sprint Planning": {"concept":"sprint-planning","short":"Sprint 開始前，決定這一輪做哪些、不做哪些。","also":["Planning"]},
      "Daily": {"concept":"agile","short":"每天短短的站會，同步進度、講卡在哪。"},
      "Sprint Review": {"concept":"agile","short":"Sprint 結束時，拿做出來的東西給大家看、收意見。","also":["Review"]},
      "Refinement": {"concept":"backlog","short":"開工前把需求講清楚、拆小，風險先攤開。","note":"台灣團隊多直接講英文，也有人叫 Grooming"},
      "Backlog": {"concept":"backlog","short":"還沒做的需求排成一份清單，順序會一直調。","also":["待辦清單"]},
      "驗收條件": {"concept":"acceptance-criteria","short":"做到什麼程度才算完成，開工前先寫好。"},
      "停損": {"concept":"experiment-design","short":"事前講好看到什麼訊號就喊停。","also":["停損條件","停損點"],"note":"不要改成 kill criteria"},
      "Discovery": {"concept":"discovery-vs-delivery","short":"動手做之前，先查清楚值不值得做、做不做得到。","also":["產品探索"]},
      "使用者訪談": {"concept":"interview-skills","short":"找實際使用的人，看他怎麼做、問他卡在哪。","also":["訪談"]},
      "Stakeholder": {"concept":"stakeholder","short":"會被這件事影響、或能擋下這件事的人。","also":["利害關係人"]},
      "發布檢查": {"concept":"launch-plan","short":"上線前對一次：該做的做了沒、出事退不退得回去。","note":"有些公司叫 Go/No-Go"},
      "分批上線": {"concept":"beta-rollout","short":"新版先開給少數人，沒事再放大。","note":"不要用「灰度」"},
      "Rollback": {"concept":"feature-flag","short":"新版出事時，退回上一版。","also":["退版","退回上一版","rollback"]},
      "Demo": {"concept":null,"short":"把做出來的東西實際操作給人看。","also":["demo"]},
      "PM": {"concept":null,"short":"決定做什麼、不做什麼，並讓大家往同一邊走的人。"},
      "ERP": {"concept":null,"short":"公司管帳、訂單、庫存的系統；讓 AI 動它常常就是動到錢。"},
      "串接": {"concept":"api","short":"讓兩套系統自動互傳資料、互相叫用。"},
      "Webhook": {"concept":"api","short":"有事發生時，系統主動通知另一套系統的方式。"},
      "Prompt": {"concept":"prompt","short":"給 AI 的指示，寫法不同，答出來就不同。","note":"保留英文"},
      "Eval": {"concept":"eval","short":"固定一批案例拿來考 AI，改版前後比分數。","also":["AI 考卷","考卷"]},
      "模型路由": {"concept":"model-selection","short":"簡單問題給便宜模型，難的給貴模型。","also":["分流"]},
      "Guardrail": {"concept":"guardrails","short":"不管 AI 想怎麼答，都不能越過的限制。","also":["防護規則","防護規則引擎"]},
      "SLA": {"concept":"reliability-sla","short":"跟客戶白紙黑字保證的服務水準，沒做到要負責。"},
      "法遵": {"concept":"privacy-compliance","short":"確認做法符合法律和主管機關規定的部門或工作。"},
      "稽核": {"concept":"privacy-compliance","short":"有人回頭查：誰在什麼時候做了什麼、誰核准的。","also":["稽核紀錄"]},
      "客製": {"concept":"tech-debt","short":"只為某家客戶改的版本，每多一份就多一份要顧。","also":["舊客製"]},
      "技術債": {"concept":"tech-debt","short":"先求快留下的問題，之後改東西會越來越慢。","also":["客製債","舊債","Tech Debt"]},
      "重構": {"concept":"tech-debt","short":"功能不變，把裡面的寫法整理好，之後比較好改。"},
      "限流": {"concept":"scalability","short":"量太大時先限制進來的速度，避免系統垮掉。"},
      "續約率": {"concept":"expansion-revenue","short":"老客戶的錢還留住多少（看金額）。","note":"沿用已定案名稱；實務上接近 NRR／GRR"},
      "毛利率": {"concept":"unit-economics","short":"收入扣掉直接成本後，還剩下的比例。"},
      "架構健康": {"concept":"tech-debt","short":"系統好不好改、出事退不退得回去。","note":"遊戲自訂指標，不是業界固定名詞"},
      "轉真人成功率": {"concept":"metrics-trap","short":"要轉真人的客人，有多少真的順利接到人。"},
      "重複來單率": {"concept":"guardrail-metric","short":"客人為同一件事又開一次單的比例。"},
      "Human in the loop": {"concept":"human-in-loop","short":"高風險的步驟留給人確認後才送出。"},
      "KPI": {"concept":"metrics-basics","short":"拿來看做得好不好、常常也跟考核綁在一起的數字。"}
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = V3L; else root.V3L = V3L;
})(typeof window !== 'undefined' ? window : globalThis);
