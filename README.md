# Indian Train Simulator · RailPilot India

Drive a 12-car Mumbai local from **Mumbai Central to Virar**. Work the doors at 25 stations, watch express trains join the fast lines near Bandra and take the train across Vasai Creek.

**[Play the Mumbai local](https://railpilot-surat-beta.honedgame128.chatgpt.site/?drive=local)** · **[Drive Vande Bharat](https://railpilot-surat-beta.honedgame128.chatgpt.site/)** · **[Try the 90-second overtake](https://railpilot-surat-beta.honedgame128.chatgpt.site/?drive=pass)**

[![Western Railway slow local at Mumbai Central, captured from the simulator in Train portrait view](docs/mumbai-local.jpg)](https://railpilot-surat-beta.honedgame128.chatgpt.site/?drive=local)

**First time here?** [Start at Kelve Road](https://railpilot-surat-beta.honedgame128.chatgpt.site/?drive=pass) and choose **Start drive**. You're already moving in the Gujarat Express. Press **T** to switch to the Vande Bharat as it overtakes, or use **Camera → Trackside** to watch both trains pass.

If you enjoyed the ride, **star this repository**. Know the Western Line? [Tell us where the simulation differs from your commute](https://github.com/divyeshsonawane18-commits/Indian-Train-Simulator/issues/new?template=route-feedback.md).

## Choose a drive

| Scenario | What to try |
| --- | --- |
| [Mumbai local · 56 km](https://railpilot-surat-beta.honedgame128.chatgpt.site/?drive=local) | Start from a cold cab, watch passengers board, then make the first stop at Mahalaxmi. Try the run again in monsoon rain. |
| [20901 Vande Bharat · 263 km](https://railpilot-surat-beta.honedgame128.chatgpt.site/) | Drive to Surat via Borivali, Vapi, Valsad and Navsari. Look out for the Gujarat Express near Kelve Road. |
| [Dadar signal check](https://railpilot-surat-beta.honedgame128.chatgpt.site/?drive=signals) | Start the intercity highlights run with a red signal on the approach to Dadar. |
| [Kelve Road overtake](https://railpilot-surat-beta.honedgame128.chatgpt.site/?drive=pass) | Switch between cabs, then replay the pass from the other train. |

[![Vande Bharat and Gujarat Express side by side near Kelve Road](docs/kelve-road.jpg)](https://railpilot-surat-beta.honedgame128.chatgpt.site/?drive=pass)

## Your first departure

1. Choose **Start journey**. Raise the pantograph, wait for contact and close the main breaker.
2. Open the platform doors, wait for boarding to finish and close the doors.
3. Tap **Release brake**. In Beta 10 the train waits at **0% power** until you apply traction.
4. Tap **Power +** for the first 10% of power. Add more gradually. You can switch to **Assist** after applying power.

Starting a journey begins a fresh run. To pick up a saved trip on the same browser, use **Settings → Resume saved journey**. Standard travel runs at 8×. Select **Real time** for 1×.

| Control | Keyboard |
| --- | --- |
| Add power or braking in 10% steps | ↑ or ↓ |
| Release brake or coast | 0 |
| Emergency brake | X |
| Close cab, full desk, train portrait | 1, 3, 4 |
| Orbit the train or change camera | 2 or C |
| High horn, low horn, wipers | Space, N, J |
| Timetable, journey pace, pause | M, F, P |

On a phone, use the driving strip and the **Camera** menu. Drag in **Passenger seat**, **Inside coach** or **Station platform** to look around. **Train portrait** follows the lead car. Drag sideways to swap sides and pinch to zoom.

## Run locally

The browser loads the game directly from `dist/`. The code, models, textures, sound effects and fonts are bundled. No installation, API keys or build step are required to play the hosted game.

With Git and Python 3 installed, run the following from a terminal.

```sh
git clone https://github.com/divyeshsonawane18-commits/Indian-Train-Simulator.git
cd Indian-Train-Simulator
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local game](http://127.0.0.1:8000/?drive=local). Use a browser with WebGL 2 for the 3D renderer. The game also has a Canvas fallback.

### Test the simulation

From the repository root, run the following with Node.js 24.

```sh
node --test tests/*.test.cjs
```

The 16 test files cover journeys, brake release, signal protection, boarding, traffic, weather, sound triggers, train geometry and cameras. If `@napi-rs/canvas` is available, the stock tests also check rendered pixels.

### Explore the code

| Start here | What it does |
| --- | --- |
| [Local](dist/local.js) · [Intercity](dist/journey.js) · [Overtake](dist/sim.js) | Simulates traction, braking, changing speed limits and the passing manoeuvre. |
| [Alignment](dist/alignment.js) · [Route](dist/route.js) · [Stations](dist/station-layouts.js) | Defines station positions, speed sections, track paths and crossings. |
| [Train models](dist/trains.js) · [WebGL](dist/world.js) · [Canvas](dist/fallback.js) | Renders train bodies, moving equipment, tracks and the surrounding city. |
| [Platform calls](dist/station-ops.js) · [Audio](dist/soundscape.js) | Coordinates doors and boarding, and mixes sound relative to the camera. |
| [Interior tool](tools/coach.py) | Rebuilds the local train interior textures offline with Blender and FFmpeg. |

## About the simulation

RailPilot India is an independent browser game. Station names and the order of stops follow the corridor. Track positions, signals, train performance and scenery are approximations for play. Use official railway information for travel or operations.

The [route](dist/route.js) and [alignment](dist/alignment.js) source notes identify planning documents, bridge references and station data, including [GeoNames](https://www.geonames.org/) and Wikipedia contributors. The game uses original 3D geometry and generated artwork. Third-party notices are included for [Three.js](dist/three-license.txt), [Inter](dist/inter-license.txt) and [Barlow Condensed](dist/barlow-license.txt).
