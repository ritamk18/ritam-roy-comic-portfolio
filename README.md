# Ritam Roy — Black Edition Comic Portfolio

A Spider-Verse inspired, single-page scrolling comic book portfolio built from the Google Stitch design (`Spider-Verse Comic Portfolio — Black Edition`).

## Features

- **15-Panel Comic Book Narrative**: Preserves the exact top-to-bottom comic panel geometry, diagonal `clip-path` cuts, halftone textures, speech balloons, CMYK misregistration titles, and comic sound effects (`WHOOSH!`, `POW!`, `BOOM!`, `SHIPPED!`).
- **Scroll-Triggered Panel Reveals**: Each panel stays hidden until it enters the viewport, then slides in smoothly from the left or right based on its composition and panel flow.
- **Staggered "Drawn-In" Sequences**: Inside every panel, artwork, sound effects, speech bubbles, and interactive controls reveal sequentially for a kinetic comic-page feel.
- **Accessible Motion**: Respects `prefers-reduced-motion: reduce` by displaying all panels and inner content immediately without sliding or motion delays.
- **Interactive Case Studies & Contact Signal**: Click any Case Study panel (Issues #01–#03) to open the 4-panel Issue Reader modal with Prev/Next navigation, or open the Contact Signal dialog from the About Me diamond panel.
- **Responsive Design**: Adapts seamlessly from desktop (`1280px+`) diagonal multi-column spreads to a clean single-column mobile strip (`375px+`).

## Project Structure

```text
ritam-roy-comic-portfolio/
├── index.html          # 15-panel comic portfolio & interactive modals
├── styles.css          # Comic clip-paths, halftone textures, scroll & stagger transitions
├── script.js           # IntersectionObserver reveals, scroll-spy nav, modal logic
├── assets/
│   └── images/         # Illustrated Spider-Verse comic panel & case study artwork
└── README.md
```

## Running Locally

Since this is a zero-build static site, you can serve it locally with any static HTTP server:

```bash
# Option 1: Node.js (npx serve)
npx serve .

# Option 2: Python 3
python -m http.server 8080
```

Then open `http://localhost:3000` (for `serve`) or `http://localhost:8080` (for Python) in your browser.
