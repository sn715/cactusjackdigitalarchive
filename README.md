# Cactus Jack Digital Archive

A single-page archive built from the Figma code layer "Unify Fonts And Explain Editing" in *Cactus Jack Research*. `src/App.tsx` and `src/index.css` match that layer, with four fixes marked `// Fix:` in the code.

```bash
nvm use            # Node 22 (Vite 8 needs 20.19+ or 22.12+)
npm install
npm run dev        # http://localhost:8443, also reachable from your network
```

## Assets (not in git yet)

```
public/
├── assets/
│   ├── 0a65c.png            stage background / beam texture
│   ├── b814c.png            Cactus Jack mark, top right
│   ├── utopia-orbit.png     recenter button, bottom centre
│   └── archive/01-01.jpg … 04-06.jpg   24 tile and detail images
└── fonts/
    └── Trade_Gothic_Next_LT_Pro_Cn-Regular.woff2
```

## Interactions

- **Scroll** zooms the camera into the scene; the page opens with an intro zoom to 40%.
- **Drag the background** to pan, with momentum. **Double-click** or the orbit button recenters.
- **Drag a tile** to move it. **Click a tile** (or Enter) to open the detail view; Esc or Back closes it.
- **Index** (year / discipline / artist) applies one filter: matches gather into a grid and their labels decode. Click it again, click the background, or press BACK to clear.
- **BACK** steps out one level: clears a filter, then returns a moved or zoomed view to the opening overview, then goes to the previous page if it was on this site.

Tile years, disciplines, artists, labels ("PLACEHOLDER TEXT") and detail copy are placeholders.
