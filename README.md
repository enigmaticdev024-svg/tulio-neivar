# Tulio Neivar — Portfolio

Immersive single-page 3D portfolio: six full-screen Three.js scenes driven by wheel / swipe / keyboard,
with a synced typographic UI layer.

```bash
npm install
npm run dev       # http://127.0.0.1:5280
npm run build     # → dist/
npm run preview   # http://127.0.0.1:5281
```

## Edit your content
Everything you'll want to change is in **`src/content.js`** (lines marked `TODO`):
name, taglines, about text, projects, manifesto statements, contact links.
Wrap words in `*asterisks*` to render them dimmed. That two-tone contrast is the site's typographic signature.

Project videos: drop `.mp4` files in `public/videos/` and set `video: '/videos/name.mp4'`.
Without a video, a gradient in the project's `accent` colour is shown, and the 3D Works scene is tinted to match.

## Scenes
| # | Scene | 3D | File |
|---|-------|----|------|
| 0 | Hero | Glass crystal, glowing core, light rods, dust | `src/scenes/s0-hero.js` |
| 1 | About | Shader water with cursor ripples, monoliths, moon | `src/scenes/s1-about.js` |
| 2 | Works | Orbiting metal cubes, accent-coloured core | `src/scenes/s2-works.js` |
| 3 | Manifesto | Falling petals, gate ring ("keep scrolling") | `src/scenes/s3-manifesto.js` |
| 4 | Rings | Gyroscope rings that align on arrival | `src/scenes/s4-rings.js` |
| 5 | Footer | Noise planet, starfield, contact links | `src/scenes/s5-footer.js` |

## Architecture
- `src/core/renderer.js`: renderer, camera, loop, FPS, pause when tab hidden
- `src/core/sceneManager.js`: GSAP Observer → step navigation, camera travel, progress bar
- `src/scenes/world.js`: stations along −Z, Catmull-Rom camera path, fog/colour blending
- `src/ui/*`: loader (`/` bar), text FX (SplitText + scramble hover), cursor, works overlay, manifesto gate, synthesised audio

Controls: wheel / swipe / ↑↓ / PageUp/PageDown / Space / Home / End. In Works: ←/→, Esc.
`prefers-reduced-motion` is respected.

Fonts: Inter Tight + JetBrains Mono (Google Fonts, free).
