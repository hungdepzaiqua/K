import type { CropKind, DishSpriteId, FarmIconId } from './assets/assetLoader';

export type IngredientId =
  | 'strawberry'
  | 'carrot'
  | 'tomato'
  | 'wheat'
  | 'egg'
  | 'milk'
  | 'apple'
  | 'lemon'
  | 'honey';

export type SeedId = 'seed_strawberry' | 'seed_carrot' | 'seed_tomato' | 'seed_wheat';

export type InventoryKey = IngredientId | SeedId | 'fertilizer';

export type RecipeCategory = 'base' | 'main' | 'dessert';

export interface RecipeDef {
  id: DishSpriteId;
  name: string;
  category: RecipeCategory;
  ingredients: Partial<Record<IngredientId, number>>;
  cookSeconds: number;
  sellPrice: number;
  starPoints: number;
  unlockCost: number;
  unlockedByDefault: boolean;
}

export interface CropDef {
  id: CropKind;
  seedId: SeedId;
  name: string;
  seedName: string;
  seedCost: number;
  growSeconds: number;
  baseYield: number;
  sellValue: number;
}

export interface IngredientMeta {
  id: IngredientId;
  name: string;
  iconId?: FarmIconId;
  dishFallback?: DishSpriteId;
  sellValue: number;
}

export type UpgradeId =
  | 'pet_cat'
  | 'pet_corgi'
  | 'pet_lucky_cat'
  | 'upgrade_juice_cart'
  | 'upgrade_string_lights';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  cost: number;
}

export const CROP_DEFS: Record<CropKind, CropDef> = {
  strawberry: {
    id: 'strawberry',
    seedId: 'seed_strawberry',
    name: 'Dâu tây',
    seedName: 'Hạt giống Dâu tây',
    seedCost: 8,
    growSeconds: 18,
    baseYield: 2,
    sellValue: 6,
  },
  carrot: {
    id: 'carrot',
    seedId: 'seed_carrot',
    name: 'Cà rốt',
    seedName: 'Hạt giống Cà rốt',
    seedCost: 6,
    growSeconds: 15,
    baseYield: 2,
    sellValue: 5,
  },
  tomato: {
    id: 'tomato',
    seedId: 'seed_tomato',
    name: 'Cà chua',
    seedName: 'Hạt giống Cà chua',
    seedCost: 7,
    growSeconds: 16,
    baseYield: 2,
    sellValue: 5,
  },
  wheat: {
    id: 'wheat',
    seedId: 'seed_wheat',
    name: 'Lúa mì',
    seedName: 'Hạt giống Lúa mì',
    seedCost: 5,
    growSeconds: 14,
    baseYield: 3,
    sellValue: 4,
  },
};

export const INGREDIENT_META: Record<IngredientId, IngredientMeta> = {
  strawberry: { id: 'strawberry', name: 'Dâu tây', iconId: 'strawberry', sellValue: 6 },
  carrot: { id: 'carrot', name: 'Cà rốt', iconId: 'carrot', sellValue: 5 },
  tomato: { id: 'tomato', name: 'Cà chua', iconId: 'tomato', sellValue: 5 },
  wheat: { id: 'wheat', name: 'Lúa mì', iconId: 'wheat', sellValue: 4 },
  egg: { id: 'egg', name: 'Trứng gà', iconId: 'egg', sellValue: 6 },
  milk: { id: 'milk', name: 'Sữa bò', iconId: 'milk', sellValue: 7 },
  apple: { id: 'apple', name: 'Táo đỏ', sellValue: 8 },
  lemon: { id: 'lemon', name: 'Chanh vàng', sellValue: 7 },
  honey: { id: 'honey', name: 'Mật ong', sellValue: 10 },
};

export const FERTILIZER_COST = 10;

export const RECIPES: RecipeDef[] = [
  // 6 món cơ bản
  {
    id: 'strawberry_cake',
    name: 'Bánh kem dâu',
    category: 'base',
    ingredients: { strawberry: 2, egg: 1, wheat: 1 },
    cookSeconds: 2.8,
    sellPrice: 32,
    starPoints: 6,
    unlockCost: 0,
    unlockedByDefault: true,
  },
  {
    id: 'carrot_soup',
    name: 'Súp cà rốt',
    category: 'base',
    ingredients: { carrot: 2, milk: 1 },
    cookSeconds: 2.4,
    sellPrice: 26,
    starPoints: 5,
    unlockCost: 0,
    unlockedByDefault: true,
  },
  {
    id: 'tomato_salad',
    name: 'Salad cà chua',
    category: 'base',
    ingredients: { tomato: 2, lemon: 1 },
    cookSeconds: 2.0,
    sellPrice: 24,
    starPoints: 5,
    unlockCost: 0,
    unlockedByDefault: true,
  },
  {
    id: 'bread',
    name: 'Bánh mì nướng',
    category: 'base',
    ingredients: { wheat: 2, egg: 1 },
    cookSeconds: 2.2,
    sellPrice: 22,
    starPoints: 4,
    unlockCost: 0,
    unlockedByDefault: true,
  },
  {
    id: 'breakfast',
    name: 'Bữa sáng ốp la + sữa',
    category: 'base',
    ingredients: { egg: 2, milk: 1, wheat: 1 },
    cookSeconds: 2.8,
    sellPrice: 35,
    starPoints: 7,
    unlockCost: 0,
    unlockedByDefault: true,
  },
  {
    id: 'strawberry_juice',
    name: 'Nước ép dâu',
    category: 'base',
    ingredients: { strawberry: 2, honey: 1 },
    cookSeconds: 1.8,
    sellPrice: 25,
    starPoints: 5,
    unlockCost: 0,
    unlockedByDefault: true,
  },

  // 12 món mở rộng
  {
    id: 'pizza',
    name: 'Pizza phô mai',
    category: 'main',
    ingredients: { wheat: 2, tomato: 2, milk: 1 },
    cookSeconds: 3.4,
    sellPrice: 48,
    starPoints: 9,
    unlockCost: 40,
    unlockedByDefault: false,
  },
  {
    id: 'spaghetti',
    name: 'Mì Ý sốt cà',
    category: 'main',
    ingredients: { wheat: 2, tomato: 2, egg: 1 },
    cookSeconds: 3.1,
    sellPrice: 46,
    starPoints: 8,
    unlockCost: 40,
    unlockedByDefault: false,
  },
  {
    id: 'burger',
    name: 'Burger khoai tây',
    category: 'main',
    ingredients: { wheat: 2, tomato: 1, carrot: 1, egg: 1 },
    cookSeconds: 3.5,
    sellPrice: 52,
    starPoints: 10,
    unlockCost: 55,
    unlockedByDefault: false,
  },
  {
    id: 'pancake',
    name: 'Bánh kếp mật ong',
    category: 'dessert',
    ingredients: { wheat: 2, egg: 1, milk: 1, honey: 1 },
    cookSeconds: 2.8,
    sellPrice: 50,
    starPoints: 9,
    unlockCost: 50,
    unlockedByDefault: false,
  },
  {
    id: 'curry',
    name: 'Cơm cà ri',
    category: 'main',
    ingredients: { carrot: 2, tomato: 1, wheat: 1 },
    cookSeconds: 3.2,
    sellPrice: 45,
    starPoints: 8,
    unlockCost: 50,
    unlockedByDefault: false,
  },
  {
    id: 'steak',
    name: 'Bít tết rau củ',
    category: 'main',
    ingredients: { carrot: 2, tomato: 1, honey: 1 },
    cookSeconds: 3.6,
    sellPrice: 58,
    starPoints: 11,
    unlockCost: 70,
    unlockedByDefault: false,
  },
  {
    id: 'apple_pie',
    name: 'Bánh táo nướng',
    category: 'dessert',
    ingredients: { apple: 2, wheat: 2, egg: 1 },
    cookSeconds: 3.2,
    sellPrice: 54,
    starPoints: 10,
    unlockCost: 60,
    unlockedByDefault: false,
  },
  {
    id: 'parfait',
    name: 'Kem ly dâu',
    category: 'dessert',
    ingredients: { strawberry: 2, milk: 2, apple: 1 },
    cookSeconds: 2.4,
    sellPrice: 52,
    starPoints: 9,
    unlockCost: 65,
    unlockedByDefault: false,
  },
  {
    id: 'iced_coffee',
    name: 'Cà phê sữa đá',
    category: 'dessert',
    ingredients: { milk: 2, honey: 1 },
    cookSeconds: 2.0,
    sellPrice: 38,
    starPoints: 7,
    unlockCost: 45,
    unlockedByDefault: false,
  },
  {
    id: 'lemonade',
    name: 'Nước chanh mật ong',
    category: 'dessert',
    ingredients: { lemon: 2, honey: 1 },
    cookSeconds: 1.8,
    sellPrice: 36,
    starPoints: 7,
    unlockCost: 35,
    unlockedByDefault: false,
  },
  {
    id: 'fruit_tart',
    name: 'Bánh tart trái cây',
    category: 'dessert',
    ingredients: { strawberry: 1, apple: 1, lemon: 1, wheat: 1, egg: 1 },
    cookSeconds: 3.4,
    sellPrice: 66,
    starPoints: 12,
    unlockCost: 85,
    unlockedByDefault: false,
  },
  {
    id: 'matcha_cookie',
    name: 'Trà xanh bánh quy',
    category: 'dessert',
    ingredients: { wheat: 2, milk: 1, honey: 1, egg: 1 },
    cookSeconds: 2.7,
    sellPrice: 56,
    starPoints: 10,
    unlockCost: 75,
    unlockedByDefault: false,
  },
];

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    id: 'pet_cat',
    name: 'Mèo Mướp Tam Thể',
    description: 'Ngủ ngoan trên đệm gỗ trong quán, làm khách vui vẻ (+10% kiên nhẫn).',
    cost: 60,
  },
  {
    id: 'pet_corgi',
    name: 'Cún Corgi Năng Động',
    description: 'Chạy đón khách ngoài sân hiên, tăng thêm +15% kiên nhẫn cho khách.',
    cost: 90,
  },
  {
    id: 'pet_lucky_cat',
    name: 'Mèo Thần Tài Quầy Thu Ngân',
    description: 'Đặt tại quầy thu ngân giúp tăng +25% tiền xu tip mỗi món phục vụ.',
    cost: 120,
  },
  {
    id: 'upgrade_juice_cart',
    name: 'Xe Đẩy Nước Ép & Tráng Miệng',
    description: 'Đặt ngoài sân quán, cộng thêm +12 xu cho các món nước & bánh ngọt.',
    cost: 110,
  },
  {
    id: 'upgrade_string_lights',
    name: 'Giàn Đèn Dây Lung Linh',
    description: 'Thắp sáng rực rỡ sân quán khi hoàng hôn & ban đêm (+2 điểm sao mỗi khách).',
    cost: 75,
  },
];

export function getRecipeById(id: DishSpriteId): RecipeDef {
  return RECIPES.find((r) => r.id === id) ?? RECIPES[0];
}
