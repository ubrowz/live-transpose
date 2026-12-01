(async () => {
  const SR = 48000;
  const src = document.getElementById("shifterSrc").textContent;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // plucks at irregular times on E1 / A1 / G2, each with a 3 ms noise click
  const n = SR * 3, input = new Float32Array(n);
  const hits = [[0.2, 28], [0.71, 33], [1.23, 43], [1.69, 28], [2.3, 40]];
  let rnd = 7;
  for (const [t0, m] of hits){
    const a = Math.round(t0 * SR), f = hz(m);
    for (let i = 0; i < SR * 0.45; i++){
      let v = 0; for (let k = 1; k <= 10; k++) v += Math.sin(2 * Math.PI * f * k * i / SR) / k;
      v *= 0.2 * Math.exp(-i / SR / 0.6);
      if (i < 144){ rnd = (rnd * 16807) % 2147483647; v += (rnd / 2147483647 - 0.5) * 1.2 * (1 - i / 144); }
      input[a + i] = v;
    }
  }
  async function render(semis){
    const ctx = new OfflineAudioContext(1, n, SR);
    await ctx.audioWorklet.addModule("data:application/javascript;charset=utf-8," + encodeURIComponent(src));
    const buf = ctx.createBuffer(2, n, SR); buf.getChannelData(0).set(input);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const node = new AudioWorkletNode(ctx, "threeline-shifter", { numberOfInputs: 1, numberOfOutputs: 2, outputChannelCount: [1, 1],
      channelCount: 2, channelCountMode: "explicit", channelInterpretation: "discrete", processorOptions: { semis } });
    s.connect(node); node.connect(ctx.destination, 0); s.start();
    return (await ctx.startRendering()).getChannelData(0);
  }
  // HF energy (second difference) in 2 ms frames, for 50 ms from each attack: how many separate bursts
  const lines = [];
  for (const semis of [1, 2, 3, 5, 6, 7, 12, -1, -2, -5, -6, -12]){
    const out = await render(semis);
    const row = [];
    for (const [t0] of hits){
      const a = Math.round(t0 * SR), fr = [];
      for (let j = 0; j < 30; j++){ let e = 0; for (let k = a + j * 96; k < a + j * 96 + 96; k++){ const v = out[k] - 2 * out[k - 1] + out[k - 2]; e += v * v; } fr.push(e); }
      const pk = Math.max(...fr);
      // bursts: frames over 25% of the peak, counted as runs
      let bursts = 0, inb = false; for (const e of fr){ const on = e > pk * 0.25; if (on && !inb) bursts++; inb = on; }
      const where = fr.map((e, j) => e > pk * 0.25 ? j * 2 : null).filter(x => x !== null);
      let first = -1; for (let k = a; k < a + 9600; k++) if (Math.abs(out[k]) > 0.05){ first = k; break; } row.push(bursts + "@" + where.join("/") + " sound@" + ((first - a) / 48).toFixed(1) + "ms");
    }
    lines.push((semis > 0 ? "+" : "") + semis + ": " + row.join("  "));
  }
  return lines.join("\n");
})()
