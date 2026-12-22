# patatap

A project to recreate the infamous [patatap](https://patatap.com/) app

https://sliqric7053.github.io/patatap/

Patatap is a visual sound kit application with animations by computer programmer Jono Brandel and Japanese electronic duo Lullatone, consisting of Shawn James Seymour and Yoshimi Tomida.

[Wikipedia](https://en.wikipedia.org/wiki/Patatap)


## Patatap 02 · Audiovisual Studio

Serve locally with `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://127.0.0.1:8000.

- Play the 26 local sounds by keys or touch. Three reactive visual scenes and an expanded Performance view.
- Loop Lab: a four-layer, 16-step sequencer, editable live, with individual sound selection, mute, 60–180 BPM, and a synchronized playhead. Your applied arrangement is stored locally in the browser.
- Optional on-device composer: Check local AI first (Chrome may prepare or download its model), separately choose Compose. The native Prompt API generates a structured groove (BPM, scene, four tracks, four binary beat groups per track). The draft is validated and previewed; only explicit Apply replaces the stopped arrangement. Request AI variation to refine the current groove. Numeric-only input is rejected before inference. No remote AI, account, telemetry or fake AI fallback.
- Export four bars as a stereo 44.1 kHz PCM WAV locally using the Web Audio offline renderer. No remote upload.
- The original free-play capture, preset, one-shot sequence and stop remain available.

Run the unit tests with `node --test *.test.js`.

This branch targets the existing GitHub Pages branch; it does not change master.
