# Live transpose

A single HTML page: play the bass through an audio interface (Audient EVO 4) and hear it in the
headphones moved up or down by a number of semitones. The point: play songs in a new singer's key
with the fingering you already know. Open `live-transpose.html` in Chrome or Edge and press Start.

Split off from Threeline (the bass notation editor, `~/Software/Bass notation`) on 1 Dec 2026. It shares
the device-picking and YIN pitch code with Threeline's Listen panel, but nothing else.

## Setup

- Wired headphones in the EVO 4. Bluetooth adds about 200 ms, which is too late to play along; the page warns about it.
- **EVO 4 direct monitoring off** (monitor mix turned fully to playback), or you hear the unshifted bass on top.
- On the page, set Output to the EVO 4 (Chrome's `setSinkId`), or make the EVO 4 the Mac's sound output.
- The computer's built-in microphone is refused, because it howls through the speakers.

## How it shifts

An AudioWorklet (the `#shifterSrc` script in the page, loaded as a `data:` URL because a `blob:` URL
fails from `file://`) runs a pitch-synchronous delay-line shifter:

- The input goes into a ring buffer. A read head moves through it at ratio r = 2^(semitones/12), with cubic interpolation.
- When the head is about to overtake the input (going up) or has fallen behind (going down), it jumps by a whole number of the
  note's vibrations and crossfades (6 ms) to the new place.
- The vibration length T is measured every 384 samples on the newest input. It's a normalised correlation on a 1/4-rate,
  low-passed copy, with a window of 1.3 × the candidate length. The shortest real peak within 0.03 of the best wins. The
  edge of the search range doesn't count as a peak, because a low note correlates highly at tiny lags.
- Going up, the jump is found by search, with a minimum length so the crossfade finishes first. Going down, the jump is
  k·T ± 4%, refined by search.
- Plucks are detected from bursts of high-frequency energy, with a 25 ms refractory. Going up, if the next forced jump would
  replay a pluck that hasn't been read yet, it jumps early (with a shorter crossfade). A jump right after a pluck lands after the click where possible.
- Formants move with the pitch, like a pitch pedal. That's fine for bass at a few semitones.

Tried and dropped: holding back downward jumps until a pluck has passed (it let the delay grow to over 100 ms), and
resyncing the head to each pluck (it broke the pitch going up).

## Measured (synthetic signals, headless Chrome, before any real-hardware test)

- Pitch correct for every note at ±1…±12 semitones, from low B (31 Hz) to D4.
- No clicks at jumps on sustained tones (high-frequency splatter equal to an ideal tone).
- Shifting delay averages 7–12 ms, up to about 30 ms on the lowest notes. Plucks are heard within about 8 ms, sometimes up to about 19 ms.
  The audio interface's own in/out delay comes on top; the page shows it.
- About 2% CPU.
- **Known weakness:** shifting up by 6 or more semitones, a pluck is sometimes heard twice; an octave up, on most plucks.
  Within ±5 semitones this wasn't seen.

## Tests

Headless Chrome driven over the DevTools protocol from Node 22 (no npm installs):

```sh
cd tests
node cdp.mjs "$PWD/../live-transpose.html" "$(cat bassline.js)"      # pitch per note, delay, CPU, for several shifts
node cdp.mjs "$PWD/../live-transpose.html" "$(cat steady-tones.js)"  # pitch over time and splatter, per note × shift
node cdp.mjs "$PWD/../live-transpose.html" "$(cat plucks.js)"        # doubled plucks and how soon each pluck sounds
node cdpmic.mjs "$PWD/../live-transpose.html" '<expr>' [w h out.png] # with Chrome's fake microphone, for the UI
```

The tests render through an `OfflineAudioContext` and pass the starting shift as `processorOptions`
(port messages arrive too late in offline rendering). The "clicks" number in `bassline.js` is unreliable
(it counts the synthetic input's own edges); use `steady-tones.js` splatter and `plucks.js` instead.
