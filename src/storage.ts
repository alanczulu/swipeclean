import AsyncStorage from '@react-native-async-storage/async-storage';

export type Choice = 'keep' | 'delete';

export type Progress = {
  choices: Record<string, Choice>;
  round: string[];
  sinceAsk: number;
};

export const emptyProgress: Progress = { choices: {}, round: [], sinceAsk: 0 };

const KEY = 'swipeclean.progress';

export async function loadProgress(): Promise<Progress> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...emptyProgress, ...JSON.parse(raw) } : emptyProgress;
  } catch {
    return emptyProgress;
  }
}

export function saveProgress(progress: Progress) {
  AsyncStorage.setItem(KEY, JSON.stringify(progress)).catch(() => {});
}
