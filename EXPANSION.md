# Fahrstadt · Rosenhöhe and Autobahn

The local development map has 67 roads and 47 junctions. The main practice loop still uses the original 17 sections. The mock exam adds a directed out-and-back detour at Lindenweg. Its nominal centreline distance is 8.44 km, including the complete road beside the turning bay in both directions. The bay is before the end of that road. The actual distance varies with manoeuvres and diversions.

## Driving the new routes

- Choose 8, Lindenweg. Approach the three public intersections on Rosenhöhe's central street. Cross traffic from the right appears at the first two. The last junction varies per run. Use the faults panel to review each decision. Open the map to retry a failed approach or select 8 to start over.
- Choose 9, Rosenhöhe. The internal ID is 14 so both parking starts keep their IDs. Stop past the public bay on the right, check the surroundings, signal and reverse into it. Recheck before driving out and head back north.
- Choose 6, Autobahn. Follow the ramp. Merge manually and take the exit to Fahrstadt. Each auxiliary lane has 250 m of parallel travel and a 45 m taper.
- Start a mock examination to drive the longer route. Parking remains near the start. The three junctions and the turn are assessed separately. The route ends at the original start on the return to Marktforum.

## Rebuilding the map

From the repository root with Python, Shapely 2.1 or later and NumPy installed, run the following in order.

```text
python scripts/expand.py
python scripts/build-road-geometry.py
python scripts/build-traffic.py
python scripts/check-expansion.py
npm test
```

The expansion reads the existing network and sign data. Commit the generated map files and the scenario data together. The optional --repair flag on check-expansion.py moves two original buildings clear of the western approach and removes old reflector posts on the new pavement. Vegetation still uses the runtime clearance index.

## Rules and training assumptions

- [StVO § 8](https://www.gesetze-im-internet.de/stvo_2013/__8.html) and [§ 45](https://www.gesetze-im-internet.de/stvo_2013/__45.html) inform priority at public unsigned junctions. [StVO § 10](https://www.gesetze-im-internet.de/stvo_2013/__10.html) covers entering from private properties and over lowered kerbs. Driveways are excluded from the three situations.
- [StVO Anlage 2](https://www.gesetze-im-internet.de/stvo_2013/anlage_2.html) identifies the zone signs. The northern approach already has a 30 km/h limit. On the western and southern connectors the simulated limit returns to 50.
- [StVO § 9](https://www.gesetze-im-internet.de/stvo_2013/__9.html) covers turning and reversing. [FeV Anlage 7](https://www.gesetze-im-internet.de/fev_2010/anlage_7.html) sets out the examination framework. The public bay is one practice method. The simulator's speed, timing, position, check order and five-point deductions are training conventions.
- [StVO § 18](https://www.gesetze-im-internet.de/stvo_2013/__18.html) gives through traffic priority. [BASt report V390](https://bast.opus.hbz-nrw.de/files/3083/V390%2BBA%2BGesamtversion.pdf) provides context for choosing a 250 m acceleration lane. The interchange is a compact simulation with return loops for traffic.


## Local performance check

Chrome headless reported Intel Iris Xe via ANGLE Direct3D 11. Both snapshots ran in local Next.js development servers using webpack, default medium settings, DPR 1 and browser cache disabled. Each test waited two seconds on the menu, selected Marktforum, measured time to the dashboard, then waited 2.5 seconds and sampled 120 requestAnimationFrame intervals at rest. The baseline was 92668ab. Mobile used Chrome touch emulation on the same laptop.

| View | Snapshot | Menu (s) | Selection to dashboard (s) | FPS | Mean ms | 95th percentile ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 844 × 390 | Before | 1.080 | 7.372 | 32.14 | 31.11 | 49.9 |
| 844 × 390 | After | 0.798 | 3.949 | 31.17 | 32.08 | 50.0 |
| 1280 × 720 | Before | 0.654 | 4.359 | 24.91 | 40.14 | 50.1 |
| 1280 × 720 | After | 0.928 | 4.089 | 26.09 | 38.33 | 50.0 |

One run per condition cannot establish a repeatable speedup. Compilation, shader caching and device load affect the measurements. The 60 FPS goal was missed. Neither physical mobile hardware nor a complete timed exam was measured. At 30 km/h average, the nominal centreline takes about 17 minutes. Turning and parking times vary.
