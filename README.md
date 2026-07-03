# Arcanum ASCII Spellcraft

Real-time AR spellcasting experience rendered with glowing ASCII glyphs on Canvas.

## Files

- `index.html` - camera, HUD, MediaPipe Hands integration, state machine, particles, and audio.
- `spells.js` - shared ASCII spell renderer and spell geometry sampling.

## Run Locally

Use a local web server. Do not open `index.html` directly with `file://`.

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000/
```

Camera access requires `localhost` or HTTPS.

## GitHub Pages

This project can be published as a GitHub Pages project site from the repository root.

Recommended settings:

- Source: Deploy from a branch
- Branch: `main`
- Folder: `/ (root)`

The published URL will look like:

```text
https://Taecson.github.io/magic-gesture-animation/
```
