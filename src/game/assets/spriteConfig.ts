export type BgRemovalMode = 'flood' | 'chroma' | 'vfx-alpha' | 'none';

export interface SpriteRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface GridSheetConfig {
  id: string;
  src: string;
  sheetWidth: number;
  sheetHeight: number;
  cols: number;
  rows: number;
  marginX: number;
  marginY: number;
  frameWidth: number;
  frameHeight: number;
  paddingX: number;
  paddingY: number;
  explicitCells?: SpriteRect[][];
  bgMode: BgRemovalMode;
  bgTolerance: number;
  innerInset?: number;
  cleanCornerWatermark?: boolean;
}

export interface RectCollectionConfig {
  id: string;
  src: string;
  sheetWidth: number;
  sheetHeight: number;
  bgMode: BgRemovalMode;
  bgTolerance: number;
  cleanCornerWatermark?: boolean;
  rects: Record<string, SpriteRect>;
}

/**
 * CẤU HÌNH TỌA ĐỘ CẮT SPRITE SHEET (COORDINATE CONFIG)
 * Tất cả tọa độ được đo trực tiếp theo pixel trên sheet gốc 1344x756.
 * Có thể tinh chỉnh nhanh tại đây nếu thay đổi file ảnh nguồn.
 */
export const SPRITE_GRID_CONFIGS: Record<string, GridSheetConfig> = {
  // Nhân vật chính (Đầu bếp – Nông dân): 4 hàng (Xuống, Lên, Trái, Phải) x 8 cột (2 Đứng yên, 4 Đi bộ, 2 Bưng khay)
  chefMove: {
    id: 'chefMove',
    src: '/assets/aistudio/image_1c8f07be.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    cols: 8,
    rows: 4,
    marginX: 41,
    marginY: 22,
    frameWidth: 85,
    frameHeight: 158,
    paddingX: 83,
    paddingY: 31,
    explicitCells: [
      [
        { x: 41, y: 22, w: 86, h: 158 },
        { x: 209, y: 22, w: 86, h: 158 },
        { x: 377, y: 22, w: 86, h: 158 },
        { x: 544, y: 22, w: 88, h: 158 },
        { x: 713, y: 22, w: 86, h: 158 },
        { x: 881, y: 22, w: 86, h: 158 },
        { x: 1049, y: 22, w: 86, h: 158 },
        { x: 1217, y: 22, w: 86, h: 158 },
      ],
      [
        { x: 41, y: 211, w: 86, h: 158 },
        { x: 209, y: 211, w: 86, h: 158 },
        { x: 377, y: 211, w: 86, h: 158 },
        { x: 544, y: 211, w: 88, h: 158 },
        { x: 713, y: 211, w: 86, h: 158 },
        { x: 881, y: 211, w: 86, h: 158 },
        { x: 1045, y: 211, w: 94, h: 158 },
        { x: 1214, y: 211, w: 94, h: 158 },
      ],
      [
        { x: 39, y: 400, w: 89, h: 157 },
        { x: 207, y: 400, w: 89, h: 157 },
        { x: 375, y: 400, w: 89, h: 157 },
        { x: 542, y: 400, w: 90, h: 157 },
        { x: 710, y: 400, w: 90, h: 157 },
        { x: 879, y: 400, w: 89, h: 157 },
        { x: 1025, y: 400, w: 114, h: 157 },
        { x: 1195, y: 400, w: 114, h: 157 },
      ],
      [
        { x: 40, y: 589, w: 89, h: 157 },
        { x: 208, y: 589, w: 89, h: 157 },
        { x: 376, y: 589, w: 89, h: 157 },
        { x: 543, y: 589, w: 89, h: 157 },
        { x: 712, y: 589, w: 89, h: 157 },
        { x: 880, y: 589, w: 89, h: 157 },
        { x: 1045, y: 589, w: 114, h: 157 },
        { x: 1214, y: 589, w: 114, h: 157 },
      ],
    ],
    bgMode: 'flood',
    bgTolerance: 30,
    cleanCornerWatermark: true,
  },

  // Hành động của Đầu bếp – Nông dân: 4 hàng (Tưới nước, Cuốc đất, Xào nấu chảo, Thu hoạch giỏ) x 4 cột
  chefAction: {
    id: 'chefAction',
    src: '/assets/aistudio/image_d6371678.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    cols: 4,
    rows: 4,
    marginX: 40,
    marginY: 22,
    frameWidth: 168,
    frameHeight: 162,
    paddingX: 168,
    paddingY: 28,
    explicitCells: [
      [
        { x: 41, y: 22, w: 166, h: 159 },
        { x: 377, y: 22, w: 166, h: 159 },
        { x: 712, y: 22, w: 163, h: 159 },
        { x: 1047, y: 22, w: 166, h: 159 },
      ],
      [
        { x: 42, y: 208, w: 162, h: 162 },
        { x: 350, y: 208, w: 192, h: 162 },
        { x: 708, y: 208, w: 158, h: 162 },
        { x: 1041, y: 208, w: 160, h: 162 },
      ],
      [
        { x: 42, y: 394, w: 112, h: 164 },
        { x: 375, y: 394, w: 118, h: 164 },
        { x: 708, y: 394, w: 142, h: 164 },
        { x: 1039, y: 394, w: 150, h: 164 },
      ],
      [
        { x: 42, y: 585, w: 116, h: 162 },
        { x: 377, y: 585, w: 108, h: 162 },
        { x: 715, y: 585, w: 118, h: 162 },
        { x: 1045, y: 585, w: 126, h: 162 },
      ],
    ],
    bgMode: 'flood',
    bgTolerance: 30,
    cleanCornerWatermark: true,
  },

  // 4 kiểu Khách hàng x 4 trạng thái (Đi vào, Ngồi chờ, Vui vẻ, Bực mình)
  customers: {
    id: 'customers',
    src: '/assets/aistudio/image_bd88892a.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    cols: 4,
    rows: 4,
    marginX: 372,
    marginY: 24,
    frameWidth: 96,
    frameHeight: 158,
    paddingX: 72,
    paddingY: 30,
    explicitCells: [
      [
        { x: 372, y: 24, w: 96, h: 156 },
        { x: 540, y: 24, w: 96, h: 156 },
        { x: 707, y: 24, w: 96, h: 156 },
        { x: 875, y: 24, w: 96, h: 156 },
      ],
      [
        { x: 376, y: 209, w: 98, h: 160 },
        { x: 545, y: 209, w: 96, h: 160 },
        { x: 714, y: 209, w: 96, h: 160 },
        { x: 882, y: 209, w: 96, h: 160 },
      ],
      [
        { x: 376, y: 399, w: 92, h: 158 },
        { x: 543, y: 399, w: 92, h: 158 },
        { x: 704, y: 399, w: 102, h: 158 },
        { x: 879, y: 399, w: 92, h: 158 },
      ],
      [
        { x: 376, y: 581, w: 90, h: 164 },
        { x: 544, y: 581, w: 90, h: 164 },
        { x: 711, y: 581, w: 90, h: 164 },
        { x: 879, y: 581, w: 90, h: 164 },
      ],
    ],
    bgMode: 'flood',
    bgTolerance: 30,
    cleanCornerWatermark: true,
  },

  // Bộ 6 chân dung đối thoại (2x3): Đầu bếp bình thường, Đầu bếp mắt sao, Cô bé, Cậu bạn leo núi, Cậu bé mũ xanh, Bà lão
  portraits: {
    id: 'portraits',
    src: '/assets/aistudio/image_10de30ba.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    cols: 3,
    rows: 2,
    marginX: 154,
    marginY: 36,
    frameWidth: 300,
    frameHeight: 330,
    paddingX: 70,
    paddingY: 30,
    explicitCells: [
      [
        { x: 168, y: 36, w: 268, h: 328 },
        { x: 538, y: 36, w: 268, h: 328 },
        { x: 904, y: 36, w: 278, h: 328 },
      ],
      [
        { x: 154, y: 394, w: 302, h: 330 },
        { x: 550, y: 394, w: 242, h: 330 },
        { x: 918, y: 394, w: 250, h: 330 },
      ],
    ],
    bgMode: 'flood',
    bgTolerance: 30,
    cleanCornerWatermark: true,
  },

  // Bộ 12 icon vuông (2x6)
  farmIcons: {
    id: 'farmIcons',
    src: '/assets/aistudio/image_901d2f09.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    cols: 6,
    rows: 2,
    marginX: 74,
    marginY: 187,
    frameWidth: 176,
    frameHeight: 177,
    paddingX: 28,
    paddingY: 29,
    bgMode: 'flood',
    bgTolerance: 28,
    cleanCornerWatermark: true,
  },

  // 12 món ăn mở rộng (2x6)
  dishesExtra: {
    id: 'dishesExtra',
    src: '/assets/aistudio/image_a6a31bae.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    cols: 6,
    rows: 2,
    marginX: 50,
    marginY: 145,
    frameWidth: 192,
    frameHeight: 198,
    paddingX: 18,
    paddingY: 80,
    explicitCells: [
      [
        { x: 50, y: 145, w: 189, h: 162 },
        { x: 261, y: 145, w: 188, h: 162 },
        { x: 470, y: 145, w: 192, h: 162 },
        { x: 682, y: 145, w: 191, h: 162 },
        { x: 891, y: 145, w: 195, h: 162 },
        { x: 1103, y: 145, w: 195, h: 162 },
      ],
      [
        { x: 52, y: 424, w: 184, h: 205 },
        { x: 295, y: 424, w: 117, h: 205 },
        { x: 513, y: 424, w: 107, h: 205 },
        { x: 697, y: 424, w: 159, h: 205 },
        { x: 899, y: 424, w: 184, h: 205 },
        { x: 1116, y: 424, w: 170, h: 205 },
      ],
    ],
    bgMode: 'flood',
    bgTolerance: 28,
    cleanCornerWatermark: true,
  },

  // Bầu trời, Thời tiết & Hiệu ứng (4x4)
  skyWeather: {
    id: 'skyWeather',
    src: '/assets/aistudio/image_2ce56952.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    cols: 4,
    rows: 4,
    marginX: 20,
    marginY: 20,
    frameWidth: 314,
    frameHeight: 167,
    paddingX: 15,
    paddingY: 15,
    explicitCells: [
      [
        { x: 20, y: 20, w: 314, h: 166 },
        { x: 349, y: 20, w: 315, h: 166 },
        { x: 679, y: 20, w: 315, h: 166 },
        { x: 1009, y: 20, w: 314, h: 166 },
      ],
      [
        { x: 20, y: 201, w: 314, h: 169 },
        { x: 349, y: 201, w: 315, h: 169 },
        { x: 679, y: 201, w: 315, h: 169 },
        { x: 1009, y: 201, w: 314, h: 169 },
      ],
      [
        { x: 20, y: 385, w: 314, h: 169 },
        { x: 349, y: 385, w: 315, h: 169 },
        { x: 679, y: 385, w: 315, h: 169 },
        { x: 1009, y: 385, w: 314, h: 169 },
      ],
      [
        { x: 20, y: 568, w: 314, h: 167 },
        { x: 349, y: 568, w: 315, h: 167 },
        { x: 679, y: 568, w: 315, h: 167 },
        { x: 1009, y: 568, w: 314, h: 167 },
      ],
    ],
    bgMode: 'none',
    bgTolerance: 0,
    innerInset: 6,
    cleanCornerWatermark: true,
  },

  // 6 nút tròn hành động mobile (hàng 0) + 6 icon HUD (hàng 1)
  mobileButtons: {
    id: 'mobileButtons',
    src: '/assets/aistudio/image_2812edbc.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    cols: 6,
    rows: 2,
    marginX: 80,
    marginY: 166,
    frameWidth: 178,
    frameHeight: 184,
    paddingX: 23,
    paddingY: 73,
    explicitCells: [
      [
        { x: 80, y: 166, w: 178, h: 184 },
        { x: 282, y: 166, w: 177, h: 184 },
        { x: 483, y: 166, w: 177, h: 184 },
        { x: 684, y: 166, w: 177, h: 184 },
        { x: 885, y: 166, w: 177, h: 184 },
        { x: 1086, y: 166, w: 178, h: 184 },
      ],
      [
        { x: 83, y: 423, w: 172, h: 178 },
        { x: 284, y: 423, w: 173, h: 178 },
        { x: 485, y: 423, w: 173, h: 178 },
        { x: 686, y: 423, w: 173, h: 178 },
        { x: 887, y: 423, w: 173, h: 178 },
        { x: 1088, y: 423, w: 173, h: 178 },
      ],
    ],
    bgMode: 'flood',
    bgTolerance: 28,
    cleanCornerWatermark: true,
  },
};

export const SPRITE_RECT_COLLECTIONS: Record<string, RectCollectionConfig> = {
  // Đất trồng, 4 loại cây x 4 giai đoạn, bình tưới, giỏ thu hoạch, gà, bò
  farmCrops: {
    id: 'farmCrops',
    src: '/assets/aistudio/image_d459ee60.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    bgMode: 'flood',
    bgTolerance: 28,
    cleanCornerWatermark: true,
    rects: {
      soil_unplowed: { x: 35, y: 36, w: 205, h: 121 },
      soil_dry: { x: 250, y: 36, w: 207, h: 121 },
      soil_watered: { x: 466, y: 36, w: 206, h: 121 },
      soil_fertilized: { x: 682, y: 36, w: 206, h: 121 },

      strawberry_0: { x: 70, y: 182, w: 116, h: 110 },
      strawberry_1: { x: 238, y: 182, w: 116, h: 110 },
      strawberry_2: { x: 404, y: 182, w: 118, h: 110 },
      strawberry_3: { x: 565, y: 182, w: 128, h: 110 },

      carrot_0: { x: 70, y: 308, w: 116, h: 121 },
      carrot_1: { x: 238, y: 308, w: 116, h: 121 },
      carrot_2: { x: 404, y: 308, w: 118, h: 121 },
      carrot_3: { x: 565, y: 308, w: 128, h: 121 },

      tomato_0: { x: 70, y: 439, w: 116, h: 144 },
      tomato_1: { x: 238, y: 439, w: 116, h: 144 },
      tomato_2: { x: 404, y: 439, w: 118, h: 144 },
      tomato_3: { x: 572, y: 439, w: 118, h: 144 },

      wheat_0: { x: 70, y: 594, w: 116, h: 130 },
      wheat_1: { x: 238, y: 594, w: 116, h: 130 },
      wheat_2: { x: 404, y: 594, w: 118, h: 130 },
      wheat_3: { x: 568, y: 594, w: 124, h: 130 },

      watering_can: { x: 752, y: 594, w: 120, h: 130 },
      harvest_basket: { x: 898, y: 594, w: 117, h: 130 },
      hen: { x: 1048, y: 594, w: 88, h: 130 },
      cow: { x: 1158, y: 594, w: 138, h: 130 },
    },
  },

  // Nội thất bếp & quán ăn + 6 món ăn cơ bản
  dishesBase: {
    id: 'dishesBase',
    src: '/assets/aistudio/image_ee0a8b5d.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    bgMode: 'flood',
    bgTolerance: 28,
    cleanCornerWatermark: true,
    rects: {
      brick_stove: { x: 75, y: 34, w: 231, h: 273 },
      prep_counter: { x: 356, y: 34, w: 243, h: 273 },
      cash_register: { x: 653, y: 34, w: 218, h: 273 },
      spice_rack: { x: 923, y: 34, w: 179, h: 273 },
      menu_board: { x: 1145, y: 34, w: 130, h: 273 },

      round_table_empty: { x: 79, y: 329, w: 280, h: 263 },
      round_table_served: { x: 421, y: 329, w: 278, h: 263 },
      booth_table: { x: 753, y: 329, w: 339, h: 263 },
      potted_plant: { x: 1130, y: 329, w: 151, h: 263 },

      dish_strawberry_cake: { x: 110, y: 607, w: 117, h: 119 },
      dish_carrot_soup: { x: 308, y: 607, w: 111, h: 119 },
      dish_tomato_salad: { x: 499, y: 607, w: 140, h: 119 },
      dish_bread: { x: 709, y: 607, w: 146, h: 119 },
      dish_breakfast: { x: 924, y: 607, w: 140, h: 119 },
      dish_strawberry_juice: { x: 1154, y: 607, w: 100, h: 119 },
    },
  },

  // Mặt tiền quán ăn Ngày/Đêm + Chuồng gà, Chuồng bò, Cổng vòm hoa, Bàn ô che, Thùng giao hàng
  exteriorProps: {
    id: 'exteriorProps',
    src: '/assets/aistudio/image_82a5d32f.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    bgMode: 'flood',
    bgTolerance: 28,
    cleanCornerWatermark: true,
    rects: {
      restaurant_day: { x: 98, y: 31, w: 534, h: 439 },
      restaurant_night: { x: 710, y: 31, w: 535, h: 439 },
      chicken_coop: { x: 54, y: 486, w: 234, h: 249 },
      cow_barn: { x: 322, y: 486, w: 260, h: 249 },
      flower_arch: { x: 608, y: 486, w: 224, h: 249 },
      umbrella_table: { x: 871, y: 486, w: 212, h: 249 },
      delivery_crate: { x: 1130, y: 486, w: 157, h: 249 },
    },
  },

  // Thảm cỏ, đường đi, hàng rào, sàn gỗ, sàn bếp, tường góc, giếng nước, bồn hoa, thảm, đèn tường
  tilesAndDecor: {
    id: 'tilesAndDecor',
    src: '/assets/aistudio/image_51072aaf.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    bgMode: 'flood',
    bgTolerance: 28,
    cleanCornerWatermark: true,
    rects: {
      grass: { x: 35, y: 45, w: 202, h: 174 },
      grass_flower: { x: 252, y: 45, w: 201, h: 174 },
      stone_tile: { x: 468, y: 45, w: 202, h: 174 },
      dirt_tile: { x: 685, y: 45, w: 200, h: 174 },
      fence_gate: { x: 900, y: 45, w: 408, h: 174 },

      wood_floor: { x: 49, y: 310, w: 328, h: 202 },
      kitchen_floor: { x: 373, y: 310, w: 317, h: 202 },
      wall_corner: { x: 725, y: 228, w: 266, h: 296 },
      wall_window: { x: 1030, y: 228, w: 265, h: 297 },

      well: { x: 265, y: 496, w: 154, h: 225 },
      flower_box: { x: 491, y: 573, w: 159, h: 149 },
      rug: { x: 699, y: 591, w: 237, h: 131 },
      wall_lantern: { x: 984, y: 559, w: 94, h: 138 },
    },
  },

  // Thú cưng, tổ ong, cây táo, cây chanh, giàn đèn dây, xe đẩy nước ép
  petsAndUpgrades: {
    id: 'petsAndUpgrades',
    src: '/assets/aistudio/image_2284e359.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    bgMode: 'flood',
    bgTolerance: 28,
    cleanCornerWatermark: true,
    rects: {
      cat_sit: { x: 80, y: 75, w: 172, h: 247 },
      cat_sleep: { x: 284, y: 75, w: 271, h: 247 },
      corgi: { x: 597, y: 75, w: 177, h: 247 },
      lucky_cat: { x: 810, y: 75, w: 213, h: 247 },
      beehive: { x: 1063, y: 75, w: 235, h: 247 },

      apple_tree: { x: 51, y: 374, w: 273, h: 344 },
      lemon_tree: { x: 378, y: 374, w: 260, h: 344 },
      string_lights: { x: 681, y: 374, w: 305, h: 344 },
      juice_cart: { x: 1028, y: 374, w: 256, h: 344 },
    },
  },

  // Bộ UI gỗ: Bảng nấu ăn, 3 phiếu gọi món, Cửa hàng, nút gỗ, thanh 5 sao, bong bóng phản ứng
  uiPanels: {
    id: 'uiPanels',
    src: '/assets/aistudio/image_c4e60c36.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    bgMode: 'flood',
    bgTolerance: 28,
    cleanCornerWatermark: true,
    rects: {
      cooking_board: { x: 83, y: 56, w: 509, h: 348 },
      ticket_green: { x: 652, y: 56, w: 189, h: 348 },
      ticket_yellow: { x: 860, y: 56, w: 189, h: 348 },
      ticket_red: { x: 1069, y: 56, w: 189, h: 348 },
      shop_board: { x: 83, y: 421, w: 509, h: 292 },
      btn_wood: { x: 652, y: 432, w: 275, h: 75 },
      btn_wood_alt: { x: 652, y: 518, w: 275, h: 75 },
      btn_wood_gold: { x: 955, y: 432, w: 303, h: 75 },
      btn_wood_gold_alt: { x: 955, y: 518, w: 303, h: 75 },
      five_stars: { x: 652, y: 614, w: 300, h: 87 },
      bubble_heart: { x: 996, y: 619, w: 79, h: 77 },
      bubble_wait: { x: 1087, y: 619, w: 80, h: 77 },
      bubble_angry: { x: 1179, y: 610, w: 79, h: 86 },
    },
  },

  // Bảng Tổng kết cúp vàng + Bồn rửa chén, Chồng đĩa bẩn, Thùng rác ủ + VFX tương tác
  summaryAndSink: {
    id: 'summaryAndSink',
    src: '/assets/aistudio/image_dee4bde7.png',
    sheetWidth: 1344,
    sheetHeight: 756,
    bgMode: 'flood',
    bgTolerance: 28,
    cleanCornerWatermark: true,
    rects: {
      summary_board: { x: 83, y: 55, w: 509, h: 444 },
      sink: { x: 660, y: 55, w: 307, h: 444 },
      dirty_plates: { x: 974, y: 55, w: 125, h: 444 },
      compost_bin: { x: 1115, y: 55, w: 149, h: 444 },

      vfx_water_0: { x: 148, y: 560, w: 62, h: 66 },
      vfx_water_1: { x: 215, y: 560, w: 54, h: 66 },
      vfx_water_2: { x: 78, y: 634, w: 62, h: 64 },
      vfx_water_3: { x: 145, y: 634, w: 62, h: 64 },

      vfx_fire_0: { x: 392, y: 626, w: 54, h: 74 },
      vfx_fire_1: { x: 458, y: 560, w: 54, h: 140 },
      vfx_fire_2: { x: 525, y: 560, w: 54, h: 140 },
      vfx_fire_3: { x: 591, y: 560, w: 54, h: 140 },

      vfx_sparkle_0: { x: 698, y: 560, w: 60, h: 66 },
      vfx_sparkle_1: { x: 764, y: 560, w: 62, h: 66 },
      vfx_sparkle_2: { x: 831, y: 560, w: 60, h: 66 },
      vfx_sparkle_3: { x: 698, y: 634, w: 60, h: 64 },

      vfx_heart_0: { x: 1011, y: 560, w: 55, h: 64 },
      vfx_heart_1: { x: 1077, y: 560, w: 55, h: 64 },
      vfx_coin_0: { x: 1011, y: 634, w: 52, h: 64 },
      vfx_coin_1: { x: 1076, y: 634, w: 60, h: 64 },
    },
  },
};
