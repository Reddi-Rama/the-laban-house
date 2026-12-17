# The Laban House: cinematic 3D website

React + TypeScript + a custom WebGL2 3D engine (no HTML templates), bundled with esbuild.

## See it now
Unzip and double-click `dist/index.html`. Use Chrome, Edge, Safari or Firefox.

## Put it online
Upload the contents of `dist/` to any static host (Netlify Drop, Vercel, Hostinger, GitHub Pages).

## Edit it
Needs Node 18 or newer.

    npm install
    npm run dev      # live preview
    npm run build    # writes dist/

| What | Where |
|---|---|
| Menu items, prices, order link | `src/menu.ts` |
| Headlines and story text | `src/App.tsx` |
| 3D bowl, gold box, shakes | `src/scenes/` |
| Lighting and materials | `src/gl/renderer.ts` |
| Colours and layout | `src/styles.css` |
| Photos | `public/img/` |

Fonts (Fredoka, DM Sans) load from Google Fonts; offline, a system font is used.
