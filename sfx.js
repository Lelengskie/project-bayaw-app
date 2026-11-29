// Sound effects, made by the browser in code (Web Audio): no files to download, no server calls.
// Off by default; the header speaker switch turns them on and the choice is remembered on this device.
// Silent in Focus mode and Tablet mode.
(() => {
  const KEY = 'bayaw-sound';
  let on = false, ctx = null, master = null;
  try { on = localStorage.getItem(KEY) === '1'; } catch (e) {}

  const audio = () => {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = .55; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume(); // browsers start audio only after a tap
    return ctx;
  };
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // one note: soft attack, exponential decay, optional pitch glide, bell overtones and low-pass
  function note(f, at, dur, { type = 'sine', gain = .25, attack = .006, glide = 0, bell = 0, lp = 0 } = {}) {
    const c = ctx, t = c.currentTime + at, g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
    let out = g;
    if (lp) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; g.connect(fl); out = fl; }
    out.connect(master);
    const osc = (freq, level) => { const o = c.createOscillator(), og = c.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t + dur); og.gain.value = level; o.connect(og).connect(g); o.start(t); o.stop(t + dur + .05); };
    osc(f, 1); if (bell) { osc(f * 2.01, bell); osc(f * 3.02, bell * .35); }
  }
  function air(at, dur, { from = 400, to = 2400, gain = .12, q = .8 } = {}) {
    const c = ctx, t = c.currentTime + at, n = c.createBufferSource(), b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    n.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + dur * .4); g.gain.linearRampToValueAtTime(0, t + dur);
    n.connect(f).connect(g).connect(master); n.start(t);
  }

  // the set approved in mockups/sfx-demo.html
  const SOUNDS = {
    correct: () => { note(hz(79), 0, .35, { type: 'triangle', gain: .22, bell: .25 }); note(hz(84), .07, .45, { type: 'triangle', gain: .2, bell: .25 }); },
    wrong: () => { note(hz(55), 0, .28, { gain: .3, glide: .88 }); note(hz(50), .09, .3, { gain: .2, glide: .9 }); },
    rated: () => { air(0, .14, { from: 1200, to: 4200, gain: .14, q: 1.2 }); note(hz(88), .02, .12, { gain: .05 }); },
    level: () => { [72, 76, 79, 84].forEach((m, i) => note(hz(m), i * .1, 1.1, { gain: .18, bell: .35 })); air(.35, .9, { from: 3000, to: 9000, gain: .05, q: .5 }); },
    streak: () => { [67, 71, 74, 79, 83].forEach((m, i) => note(hz(m), i * .055, .5, { type: 'triangle', gain: .14, bell: .2 })); },
    mock: () => { [60, 64, 67, 72].forEach(m => note(hz(m), 0, 2, { type: 'sawtooth', gain: .05, attack: .5, lp: 1400 })); note(hz(84), .45, 1.6, { gain: .16, bell: .4 }); note(hz(91), .7, 1.4, { gain: .1, bell: .3 }); },
    group: () => { [81, 84, 86, 88, 91, 93, 96].forEach((m, i) => note(hz(m), i * .045, .45, { gain: .07, bell: .3 })); note(hz(76), .3, 1.1, { gain: .16, bell: .4 }); },
    found: () => { note(hz(81), 0, .22, { type: 'square', gain: .07, lp: 2400 }); note(hz(88), .16, .32, { type: 'square', gain: .07, lp: 2400 }); },
    win: () => { [67, 72, 76].forEach((m, i) => note(hz(m), i * .11, .3, { type: 'sawtooth', gain: .07, lp: 2200 })); [79, 84].forEach(m => note(hz(m), .33, 1.2, { type: 'sawtooth', gain: .06, lp: 2600 })); note(hz(91), .4, 1.1, { gain: .1, bell: .3 }); },
    lose: () => { note(hz(64), 0, .5, { type: 'triangle', gain: .16 }); note(hz(60), .22, .7, { type: 'triangle', gain: .14 }); },
  };

  const quiet = () => document.body.classList.contains('focus-mode') || !!document.querySelector('.tablet-on') || !!document.querySelector('#mock-notes:not(.hidden)');
  function play(name) {
    if (!on || quiet() || !SOUNDS[name]) return;
    try { if (audio()) SOUNDS[name](); } catch (e) { /* sound must never break studying */ }
  }
  function paint() {
    const b = document.getElementById('btn-sound');
    if (!b) return;
    b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', on ? 'Sound on. Turn sound off' : 'Sound off. Turn sound on');
    b.title = on ? 'Sound on' : 'Sound off';
    b.querySelector('use').setAttribute('href', on ? '#i-volume-2' : '#i-volume-x');
  }
  function toggle() {
    on = !on;
    try { localStorage.setItem(KEY, on ? '1' : '0'); } catch (e) {}
    paint();
    if (on) { audio(); SOUNDS.correct(); } // a quick confirmation it works
  }
  window.bayawSfx = { play, toggle };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
})();
