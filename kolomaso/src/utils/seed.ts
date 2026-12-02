import { saveFrame } from '@/services/frames'
import { saveOptician } from '@/services/opticians'

import type { Frame } from '@/types/frame'
import type { Optician } from '@/types/optician'

const opticians: Optician[] = [
  {
    id: 'optique-analakely',
    name: 'Optique Analakely',
    district: 'Analakely',
    phone: '+261 34 00 000 01',
    address: 'Analakely, Antananarivo',
  },
  {
    id: 'vision-tana-ankorondrano',
    name: 'Vision Tana Ankorondrano',
    district: 'Ankorondrano',
    phone: '+261 34 00 000 02',
    address: 'Ankorondrano, Antananarivo',
  },
  {
    id: 'madaoptic-ivandry',
    name: 'MadaOptic Ivandry',
    district: 'Ivandry',
    phone: '+261 34 00 000 03',
    address: 'Ivandry, Antananarivo',
  },
  {
    id: 'cristal-vue-antaninarenina',
    name: 'Cristal Vue Antaninarenina',
    district: 'Antaninarenina',
    phone: '+261 34 00 000 04',
    address: 'Antaninarenina, Antananarivo',
  },
]

const frames: Frame[] = [
  {
    id: 'frame-01',
    name: 'Classique Élégance',
    brand: 'OptiMada',
    category: 'vue',
    shape: 'rectangulaire',
    material: 'acetate',
    color: 'Noir',
    priceMga: 180000,
    imageUrl: '/frames/frame-01.png',
    recommendedFor: ['rond', 'ovale'],
    availableOpticianIds: [
      'optique-analakely',
      'vision-tana-ankorondrano',
    ],
    dimensions: {
      lensWidth: 52,
      bridge: 18,
      temple: 140,
    },
  },

  {
    id: 'frame-02',
    name: 'Urban Square',
    brand: 'OptiMada',
    category: 'vue',
    shape: 'carree',
    material: 'acetate',
    color: 'Écaille',
    priceMga: 220000,
    imageUrl: '/frames/frame-02.png',
    recommendedFor: ['rond', 'ovale'],
    availableOpticianIds: [
      'optique-analakely',
      'madaoptic-ivandry',
    ],
    dimensions: {
      lensWidth: 53,
      bridge: 18,
      temple: 140,
    },
  },

  {
    id: 'frame-03',
    name: 'Aviator Classic',
    brand: 'OptiMada',
    category: 'soleil',
    shape: 'aviateur',
    material: 'metal',
    color: 'Doré',
    priceMga: 250000,
    imageUrl: '/frames/frame-03.png',
    recommendedFor: ['carre', 'coeur'],
    availableOpticianIds: [
      'vision-tana-ankorondrano',
      'cristal-vue-antaninarenina',
    ],
    dimensions: {
      lensWidth: 55,
      bridge: 17,
      temple: 140,
    },
  },

  {
    id: 'frame-04',
    name: 'Soft Round',
    brand: 'OptiMada',
    category: 'vue',
    shape: 'ronde',
    material: 'metal',
    color: 'Argent',
    priceMga: 160000,
    imageUrl: '/frames/frame-04.png',
    recommendedFor: ['carre'],
    availableOpticianIds: [
      'optique-analakely',
      'madaoptic-ivandry',
    ],
    dimensions: {
      lensWidth: 50,
      bridge: 20,
      temple: 138,
    },
  },

  {
    id: 'frame-05',
    name: 'Butterfly Élégance',
    brand: 'OptiMada',
    category: 'vue',
    shape: 'papillon',
    material: 'acetate',
    color: 'Bordeaux',
    priceMga: 280000,
    imageUrl: '/frames/frame-05.png',
    recommendedFor: ['coeur', 'ovale'],
    availableOpticianIds: [
      'vision-tana-ankorondrano',
      'cristal-vue-antaninarenina',
    ],
    dimensions: {
      lensWidth: 54,
      bridge: 17,
      temple: 140,
    },
  },

  {
    id: 'frame-06',
    name: 'Titanium Light',
    brand: 'OptiMada',
    category: 'vue',
    shape: 'rectangulaire',
    material: 'titane',
    color: 'Gris',
    priceMga: 320000,
    imageUrl: '/frames/frame-06.png',
    recommendedFor: ['rond', 'ovale'],
    availableOpticianIds: [
      'madaoptic-ivandry',
      'cristal-vue-antaninarenina',
    ],
    dimensions: {
      lensWidth: 52,
      bridge: 18,
      temple: 140,
    },
  },

  {
    id: 'frame-07',
    name: 'Classic Round',
    brand: 'OptiMada',
    category: 'vue',
    shape: 'ronde',
    material: 'acetate',
    color: 'Noir',
    priceMga: 190000,
    imageUrl: '/frames/frame-07.png',
    recommendedFor: ['carre'],
    availableOpticianIds: [
      'optique-analakely',
      'cristal-vue-antaninarenina',
    ],
    dimensions: {
      lensWidth: 50,
      bridge: 19,
      temple: 138,
    },
  },

  {
    id: 'frame-08',
    name: 'Modern Square',
    brand: 'OptiMada',
    category: 'vue',
    shape: 'carree',
    material: 'acetate',
    color: 'Bleu nuit',
    priceMga: 210000,
    imageUrl: '/frames/frame-08.png',
    recommendedFor: ['rond'],
    availableOpticianIds: [
      'vision-tana-ankorondrano',
      'madaoptic-ivandry',
    ],
    dimensions: {
      lensWidth: 54,
      bridge: 17,
      temple: 140,
    },
  },

  {
    id: 'frame-09',
    name: 'Aviator Gold',
    brand: 'OptiMada',
    category: 'soleil',
    shape: 'aviateur',
    material: 'metal',
    color: 'Or',
    priceMga: 290000,
    imageUrl: '/frames/frame-09.png',
    recommendedFor: ['carre', 'coeur'],
    availableOpticianIds: [
      'optique-analakely',
      'cristal-vue-antaninarenina',
    ],
    dimensions: {
      lensWidth: 55,
      bridge: 17,
      temple: 140,
    },
  },

  {
    id: 'frame-10',
    name: 'Papillon Rose',
    brand: 'OptiMada',
    category: 'vue',
    shape: 'papillon',
    material: 'acetate',
    color: 'Rose',
    priceMga: 230000,
    imageUrl: '/frames/frame-10.png',
    recommendedFor: ['coeur', 'ovale'],
    availableOpticianIds: [
      'madaoptic-ivandry',
    ],
    dimensions: {
      lensWidth: 53,
      bridge: 18,
      temple: 140,
    },
  },

  {
    id: 'frame-11',
    name: 'Sport Active',
    brand: 'OptiMada',
    category: 'sport',
    shape: 'rectangulaire',
    material: 'acetate',
    color: 'Noir',
    priceMga: 200000,
    imageUrl: '/frames/frame-11.png',
    recommendedFor: ['rond', 'ovale'],
    availableOpticianIds: [
      'vision-tana-ankorondrano',
      'madaoptic-ivandry',
    ],
    dimensions: {
      lensWidth: 54,
      bridge: 18,
      temple: 142,
    },
  },

  {
    id: 'frame-12',
    name: 'Minimal Titanium',
    brand: 'OptiMada',
    category: 'vue',
    shape: 'ronde',
    material: 'titane',
    color: 'Noir mat',
    priceMga: 350000,
    imageUrl: '/frames/frame-12.png',
    recommendedFor: ['carre', 'ovale'],
    availableOpticianIds: [
      'cristal-vue-antaninarenina',
    ],
    dimensions: {
      lensWidth: 51,
      bridge: 19,
      temple: 140,
    },
  },

  {
    id: 'frame-13',
    name: 'Urban Aviator',
    brand: 'OptiMada',
    category: 'soleil',
    shape: 'aviateur',
    material: 'acetate',
    color: 'Brun',
    priceMga: 260000,
    imageUrl: '/frames/frame-13.png',
    recommendedFor: ['coeur', 'carre'],
    availableOpticianIds: [
      'optique-analakely',
      'vision-tana-ankorondrano',
    ],
    dimensions: {
      lensWidth: 56,
      bridge: 17,
      temple: 142,
    },
  },

  {
    id: 'frame-14',
    name: 'Soft Rectangle',
    brand: 'OptiMada',
    category: 'vue',
    shape: 'rectangulaire',
    material: 'metal',
    color: 'Rose gold',
    priceMga: 240000,
    imageUrl: '/frames/frame-14.png',
    recommendedFor: ['rond', 'coeur'],
    availableOpticianIds: [
      'madaoptic-ivandry',
      'cristal-vue-antaninarenina',
    ],
    dimensions: {
      lensWidth: 52,
      bridge: 18,
      temple: 140,
    },
  },

  {
    id: 'frame-15',
    name: 'Papillon Black',
    brand: 'OptiMada',
    category: 'vue',
    shape: 'papillon',
    material: 'acetate',
    color: 'Noir',
    priceMga: 270000,
    imageUrl: '/frames/frame-15.png',
    recommendedFor: ['coeur', 'ovale'],
    availableOpticianIds: [
      'optique-analakely',
      'cristal-vue-antaninarenina',
    ],
    dimensions: {
      lensWidth: 54,
      bridge: 17,
      temple: 140,
    },
  },
]

export async function seedDatabase(): Promise<void> {
  for (const optician of opticians) {
    await saveOptician(optician)
  }

  for (const frame of frames) {
    await saveFrame(frame)
  }
}