# WILDQUEST 3D — The Lost Valley

A browser-based 3D adventure prototype built with Three.js.

## Run locally
This project uses JavaScript ES modules, so open it through a local web server (not by double-clicking index.html).

### Option A: Python local server
1. Install Python 3 if it is not already installed.
2. Open a terminal in this project folder.
3. Run: `python -m http.server 8000`
4. Open: http://localhost:8000

### Option B: VS Code
Install the Live Server extension, right-click `index.html`, and choose **Open with Live Server**.

## Controls
- WASD / arrow keys: move
- Mouse drag: rotate camera
- Space: jump
- E: collect nearby food
- F: first aid (costs 5 points)
- Shift: run
- R: reset position

## GitHub Pages
1. Create a public GitHub repository.
2. Upload `index.html`, `src/game.js`, and `README.md`, keeping the folder structure.
3. Go to Settings → Pages.
4. Select **Deploy from a branch**, branch `main`, folder `/ (root)`, then Save.
5. Wait for deployment and open the published URL.

Three.js is loaded from jsDelivr, so an internet connection is required.
