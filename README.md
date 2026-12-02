<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="icons/wordmark-dark.svg">
    <img src="icons/wordmark-light.svg" alt="Tunewarp" height="56">
  </picture>
</h1>

A single HTML page: play the bass through an audio interface (Audient EVO 4) and hear it in the
headphones moved up or down by a number of semitones. The point: play songs in a new singer's key
with the fingering you already know.

**Use it:** https://ubrowz.github.io/tunewarp/ — no install, no server.

**Offline, as an app:** in Chrome, open the link once and use the install button at the right of the address bar (or
⋮ → Cast, save and share → Install page as app). It then opens from the Dock or Launchpad in its own window and works
without internet, for instance at a gig without Wi-Fi. When online it fetches the newest version; offline it uses the kept copy
(`sw.js`). Even without installing, a page opened once in Chrome keeps working offline.

> **Before you try it**
> - **Chrome or Edge on a computer.** Safari and Firefox cannot choose the output; phones and tablets are untested.
> - **An audio interface with an instrument input** (such as the Audient EVO 4), and **wired** headphones in it.
>   The computer's built-in microphone is refused, and Bluetooth is too late to play along.
> - **Tested only on a Mac with Chrome and an EVO 4.** Other set-ups may well work, but nobody has checked.
> - All audio stays in the browser; nothing is sent anywhere.

To run it locally instead, serve the folder and open the page in Chrome or Edge, then press Start:

```sh
python3 -m http.server 8765 --bind 127.0.0.1   # in this folder
```

Then open http://127.0.0.1:8765/. Opened as a `file://` page it works too, but Chrome forgets the
microphone permission there, so device names (and so the EVO 4 in the OUT list) only show after Start. From
`127.0.0.1` the permission sticks and both lists fill when the page opens. Use `127.0.0.1`, not `localhost`, if
another server already holds the port on IPv6.

Called Live transpose at first (renamed 1 Dec 2026). Split off from Threeline (the bass notation editor, `~/Software/Bass notation`) on 1 Dec 2026. It shares
the device-picking and YIN pitch code with Threeline's Listen panel, but nothing else.

## Setup

- Wired headphones in the EVO 4. Bluetooth adds about 200 ms, which is too late to play along; the page warns about it.
- **EVO 4 direct monitoring off** (monitor mix turned fully to playback), or you hear the unshifted bass on top.
- On the page, set OUT to the EVO 4 (Chrome's `setSinkId`), or make the EVO 4 the Mac's sound output. Safari and Firefox
  cannot pick an output: there OUT is greyed out and the Mac's output is used. With DevTools' device toolbar on, Chrome
  says it is a phone; that changes nothing on the page, but it misleads when reading `navigator.userAgent`.
- Set the EVO 4 input gain so the page's IN meter reaches the amber segments on the hardest notes, without the CLIP light. Turn the unused input down.
- Not a plug-in headphone amp (such as the NUX Mighty Plug) in the EVO 4's line output: it expects a pickup's level,
  and its gain, compressor and noise gate turn finger touches into a crackle. That crackle is there at shift 0 too, so it
  is not the shifter. Use the EVO 4's own headphone jack (¼"; a 3.5 → 6.35 mm adapter fits normal headphones) or the
  Mac's. If you want its amp sounds anyway: gate and compressor off, a clean amp, the EVO 4's output knob well down.
- Laptop speakers cannot play a bass's fundamental: it sounds thin and noisy there. Judge it on headphones.
- The computer's built-in microphone is refused, because it howls through the speakers.

### What you need: cheaper options

A Mac has no instrument input (its headphone jack is an output only), so something has to get the bass into it. It does
not have to be an EVO 4. Prices are rough, as of late 2026.

| Use | What | About |
|---|---|---|
| Practising | USB bass/guitar cable, e.g. Behringer UCG102 Guitar Link or IK iRig HD; listen on the Mac's headphone out | €25–100 |
| Practising, better sound | Small interface with an instrument (Hi-Z) input, e.g. Behringer UM2 or M-Audio M-Track Solo | €45–60 |
| Gig, into an amp | Interface with line outputs, e.g. Audient EVO 4 (see below) | €100+ |

- For practising, the Mac's own headphone output is fine, wired: its delay is small. Set OUT to "This computer's output".
- Any input the page sees works; the IN list picks a known interface by name, else choose it by hand.
- For a gig without an interface already, a dedicated pedal such as the DigiTech Drop (about €130) costs about the same
  and has no laptop to sleep, update or crash. With an interface you own, keep the laptop on mains power, sleep and
  notifications off.

### Into a bass amp

Bass → EVO 4 input → Mac (shifted) → EVO 4 line output → amp.

![The set-up: bass into the EVO 4, USB to the computer and back, line out to the amp](setup.svg)

- Use one of the EVO 4's two ¼" line outputs on the back. The page's output is mono and goes to both.
- Best into a line-level input on the amp: FX Return, Aux In or Line In.
- Into a normal instrument input it works, but line level is much hotter than a pickup: start with the EVO 4's output knob
  low and turn up slowly, or the amp's preamp distorts. A reamp box brings it back to instrument level properly.
- A normal guitar cable (TS) from the line output is fine; a short TRS cable too.
- Page OUT on the EVO 4, monitor mix fully to playback, DRY at 0, or the unshifted bass goes to the amp as well.
- Hum (50 Hz) is a ground loop between computer and amp: run the MacBook on battery, or use a DI/reamp box with ground lift.
- The amp adds no delay of note; the page's delay figure holds. Distance to the speaker adds about 3 ms per metre.
- No microphone in the chain, so no feedback.

## The panel

Drawn like a piece of hardware, at 1164 px and scaled to fit the window; below 760 px wide the parts stack instead.

- **SHIFT**: a knob with 25 click positions, −12…+12. Drag up or down, scroll, arrow keys, double-click for 0; or −, AS PLAYED, +.
- **Display**: the shift, its interval, the keys (song → sung), the note played and the note heard, and the delay (hover it for in/out vs shifting).
- **TUNE line** on the display: how far the played note is from the nearest note, −50…+50 cents (5 a light), green
  within ±3 cents. It reads the instrument as played, before the shift, so an E string shows as E whatever the shift.
  The shown value is the middle of the last five readings of that note. On clean test notes from B0 up the detection is
  within 0.2 cents; real strings wander a little more while they ring.
- **Key keyboard**: one octave. With SING IT IN, a tap sets the key it is sung in (the nearer way, down for a tritone);
  with SONG IS IN, it sets the song's key and keeps the shift.
- **LEVEL** (off … +12 dB) and **DRY** (the unshifted sound mixed in, see below), knobs with a ring of lights.
- **IN / OUT meters**: 20 segments, −48…0 dBFS, with a falling peak light. CLIP: input at full scale, or output rounded off hard.
- Keys: ← → a semitone, 0 as played, Space start/stop. Settings are kept in `localStorage`.

### With Threeline at a gig

Reading the bass parts from [Threeline](https://ubrowz.github.io/threeline/)? Give each song in its playlist a
Tunewarp shift. With both open in the same browser, from ubrowz.github.io (installed as apps or in tabs), opening a
song in Threeline sets SHIFT here, and the message line says which song. Songs without a shift go back to 0, once the
list has any. It works offline: the browser passes the message itself (a `BroadcastChannel` named `ubrowz-gig`).

### The DRY knob

DRY adds the bass as played, unshifted, to the shifted sound. The shifted sound stays at full level; DRY only adds.

- **0%** (the default): only the shifted bass. This is the setting for playing in a singer's key.
- **100%**: both equally loud. The knob is curved like LEVEL: halfway is about a quarter as loud (−12 dB), so most of
  the change is near the top. LEVEL turns both up or down together, so the balance stays.

With a shift, it makes effects:

- **Octave doubling**: SHIFT −12 and DRY 100% is your bass plus an octave below, like an octave pedal. +12 adds an octave above.
- **Harmony**: +7 (a fifth) gives power-chord-like doubles; +3 or +4 thirds. A fixed shift ignores the scale, so thirds
  only fit some notes: better for riffs than whole songs.
- **Learning a song in a new key**: the original faintly underneath shows what you are actually fingering.

Keep it at 0 when transposing for a singer, and into an amp at a gig: otherwise the song sounds in two keys at once. The
unshifted sound skips the shifting delay, so it arrives a few milliseconds earlier; on attacks that can sound like a
slight double.

DRY is not the EVO 4's monitor knob. That one mixes the unshifted bass in inside the interface, never through the page,
and it reaches the line outputs as well as the headphones; keep it fully to playback.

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
- With two input channels it follows the one being played. It switches only when the other is louder by 4× for about 0.1 s,
  above about −55 dBFS, and within 10 dB of how loud the bass has been lately (a hold falling 20 dB in 30 s). Without the
  last two, an unused input's hiss took over in every pause and the start of each note was lost.
- LEVEL runs from off to 4× (+12 dB), halfway being as loud as it comes in; past 0.7 the output is rounded off with a tanh
  instead of clipping. The OUT meter's CLIP light shows when it is being rounded off hard (above 1 before the limiter).

Tried and dropped: holding back downward jumps until a pluck has passed (it let the delay grow to over 100 ms), and
resyncing the head to each pluck (it broke the pitch going up).

## Measured (synthetic signals, headless Chrome, before any real-hardware test)

- Pitch correct for every note at ±1…±12 semitones, from low B (31 Hz) to D4.
- No clicks at jumps on sustained tones (high-frequency splatter equal to an ideal tone).
- Shifting delay averages 7–12 ms, up to about 30 ms on the lowest notes. Plucks are heard within about 8 ms, sometimes up to about 19 ms.
  The audio interface's own in/out delay comes on top; the page shows it.
- About 2% CPU.
- Noise added by the shifter on clean decaying notes: 42–57 dB below the note (partly the fit not following the decay
  across a jump); at 0 semitones none, the output is the input.
- **Known weakness:** shifting up by 6 or more semitones, a pluck is sometimes heard twice; an octave up, on most plucks.
  Within ±5 semitones this wasn't seen.

## Tests

Headless Chrome driven over the DevTools protocol from Node 22 (no npm installs):

```sh
cd tests
node cdp.mjs "$PWD/../index.html" "$(cat bassline.js)"      # pitch per note, delay, CPU, for several shifts
node cdp.mjs "$PWD/../index.html" "$(cat steady-tones.js)"  # pitch over time and splatter, per note × shift
node cdp.mjs "$PWD/../index.html" "$(cat plucks.js)"        # doubled plucks and how soon each pluck sounds
node cdpmic.mjs "$PWD/../index.html" '<expr>' [w h out.png] # with Chrome's fake microphone, for the UI
```

The tests render through an `OfflineAudioContext` and pass the starting shift as `processorOptions`
(port messages arrive too late in offline rendering). The "clicks" number in `bassline.js` is unreliable
(it counts the synthetic input's own edges); use `steady-tones.js` splatter and `plucks.js` instead.
