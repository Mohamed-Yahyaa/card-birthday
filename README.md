# card-birthday

A cinematic, interactive birthday surprise built with Next.js, React Three Fiber, and GSAP. It plays out over eight connected scenes inside one persistent 3D world:

1. **The gift**: a velvet box with a champagne bow. Clicking it opens the lid and a beam of light pours out of the box.
2. **The heart**: a glossy heart with a heartbeat and orbiting light, then the recipient's name is revealed.
3. **The announcement**: a movie-title reveal of "It's your birthday!" with light rays, confetti, and floating hearts.
4. **The cake**: a three-tier cake with animated flames. You can tap single candles or blow them all out with a button or the microphone, and a magical particle swirl follows.
5. **The balloons**: physics-style balloons that drift away from the cursor. Popping them reveals hidden wishes.
6. **The memories**: a Polaroid gallery with smooth scrolling. Each photo opens a full-screen view with its caption, date, memory, and message.
7. **The letter**: the wax seal breaks, the envelope opens, and a handwritten letter writes itself.
8. **The celebration**: giant "Happy Birthday" lettering, a party-hat teddy, fireworks, and a replay button.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
```

## Personalize it

Everything lives in **`src/config/birthday.config.ts`**:

| What | Field |
| --- | --- |
| Recipient / sender names | `recipientName`, `senderName` |
| Every line of text | `intro`, `heart`, `announcement`, `cake`, `balloons`, `letter`, `finale` |
| Hidden balloon wishes | `balloons.wishes` |
| Photos + captions, dates, memories, messages | `memories.photos` |
| Candle count | `candles` |
| Cake look | `cake.style`: `"blush"`, `"vanilla"` or `"chocolate"` |
| Background music | `music.src` (leave empty for the built-in music-box melody) |
| Colors | `theme` |

Strings can use `{name}` and `{sender}`; they're filled in automatically.

**Without editing anything**, you can change the names from the link: `https://your-site/?to=Layla&from=Omar`.

### Photos

Put real photos in `public/memories/` (JPG or WebP, roughly 1200px on the long edge is plenty) and point each `memories.photos[].src` at them, e.g. `"/memories/beach.jpg"`. The `memory-*.svg` files are abstract placeholders. Replace them with your own images before sharing.

### Music

Drop an `.mp3` into `public/audio/` and set `music.src: "/audio/your-song.mp3"`. Audio only starts after the first interaction (opening the gift), and the HUD has separate music and sound-effect toggles.

## How it's built

```
src/
  config/birthday.config.ts   ← all personalization
  components/
    Experience.tsx            ← scene state, overlays, loader, flash
    three/                    ← the 3D world (one persistent <Canvas>)
      Stage.tsx               ← lights, environment, post-processing, scene slots
      SceneSlot.tsx           ← GSAP-driven enter/exit presence per scene
      CameraRig.tsx           ← cinematic camera moves + parallax + scroll drift
      Backdrop.tsx            ← shader sky that morphs between scene moods
      GiftBox, Heart3D, Cake, Balloons, Envelope, Mascot, Confetti, …
    scenes/                   ← per-scene typography and controls (GSAP timelines)
    ui/                       ← magnetic buttons, HUD, lightbox, split text
  lib/
    store.ts                  ← zustand story state
    audio.ts                  ← Web Audio music box + synthesized sound effects
    useBlowDetector.ts        ← microphone breath detection
```

- **Transitions**: the canvas never unmounts. Each scene's objects animate in and out through `SceneSlot`, while the camera flies between shots and the backdrop shader morphs colors, so scenes transform into each other instead of cutting.
- **Performance**: the device tier (high/medium/low) sets particle counts, pixel ratio, geometry detail, and whether bloom runs. `PerformanceMonitor` steps quality down if the frame rate drops. All geometry is procedural, so there are no model downloads.
- **Accessibility**: `prefers-reduced-motion` is respected, the progress dots and controls are keyboard-reachable buttons, the lightbox supports Esc and arrow keys, and split text keeps the full sentence available to screen readers.
- **No WebGL?** The story still works with a static gradient background.
