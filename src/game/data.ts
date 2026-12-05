export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'limited';

export type UnitRole = 'tank' | 'dps' | 'healer' | 'buffer' | 'debuffer';

export type DifficultyId = 'normal' | 'hard' | 'nightmare' | 'hell';

export type FactionId =
  | 'chiikawa'
  | 'guardian'
  | 'ocean'
  | 'forest'
  | 'shadow_arcane'
  | 'celestial';

export interface FactionDef {
  id: FactionId;
  name: string;
  tagline: string;
  lore: string;
  accentColor: string;
  bgColor: string;
  borderColor: string;
  tier2Label: string;
  tier3Label: string;
  petIds: string[];
}

export const FACTIONS: FactionDef[] = [
  {
    id: 'guardian',
    name: 'Hộ Vệ Thiết Giáp',
    tagline: 'Lá chắn bất khả xâm phạm của tiền tuyến',
    lore: 'Tập hợp những chiến binh trung thành và kiên cố nhất thành cổ, luôn đứng mũi chịu sào bảo vệ cả biệt đội trước mọi cơn bão quái vật.',
    accentColor: '#fbbf24',
    bgColor: '#36260d',
    borderColor: '#f59e0b',
    tier2Label: '2+ Thú: +12% HP & +5 Giáp',
    tier3Label: '3+ Thú: +24% HP & +10 Giáp',
    petIds: ['shiba', 'turtle', 'puffer', 'kungfu_panda'],
  },
  {
    id: 'forest',
    name: 'Rừng Xanh Hoa Nở',
    tagline: 'Khúc ca thiên nhiên & suối nguồn cam quýt',
    lore: 'Những cư dân vui vẻ từ Đồng Cỏ Bình Minh và Thác Cam Quýt. Nhịp điệu sôi nổi của họ giúp toàn đội đánh nhanh và hồi phục liên tục.',
    accentColor: '#4ade80',
    bgColor: '#103320',
    borderColor: '#22c55e',
    tier2Label: '2+ Thú: +12% Tốc Đánh & +8% Hồi Đợt',
    tier3Label: '3+ Thú: +24% Tốc Đánh & +16% Hồi Đợt',
    petIds: ['bunny', 'froggy', 'duck', 'capybara'],
  },
  {
    id: 'ocean',
    name: 'Hải Tộc Biển Sâu',
    tagline: 'Chủ nhân Thủy Cung San Hô & Băng Giá',
    lore: 'Từ dòng nước may mắn của Cá Chép Hoàng Kim đến băng tuyết Bắc Cực, Hải Tộc khuếch đại uy lực tuyệt chiêu và đòn chí mạng cực mạnh.',
    accentColor: '#38bdf8',
    bgColor: '#0e2d44',
    borderColor: '#0ea5e9',
    tier2Label: '2+ Thú: +12% Chiêu & +10% Chí Mạng',
    tier3Label: '3+ Thú: +25% Chiêu & +18% Chí Mạng',
    petIds: ['koi', 'octopus', 'king_crab', 'penguin'],
  },
  {
    id: 'shadow_arcane',
    name: 'Học Viện Phép & Ninja',
    tagline: 'Phép thuật, nhẫn thuật & tài lộc đêm trăng',
    lore: 'Dưới ánh đèn lồng tím huyền ảo, những nhà giả kim, ninja bóng đêm và Mèo Thần Tài phối hợp tung đòn dứt điểm chớp nhoáng.',
    accentColor: '#c084fc',
    bgColor: '#29173e',
    borderColor: '#a855f7',
    tier2Label: '2+ Thú: +12% ATK & -10% Hồi Chiêu',
    tier3Label: '3+ Thú: +24% ATK & -18% Hồi Chiêu',
    petIds: ['cat', 'redpanda', 'fox', 'hamster', 'maneki'],
  },
  {
    id: 'chiikawa',
    name: 'Hội Tinh Tú Chiikawa',
    tagline: 'Bộ ba đáng yêu mang phép màu ánh sao',
    lore: 'Nhỏ bé nhưng không bao giờ bỏ cuộc! Khi Chiikawa, Hachiware và Usagi đứng cạnh nhau, tình bạn tỏa sáng bùng nổ sức mạnh lẫn Tiền Vàng.',
    accentColor: '#f472b6',
    bgColor: '#3b1530',
    borderColor: '#ec4899',
    tier2Label: '2 Thú: +15% HP/ATK & +10% Vàng',
    tier3Label: '3 Thú: +30% HP/ATK & +25% Vàng',
    petIds: ['chiikawa', 'hachiware', 'usagi'],
  },
  {
    id: 'celestial',
    name: 'Thần Thú Tinh Tú',
    tagline: 'Uy nghiêm thượng giới từ Đền Mây Cổ Đại',
    lore: 'Cặp thần thú tối thượng nắm giữ Cửu Vĩ Thiên Hỏa và Mưa Sao Băng Tinh Tú. Chỉ cần một thần thú xuất trận đã xoay chuyển càn khôn.',
    accentColor: '#2dd4bf',
    bgColor: '#0f2d36',
    borderColor: '#14b8a6',
    tier2Label: '1+ Thần Thú: +8% ATK & +8% Chiêu',
    tier3Label: '2 Thần Thú: +22% ATK/HP & +20% Chiêu',
    petIds: ['kitsune', 'celestial_dragon'],
  },
];

export function getFactionDef(id?: string): FactionDef {
  return FACTIONS.find((f) => f.id === id) ?? FACTIONS[0];
}

export interface DifficultyDef {
  id: DifficultyId;
  name: string;
  badgeColor: string;
  borderColor: string;
  bgColor: string;
  enemyHpMult: number;
  enemyAtkMult: number;
  enemySpdMult: number;
  rewardGoldMult: number;
  description: string;
}

export const DIFFICULTIES: DifficultyDef[] = [
  {
    id: 'normal',
    name: 'Thường',
    badgeColor: '#34d399',
    borderColor: '#10b981',
    bgColor: '#064e3b',
    enemyHpMult: 0.68,
    enemyAtkMult: 0.62,
    enemySpdMult: 0.88,
    rewardGoldMult: 1.0,
    description: 'Thân thiện cho người mới! Quái vừa sức để làm quen đội hình, thẻ bài & phe thú.',
  },
  {
    id: 'hard',
    name: 'Khó',
    badgeColor: '#38bdf8',
    borderColor: '#0ea5e9',
    bgColor: '#0c4a6e',
    enemyHpMult: 1.55,
    enemyAtkMult: 1.38,
    enemySpdMult: 1.12,
    rewardGoldMult: 1.35,
    description: 'Quái & Boss trâu hơn +55%, đánh rát hơn! Thưởng +35% Vàng.',
  },
  {
    id: 'nightmare',
    name: 'Ác Mộng',
    badgeColor: '#c084fc',
    borderColor: '#a855f7',
    bgColor: '#3b0764',
    enemyHpMult: 2.35,
    enemyAtkMult: 1.85,
    enemySpdMult: 1.25,
    rewardGoldMult: 1.8,
    description: 'Thử thách khắc nghiệt cho đội hình mạnh! Thưởng +80% Vàng.',
  },
  {
    id: 'hell',
    name: 'Địa Ngục',
    badgeColor: '#fb7185',
    borderColor: '#f43f5e',
    bgColor: '#4c0519',
    enemyHpMult: 3.5,
    enemyAtkMult: 2.5,
    enemySpdMult: 1.38,
    rewardGoldMult: 2.5,
    description: 'Boss siêu cuồng nộ! Chỉ dành cho đội quân huyền thoại. Thưởng 2.5x Vàng.',
  },
];

export function getDifficultyDef(id?: string): DifficultyDef {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[0];
}

export type SkillKind =
  | 'shield_team'
  | 'arrow_rain'
  | 'heal_team'
  | 'buff_team'
  | 'debuff_enemies'
  | 'stun_slam'
  | 'meteor_aoe'
  | 'crit_dash'
  | 'cdr_forge'
  | 'citrus_miracle'
  | 'koi_wave'
  | 'puffer_thorns'
  | 'octopus_ink'
  | 'crab_crush'
  | 'penguin_blizzard'
  | 'maneki_fortune'
  | 'panda_taiji'
  | 'kitsune_nineflame'
  | 'celestial_starfall'
  | 'chiikawa_song'
  | 'hachiware_spear'
  | 'usagi_chaos';

export interface AnimalDef {
  id: string;
  name: string;
  title: string;
  factionId: FactionId;
  rarity: Rarity;
  role: UnitRole;
  roleLabel: string;
  shopPrice: number;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  attackSpeed: number; // attacks per second
  range: number; // pixel distance (melee ~70, ranged ~260)
  moveSpeed: number;
  critChance: number;
  skillName: string;
  skillDesc: string;
  skillCooldown: number; // seconds
  skillKind: SkillKind;
  accentColor: string;
  quote: string;
  unlockHint?: string;
}

export interface MonsterDef {
  id: string;
  name: string;
  behavior: 'chaser' | 'rusher' | 'ranged' | 'bruiser' | 'boss';
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  attackSpeed: number;
  range: number;
  moveSpeed: number;
  goldDrop: number;
  sizeScale: number;
  accentColor: string;
}

export type CardCategory = 'attack' | 'defense' | 'skill' | 'economy';

export interface PowerCardDef {
  id: string;
  name: string;
  rarity: Rarity;
  category: CardCategory;
  description: string;
  effectType:
    | 'atk_pct'
    | 'hp_pct'
    | 'def_flat'
    | 'spd_pct'
    | 'crit_pct'
    | 'cdr_pct'
    | 'skill_power_pct'
    | 'lifesteal_pct'
    | 'wave_heal_pct'
    | 'gold_pct'
    | 'shield_start'
    | 'thorns_pct'
    | 'poison_hit'
    | 'slow_hit'
    | 'boss_slayer'
    | 'lucky_crit_gold'
    | 'revive_once'
    | 'chain_spark';
  value: number;
  iconKind: string;
  starter?: boolean;
  unlockStageId?: number;
}

export interface StoryLine {
  speakerId: string;
  speakerName: string;
  text: string;
}

export type BiomeTheme = 'meadow' | 'forest' | 'snow' | 'ocean' | 'volcano' | 'citadel' | 'sky' | 'abyss';

export interface StageWaveDef {
  enemies: Array<{ monsterId: string; count: number }>;
  isBossWave?: boolean;
}

export interface StageDef {
  id: number;
  name: string;
  subtitle: string;
  biome: BiomeTheme;
  recommendedPower: number;
  rewardGold: number;
  firstClearBonusGold: number;
  unlockAnimalId?: string;
  unlockCardId?: string;
  storyIntro: StoryLine[];
  storyOutro: StoryLine[];
  waves: StageWaveDef[];
  description: string;
}

export const RARITY_CONFIG: Record<
  Rarity,
  { label: string; color: string; bg: string; border: string; weight: number; shardBonus: number }
> = {
  common: {
    label: 'Thường',
    color: '#cbd5e1',
    bg: '#263042',
    border: '#64748b',
    weight: 58,
    shardBonus: 1,
  },
  rare: {
    label: 'Hiếm',
    color: '#38bdf8',
    bg: '#16314a',
    border: '#0ea5e9',
    weight: 28,
    shardBonus: 2,
  },
  epic: {
    label: 'Sử Thi',
    color: '#c084fc',
    bg: '#321c4a',
    border: '#a855f7',
    weight: 11,
    shardBonus: 3,
  },
  legendary: {
    label: 'Huyền Thoại',
    color: '#fbbf24',
    bg: '#422c10',
    border: '#f59e0b',
    weight: 3,
    shardBonus: 5,
  },
  limited: {
    label: 'Giới Hạn',
    color: '#2dd4bf',
    bg: '#112a38',
    border: '#2dd4bf',
    weight: 0,
    shardBonus: 8,
  },
};

export const ANIMALS: AnimalDef[] = [
  {
    id: 'shiba',
    name: 'Cún Shiba Kiếm Sĩ',
    title: 'Đội Trưởng Trung Thành',
    factionId: 'guardian',
    rarity: 'common',
    role: 'tank',
    roleLabel: 'Đỡ Đòn · Tạo Khiên',
    shopPrice: 120,
    baseHp: 340,
    baseAtk: 24,
    baseDef: 14,
    attackSpeed: 1.05,
    range: 72,
    moveSpeed: 96,
    critChance: 0.1,
    skillName: 'Khiên Xương Vàng',
    skillDesc: 'Tạo lá chắn 28% Máu tối đa cho toàn đội & tăng 25% Giáp trong 5s.',
    skillCooldown: 9,
    skillKind: 'shield_team',
    accentColor: '#f59e0b',
    quote: 'Gâu! Đừng hòng đụng vào đồng đội của ta!',
  },
  {
    id: 'bunny',
    name: 'Thỏ Bông Cung Thủ',
    title: 'Xạ Thủ Cà Rốt',
    factionId: 'forest',
    rarity: 'common',
    role: 'dps',
    roleLabel: 'Xạ Thủ · Làm Chậm',
    shopPrice: 120,
    baseHp: 185,
    baseAtk: 30,
    baseDef: 5,
    attackSpeed: 1.35,
    range: 270,
    moveSpeed: 108,
    critChance: 0.16,
    skillName: 'Mưa Cà Rốt',
    skillDesc: 'Bắn loạt tên cà rốt gây 220% ATK sát thương diện rộng & làm chậm quái 35%.',
    skillCooldown: 7.5,
    skillKind: 'arrow_rain',
    accentColor: '#fb923c',
    quote: 'Cà rốt giòn tan nhưng tên của tớ thì đau lắm đấy!',
  },
  {
    id: 'froggy',
    name: 'Ếch Xanh Dược Sư',
    title: 'Thầy Thuốc Đầm Lầy',
    factionId: 'forest',
    rarity: 'common',
    role: 'healer',
    roleLabel: 'Hồi Máu · Giải Độc',
    shopPrice: 140,
    baseHp: 215,
    baseAtk: 21,
    baseDef: 7,
    attackSpeed: 1.0,
    range: 245,
    moveSpeed: 92,
    critChance: 0.08,
    skillName: 'Mưa Bóng Nước',
    skillDesc: 'Hồi phục tức thì 135% ATK + 18% Máu tối đa cho toàn đội hình.',
    skillCooldown: 8.5,
    skillKind: 'heal_team',
    accentColor: '#34d399',
    quote: 'Ọp ẹp! Uống một ngụm nước mát là khỏe ngay!',
  },
  {
    id: 'duck',
    name: 'Vịt Vàng Nhạc Công',
    title: 'Nghệ Sĩ Đồng Xanh',
    factionId: 'forest',
    rarity: 'rare',
    role: 'buffer',
    roleLabel: 'Hỗ Trợ · Buff Công & Tốc',
    shopPrice: 220,
    baseHp: 225,
    baseAtk: 24,
    baseDef: 8,
    attackSpeed: 1.15,
    range: 250,
    moveSpeed: 98,
    critChance: 0.12,
    skillName: 'Khúc Nhạc Hăng Say',
    skillDesc: 'Tăng +35% Tấn Công và +35% Tốc Đánh cho toàn đồng đội trong 6s.',
    skillCooldown: 10,
    skillKind: 'buff_team',
    accentColor: '#facc15',
    quote: 'Quạc quạc! Nghe tiếng kèn đồng mà xung phong nhé!',
  },
  {
    id: 'cat',
    name: 'Mèo Mướp Độc Dược',
    title: 'Nhà Giả Kim Nghịch Ngợm',
    factionId: 'shadow_arcane',
    rarity: 'rare',
    role: 'debuffer',
    roleLabel: 'Gây Hại · Giảm Giáp Quái',
    shopPrice: 240,
    baseHp: 210,
    baseAtk: 28,
    baseDef: 7,
    attackSpeed: 1.15,
    range: 255,
    moveSpeed: 105,
    critChance: 0.14,
    skillName: 'Bình Thuốc Bỏng Rát',
    skillDesc: 'Gây độc theo thời gian, giảm 35% Giáp & 25% Sát thương toàn bộ quái 5.5s.',
    skillCooldown: 9.5,
    skillKind: 'debuff_enemies',
    accentColor: '#a855f7',
    quote: 'Meo~ Thuốc mới pha chế, quái vật nếm thử xem!',
  },
  {
    id: 'turtle',
    name: 'Rùa Đá Hộ Vệ',
    title: 'Pháo Đài Di Động',
    factionId: 'guardian',
    rarity: 'rare',
    role: 'tank',
    roleLabel: 'Đỡ Đòn · Làm Choáng',
    shopPrice: 250,
    baseHp: 440,
    baseAtk: 22,
    baseDef: 22,
    attackSpeed: 0.85,
    range: 68,
    moveSpeed: 74,
    critChance: 0.06,
    skillName: 'Mai Rùa Chấn Động',
    skillDesc: 'Dậm đất gây 180% ATK, làm choáng quái 2.2s & tự hồi 28% Máu.',
    skillCooldown: 10.5,
    skillKind: 'stun_slam',
    accentColor: '#38bdf8',
    quote: 'Chậm mà chắc, không cơn bão nào lay nổi mai ta!',
  },
  {
    id: 'redpanda',
    name: 'Gấu Trúc Đỏ Pháp Sư',
    title: 'Bậc Thầy Hỏa Thuật',
    factionId: 'shadow_arcane',
    rarity: 'epic',
    role: 'dps',
    roleLabel: 'Pháp Sư · Sát Thương Rộng',
    shopPrice: 360,
    baseHp: 230,
    baseAtk: 42,
    baseDef: 7,
    attackSpeed: 0.95,
    range: 280,
    moveSpeed: 96,
    critChance: 0.18,
    skillName: 'Thiên Thạch Lá Phong',
    skillDesc: 'Triệu hồi 3 cầu lửa lớn giáng xuống đội hình quái gây 310% ATK sát thương.',
    skillCooldown: 10,
    skillKind: 'meteor_aoe',
    accentColor: '#ef4444',
    quote: 'Ngọn lửa mùa thu sẽ quét sạch bóng tối!',
  },
  {
    id: 'fox',
    name: 'Cáo Bạc Ninja',
    title: 'Bóng Ma Thôn Lá',
    factionId: 'shadow_arcane',
    rarity: 'epic',
    role: 'dps',
    roleLabel: 'Sát Thủ · Chí Mạng',
    shopPrice: 380,
    baseHp: 260,
    baseAtk: 39,
    baseDef: 9,
    attackSpeed: 1.5,
    range: 84,
    moveSpeed: 132,
    critChance: 0.3,
    skillName: 'Ảnh Phân Thân',
    skillDesc: 'Chém 4 nhát chớp nhoáng vào kẻ địch mạnh nhất (340% ATK) & +40% Chí mạng.',
    skillCooldown: 8.5,
    skillKind: 'crit_dash',
    accentColor: '#e2e8f0',
    quote: 'Xoẹt! Chưa kịp chớp mắt đã xong trận rồi.',
  },
  {
    id: 'hamster',
    name: 'Hamster Thợ Rèn',
    title: 'Kỹ Sư Hạt Dẻ',
    factionId: 'shadow_arcane',
    rarity: 'epic',
    role: 'buffer',
    roleLabel: 'Hỗ Trợ · Giảm Hồi Chiêu',
    shopPrice: 380,
    baseHp: 255,
    baseAtk: 28,
    baseDef: 11,
    attackSpeed: 1.1,
    range: 220,
    moveSpeed: 98,
    critChance: 0.14,
    skillName: 'Rèn Vàng Siêu Tốc',
    skillDesc: 'Giảm ngay 45% hồi chiêu hiện tại cho đồng đội & tăng +25% Công trong 5s.',
    skillCooldown: 11,
    skillKind: 'cdr_forge',
    accentColor: '#f59e0b',
    quote: 'Cộp cộp! Trang bị sáng bóng, chiêu thức sẵn sàng!',
  },
  {
    id: 'capybara',
    name: 'Capybara Hiền Triết',
    title: 'Thần Thú Cam Quýt',
    factionId: 'forest',
    rarity: 'legendary',
    role: 'healer',
    roleLabel: 'Huyền Thoại · Hồi & Buff Toàn Diện',
    shopPrice: 600,
    baseHp: 390,
    baseAtk: 34,
    baseDef: 15,
    attackSpeed: 1.15,
    range: 255,
    moveSpeed: 90,
    critChance: 0.18,
    skillName: 'Suối Nguồn Cam Quýt',
    skillDesc: 'Hồi 26% Máu + tạo Khiên 22% cho cả đội, buff +35% Công & làm chậm quái 35%!',
    skillCooldown: 11,
    skillKind: 'citrus_miracle',
    accentColor: '#fbbf24',
    quote: 'Thư giãn đi nào... mọi thử thách rồi cũng qua êm đẹp.',
  },
  {
    id: 'koi',
    name: 'Cá Chép Hoàng Kim',
    title: 'Thần Ngư May Mắn',
    factionId: 'ocean',
    rarity: 'rare',
    role: 'healer',
    roleLabel: 'Hồi Máu · Sóng Nước',
    shopPrice: 230,
    baseHp: 245,
    baseAtk: 26,
    baseDef: 9,
    attackSpeed: 1.15,
    range: 245,
    moveSpeed: 98,
    critChance: 0.14,
    skillName: 'Sóng Nước Hoàng Kim',
    skillDesc: 'Phóng sóng nước gây 140% ATK lên quái, hồi 22% Máu & +25% Tốc Đánh toàn đội 5s.',
    skillCooldown: 8.5,
    skillKind: 'koi_wave',
    accentColor: '#fb923c',
    quote: 'Vẫy đuôi một cái là may mắn gõ cửa cả đàn!',
  },
  {
    id: 'puffer',
    name: 'Cá Nóc Gai Tròn',
    title: 'Quả Cầu Biển Khơi',
    factionId: 'guardian',
    rarity: 'rare',
    role: 'tank',
    roleLabel: 'Đỡ Đòn · Phản Gai',
    shopPrice: 245,
    baseHp: 410,
    baseAtk: 25,
    baseDef: 19,
    attackSpeed: 0.95,
    range: 74,
    moveSpeed: 84,
    critChance: 0.1,
    skillName: 'Phồng Gai Bộc Phát',
    skillDesc: 'Bơm khiên 30% Máu cho toàn đội, bắn gai gây 175% ATK & đẩy lùi lũ quái!',
    skillCooldown: 9.5,
    skillKind: 'puffer_thorns',
    accentColor: '#fde047',
    quote: 'Chọc ta giận là phồng to gấp ba lần đấy nhé!',
  },
  {
    id: 'octopus',
    name: 'Bạch Tuộc Mực Tím',
    title: 'Ảo Thuật Gia Biển Sâu',
    factionId: 'ocean',
    rarity: 'epic',
    role: 'debuffer',
    roleLabel: 'Khống Chế · Phá Giáp',
    shopPrice: 370,
    baseHp: 250,
    baseAtk: 34,
    baseDef: 9,
    attackSpeed: 1.2,
    range: 260,
    moveSpeed: 102,
    critChance: 0.16,
    skillName: 'Mực Tím Mù Mịt',
    skillDesc: 'Phun mực gây 190% ATK, giảm 40% Giáp, 30% Tốc đánh & Sát thương quái 5.5s.',
    skillCooldown: 9.5,
    skillKind: 'octopus_ink',
    accentColor: '#c084fc',
    quote: 'Tám xúc tu cùng lúc, quái vật chạy đằng trời!',
  },
  {
    id: 'king_crab',
    name: 'Cua Hoàng Đế',
    title: 'Chiến Thần Càng Vàng',
    factionId: 'ocean',
    rarity: 'epic',
    role: 'dps',
    roleLabel: 'Đấu Sĩ · Xuyên Giáp',
    shopPrice: 390,
    baseHp: 330,
    baseAtk: 41,
    baseDef: 16,
    attackSpeed: 1.1,
    range: 82,
    moveSpeed: 94,
    critChance: 0.24,
    skillName: 'Càng Kẹp Sấm Sét',
    skillDesc: 'Kẹp nghiền nát kẻ địch mạnh nhất (330% ATK xuyên giáp) & chấn động 140% ATK xung quanh!',
    skillCooldown: 8.5,
    skillKind: 'crab_crush',
    accentColor: '#f43f5e',
    quote: 'Càng vàng đã kẹp là không bao giờ nhả!',
  },
  {
    id: 'penguin',
    name: 'Chim Cánh Cụt Băng',
    title: 'Kỵ Sĩ Trượt Tuyết',
    factionId: 'ocean',
    rarity: 'rare',
    role: 'debuffer',
    roleLabel: 'Khống Chế · Đóng Băng',
    shopPrice: 260,
    baseHp: 280,
    baseAtk: 31,
    baseDef: 12,
    attackSpeed: 1.15,
    range: 240,
    moveSpeed: 96,
    critChance: 0.14,
    skillName: 'Trượt Băng Tuyết Lở',
    skillDesc: 'Gây 185% ATK sát thương băng diện rộng & làm chậm toàn bộ quái 45% trong 5s.',
    skillCooldown: 9,
    skillKind: 'penguin_blizzard',
    accentColor: '#7dd3fc',
    quote: 'Ú òa! Lạnh đến mức quái vật cũng đứng hình luôn!',
    unlockHint: 'Vượt Màn 7 / Gacha / Cửa Hàng',
  },
  {
    id: 'maneki',
    name: 'Mèo Thần Tài Vàng',
    title: 'Linh Vật Chiêu Tài',
    factionId: 'shadow_arcane',
    rarity: 'epic',
    role: 'buffer',
    roleLabel: 'Hỗ Trợ · Buff Chí Mạng & Vàng',
    shopPrice: 410,
    baseHp: 290,
    baseAtk: 33,
    baseDef: 11,
    attackSpeed: 1.2,
    range: 250,
    moveSpeed: 104,
    critChance: 0.2,
    skillName: 'Vẫy Tay Chiêu Tài',
    skillDesc: 'Tăng +35% Công & +25% Chí Mạng cả đội 6s, đồng thời rơi ngay +12 Vàng thưởng!',
    skillCooldown: 10,
    skillKind: 'maneki_fortune',
    accentColor: '#fbbf24',
    quote: 'Meow~ Vẫy tay một cái là vàng rơi đầy túi!',
    unlockHint: 'Vượt Màn 8 / Gacha / Cửa Hàng',
  },
  {
    id: 'kungfu_panda',
    name: 'Gấu Trúc Kungfu',
    title: 'Đại Sư Thái Cực',
    factionId: 'guardian',
    rarity: 'epic',
    role: 'tank',
    roleLabel: 'Đỡ Đòn · Thái Cực Choáng',
    shopPrice: 420,
    baseHp: 495,
    baseAtk: 36,
    baseDef: 24,
    attackSpeed: 1.0,
    range: 78,
    moveSpeed: 88,
    critChance: 0.15,
    skillName: 'Thái Cực Chấn Thiên',
    skillDesc: 'Bơm Khiên 28% Máu toàn đội, gây 220% ATK & làm choáng lũ quái 2.4s!',
    skillCooldown: 10,
    skillKind: 'panda_taiji',
    accentColor: '#f8fafc',
    quote: 'Bánh bao nóng hổi xong rồi ăn một chưởng Thái Cực nào!',
    unlockHint: 'Vượt Màn 9 / Gacha / Cửa Hàng',
  },
  {
    id: 'kitsune',
    name: 'Hồ Ly Chín Đuôi',
    title: 'Thần Thú Hỏa Linh',
    factionId: 'celestial',
    rarity: 'legendary',
    role: 'dps',
    roleLabel: 'Huyền Thoại · Sát Thương Đốt Cháy',
    shopPrice: 680,
    baseHp: 350,
    baseAtk: 49,
    baseDef: 13,
    attackSpeed: 1.35,
    range: 270,
    moveSpeed: 114,
    critChance: 0.28,
    skillName: 'Cửu Vĩ Thiên Hỏa',
    skillDesc: 'Phóng 9 hồ hỏa gây 360% ATK xuyên 40% Giáp, thiêu đốt quái & tự hồi 25% Máu!',
    skillCooldown: 9.5,
    skillKind: 'kitsune_nineflame',
    accentColor: '#fb7185',
    quote: 'Chín ngọn lửa thiêng sẽ thiêu rụi mọi bóng tối!',
    unlockHint: 'Vượt Màn 10 / Gacha / Cửa Hàng',
  },
  {
    id: 'celestial_dragon',
    name: 'Thần Long Tinh Tú',
    title: 'Báu Vật Giới Hạn 0.01%',
    factionId: 'celestial',
    rarity: 'limited',
    role: 'dps',
    roleLabel: 'Giới Hạn · Hủy Diệt Toàn Diện',
    shopPrice: 0,
    baseHp: 560,
    baseAtk: 64,
    baseDef: 22,
    attackSpeed: 1.45,
    range: 285,
    moveSpeed: 120,
    critChance: 0.35,
    skillName: 'Mưa Sao Băng Tinh Tú',
    skillDesc: 'Gây 420% ATK toàn màn hình, làm choáng 2.5s, hồi 28% Máu & tạo Khiên 25% cả đội!',
    skillCooldown: 9,
    skillKind: 'celestial_starfall',
    accentColor: '#2dd4bf',
    quote: 'Chỉ 0,01% kỳ tích mới triệu hồi được ánh sáng tinh tú của ta!',
    unlockHint: 'ĐỘC QUYỀN Sự Kiện Giới Hạn 0,01%',
  },
  {
    id: 'chiikawa',
    name: 'Chiikawa Bé Nhỏ',
    title: 'Chiikawa Limited · Ngôi Sao Nhỏ',
    factionId: 'chiikawa',
    rarity: 'limited',
    role: 'healer',
    roleLabel: 'Chiikawa · Hồi Máu & Khiên',
    shopPrice: 0,
    baseHp: 390,
    baseAtk: 36,
    baseDef: 15,
    attackSpeed: 1.25,
    range: 245,
    moveSpeed: 98,
    critChance: 0.2,
    skillName: 'Khúc Hát Dễ Thương',
    skillDesc: 'Hồi 30% Máu + Khiên 25% cả đội, tăng +30% Công & Giáp trong 6s!',
    skillCooldown: 9.5,
    skillKind: 'chiikawa_song',
    accentColor: '#f9a8d4',
    quote: 'N-na... na-na! Cùng cố gắng nhé!',
    unlockHint: 'ĐỘC QUYỀN Sự Kiện Chiikawa Limited',
  },
  {
    id: 'hachiware',
    name: 'Hachiware Tai Xanh',
    title: 'Chiikawa Limited · Chiến Hữu',
    factionId: 'chiikawa',
    rarity: 'limited',
    role: 'tank',
    roleLabel: 'Chiikawa · Đỡ Đòn & Choáng',
    shopPrice: 0,
    baseHp: 520,
    baseAtk: 42,
    baseDef: 24,
    attackSpeed: 1.15,
    range: 92,
    moveSpeed: 94,
    critChance: 0.22,
    skillName: 'Thương Sasumata',
    skillDesc: 'Quét thương gây 290% ATK diện rộng, làm choáng 2.3s & tạo Khiên 26% toàn đội!',
    skillCooldown: 9.5,
    skillKind: 'hachiware_spear',
    accentColor: '#38bdf8',
    quote: 'Kiểu gì rồi cũng ổn thôi mà! Đỡ đòn này nhé!',
    unlockHint: 'ĐỘC QUYỀN Sự Kiện Chiikawa Limited',
  },
  {
    id: 'usagi',
    name: 'Usagi Năng Động',
    title: 'Chiikawa Limited · Siêu Quậy',
    factionId: 'chiikawa',
    rarity: 'limited',
    role: 'dps',
    roleLabel: 'Chiikawa · Sát Thủ Pháo Nổ',
    shopPrice: 0,
    baseHp: 370,
    baseAtk: 58,
    baseDef: 14,
    attackSpeed: 1.55,
    range: 265,
    moveSpeed: 124,
    critChance: 0.34,
    skillName: 'Yaha! Pháo Nổ Liên Hoàn',
    skillDesc: 'Gây 390% ATK nổ diện rộng, làm chậm quái 40% & +45% Tốc Đánh + Chí mạng 5s!',
    skillCooldown: 8.5,
    skillKind: 'usagi_chaos',
    accentColor: '#fde047',
    quote: 'Yaha! Uraaa!! (Nổ tung đội hình quái vật!)',
    unlockHint: 'ĐỘC QUYỀN Sự Kiện Chiikawa Limited',
  },
];

export const MONSTERS: MonsterDef[] = [
  {
    id: 'slime',
    name: 'Slime Rừng Xanh',
    behavior: 'chaser',
    baseHp: 105,
    baseAtk: 14,
    baseDef: 2,
    attackSpeed: 0.9,
    range: 56,
    moveSpeed: 68,
    goldDrop: 2,
    sizeScale: 1,
    accentColor: '#4ade80',
  },
  {
    id: 'goblin',
    name: 'Yêu Tinh Tinh Nghịch',
    behavior: 'rusher',
    baseHp: 130,
    baseAtk: 19,
    baseDef: 4,
    attackSpeed: 1.25,
    range: 62,
    moveSpeed: 98,
    goldDrop: 2,
    sizeScale: 1,
    accentColor: '#a3e635',
  },
  {
    id: 'bat',
    name: 'Dơi Đêm Sóng Âm',
    behavior: 'ranged',
    baseHp: 115,
    baseAtk: 20,
    baseDef: 3,
    attackSpeed: 1.05,
    range: 230,
    moveSpeed: 88,
    goldDrop: 3,
    sizeScale: 1,
    accentColor: '#a78bfa',
  },
  {
    id: 'mushroom',
    name: 'Nấm Độc Khổng Lồ',
    behavior: 'bruiser',
    baseHp: 265,
    baseAtk: 26,
    baseDef: 11,
    attackSpeed: 0.75,
    range: 68,
    moveSpeed: 54,
    goldDrop: 4,
    sizeScale: 1.25,
    accentColor: '#c084fc',
  },
  {
    id: 'skeleton',
    name: 'Xương Khô Xạ Thủ',
    behavior: 'ranged',
    baseHp: 155,
    baseAtk: 28,
    baseDef: 6,
    attackSpeed: 1.12,
    range: 265,
    moveSpeed: 72,
    goldDrop: 3,
    sizeScale: 1.05,
    accentColor: '#e2e8f0',
  },
  {
    id: 'crab',
    name: 'Cua Băng Giáp Sắt',
    behavior: 'bruiser',
    baseHp: 325,
    baseAtk: 30,
    baseDef: 18,
    attackSpeed: 0.85,
    range: 66,
    moveSpeed: 62,
    goldDrop: 5,
    sizeScale: 1.22,
    accentColor: '#38bdf8',
  },
  {
    id: 'imp',
    name: 'Tiểu Quỷ Dung Nham',
    behavior: 'ranged',
    baseHp: 195,
    baseAtk: 34,
    baseDef: 7,
    attackSpeed: 1.18,
    range: 250,
    moveSpeed: 85,
    goldDrop: 4,
    sizeScale: 1.05,
    accentColor: '#fb7185',
  },
  {
    id: 'shadow_knight',
    name: 'Kỵ Sĩ Hắc Ám',
    behavior: 'bruiser',
    baseHp: 420,
    baseAtk: 42,
    baseDef: 22,
    attackSpeed: 0.95,
    range: 74,
    moveSpeed: 78,
    goldDrop: 6,
    sizeScale: 1.32,
    accentColor: '#818cf8',
  },
  {
    id: 'slime_king',
    name: 'Vua Slime Đồng Cỏ',
    behavior: 'boss',
    baseHp: 440,
    baseAtk: 24,
    baseDef: 6,
    attackSpeed: 0.85,
    range: 135,
    moveSpeed: 58,
    goldDrop: 12,
    sizeScale: 1.6,
    accentColor: '#4ade80',
  },
  {
    id: 'mushroom_king',
    name: 'Nấm Chúa Đầm Lam',
    behavior: 'boss',
    baseHp: 680,
    baseAtk: 34,
    baseDef: 10,
    attackSpeed: 0.92,
    range: 155,
    moveSpeed: 60,
    goldDrop: 14,
    sizeScale: 1.65,
    accentColor: '#c084fc',
  },
  {
    id: 'dragon_boss',
    name: 'Chúa Tể Quái Vật',
    behavior: 'boss',
    baseHp: 1320,
    baseAtk: 56,
    baseDef: 20,
    attackSpeed: 1.0,
    range: 175,
    moveSpeed: 66,
    goldDrop: 16,
    sizeScale: 1.85,
    accentColor: '#f43f5e',
  },
  {
    id: 'abyss_kraken',
    name: 'Kraken Vực Thẳm',
    behavior: 'boss',
    baseHp: 1850,
    baseAtk: 74,
    baseDef: 26,
    attackSpeed: 1.12,
    range: 210,
    moveSpeed: 62,
    goldDrop: 20,
    sizeScale: 1.9,
    accentColor: '#22d3ee',
  },
  {
    id: 'titan_boss',
    name: 'Thần Hộ Vệ Cổ Đại',
    behavior: 'boss',
    baseHp: 2250,
    baseAtk: 84,
    baseDef: 30,
    attackSpeed: 1.1,
    range: 185,
    moveSpeed: 68,
    goldDrop: 24,
    sizeScale: 1.95,
    accentColor: '#fbbf24',
  },
  {
    id: 'void_emperor',
    name: 'Hoàng Đế Hư Không',
    behavior: 'boss',
    baseHp: 3050,
    baseAtk: 98,
    baseDef: 36,
    attackSpeed: 1.24,
    range: 225,
    moveSpeed: 74,
    goldDrop: 30,
    sizeScale: 2.05,
    accentColor: '#c084fc',
  },
];

export const POWER_CARDS: PowerCardDef[] = [
  {
    id: 'card_sharp_fangs',
    name: 'Nanh Sắc Bén',
    rarity: 'common',
    category: 'attack',
    description: 'Tăng +18% Sát thương tấn công cho toàn bộ đội quân.',
    effectType: 'atk_pct',
    value: 0.18,
    iconKind: 'sword',
    starter: true,
  },
  {
    id: 'card_hearty_stew',
    name: 'Súp Cà Rốt Ấm',
    rarity: 'common',
    category: 'defense',
    description: 'Tăng +22% Máu tối đa và hồi ngay 20% máu hiện tại.',
    effectType: 'hp_pct',
    value: 0.22,
    iconKind: 'heart',
    starter: true,
  },
  {
    id: 'card_oak_shield',
    name: 'Giáp Gỗ Sồi',
    rarity: 'common',
    category: 'defense',
    description: 'Tăng +8 Giáp phòng ngự cho tất cả thú cưng.',
    effectType: 'def_flat',
    value: 8,
    iconKind: 'shield',
    starter: true,
  },
  {
    id: 'card_wind_boots',
    name: 'Ủng Gió Nhanh Nhẹn',
    rarity: 'common',
    category: 'attack',
    description: 'Tăng +18% Tốc độ đánh cho toàn đội.',
    effectType: 'spd_pct',
    value: 0.18,
    iconKind: 'feather',
    starter: true,
  },
  {
    id: 'card_campfire_rest',
    name: 'Lửa Trại Bình Yên',
    rarity: 'common',
    category: 'defense',
    description: 'Hồi phục thêm +18% Máu tối đa sau mỗi đợt quái.',
    effectType: 'wave_heal_pct',
    value: 0.18,
    iconKind: 'flame',
    starter: true,
  },
  {
    id: 'card_lucky_clover',
    name: 'Cỏ Bốn Lá May Mắn',
    rarity: 'rare',
    category: 'attack',
    description: 'Tăng +15% Tỷ lệ chí mạng (gây 1.75x sát thương).',
    effectType: 'crit_pct',
    value: 0.15,
    iconKind: 'clover',
    unlockStageId: 1,
  },
  {
    id: 'card_hourglass',
    name: 'Đồng Hồ Cát Cổ',
    rarity: 'rare',
    category: 'skill',
    description: 'Giảm 18% thời gian hồi tuyệt chiêu cho mọi thú cưng.',
    effectType: 'cdr_pct',
    value: 0.18,
    iconKind: 'clock',
    unlockStageId: 2,
  },
  {
    id: 'card_star_scroll',
    name: 'Cuộn Giấy Phép Thuật',
    rarity: 'rare',
    category: 'skill',
    description: 'Tăng +25% hiệu lực tuyệt chiêu (sát thương, hồi máu, khiên).',
    effectType: 'skill_power_pct',
    value: 0.25,
    iconKind: 'scroll',
    unlockStageId: 3,
  },
  {
    id: 'card_vampire_berry',
    name: 'Quả Mọng Hút Máu',
    rarity: 'rare',
    category: 'defense',
    description: 'Đòn đánh thường hồi lại 12% sát thương gây ra.',
    effectType: 'lifesteal_pct',
    value: 0.12,
    iconKind: 'fang',
    unlockStageId: 4,
  },
  {
    id: 'card_gold_pouch',
    name: 'Túi Tiền Rủng Rỉnh',
    rarity: 'rare',
    category: 'economy',
    description: 'Tăng +35% Tiền Vàng nhặt được trong màn chơi này.',
    effectType: 'gold_pct',
    value: 0.35,
    iconKind: 'coin',
  },
  {
    id: 'card_thorns_bramble',
    name: 'Giáp Gai Rừng Sâu',
    rarity: 'rare',
    category: 'defense',
    description: 'Phản lại 30% sát thương cận chiến vào kẻ tấn công.',
    effectType: 'thorns_pct',
    value: 0.3,
    iconKind: 'thorn',
  },
  {
    id: 'card_crystal_barrier',
    name: 'Kết Giới Pha Lê',
    rarity: 'epic',
    category: 'defense',
    description: 'Mỗi đợt quái mới tự động nhận lá chắn bằng 25% Máu tối đa.',
    effectType: 'shield_start',
    value: 0.25,
    iconKind: 'crystal',
    unlockStageId: 5,
  },
  {
    id: 'card_venom_coat',
    name: 'Độc Tố Rừng Xanh',
    rarity: 'epic',
    category: 'attack',
    description: 'Đòn đánh tẩm độc gây thêm 14 sát thương/giây trong 3s.',
    effectType: 'poison_hit',
    value: 14,
    iconKind: 'potion',
    unlockStageId: 6,
  },
  {
    id: 'card_frost_enchant',
    name: 'Ấn Ký Băng Giá',
    rarity: 'epic',
    category: 'skill',
    description: 'Đòn đánh làm chậm tốc độ di chuyển & đánh của quái đi 22%.',
    effectType: 'slow_hit',
    value: 0.22,
    iconKind: 'snowflake',
    unlockStageId: 7,
  },
  {
    id: 'card_giant_slayer',
    name: 'Kiếm Diệt Trùm',
    rarity: 'epic',
    category: 'attack',
    description: 'Gây thêm +35% sát thương lên Quái Khổng Lồ và Boss cuối màn.',
    effectType: 'boss_slayer',
    value: 0.35,
    iconKind: 'crown',
    unlockStageId: 8,
  },
  {
    id: 'card_treasure_crit',
    name: 'Cú Đánh Rơi Vàng',
    rarity: 'epic',
    category: 'economy',
    description: 'Mỗi đòn chí mạng rơi thêm 4 Tiền Vàng thưởng trực tiếp.',
    effectType: 'lucky_crit_gold',
    value: 4,
    iconKind: 'gem',
  },
  {
    id: 'card_phoenix_feather',
    name: 'Lông Vũ Hồi Sinh',
    rarity: 'legendary',
    category: 'defense',
    description: 'Thú cưng đầu tiên gục ngã sẽ hồi sinh ngay với 60% Máu & 3s bất tử.',
    effectType: 'revive_once',
    value: 1,
    iconKind: 'phoenix',
    unlockStageId: 9,
  },
  {
    id: 'card_thunder_chain',
    name: 'Sấm Sét Liên Hoàn',
    rarity: 'legendary',
    category: 'attack',
    description: 'Mỗi đòn đánh có 35% phóng tia sét lan sang 2 quái gần nhất (45% ATK).',
    effectType: 'chain_spark',
    value: 0.45,
    iconKind: 'lightning',
    unlockStageId: 10,
  },
];

export const STARTER_CARD_IDS: string[] = POWER_CARDS.filter((c) => c.starter).map((c) => c.id);

export const STAGES: StageDef[] = [
  {
    id: 1,
    name: 'Màn 1: Đồng Cỏ Bình Minh',
    subtitle: 'Chương 1 · Khởi Đầu Cuộc Phiêu Lưu',
    biome: 'meadow',
    recommendedPower: 80,
    rewardGold: 35,
    firstClearBonusGold: 85,
    unlockAnimalId: 'froggy',
    unlockCardId: 'card_lucky_clover',
    description: 'Lũ Slime và Yêu Tinh đang kéo vào thung lũng hoa. Hãy tập hợp biệt đội thú cưng đầu tiên!',
    storyIntro: [
      {
        speakerId: 'shiba',
        speakerName: 'Cún Shiba Kiếm Sĩ',
        text: 'Này đồng đội! Đàn Slime từ phía rừng đã tràn vào Đồng Cỏ Bình Minh rồi!',
      },
      {
        speakerId: 'bunny',
        speakerName: 'Thỏ Bông Cung Thủ',
        text: 'Đừng lo! Tớ đã chuẩn bị đầy tên cà rốt, chỉ chờ lệnh bấm tuyệt chiêu [1], [2] và Phép [Q], [E] thôi!',
      },
      {
        speakerId: 'shiba',
        speakerName: 'Cún Shiba Kiếm Sĩ',
        text: 'Giữa mỗi đợt quái hãy chọn Thẻ Bài tăng sức mạnh nhé. Xuất kích nào!',
      },
    ],
    storyOutro: [
      {
        speakerId: 'froggy',
        speakerName: 'Ếch Xanh Dược Sư',
        text: 'Ọp ẹp! Cảm ơn các bạn đã giải cứu đầm cỏ. Cho tớ gia nhập biệt đội nhé!',
      },
    ],
    waves: [
      { enemies: [{ monsterId: 'slime', count: 3 }] },
      { enemies: [{ monsterId: 'slime', count: 3 }, { monsterId: 'goblin', count: 1 }] },
      { enemies: [{ monsterId: 'goblin', count: 3 }, { monsterId: 'bat', count: 2 }] },
      { enemies: [{ monsterId: 'slime', count: 2 }, { monsterId: 'slime_king', count: 1 }], isBossWave: true },
    ],
  },
  {
    id: 2,
    name: 'Màn 2: Rừng Nấm Phát Sáng',
    subtitle: 'Chương 2 · Bí Ẩn Ánh Lam',
    biome: 'forest',
    recommendedPower: 160,
    rewardGold: 50,
    firstClearBonusGold: 110,
    unlockAnimalId: 'duck',
    unlockCardId: 'card_hourglass',
    description: 'Khu rừng nấm huyền ảo bị nhiễm độc. Hãy cẩn thận những con Nấm Độc Khổng Lồ và Dơi Đêm.',
    storyIntro: [
      {
        speakerId: 'froggy',
        speakerName: 'Ếch Xanh Dược Sư',
        text: 'Không khí ở đây nồng nặc bào tử độc. Mọi người nhớ giữ máu bằng chiêu hồi phục của tớ!',
      },
      {
        speakerId: 'bunny',
        speakerName: 'Thỏ Bông Cung Thủ',
        text: 'Nghe đồn sâu trong rừng có một chú Vịt Nhạc Công đang bị bầy Nấm vây hãm đấy!',
      },
    ],
    storyOutro: [
      {
        speakerId: 'duck',
        speakerName: 'Vịt Vàng Nhạc Công',
        text: 'Quạc quạc! Giai điệu của tớ sẽ giúp cả đội đánh nhanh và mạnh hơn gấp bội!',
      },
    ],
    waves: [
      { enemies: [{ monsterId: 'goblin', count: 3 }, { monsterId: 'bat', count: 2 }] },
      { enemies: [{ monsterId: 'mushroom', count: 1 }, { monsterId: 'bat', count: 3 }] },
      { enemies: [{ monsterId: 'mushroom', count: 2 }, { monsterId: 'goblin', count: 3 }, { monsterId: 'skeleton', count: 1 }] },
      { enemies: [{ monsterId: 'mushroom', count: 1 }, { monsterId: 'mushroom_king', count: 1 }], isBossWave: true },
    ],
  },
  {
    id: 3,
    name: 'Màn 3: Đỉnh Núi Băng Giá',
    subtitle: 'Chương 3 · Cơn Bão Tuyết Trắng',
    biome: 'snow',
    recommendedPower: 280,
    rewardGold: 65,
    firstClearBonusGold: 135,
    unlockAnimalId: 'turtle',
    unlockCardId: 'card_star_scroll',
    description: 'Băng tuyết lạnh lẽo cùng Cua Băng Giáp Sắt và Cung Thủ Xương Khô chặn đường lên đỉnh núi.',
    storyIntro: [
      {
        speakerId: 'duck',
        speakerName: 'Vịt Vàng Nhạc Công',
        text: 'Lạnh run cả lông cánh rồi! May mà tiếng kèn vẫn vang đều giữ nhịp cho đội.',
      },
      {
        speakerId: 'shiba',
        speakerName: 'Cún Shiba Kiếm Sĩ',
        text: 'Phía trước là Cua Băng rất trâu bò. Cần dùng chiêu giảm giáp hoặc sát thương phép!',
      },
    ],
    storyOutro: [
      {
        speakerId: 'turtle',
        speakerName: 'Rùa Đá Hộ Vệ',
        text: 'Mai đá của ta không sợ giá rét. Hãy để ta bảo vệ tuyến đầu cho cả nhóm!',
      },
    ],
    waves: [
      { enemies: [{ monsterId: 'crab', count: 2 }, { monsterId: 'skeleton', count: 2 }] },
      { enemies: [{ monsterId: 'bat', count: 3 }, { monsterId: 'crab', count: 2 }, { monsterId: 'skeleton', count: 2 }] },
      { enemies: [{ monsterId: 'crab', count: 2 }, { monsterId: 'mushroom', count: 2 }, { monsterId: 'skeleton', count: 2 }] },
      { enemies: [{ monsterId: 'crab', count: 1 }, { monsterId: 'skeleton', count: 2 }, { monsterId: 'dragon_boss', count: 1 }], isBossWave: true },
    ],
  },
  {
    id: 4,
    name: 'Màn 4: Hẻm Núi Dung Nham',
    subtitle: 'Chương 4 · Lửa Ngục Rực Cháy',
    biome: 'volcano',
    recommendedPower: 520,
    rewardGold: 85,
    firstClearBonusGold: 165,
    unlockAnimalId: 'redpanda',
    unlockCardId: 'card_vampire_berry',
    description: 'Dòng nham thạch sục sôi với bầy Tiểu Quỷ Dung Nham tung cầu lửa liên hồi.',
    storyIntro: [
      {
        speakerId: 'turtle',
        speakerName: 'Rùa Đá Hộ Vệ',
        text: 'Mặt đất nóng rực! Tiểu Quỷ Dung Nham tấn công từ xa rất rát, hãy canh thời điểm bật khiên!',
      },
      {
        speakerId: 'shiba',
        speakerName: 'Cún Shiba Kiếm Sĩ',
        text: 'Nâng cấp thú cưng và quay Gacha thêm đồng đội mạnh trước khi tiến sâu nhé!',
      },
    ],
    storyOutro: [
      {
        speakerId: 'redpanda',
        speakerName: 'Gấu Trúc Đỏ Pháp Sư',
        text: 'Tuyệt vời! Sức mạnh Thiên Thạch Lá Phong của tớ giờ là của các bạn!',
      },
    ],
    waves: [
      { enemies: [{ monsterId: 'imp', count: 4 }, { monsterId: 'goblin', count: 4 }] },
      { enemies: [{ monsterId: 'imp', count: 4 }, { monsterId: 'crab', count: 2 }, { monsterId: 'skeleton', count: 3 }] },
      { enemies: [{ monsterId: 'imp', count: 5 }, { monsterId: 'mushroom', count: 3 }] },
      { enemies: [{ monsterId: 'imp', count: 3 }, { monsterId: 'crab', count: 2 }, { monsterId: 'dragon_boss', count: 1 }], isBossWave: true },
    ],
  },
  {
    id: 5,
    name: 'Màn 5: Thành Cổ Hắc Ám',
    subtitle: 'Chương 5 · Trận Chiến Pháo Đài',
    biome: 'citadel',
    recommendedPower: 720,
    rewardGold: 105,
    firstClearBonusGold: 205,
    unlockAnimalId: 'capybara',
    unlockCardId: 'card_crystal_barrier',
    description: 'Pháo đài bóng đêm nơi Chúa Tể Quái Vật ngự trị. Vận dụng mọi thẻ bài và tuyệt chiêu!',
    storyIntro: [
      {
        speakerId: 'redpanda',
        speakerName: 'Gấu Trúc Đỏ Pháp Sư',
        text: 'Tòa thành hắc ám ngay trước mắt! Chuẩn bị tinh thần đối mặt với Boss cực mạnh!',
      },
      {
        speakerId: 'shiba',
        speakerName: 'Cún Shiba Kiếm Sĩ',
        text: 'Toàn thể biệt đội thú cưng, hãy cho chúng thấy sức mạnh tình bạn và... nhân phẩm Gacha!',
      },
    ],
    storyOutro: [
      {
        speakerId: 'capybara',
        speakerName: 'Capybara Hiền Triết',
        text: 'Ánh sáng đã trở lại thành cổ! Tặng các bạn trái cam quýt bình yên và danh hiệu Huyền Thoại!',
      },
    ],
    waves: [
      { enemies: [{ monsterId: 'skeleton', count: 4 }, { monsterId: 'imp', count: 3 }, { monsterId: 'crab', count: 2 }] },
      { enemies: [{ monsterId: 'mushroom', count: 3 }, { monsterId: 'imp', count: 4 }, { monsterId: 'bat', count: 4 }] },
      { enemies: [{ monsterId: 'crab', count: 3 }, { monsterId: 'imp', count: 4 }, { monsterId: 'shadow_knight', count: 1 }] },
      { enemies: [{ monsterId: 'imp', count: 3 }, { monsterId: 'crab', count: 2 }, { monsterId: 'dragon_boss', count: 1 }], isBossWave: true },
    ],
  },
  {
    id: 6,
    name: 'Màn 6: Thủy Cung San Hô',
    subtitle: 'Chương 6 · Bí Ẩn Đại Dương',
    biome: 'ocean',
    recommendedPower: 920,
    rewardGold: 125,
    firstClearBonusGold: 240,
    unlockAnimalId: 'koi',
    unlockCardId: 'card_venom_coat',
    description: 'Vùng biển san hô lung linh bị Kraken Vực Thẳm chiếm đóng. Hãy giải cứu Thủy Cung!',
    storyIntro: [
      {
        speakerId: 'capybara',
        speakerName: 'Capybara Hiền Triết',
        text: 'Dưới làn nước xanh thẳm này ẩn chứa Thủy Cung San Hô cùng Cá Chép Hoàng Kim!',
      },
      {
        speakerId: 'shiba',
        speakerName: 'Cún Shiba Kiếm Sĩ',
        text: 'Kraken khổng lồ rất hung hãn, hãy để ý cảnh báo đỏ trên sàn đấu nhé!',
      },
    ],
    storyOutro: [
      {
        speakerId: 'koi',
        speakerName: 'Cá Chép Hoàng Kim',
        text: 'Sóng nước may mắn đã thuộc về biệt đội! Đường lên Đảo Mây Thiên Giới đã mở!',
      },
    ],
    waves: [
      { enemies: [{ monsterId: 'crab', count: 3 }, { monsterId: 'bat', count: 4 }] },
      { enemies: [{ monsterId: 'crab', count: 3 }, { monsterId: 'imp', count: 3 }, { monsterId: 'skeleton', count: 4 }] },
      { enemies: [{ monsterId: 'mushroom', count: 3 }, { monsterId: 'crab', count: 3 }, { monsterId: 'shadow_knight', count: 2 }] },
      { enemies: [{ monsterId: 'crab', count: 3 }, { monsterId: 'imp', count: 3 }, { monsterId: 'abyss_kraken', count: 1 }], isBossWave: true },
    ],
  },
  {
    id: 7,
    name: 'Màn 7: Đảo Mây Thiên Giới',
    subtitle: 'Chương 7 · Cung Điện Trên Mây',
    biome: 'sky',
    recommendedPower: 1180,
    rewardGold: 145,
    firstClearBonusGold: 280,
    unlockAnimalId: 'penguin',
    unlockCardId: 'card_frost_enchant',
    description: 'Những tầng mây bồng bềnh bị Kỵ Sĩ Hắc Ám và Thần Hộ Vệ Cổ Đại phong tỏa.',
    storyIntro: [
      {
        speakerId: 'koi',
        speakerName: 'Cá Chép Hoàng Kim',
        text: 'Chúng ta đã vượt thác hóa rồng bay lên Đảo Mây Thiên Giới rồi!',
      },
      {
        speakerId: 'bunny',
        speakerName: 'Thỏ Bông Cung Thủ',
        text: 'Nhìn kìa! Một chú Chim Cánh Cụt Băng đang trượt tuyết né đòn trên mây!',
      },
    ],
    storyOutro: [
      {
        speakerId: 'penguin',
        speakerName: 'Chim Cánh Cụt Băng',
        text: 'Ú òa! Cảm ơn biệt đội! Cho tớ trượt băng đồng hành cùng mọi người nhé!',
      },
    ],
    waves: [
      { enemies: [{ monsterId: 'shadow_knight', count: 2 }, { monsterId: 'bat', count: 4 }, { monsterId: 'skeleton', count: 3 }] },
      { enemies: [{ monsterId: 'crab', count: 3 }, { monsterId: 'imp', count: 4 }, { monsterId: 'shadow_knight', count: 2 }] },
      { enemies: [{ monsterId: 'mushroom', count: 3 }, { monsterId: 'shadow_knight', count: 3 }, { monsterId: 'imp', count: 3 }] },
      { enemies: [{ monsterId: 'shadow_knight', count: 2 }, { monsterId: 'imp', count: 3 }, { monsterId: 'titan_boss', count: 1 }], isBossWave: true },
    ],
  },
  {
    id: 8,
    name: 'Màn 8: Đền Cáo Chiêu Tài',
    subtitle: 'Chương 8 · Khu Rừng Thần Bí',
    biome: 'forest',
    recommendedPower: 1480,
    rewardGold: 170,
    firstClearBonusGold: 325,
    unlockAnimalId: 'maneki',
    unlockCardId: 'card_giant_slayer',
    description: 'Ngôi đền cổ giữa rừng ánh lam nơi Mèo Thần Tài cất giữ kho báu thẻ bài.',
    storyIntro: [
      {
        speakerId: 'penguin',
        speakerName: 'Chim Cánh Cụt Băng',
        text: 'Đền cổ phát sáng đẹp quá, nhưng lũ quái tinh nhuệ đang canh giữ khắp nơi!',
      },
      {
        speakerId: 'fox',
        speakerName: 'Cáo Bạc Ninja',
        text: 'Giữ vững đội hình! Boss ở đây có giáp rất dày và chiêu mưa cầu lửa liên hoàn!',
      },
    ],
    storyOutro: [
      {
        speakerId: 'maneki',
        speakerName: 'Mèo Thần Tài Vàng',
        text: 'Meow~ Biệt đội thật bản lĩnh! Tài lộc và may mắn xin gửi hết cho các bạn!',
      },
    ],
    waves: [
      { enemies: [{ monsterId: 'shadow_knight', count: 3 }, { monsterId: 'imp', count: 4 }] },
      { enemies: [{ monsterId: 'crab', count: 3 }, { monsterId: 'shadow_knight', count: 3 }, { monsterId: 'skeleton', count: 4 }] },
      { enemies: [{ monsterId: 'mushroom', count: 4 }, { monsterId: 'shadow_knight', count: 3 }, { monsterId: 'imp', count: 4 }] },
      { enemies: [{ monsterId: 'shadow_knight', count: 3 }, { monsterId: 'crab', count: 2 }, { monsterId: 'titan_boss', count: 1 }], isBossWave: true },
    ],
  },
  {
    id: 9,
    name: 'Màn 9: Vực Thẳm Hư Không',
    subtitle: 'Chương 9 · Cánh Cổng Bóng Tối',
    biome: 'abyss',
    recommendedPower: 1850,
    rewardGold: 195,
    firstClearBonusGold: 375,
    unlockAnimalId: 'kungfu_panda',
    unlockCardId: 'card_phoenix_feather',
    description: 'Khe nứt hư không với song trùm Kraken & Kỵ Sĩ Hắc Ám thử thách cực hạn đội hình.',
    storyIntro: [
      {
        speakerId: 'maneki',
        speakerName: 'Mèo Thần Tài Vàng',
        text: 'Lực lượng bóng tối dưới Vực Thẳm mạnh hơn gấp bội! Nhớ trang bị nhiều thẻ phòng thủ!',
      },
      {
        speakerId: 'capybara',
        speakerName: 'Capybara Hiền Triết',
        text: 'Giữ bình tĩnh và tung chiêu khiên + hồi máu đúng lúc Boss nổi giận nhé!',
      },
    ],
    storyOutro: [
      {
        speakerId: 'kungfu_panda',
        speakerName: 'Gấu Trúc Kungfu',
        text: 'Hảo công phu! Đại sư Thái Cực ta xin gia nhập trận chiến cuối cùng!',
      },
    ],
    waves: [
      { enemies: [{ monsterId: 'shadow_knight', count: 3 }, { monsterId: 'imp', count: 5 }] },
      { enemies: [{ monsterId: 'shadow_knight', count: 4 }, { monsterId: 'crab', count: 3 }, { monsterId: 'skeleton', count: 4 }] },
      { enemies: [{ monsterId: 'mushroom', count: 4 }, { monsterId: 'shadow_knight', count: 4 }, { monsterId: 'imp', count: 4 }] },
      { enemies: [{ monsterId: 'shadow_knight', count: 3 }, { monsterId: 'abyss_kraken', count: 1 }], isBossWave: true },
    ],
  },
  {
    id: 10,
    name: 'Màn 10: Tinh Vân Hoàng Đế',
    subtitle: 'Chương 10 · Đối Đầu Hư Không',
    biome: 'abyss',
    recommendedPower: 2350,
    rewardGold: 230,
    firstClearBonusGold: 460,
    unlockAnimalId: 'kitsune',
    unlockCardId: 'card_thunder_chain',
    description: 'Đối đầu Hoàng Đế Hư Không để giải cứu Hồ Ly Chín Đuôi và mở ra chiến dịch thiên hà!',
    storyIntro: [
      {
        speakerId: 'kungfu_panda',
        speakerName: 'Gấu Trúc Kungfu',
        text: 'Đây rồi — ngai vàng của Hoàng Đế Hư Không! Sức mạnh của hắn thực sự đáng gờm!',
      },
      {
        speakerId: 'shiba',
        speakerName: 'Cún Shiba Kiếm Sĩ',
        text: 'Cả biệt đội đã sẵn sàng! Chiến thắng này sẽ mở ra huyền thoại vĩnh cửu!',
      },
    ],
    storyOutro: [
      {
        speakerId: 'kitsune',
        speakerName: 'Hồ Ly Chín Đuôi',
        text: 'Ngọn lửa chín đuôi xin thề đồng hành cùng Chỉ Huy chinh phục hai ải tối thượng phía trước!',
      },
    ],
    waves: [
      { enemies: [{ monsterId: 'shadow_knight', count: 4 }, { monsterId: 'imp', count: 5 }] },
      { enemies: [{ monsterId: 'shadow_knight', count: 4 }, { monsterId: 'crab', count: 4 }, { monsterId: 'imp', count: 4 }] },
      { enemies: [{ monsterId: 'shadow_knight', count: 5 }, { monsterId: 'titan_boss', count: 1 }] },
      { enemies: [{ monsterId: 'shadow_knight', count: 3 }, { monsterId: 'imp', count: 3 }, { monsterId: 'void_emperor', count: 1 }], isBossWave: true },
    ],
  },
  {
    id: 11,
    name: 'Màn 11: Thung Lũng Sao Rơi',
    subtitle: 'Chương 11 · Ranh Giới Thiên Hà',
    biome: 'sky',
    recommendedPower: 2850,
    rewardGold: 265,
    firstClearBonusGold: 540,
    description: 'Bầu trời thiên giới sụp đổ với Song Trùm Kraken & Thần Hộ Vệ cổ đại gác cổng!',
    storyIntro: [
      {
        speakerId: 'kitsune',
        speakerName: 'Hồ Ly Chín Đuôi',
        text: 'Những vì sao đang rơi rụng! Lực lượng tinh nhuệ từ hai thế giới đã hợp nhất chặn đường chúng ta!',
      },
      {
        speakerId: 'kungfu_panda',
        speakerName: 'Gấu Trúc Kungfu',
        text: 'Cẩn thận đợt cuối — cả Kraken lẫn Thần Hộ Vệ Cổ Đại đều sẽ xuất trận!',
      },
    ],
    storyOutro: [
      {
        speakerId: 'shiba',
        speakerName: 'Cún Shiba Kiếm Sĩ',
        text: 'Chỉ còn một chặng cuối cùng nữa thôi! Toàn quân tiến vào Ngai Vàng Tối Thượng!',
      },
    ],
    waves: [
      { enemies: [{ monsterId: 'shadow_knight', count: 4 }, { monsterId: 'imp', count: 5 }, { monsterId: 'crab', count: 3 }] },
      { enemies: [{ monsterId: 'shadow_knight', count: 5 }, { monsterId: 'mushroom', count: 4 }, { monsterId: 'skeleton', count: 4 }] },
      { enemies: [{ monsterId: 'shadow_knight', count: 4 }, { monsterId: 'titan_boss', count: 1 }] },
      { enemies: [{ monsterId: 'shadow_knight', count: 3 }, { monsterId: 'abyss_kraken', count: 1 }, { monsterId: 'titan_boss', count: 1 }], isBossWave: true },
    ],
  },
  {
    id: 12,
    name: 'Màn 12: Ngai Vàng Tối Thượng',
    subtitle: 'Chương 12 · Chung Kết Cuối Cùng',
    biome: 'abyss',
    recommendedPower: 3500,
    rewardGold: 310,
    firstClearBonusGold: 700,
    description: 'Trận chiến đỉnh cao nhất lịch sử Biệt Đội Thú Cưng! Hạ gục Hoàng Đế Hư Không và Chúa Tể Rồng Hắc Ám.',
    storyIntro: [
      {
        speakerId: 'kitsune',
        speakerName: 'Hồ Ly Chín Đuôi',
        text: 'Đây là thử thách cuối cùng của 12 chương cốt truyện! Kẻ thù ở đây mạnh gấp bội các màn trước!',
      },
      {
        speakerId: 'capybara',
        speakerName: 'Capybara Hiền Triết',
        text: 'Hãy kiểm tra Bánh Thú Cưng, đội hình Lv cao và giữ bình tĩnh trước bão đạn của Boss nhé!',
      },
    ],
    storyOutro: [
      {
        speakerId: 'shiba',
        speakerName: 'Cún Shiba Kiếm Sĩ',
        text: 'Chúng ta đã làm được rồi!! Biệt Đội Thú Cưng Pixel chính thức trở thành Huyền Thoại Bất Tử!',
      },
    ],
    waves: [
      { enemies: [{ monsterId: 'shadow_knight', count: 5 }, { monsterId: 'imp', count: 5 }, { monsterId: 'crab', count: 3 }] },
      { enemies: [{ monsterId: 'shadow_knight', count: 5 }, { monsterId: 'titan_boss', count: 1 }, { monsterId: 'imp', count: 4 }] },
      { enemies: [{ monsterId: 'shadow_knight', count: 4 }, { monsterId: 'abyss_kraken', count: 1 }, { monsterId: 'dragon_boss', count: 1 }] },
      { enemies: [{ monsterId: 'shadow_knight', count: 3 }, { monsterId: 'dragon_boss', count: 1 }, { monsterId: 'void_emperor', count: 1 }], isBossWave: true },
    ],
  },
];

export const GACHA_SINGLE_COST = 100;
export const GACHA_MULTI_COST = 450; // 5x roll (10% discount!)

export const CARD_GACHA_SINGLE_COST = 60;
export const CARD_GACHA_MULTI_COST = 270; // 5x card roll

export const LIMITED_EVENT_PET_ID = 'celestial_dragon';
export const LIMITED_EVENT_RATE = 0.0001; // Exact 0.01% chance!
export const LIMITED_EVENT_SINGLE_COST = 25;
export const LIMITED_EVENT_TEN_COST = 220;
export const LIMITED_EVENT_FIFTY_COST = 1000;

export const CHIIKAWA_EVENT_PET_IDS = ['chiikawa', 'hachiware', 'usagi'] as const;
export const CHIIKAWA_EVENT_RATE = 0.003; // 0.3% total (~0.1% each Chiikawa/Hachiware/Usagi — limited rất khó ra!)
export const CHIIKAWA_EVENT_SINGLE_COST = 30;
export const CHIIKAWA_EVENT_TEN_COST = 270;
export const CHIIKAWA_EVENT_FIFTY_COST = 1200;

export interface JunkEventItem {
  id: string;
  name: string;
  desc: string;
  gold: number;
  scrap: number;
}

export const JUNK_EVENT_ITEMS: JunkEventItem[] = [
  { id: 'junk_slipper', name: 'Dép Tổ Ong Rách', desc: 'Đồ dỏm huyền thoại nhặt ngoài bãi biển.', gold: 1, scrap: 1 },
  { id: 'junk_fishbone', name: 'Xương Cá Khô', desc: 'Mèo còn chê không thèm gặm.', gold: 1, scrap: 1 },
  { id: 'junk_shell', name: 'Vỏ Sò Vỡ Đôi', desc: 'Nghe kỹ chẳng thấy tiếng sóng đâu.', gold: 2, scrap: 1 },
  { id: 'junk_leaf', name: 'Lá Khô Bay Gió', desc: 'Rơi trúng đầu Shiba khi đang quay.', gold: 1, scrap: 1 },
  { id: 'junk_carrot', name: 'Củ Cà Rốt Héo', desc: 'Thỏ Bông lắc đầu từ chối ăn.', gold: 1, scrap: 1 },
  { id: 'junk_can', name: 'Lon Nước Rỗng', desc: 'Đập bẹp tái chế thành Bánh Thú Cưng.', gold: 2, scrap: 1 },
];

export const CHIIKAWA_JUNK_ITEMS: JunkEventItem[] = [
  { id: 'ck_grass', name: 'Cỏ Dại Ven Đường', desc: 'Chiikawa nhặt nhầm khi đang nhổ cỏ kiếm tiền.', gold: 1, scrap: 1 },
  { id: 'ck_burnt_toast', name: 'Bánh Mì Cháy Khét', desc: 'Hachiware nướng hơi quá tay rồi...', gold: 1, scrap: 1 },
  { id: 'ck_twig', name: 'Que Gỗ Sứt Mẻ', desc: 'Chắc chắn không phải Thương Sasumata xịn.', gold: 1, scrap: 1 },
  { id: 'ck_flat_soda', name: 'Nước Ramune Hết Ga', desc: 'Uống hết rồi chỉ còn lại vỏ chai rỗng.', gold: 2, scrap: 1 },
  { id: 'ck_pebble', name: 'Hòn Đá Cuội Tròn', desc: 'Usagi hét "Yaha!" rồi ném đi đâu mất.', gold: 1, scrap: 1 },
  { id: 'ck_pudding_cup', name: 'Vỏ Hộp Pudding Khổng Lồ', desc: 'Ai đó đã ăn sạch phần pudding bên trong!', gold: 2, scrap: 1 },
];

export function getAnimalDef(id: string): AnimalDef {
  return ANIMALS.find((a) => a.id === id) ?? ANIMALS[0];
}

export function getMonsterDef(id: string): MonsterDef {
  return MONSTERS.find((m) => m.id === id) ?? MONSTERS[0];
}

export function getStageDef(id: number): StageDef {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}

export function getPowerCardDef(id: string): PowerCardDef | undefined {
  return POWER_CARDS.find((c) => c.id === id);
}
