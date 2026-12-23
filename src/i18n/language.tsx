import { useReview } from '@/hud/reviewClock';
import { touchPrompt } from '@/vehicle/touch';
import { create } from 'zustand';
import { useEffect } from 'react';
import { translate, type Language } from './messages';

export const useLanguage = create(() => ({ lang: 'en' as Language }));
export function useText() {
  const lang = useLanguage((s) => s.lang);
  const touch = useReview((s) => s.touch);
  return (text: string) =>
    touch ? touchPrompt(text, translate(lang, text), lang) : translate(lang, text);
}
function apply(lang: Language) {
  useLanguage.setState({ lang });
  document.documentElement.lang = lang;
  document.title =
    lang === 'de' ? 'Fahrstadt | Fahrtraining' : 'Fahrstadt | German driving practice';
}
export function useSavedLanguage() {
  useEffect(() => {
    try {
      apply(localStorage.getItem('fahrstadt.language') === 'de' ? 'de' : 'en');
    } catch {
      apply('en');
    }
  }, []);
}
export function Languages() {
  const lang = useLanguage((s) => s.lang);
  return (
    <div
      role="group"
      aria-label="Sprache / Language"
      className="flex rounded-lg border border-white/25 p-0.5 text-xs font-bold"
    >
      {(['en', 'de'] as const).map((code) => (
        <button
          key={code}
          lang={code}
          aria-pressed={lang === code}
          className="cursor-pointer rounded-md px-2 py-1 hover:bg-white/10 aria-pressed:bg-amber-300 aria-pressed:text-slate-950"
          onClick={() => {
            apply(code);
            try {
              localStorage.setItem('fahrstadt.language', code);
            } catch {
              /* Keep the in-memory preference. */
            }
          }}
        >
          {code === 'en' ? 'English' : 'Deutsch'}
        </button>
      ))}
    </div>
  );
}
