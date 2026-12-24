# portfolio-showcase

Personal portfolio site for **Nikola Čučuković**, a Front-End Developer: an old pop-up storybook, bound in green leather, lying on the counter of an old shop. Its five spreads unfold into places that can be explored in 3D. Frontend only - no backend, no router.

## Stack

- **[React 19](https://react.dev/)** - all text, links and the contact form
- **[Three.js](https://threejs.org/)** - the 3D book, loaded on demand in its own chunk
- **[Vite 8](https://vite.dev/)** - dev server, build and prerendering
- **[Tailwind CSS 4](https://tailwindcss.com/)** - configured in CSS via the `@theme` block in `src/index.css` (no `tailwind.config.js`)
- **[Fontsource](https://fontsource.org/)** - self-hosted fonts (Libre Caslon Text and Cabin for the interface; Cormorant Garamond and UnifrakturCook on the pages of the 3D book)

## Getting Started

Requires Node `>=24` (see `.nvmrc`).

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) (Vite's default port — check the terminal output if it picks another).

## Scripts

| Command           | Description                          |
| ----------------- | ------------------------------------ |
| `npm run dev`     | Start the Vite dev server            |
| `npm run build`   | Production build to `dist/`          |
| `npm run preview` | Preview the production build locally |
| `npm run lint`    | Run ESLint                           |

## Two editions

The same prerendered HTML is shown in one of two ways:

- **Book** - the 3D world with the text on a dark green panel beside it. Used where WebGL 2 is hardware backed and reduced motion is not requested.
- **Plain** - an illustrated page. Used otherwise, without JavaScript, and by choice from the masthead.

An inline script in `index.html` picks the edition before first paint by setting `data-edition` on `<html>`.

| Address                  | Place                                         |
| ------------------------ | --------------------------------------------- |
| no hash                  | The closed book                               |
| `#top`                   | The parliament on the river (about)           |
| `#works`, `#works/<slug>` | The village, one house per project           |
| `#skills`, `#skills/<slug>` | The guildhall, one room per discipline     |
| `#open-source`, `#open-source/<slug>`, `#ledger` | The harbour: ships, and a window for every day of the GitHub year |
| `#contact`               | The post house at night                       |

## Structure

```
index.html            Metadata, structured data, edition choice
src/
  main.jsx            Hydration and the prerender entry
  App.jsx             Composition of masthead, stage and leaves
  edition.js          Edition and hash route state
  use-ledger.js       GitHub contributions
  index.css           Tailwind import, design tokens, component styles
  data/projects.js    Projects, skills, repositories and figures
  data/drafts.js      Unconfirmed text; never imported, so it stays out of the build
  data/places.js      The map: which place, house, room or ship shows what
  components/         HTML sections; stage.jsx hosts the 3D world
  world/              The 3D world, plain three.js, no React
    world.js          Lifecycle, navigation, picking, render loop
    book.js           Cover, page blocks and page turning
    stage.js          Pop-up folding and moving parts
    kit.js            Paper geometry helpers
    shaders.js        Engraved paper, water, fog, leather and polished wood
    places/           One file per spread
public/img/plates/    Stills of the five places (kept, not shown in the shopfront design)
```

If a scene changes noticeably, capture its still in `public/img/plates/` again (1600 x 900).

## Deployment

Build with `npm run build`; the static output in `dist/` can be served by any static host.
