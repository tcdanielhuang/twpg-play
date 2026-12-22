/* V3 合成音效：純 Web Audio API 合成，不載入音檔、不外連。預設關閉，第一次使用者互動且開啟時才建立 AudioContext。 */
(function () {
  let ac = null, enabled = false;

  function ctx() {
    if (!enabled) return null;
    try {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
      }
      if (ac.state === 'suspended' && typeof ac.resume === 'function') ac.resume().catch(() => {});
      return ac;
    } catch (e) {
      return null;
    }
  }

  function tone(c, t, freq, endFreq, dur, type, vol) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (endFreq && endFreq !== freq) o.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol || 0.08, t + Math.min(0.012, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t);
    o.stop(t + dur + 0.01);
  }

  function play(kind) {
    const c = ctx();
    if (!c) return;
    try {
      const t = c.currentTime;
      if (kind === 'click') {
        tone(c, t, 560, 420, 0.04, 'triangle', 0.05);
      } else if (kind === 'card') {
        tone(c, t, 460, 620, 0.055, 'triangle', 0.055);
      } else if (kind === 'ping') {
        tone(c, t, 660, 880, 0.11, 'sine', 0.07);
      } else if (kind === 'promise') {
        tone(c, t, 523.25, 523.25, 0.07, 'sine', 0.065);
        tone(c, t + 0.065, 659.25, 659.25, 0.11, 'sine', 0.07);
      } else if (kind === 'reject') {
        tone(c, t, 310, 260, 0.085, 'triangle', 0.075);
        tone(c, t + 0.075, 220, 175, 0.12, 'triangle', 0.075);
      } else if (kind === 'ship') {
        tone(c, t, 523.25, 523.25, 0.07, 'triangle', 0.065);
        tone(c, t + 0.065, 659.25, 659.25, 0.07, 'triangle', 0.065);
        tone(c, t + 0.13, 783.99, 783.99, 0.14, 'sine', 0.075);
      } else if (kind === 'boom') {
        tone(c, t, 180, 58, 0.28, 'sawtooth', 0.08);
        tone(c, t + 0.03, 120, 48, 0.26, 'triangle', 0.09);
      } else if (kind === 'endWin') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(c, t + i * 0.08, f, f, i === 3 ? 0.22 : 0.09, 'sine', 0.075));
      } else if (kind === 'endLoss') {
        [440, 349.23, 293.66].forEach((f, i) => tone(c, t + i * 0.1, f, f * 0.96, i === 2 ? 0.22 : 0.1, 'triangle', 0.07));
      }
    } catch (e) {}
  }

  window.v3Sfx = {
    set(on) { enabled = !!on },
    on() { return enabled },
    play
  };
})();
