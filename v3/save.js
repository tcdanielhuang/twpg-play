/* V3 存檔（Tech Lead）。只存 V3.fresh() 產生的 S（純 JSON）。規則或欄位改到不相容時把 VER 加一，舊存檔就不接續。 */
(function (root) {
  /* 直接開本機檔案時，不同資料夾共用同一份 localStorage。試玩版 B 換前綴，才不會蓋掉試玩版 A；其他存檔名稱也用 v3Save.NS 開頭 */
  const NS = 'twpg-v3b:', KEY = NS + 'save', VER = 10;
  const box = () => { try { return root.localStorage } catch (e) { return null } };
  root.v3Save = {
    NS, stale: false,
    load() {
      this.stale = false;
      try {
        const o = JSON.parse(box().getItem(KEY) || 'null');
        if (!o || !o.S || typeof o.S !== 'object') return null;
        if (o.v !== VER) { this.stale = true; return null }
        return o.S;
      } catch (e) { return null }
    },
    put(S) { try { box().setItem(KEY, JSON.stringify({v: VER, S})); return true } catch (e) { return false } },
    clear() { this.stale = false; try { box().removeItem(KEY) } catch (e) {} }
  };
})(typeof window !== 'undefined' ? window : globalThis);
