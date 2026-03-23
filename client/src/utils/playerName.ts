const KEY = 'chess-powers:playerName';

export const getStoredName = (): string => localStorage.getItem(KEY) ?? '';
export const setStoredName = (name: string): void => {
  if (name.trim()) localStorage.setItem(KEY, name.trim());
};
