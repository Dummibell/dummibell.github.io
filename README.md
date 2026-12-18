# Dummibell

A local-first workout planner and training journal. Dummibell includes a training dashboard, editable routines, a searchable exercise library, a set tracker with a rest timer, and progress views based on recorded sessions.

## Run locally

Install Node.js 20 or newer, then run

```sh
npm start
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). No dependency installation or build step is required. Set the `PORT` environment variable to use another port.

## Tests

```sh
npm test
```

The tests cover the initial workspace, date calculations, unit conversion, completed-set volume, draft creation, and import validation.

## GitHub Pages

The app is static. Publish the repository root using GitHub Pages from the desired branch. Relative asset paths support both a user-site root and a project-site subdirectory. Navigation uses URL fragments, so no server-side route rewrites are needed.

## Data and behavior

- The browser stores the workspace and unfinished workout in localStorage. Data is specific to the browser and site origin and can be removed by clearing browser data.
- Profile settings provide JSON export and import for backup and transfer. Import replaces the current workspace after confirmation.
- Three editable starter routines and a built-in exercise catalog are provided. Training statistics begin empty.
- Weights are stored in kilograms and displayed in the selected unit. Volume is the sum of external weight times repetitions for completed sets. Bodyweight sets may be recorded with zero external weight.
- Session duration measures elapsed time from starting to finishing, including any time spent away from the app. A rest timer uses the selected duration.
- There are no accounts, server storage, or cloud synchronization.

## Structure

- `index.html` and `styles.css` provide the application shell and responsive design system.
- `src/app.js` handles views, navigation, forms, and local persistence.
- `src/data.js` contains the data model, starter catalog, and calculations.
- `src/icons.js` contains the interface icons.
- `assets/` contains the brand mark and custom training illustration.
