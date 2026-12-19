export type ActionSceneId =
  | 'bunker'
  | 'scavenge'
  | 'fortify'
  | 'rest'
  | 'scout'
  | 'expedition'
  | 'combat'
  | 'medical'
  | 'radio'
  | 'victory'
  | 'defeat';

export type SceneEffectMode =
  | 'embers'
  | 'dust-beam'
  | 'sparks'
  | 'ash-radar'
  | 'flare-sparks'
  | 'beacon-rays'
  | 'red-alert';

export interface ActionSceneMeta {
  id: ActionSceneId;
  imageSrc: string;
  imageAlt: string;
  caption: string;
  effectMode: SceneEffectMode;
  motionClass: string;
  accentHex: string;
}

const IMG_BUNKER = '/src/assets/images/shelter_scene_art_1797259407073.jpg';
const IMG_TITLE = '/src/assets/images/title_bunker_art_1797259407522.jpg';
const IMG_SCAVENGE = '/src/assets/images/action_scavenge_ruins_1797260140442.jpg';
const IMG_FORTIFY = '/src/assets/images/action_fortify_base_1797260139445.jpg';
const IMG_SCOUT = '/src/assets/images/action_scout_perimeter_1797260138102.jpg';
const IMG_EXPEDITION = '/src/assets/images/action_custom_expedition_1797260139604.jpg';
const IMG_VICTORY = '/src/assets/images/outcome_victory_rescue_1797260137941.jpg';

const SCENE_CATALOG: Record<ActionSceneId, ActionSceneMeta> = {
  bunker: {
    id: 'bunker',
    imageSrc: IMG_BUNKER,
    imageAlt: 'Phòng điều hành căn cứ trú ẩn',
    caption: 'Trong căn cứ trú ẩn',
    effectMode: 'embers',
    motionClass: 'scene-motion-breathe',
    accentHex: '#f97316',
  },
  scavenge: {
    id: 'scavenge',
    imageSrc: IMG_SCAVENGE,
    imageAlt: 'Người sống sót rọi đèn pin tìm nhu yếu phẩm trong khu đổ nát',
    caption: 'Lục soát khu đổ nát',
    effectMode: 'dust-beam',
    motionClass: 'scene-motion-pan',
    accentHex: '#f59e0b',
  },
  fortify: {
    id: 'fortify',
    imageSrc: IMG_FORTIFY,
    imageAlt: 'Hàn thép gia cố cửa hầm trú ẩn với tia lửa bắn ra',
    caption: 'Gia cố & hàn chắn cửa hầm',
    effectMode: 'sparks',
    motionClass: 'scene-motion-pulse',
    accentHex: '#fb923c',
  },
  rest: {
    id: 'rest',
    imageSrc: IMG_BUNKER,
    imageAlt: 'Nghỉ ngơi, sửa sang kho đồ bên ánh đèn dầu trong căn cứ',
    caption: 'Nghỉ ngơi & chỉnh trang căn cứ',
    effectMode: 'embers',
    motionClass: 'scene-motion-breathe',
    accentHex: '#38bdf8',
  },
  scout: {
    id: 'scout',
    imageSrc: IMG_SCOUT,
    imageAlt: 'Quan sát thành phố hoang tàn từ đài gác trên cao',
    caption: 'Do thám từ đài quan sát',
    effectMode: 'ash-radar',
    motionClass: 'scene-motion-pan-slow',
    accentHex: '#94a3b8',
  },
  expedition: {
    id: 'expedition',
    imageSrc: IMG_EXPEDITION,
    imageAlt: 'Cầm pháo sáng tiến qua xa lộ bỏ hoang trong sương khói',
    caption: 'Hành động ngoài vùng hoang dã',
    effectMode: 'flare-sparks',
    motionClass: 'scene-motion-zoom',
    accentHex: '#f97316',
  },
  combat: {
    id: 'combat',
    imageSrc: IMG_EXPEDITION,
    imageAlt: 'Cảnh giác đối đầu hiểm họa giữa xa lộ sương mù với pháo sáng',
    caption: 'Ứng chiến & đẩy lùi mối đe dọa',
    effectMode: 'red-alert',
    motionClass: 'scene-motion-shake',
    accentHex: '#ef4444',
  },
  medical: {
    id: 'medical',
    imageSrc: IMG_BUNKER,
    imageAlt: 'Chăm sóc vết thương và kiểm tra thuốc men tại bàn căn cứ',
    caption: 'Điều trị & hồi phục thể lực',
    effectMode: 'embers',
    motionClass: 'scene-motion-breathe',
    accentHex: '#22c55e',
  },
  radio: {
    id: 'radio',
    imageSrc: IMG_BUNKER,
    imageAlt: 'Điều chỉnh máy thu phát sóng ngắn trong phòng chỉ huy',
    caption: 'Dò sóng ngắn & phát tín hiệu',
    effectMode: 'ash-radar',
    motionClass: 'scene-motion-breathe',
    accentHex: '#38bdf8',
  },
  victory: {
    id: 'victory',
    imageSrc: IMG_VICTORY,
    imageAlt: 'Bình minh rực sáng cùng trực thăng cứu hộ tiếp cận cửa hầm',
    caption: 'Tín hiệu giải cứu đã tới',
    effectMode: 'beacon-rays',
    motionClass: 'scene-motion-zoom',
    accentHex: '#22c55e',
  },
  defeat: {
    id: 'defeat',
    imageSrc: IMG_TITLE,
    imageAlt: 'Cửa hầm trú ẩn chìm trong tro bụi hoàng hôn tận thế',
    caption: 'Căn cứ thất thủ',
    effectMode: 'red-alert',
    motionClass: 'scene-motion-shake',
    accentHex: '#ef4444',
  },
};

export function getSceneById(id: ActionSceneId): ActionSceneMeta {
  return SCENE_CATALOG[id] ?? SCENE_CATALOG.bunker;
}

export function resolveActionScene(
  actionText: string,
  options?: { won?: boolean; lost?: boolean }
): ActionSceneMeta {
  if (options?.won) return SCENE_CATALOG.victory;
  if (options?.lost) return SCENE_CATALOG.defeat;

  const text = actionText.trim().toLowerCase();
  if (!text) return SCENE_CATALOG.bunker;

  if (
    /tìm đồ|nhặt|lục|siêu thị|lương thực|thức ăn|đồ ăn|nước|xăng|nhiên liệu|scavenge|loot|kho/.test(
      text
    )
  ) {
    return SCENE_CATALOG.scavenge;
  }

  if (
    /gia cố|hàn|cửa|tường|rào|bẫy|phòng thủ|cố thủ|sửa máy|máy phát|chế tạo|fortify/.test(
      text
    )
  ) {
    return SCENE_CATALOG.fortify;
  }

  if (/bộ đàm|radio|tín hiệu|liên lạc|sóng|đài|phát tín|cứu viện|cầu cứu/.test(text)) {
    return SCENE_CATALOG.radio;
  }

  if (/thuốc|băng bó|chữa|y tế|bệnh viện|hồi phục|vết thương|bác sĩ/.test(text)) {
    return SCENE_CATALOG.medical;
  }

  if (/nghỉ|ngủ|sửa sang|nấu|sưởi|tĩnh tâm|dọn|rest/.test(text)) {
    return SCENE_CATALOG.rest;
  }

  if (/do thám|quan sát|ống nhòm|trinh sát|theo dõi|rình|tuần tra|scout/.test(text)) {
    return SCENE_CATALOG.scout;
  }

  if (/đánh|bắn|chiến|cướp|phục kích|chống trả|vũ khí|tấn công|bảo vệ/.test(text)) {
    return SCENE_CATALOG.combat;
  }

  return SCENE_CATALOG.expedition;
}
