// Self-drawn 16x16 pixel-art sprite matrices for all cute animals & monsters
// Each sprite has 2 distinct animation frames (idle/step & action/lunge) rendered onto offscreen canvases

type Palette = Record<string, string>;

interface SpriteSpec {
  palette: Palette;
  frames: string[][];
}

const ANIMAL_SPRITES: Record<string, SpriteSpec> = {
  shiba: {
    palette: {
      '.': 'transparent',
      K: '#1e1b18', // dark outline
      O: '#e88b2e', // shiba orange
      L: '#f7b259', // light orange
      W: '#fff7e6', // cream belly/muzzle
      P: '#f472b6', // blush/tongue
      S: '#cbd5e1', // sword steel
      G: '#fbbf24', // gold hilt
    },
    frames: [
      [
        '....KK....KK....',
        '...KOPKKKKPOK...',
        '...KOOOOOOOOK...',
        '..KOOOOOOOOOOK..',
        '..KOKWWWWWWKOK..',
        '..KOWWKWWKWWOK..',
        '..KOWWWWWWWWOK..',
        '...KWWPKKWWWK...',
        '...KOOOOOOOOOK..',
        '..KOOOWWWWOOOK.S',
        '..KOOOWWWWOOOKSS',
        '..KOOOWWWWOOOGS.',
        '...KOOOOOOOOKG..',
        '...KOOK..KOOK...',
        '...KWWK..KWWK...',
        '................',
      ],
      [
        '................',
        '....KK....KK....',
        '...KOPKKKKPOK...',
        '..KOOOOOOOOOOK..',
        '..KOKWWWWWWKOK..',
        '..KOWWKWWKWWOK..',
        '..KOWWWWWWWWOKSS',
        '...KWWPKKWWWKSS.',
        '..KOOOOOOOOOKG..',
        '..KOOOWWWWOOOK..',
        '..KOOOWWWWOOOK..',
        '...KOOOOOOOOK...',
        '..KOOK....KOOK..',
        '..KWWK....KWWK..',
        '................',
        '................',
      ],
    ],
  },
  bunny: {
    palette: {
      '.': 'transparent',
      K: '#271e2b',
      W: '#fdf4f5',
      P: '#f9a8d4',
      C: '#fb923c', // carrot orange
      G: '#4ade80', // carrot leaf
      B: '#92400e', // bow wood
    },
    frames: [
      [
        '...KK......KK...',
        '..KWPK....KWPK..',
        '..KWPK....KWPK..',
        '..KWWK....KWWK..',
        '..KWWWWWWWWWWK..',
        '.KWWWWWWWWWWWWK.',
        '.KWKWWWWWWWWKWK.',
        '.KWPWWWWWWWWPWK.',
        '..KWWWWPKWWWWK..',
        '...KWWWWWWWWK.B.',
        '..KGGWWWWWWKKBB.',
        '..KCCWWWWWWKCBG.',
        '...KWWWWWWWWKB..',
        '...KWWK..KWWK...',
        '...KWWK..KWWK...',
        '................',
      ],
      [
        '................',
        '...KK......KK...',
        '..KWPK....KWPK..',
        '..KWWK....KWWK..',
        '..KWWWWWWWWWWK..',
        '.KWWWWWWWWWWWWK.',
        '.KWKWWWWWWWWKWK.',
        '.KWPWWWWWWWWPWK.',
        '..KWWWWPKWWWWK..',
        '..KGGWWWWWWKKB..',
        '..KCCWWWWWWKBBCC',
        '...KWWWWWWWWKBGG',
        '...KWWK..KWWK...',
        '..KWWK....KWWK..',
        '................',
        '................',
      ],
    ],
  },
  froggy: {
    palette: {
      '.': 'transparent',
      K: '#14261c',
      G: '#4ade80',
      D: '#16a34a',
      L: '#bbf7d0',
      P: '#f472b6',
      B: '#38bdf8', // potion droplet
      W: '#ffffff',
    },
    frames: [
      [
        '................',
        '...KKK....KKK...',
        '..KWWK....KWWK..',
        '..KWKKKGGKKKWK..',
        '..KGGGGGGGGGGK..',
        '.KGGGGGGGGGGGGK.',
        '.KGPPGGGGGGPPGK.',
        '.KGGGGKKKKGGGGK.',
        '..KGGLLLLLLGGK..',
        '..KDDLLLLLLDDK..',
        '..KDDLLLLLLDDK.B',
        '...KDDDDDDDDK.BB',
        '...KGGK..KGGK...',
        '..KGGGK..KGGGK..',
        '................',
        '................',
      ],
      [
        '...KKK....KKK...',
        '..KWWK....KWWK..',
        '..KWKKKGGKKKWK..',
        '..KGGGGGGGGGGK..',
        '.KGGGGGGGGGGGGK.',
        '.KGPPGGGGGGPPGK.',
        '.KGGGGKKKKGGGGK.',
        '..KGGLLLLLLGGK.B',
        '..KDDLLLLLLDDKBB',
        '..KDDLLLLLLDDK.B',
        '...KDDDDDDDDK...',
        '..KGGK....KGGK..',
        '..KGGGK..KGGGK..',
        '................',
        '................',
        '................',
      ],
    ],
  },
  duck: {
    palette: {
      '.': 'transparent',
      K: '#291f14',
      Y: '#fde047',
      D: '#eab308',
      O: '#f97316',
      W: '#ffffff',
      P: '#fb7185',
      G: '#38bdf8', // musical note/horn
    },
    frames: [
      [
        '......KKKK......',
        '....KKYYYYKK....',
        '...KYYYYYYYYK...',
        '..KYYYYYYYYYYK..',
        '..KYYKYYYYYYYYK.',
        '..KYPYYYYYOOOK..',
        '..KYYYYYYOOOOOK.',
        '...KYYYYYOOOOK..',
        '..KDDYYYYYYDDK..',
        '.KDDDYYYYYYDDDK.',
        '.KDDDYYYYYYDDDKG',
        '..KDDDDDDDDDDKGG',
        '...KYYYYYYYYK...',
        '....KOOK.KOOK...',
        '...KOOOKKOOOK...',
        '................',
      ],
      [
        '................',
        '......KKKK......',
        '....KKYYYYKK....',
        '...KYYYYYYYYK...',
        '..KYYYYYYYYYYK..',
        '..KYYKYYYYYYYYK.',
        '..KYPYYYYYOOOK..',
        '..KYYYYYYOOOOOKG',
        '..KDDYYYYYYDDKGG',
        '.KDDDYYYYYYDDDKG',
        '..KDDDDDDDDDDK..',
        '...KYYYYYYYYK...',
        '...KOOK...KOOK..',
        '..KOOOK...KOOOK.',
        '................',
        '................',
      ],
    ],
  },
  cat: {
    palette: {
      '.': 'transparent',
      K: '#1f1926',
      G: '#94a3b8',
      D: '#64748b',
      W: '#f8fafc',
      P: '#f472b6',
      V: '#a855f7', // purple potion
      C: '#e879f9',
    },
    frames: [
      [
        '..KK........KK..',
        '..KGK......KGK..',
        '..KGPK....KPGK..',
        '..KGGKKKKKKGGK..',
        '..KGDGGGGGGDGK..',
        '.KGGKGGGGGGKGGK.',
        '.KGPGGGPKGGGPGK.',
        '..KGGGGWWGGGGK..',
        '..KGGWWWWWWGGK..',
        '.KKGGWWWWWWGGK.V',
        'KGG.KDDDDDDGGKCV',
        '.KK..KGGGGGGK.VV',
        '.....KGGK.KGGK..',
        '.....KWWK.KWWK..',
        '................',
        '................',
      ],
      [
        '................',
        '..KK........KK..',
        '..KGK......KGK..',
        '..KGPK....KPGK..',
        '..KGGKKKKKKGGK..',
        '.KGGKGGGGGGKGGK.',
        '.KGPGGGPKGGGPGK.',
        '..KGGGGWWGGGGK.C',
        '..KGGWWWWWWGGKVV',
        '.KKGGWWWWWWGGKVV',
        'KGG.KDDDDDDGGK..',
        '.KK..KGGGGGGK...',
        '....KGGK..KGGK..',
        '....KWWK..KWWK..',
        '................',
        '................',
      ],
    ],
  },
  turtle: {
    palette: {
      '.': 'transparent',
      K: '#13242b',
      G: '#4ade80',
      S: '#38bdf8', // crystal shell
      D: '#0284c7',
      B: '#78350f',
      W: '#ffffff',
    },
    frames: [
      [
        '................',
        '....KKKKKK......',
        '...KSSSSSSKK....',
        '..KSSDDDDSSSK...',
        '.KSDDDSSDDDSSK..',
        '.KSDDDDDDDDDSKK.',
        '.KSSDDDDDDSSKGGK',
        '.KBBBBBBBBBBKGKK',
        '.KBBBBBBBBBBKGGK',
        '..KGGGGGGGGGGGK.',
        '..KGGGK...KGGGK.',
        '..KGGGK...KGGGK.',
        '..KKKK....KKKK..',
        '................',
        '................',
        '................',
      ],
      [
        '....KKKKKK......',
        '...KSSSSSSKK....',
        '..KSSDDDDSSSK...',
        '.KSDDDSSDDDSSK..',
        '.KSDDDDDDDDDSKK.',
        '.KSSDDDDDDSSKGGK',
        '.KBBBBBBBBBBKGKK',
        '.KBBBBBBBBBBKGGK',
        '..KGGGGGGGGGGGK.',
        '..KGGGK...KGGGK.',
        '.KGGGK.....KGGGK',
        '.KKKK.......KKKK',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  redpanda: {
    palette: {
      '.': 'transparent',
      K: '#241414',
      R: '#dc2626',
      O: '#f97316',
      W: '#fef3c7',
      D: '#451a03',
      F: '#fde047', // fireball
    },
    frames: [
      [
        '..KK........KK..',
        '.KWWK......KWWK.',
        '.KRRKKKKKKKKRRK.',
        '.KRRRRRRRRRRRRK.',
        '.KRWWKRRRRKWWKR.',
        '.KRWWRRRRRRWWRK.',
        '..KDDWWWWWWDDK..',
        '..KDDWWKKWWDDK..',
        '.KKRRRRRRRRRRK..',
        'KROKDDDDDDDDK.FF',
        'KORKDDDDDDDDKFRO',
        '.KK.KRRRRRRK..FF',
        '....KDDK.KDDK...',
        '....KDDK.KDDK...',
        '................',
        '................',
      ],
      [
        '................',
        '..KK........KK..',
        '.KWWK......KWWK.',
        '.KRRKKKKKKKKRRK.',
        '.KRRRRRRRRRRRRK.',
        '.KRWWKRRRRKWWKR.',
        '..KDDWWWWWWDDK.F',
        '..KDDWWKKWWDDKFR',
        '.KKRRRRRRRRRRKFF',
        'KROKDDDDDDDDK...',
        'KORKDDDDDDDDK...',
        '.KK.KRRRRRRK....',
        '...KDDK...KDDK..',
        '...KDDK...KDDK..',
        '................',
        '................',
      ],
    ],
  },
  fox: {
    palette: {
      '.': 'transparent',
      K: '#111827',
      W: '#f1f5f9',
      G: '#94a3b8',
      N: '#334155', // ninja scarf
      R: '#ef4444', // scarf accent
      C: '#38bdf8', // blade glow
    },
    frames: [
      [
        '..KK........KK..',
        '..KWK......KWK..',
        '..KWWKKKKKKWWK..',
        '..KWWWWWWWWWWK..',
        '.KWWKWWWWWWKWWK.',
        '.KGGGGGGGGGGGGK.',
        '..KRRRRRRRRRRK..',
        '.KKNNNNNNNNNNK..',
        'KWWKNNNNNNNNNKCC',
        'KGGKNNNNNNNNNKCC',
        '.KK.KGGGGGGGK...',
        '....KWWK.KWWK...',
        '....KNNK.KNNK...',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '..KK........KK..',
        '..KWK......KWK..',
        '..KWWKKKKKKWWK..',
        '.KWWKWWWWWWKWWK.',
        '.KGGGGGGGGGGGGK.',
        '..KRRRRRRRRRRKCC',
        '.KKNNNNNNNNNNKCC',
        'KWWKNNNNNNNNNK..',
        '.KK.KGGGGGGGK...',
        '...KWWK...KWWK..',
        '...KNNK...KNNK..',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  hamster: {
    palette: {
      '.': 'transparent',
      K: '#271a14',
      Y: '#f59e0b',
      L: '#fde68a',
      W: '#fffbeb',
      P: '#fb7185',
      M: '#94a3b8', // hammer metal
      H: '#78350f',
    },
    frames: [
      [
        '...KK......KK...',
        '..KYYK....KYYK..',
        '..KYYKKKKKKYYK..',
        '.KYYYYYYYYYYYYK.',
        '.KYKYYYYYYYYKYK.',
        '.KYPWWWWWWWWPYK.',
        '.KWWWWPKKPWWWWK.',
        '..KWWWWWWWWWWKMM',
        '..KLLLLLLLLLLKMM',
        '..KLLLLLLLLLLKHH',
        '...KYYYYYYYYK.H.',
        '...KYYK..KYYK...',
        '...KPPK..KPPK...',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '...KK......KK...',
        '..KYYK....KYYK..',
        '..KYYKKKKKKYYK..',
        '.KYYYYYYYYYYYYK.',
        '.KYKYYYYYYYYKYK.',
        '.KYPWWWWWWWWPYK.',
        '.KWWWWPKKPWWWWK.',
        '..KLLLLLLLLLLKHH',
        '..KLLLLLLLLLLKMM',
        '...KYYYYYYYYK.MM',
        '..KYYK....KYYK..',
        '..KPPK....KPPK..',
        '................',
        '................',
        '................',
      ],
    ],
  },
  capybara: {
    palette: {
      '.': 'transparent',
      K: '#261810',
      B: '#a16207',
      L: '#ca8a04',
      D: '#713f12',
      O: '#fb923c', // citrus orange on head!
      G: '#4ade80', // citrus leaf
      Y: '#fef08a',
    },
    frames: [
      [
        '......KGGK......',
        '.....KOOOOOK....',
        '.....KOOOOOK....',
        '....KKKKKKKK....',
        '..KKLLLLLLLLKK..',
        '.KLLLLLLLLLLLLK.',
        '.KLKKLLLLLLKKLK.',
        '.KLLLLLKKLLLLLK.',
        '.KBBBBDDDDDBBBK.',
        '.KBBBBBBBBBBBBK.',
        '..KBBBBBBBBBBK..',
        '..KBBBBBBBBBBK..',
        '..KDDK....KDDK..',
        '..KDDK....KDDK..',
        '................',
        '................',
      ],
      [
        '.....KGGK.......',
        '....KOOOOOK.....',
        '....KOOOOOK.....',
        '....KKKKKKKK....',
        '..KKLLLLLLLLKK..',
        '.KLLLLLLLLLLLLK.',
        '.KLKKLLLLLLKKLK.',
        '.KLLLLLKKLLLLLK.',
        '.KBBBBDDDDDBBBK.',
        '.KBBBBBBBBBBBBK.',
        '..KBBBBBBBBBBK..',
        '..KBBBBBBBBBBK..',
        '.KDDK......KDDK.',
        '.KDDK......KDDK.',
        '................',
        '................',
      ],
    ],
  },
  koi: {
    palette: {
      '.': 'transparent',
      K: '#1f1629',
      O: '#fb923c', // bright koi orange
      G: '#fde047', // golden crown/fins
      W: '#fff7ed', // pearly white patches
      R: '#ef4444', // red-orange accent
      B: '#38bdf8', // water bubble
    },
    frames: [
      [
        '......KKKK......',
        '....KKGGGGKK....',
        '...KOOOOOOOOOK..',
        '..KOOOWWWOOOOOK.',
        '.KOOOWWKWKOOOOOK',
        'KKOORWWWWOOOOOKK',
        'KGGKOOOOOOOOOGGK',
        '.KKKOOOWWWOOOKK.',
        '..KOOOWWWWOOOK..',
        '.KGOOORRRROOOK..',
        'KKGOOOOOOOOOOKB.',
        'KGGK.KKOOOOOK.B.',
        '.KK....KKKK.....',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '......KKKK......',
        '....KKGGGGKK....',
        '...KOOOOOOOOOK..',
        '..KOOOWWWOOOOOK.',
        '.KOOOWWKWKOOOOOK',
        'KKOORWWWWOOOOOKK',
        'KGGKOOOOOOOOOGGK',
        '.KKKOOOWWWOOOKK.',
        '..KOOOWWWWOOOK.B',
        '.KGOOORRRROOOK..',
        'KGGKOOOOOOOOOK..',
        'KK...KKOOOOOK...',
        '.......KKKK.....',
        '................',
        '................',
      ],
    ],
  },
  puffer: {
    palette: {
      '.': 'transparent',
      K: '#261c10',
      Y: '#fde047', // golden puffer yellow
      L: '#fef9c3', // cream belly
      O: '#f59e0b', // spike tips
      W: '#ffffff',
      P: '#f472b6', // blush
    },
    frames: [
      [
        '....K..KK..K....',
        '...KOKKYYKKOK...',
        '..KYYYYYYYYYYK..',
        '.KOYYYYYYYYYYOK.',
        '.KYYWKKYYKKWYYK.',
        'KKYYKWKYYKWKYYKK',
        'KOYYPYYYYYYPYYOK',
        'KYYYYLLLLLLYYYYK',
        'KYYYLLLLLLLLYYYK',
        'KOYYLLLLLLLLYYOK',
        '.KYYLLLLLLLLYYK.',
        '.KOKYYYYYYYYKOK.',
        '..KKKYYYYYYKKK..',
        '....K..KK..K....',
        '................',
        '................',
      ],
      [
        '...K...KK...K...',
        '..KOK.KYYK.KOK..',
        '.KYYKKYYYYKKYYK.',
        'KOYYYYYYYYYYYYOK',
        '.KYYWKKYYKKWYYK.',
        'KKYYKWKYYKWKYYKK',
        'KOYYPYYYYYYPYYOK',
        'KYYYYLLLLLLYYYYK',
        'KYYYLLLLLLLLYYYK',
        'KOYYLLLLLLLLYYOK',
        '.KYYLLLLLLLLYYK.',
        'KOK.KYYYYYYK.KOK',
        '.K...KKKKKK...K.',
        '................',
        '................',
        '................',
      ],
    ],
  },
  octopus: {
    palette: {
      '.': 'transparent',
      K: '#1a0b2e',
      P: '#a855f7', // purple head
      L: '#d8b4fe', // highlight
      D: '#7e22ce', // shadow
      W: '#ffffff',
      C: '#f472b6', // cute cheek
    },
    frames: [
      [
        '.....KKKKKK.....',
        '...KKPLLLLLKK...',
        '..KPPPPPPPPPPK..',
        '.KPPPPPPPPPPPPK.',
        '.KPPPWKPPKWPPPK.',
        '.KPPPKKPPKKPPPK.',
        '.KPPCPPPPPCPPPL.',
        '..KPPPPPPPPPPK..',
        '..KDDDDDDDDDDK..',
        '.KPPDKPDKPDKPPK.',
        'KPPK.KPKKPK.KPPK',
        'KDK..KDK.KDK.KDK',
        '.K...KDK.KDK..K.',
        '......K...K.....',
        '................',
        '................',
      ],
      [
        '................',
        '.....KKKKKK.....',
        '...KKPLLLLLKK...',
        '..KPPPPPPPPPPK..',
        '.KPPPPPPPPPPPPK.',
        '.KPPPWKPPKWPPPK.',
        '.KPPPKKPPKKPPPK.',
        '.KPPCPPPPPCPPPL.',
        '..KDDDDDDDDDDK..',
        '.KPDK.KPKKPK.KPK',
        'KPPK.KDK..KDKPPK',
        'KDK..K......KKDK',
        '.K............K.',
        '................',
        '................',
        '................',
      ],
    ],
  },
  king_crab: {
    palette: {
      '.': 'transparent',
      K: '#24090d',
      R: '#ef4444', // royal red shell
      G: '#fbbf24', // golden claws & crown
      O: '#f97316',
      W: '#ffffff',
    },
    frames: [
      [
        '.KK..........KK.',
        'KGGK..KKKK..KGGK',
        'KGGK.KGGGGK.KGGK',
        'KGGK..KKKK..KGGK',
        '.KK..KKKKKK..KK.',
        '.KROKRRRRRRKORK.',
        '..KKRRRRRRRRKK..',
        '..KRRWKRRKWRRK..',
        '..KRRKKRRKKRRK..',
        '.KRRRRRRRRRRRRK.',
        '.KROOOOOOOOOORK.',
        '.KKRRRRRRRRRRKK.',
        'KRK.KRK..KRK.KRK',
        'KK..KK....KK..KK',
        '................',
        '................',
      ],
      [
        'KGGK........KGGK',
        'KGGK..KKKK..KGGK',
        '.KK..KGGGGK..KK.',
        '..K...KKKK...K..',
        '.KROKKKKKKKKORK.',
        '..KKRRRRRRRRKK..',
        '..KRRWKRRKWRRK..',
        '..KRRKKRRKKRRK..',
        '.KRRRRRRRRRRRRK.',
        '.KROOOOOOOOOORK.',
        '.KKRRRRRRRRRRKK.',
        'KRK.KRK..KRK.KRK',
        'KK..KK....KK..KK',
        '................',
        '................',
        '................',
      ],
    ],
  },
  penguin: {
    palette: {
      '.': 'transparent',
      K: '#0f172a',
      B: '#1e3a8a',
      L: '#38bdf8',
      W: '#f8fafc',
      O: '#f97316',
      P: '#f472b6',
    },
    frames: [
      [
        '.....KKKKKK.....',
        '...KKBBBBBBKK...',
        '..KBBBBBBBBBBK..',
        '..KBBWWWWWWBBK..',
        '.KBBWKWKKWKWBBK.',
        '.KBBWWOOOOOWBBK.',
        '.KBBBPWWWWPBBBK.',
        '..KBWWWWWWWWBK..',
        '.KBBWWWWWWWWBBK.',
        '.KBBWWWWWWWWBBK.',
        '..KBBWWWWWWBBK..',
        '..KBBBBBBBBBBK..',
        '...KKKKKKKKKK...',
        '...KOOK..KOOK...',
        '..KOOOK..KOOOK..',
        '................',
      ],
      [
        '................',
        '.....KKKKKK.....',
        '...KKBBBBBBKK...',
        '..KBBBBBBBBBBK..',
        '..KBBWWWWWWBBK..',
        '.KBBWKWKKWKWBBK.',
        '.KBBWWOOOOOWBBK.',
        'KKBBBPWWWWPBBBKK',
        'KBBBWWWWWWWWBBBK',
        '.KKBWWWWWWWWBKK.',
        '..KBBWWWWWWBBK..',
        '..KBBBBBBBBBBK..',
        '...KKKKKKKKKK...',
        '..KOOK....KOOK..',
        '.KOOOK....KOOOK.',
        '................',
      ],
    ],
  },
  maneki: {
    palette: {
      '.': 'transparent',
      K: '#291a0d',
      W: '#fffbeb',
      G: '#fbbf24',
      R: '#ef4444',
      P: '#f472b6',
      O: '#d97706',
    },
    frames: [
      [
        '..KK........KK..',
        '..KGK......KGK..',
        '..KGWK....KWGK..',
        '..KWWKKKKKKWWK..',
        '..KWWWWWWWWWWK..',
        '.KWWKWWWWWWKWWK.',
        '.KWWPWWPKWWPWWK.',
        '..KWWWWWWWWWGGK.',
        '..KRRRRRRRRKGGK.',
        '..KWWGGGGWWKGGK.',
        '..KWWGGGGWWKKK..',
        '..KWWWWWWWWWWK..',
        '...KWWWWWWWWK...',
        '...KWWK..KWWK...',
        '...KGGK..KGGK...',
        '................',
      ],
      [
        '..KK........KK..',
        '..KGK......KGK..',
        '..KGWK....KWGK..',
        '..KWWKKKKKKWWK..',
        '.KWWKWWWWWWKWWK.',
        '.KWWPWWPKWWPWWK.',
        '..KWWWWWWWWWKKG.',
        '..KRRRRRRRRKGGG.',
        '..KWWGGGGWWKGGK.',
        '..KWWGGGGWWKKK..',
        '..KWWWWWWWWWWK..',
        '...KWWWWWWWWK...',
        '..KWWK....KWWK..',
        '..KGGK....KGGK..',
        '................',
        '................',
      ],
    ],
  },
  kungfu_panda: {
    palette: {
      '.': 'transparent',
      K: '#09090b',
      W: '#f8fafc',
      R: '#ef4444',
      Y: '#fbbf24',
      P: '#f472b6',
    },
    frames: [
      [
        '..KKK......KKK..',
        '.KKKKK....KKKKK.',
        '..KKKKWWWWKKKK..',
        '..KWWWWWWWWWWK..',
        '.KWWKKWWWWKKWWK.',
        '.KWWKKWWWWKKWWK.',
        '.KWWPWWKKWWPWWK.',
        '..KWWWWWWWWWWK..',
        '..KRRRRRRRRRRK..',
        '.KKWWWWWWWWWWKK.',
        'KKKWWYYYYYYWWKKK',
        '.KKWWWWWWWWWWKK.',
        '..KKKKWWWWKKKK..',
        '...KKK....KKK...',
        '..KKKK....KKKK..',
        '................',
      ],
      [
        '................',
        '..KKK......KKK..',
        '.KKKKK....KKKKK.',
        '..KKKKWWWWKKKK..',
        '..KWWWWWWWWWWK..',
        '.KWWKKWWWWKKWWK.',
        '.KWWKKWWWWKKWWK.',
        '.KWWPWWKKWWPWWK.',
        '..KRRRRRRRRRRK..',
        'KKKWWWWWWWWWWKKK',
        '.KKWWYYYYYYWWKK.',
        '..KKKKWWWWKKKK..',
        '..KKK......KKK..',
        '.KKKK......KKKK.',
        '................',
        '................',
      ],
    ],
  },
  kitsune: {
    palette: {
      '.': 'transparent',
      K: '#2e1018',
      W: '#fff7ed',
      O: '#f97316',
      Y: '#fde047',
      R: '#f43f5e',
      P: '#fda4af',
    },
    frames: [
      [
        '.KKK........KKK.',
        '.KORK......KROK.',
        '..KWWK....KWWK..',
        '..KWWKKKKKKWWK..',
        '..KWWWWWWWWWWK..',
        '.KWWKWWWWWWKWWK.',
        '.KWWRWWKKWWRWWK.',
        'YYKWWWWWWWWWWK..',
        'OYOKWWWWWWWWK...',
        'YY.KWRRRRRRWK...',
        '...KWWWWWWWWK...',
        '..KOWWWWWWWWOK..',
        '..KYYWWWWWWYYK..',
        '...KWWK..KWWK...',
        '...KRRK..KRRK...',
        '................',
      ],
      [
        '................',
        '.KKK........KKK.',
        '.KORK......KROK.',
        '..KWWK....KWWK..',
        '..KWWKKKKKKWWK..',
        '.KWWKWWWWWWKWWK.',
        '.KWWRWWKKWWRWWK.',
        'OYOKWWWWWWWWWK..',
        'YYY.KWRRRRRRWK..',
        'OYO.KWWWWWWWWK..',
        '..KOWWWWWWWWOK..',
        '..KYYWWWWWWYYK..',
        '..KWWK....KWWK..',
        '..KRRK....KRRK..',
        '................',
        '................',
      ],
    ],
  },
  celestial_dragon: {
    palette: {
      '.': 'transparent',
      K: '#081c2e',
      C: '#2dd4bf',
      L: '#99f6e4',
      B: '#38bdf8',
      Y: '#fde047',
      W: '#ffffff',
      P: '#c084fc',
    },
    frames: [
      [
        '.KK..........KK.',
        '.KYK..KKKK..KYK.',
        '..KYKKCCCCKKYK..',
        '..KCCCCCCCCCCK..',
        '.KCCWYYCCYYWCCK.',
        '.KCCCKCCCCKCCCK.',
        '..KCCLLLLLLCCK..',
        'PPKBBBBBBBBBBKPP',
        'PBBCCCCCCCCCCBBP',
        'PKKBBYYYYYYBBKKP',
        '..KBBYYYYYYBBK..',
        '..KCCCCCCCCCCK..',
        '...KCCCK.KCCCK..',
        '...KYYK...KYYK..',
        '................',
        '................',
      ],
      [
        '................',
        '.KK..........KK.',
        '.KYK..KKKK..KYK.',
        '..KYKKCCCCKKYK..',
        '..KCCCCCCCCCCK..',
        '.KCCWYYCCYYWCCK.',
        'PPKCCLLLLLLCCKPP',
        'PBBKBBBBBBBBKBBP',
        'PKKBCCCCCCCCBKKP',
        '..KBBYYYYYYBBK..',
        '..KCCYYYYYYCCK..',
        '..KCCCCCCCCCCK..',
        '..KCCCK..KCCCK..',
        '..KYYK....KYYK..',
        '................',
        '................',
      ],
    ],
  },
  chiikawa: {
    palette: {
      '.': 'transparent',
      K: '#3b252c', // soft dark brown outline
      W: '#fffdf9', // milky white body
      C: '#fef3e8', // warm shadow
      P: '#f9a8d4', // rosy pink cheeks & bow/glowstick
      R: '#f43f5e', // pink star prop
      Y: '#fde047', // star sparkle
    },
    frames: [
      [
        '..KK........KK..',
        '.KWWK......KWWK.',
        '.KWPKKKKKKKKPWK.',
        '.KWWWWWWWWWWWWK.',
        'KWWWWWWWWWWWWWWK',
        'KWWKWWWWWWWWKWWK',
        'KWWPWWWWWWWWPWWK',
        'KWWWWWWKKWWWWWWK',
        '.KWWWWWWWWWWWWK.',
        '.KCCWWWWWWWWCCK.',
        '.KCCWWWWWWWWCCK.',
        '..KCCWWWWWWCCK.Y',
        '..KWWWWWWWWWWKRP',
        '...KWWK..KWWK.P.',
        '...KCCK..KCCK...',
        '................',
      ],
      [
        '................',
        '..KK........KK..',
        '.KWWK......KWWK.',
        '.KWPKKKKKKKKPWK.',
        '.KWWWWWWWWWWWWK.',
        'KWWWWWWWWWWWWWWK',
        'KWWKWWWWWWWWKWWK',
        'KWWPWWWWWWWWPWWK',
        'KWWWWWWKKWWWWWWK',
        '.KWWWWWWWWWWWWK.',
        '.KCCWWWWWWWWCCKY',
        '.KCCWWWWWWWWCCKP',
        '..KWWWWWWWWWWKRR',
        '..KWWK....KWWK..',
        '..KCCK....KCCK..',
        '................',
      ],
    ],
  },
  hachiware: {
    palette: {
      '.': 'transparent',
      K: '#1e293b', // slate outline
      W: '#ffffff', // crisp white body
      B: '#38bdf8', // sky-blue cat ears/hair
      D: '#0284c7', // deep blue ear shadow
      P: '#f472b6', // pink cheeks
      S: '#94a3b8', // sasumata shaft
      C: '#e0f2fe', // sasumata fork
    },
    frames: [
      [
        '..KK........KK..',
        '.KBBK......KBBK.',
        '.KBBDKKKKKKDBBK.',
        '.KBBBBWWWWBBBBK.',
        'KBBBWWWWWWWWBBBK',
        'KBBKWWWWWWWWKBBK',
        'KWWPWWWWWWWWPWWK',
        'KWWWWWWKKWWWWWWK',
        '.KWWWWWWWWWWWWK.',
        '..KWWWWWWWWWWK.C',
        '..KWWWWWWWWWWKCS',
        '..KWWWWWWWWWWK.S',
        '...KWWWWWWWWK..S',
        '...KWWK..KWWK...',
        '...KWWK..KWWK...',
        '................',
      ],
      [
        '................',
        '..KK........KK..',
        '.KBBK......KBBK.',
        '.KBBDKKKKKKDBBK.',
        '.KBBBBWWWWBBBBK.',
        'KBBBWWWWWWWWBBBK',
        'KBBKWWWWWWWWKBBK',
        'KWWPWWWWWWWWPWWK',
        'KWWWWWWKKWWWWWWK',
        '.KWWWWWWWWWWWWKC',
        '..KWWWWWWWWWWKCS',
        '..KWWWWWWWWWWK.S',
        '..KWWWWWWWWWWK..',
        '..KWWK....KWWK..',
        '..KWWK....KWWK..',
        '................',
      ],
    ],
  },
  usagi: {
    palette: {
      '.': 'transparent',
      K: '#3d2c1e', // warm brown outline
      Y: '#fef08a', // cream-yellow fur
      D: '#fde047', // warm golden shadow
      P: '#f472b6', // pink inner ear & cheeks
      W: '#ffffff', // belly highlight
      O: '#f97316', // energetic weapon stick
    },
    frames: [
      [
        '..KK........KK..',
        '.KYPK......KPYK.',
        '.KYPK......KPYK.',
        '.KYYK......KYYK.',
        '.KYYKKKKKKKKYYK.',
        '.KYYYYYYYYYYYYK.',
        'KYYKYYYYYYYYKYYK',
        'KYYPYYYYYYYYPYYK',
        'KYYYYYYKKYYYYYYK',
        '.KYYYYWWWWYYYYK.',
        '.KDDYYWWWWYYDDKO',
        '..KDDYYYYYYDDKOO',
        '..KYYYYYYYYYYK.O',
        '...KYYK..KYYK...',
        '...KDDK..KDDK...',
        '................',
      ],
      [
        '..KK........KK..',
        '.KYPK......KPYK.',
        '.KYYK......KYYK.',
        '.KYYKKKKKKKKYYK.',
        '.KYYYYYYYYYYYYK.',
        'KYYKYYYYYYYYKYYK',
        'KYYPYYYYYYYYPYYK',
        'KYYYYYYKKYYYYYYK',
        '.KYYYYWWWWYYYYKO',
        '.KDDYYWWWWYYDDKO',
        '..KDDYYYYYYDDK.O',
        '..KYYYYYYYYYYK..',
        '..KYYK....KYYK..',
        '..KDDK....KDDK..',
        '................',
        '................',
      ],
    ],
  },
};

const MONSTER_SPRITES: Record<string, SpriteSpec> = {
  slime: {
    palette: {
      '.': 'transparent',
      K: '#0f291e',
      G: '#22c55e',
      L: '#86efac',
      W: '#ffffff',
      R: '#ef4444',
    },
    frames: [
      [
        '................',
        '................',
        '................',
        '.....KKKKKK.....',
        '...KKGLLLLGKK...',
        '..KGGGGGGGGGGK..',
        '.KGGWGGGGGGWGGK.',
        '.KGGKGGGGGGKGGK.',
        '.KGGGGGGGGGGGGK.',
        '.KGGGGGGGGGGGGK.',
        '.KKKKKKKKKKKKKK.',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '................',
        '.....KKKKKK.....',
        '...KKGLLLLGKK...',
        '..KGGGGGGGGGGK..',
        '..KGWGGGGGGWGK..',
        '..KGKGGGGGGKGK..',
        '..KGGGGGGGGGGK..',
        '..KGGGGGGGGGGK..',
        '...KKKKKKKKKK...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  goblin: {
    palette: {
      '.': 'transparent',
      K: '#1a2411',
      G: '#84cc16',
      D: '#4d7c0f',
      R: '#ef4444',
      B: '#78350f',
      S: '#cbd5e1',
    },
    frames: [
      [
        '................',
        '.KK..........KK.',
        '.KGGKKKKKKKKGGK.',
        '..KGGGGGGGGGGK..',
        '..KGRGGGGGGGRK..',
        '..KGGGGKKGGGGK..',
        '...KDDDDDDDDK...',
        '..KBBBBBBBBBBK..',
        '.SKBBBBBBBBBBK..',
        'SSKBBBBBBBBBBK..',
        '..KDDDDDDDDDDK..',
        '...KGGK..KGGK...',
        '...KBBK..KBBK...',
        '................',
        '................',
        '................',
      ],
      [
        '.KK..........KK.',
        '.KGGKKKKKKKKGGK.',
        '..KGGGGGGGGGGK..',
        '..KGRGGGGGGGRK..',
        '..KGGGGKKGGGGK..',
        '...KDDDDDDDDK...',
        'SSKBBBBBBBBBBK..',
        'S.KBBBBBBBBBBK..',
        '..KDDDDDDDDDDK..',
        '..KGGK....KGGK..',
        '..KBBK....KBBK..',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  bat: {
    palette: {
      '.': 'transparent',
      K: '#1e102e',
      P: '#7e22ce',
      L: '#c084fc',
      R: '#f43f5e',
      W: '#ffffff',
    },
    frames: [
      [
        '................',
        '.KK..........KK.',
        'KPPKK......KKPPK',
        'KPPPPK.KK.KPPPPK',
        'KPLPPKPPPPKPPLPK',
        '.KPPKPRPPPRKPPK.',
        '..KKKPPPPPPKKK..',
        '....KPPWWPPK....',
        '....KPPPPPPK....',
        '.....KPKKPK.....',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '................',
        '................',
        '....KK....KK....',
        '...KPPKKKKPPK...',
        '..KPPRPPPPRPPK..',
        '..KPPPPWWPPPPK..',
        '.KPLPPPPPPPPLPK.',
        'KPPPKPPPPPPKPPPK',
        'KK..KKKKKKKK..KK',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  mushroom: {
    palette: {
      '.': 'transparent',
      K: '#1e1026',
      P: '#9333ea',
      L: '#e9d5ff',
      W: '#fef3c7',
      D: '#d97706',
      R: '#ef4444',
    },
    frames: [
      [
        '....KKKKKKKK....',
        '..KKPPPPPPPPKK..',
        '.KPPPLPPPPPLPPK.',
        'KPPPPPPPPPPPPPPK',
        'KPLPPPPPPPPPPPLK',
        'KKKKKKKKKKKKKKKK',
        '...KWWWWWWWWK...',
        '..KWWKRWWKRWWK..',
        '..KWWWWWWWWWWK..',
        '..KDDDDDDDDDDK..',
        '..KWWWWWWWWWWK..',
        '...KWWK..KWWK...',
        '...KDDK..KDDK...',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '....KKKKKKKK....',
        '..KKPPPPPPPPKK..',
        '.KPPPLPPPPPLPPK.',
        'KPPPPPPPPPPPPPPK',
        'KPLPPPPPPPPPPPLK',
        'KKKKKKKKKKKKKKKK',
        '...KWWWWWWWWK...',
        '..KWWKRWWKRWWK..',
        '..KWWWWWWWWWWK..',
        '..KDDDDDDDDDDK..',
        '..KWWK....KWWK..',
        '..KDDK....KDDK..',
        '................',
        '................',
        '................',
      ],
    ],
  },
  skeleton: {
    palette: {
      '.': 'transparent',
      K: '#111827',
      W: '#f1f5f9',
      G: '#94a3b8',
      R: '#ef4444',
      B: '#78350f',
    },
    frames: [
      [
        '....KKKKKKKK....',
        '...KWWWWWWWWK...',
        '..KWWKKWWKKWWK..',
        '..KWWKRWWKRWWK..',
        '..KWWWWKKWWWWK..',
        '...KWWKWWKWWK...',
        '....KKKKKKKK....',
        '..BKWWWWWWWWK...',
        '.BBKWWGGGGWWK...',
        '.B.KWWWWWWWWK...',
        '..BKWWK..KWWK...',
        '...KWWK..KWWK...',
        '...KGGK..KGGK...',
        '................',
        '................',
        '................',
      ],
      [
        '....KKKKKKKK....',
        '...KWWWWWWWWK...',
        '..KWWKKWWKKWWK..',
        '..KWWKRWWKRWWK..',
        '..KWWWWKKWWWWK..',
        '...KWWKWWKWWK...',
        '....KKKKKKKK....',
        '.BBKWWWWWWWWK...',
        'BB.KWWGGGGWWK...',
        '.B.KWWWWWWWWK...',
        '...KWWK..KWWK...',
        '..KWWK....KWWK..',
        '..KGGK....KGGK..',
        '................',
        '................',
        '................',
      ],
    ],
  },
  crab: {
    palette: {
      '.': 'transparent',
      K: '#0c2438',
      B: '#0284c7',
      L: '#7dd3fc',
      W: '#ffffff',
      R: '#ef4444',
    },
    frames: [
      [
        '.KK..........KK.',
        'KLLK........KLLK',
        'KBBK.KKKKKK.KBBK',
        '.KK.KBBBBBBK.KK.',
        '...KBBLLLLBBK...',
        '..KBBWKKKKWBBK..',
        '..KBBRBBBBRBBK..',
        '..KBBBBBBBBBBK..',
        '.KKBBBBBBBBBBKK.',
        'KBBK.KBBBBK.KBBK',
        'KK...KBBBBK...KK',
        '....KBBK.KBBK...',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '.KK..........KK.',
        'KLLK.KKKKKK.KLLK',
        'KBBKKBBBBBBKKBBK',
        '.KK.KBBLLLLBBK..',
        '...KBBWKKKKWBBK.',
        '...KBBRBBBBRBBK.',
        '..KBBBBBBBBBBK..',
        '.KBBKBBBBBBKBBK.',
        '.KK..KBBBBK..KK.',
        '....KBBK.KBBK...',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  imp: {
    palette: {
      '.': 'transparent',
      K: '#260a0d',
      R: '#e11d48',
      O: '#fb923c',
      Y: '#fde047',
      D: '#881337',
    },
    frames: [
      [
        '..KK........KK..',
        '..KYK......KYK..',
        '...KRKKKKKKRK...',
        '..KRRRRRRRRRRK..',
        '..KRYYRRRRYYRK..',
        '..KRRRRKKRRRRK..',
        '...KDDDDDDDDK...',
        '.KKKRRRRRRRRK.YY',
        'KDRKRRRRRRRRKOYO',
        'KDDKDDDDDDDDK.YY',
        '.KK..KRRRRK.....',
        '....KRRK.KRRK...',
        '....KDDK.KDDK...',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '..KK........KK..',
        '..KYK......KYK..',
        '...KRKKKKKKRK...',
        '..KRRRRRRRRRRK..',
        '..KRYYRRRRYYRK..',
        '..KRRRRKKRRRRK..',
        '.KKKDDDDDDDDK.OY',
        'KDRKRRRRRRRRKYYO',
        'KDDKRRRRRRRRK.OY',
        '.KK..KRRRRK.....',
        '...KRRK..KRRK...',
        '...KDDK..KDDK...',
        '................',
        '................',
        '................',
      ],
    ],
  },
  dragon_boss: {
    palette: {
      '.': 'transparent',
      K: '#140b1f',
      D: '#4c1d95',
      P: '#7c3aed',
      R: '#f43f5e',
      Y: '#fbbf24',
      W: '#ffffff',
    },
    frames: [
      [
        '.KK..........KK.',
        '.KYK..KKKK..KYK.',
        '..KYKKPPPPKKYK..',
        '...KPPPPPPPPK...',
        '..KPPYYPPYYPPK..',
        '..KPPPRPPPRPPK..',
        '..KPPPPPPPPPPK..',
        '.KKDDDDDDDDDDKK.',
        'KPPDDDDYYDDDDPPK',
        'KPDDDDYYYYDDDDPK',
        'KKDDDDYYYYDDDDKK',
        '..KDDDDDDDDDDK..',
        '..KDDDK..KDDDK..',
        '..KYYK....KYYK..',
        '................',
        '................',
      ],
      [
        '................',
        '.KK..........KK.',
        '.KYK..KKKK..KYK.',
        '..KYKKPPPPKKYK..',
        '...KPPPPPPPPK...',
        '..KPPYYPPYYPPK..',
        '..KPPPRPPPRPPK..',
        'KKKDDDDDDDDDDKKK',
        'KPPDDDDYYDDDDPPK',
        'KPDDDDYYYYDDDDPK',
        '.KKDDDYYYYDDDKK.',
        '..KDDDDDDDDDDK..',
        '.KDDDK....KDDDK.',
        '.KYYK......KYYK.',
        '................',
        '................',
      ],
    ],
  },
  shadow_knight: {
    palette: {
      '.': 'transparent',
      K: '#090b14',
      D: '#1e1b4b',
      I: '#6366f1',
      S: '#cbd5e1',
      R: '#ef4444',
    },
    frames: [
      [
        '....KKKKKKKK....',
        '...KDDDDDDDDK...',
        '..KDDDDDDDDDDK..',
        '..KDDKKDDKKDDK..',
        '..KDDRKDDKRDDK..',
        '..KDDSSSSSSDDK..',
        '...KKKKKKKKKK...',
        '..KIIIIIIIIIIK..',
        '.SKDDDDDDDDDDK..',
        'SSKDDDIIIIDDDK..',
        'S.KDDDDDDDDDDK..',
        '..KDDDK..KDDDK..',
        '..KIIIK..KIIIK..',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '....KKKKKKKK....',
        '...KDDDDDDDDK...',
        '..KDDDDDDDDDDK..',
        '..KDDKKDDKKDDK..',
        '..KDDRKDDKRDDK..',
        '..KDDSSSSSSDDK..',
        'SSKIIIIIIIIIIK..',
        'S.KDDDDDDDDDDK..',
        '..KDDDIIIIDDDK..',
        '..KDDDK..KDDDK..',
        '..KIIIK..KIIIK..',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  abyss_kraken: {
    palette: {
      '.': 'transparent',
      K: '#041f29',
      C: '#06b6d4',
      L: '#67e8f9',
      D: '#0e7490',
      Y: '#fde047',
      R: '#f43f5e',
    },
    frames: [
      [
        '....KKKKKKKK....',
        '..KKCLLLLLLCKK..',
        '.KCCCCCCCCCCCCK.',
        '.KCCCCCCCCCCCCK.',
        'KCCCYYCCCCYYCCCK',
        'KCCCRKCCCCKRCCCK',
        '.KCCCCCCCCCCCCK.',
        '.KDDDDDDDDDDDDK.',
        'KCCKCCKCCKCCKCCK',
        'KDK.KDK.KDK.KDK.',
        'KK..KDK.KDK..KK.',
        '....KK...KK.....',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '....KKKKKKKK....',
        '..KKCLLLLLLCKK..',
        '.KCCCCCCCCCCCCK.',
        'KCCCYYCCCCYYCCCK',
        'KCCCRKCCCCKRCCCK',
        '.KCCCCCCCCCCCCK.',
        '.KDDDDDDDDDDDDK.',
        'KCCK.KCCKCCK.KCC',
        'KDK..KDK..KDK.KD',
        'KK...KK....KK..K',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  titan_boss: {
    palette: {
      '.': 'transparent',
      K: '#1c1917',
      G: '#fbbf24',
      S: '#94a3b8',
      L: '#fef08a',
      C: '#38bdf8',
    },
    frames: [
      [
        '...KKKKKKKKKK...',
        '..KGGGGGGGGGGK..',
        '.KGSSSSSSSSSSGK.',
        '.KGSCCSSSSCCSGK.',
        '.KGSSSSSSSSSSGK.',
        '..KSSLLLLLLSSK..',
        '.KKGGGGGGGGGGKK.',
        'KGGSSSSSSSSSSGGK',
        'KGGSSCCCCCCSSGGK',
        'KKKSSCCCCCCSSKKK',
        '..KSSSSSSSSSSK..',
        '..KSSSK..KSSSK..',
        '..KGGGK..KGGGK..',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '...KKKKKKKKKK...',
        '..KGGGGGGGGGGK..',
        '.KGSSSSSSSSSSGK.',
        '.KGSCCSSSSCCSGK.',
        '.KGSSSSSSSSSSGK.',
        'KKKSSLLLLLLSSKKK',
        'KGGGGGGGGGGGGGGK',
        'KGGSSCCCCCCSSGGK',
        '.KKSSSSSSSSSSKK.',
        '..KSSSK..KSSSK..',
        '..KGGGK..KGGGK..',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  void_emperor: {
    palette: {
      '.': 'transparent',
      K: '#0f0518',
      P: '#9333ea',
      M: '#e879f9',
      D: '#3b0764',
      Y: '#fde047',
      R: '#f43f5e',
    },
    frames: [
      [
        '.KK..KKKKKK..KK.',
        '.KYKKYYYYYYKKYK.',
        '..KYYPPPPPPYYK..',
        '..KPPPPPPPPPPK..',
        '.KPPRRPPPPPRRPK.',
        '.KPPYYPPPPYYPPK.',
        '..KPPPPPPPPPPK..',
        'MMKDDDDDDDDDDKMM',
        'MPKDDYYYYYYDDKPM',
        'MKKDDYYYYYYDDKKM',
        '..KDDDDDDDDDDK..',
        '..KPPPK..KPPPK..',
        '..KYYK....KYYK..',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '.KK..KKKKKK..KK.',
        '.KYKKYYYYYYKKYK.',
        '..KYYPPPPPPYYK..',
        '.KPPRRPPPPPRRPK.',
        '.KPPYYPPPPYYPPK.',
        'MMKPPPPPPPPPPKMM',
        'MPKDDDDDDDDDDKPM',
        'MKKDDYYYYYYDDKKM',
        '..KDDYYYYYYDDK..',
        '..KDDDDDDDDDDK..',
        '.KPPPK....KPPPK.',
        '.KYYK......KYYK.',
        '................',
        '................',
        '................',
      ],
    ],
  },
  slime_king: {
    palette: {
      '.': 'transparent',
      K: '#0b2217',
      G: '#4ade80',
      D: '#16a34a',
      L: '#bbf7d0',
      Y: '#fbbf24',
      R: '#f43f5e',
      W: '#ffffff',
    },
    frames: [
      [
        '...K...KK...K...',
        '..KYK.KYYK.KYK..',
        '..KYYKKYYKKYYK..',
        '..KYRYRYYRYRYK..',
        '...KKKKKKKKKK...',
        '..KKGGGGGGGGKK..',
        '.KGGLLLLLLLLGGK.',
        'KGGWWWWGGGGWWGGK',
        'KGGWKKWGGGGWKKGK',
        'KGGGGGGGGGGGGGGK',
        'KGGGGKKKKKKGGGGK',
        'KDDDDDDDDDDDDDDK',
        '.KKKKKKKKKKKKKK.',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '...K...KK...K...',
        '..KYK.KYYK.KYK..',
        '..KYYKKYYKKYYK..',
        '..KYRYRYYRYRYK..',
        '..KKGGGGGGGGKK..',
        '.KGGLLLLLLLLGGK.',
        'KGGWWWWGGGGWWGGK',
        'KGGWKKWGGGGWKKGK',
        'KGGGGGGGGGGGGGGK',
        'KDDDDKKKKKKDDDDK',
        '.KKKKKKKKKKKKKK.',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  mushroom_king: {
    palette: {
      '.': 'transparent',
      K: '#1e1026',
      P: '#9333ea',
      L: '#e9d5ff',
      W: '#fef3c7',
      D: '#d97706',
      Y: '#fbbf24',
      R: '#ef4444',
    },
    frames: [
      [
        '...K...KK...K...',
        '..KYKKYYYYKKYK..',
        '..KYYRYYYYRYYK..',
        '..KKKKKKKKKKKK..',
        '.KKPPPPPPPPPPKK.',
        'KPPLPPPPPPLPPPPK',
        'KPPPPPLPPPPPPPLK',
        'KKKKKKKKKKKKKKKK',
        '..KWWWWWWWWWWK..',
        '.KWWKRWWWWKRWWK.',
        '.KWWWWWWWWWWWWK.',
        '.KDDDDDDDDDDDDK.',
        '..KWWWWWWWWWWK..',
        '..KWWK....KWWK..',
        '..KDDK....KDDK..',
        '................',
      ],
      [
        '................',
        '...K...KK...K...',
        '..KYKKYYYYKKYK..',
        '..KYYRYYYYRYYK..',
        '.KKPPPPPPPPPPKK.',
        'KPPLPPPPPPLPPPPK',
        'KPPPPPLPPPPPPPLK',
        'KKKKKKKKKKKKKKKK',
        '..KWWWWWWWWWWK..',
        '.KWWKRWWWWKRWWK.',
        '.KWWWWWWWWWWWWK.',
        '.KDDDDDDDDDDDDK.',
        '..KWWWWWWWWWWK..',
        '.KWWK......KWWK.',
        '.KDDK......KDDK.',
        '................',
      ],
    ],
  },
  shadow_blob: {
    palette: {
      '.': 'transparent',
      K: '#21182f',
      P: '#a855f7',
      L: '#d8b4fe',
      D: '#6b21a8',
      W: '#ffffff',
      R: '#f43f5e',
    },
    frames: [
      [
        '................',
        '.....KKKKKK.....',
        '...KKPLLLLLKK...',
        '..KPPPPPPPPPPK..',
        '.KPPPWKPPKWPPPK.',
        '.KPPPPPPPPPPPPK.',
        '.KPRRRWWWWPPPRK.',
        '..KPPPPPPPPPPK..',
        '..KDDDDDDDDDDK..',
        '...KKKKKKKKKK...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '......KKKK......',
        '....KKPPPPKK....',
        '...KPPPPPPPPK...',
        '..KPPWKPWPKPPK..',
        '.KPPPPPPPPPPPPK.',
        '.KPRRRWWWWPPPRK.',
        '..KPPPPPPPPPPK..',
        '..KDDDDDDDDDDK..',
        '...KKKKKKKKKK...',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
      ],
    ],
  },
  giant_mushroom_mob: {
    palette: {
      '.': 'transparent',
      K: '#2b1530',
      P: '#ec4899',
      L: '#fbcfe8',
      W: '#fffdf9',
      D: '#831843',
    },
    frames: [
      [
        '....KKKKKKKK....',
        '..KKPPPPPPPPKK..',
        '.KPLPPLPPLPPLPK.',
        'KPPPPPPPPPPPPPPK',
        'KPLPPPPPPPPPPPLK',
        'KKKKKKKKKKKKKKKK',
        '...KWWWWWWWWK...',
        '..KWWKWWWWKWWK..',
        '..KWWWWWWWWWWK..',
        '..KDDDDDDDDDDK..',
        '..KWWWWWWWWWWK..',
        '...KWWK..KWWK...',
        '...KDDK..KDDK...',
        '................',
        '................',
        '................',
      ],
      [
        '................',
        '....KKKKKKKK....',
        '..KKPPPPPPPPKK..',
        '.KPLPPLPPLPPLPK.',
        'KPPPPPPPPPPPPPPK',
        'KPLPPPPPPPPPPPLK',
        'KKKKKKKKKKKKKKKK',
        '...KWWWWWWWWK...',
        '..KWWKWWWWKWWK..',
        '..KWWWWWWWWWWK..',
        '..KDDDDDDDDDDK..',
        '..KWWK....KWWK..',
        '..KDDK....KDDK..',
        '................',
        '................',
        '................',
      ],
    ],
  },
  chii_boss_shadow: {
    palette: {
      '.': 'transparent',
      K: '#110c1f',
      P: '#f472b6',
      Y: '#fde047',
      D: '#3b0764',
      R: '#e11d48',
      W: '#ffffff',
    },
    frames: [
      [
        '....KKKKKKKK....',
        '..KKYYYYYYYYKK..',
        '.KYYPPPPPPPPYYK.',
        'KYYPWWPWWPWWPYYK',
        'KYPPWWWWWWWWPPYK',
        'KYYPPPPPPPPPPYYK',
        'KKKDDDDDDDDDDKKK',
        'KDDDDYRWWDRYDDDK',
        'KDDDDYYYYYYDDDDK',
        'KDDRRRYYYYRRRDDK',
        'KKDDDDYYYYDDDDKK',
        '..KDDDDDDDDDDK..',
        '..KPPPK..KPPPK..',
        '..KYYK....KYYK..',
        '................',
        '................',
      ],
      [
        '................',
        '....KKKKKKKK....',
        '..KKYYYYYYYYKK..',
        '.KYYPPPPPPPPYYK.',
        'KYYPWWPWWPWWPYYK',
        'KYPPWWWWWWWWPPYK',
        'KYYPPPPPPPPPPYYK',
        'KKKDDDDDDDDDDKKK',
        'KKDDDYRWWDRYYDDK',
        'KDDDDYYYYYYDDDDK',
        'KDDRRRYYYYRRRDDK',
        '.KKDDYYYYYYDDKK.',
        '..KDDDDDDDDDDK..',
        '.KPPPK....KPPPK.',
        '.KYYK......KYYK.',
        '................',
      ],
    ],
  },
};

const CARD_SPRITES: Record<string, SpriteSpec> = {
  sword: {
    palette: { '.': 'transparent', K: '#1e293b', S: '#e2e8f0', D: '#94a3b8', G: '#fbbf24', R: '#ef4444' },
    frames: [[
      '............KKKK',
      '...........KSSSK',
      '..........KSSDSK',
      '.........KSSDSK.',
      '........KSSDSK..',
      '.......KSSDSK...',
      '......KSSDSK....',
      '..KK.KSSDSK.....',
      '..KGGSSDSK......',
      '...KGGGKK.......',
      '..KGGGGGKK......',
      '.KGGK.KRK.......',
      'KGGK...K........',
      'KKK.............',
      '................',
      '................',
    ]],
  },
  heart: {
    palette: { '.': 'transparent', K: '#3b0712', R: '#f43f5e', L: '#fda4af', W: '#ffffff' },
    frames: [[
      '................',
      '..KKKK....KKKK..',
      '.KRRRRK..KRRRRK.',
      'KRRWWLRKKRRRRRRK',
      'KRRWRRRRRRRRRRRK',
      'KRRRRRRRRRRRRRRK',
      'KRRRRRRRRRRRRRRK',
      '.KRRRRRRRRRRRRK.',
      '..KRRRRRRRRRRK..',
      '...KRRRRRRRRK...',
      '....KRRRRRRK....',
      '.....KRRRRK.....',
      '......KRRK......',
      '.......KK.......',
      '................',
      '................',
    ]],
  },
  shield: {
    palette: { '.': 'transparent', K: '#0c1b2e', B: '#38bdf8', D: '#0284c7', Y: '#fbbf24', W: '#e0f2fe' },
    frames: [[
      '....KKKKKKKK....',
      '..KKYYYYYYYYKK..',
      '.KYYBBBBBBBBYYK.',
      '.KYBBWWBBBBBBYK.',
      '.KYBBWBBBBBBBYK.',
      '.KYBBBBYYBBBBYK.',
      '.KYBBBYYYYBBBYK.',
      '.KYBBBBYYBBBBYK.',
      '..KYBBDDDDDBBYK.',
      '..KYBDDDDDDBYK..',
      '...KYDDDDDDYK...',
      '....KYDDDDYK....',
      '.....KYYYYK.....',
      '......KKKK......',
      '................',
      '................',
    ]],
  },
  feather: {
    palette: { '.': 'transparent', K: '#132a2e', C: '#5eead4', W: '#f0fdfa', B: '#0d9488' },
    frames: [[
      '...........KKKK.',
      '.........KKCCCCK',
      '........KCCWWCCK',
      '.......KCCWWCBK.',
      '......KCCWWCBK..',
      '.....KCCWWCBK...',
      '....KCCWWCBK....',
      '...KCCWWCBK.....',
      '..KCCWWCBK......',
      '.KCCWWCBK.......',
      '.KCCWCBK........',
      '..KWBKK.........',
      '.KWWK...........',
      'KWKK............',
      'KK..............',
      '................',
    ]],
  },
  clover: {
    palette: { '.': 'transparent', K: '#052e16', G: '#22c55e', L: '#86efac', D: '#15803d' },
    frames: [[
      '....KKK..KKK....',
      '...KGGGKGGGLK...',
      '...KGGGGGGGLK...',
      '.KKKGGGGGGGGKKK.',
      'KGGGLKKGGKKGGGGK',
      'KGGGGKDDDDKGGGGK',
      '.KKKKDDDDDDKKKK.',
      'KGGGGKDDDDKGGGGK',
      'KGGGKKKDDKKGGGGK',
      '.KKK...KK...KKK.',
      '.......KK.......',
      '......KDK.......',
      '.....KDK........',
      '....KDK.........',
      '....KK..........',
      '................',
    ]],
  },
  clock: {
    palette: { '.': 'transparent', K: '#2e1065', G: '#fbbf24', S: '#38bdf8', W: '#fef9c3' },
    frames: [[
      '..KKKKKKKKKKKK..',
      '..KGGGGGGGGGGK..',
      '...KWWWWWWWWK...',
      '...KWSSSSSSWK...',
      '....KWSSSSWK....',
      '.....KWSSWK.....',
      '......KWWK......',
      '......KWWK......',
      '.....KWSSWK.....',
      '....KWSSSSWK....',
      '...KWWSSSSWWK...',
      '...KWSSSSSSWK...',
      '..KGGGGGGGGGGK..',
      '..KKKKKKKKKKKK..',
      '................',
      '................',
    ]],
  },
  scroll: {
    palette: { '.': 'transparent', K: '#2e1065', P: '#fef3c7', G: '#f59e0b', M: '#a855f7' },
    frames: [[
      '...KKKKKKKKKK...',
      '..KGGGGGGGGGGK..',
      '..KPPPPPPPPPPK..',
      '...KPPPMMPPPK...',
      '...KPPPMMPPPK...',
      '...KPPMMMMPPK...',
      '...KPPPMMPPPK...',
      '...KPPPMMPPPK...',
      '...KPPPPPPPPK...',
      '..KGGGGGGGGGGK..',
      '..KPPPPPPPPPPK..',
      '...KKKKKKKKKK...',
      '................',
      '................',
      '................',
      '................',
    ]],
  },
  fang: {
    palette: { '.': 'transparent', K: '#2a0813', W: '#ffffff', R: '#e11d48', S: '#cbd5e1' },
    frames: [[
      '................',
      '..KKK......KKK..',
      '.KWWWK....KWWWK.',
      '.KWSWK....KWSWK.',
      '.KWWWK....KWWWK.',
      '..KWWK....KWWK..',
      '..KWSK....KWSK..',
      '...KWK....KWK...',
      '...KRK....KRK...',
      '....KK....KK....',
      '....KR....KR....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ]],
  },
  flame: {
    palette: { '.': 'transparent', K: '#2a1205', O: '#f97316', Y: '#fde047', R: '#ef4444' },
    frames: [[
      '.......KK.......',
      '......KORK......',
      '.....KORRK......',
      '....KORRROK.....',
      '....KOROYOK.....',
      '...KOROYYROK....',
      '..KOROYYYYROK...',
      '..KROYYYYYYORK..',
      '..KROYYYYYYORK..',
      '..KROOYYYYOORK..',
      '...KROOOOOORK...',
      '....KRRRRRRK....',
      '..KKBBBBBBBBKK..',
      '.KBBBBBBBBBBBBK.',
      '..KKKKKKKKKKKK..',
      '................',
    ].map((r) => r.replace(/B/g, 'K'))],
  },
  coin: {
    palette: { '.': 'transparent', K: '#451a03', Y: '#fbbf24', L: '#fef08a', O: '#d97706' },
    frames: [[
      '....KKKKKKKK....',
      '..KKLLLLLLLLKK..',
      '.KLLYYYYYYYYYYK.',
      '.KLYYYOOOOYYYYK.',
      'KLYYYOOYYOOYYYYK',
      'KLYYYOYLLYOYOYYK',
      'KLYYYOYLLYOYOYYK',
      'KLYYYOYLLYOYOYYK',
      'KLYYYOYLLYOYOYYK',
      'KLYYYOOYYOOYYYYK',
      '.KLYYYOOOOYYYYK.',
      '.KYYYYYYYYYYYYK.',
      '..KKOOOOOOOOOK..',
      '....KKKKKKKK....',
      '................',
      '................',
    ]],
  },
  crystal: {
    palette: { '.': 'transparent', K: '#082f49', C: '#38bdf8', L: '#bae6fd', W: '#ffffff', D: '#0284c7' },
    frames: [[
      '.......KK.......',
      '......KWWK......',
      '.....KWLLCK.....',
      '....KWLLCCCK....',
      '...KWLLCCCCDK...',
      '..KWLLCCCCCCDK..',
      '..KLLCCCCCCDDK..',
      '..KLLCCCCCCDDK..',
      '...KCCCCCCDDK...',
      '....KCCCCDDK....',
      '.....KCCDDK.....',
      '......KCDK......',
      '.......KK.......',
      '................',
      '................',
      '................',
    ]],
  },
  thorn: {
    palette: { '.': 'transparent', K: '#14261c', G: '#16a34a', L: '#4ade80', Y: '#fde047' },
    frames: [[
      '....K......K....',
      '...KYK....KYK...',
      '..KGGGK..KGGGK..',
      '.KGGGGGGGGGGGGK.',
      'KYGLLGGGGGGLLGYK',
      '.KGGGGGGGGGGGGK.',
      '..KGGKGGGGKGGK..',
      '.KYGGKGGGGKGGYK.',
      '..KGGGGGGGGGGK..',
      '...KGGKGGKGGK...',
      '..KYGGKGGKGGYK..',
      '...KKKKKKKKKK...',
      '................',
      '................',
      '................',
      '................',
    ]],
  },
  potion: {
    palette: { '.': 'transparent', K: '#1e1b2e', G: '#22c55e', P: '#a855f7', L: '#d8b4fe', C: '#78350f' },
    frames: [[
      '.....KKKKKK.....',
      '.....KCCCCK.....',
      '......KKKK......',
      '.....KLLLLK.....',
      '.....KPPPPK.....',
      '....KPPPPPPK....',
      '...KPPPPPPPPK...',
      '..KPPGGGGGGPPK..',
      '..KPPGGGGGGPPK..',
      '..KGGGGGGGGGGK..',
      '..KGGGGGGGGGGK..',
      '...KGGGGGGGGK...',
      '....KKKKKKKK....',
      '................',
      '................',
      '................',
    ]],
  },
  snowflake: {
    palette: { '.': 'transparent', K: '#0c4a6e', C: '#7dd3fc', W: '#ffffff' },
    frames: [[
      '.......KK.......',
      '..KK..KWWK..KK..',
      '.KCCK.KCCK.KCCK.',
      '..KCCKKCCKKCCK..',
      '...KCCCCCCCCK...',
      '.KKWCCCCCCCCWKK.',
      'KWWWWCCCCCCWWWWK',
      '.KKWCCCCCCCCWKK.',
      '...KCCCCCCCCK...',
      '..KCCKKCCKKCCK..',
      '.KCCK.KCCK.KCCK.',
      '..KK..KWWK..KK..',
      '.......KK.......',
      '................',
      '................',
      '................',
    ]],
  },
  crown: {
    palette: { '.': 'transparent', K: '#422006', Y: '#fbbf24', L: '#fef08a', R: '#ef4444', B: '#38bdf8' },
    frames: [[
      '................',
      '..K....KK....K..',
      '.KYK..KLLK..KYK.',
      '.KYYK.KYYK.KYYK.',
      '.KYYYKYYYYKYYYK.',
      '.KYYYYYYYYYYYYK.',
      '.KYYRYYBBYYRYYK.',
      '.KYYYYYYYYYYYYK.',
      '.KYYYYYYYYYYYYK.',
      '.KKKKKKKKKKKKKK.',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ]],
  },
  gem: {
    palette: { '.': 'transparent', K: '#1e1b4b', C: '#38bdf8', L: '#e0f2fe', P: '#a855f7', W: '#ffffff' },
    frames: [[
      '....KKKKKKKK....',
      '...KLLLLLLLLK...',
      '..KLWWCCCCCCCk..'.replace('k', 'K'),
      '.KLWCCCCCCCCPPK.',
      '.KCCCCCCCCPPPPK.',
      '..KCCCCCCPPPPK..',
      '...KCCCCPPPPK...',
      '....KCCPPPPK....',
      '.....KCPPPK.....',
      '......KCPK......',
      '.......KK.......',
      '................',
      '................',
      '................',
      '................',
      '................',
    ]],
  },
  phoenix: {
    palette: { '.': 'transparent', K: '#450a0a', R: '#ef4444', O: '#f97316', Y: '#fde047', W: '#fef9c3' },
    frames: [[
      '..........KKKK..',
      '........KKYYYYK.',
      '.......KYYWWWWK.',
      '......KYYOOOYK..',
      '.....KYYOORROK..',
      '....KYYOORRRK...',
      '...KYYOORRRK....',
      '..KYYOORRRK.....',
      '..KYOORRRK......',
      '.KYORRKKK.......',
      '.KYORK..........',
      '.KORK...........',
      'KOK.............',
      'KK..............',
      '................',
      '................',
    ]],
  },
  lightning: {
    palette: { '.': 'transparent', K: '#422006', Y: '#fde047', W: '#ffffff', O: '#f59e0b' },
    frames: [[
      '.......KKKKKK...',
      '......KWWWWYK...',
      '.....KWWWWYK....',
      '....KYYYYYYK....',
      '...KYYYYYYKKKK..',
      '..KYYYYYYYYYYYK.',
      '..KKKKKYYYYYYK..',
      '......KYYYYYK...',
      '.....KYYYYOK....',
      '....KYYYOK......',
      '...KYYOOK.......',
      '..KYYOK.........',
      '..KOK...........',
      '..KK............',
      '................',
      '................',
    ]],
  },
};

const hdSpriteCanvasCache = new Map<string, HTMLCanvasElement>();
const spriteCanvasCache = new Map<string, HTMLCanvasElement>();
const spriteDataUrlCache = new Map<string, string>();

function parseHexColor(hex: string): [number, number, number, number] {
  if (!hex || hex === 'transparent') return [0, 0, 0, 0];
  let clean = hex.trim();
  if (clean.startsWith('#')) clean = clean.slice(1);
  if (clean.length === 3) {
    clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
  }
  if (clean.length !== 6) return [200, 200, 200, 255];
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return [r, g, b, 255];
}

function scale2xMatrix(src: Int16Array, w: number, h: number): { data: Int16Array; w: number; h: number } {
  const nw = w * 2;
  const nh = h * 2;
  const dst = new Int16Array(nw * nh);
  const at = (x: number, y: number): number => {
    if (x < 0 || x >= w || y < 0 || y >= h) return 0;
    return src[y * w + x];
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = at(x, y);
      const a = at(x, y - 1);
      const b = at(x + 1, y);
      const c = at(x - 1, y);
      const d = at(x, y + 1);

      let e0 = p;
      let e1 = p;
      let e2 = p;
      let e3 = p;
      if (a !== d && c !== b) {
        e0 = c === a ? a : p;
        e1 = a === b ? b : p;
        e2 = c === d ? c : p;
        e3 = b === d ? d : p;
      }

      const dx = x * 2;
      const dy = y * 2;
      dst[dy * nw + dx] = e0;
      dst[dy * nw + dx + 1] = e1;
      dst[(dy + 1) * nw + dx] = e2;
      dst[(dy + 1) * nw + dx + 1] = e3;
    }
  }
  return { data: dst, w: nw, h: nh };
}

function render128BitHdCanvas(spec: SpriteSpec, fIdx: number, flashWhite: boolean): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const grid = spec.frames[fIdx];
  const rows = grid.length;
  const cols = grid[0].length;

  // Build palette lookup (0 = transparent, 1..N = colors)
  const charToIdx = new Map<string, number>();
  const colors: Array<[number, number, number, number]> = [[0, 0, 0, 0]];
  const isOutline: boolean[] = [false];

  for (const [ch, hex] of Object.entries(spec.palette)) {
    if (ch === '.' || hex === 'transparent') continue;
    const rgba = parseHexColor(hex);
    const lum = 0.299 * rgba[0] + 0.587 * rgba[1] + 0.114 * rgba[2];
    charToIdx.set(ch, colors.length);
    colors.push(rgba);
    isOutline.push(lum < 60);
  }

  let curW = cols;
  let curH = rows;
  let mat: Int16Array = new Int16Array(curW * curH);
  for (let y = 0; y < rows; y++) {
    const row = grid[y];
    for (let x = 0; x < cols; x++) {
      mat[y * curW + x] = charToIdx.get(row[x]) ?? 0;
    }
  }

  // Upscale 16x16 -> 32x32 -> 64x64 -> 128x128 with EPX smooth diagonal tracing
  while (curW < 128) {
    const next = scale2xMatrix(mat, curW, curH);
    mat = next.data;
    curW = next.w;
    curH = next.h;
  }

  // Compute opaque bounds for volumetric spherical cel-shading
  let minX = curW;
  let maxX = 0;
  let minY = curH;
  let maxY = 0;
  for (let y = 0; y < curH; y++) {
    for (let x = 0; x < curW; x++) {
      if (mat[y * curW + x] !== 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;
  const halfW = Math.max(8, (maxX - minX) * 0.5);
  const halfH = Math.max(8, (maxY - minY) * 0.5);

  const canvas = document.createElement('canvas');
  canvas.width = curW;
  canvas.height = curH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(curW, curH);
  const out = img.data;

  const idxAt = (x: number, y: number): number => {
    if (x < 0 || x >= curW || y < 0 || y >= curH) return 0;
    return mat[y * curW + x];
  };

  for (let y = 0; y < curH; y++) {
    for (let x = 0; x < curW; x++) {
      const pIdx = mat[y * curW + x];
      const o = (y * curW + x) * 4;

      if (pIdx === 0) {
        // Subtle 1px anti-aliased edge feather for crisp 128-bit console blending
        const touches =
          idxAt(x - 1, y) !== 0 ||
          idxAt(x + 1, y) !== 0 ||
          idxAt(x, y - 1) !== 0 ||
          idxAt(x, y + 1) !== 0;
        if (touches && !flashWhite) {
          out[o] = 14;
          out[o + 1] = 18;
          out[o + 2] = 34;
          out[o + 3] = 72;
        }
        continue;
      }

      if (flashWhite) {
        out[o] = 255;
        out[o + 1] = 255;
        out[o + 2] = 255;
        out[o + 3] = 255;
        continue;
      }

      const base = colors[pIdx];
      let r = base[0];
      let g = base[1];
      let b = base[2];

      if (isOutline[pIdx]) {
        // Rich warm-indigo console ink contour
        out[o] = Math.max(12, Math.round(r * 0.85));
        out[o + 1] = Math.max(14, Math.round(g * 0.85));
        out[o + 2] = Math.max(26, Math.round(b * 0.95));
        out[o + 3] = 255;
        continue;
      }

      // 128-bit Cel-Shaded Directional Key Light + Specular Rim + Bounce Shadow
      const tlIdx = idxAt(x - 4, y - 4);
      const brIdx = idxAt(x + 4, y + 4);
      const nearTopLeftEdge = tlIdx === 0 || isOutline[tlIdx];
      const nearBottomRightEdge = brIdx === 0 || isOutline[brIdx];

      const nx = (x - cx) / halfW;
      const ny = (y - cy) / halfH;
      const curvature = (-nx * 0.42 - ny * 0.58) * 16;

      r += curvature;
      g += curvature;
      b += curvature * 0.85;

      if (nearTopLeftEdge) {
        // Warm specular rim highlight
        r += 26;
        g += 24;
        b += 14;
      } else if (nearBottomRightEdge) {
        // Cool cel-shaded ambient occlusion shadow
        r -= 24;
        g -= 20;
        b -= 8;
      }

      out[o] = Math.max(0, Math.min(255, Math.round(r)));
      out[o + 1] = Math.max(0, Math.min(255, Math.round(g)));
      out[o + 2] = Math.max(0, Math.min(255, Math.round(b)));
      out[o + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function getHdSpriteCanvas(
  id: string,
  frame = 0,
  flashWhite = false
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const spec = ANIMAL_SPRITES[id] ?? MONSTER_SPRITES[id];
  if (!spec) return null;
  const fIdx = Math.abs(frame) % spec.frames.length;
  const key = `hd_${id}_${fIdx}_${flashWhite ? 'w' : 'n'}`;
  const cached = hdSpriteCanvasCache.get(key);
  if (cached) return cached;

  const hd = render128BitHdCanvas(spec, fIdx, flashWhite);
  if (!hd) return null;
  hdSpriteCanvasCache.set(key, hd);
  return hd;
}

export function getPixelSpriteCanvas(
  id: string,
  frame = 0,
  pixelScale = 3,
  flashWhite = false
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const spec = ANIMAL_SPRITES[id] ?? MONSTER_SPRITES[id];
  if (!spec) return null;
  const fIdx = Math.abs(frame) % spec.frames.length;
  const key = `${id}_${fIdx}_${pixelScale}_${flashWhite ? 'w' : 'n'}`;
  const cached = spriteCanvasCache.get(key);
  if (cached) return cached;

  const hd = getHdSpriteCanvas(id, fIdx, flashWhite);
  if (!hd) return null;

  const cols = spec.frames[fIdx][0].length;
  const rows = spec.frames[fIdx].length;
  const targetW = Math.round(cols * pixelScale);
  const targetH = Math.round(rows * pixelScale);
  if (targetW === hd.width && targetH === hd.height) {
    spriteCanvasCache.set(key, hd);
    return hd;
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(hd, 0, 0, targetW, targetH);

  spriteCanvasCache.set(key, canvas);
  return canvas;
}

export function getPixelSpriteDataUrl(id: string, frame = 0, _pixelScale = 4): string {
  if (typeof document === 'undefined') return '';
  const key = `hd_url_${id}_${frame}`;
  const cached = spriteDataUrlCache.get(key);
  if (cached) return cached;
  const canvas = getHdSpriteCanvas(id, frame, false);
  if (!canvas) return '';
  const url = canvas.toDataURL();
  spriteDataUrlCache.set(key, url);
  return url;
}

export function getCardPixelSpriteDataUrl(iconKind: string, _pixelScale = 4): string {
  if (typeof document === 'undefined') return '';
  const key = `hd_card_${iconKind}`;
  const cached = spriteDataUrlCache.get(key);
  if (cached) return cached;
  const spec = CARD_SPRITES[iconKind] ?? CARD_SPRITES.sword;
  const hd = render128BitHdCanvas(spec, 0, false);
  if (!hd) return '';
  const url = hd.toDataURL();
  spriteDataUrlCache.set(key, url);
  return url;
}
