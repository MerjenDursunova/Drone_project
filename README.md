# Drone Swarm Visualization Project

## Overview

This repository contains a drone swarm visualization and control system built with two main components:

1. **Web Dashboard (`DV/`)**
   - A browser-based interface for monitoring drone state, sending AI-driven text commands, and visualizing data.
   - Includes a fallback Three.js display and integration with a Unity WebGL build.

2. **Unity Project (`data_visualization/`)**
   - The Unity scene and C# scripts that render the drone swarm in 3D.
   - Contains the WebGL bridge and runtime interaction layer.

Together, the system supports CSV-driven data loading, real-time runtime state updates, AI command parsing, and optional Unity WebGL visualization.

---

## Repository Structure

- `DV/`
  - `index.html` — Main web entry point for the dashboard.
  - `style.css`, `drone-data-display.css` — UI styling and layout.
  - `drone-data-display.js` — Drone list rendering, state display, and modification highlights.
  - `runtime-data-store.js` — Single source of truth for all drone state data.
  - `ai-drone-controller.js` — Natural language parser and action executor for drone commands.
  - `app.js` — Main web app bootstrap, Unity communication, event wiring, and fallback handling.
  - `ai-drone-controller.js` — Handles commands such as spawning drones, setting battery, and updating drone parameters.
  - `UnityIntegration.cs` — Unity-side C# bridge for receiving JSON commands and controlling drone GameObjects.
  - `drones1.csv` — Example dataset used to initialize drone states and timepoints.
  - `Build/` — Unity WebGL build output used by the browser dashboard.
  - `TemplateData/` — Unity WebGL template assets.

- `data_visualization/`
  - `Assets/` — Unity assets and script files.
  - `Packages/manifest.json` — Unity package manifest.
  - `ProjectSettings/` — Unity project settings.
  - `Library/`, `obj/` — Generated Unity build and editor cache data (ignored by Git).
  - `data_visualization.sln` — Visual Studio solution for Unity C# scripts.
  - `unity_bridge.js` — JavaScript helper functions for sending data to Unity WebGL.
  - `unity_bridge.js` is a second integration layer and is used when the Unity build exposes `SendMessage` targets.

---

## Key Features

- `CSV -> Runtime Data Store`
  - Loads the drone dataset from `DV/drones1.csv`.
  - Converts each row into timepoint-based drone state entries.
  - Stores battery, position, velocity, rotation, detection range, signal intensity, video feedback, and swarm/task metadata.

- `AI Command Parsing`
  - Accepts natural-language commands from the chat input box.
  - Supports commands such as:
    - `spawn drone at 10,20,30`
    - `set drone 1 battery to 50% at TP2`
    - `assign drone 1 to swarm 2`
    - `query drone 1 battery at TP3`
  - Translates commands into state updates in `RuntimeDataStore`.

- `Live Data Display`
  - Renders all drones and timepoint entries in a grouped UI.
  - Highlights modified values and shows current battery, position, signal, and detection range.
  - Supports expand/collapse of drone data cards.

- `Unity WebGL Integration`
  - Uses `Build/webgl.loader.js` and `createUnityInstance(...)` to load the Unity visualization.
  - Sends messages to Unity via `SendMessage()` to control the 3D drone representation.
  - Falls back to a browser-based visualization if Unity fails to load.

- `Interactive Runtime Updates`
  - Updates are stored in one shared source of truth.
  - UI cards refresh after AI command changes, and modifications are tracked.
  - Both the web dashboard and Unity can consume the same runtime state.

---

## Setup Instructions

### Prerequisites

- Unity Editor (recommended version: latest 2021.x or later)
- A modern web browser with WebGL support
- Optional: `python3` or another static server for local testing

### Running the Web Dashboard

1. Open a terminal in the `DV/` directory.
2. Start a static HTTP server because Unity WebGL usually requires files to be loaded over HTTP.

Using Python 3:

```bash
cd /path/Drone_project/DV
python3 -m http.server 8000
```

3. Open your browser and visit:

```text
http://localhost:8000/index.html
```

4. The page will attempt to load the Unity WebGL build. If Unity does not load, the app will automatically fall back to the browser visualization.

### Opening the Unity Project

1. Open the `data_visualization` folder in Unity Hub.
2. Let Unity import assets and packages.
3. Open the main scene that contains the drone visualization and `DroneManagerWeb` GameObject.
4. Assign the `dronePrefab` and `dronesParent` references in the `DroneManagerWeb` inspector to enable spawn control.

---

## Usage

- Use the **chat input** on the right panel to send commands.
- The app loads state from `DV/drones1.csv` on startup.
- `DroneDataDisplay` shows data for each drone and all timepoints.
- The web UI updates when the AI controller modifies any drone property.
- Unity receives control commands through the WebGL bridge when available.

### Example Commands

- `spawn drone at 10,20,30`
- `set drone 1 battery to 75% at TP2`
- `set drone 2 detection range to 45`
- `assign drone 3 to swarm 2`
- `list drones`
- `query drone 1 battery at TP2`

---

## Technical Architecture

### Data Flow

1. `DV/ai-drone-controller.js` parses natural language input.
2. `DV/runtime-data-store.js` stores drone states by `DroneID` and `TimePoint`.
3. `DV/drone-data-display.js` renders the runtime store into HTML.
4. `DV/app.js` coordinates Unity communication, data loading, and fallback behavior.
5. `DV/UnityIntegration.cs` accepts JSON commands from JavaScript and acts on the Unity drone objects.

### Important Components

- `RuntimeDataStore` — central data store for runtime state.
- `DroneDataDisplay` — UI rendering engine for drone state and modifications.
- `AIDroneController` — command parsing engine and action dispatcher.
- `DroneManagerWeb` — Unity side command receiver.
- `unity_bridge.js` — browser-to-Unity helper functions.

---

## Future Improvements

- Add a full drone selection UI instead of only chat commands.
- Add full real-time synchronization between Unity and the runtime store.
- Expand AI command support for more advanced mission planning.
- Add persistence export/import for modifications.
- Improve fallback browser visualization with interactive 3D controls.

---

## License

Add your preferred open source license here, such as `MIT`, `Apache-2.0`, or `GPL-3.0`.
