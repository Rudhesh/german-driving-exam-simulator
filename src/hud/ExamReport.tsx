import { createPortal } from 'react-dom';
import { places, advice, type Counts, type reviewRows } from '../rules/examReview';
type Rows = ReturnType<typeof reviewRows>;
export function resultLabel(row: Rows[number], de: boolean) {
  const label = {
    completed: ['Completed', 'Erledigt'],
    failed: ['Needs practice', 'Üben'],
    missed: ['Missed', 'Ausgelassen'],
  }[row.status];
  return label[+de] + ' · ' + places[row.road][+de];
}
export function ExamReport({
  notes = {},
  rows,
  de,
  close,
}: {
  notes?: Record<string, string[]>;
  rows: Rows;
  de: boolean;
  close: () => void;
}) {
  const score = Math.max(0, 100 - rows.reduce((s, r) => s + r.points, 0));
  const good = rows.filter((r) => !r.points),
    bad = rows.filter((r) => r.points);
  const t = (en: string, german: string) => (de ? german : en);
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exam-title"
      className="fixed inset-0 z-[999] grid place-items-center bg-slate-950/75 p-3 backdrop-blur-sm"
    >
      <article className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-3xl bg-slate-50 text-slate-900 shadow-2xl">
        <header className="flex items-center justify-between gap-3 bg-[#103337] px-6 py-5 text-white">
          <div>
            <p className="text-xs font-bold tracking-widest text-teal-200">
              FAHRSTADT / {t('MOCK EXAM', 'PROBEPRÜFUNG')}
            </p>
            <h2 id="exam-title" className="mt-2 text-2xl font-bold">
              {t('Your driving report', 'Ihr Fahrbericht')}
            </h2>
            <p className="mt-1 text-sm">
              {good.length} {t('of', 'von')} {rows.length}{' '}
              {t('tasks completed without faults', 'Aufgaben fehlerfrei')}
            </p>
          </div>
          <div className="text-center">
            <b className="text-4xl">{score}</b> / 100
            <p className="text-xs text-teal-200">{t('Practice score', 'Übungspunkte')}</p>
          </div>
        </header>
        <main className="p-5 space-y-3">
          <h3 className="font-bold text-lg">
            {bad.length
              ? t('What to practise next', 'Was Sie noch üben sollten')
              : t('A clean drive', 'Fehlerfreie Fahrt')}
          </h3>
          {bad.map((row) => (
            <section
              key={row.road}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex justify-between gap-2">
                <h4 className="font-bold">{places[row.road][+de]}</h4>
                <b className="text-rose-700">−{row.points}</b>
              </div>
              {notes[row.road]?.map((message) => (
                <p key={message}>{message}</p>
              ))}
              {row.status === 'missed' && (
                <p className="mt-1 text-sm">
                  {row.road === 'parking'
                    ? t(
                        'Reverse parking was not completed. Back into the green bay, straighten up and hold still.',
                        'Rückwärtsparken nicht abgeschlossen. Fahren Sie rückwärts in die grüne Lücke, richten Sie das Auto aus und halten Sie an.',
                      )
                    : t(
                        'You skipped this section. Follow the instructed route through it on your next drive.',
                        'Sie haben diesen Abschnitt ausgelassen. Folgen Sie beim nächsten Mal der angesagten Strecke.',
                      )}
                </p>
              )}
              {(Object.keys(row.issues) as (keyof Counts)[]).map((k) => (
                <p className="mt-1 text-sm" key={k}>
                  {advice[k][+de]} {row.issues[k]! > 1 && '× ' + row.issues[k]}
                </p>
              ))}
              {row.status === 'failed' &&
                !notes[row.road] &&
                !Object.keys(row.issues).length &&
                t(
                  'Repeat the bay exercise with full observation and clearance.',
                  'Wiederholen Sie das Einparken mit Rundumblick und Abstand.',
                )}
            </section>
          ))}
          {good.length > 0 && (
            <details
              open={!bad.length}
              className="rounded-xl bg-teal-50 p-4 text-teal-950"
            >
              <summary className="cursor-pointer font-bold">
                {t('Completed without faults', 'Fehlerfrei erledigt')} ({good.length})
              </summary>
              {good.map((row) => (
                <p className="mt-2 text-sm" key={row.road}>
                  ✓ {places[row.road][+de]}
                </p>
              ))}
            </details>
          )}
          <p className="text-xs text-slate-600">
            {t(
              'Each recorded fault or missed task costs five points. This score is for practice only.',
              'Jeder Fehler und jede ausgelassene Aufgabe kostet fünf Punkte. Die Bewertung dient nur zum Üben.',
            )}
          </p>
        </main>
        <footer className="sticky bottom-0 bg-white p-3 border-t border-slate-200">
          <button
            autoFocus
            onClick={close}
            className="w-full cursor-pointer rounded-xl bg-teal-800 py-3 font-bold text-white"
          >
            {t('Return to map', 'Zurück zur Karte')}
          </button>
        </footer>
      </article>
    </div>,
    document.body,
  );
}
