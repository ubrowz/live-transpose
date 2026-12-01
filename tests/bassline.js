(async () => {
  const SR = 48000;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // [midi, start s, dur s, kind] kind: p = pluck, h = hammer-on (no attack), s = slide from previous
  const notes = [];
  let t = 0.1;
  const add = (m, d, k = "p") => { notes.push([m, t, d, k]); t += d; };
  add(28, 0.6); add(33, 0.5); add(38, 0.5); add(43, 0.5);          // E1 A1 D2 G2
  add(23, 0.6);                                                     // low B (5-string)
  for (const m of [28, 28, 31, 33, 28, 28, 35, 33, 40, 38, 36, 35]) add(m, 0.15);   // 16ths at 100 bpm
  add(33, 0.3); add(35, 0.3, "h");                                  // hammer-on
  add(36, 0.3); add(43, 0.4, "s");                                  // slide up a fifth
  add(55, 0.4); add(62, 0.4);                                       // high notes
  const total = t + 0.3;

  function synth(){
    const n = Math.ceil(total * SR), out = new Float32Array(n);
    let ph = new Float64Array(16), f = 0, amp = 0, env = 0;
    let ni = 0, rnd = 1;
    for (let i = 0; i < n; i++){
      const tt = i / SR;
      while (ni < notes.length && tt >= notes[ni][1]){
        const [m, , , k] = notes[ni];
        if (k === "p"){ env = 1; ph.fill(0); }
        ni++;
      }
      const cur = notes[Math.max(0, ni - 1)];
      let target = hz(cur[0]);
      if (cur[3] === "s"){ const prev = notes[ni - 2]; const u = Math.min(1, (tt - cur[1]) / 0.08); target = hz(prev[0] + (cur[0] - prev[0]) * u); }
      f = target;
      const end = cur[1] + cur[2];
      const rel = tt > end - 0.02 ? Math.max(0, (end - tt) / 0.02) : 1;
      if (ni >= notes.length && tt > end) env = 0;
      env *= Math.exp(-1 / (SR * 0.9));
      let v = 0;
      for (let k = 1; k <= 14; k++){
        ph[k] += 2 * Math.PI * f * k / SR;
        v += Math.sin(ph[k]) / k * Math.exp(-(k - 1) * 0.12);
      }
      // pluck noise at the attack
      const since = tt - cur[1];
      if (cur[3] === "p" && since < 0.004){ rnd = (rnd * 16807) % 2147483647; v += ((rnd / 2147483647) - 0.5) * 1.5 * (1 - since / 0.004); }
      out[i] = 0.25 * v * env * (cur[3] === "p" ? rel : rel);
    }
    return out;
  }
  const input = synth();
  const src = document.getElementById("shifterSrc").textContent;

  async function render(semis){
    const ctx = new OfflineAudioContext(1, input.length, SR);
    await ctx.audioWorklet.addModule("data:application/javascript;charset=utf-8," + encodeURIComponent(src));
    const buf = ctx.createBuffer(2, input.length, SR);
    buf.getChannelData(0).set(input);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const node = new AudioWorkletNode(ctx, "threeline-shifter", { numberOfInputs: 1, numberOfOutputs: 2, outputChannelCount: [1, 1],
      channelCount: 2, channelCountMode: "explicit", channelInterpretation: "discrete", processorOptions: { semis } });
    const delays = [];
    node.port.onmessage = e => delays.push(e.data.delay);
    s.connect(node); node.connect(ctx.destination, 0); s.start();
    const t0 = performance.now();
    const res = await ctx.startRendering();
    const cpu = performance.now() - t0;
    await new Promise(r => setTimeout(r, 300));
    return { out: res.getChannelData(0), delays, cpu };
  }

  function countClicks(out){
    const F = 48, fr = [];
    for (let i = 2; i + F < out.length; i += F){ let e = 0; for (let k = i; k < i + F; k++){ const v = out[k] - 2 * out[k - 1] + out[k - 2]; e += v * v; } fr.push(e); }
    let clicks = 0;
    const nearAttack = j => notes.some(([, st, , k]) => k === "p" && Math.abs(j / 1000 - st - 0.02) < 0.06);
    for (let j = 10; j < fr.length - 10; j++){
      const nb = fr.slice(j - 10, j - 2).concat(fr.slice(j + 3, j + 11)).sort((a, b) => a - b)[8];
      if (fr[j] > 12 * nb + 1e-7 && !nearAttack(j)) clicks++;
    }
    return clicks;
  }
  const baseClicks = countClicks(input);
  const report = [];
  for (const semis of [0, -1, -2, -5, 3, 7, -12, 12]){
    const { out, delays, cpu } = await render(semis);
    // pitch per note
    const errs = []; let bad = 0;
    for (const [m, st, d] of notes){
      const len = d >= 0.3 ? 4096 : 2048;
      const a = Math.round((st + d - 0.02) * SR) - len;
      if (a < Math.round((st + 0.05) * SR)) continue;
      const p = detectPitch(out.subarray(a, a + len), SR);
      const want = m + semis;
      if (hz(want) < (len === 2048 ? 50 : 28) || hz(want) > 1000) continue;
      if (!p){ bad++; errs.push(`${m}:none`); continue; }
      const c = 1200 * Math.log2(p.hz / hz(want));
      if (Math.abs(c) > 20){ bad++; errs.push(`${m}:${Math.round(c)}c`); }
    }
    const clicks = countClicks(out) - baseClicks;
    // (clicks above the input's own) of the second difference, far above their neighbours, away from attacks
    const dl = delays.filter(Number.isFinite);
    const avg = dl.reduce((a, b) => a + b, 0) / dl.length;
    report.push(`${semis > 0 ? "+" : ""}${semis}: pitch wrong ${bad} ${errs.join(" ")} | clicks ${clicks} | delay avg ${(avg * 1000).toFixed(1)} ms max ${(Math.max(...dl) * 1000).toFixed(1)} | cpu ${(cpu / (total * 1000) * 100).toFixed(1)}%`);
  }
  return report.join("\n");
})()
