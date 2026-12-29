import { useMapData } from '@/maps/startup';
import {
  priorityStep,
  initialPriority,
  priorityMessage,
  type PrioritySite,
  type PriorityCue,
} from '@/rules/rightPriority';
import { trainClearance } from '@/rules/fahrstadtRail';
import site from '@/maps/data/rail-crossing.json';
import circles from '@/maps/data/circles.json';
import {
  circlePose,
  entryStep,
  occupiesEntry,
  circleMessages,
  type CircleCue,
} from '@/rules/circulation';
import { Model, fleet } from './Models';
import { pedestrianPositions } from './pedestrianPositions';
import { carPositions, cyclistPositions } from './cyclistPositions';
import { useEffect, useMemo, useRef } from 'react';
import { useBeforePhysicsStep } from '@react-three/rapier';
import { RigidBody, CuboidCollider, type RapierRigidBody } from '@react-three/rapier';
import { useWorld } from '@/maps/world';
import { signalState, type SignalPlan } from '@/maps/signalPlan';
import { continueLesson, followingGap, mayEnter, trafficStep } from '@/rules/traffic';
import { Quaternion, Vector3 } from 'three';

type Point = [number, number];
type Section = {
  road: string;
  junction: string;
  stop: boolean;
  priority: string;
  limit: number;
  lane: Point[];
  connector: Point[];
};
type Route = { shuttle?: boolean; id: string; sections: Section[]; warnings: unknown[] };
function path(points: Point[]) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++)
    lengths.push(
      lengths[i - 1] +
        Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
    );
  return { points, lengths, length: lengths[lengths.length - 1] };
}
function pose(p: ReturnType<typeof path>, distance: number) {
  let i = 1,
    end = p.lengths.length - 1;
  while (i < end) {
    const mid = (i + end) >> 1;
    if (p.lengths[mid] < distance) i = mid + 1;
    else end = mid;
  }
  const a = p.points[i - 1],
    b = p.points[i],
    d = p.lengths[i] - p.lengths[i - 1];
  const t = d ? Math.max(0, Math.min(1, (distance - p.lengths[i - 1]) / d)) : 0;
  return {
    x: a[0] + (b[0] - a[0]) * t,
    z: a[1] + (b[1] - a[1]) * t,
    yaw: Math.atan2(a[0] - b[0], a[1] - b[1]),
  };
}
export function FahrstadtTraffic() {
  const routes = useMapData<Route[]>('traffic');
  const districtRoutes = useMapData<Route[]>('district-traffic');
  const training = useWorld((s) => s.start === 7 || s.start === 15 || s.mockExam);
  const districts = useMemo(
    () =>
      training
        ? districtRoutes.filter((r) => !r.sections.some((s) => s.road === 'R0-R1'))
        : districtRoutes,
    [training, districtRoutes],
  );
  const shuttles = useMapData<Route[]>('cross-town');
  const lessons = useMapData<PrioritySite[]>('priority-traffic');
  const { plans } = useMapData<{ plans: Record<string, SignalPlan> }>('infrastructure');
  const fleet = useMemo(
    () => [...routes, ...districts, ...shuttles.map((r) => ({ ...r, shuttle: true }))],
    [routes, districts, shuttles],
  );
  return <Fleet routes={fleet} plans={plans} lessons={lessons} />;
}
// Spread cars by road rather than duplicating positions on shared sections.
function makeSeeds(routes: Route[], lessons: PrioritySite[]) {
  const seeds: {
    route: Route;
    lesson?: PrioritySite;
    oneShot: boolean;
    index: number;
    fraction: number;
  }[] = [];
  routes[0].sections.forEach((s, i) => {
    const spacing: Record<string, number[]> = {
      'C-C2': [0.16, 0.41],
      'C2-D': [0.54, 0.84],
      'F-G': [0.51, 0.84],
    };
    for (const [k, fraction] of (spacing[s.road] ?? [0.16, 0.84]).entries()) {
      const candidate = routes[(i + k) % 3];
      const route = candidate.sections.some((t) => t.road === s.road)
        ? candidate
        : routes[0];
      seeds.push({
        route,
        index: route.sections.findIndex((t) => t.road === s.road),
        fraction,
        oneShot: false,
      });
    }
  });
  for (const route of routes.slice(3).filter((r) => !r.shuttle)) {
    seeds.push(
      { route, index: 0, fraction: 0.39, oneShot: false },
      { route, index: 2, fraction: 0.6, oneShot: false },
    );
  }
  for (const route of routes.filter((r) => r.shuttle)) {
    const cross = route.sections.length === 2;
    for (let index = 0; index < (cross ? 1 : route.sections.length); index++)
      seeds.push({ route, index, fraction: cross ? 0.61 : 0.32, oneShot: true });
  }
  const route = routes.at(-1)!;
  for (const lesson of lessons)
    seeds.push({ route, index: 0, fraction: 0, oneShot: true, lesson });
  return seeds;
}
function Fleet({
  lessons,
  routes,
  plans,
}: {
  lessons: PrioritySite[];
  routes: Route[];
  plans: Record<string, SignalPlan>;
}) {
  const cars = useMemo(
    () =>
      makeSeeds(routes, lessons).map(({ route, lesson, oneShot, index, fraction }) => {
        const routeSections: Section[] = lesson
          ? continueLesson(routes, lesson.exit, lesson.points)
          : route.sections;
        const sections = routeSections.map((s) => ({
          ...s,
          travel: path(s.lane),
          turn: path(s.connector),
        }));

        return {
          lesson,
          assessment: initialPriority(),
          oneShot,
          sections,
          index,
          turning: false,
          distance: sections[index].travel.length * fraction,
          speed: 0,
          wait: 0,
        };
      }),
    [routes, lessons],
  );
  useEffect(() => () => carPositions.clear(), []);
  const bodies = useRef<(RapierRigidBody | null)[]>([]);
  // Lindenweg removes some ordinary routes. A ring car keeps its rigid body
  // across that change, so its ref must not depend on the ordinary fleet size.
  const ringBodies = useRef<(RapierRigidBody | null)[]>([]);
  const rings = useMemo(
    () =>
      circles.flatMap((r) =>
        Array.from({ length: r.count }, (_, i) => ({
          r,
          angle: Math.PI + 1.24 + i * Math.PI,
          previous: Infinity,
        })),
      ),
    [],
  );
  const rotation = useMemo(() => new Quaternion(), []);
  const axis = useMemo(() => new Vector3(0, 1, 0), []);
  useBeforePhysicsStep((world) => {
    const dt = world.timestep;
    const player = useWorld.getState();
    const positions = cars.map((c) =>
      pose(c.turning ? c.sections[c.index].turn : c.sections[c.index].travel, c.distance),
    );
    const ringPositions = rings.map(({ r, angle }) => circlePose(r, angle));
    let circleCue: CircleCue | null = null;
    for (const r of circles) {
      const first = rings.find((a) => a.r === r)!;
      if (player.signalSample) {
        const result = entryStep(
          r,
          player.signalSample,
          [...ringPositions, ...positions],
          first.previous,
        );
        if (result.cue) circleCue = result.cue;
        if (result.fault)
          useWorld.setState({
            incident: { kind: 'circle', message: circleMessages.fault },
          });
        first.previous = result.front;
      }
    }
    if (circleCue !== player.circleCue) useWorld.setState({ circleCue });
    rings.forEach((car, i) => {
      const { r } = car;
      const ahead = circlePose(r, car.angle - 4.6 / r.radius);
      const near = (o: { x: number; z: number }) =>
        Math.hypot(o.x - ahead.x, o.z - ahead.z) < 2.45;
      const stopped =
        near(player) ||
        positions.some(near) ||
        ringPositions.some((p, j) => j !== i && near(p));
      if (!stopped) car.angle -= (dt * r.speed) / r.radius;
      const p = circlePose(r, car.angle),
        key = cars.length + i;
      ringBodies.current[i]?.setNextKinematicTranslation({ x: p.x, y: 0.61, z: p.z });
      ringBodies.current[i]?.setNextKinematicRotation(
        rotation.setFromAxisAngle(axis, p.yaw),
      );
      carPositions.set(key, { ...p, road: r.id, speedMps: stopped ? 0 : r.speed });
    });
    const roadUsers = [
      ...Array.from(carPositions.entries())
        .filter(([id]) => id < 0)
        .map(([, pose]) => pose),
      ...ringPositions,
      ...pedestrianPositions.values(),
      ...cyclistPositions.values(),
      ...positions,
      player,
    ];
    let cue: PriorityCue | null = null;
    cars.forEach((c, i) => {
      if (c.lesson && c.index === 0 && !c.turning && player.signalSample) {
        const result = priorityStep(
          c.assessment,
          c.lesson,
          { ...positions[i], speed: c.speed },
          player.signalSample,
        );
        if (result.cue) cue = result.cue;
        if (result.fault)
          useWorld.setState({
            incident: { kind: 'priority', message: priorityMessage.fault },
          });
        if (!c.assessment.active) return;
      }
      const s = c.sections[c.index],
        p = c.turning ? s.turn : s.travel;
      const terminal = c.oneShot && c.index === c.sections.length - 1;
      if (terminal && p.length - c.distance < 0.05) {
        const origin = pose(c.sections[0].travel, 0);
        const clear = [origin, positions[i]].every(
          (pt) => Math.hypot(pt.x - player.x, pt.z - player.z) > 170,
        );
        if (
          clear &&
          !positions.some((o) => Math.hypot(o.x - origin.x, o.z - origin.z) < 15)
        ) {
          c.assessment = initialPriority();
          c.index = 0;
          c.distance = 0;
          c.speed = 0;
          bodies.current[i]?.setTranslation({ x: origin.x, y: 0.6, z: origin.z }, true);
          positions[i] = origin;
          carPositions.delete(i);
          return;
        }
      }
      const remaining = p.length - c.distance;
      const circle = circles.find((r) => r.id === s.junction);
      // On the large roundabout, reserve the merge area, not the entire ring.
      const occupied = cars.some((other, j) => {
        if (
          j === i ||
          !other.turning ||
          other.sections[other.index].junction !== s.junction
        )
          return false;
        if (!circle || circle.radius < 10) return true;
        if (remaining > 15) return false;
        const o = positions[j];
        if (
          Math.hypot(o.x - positions[i].x, o.z - positions[i].z) < 10 ||
          occupiesEntry(circle, positions[i], o)
        )
          return true;
        const path = other.sections[other.index].turn;
        // Check the next five seconds of travel for converging exits.
        for (let d = 0; d <= 20; d += 2) {
          const a = pose(s.turn, d),
            b = pose(path, other.distance + d);
          if (Math.hypot(a.x - b.x, a.z - b.z) < 8) return true;
        }
        return false;
      });
      const plan = plans[s.junction];
      const signal = plan
        ? signalState(plan, s.road, Math.floor(player.signalSample?.seconds ?? 0))
        : undefined;
      const stopAt = terminal ? 0 : plan || s.stop ? 4.5 : 0;
      if (!circle && !c.turning && remaining <= stopAt + 0.15 && c.speed < 0.15)
        c.wait += dt;
      const lowerPriority = s.priority === 'Vorfahrt gewähren' || s.stop;
      const priorityTraffic =
        lowerPriority &&
        cars.some(
          (other, j) =>
            j !== i &&
            !other.turning &&
            other.sections[other.index].junction === s.junction &&
            other.sections[other.index].priority === 'Vorfahrtstraße' &&
            other.sections[other.index].travel.length - other.distance < 25,
        );
      const yielding = cars.some(
        (other) =>
          other.lesson?.junction === s.junction &&
          other.index === 0 &&
          !other.turning &&
          other.assessment.active &&
          other.distance < 28 &&
          other.lesson.direction * -Math.sin(positions[i].yaw) > 0.8,
      );
      const ringBusy =
        circle && ringPositions.some((o) => occupiesEntry(circle, positions[i], o));
      // Do not reserve a connector if its outgoing lane is already queued.
      const exit = s.connector.at(-1)!;
      const exitBusy =
        !terminal &&
        !c.turning &&
        remaining < 15 &&
        !circle &&
        positions.some(
          (o, j) =>
            j !== i &&
            Math.hypot(o.x - exit[0], o.z - exit[1]) < 5.5 &&
            Math.cos(o.yaw - pose(s.turn, s.turn.length).yaw) > 0.6,
        );
      const fromRight =
        s.priority === 'Rechts vor links' &&
        !c.turning &&
        remaining < 15 &&
        roadUsers.some((other) => {
          const { x, z, yaw } = positions[i];
          const dx = other.x - x,
            dz = other.z - z;
          const right = dx * Math.cos(yaw) - dz * Math.sin(yaw);
          return (
            right > 3 &&
            right < 19 &&
            Math.abs(-dx * Math.sin(yaw) - dz * Math.cos(yaw) - remaining - 10) < 3
          );
        });
      const blocked =
        fromRight ||
        exitBusy ||
        terminal ||
        yielding ||
        ringBusy ||
        !mayEnter(signal, occupied || priorityTraffic, s.stop, c.wait >= 1);
      let clearance = !c.turning && blocked ? Math.max(0, remaining - stopAt) : remaining;
      // Look ahead along the actual path, not just a world-axis bounding box.
      if (!c.turning)
        clearance = Math.min(
          clearance,
          trainClearance(
            s.road,
            positions[i].x,
            player.railTime > 0 && player.railTime < site.duration,
          ),
        );
      const obstacles = roadUsers.filter(
        (o) =>
          o !== positions[i] &&
          Math.abs(o.x - positions[i].x) < 75 &&
          Math.abs(o.z - positions[i].z) < 75,
      );
      const gap = followingGap(c.speed);
      for (let d = 0; d <= Math.min(remaining, Math.max(25, gap + 15)); d += 1) {
        const ahead = pose(p, c.distance + d);
        if (obstacles.some((o) => (o.x - ahead.x) ** 2 + (o.z - ahead.z) ** 2 < 6.25)) {
          clearance = Math.min(clearance, Math.max(0, d - gap));
          break;
        }
      }
      const next = trafficStep(
        c,
        c.turning ? 4 : Math.min(s.limit, remaining < 20 ? 5 : s.limit),
        clearance,
        dt,
      );
      c.distance = next.distance;
      c.speed = next.speed;
      if (c.distance >= p.length - 0.01) {
        if (c.turning) {
          c.index = (c.index + 1) % c.sections.length;
          c.turning = false;
          c.wait = 0;
          c.distance = 0;
        } else if (!blocked) {
          c.turning = true;
          c.distance = 0;
        }
      }
      const current = c.sections[c.index],
        loc = pose(c.turning ? current.turn : current.travel, c.distance);
      const body = bodies.current[i];
      carPositions.set(i, {
        ...loc,
        road:
          c.lesson && c.index === 0 && !c.turning && c.distance < 25
            ? c.lesson.road
            : current.road,
        speedMps: c.speed,
      });
      body?.setNextKinematicTranslation({ x: loc.x, y: 0.6, z: loc.z });
      body?.setNextKinematicRotation(rotation.setFromAxisAngle(axis, loc.yaw));
    });
    if (player.priorityCue !== cue) useWorld.setState({ priorityCue: cue });
  });
  return (
    <>
      {rings.map(({ r, angle }, i) => {
        const p = circlePose(r, angle);
        return (
          <RigidBody
            key={'ring' + i}
            type="kinematicPosition"
            colliders={false}
            ref={(body) => {
              ringBodies.current[i] = body;
            }}
            position={[p.x, 0.61, p.z]}
            rotation={[0, p.yaw, 0]}
          >
            <CuboidCollider args={[0.87, 0.55, 2]} />
            <Model name={fleet[(i + 2) % fleet.length]} />
          </RigidBody>
        );
      })}
      {cars.map((c, i) => {
        const p = pose(c.sections[c.index].travel, c.distance);
        return (
          <RigidBody
            key={i}
            ref={(b) => {
              bodies.current[i] = b;
            }}
            type="kinematicPosition"
            colliders={false}
            position={[p.x, 0.6, p.z]}
            rotation={[0, p.yaw, 0]}
          >
            <CuboidCollider args={[0.85, 0.55, 2.1]} />
            <Model name={c.lesson ? 'Taxi' : fleet[i % fleet.length]} />
          </RigidBody>
        );
      })}
    </>
  );
}
