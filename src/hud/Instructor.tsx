import { useLanguage } from '@/i18n/language';
import { useText } from '@/i18n/language';
import { useEffect, useState } from 'react';
import { useLesson } from '@/scene/CrossTraffic';
import { instruction } from '@/vehicle/instructor';
import { useInstruments } from './instruments';

export function Instructor() {
  const t = useText();
  const over = useInstruments((s) => s.limit !== null && s.speed > s.limit);
  const cue = useLesson((s) => instruction(s, over));
  const [voice, setVoice] = useState(false);
  const [failed, setFailed] = useState(false);
  const [repeat, setRepeat] = useState(0);
  const lang = useLanguage((s) => s.lang);
  const line = t(cue || 'Freie Fahrt. Achten Sie auf die Schilder.');
  useEffect(() => {
    if (!voice) return;
    let valid = true;
    const synth = window.speechSynthesis;
    function unavailable() {
      if (valid) {
        setFailed(true);
        setVoice(false);
      }
    }
    function speak() {
      try {
        const msg = new SpeechSynthesisUtterance(line);
        msg.lang = lang === 'de' ? 'de-DE' : 'en-GB';
        const preferred = synth
          .getVoices()
          .find((v) => v.lang.toLowerCase().startsWith(lang));
        if (preferred) msg.voice = preferred;
        msg.onerror = unavailable;
        synth.speak(msg);
      } catch {
        unavailable();
      }
    }
    // Drop transient physics states before starting an utterance.
    const timer = window.setTimeout(speak, 160);
    return () => {
      valid = false;
      window.clearTimeout(timer);
      synth?.cancel();
    };
  }, [line, voice, repeat, lang]);
  const style = 'cursor-pointer rounded-md bg-white/10 px-2 py-1 hover:bg-white/20';
  return (
    <section
      data-coach
      aria-label={t('Driving instructor')}
      className="w-full max-w-[25rem] min-w-0 rounded-xl bg-[#102338]/95 px-3 py-1.5 text-xs text-white shadow-md sm:w-[calc(100vw-425px)]"
    >
      <div className="flex flex-wrap items-center gap-1 font-bold">
        <span className="mr-auto text-[#ffcd41]">{t('Fahrlehrer')}</span>
        <button
          type="button"
          className={style}
          aria-pressed={voice}
          onClick={() => {
            setFailed(false);
            setVoice(!voice);
          }}
        >
          {t(failed ? 'Retry voice' : voice ? 'Voice on' : 'Voice off')}
        </button>
        {voice && (
          <button type="button" className={style} onClick={() => setRepeat((r) => r + 1)}>
            {t('Repeat')}
          </button>
        )}
      </div>
      <div lang={lang} role="status" data-instructor={cue} className="mt-1">
        {cue || voice ? line : t('WASD or arrows · G to shift')}
      </div>
      {failed && (
        <div className="text-amber-200">{t('Voice unavailable · captions active')}</div>
      )}
    </section>
  );
}
