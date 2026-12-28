# Rendering audit

Reference commit 84f85a9. Next production server, Chrome headless ANGLE D3D11 on Iris Xe, localhost, network cache disabled, device scale 1. Select Marktforum after two seconds, wait for the dashboard then settle 2.5 seconds. Sample 120 animation intervals, including scheduled mirror updates, at rest in driver view. Mobile is touch emulation at 844 × 390. Desktop is 1280 × 720. No fixed traffic clock. See review report for repeat runs. First Medium sample measured 8.55 FPS, repeat 13.61 FPS. Treat timing as noisy.

The menu primes shared loaders. Rapier colliders and traffic use map data separately from the visible surface buffers. Keep those data and time steps unchanged. The road meshes submit around 93k triangles per pass regardless of camera. The unrelieved ground adds 16k. Mirrors already stagger updates and reuse shadows. Existing fog ends at 125 or 175 m. Preserve the separate mirror frusta and camera distances.

The tree library is 18.21 MB on disk (51 meshes, 145998 triangles across templates). Fleet is 4.25 MB and the player GLB is 2 MB. Town textures are 512 square, 1024 × 768 facades and a 2048 × 512 market fascia. Traffic signal PNGs duplicate WebP sources on disk but only WebP is preloaded. Keep original assets for attribution and offline tools. No missing textures or black mirrors in the baseline cockpit capture. Local Vercel analytics request returned 404.

Colour textures use sRGB with linear light calculations. R3F defaults to ACES, with untone-mapped dashboard and sign artwork. Avoid global postprocessing or scene-wide environment material recompiles.

## Local review

The first production comparison with the final renderer captured these results. All measurements include the instrumented WebGL calls. Timing varied substantially on repeats.

| Profile                | Before FPS | After FPS | Before triangles/frame | After triangles/frame | Before ready ms | After ready ms |
| ---------------------- | ---------: | --------: | ---------------------: | --------------------: | --------------: | -------------: |
| Low                    |      22.02 |     26.97 |                 751329 |                365515 |            7446 |           5133 |
| Medium                 |      18.95 |     21.75 |                 860752 |                554302 |            5250 |           5515 |
| High                   |      18.42 |     18.37 |                 919242 |                612907 |            4822 |           5318 |
| Emulated mobile Medium |      21.12 |     24.32 |                 900795 |                558782 |            5637 |           6726 |

Ready means route click to the ready dashboard. Menu dwell was fixed at two seconds. Transfer stayed around 24.18 MB. Some startup and tail latency changes exceed 5%. The sample does not establish a stable speedup or a 60 FPS experience.

Auto starts at Medium. The renderer measures six-second windows after a three-second warmup. Below 44 FPS it sheds rain particles and then clouds. Above 56 FPS it restores them. It waits eight seconds between adjustments and skips large discontinuities. It leaves simulation and resolution unchanged. High adds exterior reflection shading and clearcoat. No new external assets were introduced.

On both the original and revised builds a switch from Marktforum chase view to Lindenweg on High triggered a Rapier kinematic-body exception. Reload the page and select Lindenweg directly. This graphics pass leaves the physics lifecycle unchanged.
