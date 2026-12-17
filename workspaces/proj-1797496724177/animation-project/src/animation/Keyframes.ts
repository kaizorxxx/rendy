import type { V3 } from './math'

export type StageId = 'kitchen' | 'cells' | 'eye' | 'brain'
export type MoodId = 'kitchen' | 'lab' | 'eye' | 'brain'

/** Tiap "panggung" diletakkan jauh satu sama lain di satu scene; kamera berpindah antar-panggung (hard cut). */
export const STAGES: Record<StageId, V3> = {
  kitchen: [0, 0, 0],
  cells: [60, 0, 0],
  eye: [-60, 0, 0],
  brain: [0, 0, -60],
}

export interface Pose { p: V3; l: V3; fov: number }
export interface Shot { id: string; t0: number; t1: number; stage: StageId; mood: MoodId; from: Pose; to: Pose; shake?: number }

const P = (p: V3, l: V3, fov = 34): Pose => ({ p, l, fov })

/** Shot list — batas waktu mengikuti kalimat narasi (lihat src/data/narration.json). */
export const SHOTS: Shot[] = [
  // Hook: "Pernah nggak, baru beberapa detik memotong bawang merah..."
  { id: 'hook-macro', t0: 0, t1: 2.4, stage: 'kitchen', mood: 'kitchen', from: P([0.5, 1.3, 1.4], [0.1, 1.03, -0.05], 34), to: P([0.35, 1.22, 1.2], [0.12, 1.03, -0.05], 34), shake: 1 },
  { id: 'hook-medium', t0: 2.4, t1: 4.8, stage: 'kitchen', mood: 'kitchen', from: P([1.7, 1.6, 1.7], [0, 1.4, -0.3], 36), to: P([1.4, 1.55, 1.5], [0, 1.4, -0.3], 36) },
  { id: 'hook-face', t0: 4.8, t1: 7.7, stage: 'kitchen', mood: 'kitchen', from: P([0.5, 1.95, 2.3], [0, 1.8, -0.4], 30), to: P([0.2, 1.9, 2.0], [0, 1.8, -0.4], 30) },
  // "Padahal, kamu sama sekali nggak sedang sedih."
  { id: 'notsad-face', t0: 7.7, t1: 9.6, stage: 'kitchen', mood: 'kitchen', from: P([-0.5, 1.9, 2.4], [0, 1.8, -0.4], 30), to: P([-0.25, 1.87, 2.1], [0, 1.8, -0.4], 30) },
  { id: 'notsad-wide', t0: 9.6, t1: 11.4, stage: 'kitchen', mood: 'kitchen', from: P([0, 1.5, 4.2], [0, 1.25, -0.2], 38), to: P([0, 1.5, 3.6], [0, 1.28, -0.2], 38) },
  // "Ternyata, ada reaksi kimia yang terjadi di dalam bawang."
  { id: 'chem-onion', t0: 11.4, t1: 15.3, stage: 'kitchen', mood: 'kitchen', from: P([-0.5, 1.25, 1.2], [0.05, 1.03, -0.05], 34), to: P([0.2, 1.2, 1.0], [0.08, 1.03, -0.05], 34) },
  // "Ketika bawang dipotong, sel-selnya rusak, enzim bereaksi dengan sulfur"
  { id: 'cells-wide', t0: 15.3, t1: 18.6, stage: 'cells', mood: 'lab', from: P([0, 0, 11.5], [0, 0, 0], 32), to: P([0, 0, 10.6], [0, 0, 0], 32) },
  { id: 'cells-mix', t0: 18.6, t1: 21.2, stage: 'cells', mood: 'lab', from: P([0.3, -0.3, 8.2], [0, -0.3, 0], 32), to: P([0.3, -0.6, 6.9], [0, -0.6, 0], 32) },
  { id: 'cells-gas', t0: 21.2, t1: 23.0, stage: 'cells', mood: 'lab', from: P([0, 0.2, 8.2], [0, 0.2, 0], 32), to: P([0, 0.7, 9.2], [0, 0.7, 0], 32) },
  // "Reaksi ini menghasilkan zat yang mudah menguap bernama ..."
  { id: 'vapor-rise', t0: 23.0, t1: 25.2, stage: 'kitchen', mood: 'kitchen', from: P([0.6, 1.1, 1.3], [0, 1.45, -0.2], 36), to: P([0.55, 1.3, 1.5], [0, 1.65, -0.3], 36) },
  { id: 'vapor-wide', t0: 25.2, t1: 27.3, stage: 'kitchen', mood: 'kitchen', from: P([1.9, 1.7, 2.4], [0, 1.55, -0.3], 40), to: P([1.7, 1.7, 2.2], [0, 1.6, -0.3], 40) },
  // "Nah, ketika zat tersebut mencapai permukaan mata..."
  { id: 'vapor-face', t0: 27.3, t1: 30.0, stage: 'kitchen', mood: 'kitchen', from: P([1.3, 1.95, 2.2], [0, 1.8, -0.4], 30), to: P([0.9, 1.92, 1.9], [0, 1.8, -0.4], 30) },
  { id: 'eye-film', t0: 30.0, t1: 33.0, stage: 'eye', mood: 'eye', from: P([0, 0.2, 8.6], [0, 0, 0], 34), to: P([0, 0.1, 7.2], [0, 0, 0], 34) },
  { id: 'eye-nerve', t0: 33.0, t1: 35.3, stage: 'eye', mood: 'eye', from: P([1.8, 0.8, 6.5], [0.2, 0, 1], 32), to: P([1.1, 0.5, 5.0], [0.1, 0, 1], 32) },
  // "Otak kemudian menerima sinyal bahwa mata sedang mengalami iritasi."
  { id: 'brain-signal', t0: 35.3, t1: 38.0, stage: 'brain', mood: 'brain', from: P([-3.3, -0.5, 8.5], [-3.3, -0.5, 0], 36), to: P([0.4, 0.6, 7.0], [0.3, 0.2, 0], 36) },
  { id: 'brain-alert', t0: 38.0, t1: 41.3, stage: 'brain', mood: 'brain', from: P([0.5, 0.6, 9.5], [1.4, 0.3, 0], 36), to: P([1.1, 0.5, 8.2], [1.5, 0.35, 0], 36) },
  // "Sebagai respons perlindungan, kelenjar air mata ... lebih banyak air mata"
  { id: 'gland', t0: 41.3, t1: 44.6, stage: 'eye', mood: 'eye', from: P([2.4, 1.8, 9.5], [0.4, 0.5, 0], 34), to: P([1.8, 1.3, 8.0], [0.3, 0.4, 0], 34) },
  { id: 'flood', t0: 44.6, t1: 48.6, stage: 'eye', mood: 'eye', from: P([0, -0.2, 8.0], [0, -0.3, 0], 34), to: P([0, -0.6, 6.6], [0, -0.6, 0], 34) },
  // "Itulah sebabnya mata kita bisa tiba-tiba berair saat memotong bawang."
  { id: 'wipe-medium', t0: 48.6, t1: 51.0, stage: 'kitchen', mood: 'kitchen', from: P([1.5, 1.65, 1.9], [0, 1.55, -0.4], 36), to: P([1.2, 1.65, 1.7], [0, 1.55, -0.4], 36) },
  { id: 'wipe-face', t0: 51.0, t1: 53.3, stage: 'kitchen', mood: 'kitchen', from: P([0, 1.86, 2.6], [0, 1.8, -0.4], 30), to: P([0, 1.86, 2.2], [0, 1.8, -0.4], 30) },
  // "Jadi, bukan bawangnya yang membuat kita sedih, melainkan reaksi kimia kecil..."
  { id: 'end-push', t0: 53.3, t1: 56.0, stage: 'kitchen', mood: 'kitchen', from: P([0.2, 1.6, 3.8], [0, 1.4, -0.3], 38), to: P([0.1, 1.55, 3.0], [0, 1.4, -0.3], 38) },
  { id: 'end-pull', t0: 56.0, t1: 60.0, stage: 'kitchen', mood: 'kitchen', from: P([0, 1.55, 3.1], [0, 1.35, -0.3], 40), to: P([0, 1.5, 4.4], [0, 1.35, -0.3], 40) },
]

export interface Mood {
  amb: string; ambI: number; hemiSky: string; hemiGround: string; hemiI: number
  key: string; keyI: number; keyPos: V3; rim: string; rimI: number; rimPos: V3; bg: string
}
export const MOODS: Record<MoodId, Mood> = {
  kitchen: { amb: '#FFF8EE', ambI: 0.55, hemiSky: '#FFF3DC', hemiGround: '#C9B79C', hemiI: 0.3, key: '#FFE9C2', keyI: 1.25, keyPos: [2.5, 4, 3.2], rim: '#FFD9A0', rimI: 0.8, rimPos: [-3, 3, -3], bg: '#EFECE6' },
  lab: { amb: '#D9EEF5', ambI: 0.7, hemiSky: '#BDE3EE', hemiGround: '#2B4A57', hemiI: 0.35, key: '#FFFFFF', keyI: 1.05, keyPos: [2, 4, 6], rim: '#7FE0D0', rimI: 0.9, rimPos: [-3, 2, -4], bg: '#1F3944' },
  eye: { amb: '#FFF3EA', ambI: 0.7, hemiSky: '#FFFFFF', hemiGround: '#E8B9A0', hemiI: 0.3, key: '#FFFFFF', keyI: 1.1, keyPos: [-2, 3, 6], rim: '#FFB7A0', rimI: 0.7, rimPos: [3, 2, -3], bg: '#F2D5C4' },
  brain: { amb: '#B8C6E8', ambI: 0.6, hemiSky: '#8FA6E0', hemiGround: '#231F3A', hemiI: 0.3, key: '#C4D4FF', keyI: 1.2, keyPos: [2, 3, 6], rim: '#FF8FA0', rimI: 1.0, rimPos: [-3, 2, -4], bg: '#171C33' },
}

/** Label/chip teks di atas video (koordinat dalam ruang 1080x1920). */
export interface Label { t0: number; t1: number; text: string; x: number; y: number; color: string; size?: number; kind?: 'tag' | 'chip' }
export const LABELS: Label[] = [
  { t0: 8.1, t1: 11.2, text: 'BUKAN SEDIH!', x: 540, y: 330, color: '#FF8A65', size: 104, kind: 'tag' },
  { t0: 15.8, t1: 18.4, text: 'SEL BAWANG RUSAK', x: 540, y: 270, color: '#FFD166', size: 70, kind: 'tag' },
  { t0: 18.7, t1: 20.9, text: 'ENZIM', x: 300, y: 560, color: '#FFD84D', size: 76, kind: 'tag' },
  { t0: 19.1, t1: 21.1, text: 'SENYAWA SULFUR', x: 700, y: 1010, color: '#C9A6FF', size: 62, kind: 'tag' },
  { t0: 21.3, t1: 22.9, text: 'GAS!', x: 540, y: 300, color: '#E8DDFF', size: 120, kind: 'tag' },
  { t0: 15.4, t1: 23.0, text: 'MIKROSKOPIK', x: 190, y: 120, color: '#7FE0D0', size: 40, kind: 'chip' },
  { t0: 31.0, t1: 33.0, text: 'LAPISAN AIR MATA', x: 540, y: 300, color: '#7CD8FF', size: 72, kind: 'tag' },
  { t0: 33.3, t1: 35.2, text: 'UJUNG SARAF', x: 540, y: 300, color: '#FF8A3D', size: 90, kind: 'tag' },
  { t0: 30.0, t1: 35.3, text: 'MATA — DIPERBESAR', x: 250, y: 120, color: '#FF8A65', size: 40, kind: 'chip' },
  { t0: 36.2, t1: 38.0, text: 'SINYAL DIKIRIM', x: 540, y: 300, color: '#FFB347', size: 80, kind: 'tag' },
  { t0: 38.3, t1: 41.2, text: 'IRITASI!', x: 540, y: 300, color: '#FF6B6B', size: 130, kind: 'tag' },
  { t0: 35.3, t1: 41.3, text: 'OTAK', x: 130, y: 120, color: '#FF8FA0', size: 40, kind: 'chip' },
  { t0: 41.6, t1: 44.4, text: 'KELENJAR AIR MATA', x: 540, y: 300, color: '#E5546B', size: 70, kind: 'tag' },
  { t0: 44.9, t1: 48.4, text: 'AIR MATA MELIMPAH', x: 540, y: 300, color: '#2AA7D9', size: 70, kind: 'tag' },
]

export interface Card { id: 'hook' | 'reaction' | 'chem' | 'final'; t0: number; t1: number }
export const CARDS: Card[] = [
  { id: 'hook', t0: 0.1, t1: 3.0 },
  { id: 'reaction', t0: 12.0, t1: 15.1 },
  { id: 'chem', t0: 23.3, t1: 27.2 },
  { id: 'final', t0: 56.6, t1: 59.5 },
]
