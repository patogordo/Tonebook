// Timbres de músicas conhecidas, pensados para uma Les Paul com humbuckers. São pontos de partida: ajuste no ouvido.
// Convertidos dos timbres do Tonebook original (valores 0–1 por CC) para valor real de cada parâmetro. Os "Level" de
// MOD, DEL e REV saíram porque o pedal ignora esses controles (docs/livtra/MIDI_MAPPING_NOTES.md).
import type { Tone } from './tone'

export interface SongPart {
  name: string
  hint: string
  tone: Tone
}

export interface Song {
  title: string
  artist: string
  parts: SongPart[]
}

export const SONGS: Song[] = [
  {
    title: 'Let It Happen',
    artist: 'Tame Impala',
    parts: [
      {
        name: 'Guitarra',
        hint: 'Chave no meio (os dois microfones), tone aberto. Compressão forte, phaser lento e eco analógico curto num AC30 limpo.',
        tone: {
          fx1: {
            typeId: 3,
            params: { comp_threshold: -26.9, ratio: 7.9, knee: 6, attack: 4.7, release: 196.9, makeup: 19.1 },
          },
          amp: {
            typeId: 24,
            params: { gain: 0.3, bass: -4, mid: 0.1, treble: 3.1, level: 95.3 },
          },
          cab: {
            typeId: 24,
            params: { low_cut: 137.3, high_cut: 11196, level: 80.3 },
          },
          mod: {
            typeId: 1,
            params: { rate: 0.79, feedback: -29.2, mix: 50.4 },
          },
          del: {
            typeId: 0,
            params: { delay: 363, feedback: 28.4, age: 40.2, mix: 22 },
          },
          rev: {
            typeId: 1,
            params: { decay: 3.4, pre_delay: 12, tone: 59.8, mod: 25.2, mix: 15 },
          },
          eq: {
            typeId: 1,
            params: { b120: -1.5, b250: -3, b500: -2, b1k: 0.1, b2k: 2, b4k: 3 },
          },
        },
      },
    ],
  },
  {
    title: 'Creep',
    artist: 'Radiohead',
    parts: [
      {
        name: 'Estrofe',
        hint: 'Microfone do braço. Fender limpo, chorus leve e sala pequena.',
        tone: {
          amp: {
            typeId: 5,
            params: { gain: 0.5, bass: -2, mid: 1, treble: 4, level: 80.3 },
          },
          cab: {
            typeId: 4,
            params: { low_cut: 101.3, high_cut: 10041.9, level: 80.3 },
          },
          mod: {
            typeId: 0,
            params: { rate: 1.19, depth: 0.4 },
          },
          rev: {
            typeId: 0,
            params: { decay: 2.2, pre_delay: 8.2, tone: 59.8, mod: 10.2, mix: 19.7 },
          },
        },
      },
      {
        name: 'Refrão',
        hint: 'Microfone da ponte. Distorção num AC30 e gate para o "chunk" cortar seco.',
        tone: {
          fx1: {
            typeId: 0,
            params: { threshold: -59.8 },
          },
          fx2: {
            typeId: 2,
            params: { gain: 0.75, tone: 55.1, level: 65.4 },
          },
          amp: {
            typeId: 24,
            params: { gain: 0.65, bass: -1, mid: 2, treble: 3.1, level: 74.8 },
          },
          cab: {
            typeId: 24,
            params: { low_cut: 117.9, high_cut: 9006.9, level: 80.3 },
          },
          rev: {
            typeId: 0,
            params: { decay: 1.7, pre_delay: 5.7, tone: 59.8, mod: 0, mix: 15 },
          },
        },
      },
    ],
  },
  {
    title: 'No Surprises',
    artist: 'Radiohead',
    parts: [
      {
        name: 'Arpejo',
        hint: 'Microfone do braço com o tone da guitarra um pouco fechado. Fender limpo, compressão leve, chorus lento e plate.',
        tone: {
          fx1: {
            typeId: 3,
            params: { comp_threshold: -29.8, ratio: 3.8, knee: 7.2, attack: 20.5, release: 299.2, makeup: 4.7 },
          },
          amp: {
            typeId: 5,
            params: { gain: 0.45, bass: -3.1, mid: 0.1, treble: 5, level: 80.3 },
          },
          cab: {
            typeId: 4,
            params: { low_cut: 117.9, high_cut: 12711, level: 80.3 },
          },
          mod: {
            typeId: 0,
            params: { rate: 0.82, depth: 0.3 },
          },
          rev: {
            typeId: 1,
            params: { decay: 4.5, pre_delay: 12, tone: 59.8, mod: 29.9, mix: 22 },
          },
        },
      },
    ],
  },
  {
    title: 'Jane!',
    artist: 'The Long Faces',
    parts: [
      {
        name: 'Riff',
        hint: 'Microfone da ponte. TS9 empurrando um Marshall com pouco ganho: seco, médio na frente, gate para cortar firme.',
        tone: {
          fx1: {
            typeId: 0,
            params: { threshold: -59.8 },
          },
          fx2: {
            typeId: 0,
            params: { gain: 0.35, tone: 55.1, level: 70.1 },
          },
          amp: {
            typeId: 7,
            params: { gain: 0.55, bass: -1, mid: 3.1, treble: 2, level: 74.8 },
          },
          cab: {
            typeId: 7,
            params: { low_cut: 137.3, high_cut: 9006.9, level: 80.3 },
          },
          rev: {
            typeId: 0,
            params: { decay: 2.2, pre_delay: 6.3, tone: 59.8, mod: 4.7, mix: 11.8 },
          },
        },
      },
      {
        name: 'Solo',
        hint: 'Microfone da ponte. Klone no Marshall com mais ganho, delay curto e plate para sustentar.',
        tone: {
          fx1: {
            typeId: 0,
            params: { threshold: -65.4 },
          },
          fx2: {
            typeId: 1,
            params: { gain: 0.45, tone: 59.8, level: 74.8 },
          },
          amp: {
            typeId: 8,
            params: { gain: 0.65, bass: -1, mid: 3.1, treble: 2, level: 80.3 },
          },
          cab: {
            typeId: 7,
            params: { low_cut: 117.9, high_cut: 10041.9, level: 80.3 },
          },
          del: {
            typeId: 1,
            params: { time: 1039.4, feedback: 28.4, mix: 19.7 },
          },
          rev: {
            typeId: 1,
            params: { decay: 4.5, pre_delay: 12, tone: 59.8, mod: 25.2, mix: 19.7 },
          },
        },
      },
    ],
  },
  {
    title: 'Come As You Are',
    artist: 'Nirvana',
    parts: [
      {
        name: 'Riff',
        hint: 'Microfone da ponte, afinação um tom abaixo como na gravação. Limpo com chorus fundo, o "aquático" do Small Clone.',
        tone: {
          amp: {
            typeId: 5,
            params: { gain: 0.4, bass: -1, mid: 0.1, treble: 3.1, level: 80.3 },
          },
          cab: {
            typeId: 4,
            params: { low_cut: 101.3, high_cut: 11196, level: 80.3 },
          },
          mod: {
            typeId: 0,
            params: { rate: 1.36, depth: 0.75 },
          },
          rev: {
            typeId: 0,
            params: { decay: 2.2, pre_delay: 6.3, tone: 59.8, mod: 10.2, mix: 11.8 },
          },
        },
      },
      {
        name: 'Refrão e solo',
        hint: 'Microfone da ponte. Distorção Boss DS num Fender Bassman, com o chorus mais leve por baixo.',
        tone: {
          fx1: {
            typeId: 0,
            params: { threshold: -59.8 },
          },
          fx2: {
            typeId: 3,
            params: { gain: 0.6, tone: 50.4, level: 70.1 },
          },
          amp: {
            typeId: 4,
            params: { gain: 0.45, bass: 0.1, mid: 0.1, treble: 2, level: 74.8 },
          },
          cab: {
            typeId: 5,
            params: { low_cut: 117.9, high_cut: 9006.9, level: 80.3 },
          },
          mod: {
            typeId: 0,
            params: { rate: 1.36, depth: 0.55 },
          },
          rev: {
            typeId: 0,
            params: { decay: 1.9, pre_delay: 5.7, tone: 59.8, mod: 0, mix: 11.8 },
          },
        },
      },
    ],
  },
  {
    title: 'Seven Nation Army',
    artist: 'The White Stripes',
    parts: [
      {
        name: 'Riff e refrão',
        hint: 'Microfone da ponte. Riff com palm muting: fica fechado e grave. Solte a mão no refrão e o fuzz abre, sem trocar de preset.',
        tone: {
          fx1: {
            typeId: 0,
            params: { threshold: -70.1 },
          },
          fx2: {
            typeId: 4,
            params: { gain: 0.5, tone: 44.9, level: 65.4 },
          },
          amp: {
            typeId: 4,
            params: { gain: 0.5, bass: 1, mid: 2, treble: 1, level: 80.3 },
          },
          cab: {
            typeId: 5,
            params: { low_cut: 61, high_cut: 7933.3, level: 80.3 },
          },
          rev: {
            typeId: 0,
            params: { decay: 1.9, pre_delay: 3.8, tone: 59.8, mod: 0, mix: 10.2 },
          },
        },
      },
    ],
  },
  {
    title: 'Pluto Projector',
    artist: 'Rex Orange County',
    parts: [
      {
        name: 'Guitarra',
        hint: 'Microfone do braço com o tone da guitarra em uns 6. Fender limpo e quente, compressão leve e reverb de sala grande.',
        tone: {
          fx1: {
            typeId: 3,
            params: { comp_threshold: -19.8, ratio: 2.9, knee: 6, attack: 15.7, release: 252, makeup: 7 },
          },
          amp: {
            typeId: 5,
            params: { gain: 0.35, bass: 0.1, mid: 0.1, treble: 1, level: 89.8 },
          },
          cab: {
            typeId: 4,
            params: { low_cut: 84.8, high_cut: 9006.9, level: 80.3 },
          },
          rev: {
            typeId: 2,
            params: { decay: 4.5, pre_delay: 12, tone: 50.4, lf_damp: 29.9, mix: 19.7 },
          },
        },
      },
    ],
  },
  {
    title: 'Impostor Syndrome',
    artist: 'Sidney Gish',
    parts: [
      {
        name: 'Guitarra',
        hint: 'Chave no meio ou microfone da ponte, tone aberto. Limpo, brilhante e seco, compressão leve para os acordes rápidos soarem por igual.',
        tone: {
          fx1: {
            typeId: 3,
            params: { comp_threshold: -18, ratio: 2.3, knee: 6, attack: 9.4, release: 149.6, makeup: 5.1 },
          },
          amp: {
            typeId: 20,
            params: { gain: 0.4, bass: -3.1, mid: 1, treble: 3.1, level: 89.8 },
          },
          cab: {
            typeId: 4,
            params: { low_cut: 117.9, high_cut: 12711, level: 80.3 },
          },
          rev: {
            typeId: 0,
            params: { decay: 2.2, pre_delay: 3.8, tone: 59.8, mod: 10.2, mix: 10.2 },
          },
          eq: {
            typeId: 1,
            params: { b120: -1.5, b250: -2.5, b500: -1.5, b1k: 0.1, b2k: 1.8, b4k: 2.5 },
          },
        },
      },
    ],
  },
  {
    title: 'At Doom\'s Gate (E1M1)',
    artist: 'Bobby Prince · Doom (1993)',
    parts: [
      {
        name: 'Riff',
        hint: 'Microfone da ponte. Riff em mi com palm muting; solte a mão nos acentos e o gate corta seco nas pausas.',
        tone: {
          fx1: {
            typeId: 0,
            params: { threshold: -49.6 },
          },
          fx2: {
            typeId: 0,
            params: { gain: 0.1, tone: 59.8, level: 85 },
          },
          amp: {
            typeId: 12,
            params: { gain: 0.6, bass: -1, mid: -1, treble: 2, level: 74.8 },
          },
          cab: {
            typeId: 13,
            params: { low_cut: 137.3, high_cut: 10041.9, level: 80.3 },
          },
          rev: {
            typeId: 0,
            params: { decay: 1.7, pre_delay: 3.8, tone: 59.8, mod: 0, mix: 7.9 },
          },
        },
      },
    ],
  },
]
