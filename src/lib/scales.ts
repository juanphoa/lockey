/**
 * Camelot wheel, one step at a time.
 * Even moves switch to the relative major or minor (same slice).
 * Odd moves go to the next number on that ring (one accidental).
 * Major is the major scale. Minor is the natural minor scale.
 * The color stays with the key for three finished patterns, then both move.
 */
export const KEYS = [
  { id: "8B", name: "C major", notes: [523.25, 587.33, 659.26, 698.46, 783.99, 880, 987.77] },
  { id: "8A", name: "A minor", notes: [440, 493.88, 523.25, 587.33, 659.26, 698.46, 783.99] },
  { id: "9A", name: "E minor", notes: [659.26, 739.99, 783.99, 880, 987.77, 1046.5, 1174.66] },
  { id: "9B", name: "G major", notes: [783.99, 880, 987.77, 1046.5, 1174.66, 1318.51, 1479.98] },
  { id: "10B", name: "D major", notes: [587.33, 659.26, 739.99, 783.99, 880, 987.77, 1108.73] },
  { id: "10A", name: "B minor", notes: [493.88, 554.37, 587.33, 659.26, 739.99, 783.99, 880] },
  { id: "11A", name: "F-sharp minor", notes: [739.99, 830.61, 880, 987.77, 1108.73, 1174.66, 1318.51] },
  { id: "11B", name: "A major", notes: [880, 987.77, 1108.73, 1174.66, 1318.51, 1479.98, 1661.22] },
  { id: "12B", name: "E major", notes: [659.26, 739.99, 830.61, 880, 987.77, 1108.73, 1244.51] },
  { id: "12A", name: "C-sharp minor", notes: [554.37, 622.25, 659.26, 739.99, 830.61, 880, 987.77] },
  { id: "1A", name: "A-flat minor", notes: [830.61, 932.33, 987.77, 1108.73, 1244.51, 1318.51, 1479.98] },
  { id: "1B", name: "B major", notes: [987.77, 1108.73, 1244.51, 1318.51, 1479.98, 1661.22, 1864.66] },
  { id: "2B", name: "F-sharp major", notes: [739.99, 830.61, 932.33, 987.77, 1108.73, 1244.51, 1396.91] },
  { id: "2A", name: "E-flat minor", notes: [622.25, 698.46, 739.99, 830.61, 932.33, 987.77, 1108.73] },
  { id: "3A", name: "B-flat minor", notes: [466.16, 523.25, 554.37, 622.25, 698.46, 739.99, 830.61] },
  { id: "3B", name: "D-flat major", notes: [554.37, 622.25, 698.46, 739.99, 830.61, 932.33, 1046.5] },
  { id: "4B", name: "A-flat major", notes: [830.61, 932.33, 1046.5, 1108.73, 1244.51, 1396.91, 1567.98] },
  { id: "4A", name: "F minor", notes: [698.46, 783.99, 830.61, 932.33, 1046.5, 1108.73, 1244.51] },
  { id: "5A", name: "C minor", notes: [523.25, 587.33, 622.25, 698.46, 783.99, 830.61, 932.33] },
  { id: "5B", name: "E-flat major", notes: [622.25, 698.46, 783.99, 830.61, 932.33, 1046.5, 1174.66] },
  { id: "6B", name: "B-flat major", notes: [466.16, 523.25, 587.33, 622.25, 698.46, 783.99, 880] },
  { id: "6A", name: "G minor", notes: [392, 440, 466.16, 523.25, 587.33, 622.25, 698.46] },
  { id: "7A", name: "D minor", notes: [587.33, 659.26, 698.46, 783.99, 880, 932.33, 1046.5] },
  { id: "7B", name: "F major", notes: [698.46, 783.99, 880, 932.33, 1046.5, 1174.66, 1318.51] },
] as const;

export const KEY_COUNT = KEYS.length;
/** Finished patterns per key before the color/key advances. */
export const RUN = 3;

export function keyForPattern(completed: number): number {
  return Math.floor(Math.max(0, completed) / RUN) % KEY_COUNT;
}

export function keyColor(key: number): string {
  return `var(--color-key-${((key % KEY_COUNT) + KEY_COUNT) % KEY_COUNT})`;
}

/** Stay inside this key. After the seven scale notes, continue an octave higher. */
export function noteInKey(key: number, step: number): number {
  const scale = KEYS[((key % KEY_COUNT) + KEY_COUNT) % KEY_COUNT].notes;
  const base = scale[step % scale.length];
  return base * 2 ** Math.floor(step / scale.length);
}

/**
 * Nine dots, nine different notes of the current key.
 * Top row is higher than the row below it. Left to right rises on the
 * top and bottom rows. The middle row runs the other way, so an S
 * (top right, across to the left, back across the middle, then left
 * along the bottom) walks down the scale.
 */
export function noteForDot(key: number, dot: number): number {
  const row = Math.floor(dot / 3);
  const col = dot % 3;
  const stepCol = row === 1 ? 2 - col : col;
  return noteInKey(key, (2 - row) * 3 + stepCol);
}
