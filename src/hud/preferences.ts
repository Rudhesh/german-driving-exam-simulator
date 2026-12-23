import { create } from 'zustand';
export const usePreferences = create(() => ({
  eco: false,
  quality: 'medium' as 'low' | 'medium' | 'high',
  wet: false,
  evening: false,
  volume: 35,
  music: 18,
  ambience: 65,
  unavailable: false,
}));
