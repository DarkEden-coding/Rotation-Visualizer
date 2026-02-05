# Interactive Function Visualization Tool

An exploratory React/Vite playground for designing and inspecting solids of revolution, built with modern 2D plotting and 3D rendering pipelines.

## Overview

- Dual-mode control surfaces let you switch between a quick single-function revolve (`simple` mode) and a full multi-curve exploration with flood-fill driven region selection (`advanced` mode) described in [`src/App.tsx`](src/App.tsx:13).
- The sidebar UI handles domain or view toggles, axis selection, and function management while wiring everything back into the visualizers (`src/components/Sidebar.tsx:28`, [`src/components/FunctionManager.tsx:14`).
- Plotting is handled via a bespoke SVG renderer for the 2D profile (`src/components/Plot2D.tsx:32`) and a Three.js-powered canvas for the 3D surface (`src/components/Plot3D.tsx:80`).

## Key Features

- **Simple Revolutions:** Enter a single function, pick an axis, adjust offsets, and generate a dynamic profile-to-lathe surface (`src/components/Plot2D.tsx:32`, `src/components/Plot3D.tsx:80`).
- **Advanced Region Detection:** Flood-fill enclosed areas bounded by multiple functions, show selection feedback, and toggle custom axes while keeping 2D/3D views synchronized (`src/lib/math-utils.ts:15`).
- **Configurable Visualization:** Choose 2D vs 3D vs split layouts, wireframe rendering, and interactive orbit controls powered by [`@react-three/fiber`](package.json:12) and [`@react-three/drei`](package.json:12).
- **Function Palette:** Add or remove curves, set colors, and enforce a minimum of two functions before region detection is enabled (`src/components/FunctionManager.tsx:14`).

## Getting Started

### Prerequisites

1. Node.js (v18+ recommended)
2. Python 3.10+ for the supporting test suite

### Installation

```bash
npm install
```

### Running the App

```bash
npm run dev
```

The Vite dev server will serve the UI on `http://localhost:5173` by default. Use the controls in the sidebar to switch modes, add functions, or explore domains while watching the linked 2D/3D views update.

## Development Notes

- **Entry Point:** [`src/main.tsx`](src/main.tsx:1) wraps the app with the `ThemeProvider` before rendering `App`.
- **State & Actions:** Core visualization logic lives in [`src/App.tsx`](src/App.tsx:13) with hooks for domain clamping, point generation, and region selection (`floodFillRegionHighRes` in `src/lib/math-utils.ts:15`).
- **2D Canvas:** [`src/components/Plot2D.tsx`](src/components/Plot2D.tsx:32) offers mouse wheel zoom, drag panning, click-to-select, and selection indicators with gradients/glows for visual polish.
- **3D Surface:** [`src/components/Plot3D.tsx`](src/components/Plot3D.tsx:80) creates photoreal lighting, axis helper lines, and the revolution mesh built via geometry utilities (`src/lib/geometry-utils.ts:10`).
- **Styling Helpers:** Utility `cn` function merges Tailwind merges and clsx from [`src/utils/cn.ts`](src/utils/cn.ts:1).

## Testing

Frontend build verification:

```bash
npm run build
```

Python region detection regression tests (drive the algorithms in `tests/test_region_detection.py:1`):

```bash
python -m pytest
```

## Directory Overview

| Area | Description |
| --- | --- |
| [`src/components/Sidebar.tsx`](src/components/Sidebar.tsx:28) | Control center for mode toggles, view options, and axis settings. |
| [`src/components/Plot2D.tsx`](src/components/Plot2D.tsx:32) | Responsive SVG plotting with zoom, pan, and region feedback. |
| [`src/components/Plot3D.tsx`](src/components/Plot3D.tsx:80) | Three.js rendering of lathed surfaces plus helper grids and gizmos. |
| [`src/lib/math-utils.ts`](src/lib/math-utils.ts:15) | Math-heavy helpers for point generation, line parsing, and region detection. |
| [`src/lib/geometry-utils.ts`](src/lib/geometry-utils.ts:10) | Geometry builders for revolutions around arbitrary axes. |
| [`tests/test_region_detection.py`](tests/test_region_detection.py:1) | Experimental Python suite for validating the enclosed region logic. |

## Technology Stack

- **Frontend:** React 19, TypeScript, and Tailwind CSS + `clsx`/`tailwind-merge` for styling logic. (`package.json:12`)
- **3D Rendering:** `@react-three/fiber`, `@react-three/drei`, and `three` drive the immersive surface views. (`package.json:12-23`)
- **Math:** `mathjs` supplies expression parsing/evaluation across the React UI. (`package.json:18`)
- **Tools:** Vite + `@vitejs/plugin-react` for fast bundling and `vite-plugin-singlefile` for optional exporters. (`package.json:6-34`)

## Contributing

Pull requests and issue reports are welcome. Start by running the dev server, adding a test or improvement, and submitting a PR describing the expected behavior.

## License

This project does not currently specify a license. Please consult the repository owner before reusing the code.
