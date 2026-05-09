# Helios Relay: Power the Solar System

An interactive browser game that teaches the Helios Relay Network concept: collecting solar energy near Mercury, transferring it by laser through a Venus relay, receiving it near Earth, converting it to microwave power, and delivering usable electricity through a ground rectenna.

## Features

- Guided 10-step mission sequence
- Animated canvas visualization of the Sun, Mercury zone, Venus relay, Earth receiver, and ground rectenna
- Interactive controls for solar angle, thermal margin, relay alignment, and microwave downlink mode
- 9th grade level explanations for each action
- Live telemetry and final efficiency/loss review

## Run Locally

Open `index.html` directly in a browser.

For a local server:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## Files

- `index.html` - app structure
- `styles.css` - layout and UI styling
- `game.js` - simulation state, interaction logic, and canvas rendering

## Deployment

This is a static site, so it can be hosted with GitHub Pages, Netlify, Vercel, Cloudflare Pages, or any basic static file host.
