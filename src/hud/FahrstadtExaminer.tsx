import { fullRoute, orientMatch, districtLegs } from '@/rules/advancedRoute';
import { motorText } from '@/rules/motorway';
import { turnText } from '@/rules/turning';
import { decisions } from '@/rules/residential';
import { mapData } from '@/maps/startup';
import { ExamReport, resultLabel } from './ExamReport';
import {
  faultPlace,
  bayStep,
  reviewRows,
  type Bay,
  type Counts,
} from '../rules/examReview';
import {
  newExam,
  locate as locateExam,
  stepExam,
  finishExam,
  recovery,
  direction,
  end,
  type Leg,
} from '@/rules/mockExam';
import { parkingText } from '@/rules/parkingPractice';
import { circleMessages } from '@/rules/circulation';
import { priorityMessage } from '@/rules/rightPriority';
import { railMessages } from '@/rules/fahrstadtRail';
import {
  passingStep,
  passingFaults,
  type PassState,
  type PassFault,
} from '@/rules/overtaking';
import {
  cyclistObservationStep,
  initialObservation,
  observationFaults,
  type ObservationFault,
} from '@/rules/cyclistObservation';
import { useObservation } from './Observations';
import { drivingNow } from './reviewClock';
import { useSignal } from '@/vehicle/signals';
import {
  cyclistFaultStep,
  initialCyclistFault,
  cyclistFaults,
  type CyclistFaultCode,
} from '@/rules/cyclistFault';
import { carPositions, cyclistPositions } from '@/scene/cyclistPositions';
import {
  initialPed,
  pedestrianFaultStep,
  pedestrianFault,
  type Crossing,
} from '@/rules/pedestrians';
import { pedestrianStatuses } from '@/scene/pedestrianPositions';
import { initialStop, stopStep, stopFault } from '@/rules/stopSign';
import { redCrossings, redLightFault, type Gate } from '@/rules/redLight';
import type { SignalPlan } from '@/maps/signalPlan';
import {
  initialSpeed,
  speedStep,
  speedLocator,
  speedFault,
} from '@/rules/fahrstadtSpeed';
import limits from '@/maps/data/practice-speed-limits.json';
import { useInstruments } from './instruments';
import { useEffect, useMemo, useState, useRef } from 'react';
import { useWorld } from '@/maps/world';
import { useLanguage } from '@/i18n/language';
import { useReview } from './reviewClock';
import { advanceRoute, initialRoute, routeRoads } from '@/rules/examRoute';
import cues from '@/maps/data/exam-route.json';
import type { RoadNetwork } from '@/maps/junctionSchema';

export function FahrstadtExaminer({
  network,
  integrated = false,
}: {
  network: RoadNetwork;
  integrated?: boolean;
}) {
  const mock = useWorld((s) => s.mockExam);
  const results = useWorld((s) => s.decisions);
  const done = Object.keys(results).length;
  const correct = Object.values(results).filter((r) => r === 'pass').length;

  const start = useWorld((s) => s.start);
  const [events, setEvents] = useState({
    parking: 0,
    priority: 0,
    circle: 0,
    direction: 0,
    collision: 0,
    rail: 0,
  });
  const [notice, setNotice] = useState<{ en: string; de: string } | null>(null);
  useEffect(() => {
    let timeout: number | undefined,
      lastImpact = -Infinity;
    const unsub = useWorld.subscribe((s, old) => {
      const event = s.incident;
      if (!event || event === old.incident) return;
      if (event.kind === 'collision') {
        if (drivingNow() - lastImpact < 2000) return;
        lastImpact = drivingNow();
      }
      setEvents((v) => ({ ...v, [event.kind]: v[event.kind] + 1 }));
      setNotice(event.message);
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => setNotice(null), 4000);
    });
    return () => {
      unsub();
      window.clearTimeout(timeout);
    };
  }, []);
  const [detail, setDetail] = useState(false);
  const lang = useLanguage((s) => s.lang);
  const paused = useReview((s) => s.open || s.portrait);
  const roads = useMemo(
    () =>
      mock ? fullRoute(network, routeRoads(network, cues)) : routeRoads(network, cues),
    [network, mock],
  );
  const locate = useMemo(() => speedLocator(network, limits), [network]);
  const [speedState, setSpeedState] = useState(initialSpeed);
  const [limit, setLimit] = useState<number | null>(null);
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      const { x, z } = useWorld.getState();
      const match = locate(x, z);
      setLimit(match?.limit ?? null);
      useInstruments.setState({ limit: match?.limit ?? null });
      setSpeedState((s) =>
        speedStep(
          s,
          match?.road ?? null,
          match?.limit ?? null,
          useInstruments.getState().speed,
          0.1,
        ),
      );
    }, 100);
    return () => window.clearInterval(timer);
  }, [locate, paused]);
  const [signalData, setSignalData] = useState<{
    gates: Gate[];
    stopGates: Gate[];
    plans: Record<string, SignalPlan>;
  } | null>(null);
  const [redCount, setRedCount] = useState(0);
  const [redAlert, setRedAlert] = useState(false);
  const [stopCount, setStopCount] = useState(0);
  const [stopAlert, setStopAlert] = useState(false);
  useEffect(() => {
    const c = new AbortController();
    mapData<NonNullable<typeof signalData>>('infrastructure')
      .then((d) => {
        if (
          !c.signal.aborted &&
          Array.isArray(d.gates) &&
          Array.isArray(d.stopGates) &&
          d.plans
        )
          setSignalData(d);
      })
      .catch(() => {});
    return () => c.abort();
  }, []);
  useEffect(() => {
    if (paused || !signalData) return;
    let previous: ReturnType<typeof useWorld.getState>['signalSample'] = null;
    let timeout: number | undefined;
    let stopTimeout: number | undefined;
    const stops = signalData.stopGates.map(initialStop);
    const unsubscribe = useWorld.subscribe((s) => {
      const current = s.signalSample;
      if (!current || current === previous) return;
      if (
        previous &&
        redCrossings(previous, current, signalData.gates, signalData.plans).length
      ) {
        setRedCount((n) => n + 1);
        setRedAlert(true);
        window.clearTimeout(timeout);
        timeout = window.setTimeout(() => setRedAlert(false), 3500);
      }
      if (previous) {
        let faults = 0;
        signalData.stopGates.forEach((g, i) => {
          const result = stopStep(
            stops[i],
            previous!,
            current,
            g,
            current.speedMps ?? Infinity,
          );
          stops[i] = result.state;
          if (result.fault) faults++;
        });
        if (faults) {
          setStopCount((n) => n + faults);
          setStopAlert(true);
          window.clearTimeout(stopTimeout);
          stopTimeout = window.setTimeout(() => setStopAlert(false), 3500);
        }
      }
      previous = current;
    });
    return () => {
      unsubscribe();
      window.clearTimeout(timeout);
      setRedAlert(false);
      window.clearTimeout(stopTimeout);
      setStopAlert(false);
    };
  }, [paused, signalData]);
  const [crossings, setCrossings] = useState<Crossing[]>([]);
  const [pedCount, setPedCount] = useState(0);
  const [pedAlert, setPedAlert] = useState(false);
  const [reaction, setReaction] = useState<number | null>(null);
  useEffect(() => {
    const c = new AbortController();
    mapData<{ routes: Crossing[] }>('pedestrians')
      .then((d) => {
        if (!c.signal.aborted) setCrossings(d.routes);
      })
      .catch(() => {});
    return () => c.abort();
  }, []);
  useEffect(() => {
    if (paused || !crossings.length) return;
    const states = crossings.map(initialPed);
    let previous: ReturnType<typeof useWorld.getState>['signalSample'] = null;
    let timeout: number | undefined;
    const unsub = useWorld.subscribe((s) => {
      const current = s.signalSample;
      if (!current || current === previous) return;
      if (previous)
        crossings.forEach((route, i) => {
          const status = pedestrianStatuses.get(route.id);
          if (!status) return;
          const old = states[i];
          const next = pedestrianFaultStep(old, previous!, current, route, status);
          states[i] = next;
          if (next.fault && !old.fault) {
            setPedCount((n) => n + 1);
            setPedAlert(true);
            window.clearTimeout(timeout);
            timeout = window.setTimeout(() => setPedAlert(false), 3500);
          }
          if (next.reaction !== null && old.reaction === null) setReaction(next.reaction);
        });
      previous = current;
    });
    return () => {
      unsub();
      window.clearTimeout(timeout);
      setPedAlert(false);
    };
  }, [paused, crossings]);
  const [cyclistCount, setCyclistCount] = useState(0);
  const [cyclistAlert, setCyclistAlert] = useState<
    CyclistFaultCode | ObservationFault | PassFault | null
  >(null);
  useEffect(() => {
    if (paused) return;
    const states = new Map<string, ReturnType<typeof initialCyclistFault>>();
    const passes = new Map<string, PassState>();
    const observations = new Map<string, ReturnType<typeof initialObservation>>();
    let previous: ReturnType<typeof useWorld.getState>['signalSample'] = null;
    let timeout: number | undefined;
    const unsub = useWorld.subscribe((s) => {
      const current = s.signalSample;
      if (!current || current === previous) return;
      if (previous)
        for (const [id, bike] of cyclistPositions) {
          const result = cyclistFaultStep(
            states.get(id) ?? initialCyclistFault(),
            previous,
            current,
            bike,
          );
          states.set(id, result.state);
          const obs = cyclistObservationStep(
            observations.get(id) ?? initialObservation(),
            previous,
            current,
            bike,
            useObservation.getState().history,
            drivingNow(),
            useSignal.getState().side,
          );
          observations.set(id, obs.state);
          const pass = passingStep(
            passes.get(id) ?? 'idle',
            previous,
            current,
            bike,
            carPositions.values(),
          );
          passes.set(id, pass.state);
          const faults = [
            ...(pass.fault ? [pass.fault] : []),
            ...obs.faults,
            ...result.faults,
          ];
          if (faults.length) {
            setCyclistCount((n) => n + faults.length);
            setCyclistAlert(faults[0]);
            window.clearTimeout(timeout);
            timeout = window.setTimeout(() => setCyclistAlert(null), 3500);
          }
        }
      previous = current;
    });
    return () => {
      unsub();
      window.clearTimeout(timeout);
      setCyclistAlert(null);
    };
  }, [paused]);
  const [state, setState] = useState(initialRoute);
  const [voice, setVoice] = useState(mock);
  const [repeat, setRepeat] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (paused || start !== 0 || mock) return;
    const timer = window.setInterval(() => {
      const { x, z } = useWorld.getState();
      setState((s) => advanceRoute(s, roads, x, z));
    }, 100);
    return () => window.clearInterval(timer);
  }, [roads, paused, start, mock]);
  const parkingCue = useWorld((s) => s.parking?.cue);
  const bayDistance = useWorld((s) => s.parking?.distance);
  const bayAngle = useWorld((s) => s.parking?.angle);
  const circleCue = useWorld((s) => s.circleCue);
  const priorityCue = useWorld((s) => s.priorityCue);
  const railCue = useWorld((s) => s.railCue);
  const practiceLine = notice
    ? notice[lang]
    : railCue
      ? railMessages[railCue][lang]
      : pedAlert
        ? pedestrianFault[lang]
        : redAlert
          ? redLightFault[lang]
          : stopAlert
            ? stopFault[lang]
            : cyclistAlert
              ? { ...passingFaults, ...cyclistFaults, ...observationFaults }[
                  cyclistAlert
                ][lang]
              : circleCue
                ? circleMessages[circleCue][lang]
                : priorityCue
                  ? priorityMessage[priorityCue][lang]
                  : speedState.latched
                    ? speedFault[lang]
                    : parkingCue
                      ? parkingText[parkingCue][lang]
                      : start !== 0
                        ? start === 10
                          ? lang === 'de'
                            ? 'Achte auf Fußgänger. Fahre erst bei Grün und freiem Übergang.'
                            : 'Watch for pedestrians. Wait for green and a clear crossing.'
                          : start === 2
                            ? lang === 'de'
                              ? 'Achte auf Radverkehr und Gegenverkehr.'
                              : 'Watch for cyclists and oncoming cars.'
                            : lang === 'de'
                              ? 'Freie Fahrt'
                              : 'Free drive'
                        : state.complete
                          ? lang === 'de'
                            ? 'Strecke abgeschlossen.'
                            : 'Route completed.'
                          : cues[state.index][lang];
  const de = lang === 'de';
  const turningResult = useWorld((s) => s.turn),
    error = useWorld((s) => s.turnError);
  const motorwayErrors = useWorld((s) => s.motorIssues);
  const motorCount = motorwayErrors.length;
  const total =
    (mock || start === 7 || start === 15 ? done - correct : 0) +
    (error ? 1 : 0) +
    (mock || start === 5 ? motorCount : 0) +
    events.parking +
    events.priority +
    events.circle +
    events.rail +
    events.direction +
    events.collision +
    speedState.count +
    redCount +
    stopCount +
    pedCount +
    cyclistCount;
  const [exam, setExam] = useState(newExam);
  const [bay, setBay] = useState<Bay>('pending');
  const [log, setLog] = useState<Record<string, Partial<Counts>>>({});
  const previous = useRef<Partial<Counts>>({});
  const [dismissed, setDismissed] = useState(false);
  const assessment: Record<string, string[]> = {};
  for (let i = 0; i < 3; i++) {
    const result = results[i];
    if (result && result !== 'pass')
      assessment[districtLegs[i + 1]] = [decisions[result][+de]];
  }
  if (error || turningResult !== 'pass')
    assessment['R2-R3'] = [turnText[error ?? 'wrong'][+de]];
  if (motorwayErrors.length)
    assessment['Jmerge-Jexit'] = motorwayErrors.map((k) => motorText[k][+de]);
  const rows = reviewRows(exam, bay, log).map((row) => {
    const notes = assessment[row.road] ?? [];
    if (row.status === 'missed') return row;
    if (
      !notes.length &&
      districtLegs.slice(1, 4).includes(row.road) &&
      !results[districtLegs.indexOf(row.road) - 1]
    )
      return { ...row, status: 'missed' as const, points: row.points + 5 };
    return notes.length
      ? { ...row, status: 'failed' as const, points: row.points + 5 * notes.length }
      : row;
  });
  const latest = rows.at(-1);
  const [guidance, setGuidance] = useState('');
  useEffect(() => {
    if (!mock || paused || exam.finished) return;
    const timer = window.setInterval(() => {
      const pose = useWorld.getState().signalSample;
      if (!pose) return;
      const match = orientMatch(locateExam(network, pose), roads);
      const cue = useWorld.getState().parking?.cue;
      const phase = bayStep(bay, exam.index, pose.x, pose.z, cue);
      if (phase !== bay) setBay(phase);
      const counts: Counts = {
        ...events,
        speed: speedState.count,
        red: redCount,
        stop: stopCount,
        pedestrian: pedCount,
        cyclist: cyclistCount,
      };
      for (const key of Object.keys(counts) as (keyof Counts)[]) {
        const diff = counts[key] - (previous.current[key] ?? 0);
        if (diff <= 0) continue;
        const id =
          key === 'parking' ||
          (key === 'collision' &&
            (phase === 'inside' || bay === 'inside' || cue === 'hit'))
            ? 'parking'
            : faultPlace(key, pose.x, pose.z, roads, roads[exam.index].id);
        setLog((old) => {
          const detail = { ...old[id] };
          detail[key] = (detail[key] ?? 0) + diff;
          return { ...old, [id]: detail };
        });
      }
      previous.current = counts;
      if (phase === 'inside') {
        setGuidance(
          pose.z < 207
            ? de
              ? 'Am Ende der Einfahrt links fahren. Parken Sie rückwärts in der grünen Lücke.'
              : 'Turn left at the end of the driveway. Reverse into the green bay.'
            : !cue || cue === 'start'
              ? de
                ? 'Prüfen Sie Spiegel und beide toten Winkel. Parken Sie rückwärts in der grünen Lücke.'
                : 'Check your mirrors and both blind spots. Reverse into the green bay.'
              : parkingText[cue][lang],
        );
        return;
      }
      if (
        phase !== 'pending' &&
        phase !== 'missed' &&
        pose.z > 185 &&
        pose.x < 50 &&
        pose.x > 20 &&
        exam.index <= 1
      ) {
        const outcome =
          phase === 'passed'
            ? de
              ? 'Gut eingeparkt. '
              : 'Parking complete. '
            : phase === 'review'
              ? de
                ? 'Rundumblick unvollständig. '
                : 'Observation checks missed. '
              : de
                ? 'Fahrzeug berührt. '
                : 'Vehicle contact. ';
        setGuidance(
          outcome +
            (de
              ? 'Verlassen Sie den Parkplatz durch die Einfahrt und biegen Sie rechts ab.'
              : 'Leave through the same driveway and turn right onto the main road.'),
        );
        return;
      }
      if (!match) return;
      const next = finishExam(stepExam(exam, roads, match, total), roads, match, total);
      if (next !== exam) setExam(next);
      if (next.finished) useReview.setState({ open: true });
      if (next.index > 1 && phase === 'pending') setBay('missed');
      if (phase === 'pending' && next.index <= 1 && !match.leg.reverse) {
        if (match.leg.road.id === 'A-M') {
          setGuidance(
            de
              ? 'Biegen Sie links ab und fahren Sie gleich rechts auf den Marktparkplatz.'
              : 'Turn left, then take the first right into the market car park.',
          );
          return;
        }
        if (match.leg.road.id === 'M-B' && pose.x < 31) {
          setGuidance(
            de
              ? 'Rechts auf den Parkplatz fahren und rückwärts in die grüne Lücke einparken.'
              : 'Turn right into the car park and reverse into the green bay.',
          );
          return;
        }
      }
      if (
        next.index === roads.length - 1 &&
        match.leg.road.id === roads[0].id &&
        !match.leg.reverse &&
        !next.finished
      ) {
        setGuidance(
          de
            ? 'Fahren Sie geradeaus zum Startpunkt.'
            : 'Continue straight to the starting point.',
        );
        return;
      }
      const target = roads[next.index];
      const current = match.leg;
      const onRoute = current.road.id === target.id && !current.reverse;
      const nextRoad = roads[(next.index + 1) % roads.length];
      const path = onRoute
        ? [{ road: nextRoad, reverse: false }]
        : recovery(network, end(current), target.from);
      const leg: Leg | undefined =
        path?.[0] ?? (path ? { road: target, reverse: false } : undefined);
      const turn = leg ? direction(current, leg) : 'straight';
      const instructions = de
        ? {
            left: 'An der nächsten Kreuzung links abbiegen.',
            right: 'An der nächsten Kreuzung rechts abbiegen.',
            straight: 'Folgen Sie dem Straßenverlauf.',
            around: 'Wenden Sie nur an einer geeigneten Stelle.',
          }
        : {
            left: 'Turn left at the next junction.',
            right: 'Turn right at the next junction.',
            straight: 'Continue along the road.',
            around: 'Turn around only at a suitable place.',
          };
      setGuidance(
        next.finished
          ? de
            ? 'Prüfung beendet.'
            : 'Exam finished.'
          : onRoute && target.id === 'R2-R3'
            ? turnText.find[+de]
            : onRoute && target.id === 'J-Jmerge'
              ? motorText.join[+de]
              : onRoute && target.id === 'Jmerge-Jexit'
                ? motorText[useWorld.getState().motor][+de]
                : onRoute && target.id === 'C-C2'
                  ? de
                    ? 'An der nächsten Kreuzung rechts ins Wohngebiet abbiegen.'
                    : 'At the next junction, turn right into the residential area.'
                  : (!onRoute
                      ? de
                        ? 'Zurück zur Prüfungsstrecke. '
                        : 'Returning to the exam route. '
                      : '') + instructions[turn],
      );
    }, 250);
    return () => window.clearInterval(timer);
  }, [
    mock,
    paused,
    exam,
    network,
    roads,
    total,
    de,
    bay,
    lang,
    events,
    speedState.count,
    redCount,
    stopCount,
    pedCount,
    cyclistCount,
  ]);
  const lesson = start === 7 || start === 15;
  const last = Object.values(results).at(-1);
  const turn = turningResult,
    turnError = error;
  const motor = useWorld((s) => s.motor),
    issues = motorwayErrors;
  const line =
    !mock && (notice || speedState.latched)
      ? practiceLine
      : start === 5
        ? (issues.length ? motorText[issues[issues.length - 1]][+de] + ' ' : '') +
          motorText[motor][+de]
        : start === 14
          ? (turnError ? turnText[turnError][+de] + ' ' : '') +
            (turnError && turn === 'pass'
              ? de
                ? 'Bitte erneut üben.'
                : 'Repeat this manoeuvre.'
              : turnText[turn][+de])
          : lesson && !speedState.latched
            ? (last ? decisions[last][+de] + ' ' : '') +
              (done === 3 || (start === 15 && done)
                ? ''
                : de
                  ? 'Geradeaus weiterfahren und auf Verkehr von rechts achten.'
                  : 'Continue straight and watch for traffic from the right.')
            : mock
              ? guidance || (de ? 'Bitte fahren Sie los.' : 'Please drive off.')
              : practiceLine;
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    const load = () => synth.getVoices();
    load();
    synth.addEventListener?.('voiceschanged', load);
    return () => synth.removeEventListener?.('voiceschanged', load);
  }, []);
  useEffect(
    () => () => {
      window.speechSynthesis?.cancel();
    },
    [],
  );
  useEffect(() => {
    if (!voice || paused) return;
    const synth = window.speechSynthesis;
    if (!synth) return;
    const msg = new SpeechSynthesisUtterance(line);
    msg.lang = lang === 'de' ? 'de-DE' : 'en-US';
    const voices = synth.getVoices();
    const match =
      voices.find((v) => v.lang === msg.lang) ??
      voices.find((v) => v.lang.startsWith(msg.lang.slice(0, 2)));
    if (match) msg.voice = match;
    let active = true;
    msg.onerror = () => {
      if (active) setFailed(true);
    };
    synth.speak(msg);
    return () => {
      active = false;
    };
  }, [line, lang, voice, repeat, paused]);
  const warning =
    priorityCue === 'wait' ||
    circleCue === 'wait' ||
    notice ||
    pedAlert ||
    stopAlert ||
    redAlert ||
    cyclistAlert ||
    speedState.latched;
  return (
    <section
      className="coach-panel absolute z-10 rounded-xl bg-[#102638]/95 text-white shadow-lg"
      aria-label="Route guidance"
    >
      <div className="flex items-center gap-2 text-xs">
        {!integrated && limit !== null && (
          <b
            className="rounded-full bg-white text-black border-[3px] border-red-600 size-8 grid place-items-center"
            title={de ? 'Übungslimit' : 'Practice limit'}
          >
            {limit}
          </b>
        )}
        {parkingCue && (
          <b className="text-teal-200">
            {bayDistance} m · {bayAngle}°
          </b>
        )}
        {lesson && (
          <b className="text-teal-200">
            <span className="hidden lg:inline">Rechts vor Links · </span>
            {start === 15 ? useWorld.getState().retry + 1 : Math.min(3, done + 1)}/3
          </b>
        )}
        {mock && (
          <b className="text-teal-200">
            {rows.length}/{roads.length + 1}
          </b>
        )}
        {start === 0 && !mock && (
          <b className="text-teal-200">
            {state.index}/{roads.length}
          </b>
        )}
        <button
          className="py-1 font-bold"
          aria-expanded={detail || state.complete}
          onClick={() => setDetail((v) => !v)}
        >
          {de ? 'Fehler' : 'Faults'} · {total} {detail ? '−' : '+'}
        </button>
        <button
          className="ml-auto"
          onClick={() => {
            if (!window.speechSynthesis) {
              setFailed(true);
              return;
            }
            setFailed(false);
            if (!voice) {
              const unlock = new SpeechSynthesisUtterance('');
              unlock.volume = 0;
              window.speechSynthesis.speak(unlock);
            } else {
              window.speechSynthesis.cancel();
            }
            setVoice((v) => !v);
          }}
          aria-label={de ? 'Sprache' : 'Voice'}
          aria-pressed={voice}
        >
          {voice ? '🔊' : '🔇'}
        </button>
        <button onClick={() => setRepeat((r) => r + 1)}>
          {de ? 'Wiederholen' : 'Repeat'}
        </button>
      </div>
      <p
        role="status"
        className={warning ? 'text-amber-300 font-bold' : 'text-white'}
        lang={lang}
      >
        {line}
      </p>
      {lesson && done > 0 && (
        <div>
          {Object.entries(results).map(([k, r]) => (
            <span key={k}>
              {+k + 1} {r === 'pass' ? '✓' : '×'}{' '}
            </span>
          ))}
          {(done === 3 || start === 15) && (
            <b>
              {correct}/{done} · {Math.round((100 * correct) / done)}% · {done - correct}{' '}
              {de ? 'Fehler' : 'mistakes'}
            </b>
          )}
        </div>
      )}
      {lesson &&
        detail &&
        Object.entries(results).map(([k, r]) => (
          <p key={k}>
            {de ? 'Kreuzung' : 'Junction'} {+k + 1} · {decisions[r][+de]}
          </p>
        ))}
      {mock && latest && (
        <p className="text-xs" aria-live="polite">
          {latest.points ? '✗' : '✓'} {resultLabel(latest, de)}
        </p>
      )}
      {mock && exam.finished && !dismissed && (
        <ExamReport
          notes={assessment}
          rows={rows}
          de={de}
          close={() => {
            setDismissed(true);
            useWorld.setState({ open: true });
          }}
        />
      )}
      {(detail || state.complete) && (
        <div className="mt-2 border-t border-white/25 pt-2 text-xs space-y-1">
          <b>{de ? 'Übungsbilanz' : 'Practice summary'}</b>
          <p>
            {de ? 'Tempo' : 'Speed'} · {speedState.count}
          </p>
          <p>
            {de ? 'Rotlicht' : 'Red light'} · {signalData ? redCount : '—'}
          </p>
          <p>
            {de ? 'Einbahnstraße' : 'One-way'} · {events.direction}
          </p>
          <p>
            {de ? 'Zusammenstöße' : 'Collisions'} · {events.collision}
          </p>
          <p>
            {de ? 'Bahnübergang' : 'Railway'} · {events.rail}
          </p>
          <p>
            {de ? 'Rechts vor links' : 'Priority from right'} · {events.priority}
            <br />
            {de ? 'Kreisverkehr' : 'Roundabout'} · {events.circle}
          </p>
          <p>
            {de ? 'Rundumblick' : 'Parking checks'} · {events.parking}
          </p>
          <p>Stop · {signalData ? stopCount : '—'}</p>
          <p>
            {de ? 'Fußgänger' : 'Pedestrians'} · {crossings.length ? pedCount : '—'}{' '}
            {reaction === null ? '' : `(${reaction.toFixed(2)} s)`}
          </p>
          <p>
            {de ? 'Radverkehr' : 'Cyclists'} · {cyclistCount}
          </p>
        </div>
      )}
      {failed && (
        <p>
          {de ? 'Sprachausgabe nicht verfügbar.' : 'Voice unavailable. Captions active.'}
        </p>
      )}
    </section>
  );
}
