export const TOTAL_BALLS = 75;
export const RECENT_LIMIT = 7;
export const AUTO_INTERVAL_MS = 6500;
export const STORAGE_KEY = 'noel_pop_bingo_v1';
export const MUTE_KEY = 'noel_pop_bingo_mute_v1';

export const BINGO_COLUMNS = [
  {
    letter: 'B',
    min: 1,
    max: 15,
    base: '#FF2A5F',
    light: '#FF7EA0',
    deep: '#9E0028',
    text: '#C80036',
    glow: 'rgba(255, 42, 95, 0.72)',
    hex: 0xff2a5f,
  },
  {
    letter: 'I',
    min: 16,
    max: 30,
    base: '#00D67D',
    light: '#6FFFD0',
    deep: '#006E40',
    text: '#007A47',
    glow: 'rgba(0, 214, 125, 0.72)',
    hex: 0x00d67d,
  },
  {
    letter: 'N',
    min: 31,
    max: 45,
    base: '#FFB703',
    light: '#FFF08A',
    deep: '#B84A00',
    text: '#B35300',
    glow: 'rgba(255, 183, 3, 0.78)',
    hex: 0xffb703,
  },
  {
    letter: 'G',
    min: 46,
    max: 60,
    base: '#00B4FF',
    light: '#8AE8FF',
    deep: '#0045B5',
    text: '#0055C4',
    glow: 'rgba(0, 180, 255, 0.74)',
    hex: 0x00b4ff,
  },
  {
    letter: 'O',
    min: 61,
    max: 75,
    base: '#D926FF',
    light: '#F49CFF',
    deep: '#61009E',
    text: '#8800C7',
    glow: 'rgba(217, 38, 255, 0.74)',
    hex: 0xd926ff,
  },
];

export const ALL_NUMBERS = Array.from({ length: TOTAL_BALLS }, (_, i) => i + 1);

export function getBallInfo(num) {
  const n = Number(num);
  const colIdx = Math.min(4, Math.max(0, Math.floor((n - 1) / 15)));
  const col = BINGO_COLUMNS[colIdx];
  return { number: n, colIdx, ...col };
}
