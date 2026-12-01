(async () => {
  const SR = 48000, DUR = 1.6;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const tone = f => { const n = DUR * SR, o = new Float32Array(n); for (let i = 0; i < n; i++){ let v = 0; for (let k = 1; k <= 14; k++) v += Math.sin(2 * Math.PI * f * k * i / SR + k * k * 0.7) / k * Math.exp(-(k - 1) * 0.12); o[i] = 0.25 * v; } return o; };
  const src = document.getElementById("shifterSrc").textContent;
  async function render(input, semis){
    const ctx = new OfflineAudioContext(1, input.length, SR);
    await ctx.audioWorklet.addModule("data:application/javascript;charset=utf-8," + encodeURIComponent(src));
    const buf = ctx.createBuffer(2, input.length, SR); buf.getChannelData(0).set(input);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const node = new AudioWorkletNode(ctx, "threeline-shifter", { numberOfInputs: 1, numberOfOutputs: 2, outputChannelCount: [1, 1],
      channelCount: 2, channelCountMode: "explicit", channelInterpretation: "discrete", processorOptions: { semis } });
    s.connect(node); node.connect(ctx.destination, 0); s.start();
    return (await ctx.startRendering()).getChannelData(0);
  }
  // splatter: the worst 10 ms frame's second-difference energy over its energy
  const splat = (x, a, b) => { let worst = 0; for (let i = a; i + 480 < b; i += 240){ let e = 0, h = 0; for (let k = i; k < i + 480; k++){ e += x[k] * x[k]; const v = x[k] - 2 * x[k - 1] + x[k - 2]; h += v * v; } worst = Math.max(worst, h / (e + 1e-12)); } return worst; };
  const ripple = (x, a, b) => { let lo = 1e9, hi = 0; for (let i = a; i + 240 < b; i += 120){ let e = 0; for (let k = i; k < i + 240; k++) e += x[k] * x[k]; e = Math.sqrt(e / 240); lo = Math.min(lo, e); hi = Math.max(hi, e); } return 20 * Math.log10(hi / lo); };
  const lines = [];
  for (const m of [23, 28, 33, 40, 47, 55, 62]){
    const input = tone(hz(m));
    const row = [];
    for (const semis of [-12, -5, -2, -1, 1, 3, 7, 12]){
      const out = await render(input, semis);
      const ideal = tone(hz(m + semis));
      const a = Math.round(0.3 * SR), b = input.length - 10;
      const pits = [];
      for (let i = a; i + 4096 < b; i += 6000){ const p = detectPitch(out.subarray(i, i + 4096), SR); pits.push(p ? Math.round(1200 * Math.log2(p.hz / hz(m + semis))) : "x"); }
      const sp = splat(out, a, b) / splat(ideal, a, b);
      const ip = detectPitch(ideal.subarray(a, a + 4096), SR); row.push(`${semis > 0 ? "+" : ""}${semis}(i${ip ? Math.round(1200 * Math.log2(ip.hz / hz(m + semis))) : "x"})[${pits.join(",")}] sp${sp.toFixed(1)}`);
    }
    lines.push(m + ": " + row.join("  "));
  }
  return lines.join("\n");
})()
