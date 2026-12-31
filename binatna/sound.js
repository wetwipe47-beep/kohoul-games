/* أصوات مصنوعة بالكود، بلا ملفات. الموسيقى تتبدل مع كل مستوى. */
globalThis.Sound = (() => {
  let c, out, bed, timer, lvl = 0, music = false, on = localStorage.getItem('binatna-mute') !== '1';
  const tone = (f, t, d, v, type = 'sine', to = f, atk = .01, dst = out) => {
    const s = c.createOscillator(), g = c.createGain(); s.type = type; s.frequency.setValueAtTime(f, t); if (to !== f) s.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(g).connect(dst); s.start(t); s.stop(t + d + .05); };
  // 150 و300 هرتز يخليو الضربة تتسمع في مكبر الهاتف الصغير
  const thump = (t, v) => { tone(150, t, .28, v, 'sine', 48); tone(300, t, .09, v * .35, 'triangle', 90); };
  const FX = {
    tap: t => tone(520, t, .07, .08), good: t => [523, 659, 784].forEach((f, i) => tone(f, t + i * .09, .4, .16)), bad: t => tone(330, t, .45, .15, 'triangle', 190),
    card: t => tone(392, t, .5, .12, 'sine', 587), end: t => [784, 784].forEach((f, i) => tone(f, t + i * .25, .4, .18)),
    spin: t => { for (let i = 0, x = 0; x < 2.9; i++) { tone(900, t + x, .03, .07, 'square'); x += .05 + i * i * .00035; } }, win: t => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, t + i * .13, .6, .16)),
    beat: t => { for (let i = 0; i < 4; i++) { thump(t + i * .9, .6); thump(t + i * .9 + .22, .35); } },
  };
  // أكوردات بسيطة لكل مستوى: من فرحانة لهادية
  const M = [[[262, 330, 392], [349, 440, 523], [392, 494, 587], [349, 440, 523]], [[220, 277, 330], [294, 370, 440], [247, 294, 370], [330, 415, 494]], [[220, 262, 330], [175, 220, 262], [262, 330, 392], [196, 247, 294]], [[165, 196, 247], [131, 165, 196], [196, 247, 294], [147, 185, 220]], [[147, 175, 220], [117, 147, 175], [175, 220, 262], [110, 139, 165]]];
  const LEN = [3.2, 4, 4.8, 5.6, 6.4]; let k = 0, at = 0;
  const loop = () => { if (!music || !on || c.state !== 'running') return; if (at < c.currentTime) at = c.currentTime + .1; while (at < c.currentTime + 2) { const d = LEN[lvl], ch = M[lvl][k++ % 4]; ch.forEach((f, i) => { tone(f, at, d * 1.25, .03, 'triangle', f, d * .4, bed); tone(f * 2, at + d * (i + 1) / 4, 1.6, .035, 'sine', f * 2, .01, bed); }); at += d; } };
  return {
    get on() { return on; },
    // لازم ضغطة باش المتصفح يخلي الصوت يخدم
    start(withMusic) { if (!c) { try { c = new AudioContext(); } catch { return; } out = c.createDynamicsCompressor(); out.connect(c.destination); bed = c.createGain(); bed.connect(out); timer = setInterval(loop, 700); music = withMusic; } if (c.state === 'suspended') c.resume(); },
    fx(n) { if (c && on) FX[n](c.currentTime + .02); }, level(l) { lvl = l; },
    fade() { if (c) bed.gain.linearRampToValueAtTime(.0001, c.currentTime + 8); }, back() { if (c) { bed.gain.cancelScheduledValues(0); bed.gain.value = 1; } },
    toggle() { on = !on; localStorage.setItem('binatna-mute', on ? '0' : '1'); if (c) bed.gain.value = on ? 1 : 0; },
  };
})();
