# Video Workspace

All projects, shared assets, and packs organized cleanly with every import, texture, audio, and script path updated and verified.

## Structure

```text
video/
├── node_modules/                 # Shared Three.js dependency (do not move)
├── package.json
├── package-lock.json
├── packs/
│   ├── Goretska-Pack/            # Extracted skills & reference pack
│   └── Goretska-Pack.zip         # Original archive (kept intact)
└── projects/
    ├── roblox/
    │   ├── v1_arcane_climax/     # Roblox-style 3D Arcane Climax (v1)
    │   └── v2/                   # Roblox-style v2 (uses v1 timeline.js & tex/)
    ├── rick_edison/
    │   ├── threejs/              # 3D Stickman Edison reel (hosts shared master.wav)
    │   ├── cinema_25d/           # 2.5D parallax cinema cut
    │   └── keyframed_60fps/      # Pure-code 60fps keyframe cut
    ├── ep01_clone/               # EP. 1 Clone Comedy (60fps)
    └── style_showcases/
        ├── v1/                   # 3-style Three.js showcase (uses rick_edison/threejs src)
        └── v2/                   # 6-style Midnight Heist showcase (uses rick_edison/threejs src)
```

## Running Scripts

Run all commands from the workspace root (`video/`) so the local server resolves `node_modules/` and cross-project assets:

| Project | Command | Output |
| --- | --- | --- |
| Roblox v1 | `python projects/roblox/v1_arcane_climax/tools/render_threejs.py --render` | `projects/roblox/v1_arcane_climax/out/roblox_arcane_climax_threejs_9x16.mp4` |
| Roblox v2 | `python projects/roblox/v2/tools/render_v2.py --render --audio projects/roblox/v1_arcane_climax/assets/audio/master.wav` | `projects/roblox/v2/out/roblox_v2_9x16.mp4` |
| Rick Edison (3D) | `python projects/rick_edison/threejs/tools/render.py --render` | `projects/rick_edison/threejs/out/rick_edison_threejs_9x16.mp4` |
| Rick Edison (2.5D) | `python projects/rick_edison/cinema_25d/tools/render_film.py --render` | `projects/rick_edison/cinema_25d/out/edison_cinema_25d_9x16.mp4` |
| Rick Edison (60fps) | `python projects/rick_edison/keyframed_60fps/tools/render_kf.py --render` | `projects/rick_edison/keyframed_60fps/out/edison_pure_code_keyframed_60fps_9x16.mp4` |
| EP. 1 Clone | `python projects/ep01_clone/tools/render.py --render` | `projects/ep01_clone/out/ep01_clone_homework_60fps_9x16.mp4` |
| Style Showcase v1 | `python projects/style_showcases/v1/tools/capture.py` | `projects/style_showcases/v1/out/three_styles_compare.jpg` |
| Style Showcase v2 | `python projects/style_showcases/v2/tools/capture_v2.py` | `projects/style_showcases/v2/out/six_styles_compare.jpg` |

## Cross-Project Dependencies

- All Three.js projects point to the shared root `node_modules/three` via relative import maps (`../../../node_modules/...`).
- `projects/roblox/v2` imports `timeline.js` and textures from `projects/roblox/v1_arcane_climax`.
- `projects/rick_edison/cinema_25d` and `keyframed_60fps` use `projects/rick_edison/threejs/assets/audio/master.wav`.
- `projects/style_showcases/v1` and `v2` import shared modules from `projects/rick_edison/threejs/src/`.
