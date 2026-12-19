import { SPRITE_GRID_CONFIGS, SPRITE_RECT_COLLECTIONS } from './spriteConfig';
import { convertDarkPanelToVfx, sliceGridSheet, sliceRectCollection } from './spriteSlicer';

export type Direction = 'down' | 'up' | 'left' | 'right';
export type ChefActionKind = 'water' | 'till' | 'cook' | 'harvest';
export type CustomerKind = 'girl' | 'hiker' | 'boy' | 'grandma';
export type CustomerAnimState = 'walk' | 'sit' | 'happy' | 'angry';
export type CropKind = 'strawberry' | 'carrot' | 'tomato' | 'wheat';
export type SoilState = 'unplowed' | 'dry' | 'watered' | 'fertilized';

export type MobileActionIconId = 'till' | 'water' | 'harvest' | 'cook' | 'serve' | 'wash';
export type HudIconId = 'sun' | 'sunset' | 'moon' | 'rain' | 'settings' | 'audio';

export type FarmIconId =
  | 'seed_strawberry'
  | 'seed_carrot'
  | 'seed_tomato'
  | 'seed_wheat'
  | 'fertilizer'
  | 'watering_can'
  | 'strawberry'
  | 'carrot'
  | 'tomato'
  | 'wheat'
  | 'egg'
  | 'milk';

export type DishSpriteId =
  | 'strawberry_cake'
  | 'carrot_soup'
  | 'tomato_salad'
  | 'bread'
  | 'breakfast'
  | 'strawberry_juice'
  | 'pizza'
  | 'spaghetti'
  | 'burger'
  | 'pancake'
  | 'curry'
  | 'steak'
  | 'apple_pie'
  | 'parfait'
  | 'iced_coffee'
  | 'lemonade'
  | 'fruit_tart'
  | 'matcha_cookie';

export interface TycoonAssets {
  chefMove: Record<
    Direction,
    {
      idle: HTMLCanvasElement[];
      walk: HTMLCanvasElement[];
      carry: HTMLCanvasElement[];
    }
  >;
  chefAction: Record<ChefActionKind, HTMLCanvasElement[]>;
  customers: Record<CustomerKind, Record<CustomerAnimState, HTMLCanvasElement>>;
  portraits: {
    chefNormal: string;
    chefSparkle: string;
    girl: string;
    hiker: string;
    boy: string;
    grandma: string;
  };
  soil: Record<SoilState, HTMLCanvasElement>;
  crops: Record<CropKind, HTMLCanvasElement[]>;
  farmToolsAndAnimals: {
    wateringCan: HTMLCanvasElement;
    harvestBasket: HTMLCanvasElement;
    hen: HTMLCanvasElement;
    cow: HTMLCanvasElement;
  };
  farmIcons: Record<FarmIconId, { canvas: HTMLCanvasElement; url: string }>;
  dishes: Record<DishSpriteId, { canvas: HTMLCanvasElement; url: string }>;
  kitchenProps: {
    brickStove: HTMLCanvasElement;
    prepCounter: HTMLCanvasElement;
    cashRegister: HTMLCanvasElement;
    spiceRack: HTMLCanvasElement;
    menuBoard: HTMLCanvasElement;
    roundTableEmpty: HTMLCanvasElement;
    roundTableServed: HTMLCanvasElement;
    boothTable: HTMLCanvasElement;
    pottedPlant: HTMLCanvasElement;
    sink: HTMLCanvasElement;
    dirtyPlates: HTMLCanvasElement;
    compostBin: HTMLCanvasElement;
  };
  exterior: {
    restaurantDay: HTMLCanvasElement;
    restaurantNight: HTMLCanvasElement;
    chickenCoop: HTMLCanvasElement;
    cowBarn: HTMLCanvasElement;
    flowerArch: HTMLCanvasElement;
    umbrellaTable: HTMLCanvasElement;
    deliveryCrate: HTMLCanvasElement;
  };
  tiles: {
    grass: HTMLCanvasElement;
    grassFlower: HTMLCanvasElement;
    stoneTile: HTMLCanvasElement;
    dirtTile: HTMLCanvasElement;
    fenceGate: HTMLCanvasElement;
    woodFloor: HTMLCanvasElement;
    kitchenFloor: HTMLCanvasElement;
    wallCorner: HTMLCanvasElement;
    wallWindow: HTMLCanvasElement;
    well: HTMLCanvasElement;
    flowerBox: HTMLCanvasElement;
    rug: HTMLCanvasElement;
    wallLantern: HTMLCanvasElement;
  };
  petsAndUpgrades: {
    catSit: HTMLCanvasElement;
    catSleep: HTMLCanvasElement;
    corgi: HTMLCanvasElement;
    luckyCat: HTMLCanvasElement;
    beehive: HTMLCanvasElement;
    appleTree: HTMLCanvasElement;
    lemonTree: HTMLCanvasElement;
    stringLights: HTMLCanvasElement;
    juiceCart: HTMLCanvasElement;
  };
  sky: {
    morning: HTMLCanvasElement;
    sunset: HTMLCanvasElement;
    dusk: HTMLCanvasElement;
    night: HTMLCanvasElement;
  };
  weatherVfx: {
    rain: HTMLCanvasElement[];
    wind: HTMLCanvasElement[];
    fireflies: HTMLCanvasElement[];
    snow: HTMLCanvasElement[];
  };
  fx: {
    water: HTMLCanvasElement[];
    fire: HTMLCanvasElement[];
    sparkle: HTMLCanvasElement[];
    hearts: HTMLCanvasElement[];
    coins: HTMLCanvasElement[];
  };
  ui: {
    cookingBoardUrl: string;
    shopBoardUrl: string;
    summaryBoardUrl: string;
    fiveStarsUrl: string;
    ticketUrls: {
      green: string;
      yellow: string;
      red: string;
    };
    btnWoodUrl: string;
    btnWoodGoldUrl: string;
    actionButtons: Record<MobileActionIconId, string>;
    hudIcons: Record<HudIconId, string>;
    bubbles: {
      heart: HTMLCanvasElement;
      wait: HTMLCanvasElement;
      angry: HTMLCanvasElement;
    };
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Không thể tải ảnh: ${src}`));
    img.src = src;
  });
}

function toDataUrl(canvas: HTMLCanvasElement): string {
  return canvas.toDataURL('image/png');
}

let cachedAssets: TycoonAssets | null = null;
let loadingPromise: Promise<TycoonAssets> | null = null;

export async function loadAllTycoonAssets(
  onProgress?: (loaded: number, total: number) => void
): Promise<TycoonAssets> {
  if (cachedAssets) return cachedAssets;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    const gridEntries = Object.entries(SPRITE_GRID_CONFIGS);
    const rectEntries = Object.entries(SPRITE_RECT_COLLECTIONS);
    const total = gridEntries.length + rectEntries.length;
    let loaded = 0;

    const images = new Map<string, HTMLImageElement>();
    await Promise.all([
      ...gridEntries.map(async ([key, cfg]) => {
        const img = await loadImage(cfg.src);
        images.set(key, img);
        loaded++;
        onProgress?.(loaded, total);
      }),
      ...rectEntries.map(async ([key, cfg]) => {
        const img = await loadImage(cfg.src);
        images.set(key, img);
        loaded++;
        onProgress?.(loaded, total);
      }),
    ]);

    const chefMoveGrid = sliceGridSheet(images.get('chefMove')!, SPRITE_GRID_CONFIGS.chefMove);
    const chefActionGrid = sliceGridSheet(images.get('chefAction')!, SPRITE_GRID_CONFIGS.chefAction);
    const customersGrid = sliceGridSheet(images.get('customers')!, SPRITE_GRID_CONFIGS.customers);
    const portraitsGrid = sliceGridSheet(images.get('portraits')!, SPRITE_GRID_CONFIGS.portraits);
    const farmIconsGrid = sliceGridSheet(images.get('farmIcons')!, SPRITE_GRID_CONFIGS.farmIcons);
    const dishesExtraGrid = sliceGridSheet(images.get('dishesExtra')!, SPRITE_GRID_CONFIGS.dishesExtra);
    const skyWeatherGrid = sliceGridSheet(images.get('skyWeather')!, SPRITE_GRID_CONFIGS.skyWeather);
    const mobileBtnsGrid = sliceGridSheet(images.get('mobileButtons')!, SPRITE_GRID_CONFIGS.mobileButtons);

    const farmCropsRects = sliceRectCollection(images.get('farmCrops')!, SPRITE_RECT_COLLECTIONS.farmCrops);
    const dishesBaseRects = sliceRectCollection(images.get('dishesBase')!, SPRITE_RECT_COLLECTIONS.dishesBase);
    const exteriorRects = sliceRectCollection(images.get('exteriorProps')!, SPRITE_RECT_COLLECTIONS.exteriorProps);
    const tilesRects = sliceRectCollection(images.get('tilesAndDecor')!, SPRITE_RECT_COLLECTIONS.tilesAndDecor);
    const petsRects = sliceRectCollection(images.get('petsAndUpgrades')!, SPRITE_RECT_COLLECTIONS.petsAndUpgrades);
    const uiRects = sliceRectCollection(images.get('uiPanels')!, SPRITE_RECT_COLLECTIONS.uiPanels);
    const summaryRects = sliceRectCollection(images.get('summaryAndSink')!, SPRITE_RECT_COLLECTIONS.summaryAndSink);

    const dirs: Direction[] = ['down', 'up', 'left', 'right'];
    const chefMove = {} as TycoonAssets['chefMove'];
    dirs.forEach((d, idx) => {
      const r = chefMoveGrid[idx];
      chefMove[d] = {
        idle: [r[0], r[1]],
        walk: [r[2], r[3], r[4], r[5]],
        carry: [r[6], r[7]],
      };
    });

    const chefAction: TycoonAssets['chefAction'] = {
      water: chefActionGrid[0],
      till: chefActionGrid[1],
      cook: chefActionGrid[2],
      harvest: chefActionGrid[3],
    };

    const customerKinds: CustomerKind[] = ['girl', 'hiker', 'boy', 'grandma'];
    const customers = {} as TycoonAssets['customers'];
    customerKinds.forEach((k, idx) => {
      const row = customersGrid[idx];
      customers[k] = {
        walk: row[0],
        sit: row[1],
        happy: row[2],
        angry: row[3],
      };
    });

    const farmIconOrder: FarmIconId[] = [
      'seed_strawberry',
      'seed_carrot',
      'seed_tomato',
      'seed_wheat',
      'fertilizer',
      'watering_can',
      'strawberry',
      'carrot',
      'tomato',
      'wheat',
      'egg',
      'milk',
    ];
    const farmIcons = {} as TycoonAssets['farmIcons'];
    farmIconOrder.forEach((id, i) => {
      const r = i < 6 ? 0 : 1;
      const c = i % 6;
      const canvas = farmIconsGrid[r][c];
      farmIcons[id] = { canvas, url: toDataUrl(canvas) };
    });

    const dishes = {
      strawberry_cake: { canvas: dishesBaseRects.dish_strawberry_cake, url: toDataUrl(dishesBaseRects.dish_strawberry_cake) },
      carrot_soup: { canvas: dishesBaseRects.dish_carrot_soup, url: toDataUrl(dishesBaseRects.dish_carrot_soup) },
      tomato_salad: { canvas: dishesBaseRects.dish_tomato_salad, url: toDataUrl(dishesBaseRects.dish_tomato_salad) },
      bread: { canvas: dishesBaseRects.dish_bread, url: toDataUrl(dishesBaseRects.dish_bread) },
      breakfast: { canvas: dishesBaseRects.dish_breakfast, url: toDataUrl(dishesBaseRects.dish_breakfast) },
      strawberry_juice: { canvas: dishesBaseRects.dish_strawberry_juice, url: toDataUrl(dishesBaseRects.dish_strawberry_juice) },
      pizza: { canvas: dishesExtraGrid[0][0], url: toDataUrl(dishesExtraGrid[0][0]) },
      spaghetti: { canvas: dishesExtraGrid[0][1], url: toDataUrl(dishesExtraGrid[0][1]) },
      burger: { canvas: dishesExtraGrid[0][2], url: toDataUrl(dishesExtraGrid[0][2]) },
      pancake: { canvas: dishesExtraGrid[0][3], url: toDataUrl(dishesExtraGrid[0][3]) },
      curry: { canvas: dishesExtraGrid[0][4], url: toDataUrl(dishesExtraGrid[0][4]) },
      steak: { canvas: dishesExtraGrid[0][5], url: toDataUrl(dishesExtraGrid[0][5]) },
      apple_pie: { canvas: dishesExtraGrid[1][0], url: toDataUrl(dishesExtraGrid[1][0]) },
      parfait: { canvas: dishesExtraGrid[1][1], url: toDataUrl(dishesExtraGrid[1][1]) },
      iced_coffee: { canvas: dishesExtraGrid[1][2], url: toDataUrl(dishesExtraGrid[1][2]) },
      lemonade: { canvas: dishesExtraGrid[1][3], url: toDataUrl(dishesExtraGrid[1][3]) },
      fruit_tart: { canvas: dishesExtraGrid[1][4], url: toDataUrl(dishesExtraGrid[1][4]) },
      matcha_cookie: { canvas: dishesExtraGrid[1][5], url: toDataUrl(dishesExtraGrid[1][5]) },
    } satisfies TycoonAssets['dishes'];

    const actionIds: MobileActionIconId[] = ['till', 'water', 'harvest', 'cook', 'serve', 'wash'];
    const actionButtons = {} as Record<MobileActionIconId, string>;
    actionIds.forEach((id, i) => {
      actionButtons[id] = toDataUrl(mobileBtnsGrid[0][i]);
    });

    const hudIds: HudIconId[] = ['sun', 'sunset', 'moon', 'rain', 'settings', 'audio'];
    const hudIcons = {} as Record<HudIconId, string>;
    hudIds.forEach((id, i) => {
      hudIcons[id] = toDataUrl(mobileBtnsGrid[1][i]);
    });

    const assets: TycoonAssets = {
      chefMove,
      chefAction,
      customers,
      portraits: {
        chefNormal: toDataUrl(portraitsGrid[0][0]),
        chefSparkle: toDataUrl(portraitsGrid[0][1]),
        girl: toDataUrl(portraitsGrid[0][2]),
        hiker: toDataUrl(portraitsGrid[1][0]),
        boy: toDataUrl(portraitsGrid[1][1]),
        grandma: toDataUrl(portraitsGrid[1][2]),
      },
      soil: {
        unplowed: farmCropsRects.soil_unplowed,
        dry: farmCropsRects.soil_dry,
        watered: farmCropsRects.soil_watered,
        fertilized: farmCropsRects.soil_fertilized,
      },
      crops: {
        strawberry: [
          farmCropsRects.strawberry_0,
          farmCropsRects.strawberry_1,
          farmCropsRects.strawberry_2,
          farmCropsRects.strawberry_3,
        ],
        carrot: [
          farmCropsRects.carrot_0,
          farmCropsRects.carrot_1,
          farmCropsRects.carrot_2,
          farmCropsRects.carrot_3,
        ],
        tomato: [
          farmCropsRects.tomato_0,
          farmCropsRects.tomato_1,
          farmCropsRects.tomato_2,
          farmCropsRects.tomato_3,
        ],
        wheat: [
          farmCropsRects.wheat_0,
          farmCropsRects.wheat_1,
          farmCropsRects.wheat_2,
          farmCropsRects.wheat_3,
        ],
      },
      farmToolsAndAnimals: {
        wateringCan: farmCropsRects.watering_can,
        harvestBasket: farmCropsRects.harvest_basket,
        hen: farmCropsRects.hen,
        cow: farmCropsRects.cow,
      },
      farmIcons,
      dishes,
      kitchenProps: {
        brickStove: dishesBaseRects.brick_stove,
        prepCounter: dishesBaseRects.prep_counter,
        cashRegister: dishesBaseRects.cash_register,
        spiceRack: dishesBaseRects.spice_rack,
        menuBoard: dishesBaseRects.menu_board,
        roundTableEmpty: dishesBaseRects.round_table_empty,
        roundTableServed: dishesBaseRects.round_table_served,
        boothTable: dishesBaseRects.booth_table,
        pottedPlant: dishesBaseRects.potted_plant,
        sink: summaryRects.sink,
        dirtyPlates: summaryRects.dirty_plates,
        compostBin: summaryRects.compost_bin,
      },
      exterior: {
        restaurantDay: exteriorRects.restaurant_day,
        restaurantNight: exteriorRects.restaurant_night,
        chickenCoop: exteriorRects.chicken_coop,
        cowBarn: exteriorRects.cow_barn,
        flowerArch: exteriorRects.flower_arch,
        umbrellaTable: exteriorRects.umbrella_table,
        deliveryCrate: exteriorRects.delivery_crate,
      },
      tiles: {
        grass: tilesRects.grass,
        grassFlower: tilesRects.grass_flower,
        stoneTile: tilesRects.stone_tile,
        dirtTile: tilesRects.dirt_tile,
        fenceGate: tilesRects.fence_gate,
        woodFloor: tilesRects.wood_floor,
        kitchenFloor: tilesRects.kitchen_floor,
        wallCorner: tilesRects.wall_corner,
        wallWindow: tilesRects.wall_window,
        well: tilesRects.well,
        flowerBox: tilesRects.flower_box,
        rug: tilesRects.rug,
        wallLantern: tilesRects.wall_lantern,
      },
      petsAndUpgrades: {
        catSit: petsRects.cat_sit,
        catSleep: petsRects.cat_sleep,
        corgi: petsRects.corgi,
        luckyCat: petsRects.lucky_cat,
        beehive: petsRects.beehive,
        appleTree: petsRects.apple_tree,
        lemonTree: petsRects.lemon_tree,
        stringLights: petsRects.string_lights,
        juiceCart: petsRects.juice_cart,
      },
      sky: {
        morning: skyWeatherGrid[0][0],
        sunset: skyWeatherGrid[0][1],
        dusk: skyWeatherGrid[0][2],
        night: skyWeatherGrid[0][3],
      },
      weatherVfx: {
        rain: skyWeatherGrid[1].map((c) => convertDarkPanelToVfx(c, 42)),
        wind: skyWeatherGrid[2].map((c) => convertDarkPanelToVfx(c, 44)),
        fireflies: [
          convertDarkPanelToVfx(skyWeatherGrid[3][0], 38),
          convertDarkPanelToVfx(skyWeatherGrid[3][1], 38),
        ],
        snow: [
          convertDarkPanelToVfx(skyWeatherGrid[3][2], 38),
          convertDarkPanelToVfx(skyWeatherGrid[3][3], 38),
        ],
      },
      fx: {
        water: [
          summaryRects.vfx_water_0,
          summaryRects.vfx_water_1,
          summaryRects.vfx_water_2,
          summaryRects.vfx_water_3,
        ],
        fire: [
          summaryRects.vfx_fire_0,
          summaryRects.vfx_fire_1,
          summaryRects.vfx_fire_2,
          summaryRects.vfx_fire_3,
        ],
        sparkle: [
          summaryRects.vfx_sparkle_0,
          summaryRects.vfx_sparkle_1,
          summaryRects.vfx_sparkle_2,
          summaryRects.vfx_sparkle_3,
        ],
        hearts: [summaryRects.vfx_heart_0, summaryRects.vfx_heart_1],
        coins: [summaryRects.vfx_coin_0, summaryRects.vfx_coin_1],
      },
      ui: {
        cookingBoardUrl: '',
        shopBoardUrl: '',
        summaryBoardUrl: '',
        fiveStarsUrl: '',
        ticketUrls: {
          green: '',
          yellow: '',
          red: '',
        },
        btnWoodUrl: '',
        btnWoodGoldUrl: '',
        actionButtons,
        hudIcons,
        bubbles: {
          heart: uiRects.bubble_heart,
          wait: uiRects.bubble_wait,
          angry: uiRects.bubble_angry,
        },
      },
    };

    cachedAssets = assets;
    return assets;
  })();

  return loadingPromise;
}
