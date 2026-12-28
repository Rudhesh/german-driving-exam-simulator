# Rendering audit

Reference commit 84f85a9. Next production server, Chrome headless ANGLE D3D11 on Iris Xe, localhost, network cache disabled, device scale 1. Select Marktforum after two seconds, wait for the dashboard then settle 2.5 seconds. Sample 120 animation intervals, including scheduled mirror updates, at rest in driver view. Mobile is touch emulation at 844 × 390. Desktop is 1280 × 720. No fixed traffic clock. See review report for repeat runs. First Medium sample measured 8.55 FPS, repeat 13.61 FPS. Treat timing as noisy.

The menu primes shared loaders. Rapier colliders and traffic use map data separately from the visible surface buffers. Keep those data and time steps unchanged. The road meshes submit around 93k triangles per pass regardless of camera. The unrelieved ground adds 16k. Mirrors already stagger updates and reuse shadows. Existing fog ends at 125 or 175 m. Preserve the separate mirror frusta and camera distances.

The tree library is 18.21 MB on disk (51 meshes, 145998 triangles across templates). Fleet is 4.25 MB and the player GLB is 2 MB. Town textures are 512 square, 1024 × 768 facades and a 2048 × 512 market fascia. Traffic signal PNGs duplicate WebP sources on disk but only WebP is preloaded. Keep original assets for attribution and offline tools. No missing textures or black mirrors in the baseline cockpit capture. Local Vercel analytics request returned 404.

Colour textures use sRGB with linear light calculations. R3F defaults to ACES, with untone-mapped dashboard and sign artwork. Avoid global postprocessing or scene-wide environment material recompiles.
