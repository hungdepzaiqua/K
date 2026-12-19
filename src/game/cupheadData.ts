export type WeaponId = 'peashooter' | 'spread' | 'chaser' | 'roundabout';
export type CharmId = 'none' | 'heart' | 'smoke_bomb' | 'p_sugar';
export type BossId = 'slime' | 'botanic' | 'dice' | 'mermaid';
export type DifficultyMode = 'regular' | 'expert';
export type RankGrade = 'S' | 'A+' | 'A' | 'B' | 'C';

export interface WeaponDef {
  id: WeaponId;
  name: string;
  shortTag: string;
  description: string;
  cost: number;
  damage: number;
  fireInterval: number;
  speed: number;
  range: number;
  color: string;
  coreColor: string;
  exDamage: number;
}

export interface CharmDef {
  id: CharmId;
  name: string;
  shortTag: string;
  description: string;
  cost: number;
  accent: string;
}

export interface BossPhaseSpec {
  phase: 1 | 2 | 3;
  name: string;
  subtitle: string;
  hpThresholdRatio: number; // phase triggers when bossHp / maxHp <= threshold
  accent: string;
}

export interface BossDef {
  id: BossId;
  order: number;
  name: string;
  title: string;
  location: string;
  description: string;
  isPlaneStage?: boolean;
  maxHp: number;
  rewardCoins: number;
  targetTimeSec: number;
  backdropPalette: {
    skyTop: string;
    skyBottom: string;
    hillFar: string;
    hillNear: string;
    groundTop: string;
    groundBottom: string;
    curtain: string;
  };
  phases: [BossPhaseSpec, BossPhaseSpec, BossPhaseSpec];
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  peashooter: {
    id: 'peashooter',
    name: 'Đạn Đậu Cổ Điển',
    shortTag: 'Cân bằng · Tầm xa',
    description: 'Bắn thẳng tầm xa ổn định với sát thương chuẩn mực. EX bắn cầu năng lượng lớn.',
    cost: 0,
    damage: 14,
    fireInterval: 0.135,
    speed: 980,
    range: 1450,
    color: '#38bdf8',
    coreColor: '#f8fafc',
    exDamage: 95,
  },
  spread: {
    id: 'spread',
    name: 'Chùm Hoa Hồng',
    shortTag: '5 tia · Cận chiến cực mạnh',
    description: 'Bắn quạt 5 tia tầm gần gây sát thương bùng nổ khi áp sát Boss.',
    cost: 40,
    damage: 8.5,
    fireInterval: 0.16,
    speed: 860,
    range: 430,
    color: '#fb7185',
    coreColor: '#fff1f2',
    exDamage: 115,
  },
  chaser: {
    id: 'chaser',
    name: 'Sao Đuổi Tự Động',
    shortTag: 'Tự tìm mục tiêu',
    description: 'Đạn sao xanh tự uốn lượn bám theo Boss để bạn rảnh tay né đòn và Parry.',
    cost: 55,
    damage: 9.2,
    fireInterval: 0.165,
    speed: 680,
    range: 1500,
    color: '#4ade80',
    coreColor: '#ecfdf5',
    exDamage: 88,
  },
  roundabout: {
    id: 'roundabout',
    name: 'Boomerang Vòng Ngược',
    shortTag: 'Quay đầu · Tầm rộng',
    description: 'Phóng đĩa năng lượng bay tới rồi vòng ngược ra sau với sát thương cao.',
    cost: 70,
    damage: 17.5,
    fireInterval: 0.21,
    speed: 840,
    range: 1600,
    color: '#2dd4bf',
    coreColor: '#f0fdfa',
    exDamage: 105,
  },
};

export const CHARMS: Record<CharmId, CharmDef> = {
  none: {
    id: 'none',
    name: 'Không Đeo Bùa',
    shortTag: 'Chuẩn Inkwell',
    description: 'Giữ nguyên 3 tim chuẩn và sát thương gốc để thử thách kỹ năng thuần túy.',
    cost: 0,
    accent: '#94a3b8',
  },
  smoke_bomb: {
    id: 'smoke_bomb',
    name: 'Bom Khói Tàng Hình',
    shortTag: 'Lướt bất tử',
    description: 'Hóa thành làn khói vô hình khi Lướt, xuyên qua đòn đánh và đạn của Boss.',
    cost: 45,
    accent: '#a855f7',
  },
  heart: {
    id: 'heart',
    name: 'Trái Tim Pha Lê',
    shortTag: '+1 Tim tối đa (4 HP)',
    description: 'Tăng thêm 1 điểm sinh lực tối đa khi vào trận (sát thương đạn giảm nhẹ 5%).',
    cost: 50,
    accent: '#ef4444',
  },
  p_sugar: {
    id: 'p_sugar',
    name: 'Kẹo Đường Tự Parry',
    shortTag: 'Chạm đạn hồng tự đỡ',
    description: 'Lần nhảy đầu chạm vào vật thể hồng sẽ tự động Parry giúp dễ tích bài hơn.',
    cost: 60,
    accent: '#ec4899',
  },
};

export const BOSSES: Record<BossId, BossDef> = {
  slime: {
    id: 'slime',
    order: 0,
    name: 'Vua Slime Nhảy',
    title: 'Goopy Le Grande',
    location: 'Rừng Sương Đảo Inkwell',
    description: 'Gã slime xanh tinh quái nảy khắp đồng cỏ, tung cú đấm khổng lồ và hóa bia mộ đá.',
    maxHp: 1150,
    rewardCoins: 45,
    targetTimeSec: 75,
    backdropPalette: {
      skyTop: '#f6e4b8',
      skyBottom: '#f2c98d',
      hillFar: '#a7b87e',
      hillNear: '#748e54',
      groundTop: '#6b8c42',
      groundBottom: '#43582c',
      curtain: '#8f1d22',
    },
    phases: [
      {
        phase: 1,
        name: 'Slime Tinh Quái',
        subtitle: 'Nhảy nảy liên hoàn & bắn giọt hồng',
        hpThresholdRatio: 1,
        accent: '#38bdf8',
      },
      {
        phase: 2,
        name: 'Gã Khổng Lồ Đấm Thép',
        subtitle: 'Phóng to tung găng boxing khổng lồ',
        hpThresholdRatio: 0.66,
        accent: '#f59e0b',
      },
      {
        phase: 3,
        name: 'Bia Mộ Hoàng Gia',
        subtitle: 'Bay lượn trên không và giáng sấm nện đất',
        hpThresholdRatio: 0.33,
        accent: '#64748b',
      },
    ],
  },
  botanic: {
    id: 'botanic',
    order: 1,
    name: 'Bộ Ba Nông Trại',
    title: 'The Root Pack',
    location: 'Vườn Rau Bị Nguyền',
    description: 'Khoai Tây phun bùn đất, Hành Tây khóc mưa nước mắt hồng và Cà Rốt Tâm Linh.',
    maxHp: 1450,
    rewardCoins: 60,
    targetTimeSec: 90,
    backdropPalette: {
      skyTop: '#f4d9a6',
      skyBottom: '#e7a977',
      hillFar: '#b58d67',
      hillNear: '#7a593f',
      groundTop: '#815734',
      groundBottom: '#4d311c',
      curtain: '#7a1920',
    },
    phases: [
      {
        phase: 1,
        name: 'Khoai Tây Lì Lợm',
        subtitle: 'Phun đất đá & sâu hồng có thể Parry',
        hpThresholdRatio: 1,
        accent: '#b45309',
      },
      {
        phase: 2,
        name: 'Hành Tây Mít Ướt',
        subtitle: 'Trút cơn mưa nước mắt từ bầu trời',
        hpThresholdRatio: 0.68,
        accent: '#c084fc',
      },
      {
        phase: 3,
        name: 'Cà Rốt Con Mắt Thứ Ba',
        subtitle: 'Triệu hồi tên lửa cà rốt & tia sóng não',
        hpThresholdRatio: 0.36,
        accent: '#f97316',
      },
    ],
  },
  dice: {
    id: 'dice',
    order: 2,
    name: 'Vua Xúc Xắc Casino',
    title: 'King Dice',
    location: 'Sòng Bạc Địa Ngục',
    description: 'Tên trùm sòng bạc tung đoàn quân bài diễu hành, phỉnh vàng và bàn tay khổng lồ.',
    maxHp: 1750,
    rewardCoins: 85,
    targetTimeSec: 105,
    backdropPalette: {
      skyTop: '#311b3f',
      skyBottom: '#6d2349',
      hillFar: '#4c1d3d',
      hillNear: '#2d1126',
      groundTop: '#7f1d1d',
      groundBottom: '#3f0d12',
      curtain: '#581c87',
    },
    phases: [
      {
        phase: 1,
        name: 'Búng Tay Triệu Hồi',
        subtitle: 'Phóng phỉnh casino & bài hồng Parry',
        hpThresholdRatio: 1,
        accent: '#a855f7',
      },
      {
        phase: 2,
        name: 'Đoàn Quân Lá Bài',
        subtitle: 'Diễu hành hàng bài xen kẽ tim hồng để nhảy né',
        hpThresholdRatio: 0.67,
        accent: '#ec4899',
      },
      {
        phase: 3,
        name: 'Bàn Tay Phán Quyết',
        subtitle: 'Giáng bàn tay trắng khổng lồ cùng cơn lốc bài',
        hpThresholdRatio: 0.34,
        accent: '#eab308',
      },
    ],
  },
  mermaid: {
    id: 'mermaid',
    order: 3,
    name: 'Nàng Tiên Cá Cala Maria',
    title: 'Cala Maria · High Seas Hi-Jinx!',
    location: 'Vịnh Hải Tặc Đảo Inkwell 3',
    description:
      'Màn không chiến đại dương: Cá Nóc, Rùa Mìn, Cá Ngựa phun nước, Lươn Điện và Đầu Medusa Hóa Đá trong hang san hô!',
    isPlaneStage: true,
    maxHp: 1950,
    rewardCoins: 110,
    targetTimeSec: 115,
    backdropPalette: {
      skyTop: '#f6cf92',
      skyBottom: '#e57b65',
      hillFar: '#3d7c8a',
      hillNear: '#215367',
      groundTop: '#0f4c5c',
      groundBottom: '#082732',
      curtain: '#7a1920',
    },
    phases: [
      {
        phase: 1,
        name: 'Mỹ Nhân Ngư Đại Dương',
        subtitle: 'Cá Nóc hồng Parry, Rùa thả mìn & Cá Ngựa phun vòi rồng',
        hpThresholdRatio: 1,
        accent: '#38bdf8',
      },
      {
        phase: 2,
        name: 'Nữ Thần Lươn Điện',
        subtitle: 'Lươn điện phóng cầu sét & Ánh Nhìn Hóa Đá (bấm phím để thoát!)',
        hpThresholdRatio: 0.68,
        accent: '#2dd4bf',
      },
      {
        phase: 3,
        name: 'Đầu Medusa Hang San Hô',
        subtitle: 'Lách khe nhũ đá trong hang ngầm & né tia Hóa Đá',
        hpThresholdRatio: 0.34,
        accent: '#a855f7',
      },
    ],
  },
};

export const BOSS_ORDER: BossId[] = ['slime', 'botanic', 'dice', 'mermaid'];
export const WEAPON_ORDER: WeaponId[] = ['peashooter', 'spread', 'chaser', 'roundabout'];
export const CHARM_ORDER: CharmId[] = ['none', 'smoke_bomb', 'heart', 'p_sugar'];
