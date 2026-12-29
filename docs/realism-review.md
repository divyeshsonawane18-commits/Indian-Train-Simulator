# Mumbai Central–Virar visual realism candidate

Branch review only; not a release. Benchmark: founder-supplied reel, used to identify generic visual-quality opportunities, not to copy another game's assets, levels, or artwork.

## Approach
- Retain the current Three.js geometry/streaming, high and light modes, and Canvas fallback. Physics, alignment, controls, weather state, train models, audio, and station sequence are not changed.
- Improve local formation and ballast continuity by using the already-bundled ballast texture with separate tiling; in Canvas, sample an independent ground-only mip chain in the existing scanline, bounded by the formation width. Retain fallback grain if the image is unavailable.
- Add visual-only maintenance drain covers outside the west running road between stations, using existing instancing pools in Three.js. Provide equivalent perspective detail in Canvas. Add platform plinth and paving seams. No survey claim is made for these illustrative elements.
- Update script-cache keys for both renderers. No external runtime requests or incremental paid services.

## Engine and asset direction
The current architecture already streams 240 m chunks, instances static geometry, and uses dynamic shadow maps in high mode. Preserve this until device profiling establishes a concrete bottleneck. A renderer rewrite risks the existing route and operating logic; it will not itself improve asset accuracy.

Blender (4.3.2 available in the development environment) is recommended as the authoritative pipeline for accurately measured train shells, bogies, pantographs, catenary and station structures. Use independently sourced or user-owned reference photographs, preserve the train's current metre-scale anchors and animation joints. Meshy is a candidate for organic props, foliage and secondary background art; generated geometry must be checked for topology, scale, and texture quality in Blender. No Meshy generation or credit use authorized or initiated. Aim initially for GLB LOD0 25–50k triangles per detailed lead car, LOD1 10–15k, LOD2 2–5k; reuse meshes/materials across 12 cars and validate on phones before raising budgets. These are proposed targets, not measured current budgets. Confirm licensing before redistribution.

## Validation
`node --test tests/*.cjs` runs the existing simulation suites. `node tools/realism-smoke.cjs dist candidate /tmp/railpilot-renders` requires optional `@napi-rs/canvas` and renders five actual Canvas scene frames at 0, 2.3, 10.7, 42 and 56 km in clear, rain and haze; checks rendering does not mutate simulated state. It also builds and streams the actual Three.js scene using an instrumented non-GPU renderer. Test frames are static representative views, not an entire driven journey. Actual local-browser GPU test was blocked by an incomplete Chromium installation. Hosted staging, visual hardware rendering, device performance, and independent QA remain release gates. Do not merge or deploy production before approval.
