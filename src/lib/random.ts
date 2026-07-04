/**
 * Take n random items from arr, in random order (partial Fisher-Yates).
 * When n >= arr.length the whole array is returned shuffled.
 */
export const sampleN = <T,>(arr: T[], n: number): T[] => {
  const result = [...arr];
  const count = Math.min(n, result.length);
  for (let i = 0; i < count; i++) {
    const j = i + Math.floor(Math.random() * (result.length - i));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result.slice(0, count);
};
