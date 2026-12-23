"""Run python3 scripts/validate-coverage.py [matrix.json] [--self-test]."""
import copy
import json
import sys
from pathlib import Path

DEFAULT = Path(__file__).resolve().parents[1] / 'data/fahrstadt/coverage.json'
# Independent inventories prevent deleting a row from making its obligation disappear.
ANNEX2 = set("""201 205 206 208 209 211 214 215 220 222 223.1 223.2 223.3 224 229 230 237 238 239 240 241 242.1 242.2 244.1 244.2 244.3 244.4 245 250 251 253 254 255 259 260 261 262 263 264 265 266 267 268 269 270.1 270.2 272 273 274 274.1 274.2 275 276 277 277.1 278 279 280 281 281.1 282 283 286 290.1 290.2 293 294 295 296 297 297.1 298 299""".split())
ANNEX3 = set("301 306 307 308 310 311 314 330.1 330.2 333 340 341 342 350".split())
VARIANTS = set("209-10 209-30 211-10 214-10 214-30 222-10".split())
CLASSES = {f'257-{n}' for n in range(50, 60)}
REQUIRED = ANNEX2 | ANNEX3 | VARIANTS | CLASSES | {'bay'}
EXERCISES = set("""
signals left-lane right-lane arrows left-wait right-before-left priority yield stop
mini normal rail rail-lights rail-barriers zebra hidden-zebra one-way-mill one-way-post
side-entry reverse left-only straight-only side-park perpendicular parallel reverse-bay
no-parking no-stopping zone-start zone-end town-out town-in country bike-lanes cyclist
autobahn slip merge exit motorway-end pull-out shoulder bridge cycle-district freight
""".split())


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def text(value):
    return isinstance(value, str) and value.strip() not in ('', '-', '?', 'TBD')


def index(rows, required, label):
    result = {}
    for row in rows:
        key = row['id']
        require(text(key) and key not in result, f'{label} duplicate or empty ID {key}')
        result[key] = row
    require(not required - result.keys(), f'{label} missing {required - result.keys()}')
    return result


def validate(m):
    places, loop = m['places'], m['mainLoop']
    require(loop and loop[0] == loop[-1] and len(set(loop)) == len(loop)-1, 'Open or repeated loop')
    visited = set(loop)
    legs = set(zip(loop, loop[1:]))
    for branch in m['branches']:
        require(len(branch) >= 3 and (branch[0], branch[-1]) in legs, f'Disconnected branch {branch}')
        visited.update(branch)
    require(visited == set(places), f'Unreachable or unknown places {visited ^ set(places)}')
    for key, p in places.items():
        require(text(key) and text(p['name']), f'Unnamed place {key}')
        require(type(p['buildings']) is int and p['buildings'] >= 0 and p['driveSeconds'] > 0, key)
    seconds = sum(places[k]['driveSeconds'] for k in loop[:-1])
    buildings = sum(p['buildings'] for p in places.values())
    require(840 <= seconds <= 960 and 150 <= buildings <= 200, 'Route or building budget')
    require(m['design']['fpsTarget'] == 60, 'Performance target missing')
    signs = index(m['signs'], REQUIRED, 'sign')
    exercises = index(m['scenarios'], EXERCISES, 'exercise')
    placements = 0
    for code, s in signs.items():
        sites = s.get('places')
        require(isinstance(sites, list) and sites and set(sites) <= visited, f'{code} missing or invalid place')
        require(len(set(sites)) == len(sites), f'{code} duplicate placement')
        placements += len(sites)
        require(all(text(s.get(k)) for k in ('en','de','placement','reference')), f'{code} incomplete')
        expected = None if code in CLASSES or code == 'bay' else code.split('-')[0]
        source = 'VK' if '-' in code else 'A3' if code in ANNEX3 else 'A2'
        require(s['stvoNumber'] == expected and s['source'] == source and text(m['sources'][source]), f'{code} reference mismatch')
    for key, row in exercises.items():
        site = row.get('place')
        require(site in visited and text(row.get('exercise')), f'{key} missing or invalid place')
        require(row.get('signs'), f'{key} missing control references')
        for code in row['signs']:
            require(code in signs and site in signs[code]['places'], f'{key} needs {code} at {site}')
    print(f"{len(exercises)} scenarios, {len(signs)} library entries, {placements} sign/place assignments")
    print(f"{len(visited)} places, {len(m['branches'])} branches, {seconds}s estimated, {buildings} buildings planned")


def self_test(matrix):
    for change in (
        lambda m: m['scenarios'][0].pop('place'),
        lambda m: m['signs'][0].update(places=[]),
        lambda m: m['signs'][0].update(places=['unknown']),
        lambda m: m['signs'].pop(),
        lambda m: m['scenarios'].pop(),
        lambda m: m['branches'].pop(),
        lambda m: m['mainLoop'].pop(),
        lambda m: m['signs'][0].update(places=['A']),
    ):
        bad = copy.deepcopy(matrix)
        change(bad)
        try:
            validate(bad)
        except ValueError:
            continue
        raise RuntimeError('Invalid matrix accepted')
    print('All eight invalid matrices rejected')


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if a != '--self-test']
    try:
        matrix = json.loads((Path(args[0]) if args else DEFAULT).read_text(encoding='utf8'))
        validate(matrix)
        if '--self-test' in sys.argv:
            self_test(matrix)
    except (ValueError, KeyError, TypeError, IndexError, OSError) as exc:
        sys.exit(f'Coverage failed — {exc}')
