# ☀️ Helios Relay: Power the Solar System

An interactive browser game that teaches the **Helios Relay Network** concept: collect solar energy near Mercury, beam it by laser through a Venus-zone relay, receive it near Earth, convert it to microwave power, and deliver usable electricity through a ground rectenna.

## 📸 Screenshots

### Mission Overview

<img
  src="https://github.com/YUGISUNG/helios-relay-game/blob/main/assets/helios-relay-01-overview.png?raw=true"
  alt="Helios Relay mission overview screen"
  width="100%"
>

### Relay Alignment

<img
  src="https://github.com/YUGISUNG/helios-relay-game/blob/main/assets/helios-relay-02-relay-alignment.png?raw=true"
  alt="Helios Relay alignment step screen"
  width="100%"
>

### Efficiency Review

<img
  src="https://github.com/YUGISUNG/helios-relay-game/blob/main/assets/helios-relay-03-efficiency-review.png?raw=true"
  alt="Helios Relay final efficiency review screen"
  width="100%"
>

### Mobile Layout

<img
  src="https://github.com/YUGISUNG/helios-relay-game/blob/main/assets/helios-relay-04-mobile.png?raw=true"
  alt="Helios Relay mobile layout screen"
  width="420"
>

## 🚀 What It Is

**Helios Relay: Power the Solar System** is a lightweight educational strategy/simulation game. Players move through a 10-step mission and learn how a space-based solar energy relay might work, from solar collection to final grid delivery.

## 🎮 Gameplay Flow

1. 🛰️ Deploy the Helios Collector near Mercury's orbital region.
2. ☀️ Angle solar arrays toward the Sun.
3. 🌡️ Check thermal margin.
4. 🔴 Authorize laser transfer to Aphrodite Relay.
5. 🎯 Confirm relay alignment.
6. 🌌 Route energy to Gaia Earth Receiver.
7. 📡 Convert laser power to microwave downlink.
8. 🧲 Activate the ground rectenna.
9. ⚡ Deliver usable electricity.
10. 📊 Review energy losses and efficiency.

## ✨ Features

- 🧭 Guided 10-step mission sequence
- 🪐 Animated canvas visualization of the Sun, Mercury zone, Venus relay, Earth receiver, and ground rectenna
- 🎛️ Interactive controls for solar angle, thermal margin, relay alignment, and microwave downlink mode
- 📚 9th grade level explanations for each mission action
- 📈 Live telemetry for captured power, beam integrity, received power, and usable output
- 🔍 Final loss and efficiency review
- 📱 Responsive layout for desktop and mobile screens

## 🖥️ Run Locally

Open `index.html` directly in a browser.

For a local server:

```bash
python -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## 🗂️ Project Files

- `index.html` - app structure
- `styles.css` - layout and UI styling
- `game.js` - simulation state, interaction logic, and canvas rendering
- `assets/helios-relay-01-overview.png` - opening mission screenshot
- `assets/helios-relay-02-relay-alignment.png` - in-progress relay alignment screenshot
- `assets/helios-relay-03-efficiency-review.png` - final efficiency review screenshot
- `assets/helios-relay-04-mobile.png` - mobile layout screenshot
- `LICENSE` - MIT license

## 🌍 Deployment

This is a static site, so it can be hosted with GitHub Pages, Netlify, Vercel, Cloudflare Pages, or any basic static file host.

## 📜 License

MIT License. See `LICENSE` for details.
