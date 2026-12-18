# FORMA

FORMA is a local-first workout planner and training journal with a responsive, iPhone-oriented interface.

## Run locally

Use Node.js 20 or newer and run

```sh
npm start
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). No dependency installation or build step is required. Set `PORT` to choose another port.

## Tests

```sh
npm test
```

Tests cover workspace data, calculations, draft creation, and Home Screen assets.

## GitHub Pages and Home Screen

Publish the repository root using GitHub Pages. Relative paths support a site root or project subdirectory. Navigation uses URL fragments.

The manifest requests standalone display. On iPhone, use Safari’s Share menu and Add to Home Screen. The supplied artwork is preserved in `assets/forma-icon-source.png` and resized without cropping for the 180, 192, and 512 pixel icons. The service worker caches the app shell for offline use after a successful initial load. Increment the cache version in `sw.js` when changing the shell for a release.

## Data and behavior

- Workouts, custom exercises, history, preferences, and the active draft are stored in the browser’s localStorage.
- The original `dummibell.workspace.v1` storage key is retained so existing workspaces load after the rebrand.
- Profile settings provide JSON export and import for backup and transfer.
- Weights are stored in kilograms and displayed in the selected unit. Volume sums external weight times repetitions for completed sets.
- There are no accounts or cloud synchronization. Browser data can be cleared by the device or user, so keep an export of important history.
- Press feedback uses short visual transitions and respects reduced-motion preferences. No native haptic integration is available.

## Structure

- `index.html`, `styles.css`, and `manifest.webmanifest` define the shell, design system, and installation metadata.
- `src/app.js` handles views, navigation, forms, and persistence.
- `src/data.js` contains the data model, exercise catalog, and calculations.
- `src/icons.js` contains interface icons.
- `sw.js` provides offline shell caching.
