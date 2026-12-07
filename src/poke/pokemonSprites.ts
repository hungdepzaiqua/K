// Hand-crafted 16x16 pixel-art sprite matrices for Pokemon, Trainers, Nurse Joy, and Items
// Every sprite has 2 frames (idle/step & lunge/action) rendered onto offscreen crisp pixel canvases.

type Palette = Record<string, string>;

export interface PixelSpriteSpec {
  palette: Palette;
  frames: string[][];
}

export const POKE_SPRITES: Record<string, PixelSpriteSpec> = {
  pikachu: {
    palette: {
      '.': 'transparent',
      K: '#1c1917',
      Y: '#facc15',
      L: '#fef08a',
      R: '#ef4444',
      B: '#92400e',
      W: '#ffffff',
    },
    frames: [
      [
        '.KK..........KK.',
        '.KYK........KYK.',
        '..KYK......KYK..',
        '..KYYKKKKKKYYK..',
        '..KYYYYYYYYYYK..',
        '.KYYKYYYYYYKYYK.',
        '.KYRYYKYYKYYRYK.',
        '..KYYYYYYYYYYK..',
        '..KYYLLLLLLYYK.Y',
        '..KYYYYYYYYYYKYY',
        '..KYYBBBBBBYYKY.',
        '...KYYYYYYYYKK..',
        '...KYYK..KYYK...',
        '...KBBK..KBBK...',
        '................',
        '................',
      ],
      [
        '................',
        '.KK..........KK.',
        '.KYK........KYK.',
        '..KYYKKKKKKYYK..',
        '..KYYYYYYYYYYK..',
        '.KYYKYYYYYYKYYK.',
        '.KYRYYKYYKYYRYK.',
        '..KYYYYYYYYYYKYY',
        '..KYYLLLLLLYYKY.',
        '..KYYYYYYYYYYK..',
        '..KYYBBBBBBYYK..',
        '...KYYYYYYYYK...',
        '..KYYK....KYYK..',
        '..KBBK....KBBK..',
        '................',
        '................',
      ],
    ],
  },
  charmander: {
    palette: {
      '.': 'transparent',
      K: '#27140d',
      O: '#fb923c',
      D: '#ea580c',
      C: '#fde68a',
      R: '#ef4444',
      Y: '#fde047',
      W: '#ffffff',
    },
    frames: [
      [
        '....KKKKKK......',
        '...KOOOOOOK.....',
        '..KOOOOOOOOOK...',
        '..KOOWKOOOWKOK..',
        '..KOOKKOOOKKOK..',
        '...KOOOOOOOOOK..',
        '...KOCCCCCCOK.Y.',
        '..KOOCCCCCCOKRYR',
        '..KOOCCCCCCOKROK',
        '...KOOCCCCOOKOO.',
        '...KOOOOOOOOK...',
        '...KOOK..KOOK...',
        '..KWWK....KWWK..',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '....KKKKKK......',
        '...KOOOOOOK.....',
        '..KOOOOOOOOOK...',
        '..KOOWKOOOWKOK..',
        '..KOOKKOOOKKOK.Y',
        '...KOOOOOOOOOKRY',
        '..KOOCCCCCCOKROK',
        '..KOOCCCCCCOKOO.',
        '...KOOCCCCOOK...',
        '...KOOOOOOOOK...',
        '..KOOK....KOOK..',
        '..KWWK....KWWK..',
        '................',
        '................',
        '................',
      ],
    ],
  },
  squirtle: {
    palette: {
      '.': 'transparent',
      K: '#0f2233',
      B: '#38bdf8',
      L: '#7dd3fc',
      S: '#92400e', // brown shell
      C: '#fef08a', // cream belly
      W: '#ffffff',
    },
    frames: [
      [
        '....KKKKKK......',
        '...KBBBBBBK.....',
        '..KBBBBBBBBK....',
        '..KBWKBBBWKBK...',
        '..KBKKBBBKKBK...',
        '...KBBBBBBBBK...',
        '..KSSCCCCCCSSK..',
        '.KSSSCCCCCCSSK..',
        '.KSSSCCCCCCSSKB.',
        '..KSSCCCCCCSSKBB',
        '..KSSBBBBBBSSKK.',
        '...KBBK..KBBK...',
        '..KBBK....KBBK..',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '....KKKKKK......',
        '...KBBBBBBK.....',
        '..KBBBBBBBBK....',
        '..KBWKBBBWKBK...',
        '..KBKKBBBKKBK...',
        '..KSSCCCCCCSSK..',
        '.KSSSCCCCCCSSKB.',
        '.KSSSCCCCCCSSKBB',
        '..KSSCCCCCCSSKK.',
        '..KSSBBBBBBSSK..',
        '..KBBK....KBBK..',
        '.KBBK......KBBK.',
        '................',
        '................',
        '................',
      ],
    ],
  },
  bulbasaur: {
    palette: {
      '.': 'transparent',
      K: '#12261a',
      G: '#4ade80',
      D: '#16a34a',
      T: '#2dd4bf', // teal skin
      R: '#ef4444',
      W: '#ffffff',
    },
    frames: [
      [
        '......KKKK......',
        '....KKGGGGKK....',
        '...KGGDDDDGGK...',
        '..KKGGGGGGGGKK..',
        '.KTTTGGGGGGTTTK.',
        '.KTTWKTKKTKWTTK.',
        '.KTTTRTTTTTRTTK.',
        '.KTTTTTTTTTTTTK.',
        '..KTTDDDDDDTTK..',
        '..KTTTTTTTTTTK..',
        '..KTTK....KTTK..',
        '..KTTK....KTTK..',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '......KKKK......',
        '....KKGGGGKK....',
        '...KGGDDDDGGK...',
        '..KKGGGGGGGGKK..',
        '.KTTTGGGGGGTTTK.',
        '.KTTWKTKKTKWTTK.',
        '.KTTTRTTTTTRTTK.',
        '..KTTDDDDDDTTK..',
        '..KTTTTTTTTTTK..',
        '.KTTK......KTTK.',
        '.KTTK......KTTK.',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  eevee: {
    palette: {
      '.': 'transparent',
      K: '#291a10',
      B: '#b45309',
      L: '#d97706',
      C: '#fef3c7', // fluffy cream collar
      W: '#ffffff',
    },
    frames: [
      [
        '.KK..........KK.',
        '.KBK........KBK.',
        '..KBLK....KLBK..',
        '..KBBKKKKKKBBK..',
        '..KBBBBBBBBBBK..',
        '.KBBWKBBBBKWBBK.',
        '.KBBKKBBBBKKBBK.',
        '..KCCCCCCCCCCK..',
        '..KCCCCCCCCCCK.C',
        '..KBBBBBBBBBBKBC',
        '...KBBBBBBBBKKB.',
        '...KBBK..KBBK...',
        '...KBBK..KBBK...',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '.KK..........KK.',
        '.KBK........KBK.',
        '..KBLK....KLBK..',
        '..KBBKKKKKKBBK..',
        '.KBBWKBBBBKWBBK.',
        '.KBBKKBBBBKKBBK.',
        '..KCCCCCCCCCCK.C',
        '..KCCCCCCCCCCKBC',
        '..KBBBBBBBBBBKK.',
        '...KBBBBBBBBK...',
        '..KBBK....KBBK..',
        '..KBBK....KBBK..',
        '................',
        '................',
        '................',
      ],
    ],
  },
  raichu: {
    palette: {
      '.': 'transparent',
      K: '#1f160c',
      O: '#f59e0b',
      Y: '#fde047',
      W: '#fffbeb',
      B: '#78350f',
    },
    frames: [
      [
        'KK............KK',
        'KBYK........KYBK',
        '.KBYK......KYBK.',
        '..KOOKKKKKKOOK..',
        '..KOOOOOOOOOOK..',
        '.KOOKOOOOOOKOOOK',
        '.KOYOOOOOOOOYOK.',
        '..KOOOWWWWOOOK..',
        '..KOOOWWWWOOOK.Y',
        '..KOOOBBBBOOOKYY',
        '...KOOOOOOOOOKY.',
        '...KOOK..KOOK...',
        '...KBBK..KBBK...',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        'KK............KK',
        'KBYK........KYBK',
        '..KOOKKKKKKOOK..',
        '..KOOOOOOOOOOK..',
        '.KOOKOOOOOOKOOOK',
        '.KOYOOOOOOOOYOKY',
        '..KOOOWWWWOOOKYY',
        '..KOOOWWWWOOOK..',
        '..KOOOBBBBOOOK..',
        '...KOOOOOOOOOK..',
        '..KOOK....KOOK..',
        '..KBBK....KBBK..',
        '................',
        '................',
        '................',
      ],
    ],
  },
  charizard: {
    palette: {
      '.': 'transparent',
      K: '#1f0e0a',
      O: '#f97316',
      R: '#dc2626',
      T: '#0d9488', // teal inner wing
      C: '#fde68a',
      Y: '#fde047',
      W: '#ffffff',
    },
    frames: [
      [
        '.KK..........KK.',
        '.KOK..KKKK..KOK.',
        '..KOOKOOOOKOOK..',
        '..KOOOWKKWOOOK..',
        '.KKOOOOOOOOOOKK.',
        'KTTKOOCCCCOOKTTK',
        'KTTKOCCCCCCOKTTK',
        'KTTKOCCCCCCOKTTK',
        '.KKKOOCCCCOOKKK.',
        '...KOOOOOOOOOKRY',
        '..KOOKOOOOOKOKY.',
        '..KOOK....KOOK..',
        '..KWWK....KWWK..',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '.KK..........KK.',
        '.KOK..KKKK..KOK.',
        '..KOOKOOOOKOOK..',
        'KTTKOOOWKWOOOKTT',
        'KTTKOOCCCCOOKTTK',
        'KTTKOCCCCCCOKTTK',
        '.KKKOCCCCCCOKKK.',
        '...KOOCCCCOOKRY.',
        '...KOOOOOOOOOKY.',
        '..KOOK....KOOK..',
        '.KWWK......KWWK.',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  blastoise: {
    palette: {
      '.': 'transparent',
      K: '#0c1d30',
      B: '#2563eb',
      L: '#60a5fa',
      S: '#cbd5e1', // steel cannons
      W: '#ffffff',
      C: '#fef08a',
      M: '#78350f',
    },
    frames: [
      [
        '..SS........SS..',
        '..SSKKKKKKKKSS..',
        '..KBBBBBBBBBBK..',
        '..KBWBBBBBBWBK..',
        '..KBKBBBBBBKBK..',
        '.KMMCCCCCCCCMMK.',
        '.KMMCCCCCCCCMMK.',
        '.KMMCCCCCCCCMMK.',
        '..KMMBBBBBBMMK..',
        '..KBBBBBBBBBBK..',
        '..KBBK....KBBK..',
        '..KWWK....KWWK..',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '.SS..........SS.',
        '.SS.KKKKKKKK.SS.',
        '..KBBBBBBBBBBK..',
        '..KBWBBBBBBWBK..',
        '..KBKBBBBBBKBK..',
        '.KMMCCCCCCCCMMK.',
        '.KMMCCCCCCCCMMK.',
        '.KMMCCCCCCCCMMK.',
        '..KMMBBBBBBMMK..',
        '..KBBBBBBBBBBK..',
        '.KBBK......KBBK.',
        '.KWWK......KWWK.',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  venusaur: {
    palette: {
      '.': 'transparent',
      K: '#12291c',
      R: '#ef4444',
      P: '#fca5a5',
      Y: '#facc15',
      G: '#22c55e',
      T: '#14b8a6',
      W: '#ffffff',
    },
    frames: [
      [
        '....KKKKKKKK....',
        '..KKRRRRRRRRKK..',
        '.KRRPRRYYRRPRRK.',
        '.KRRRRRRRRRRRRK.',
        '..KKGGGGGGGGKK..',
        '.KTTTTGGGGTTTTK.',
        '.KTTWKTTTTKWTTK.',
        '.KTTTTRTTTTRTTK.',
        '.KTTTTTTTTTTTTK.',
        '..KTTDDDDDDTTK..',
        '..KTTK....KTTK..',
        '..KWWK....KWWK..',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '....KKKKKKKK....',
        '..KKRRRRRRRRKK..',
        '.KRRPRRYYRRPRRK.',
        '..KKGGGGGGGGKK..',
        '.KTTTTGGGGTTTTK.',
        '.KTTWKTTTTKWTTK.',
        '.KTTTTRTTTTRTTK.',
        '.KTTTTTTTTTTTTK.',
        '..KTTK....KTTK..',
        '.KWWK......KWWK.',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  jolteon: {
    palette: {
      '.': 'transparent',
      K: '#261f08',
      Y: '#facc15',
      W: '#ffffff',
      L: '#fef9c3',
    },
    frames: [
      [
        '.KK..........KK.',
        '.KYK........KYK.',
        '..KYYKKKKKKYYK..',
        '..KYYYYYYYYYYK..',
        '.KYYKYYYYYYKYYK.',
        '.KWWWWWWWWWWWWK.',
        '..KWWKWWWWKWWK..',
        '..KYYYYYYYYYYKY.',
        '..KYYYYYYYYYYKYY',
        '...KYYK..KYYK...',
        '...KYYK..KYYK...',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '.KK..........KK.',
        '.KYK........KYK.',
        '..KYYKKKKKKYYK..',
        '.KYYKYYYYYYKYYK.',
        '.KWWWWWWWWWWWWK.',
        '..KWWKWWWWKWWKY.',
        '..KYYYYYYYYYYKYY',
        '..KYYK....KYYK..',
        '..KYYK....KYYK..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  vaporeon: {
    palette: {
      '.': 'transparent',
      K: '#0a2238',
      B: '#38bdf8',
      D: '#0284c7',
      W: '#e0f2fe',
      Y: '#fef08a',
    },
    frames: [
      [
        '..KK..KKKK..KK..',
        '.KBBKKYYYYKKBBK.',
        '..KBBBBBBBBBBK..',
        '..KBKBBBBBBKBK..',
        '.KWWWWWWWWWWWWK.',
        '.KWBBBBBBBBBBWK.',
        '..KBBBBBBBBBBK.B',
        '..KDDDDDDDDDDKBB',
        '...KBBK..KBBK...',
        '...KBBK..KBBK...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '..KK..KKKK..KK..',
        '.KBBKKYYYYKKBBK.',
        '..KBBBBBBBBBBK..',
        '..KBKBBBBBBKBK..',
        '.KWWWWWWWWWWWWK.',
        '.KWBBBBBBBBBBWKB',
        '..KBBBBBBBBBBKBB',
        '..KDDDDDDDDDDK..',
        '..KBBK....KBBK..',
        '..KBBK....KBBK..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  flareon: {
    palette: {
      '.': 'transparent',
      K: '#29100a',
      R: '#ef4444',
      O: '#f97316',
      Y: '#fde68a',
    },
    frames: [
      [
        '.KK..KKKK..KK...',
        '.KRKKYYYYKKRK...',
        '..KRRRRRRRRK....',
        '..KRKRRRRKRK....',
        '.KYYYYYYYYYYK...',
        '.KYRRRRRRRRYK.Y.',
        '..KRRRRRRRRRKYY.',
        '..KOOOOOOOOOKY..',
        '...KRRK..KRRK...',
        '...KRRK..KRRK...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '.KK..KKKK..KK...',
        '.KRKKYYYYKKRK...',
        '..KRRRRRRRRK....',
        '..KRKRRRRKRK....',
        '.KYYYYYYYYYYK.Y.',
        '.KYRRRRRRRRYKYY.',
        '..KRRRRRRRRRK...',
        '..KRRK....KRRK..',
        '..KRRK....KRRK..',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  gengar: {
    palette: {
      '.': 'transparent',
      K: '#190b2e',
      P: '#7e22ce',
      L: '#a855f7',
      R: '#ef4444',
      W: '#f8fafc',
    },
    frames: [
      [
        '.KK...KK...KK...',
        '.KPK.KPPK.KPK...',
        '..KPPPPPPPPK....',
        '.KPPPPPPPPPPK...',
        '.KPPRPPPPPRPPK..',
        '.KPPWWPPPPWWPK..',
        '.KPPWWWWWWWWPK..',
        '.KPPPPPPPPPPPK..',
        '..KPPPPPPPPPK...',
        '..KPPK...KPPK...',
        '..KPPK...KPPK...',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '.KK...KK...KK...',
        '.KPK.KPPK.KPK...',
        '..KPPPPPPPPK....',
        '.KPPPPPPPPPPK...',
        '.KPPRPPPPPRPPK..',
        '.KPPWWWWWWWWPK..',
        '.KPPPPPPPPPPPK..',
        '..KPPPPPPPPPK...',
        '.KPPK.....KPPK..',
        '.KPPK.....KPPK..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  snorlax: {
    palette: {
      '.': 'transparent',
      K: '#0f172a',
      T: '#0f766e',
      C: '#fef3c7',
      W: '#ffffff',
    },
    frames: [
      [
        '..KK........KK..',
        '..KTKKKKKKKKTK..',
        '.KTTTTTTTTTTTTK.',
        '.KTCCCTTTCCCCTK.',
        '.KTCKKTTTCCKKTK.',
        'KTTTCCCCCCCCCTTK',
        'KTTCCCCCCCCCCCTK',
        'KTTCCCCCCCCCCCTK',
        'KTTCCCCCCCCCCCTK',
        '.KTTCCCCCCCCCTK.',
        '.KTTTTTTTTTTTTK.',
        '..KCCK....KCCK..',
        '..KKKK....KKKK..',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '..KK........KK..',
        '..KTKKKKKKKKTK..',
        '.KTTTTTTTTTTTTK.',
        '.KTCCCTTTCCCCTK.',
        '.KTCKKTTTCCKKTK.',
        'KTTTCCCCCCCCCTTK',
        'KTTCCCCCCCCCCCTK',
        'KTTCCCCCCCCCCCTK',
        '.KTTCCCCCCCCCTK.',
        '.KTTTTTTTTTTTTK.',
        '.KCCK......KCCK.',
        '.KKKK......KKKK.',
        '................',
        '................',
        '................',
      ],
    ],
  },
  lucario: {
    palette: {
      '.': 'transparent',
      K: '#0f172a',
      B: '#2563eb',
      Y: '#fef08a',
      R: '#ef4444',
      W: '#f8fafc',
    },
    frames: [
      [
        '..KK......KK....',
        '..KBK....KBK....',
        '...KBBBBBBK.....',
        '...KBKRRKBK.....',
        '..KBBBBBBBBK....',
        '..KKYYYYYYKK....',
        '.KBBYYYYYYBBK...',
        '.KBKYYYYYYKBK...',
        '..KBBBBBBBBK....',
        '...KBBKKBBK.....',
        '...KBBK.KBBK....',
        '...KKK...KKK....',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '..KK......KK....',
        '..KBK....KBK....',
        '...KBBBBBBK.....',
        '...KBKRRKBK.....',
        '..KBBBBBBBBK....',
        '.KKKYYYYYYKKK...',
        'KBBBYYYYYYBBBK..',
        '..KBBBBBBBBK....',
        '..KBBK..KBBK....',
        '..KKK....KKK....',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  gardevoir: {
    palette: {
      '.': 'transparent',
      K: '#14261c',
      G: '#4ade80',
      W: '#f8fafc',
      R: '#f43f5e',
    },
    frames: [
      [
        '....KKKKKK......',
        '...KGGGGGGK.....',
        '..KGGGGGGGGK....',
        '..KGGWWWWGGK....',
        '...KWWKKWWK.....',
        '...KWWWRWWK.....',
        '..KWWWWWWWWK....',
        '..KWWWWWWWWK....',
        '.KWWWWWWWWWWK...',
        '.KWWGGWWGGWWK...',
        '..KWWWWWWWWK....',
        '...KWW..WWK.....',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '....KKKKKK......',
        '...KGGGGGGK.....',
        '..KGGGGGGGGK....',
        '..KGGWWWWGGK....',
        '...KWWKKWWK.....',
        '...KWWWRWWK.....',
        '..KWWWWWWWWK....',
        '.KWWWWWWWWWWK...',
        '.KWWGGWWGGWWK...',
        '..KWWWWWWWWK....',
        '..KWW....WWK....',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  gyarados: {
    palette: {
      '.': 'transparent',
      K: '#0a1f36',
      B: '#0284c7',
      L: '#38bdf8',
      C: '#fef08a',
      R: '#ef4444',
      W: '#ffffff',
    },
    frames: [
      [
        '..KK.KKKK.KK....',
        '.KBBKBBBBKBBK...',
        '..KBBBBBBBBK....',
        '.KBBWRBBBRWBBK..',
        '.KBBWWWWWWBBK...',
        '..KBBCCCCBBK....',
        '..KBBBBBBBBK..KB',
        '...KBBCCCCBBKKBK',
        '...KBBBBBBBBBBK.',
        '....KBBCCCCBBK..',
        '.....KBBBBBBK...',
        '......KKKKKK....',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '..KK.KKKK.KK....',
        '.KBBKBBBBKBBK...',
        '..KBBBBBBBBK....',
        '.KBBWRBBBRWBBK..',
        '.KBBWWWWWWBBK.KB',
        '..KBBCCCCBBKKBBK',
        '..KBBBBBBBBBBK..',
        '...KBBCCCCBBK...',
        '....KBBBBBBK....',
        '.....KKKKKK.....',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  dragonite: {
    palette: {
      '.': 'transparent',
      K: '#26180a',
      O: '#f59e0b',
      C: '#fef3c7',
      T: '#0d9488',
      W: '#ffffff',
    },
    frames: [
      [
        '..KK......KK....',
        '..KOK....KOK....',
        '...KOOOOOOK.....',
        '..KOOWKKWOOK....',
        '..KOOOOOOOOK....',
        '.KTTKCCCCKTTK...',
        '.KTTKCCCCKTTK...',
        '..KOKCCCCKOKO...',
        '..KOOCCCCOOKOO..',
        '...KOOOOOOOK....',
        '...KOOK..KOOK...',
        '...KWWK..KWWK...',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '..KK......KK....',
        '..KOK....KOK....',
        '...KOOOOOOK.....',
        '.KKOOWKKWOOKK...',
        'KTTKOOOOOOOKTTK.',
        'KTTKKCCCCKKTTK..',
        '..KOKCCCCKOK....',
        '..KOOCCCCOOKOO..',
        '...KOOOOOOOK....',
        '..KOOK....KOOK..',
        '..KWWK....KWWK..',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  rayquaza: {
    palette: {
      '.': 'transparent',
      K: '#052414',
      G: '#10b981',
      D: '#047857',
      Y: '#fde047',
      R: '#ef4444',
    },
    frames: [
      [
        '.KK..........KK.',
        '.KGK..KKKK..KGK.',
        '..KGGKGGGGKGGK..',
        '..KGGYRGGYRGGK..',
        '..KGGGGGGGGGGK..',
        '...KGGYYYYGGK...',
        '.KKGGGGGGGGGGKK.',
        'KYYKGGGGGGGGKYYK',
        '.KKKGGGGGGGGKKK.',
        '...KGGYYYYGGK...',
        '..KGGGGGGGGGGK..',
        '...KGGYYYYGGK...',
        '....KGGGGGGK....',
        '.....KKKKKK.....',
        '................',
        '................',
      ],
      [
        '................',
        '.KK..........KK.',
        '.KGK..KKKK..KGK.',
        '..KGGKGGGGKGGK..',
        '..KGGYRGGYRGGK..',
        '.KKGGGGGGGGGGKK.',
        'KYYKGGYYYYGGKYYK',
        '.KKKGGGGGGGGKKK.',
        '..KGGGGGGGGGGK..',
        '...KGGYYYYGGK...',
        '...KGGGGGGGGK...',
        '....KGGGGGGK....',
        '.....KKKKKK.....',
        '................',
        '................',
        '................',
      ],
    ],
  },
  mewtwo: {
    palette: {
      '.': 'transparent',
      K: '#1a0b2e',
      W: '#f1f5f9',
      P: '#c084fc',
      D: '#7e22ce',
    },
    frames: [
      [
        '..KK......KK....',
        '..KWK....KWK....',
        '...KWWWWWWK.....',
        '..KWWKPPKWWK....',
        '..KWWWWWWWWK....',
        '...KWWWWWWK.....',
        '..KWWPPPPWWK.PP.',
        '..KWWPPPPWWKPPP.',
        '...KWWPPWWKPPK..',
        '...KWWKKWWKK....',
        '...KWK..KWK.....',
        '...KWK..KWK.....',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '..KK......KK....',
        '..KWK....KWK....',
        '...KWWWWWWK.....',
        '..KWWKPPKWWK....',
        '..KWWWWWWWWK....',
        '..KWWPPPPWWKPP..',
        '..KWWPPPPWWKPPP.',
        '...KWWPPWWKK....',
        '...KWK..KWK.....',
        '..KWK....KWK....',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  nurse_joy: {
    palette: {
      '.': 'transparent',
      K: '#291522',
      P: '#f472b6',
      W: '#ffffff',
      R: '#ef4444',
      S: '#fde68a', // skin
    },
    frames: [
      [
        '....KKKKKK......',
        '...KWWWWWWK.....',
        '...KWWWRWWK.....',
        '..KKPPPPPPKK....',
        '.KPPPPPPPPPPK...',
        '.KPPSSSSSSPPK...',
        '.KPPSKKSSKKPK...',
        '..KPSSSSSSPK....',
        '...KWWWWWWK.....',
        '..KWWWWWWWWK....',
        '..KWWWRRWWWK....',
        '..KWWWWWWWWK....',
        '...KWW..WWK.....',
        '...KPP..PPK.....',
        '................',
        '................',
      ],
      [
        '....KKKKKK......',
        '...KWWWWWWK.....',
        '...KWWWRWWK.....',
        '..KKPPPPPPKK....',
        '.KPPPPPPPPPPK...',
        '.KPPSSSSSSPPK...',
        '.KPPSKKSSKKPK...',
        '..KPSSSSSSPK....',
        '...KWWWWWWK.....',
        '..KWWWWWWWWK....',
        '..KWWWRRWWWK....',
        '..KWWWWWWWWK....',
        '...KWW..WWK.....',
        '...KPP..PPK.....',
        '................',
        '................',
      ],
    ],
  },
  trainer: {
    palette: {
      '.': 'transparent',
      K: '#0f172a',
      R: '#ef4444', // cap
      W: '#ffffff',
      S: '#fde68a',
      B: '#2563eb', // jacket
      D: '#1e293b',
    },
    frames: [
      [
        '....KKKKKK......',
        '...KRRRRRRK.....',
        '..KRRWWWWWRK....',
        '..KSSSSSSSSK....',
        '..KSKKSSKKSK....',
        '...KSSSSSSK.....',
        '..KBBBBBBBBK....',
        '..KBBWWWWBBK....',
        '..KBBBBBBBBK....',
        '...KDDDDDDK.....',
        '...KDD..DDK.....',
        '...KRR..RRK.....',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '....KKKKKK......',
        '...KRRRRRRK.....',
        '..KRRWWWWWRK....',
        '..KSSSSSSSSK....',
        '..KSKKSSKKSK....',
        '...KSSSSSSK.....',
        '..KBBBBBBBBK....',
        '..KBBWWWWBBK....',
        '...KDDDDDDK.....',
        '..KDD....DDK....',
        '..KRR....RRK....',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
};

const canvasCache = new Map<string, HTMLCanvasElement>();
const dataUrlCache = new Map<string, string>();

function parseHexRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`;
}

function adjustHex(hex: string, delta: number): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  return rgbToHex(rgb[0] + delta, rgb[1] + delta, rgb[2] + delta);
}

function toShinyColor(hex: string): string {
  const rgb = parseHexRgb(hex);
  if (!rgb) return hex;
  const [r, g, b] = rgb;
  // Keep very dark outlines and pure eye whites untouched
  const lum = (r + g + b) / 3;
  if (lum < 42 || lum > 240) return hex;
  // Swap RGB channels slightly toward radiant golden/emerald-violet shiny palette
  return rgbToHex(
    Math.min(255, g * 0.45 + b * 0.35 + 115),
    Math.min(255, r * 0.55 + g * 0.5 + 35),
    Math.min(255, b * 0.4 + r * 0.45 + 25)
  );
}

function renderMatrixToCanvas(
  spec: PixelSpriteSpec,
  frameIdx: number,
  scale = 4,
  isShiny = false
): HTMLCanvasElement {
  const frame = spec.frames[frameIdx % spec.frames.length] ?? spec.frames[0];
  const h = frame.length;
  const w = frame[0]?.length ?? 16;
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;

  const isFilled = (xx: number, yy: number) => {
    if (yy < 0 || yy >= h || xx < 0 || xx >= w) return false;
    const ch = frame[yy]?.[xx];
    const c = ch ? spec.palette[ch] : undefined;
    return Boolean(c && c !== 'transparent');
  };

  for (let y = 0; y < h; y++) {
    const row = frame[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      const rawColor = spec.palette[ch];
      if (!rawColor || rawColor === 'transparent') continue;
      const color = isShiny ? toShinyColor(rawColor) : rawColor;
      const rgb = parseHexRgb(color);
      const lum = rgb ? (rgb[0] + rgb[1] + rgb[2]) / 3 : 128;

      const px = x * scale;
      const py = y * scale;
      ctx.fillStyle = color;
      ctx.fillRect(px, py, scale, scale);

      // Add subtle pixel-art shading for non-outline pixels to make sprites pop
      if (lum > 48 && lum < 245 && scale >= 4) {
        const topExposed = !isFilled(x, y - 1);
        const bottomExposed = !isFilled(x, y + 1);
        if (topExposed) {
          ctx.fillStyle = adjustHex(color, 26);
          ctx.fillRect(px, py, scale, 1);
        }
        if (bottomExposed) {
          ctx.fillStyle = adjustHex(color, -26);
          ctx.fillRect(px, py + scale - 1, scale, 1);
        }
        // Subtle 1px top-left specular gleam on bright body colors
        if ((x + y) % 3 === 0 && !topExposed) {
          ctx.fillStyle = adjustHex(color, 16);
          ctx.fillRect(px, py, 1, 1);
        }
      }
    }
  }

  // Shiny Ánh Kim star glint on corner
  if (isShiny) {
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(scale * 13, scale * 1, scale, 2);
    ctx.fillRect(scale * 13 + 1, scale * 1 - 1, 2, scale);
  }

  return canvas;
}

export function getPokeSpriteCanvas(
  id: string,
  frame = 0,
  isShiny = false
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const spec = POKE_SPRITES[id] ?? POKE_SPRITES.pikachu;
  const key = `${id}_${frame % 2}_${isShiny ? 's' : 'n'}`;
  let cached = canvasCache.get(key);
  if (!cached) {
    cached = renderMatrixToCanvas(spec, frame, 4, isShiny);
    canvasCache.set(key, cached);
  }
  return cached;
}

export function getPokeSpriteUrl(id: string, frame = 0, isShiny = false): string {
  if (typeof document === 'undefined') return '';
  const key = `${id}_${frame % 2}_${isShiny ? 's' : 'n'}`;
  const existing = dataUrlCache.get(key);
  if (existing) return existing;
  const canvas = getPokeSpriteCanvas(id, frame, isShiny);
  if (!canvas) return '';
  const url = canvas.toDataURL();
  dataUrlCache.set(key, url);
  return url;
}
