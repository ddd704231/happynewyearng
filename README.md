# 복많이받양

An independent internet post office for making, sending, and collecting 2027 New Year cards. The visual direction is a soft chalk drawing on textured paper: white lambs glowing in a pastel blue sky, with lavender and a little pink near the horizon.

- `src/art/`: the painted pictures. They are see-through, so the paper colour of a card becomes its sky.
- `tools/paint.py`: paints every picture in `src/art/` from the outlines in `src/lambShapes.ts` and `tools/letterShapes.ts`.
- `public/grain.webp`: the weave of the paper, laid over every colour.
- `src/Scene.tsx`: the land of the card pictures. `src/sheep.ts` says which lambs stand in it, and `src/Flock.tsx` draws them and lets them be dragged, resized and turned.
- `src/Lettering.tsx`: the greeting, one picture for each syllable. `src/Snow.tsx`: the falling snow.
- `src/rolling.ts`: the lamb rolling a snowball. `src/SnowField.tsx`: its page and the wishes inside.
- `src/Parade.tsx`: the cards drifting across the home page.

The lambs are original drawings.

## Get started

```bash
npm install
npm run dev
```

## Features

- Korean landing page, card studio, and card collection
- A snowball to roll with a lamb; the wish inside can go straight onto a card
- Three card pictures with live text, type, paper, ink, alignment, and photo controls
- A moon or shooting stars for the sky
- Lambs that can be moved, resized, tilted, flipped, recoloured, added and removed on the card
- Full-size preview, PNG download, and shareable card links (links leave out uploaded photos)
- Save cards locally and reopen them for editing

Cards and uploaded images are stored in the current browser's `localStorage`. A card is shown to other visitors only after its sender presses 모두에게 보여주기, and never with a photo.

### Everyone's cards

Shown cards live in the Firestore collection `cards` (`src/everyone.ts`). `firestore.rules` holds the rules; after changing them, paste them into Firebase > Firestore Database > Rules and publish. Each card is locked with a key that stays in the sender's browser, so only that browser can take it down. To remove someone else's card, delete it in the Firebase console. `VITE_WALL_HOST` points a build at a local Firestore emulator.

## Checks

```bash
npm run build
npm run lint
```

## Publishing

Every push to `main` builds the site and publishes it to GitHub Pages (`.github/workflows/deploy.yml`). In the repository settings, Pages must use GitHub Actions as its source.

## Type

Korean text is set in Eulyoo1945 (© Eulyoo Publishing Co.). Its license allows use on web pages but not embedding, so no file is included: it shows only where it is installed, and Nanum Myeongjo stands in elsewhere. The big greeting uses the outlines of Nanum Myeongjo ExtraBold, and the opening greeting is Courier Prime. Everything but Eulyoo1945 comes from Google Fonts.

## Opening fireworks

`src/fireworks.ts` draws the show on a canvas and `src/Intro.tsx` puts it over the home page. It plays on every visit to the home page, and is skipped for shared card links and for people who prefer reduced motion.
