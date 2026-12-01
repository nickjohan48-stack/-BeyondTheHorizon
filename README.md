# Beyond the Horizon

An original paper-inspired 3D adventure built with Three.js and Vite.

## Requirements

- Node.js 20.19+ or 22.12+
- npm (included with Node.js)
- A modern browser with WebGL support

## Run locally

1. Clone the repository.
2. Open a terminal in the project folder.
3. Install dependencies:

   ```bash
   npm install
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open the local URL printed by Vite (usually http://localhost:5173).

## Production build

Run:

```bash
npm run build
npm run preview
```

The production files are generated in `dist/`.

## Project structure

- `index.html` — application entry document
- `src/main.js` — Three.js scene, environment, character placeholder, animation and resize handling
- `src/style.css` — full-screen canvas layout
- `public/` — static public assets

## Current scene foundation

The scene includes layered paper mountains, trees, clouds, a river, an adventure path, a wooden bridge, rocks, flowers, a warm sun and a procedural spirit-bird placeholder. The approved final bird model will replace the placeholder in a later production phase.

## Notes

- Run `npm install` after pulling dependency changes so `package-lock.json` is regenerated and synchronized.
- Do not commit `.env` files, API keys, passwords or other secrets.
