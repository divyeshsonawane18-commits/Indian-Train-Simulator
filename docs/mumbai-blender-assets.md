# Mumbai Central–Virar: Blender realism pass

Original, game-ready geometry authored with Blender 4.3.2 by `assets/blender/generate.py`, exported to `dist/blender-mumbai-data.js`. Regenerate from repository root with `blender -b -t 4 -P assets/blender/generate.py`. The script also saves an editable .blend file locally. Dist geometry is ~296 KB uncompressed.

- Two rolling-stock detail meshes: local driving cab and intermediate EMU coach. Existing textured body, doors, wheels, lights, pantograph, couplers, movement and controls are retained. New details include roof louvers, metal rain gutters, underframe boxes, pipework and cab fittings. Near-field visibility is bounded (55/100 m).
- Seven canopy lattice and seven facade detail kits, including Mumbai Central, Dadar, Bandra, Andheri, Borivali and Virar. Shared geometry/material and existing station instancing limit draw calls. These are approximate, original real-world-inspired motifs, not verified survey models or replicas of another simulator.
- Canvas fallback projects the same mesh triangles for nearby roof, cab and station views; the existing underframe art remains in Canvas to avoid painter-order overlap. Underframe mesh upgrades are exclusive to Three.js. Far-field rendering remains unchanged. Door state, train speeds, platform clearances, track alignment and signalling are untouched.
- Test with `node --test tests/*.cjs`; native Canvas and Three.js scene smoke via `node tools/realism-smoke.cjs dist blender /tmp/rp-blender-qa`. The Three.js test is scene construction, not real GPU performance.

No paid assets, new dependencies, or production changes. Staging review required before merge or publication.
