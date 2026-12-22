# patatap

A project to recreate the infamous [patatap](https://patatap.com/) app

https://sliqric7053.github.io/patatap/

Patatap is a visual sound kit application with animations by computer programmer Jono Brandel and Japanese electronic duo Lullatone, consisting of Shawn James Seymour and Yoshimi Tomida.

[Wikipedia](https://en.wikipedia.org/wiki/Patatap)


## Sound Studio

Serve locally with `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://127.0.0.1:8000. Play by key or button, capture up to 16 steps, adjust tempo, and play or stop. Existing samples ship locally. The optional Prompt API is device-dependent; choose Check local AI first (Chrome may prepare or download a model), then separately choose Generate or Download & run, inspect and apply the separate preview when stopped, then play only when ready. The model generates a schema-constrained JSON pattern of 4–16 valid pad letters. The app validates it before showing a preview; numeric-only descriptions are rejected before invoking AI. No external inference, telemetry, account or substitute model.

This branch targets the existing GitHub Pages branch; it does not change master.

Performance view enlarges the canvas while keeping the pads and Stop sound available. Leave it with Exit performance or Escape.
