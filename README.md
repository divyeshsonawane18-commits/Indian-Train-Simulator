# RailPilot India — Indian Train Simulator

**[Play the live game → railpilotindia.com](https://railpilotindia.com/)**

A free, browser-based train simulator inspired by India's Western Railway. Take the driver's seat of a Mumbai local or a Vande Bharat, operate the train yourself, or sit back and ride with Auto Drive.

**Current release: Beta 25** · December 2026

[![Vande Bharat and Gujarat Express side by side near Kelve Road in an earlier simulator build](docs/kelve-road.jpg)](https://railpilotindia.com/?drive=pass)

## Choose your journey

| Journey | Experience |
| --- | --- |
| [Vande Bharat Express — Mumbai Central to Surat](https://railpilotindia.com/) | 263 km corridor, approximately 36 minutes of gameplay; scheduled stops at Borivali, Vapi, Valsad and Navsari. |
| [Mumbai local — Churchgate to Virar](https://railpilotindia.com/?drive=local) | Approximately 60.5 km, 33 minutes and 13 selected stops on a 12-car limited-stop Western Railway local. |
| [Kelve Road overtake](https://railpilotindia.com/?drive=pass) | A 90-second scenario with Vande Bharat and Gujarat Express; switch cabs and watch the pass. |

Journey durations are approximate and depend on driving and station operations. The long routes use continuous distance compression rather than abrupt station-to-station jumps; the indicated train speed remains the simulated speed.

## What you can do

- Start from a platform with brake release, pantograph and main-breaker preparation, boarding and door interlocks.
- Drive manually with 20 km/h target-speed steps, service braking and emergency braking. The Vande Bharat can reach 160 km/h; its maximum indicated line limit is 140 km/h. Manual overspeed is shown, while stop and safety protections remain active.
- Toggle **Auto Drive** for automatic speed-zone compliance, station calls and departures.
- Explore the full or close cab, external chase, train portrait, trackside, orbit, station platform and passenger views.
- Pass through detailed Mumbai stations and independently moving adjacent trains, with route-specific railway scenery, platform passengers and announcements.
- Experience clear weather, haze and monsoon rain, speed-linked running sounds, horns, and windscreen wipers.
- Save a journey in your browser and resume it later.

### Beta 25 highlights

- Fixed the manual departure interlock at Borivali and other station calls: after boarding and brake release, **Power +** can dispatch immediately.
- Improved speed-dependent motion cues, trackside details, running sounds and adaptive rendering.
- Added a device-adaptive cab layout that fits the windscreen and dashboard on phones, tablets and desktop screens.
- Added rendering diagnostics to the pause menu for frame rate and recent scene motion.

The previous release's 4×/8×/16×/32× journey selector is no longer offered in the full-route player, which uses one continuous gameplay pace. Real-device visual speed and mobile layout quality are still being refined.

## First departure

1. Select a journey and choose **Start journey**.
2. Follow the on-screen arrow hints to prepare the train, raise the pantograph and close the main breaker.
3. Open the doors, wait for boarding to finish, close the doors and release the brake when prompted.
4. Press **Power +** to set a 20 km/h target. Continue increasing or decreasing your target speed with the corresponding controls.
5. Watch signals, speed zones and stopping indicators. You can enable Auto Drive if you prefer to ride without manual driving.

| Control | Keyboard |
| --- | --- |
| Power + (increase target by 20 km/h) | ↑ / → / W / + |
| Power down (decrease target by 20 km/h) | ↓ / ← |
| Add service braking | B |
| Release latched brake | 0 |
| Emergency brake | X |
| Close cab / full cab / train portrait | 1 / 3 / 4 |
| Orbit / cycle camera | 2 / C |
| High horn / low horn / wipers | Space / N / J |
| Timetable / pause | M / P |

On mobile, use the on-screen driving strip and camera menu. The cab adapts to portrait and landscape; a wider screen offers a larger forward view. WebGL 2 is recommended for best performance, with a Canvas compatibility renderer available.

## Run locally

The game runs directly from `dist/`. No build step, API key, or paid account is required.

```sh
git clone https://github.com/divyeshsonawane18-commits/Indian-Train-Simulator.git
cd Indian-Train-Simulator
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open http://127.0.0.1:8000/. Use Node.js 24 to run the automated tests from the repository root:

```sh
node --test tests/*.test.cjs
```

Beta 25 passed all 27 automated test suites against the production candidate. These cover station departure and interlocks, manual and automatic driving, speed selection and scene movement, continuous route presentation, signal protection, traffic, platform passenger placement, weather, assets, cameras and responsive fit. Optional rendered-pixel smoke checks use `@napi-rs/canvas`.

## Architecture

| Module | Responsibility |
| --- | --- |
| [local.js](dist/local.js), [journey.js](dist/journey.js), [sim.js](dist/sim.js) | Train physics, journey state, braking, signals and scenarios |
| [route-edit.js](dist/route-edit.js), [route.js](dist/route.js), [alignment.js](dist/alignment.js) | Continuous compressed route, speed sections and track alignment |
| [station-layouts.js](dist/station-layouts.js), [station-finish.js](dist/station-finish.js), [station-ops.js](dist/station-ops.js) | Station geometry, visual details and operating procedures |
| [world.js](dist/world.js), [fallback.js](dist/fallback.js), [trains.js](dist/trains.js) | Three.js/WebGL and Canvas rendering, rolling stock and scenery |
| [blender-mumbai.js](dist/blender-mumbai.js), [meshy-kiosk.js](dist/meshy-kiosk.js) | Game-ready Blender geometry and Meshy-assisted station assets |
| [auto-drive.js](dist/auto-drive.js), [drive-hud.js](dist/drive-hud.js), [cab-fit.js](dist/cab-fit.js) | Automatic driving, controls and responsive cockpit |
| [platform-pa.js](dist/platform-pa.js), [soundscape.js](dist/soundscape.js) | Platform announcements and spatial sound |

## Help improve RailPilot

If you enjoy the game, star this repository. Feedback from Indian railway passengers and enthusiasts is especially welcome:

- [Report route or station feedback](https://github.com/divyeshsonawane18-commits/Indian-Train-Simulator/issues/new?template=route-feedback.md)
- For visual or performance issues, include the train, location, device/browser, camera, indicated speed and a screenshot if possible.

RailPilot India is an independent simulation, not an official Indian Railways product or a training/operating tool. Track layouts, timetable, signals, rolling-stock performance and surroundings are approximations for gameplay. Use official railway sources for travel and operations.

The [route](dist/route.js) and [alignment](dist/alignment.js) sources contain reference notes. Geometry and generated artwork are bundled for the game. Third-party notices: [Three.js](dist/three-license.txt), [Inter](dist/inter-license.txt), [Barlow Condensed](dist/barlow-license.txt).
