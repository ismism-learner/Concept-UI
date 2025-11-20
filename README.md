# Concept Weaver

A local web application for mapping philosophical concepts with dynamic animations, inspired by ComfyUI.

## How to Run

Because this application uses modern JavaScript ES Modules, **you cannot simply double-click `index.html`** to open it in most browsers (Chrome/Edge) due to security restrictions (CORS policies on `file://` protocol).

You must run a simple local web server. Here are two easy ways to do it:

### Option 1: Using Python (Pre-installed on most Macs/Linux)

1. Open your terminal/command prompt.
2. Navigate to this folder.
3. Run the command:
   ```bash
   python3 -m http.server
   ```
   (or `python -m http.server` on Windows)
4. Open your browser and go to: [http://localhost:8000](http://localhost:8000)

### Option 2: Using VS Code "Live Server"

1. Open this folder in VS Code.
2. Install the **Live Server** extension.
3. Right-click `index.html` and select "Open with Live Server".

## Features

*   **Infinite Canvas**: Pan (Right-click drag / Middle-click drag) and Zoom (Scroll wheel).
*   **Nodes**: Double-click text to edit. Right-click to add/remove ports.
*   **Linking**: Drag from an Output Port to an Input Port to connect.
*   **Grouping**: Select multiple nodes and click "Group Selection".
*   **Animations**: Select nodes and apply physics animations (Circular, Infinity, Chaos, etc.).
*   **Save/Load**: Export your graph to JSON and load it back later.
