# Void Warden

A portrait **3D dark-fantasy Action RPG** built with **Expo SDK 58** and **Three.js WebGL2** (via Expo DOM components), engineered to run **100% inside Expo Go on iPhone** with zero Mac required — and cloud-ready for **EAS Build → TestFlight**.

## Highlights

- **True 3D Isometric Dark-Fantasy Arena**: Procedural weathered dungeon flagstones with bump mapping, flickering brazier torches with warm dynamic point lights, crimson lava rim fissures, and ruined monoliths rising out of an emerald subterranean chasm.
- **Fluid Mobile ARPG Controls**: Floating touch-drag runic joystick (touch anywhere), automatic frost-bolt kiting, and instant zero-delay skill casting.
- **5 Signature Skills & Diablo HUD**:
  1. **Star Volley** — 5-arrow piercing sapphire fan
  2. **Glacial Rupture** — Cascading 3D erupting ice-crystal spires
  3. **Void Singularity** — Implosive astral vortex that pulls enemies in and detonates
  4. **Phantom Blink** — High-speed dodge dash with invulnerability frames
  5. **Crimson Vial** — Instant heal + Aether Surge haste
  - Flanked by animated **Crimson Health** and **Cobalt Mana** globes, circular **Minimap**, and **3D floating damage numbers**.
- **3-Stage Rift & Boss Fights**: Battle Crypt Skeletons, Ember Thralls, Obsidian Reavers, loot a **Gilded Relic Chest** for instant level-ups, and face **Vaelgor, Cinder Sovereign** (winged 3D dragon boss with red ground-circle meteor slams and crimson breath lane telegraphs).
- **Live 3D Armory / Inventory**: Smoothly glides the camera into a close-up 3D hero showcase (drag to rotate 360°) where equipping new Weapons, Armor, Relics, and orbiting 3D Familiars immediately updates the hero's 3D bow, spiked crown, cloak, and pet.
- **Native iPhone Integration**: Real Taptic Engine feedback (`expo-haptics`), `AsyncStorage` persistence, and procedural Web Audio dark-fantasy SFX.

## Run on Your iPhone with Expo Go (No Mac Needed)

```bash
npm install
npx expo start --tunnel
```

Scan the QR code with the **Expo Go** app on your iPhone (or run `npx expo start --web` to play in your browser with WASD/Arrows + `1`–`4` / `Space`).
