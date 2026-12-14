import type { VipGearSetId } from '../fighters/VipGear3D';
import type { StreetPropSetId } from '../fighters/StreetProps3D';
import { getCostumeCopy, type UiLang } from '../core/i18n';

export type FabricPattern =
  | 'cotton'
  | 'ojol'
  | 'fleece'
  | 'batik'
  | 'denim'
  | 'pangsi'
  | 'leather'
  | 'techwear'
  | 'canvas'
  | 'wool'
  | 'varsity'
  | 'tracksuit'
  | 'jersey'
  | 'suit'
  | 'punk'
  | 'mechanic'
  | 'cyber'
  | 'barongsai'
  | 'wayang'
  | 'samurai'
  | 'gold24k'
  | 'iron_armor'
  | 'arachnid_web'
  | 'sentinel_hero'
  | 'bakso_apron'
  | 'sarung_koko'
  | 'pawang_robe'
  | 'oyen_hoodie'
  | 'hansip_tactical'
  | 'jukir_vest'
  | 'warkop_apron'
  | 'pocong_hoodie'
  | 'warteg_apron'
  | 'sultan_fest';

export type GearKey =
  | 'LongSleeves'
  | 'Helmet_Ojol'
  | 'Hood'
  | 'NeckGaiter'
  | 'JacketCollar'
  | 'SlingBag'
  | 'Gloves'
  | 'HandWraps'
  | 'KnuckleRings'
  | 'WaistSash'
  | 'CoatTails';

export type HeadAccessoryKey =
  | 'shades'
  | 'bandana'
  | 'cap'
  | 'headphones'
  | 'beanie'
  | 'cyber_visor';

export type PantsStyle = 'cargo' | 'long' | 'jeans' | 'track' | 'shorts' | 'boxer' | 'muaythai';
export type ShoeStyle =
  | 'sneakers'
  | 'skate'
  | 'hightops'
  | 'runners'
  | 'cyber_kicks'
  | 'loafers'
  | 'boxing_boots'
  | 'combat_boots'
  | 'sandals'
  | 'barefoot';

export const PANTS_STYLE_OPTIONS: { id: PantsStyle; label: string }[] = [
  { id: 'cargo', label: 'Cargo Pants' },
  { id: 'long', label: 'Street Chinos' },
  { id: 'jeans', label: 'Denim Jeans' },
  { id: 'track', label: 'Track Joggers' },
  { id: 'shorts', label: 'Street Shorts' },
  { id: 'boxer', label: 'Boxer Trunks' },
  { id: 'muaythai', label: 'Muay Thai Shorts' },
];

export const SHOE_STYLE_OPTIONS: { id: ShoeStyle; label: string }[] = [
  { id: 'sneakers', label: 'Street Sneakers' },
  { id: 'skate', label: 'Skate Low-Tops' },
  { id: 'hightops', label: 'Retro High-Tops' },
  { id: 'runners', label: 'Tech Runners' },
  { id: 'cyber_kicks', label: 'Cyber Kicks' },
  { id: 'loafers', label: 'Boss Loafers' },
  { id: 'boxing_boots', label: 'Boxing Boots' },
  { id: 'combat_boots', label: 'Combat Boots' },
  { id: 'sandals', label: 'Street Slides' },
  { id: 'barefoot', label: 'Foot Wraps' },
];

export interface Special3DGearOption {
  kind: 'prop' | 'vip';
  id: StreetPropSetId | VipGearSetId;
  label: string;
}

export const SPECIAL_3D_GEAR_OPTIONS: Special3DGearOption[] = [
  { kind: 'prop', id: 'bakso_chef', label: 'Chef Bakso 3D' },
  { kind: 'prop', id: 'peci_sultan', label: 'Peci & Sarung 3D' },
  { kind: 'prop', id: 'pawang_bowl', label: 'Pawang Hujan 3D' },
  { kind: 'prop', id: 'cat_oyen', label: 'Kepala & Ekor Oyen' },
  { kind: 'prop', id: 'hansip_cap', label: 'Helm & Pentungan Hansip' },
  { kind: 'prop', id: 'jukir_vest', label: 'Topi & Bendera Jukir' },
  { kind: 'prop', id: 'warkop_barista', label: 'Peci & Gelas Warkop' },
  { kind: 'prop', id: 'pocong_street', label: 'Tali Pocong Gaul' },
  { kind: 'prop', id: 'warteg_king', label: 'Wajan & Spatula Warteg' },
  { kind: 'prop', id: 'sultan_festival', label: 'Mahkota Sultan 3D' },
  { kind: 'vip', id: 'barongsai', label: '★ Barongsai 3D' },
  { kind: 'vip', id: 'gatotkaca', label: '★ Sayap Gatotkaca' },
  { kind: 'vip', id: 'oni_shogun', label: '★ Oni & Katana' },
  { kind: 'vip', id: 'iron_striker', label: '⚡ Armor MK-88' },
  { kind: 'vip', id: 'street_arachnid', label: '⚡ Topeng Laba-Laba' },
  { kind: 'vip', id: 'captain_sentinel', label: '⚡ Helm & Perisai' },
  { kind: 'vip', id: 'gold_sovereign', label: '★ Aura 24K Gold' },
];

export interface CostumeExtras {
  hood?: boolean;
  reflectiveStripes?: boolean;
  slingPouch?: boolean;
  openShirtOverSinglet?: boolean;
  waistSash?: boolean;
  sleeveless?: boolean;
  neckGaiter?: boolean;
  trenchTails?: boolean;
  handWraps?: string; // hex color
  fingerlessGloves?: boolean;
  zipperTrim?: boolean;
  knuckleRings?: boolean;
  helmetColor?: string;
  collarColor?: string;
  gloveColor?: string;
  bagColor?: string;
  headAccessories?: HeadAccessoryKey[];
  headAccessoryColor?: string;
  /** Explicit 3D Blender gear override (used by presets & Custom Studio). */
  gearKeys?: GearKey[];
  /** Exclusive custom-sculpted 3D mythic VIP headgear & chest/back gear set. */
  vipSet?: VipGearSetId;
  /** Fun sculpted 3D street headgear & back prop set (unlockable via Stages 11-15!). */
  propSet?: StreetPropSetId;
  /** Turns the entire fighter (skin, hands, hair, belt & outfit) into gleaming 24K solid gold! */
  fullGoldBody?: boolean;
}

export interface CostumeDefinition {
  id: string;
  name: string;
  subtitle: string;
  originTag: 'ID' | 'STREET' | 'CUSTOM' | 'VIP' | 'PRESTIGE';
  description: string;
  unlockHint: string;
  supporterOnly?: boolean;
  vipPack?: 'mythic_vip' | 'superhero_pack';
  pattern: FabricPattern;
  torsoColor: string;
  accentColor: string;
  undershirtColor?: string;
  pantsColor: string;
  pantsStyle?: PantsStyle;
  shoeColor: string;
  shoeStyle?: ShoeStyle;
  soleColor?: string;
  torsoRoughness: number;
  torsoMetalness: number;
  pantsRoughness: number;
  extras: CostumeExtras;
  isCustom?: boolean;
}

export const PATTERN_OPTIONS: { id: FabricPattern; label: string }[] = [
  { id: 'cotton', label: 'Street Tee' },
  { id: 'ojol', label: 'Ojol Rider' },
  { id: 'fleece', label: 'Pullover Hoodie' },
  { id: 'batik', label: 'Batik Parang' },
  { id: 'denim', label: 'Denim Trucker' },
  { id: 'pangsi', label: 'Pangsi Silat' },
  { id: 'leather', label: 'Biker Leather' },
  { id: 'techwear', label: 'Techwear Shell' },
  { id: 'canvas', label: 'Boxing Cut-Off' },
  { id: 'wool', label: 'Boss Overcoat' },
  { id: 'varsity', label: 'Varsity Jacket' },
  { id: 'tracksuit', label: 'Tracksuit' },
  { id: 'jersey', label: 'Street Jersey #10' },
  { id: 'suit', label: 'Yakuza Suit' },
  { id: 'punk', label: 'Studded Punk' },
  { id: 'mechanic', label: 'Bengkel Jacket' },
  { id: 'cyber', label: 'Neo Cyber' },
  { id: 'bakso_apron', label: 'Celemek Bakso' },
  { id: 'sarung_koko', label: 'Koko & Sarung' },
  { id: 'pawang_robe', label: 'Jubah Pawang' },
  { id: 'oyen_hoodie', label: 'Onesie Oyen' },
  { id: 'hansip_tactical', label: 'Seragam Hansip' },
  { id: 'jukir_vest', label: 'Rompi Jukir' },
  { id: 'warkop_apron', label: 'Apron Warkop' },
  { id: 'pocong_hoodie', label: 'Hoodie Pocong' },
  { id: 'warteg_apron', label: 'Setelan Warteg' },
  { id: 'sultan_fest', label: 'Jubah Sultan' },
  { id: 'barongsai', label: '★ Tunik Barongsai' },
  { id: 'wayang', label: '★ Zirah Gatotkaca' },
  { id: 'samurai', label: '★ Zirah Oni Shogun' },
  { id: 'iron_armor', label: '⚡ Armor MK-88' },
  { id: 'arachnid_web', label: '⚡ Suit Laba-Laba' },
  { id: 'sentinel_hero', label: '⚡ Suit Sentinel' },
  { id: 'gold24k', label: '★ Sovereign 24K' },
];

export const COSTUMES: CostumeDefinition[] = [
  {
    id: 'kaos-polos',
    name: 'Kaos Polos & Hand Wrap',
    subtitle: 'Starter Street Kit',
    originTag: 'ID',
    description:
      'Kaos oblong 35 ribuan pasar malem + perban tangan biar kelihatan jagoan.',
    unlockHint: 'Gratis dari awal',
    pattern: 'cotton',
    torsoColor: '#2d3035',
    accentColor: '#e2dfd7',
    pantsColor: '#3a3933',
    pantsStyle: 'cargo',
    shoeColor: '#222428',
    shoeStyle: 'sneakers',
    soleColor: '#eee9df',
    torsoRoughness: 0.92,
    torsoMetalness: 0.02,
    pantsRoughness: 0.9,
    extras: {
      handWraps: '#e8e4da',
      gearKeys: ['HandWraps'],
    },
  },
  {
    id: 'jaket-ojol',
    name: 'Jaket Ojol (Street Rider)',
    subtitle: 'Indonesian Night Rider',
    originTag: 'ID',
    description:
      'Jaket ojol kusem bau apek sisa narik ujan-ujanan, tapi anti masuk angin.',
    unlockHint: 'Menang 1x duel',
    pattern: 'ojol',
    torsoColor: '#009c1a',
    accentColor: '#edf7f0',
    undershirtColor: '#15181c',
    pantsColor: '#1e222b',
    pantsStyle: 'long',
    shoeColor: '#17191e',
    shoeStyle: 'runners',
    soleColor: '#e8ebe6',
    torsoRoughness: 0.62,
    torsoMetalness: 0.08,
    pantsRoughness: 0.88,
    extras: {
      reflectiveStripes: true,
      slingPouch: true,
      fingerlessGloves: true,
      zipperTrim: true,
      helmetColor: '#00aa13',
      collarColor: '#15181c',
      gloveColor: '#15181c',
      bagColor: '#15181c',
      gearKeys: ['LongSleeves', 'Helmet_Ojol', 'JacketCollar', 'SlingBag', 'Gloves'],
    },
  },
  {
    id: 'backstreet-hoodie',
    name: 'Backstreet Hoodie',
    subtitle: 'Heavyweight Fleece',
    originTag: 'STREET',
    description:
      'Hoodie item bau rokok warkop, kupluk naik otomatis merasa main character.',
    unlockHint: 'Menang dengan 45+ WPM',
    pattern: 'fleece',
    torsoColor: '#23262e',
    accentColor: '#ebe6d8',
    pantsColor: '#26282e',
    pantsStyle: 'track',
    shoeColor: '#18181b',
    shoeStyle: 'skate',
    soleColor: '#ece7dc',
    torsoRoughness: 0.96,
    torsoMetalness: 0.0,
    pantsRoughness: 0.94,
    extras: {
      hood: true,
      fingerlessGloves: true,
      gloveColor: '#191b20',
      gearKeys: ['LongSleeves', 'Hood', 'Gloves'],
    },
  },
  {
    id: 'batik-jalanan',
    name: 'Batik Jalanan',
    subtitle: 'Modern Street Batik',
    originTag: 'ID',
    description:
      'Kemeja batik kondangan dibuka kancingnya, kelar makan rendang langsung adu jotos.',
    unlockHint: 'Menang dengan akurasi 94%+',
    pattern: 'batik',
    torsoColor: '#4e2f1d',
    accentColor: '#d9a44e',
    undershirtColor: '#181a1f',
    pantsColor: '#262421',
    pantsStyle: 'long',
    shoeColor: '#2b2019',
    shoeStyle: 'loafers',
    soleColor: '#191614',
    torsoRoughness: 0.88,
    torsoMetalness: 0.03,
    pantsRoughness: 0.86,
    extras: {
      openShirtOverSinglet: true,
      handWraps: '#dfd8ca',
      gearKeys: ['HandWraps'],
    },
  },
  {
    id: 'denim-tongkrongan',
    name: 'Denim Anak Tongkrongan',
    subtitle: 'Distressed Raw Indigo',
    originTag: 'ID',
    description:
      'Jaket denim belel nggak pernah dicuci dari 2019, makin bau makin sakti.',
    unlockHint: '10 Kata Beruntun (Combo) tanpa typo',
    pattern: 'denim',
    torsoColor: '#2d4968',
    accentColor: '#d69f4c',
    undershirtColor: '#e3dccb',
    pantsColor: '#212328',
    pantsStyle: 'jeans',
    shoeColor: '#1e1f22',
    shoeStyle: 'skate',
    soleColor: '#ede8dc',
    torsoRoughness: 0.86,
    torsoMetalness: 0.05,
    pantsRoughness: 0.89,
    extras: {
      openShirtOverSinglet: true,
      collarColor: '#365678',
      handWraps: '#2c2c30',
      headAccessories: ['beanie'],
      headAccessoryColor: '#1e222b',
      gearKeys: ['LongSleeves', 'JacketCollar', 'HandWraps'],
    },
  },
  {
    id: 'street-jersey',
    name: 'Jersey Jalanan #10',
    subtitle: 'Kampung Futsal Kit',
    originTag: 'ID',
    description:
      'Jersey futsal KW nomor 10, ngakunya striker padahal napas udah ngos-ngosan.',
    unlockHint: 'Kalahkan Stage 2 — Joko "Kilat Ojol"',
    pattern: 'jersey',
    torsoColor: '#c92a2a',
    accentColor: '#f2c14e',
    undershirtColor: '#181a20',
    pantsColor: '#1c202a',
    pantsStyle: 'shorts',
    shoeColor: '#d83834',
    shoeStyle: 'runners',
    soleColor: '#f5f2eb',
    torsoRoughness: 0.8,
    torsoMetalness: 0.02,
    pantsRoughness: 0.86,
    extras: {
      handWraps: '#f0ece2',
      headAccessories: ['cap'],
      headAccessoryColor: '#1b1f29',
      gearKeys: ['HandWraps'],
    },
  },
  {
    id: 'varsity-gang',
    name: 'Varsity Anak Tongkrongan',
    subtitle: 'Old-School Letterman',
    originTag: 'STREET',
    description:
      'Jaket varsity anak nongkrong pojokan, gaya elit dompet pas-pasan.',
    unlockHint: 'Kalahkan Stage 4 — Dika "Skater"',
    pattern: 'varsity',
    torsoColor: '#6b1d28',
    accentColor: '#ece4d0',
    undershirtColor: '#1b1d22',
    pantsColor: '#232732',
    pantsStyle: 'jeans',
    shoeColor: '#6b1d28',
    shoeStyle: 'hightops',
    soleColor: '#f0eadb',
    torsoRoughness: 0.88,
    torsoMetalness: 0.02,
    pantsRoughness: 0.88,
    extras: {
      collarColor: '#1c1e24',
      handWraps: '#ece4d0',
      headAccessories: ['bandana', 'headphones'],
      headAccessoryColor: '#c92a2a',
      gearKeys: ['LongSleeves', 'JacketCollar', 'HandWraps'],
    },
  },
  {
    id: 'tracksuit-street',
    name: 'Tracksuit Street Runner',
    subtitle: 'Tri-Stripe Retro Sport',
    originTag: 'STREET',
    description:
      'Setelan tracksuit abang-abang lari pagi yang ujungnya malah beli bubur ayam.',
    unlockHint: 'Kalahkan Stage 5 — Bagas "Track"',
    pattern: 'tracksuit',
    torsoColor: '#1d447a',
    accentColor: '#f4f2eb',
    undershirtColor: '#14171f',
    pantsColor: '#193a69',
    pantsStyle: 'track',
    shoeColor: '#eae6dc',
    shoeStyle: 'runners',
    soleColor: '#1b1e26',
    torsoRoughness: 0.72,
    torsoMetalness: 0.04,
    pantsRoughness: 0.78,
    extras: {
      collarColor: '#1d447a',
      gloveColor: '#151820',
      gearKeys: ['LongSleeves', 'JacketCollar', 'Gloves'],
    },
  },
  {
    id: 'pangsi-silat',
    name: 'Pangsi Silat Hitam',
    subtitle: 'Traditional Street Silat',
    originTag: 'ID',
    description:
      'Baju pangsi item pendekar komplek, baru keluar gang udah pasang kuda-kuda.',
    unlockHint: '3x Perfect Parry dalam 1 match',
    pattern: 'pangsi',
    torsoColor: '#16171b',
    accentColor: '#8f1d1d',
    pantsColor: '#141518',
    pantsStyle: 'long',
    shoeColor: '#1a1a1d',
    shoeStyle: 'sandals',
    soleColor: '#17181c',
    torsoRoughness: 0.95,
    torsoMetalness: 0.02,
    pantsRoughness: 0.95,
    extras: {
      waistSash: true,
      handWraps: '#dad5cb',
      gearKeys: ['LongSleeves', 'WaistSash', 'HandWraps'],
    },
  },
  {
    id: 'mechanic-bengkel',
    name: 'Montir Bengkel Jalanan',
    subtitle: 'Heavy Grease Workwear',
    originTag: 'ID',
    description:
      'Baju montir belepotan oli gardan, mukul dikit berasa ditimpuk kunci inggris.',
    unlockHint: 'Menang 3x duel',
    pattern: 'mechanic',
    torsoColor: '#243447',
    accentColor: '#d95338',
    undershirtColor: '#1a1d22',
    pantsColor: '#22262e',
    pantsStyle: 'cargo',
    shoeColor: '#1e1b18',
    shoeStyle: 'combat_boots',
    soleColor: '#151311',
    torsoRoughness: 0.85,
    torsoMetalness: 0.06,
    pantsRoughness: 0.88,
    extras: {
      collarColor: '#1c2836',
      gloveColor: '#2e241d',
      headAccessories: ['bandana'],
      headAccessoryColor: '#243447',
      gearKeys: ['LongSleeves', 'JacketCollar', 'Gloves'],
    },
  },
  {
    id: 'midnight-biker',
    name: 'Midnight Biker Leather',
    subtitle: 'Scuffed Cowhide Jacket',
    originTag: 'STREET',
    description:
      'Jaket kulit motoran jam 2 pagi, gerah banget tapi demi gengsi gas terus.',
    unlockHint: 'Kalahkan Stage 7 atau menang rapi di mode Night',
    pattern: 'leather',
    torsoColor: '#17191f',
    accentColor: '#d4dce6',
    undershirtColor: '#2d313a',
    pantsColor: '#1d222c',
    pantsStyle: 'jeans',
    shoeColor: '#141211',
    shoeStyle: 'combat_boots',
    soleColor: '#121110',
    torsoRoughness: 0.42,
    torsoMetalness: 0.14,
    pantsRoughness: 0.86,
    extras: {
      zipperTrim: true,
      fingerlessGloves: true,
      collarColor: '#1e2129',
      gloveColor: '#121316',
      headAccessories: ['shades'],
      gearKeys: ['LongSleeves', 'JacketCollar', 'Gloves'],
    },
  },
  {
    id: 'punk-vest',
    name: 'Anarcho Punk Vest',
    subtitle: 'Studded Street Cut',
    originTag: 'STREET',
    description:
      'Rompi paku anak band bawah tanah, jangan dipeluk nanti bocor.',
    unlockHint: '18 Kata Beruntun (Combo) tanpa typo',
    pattern: 'punk',
    torsoColor: '#1a1a1f',
    accentColor: '#c92a2a',
    undershirtColor: '#2f3138',
    pantsColor: '#261a1d',
    pantsStyle: 'jeans',
    shoeColor: '#151518',
    shoeStyle: 'combat_boots',
    soleColor: '#111114',
    torsoRoughness: 0.6,
    torsoMetalness: 0.16,
    pantsRoughness: 0.88,
    extras: {
      sleeveless: true,
      knuckleRings: true,
      handWraps: '#1a1b20',
      gearKeys: ['HandWraps', 'KnuckleRings'],
    },
  },
  {
    id: 'techwear-parka',
    name: 'Rainproof Techwear Parka',
    subtitle: 'Matte DWR Shell',
    originTag: 'STREET',
    description:
      'Parka serba tali ala ninja cyberpunk, padahal cuma buat jajan ke minimarket.',
    unlockHint: 'Menang dengan akurasi 98%+',
    pattern: 'techwear',
    torsoColor: '#242930',
    accentColor: '#c8d7e6',
    pantsColor: '#1a1d21',
    pantsStyle: 'cargo',
    shoeColor: '#16181b',
    shoeStyle: 'cyber_kicks',
    soleColor: '#363b44',
    torsoRoughness: 0.5,
    torsoMetalness: 0.1,
    pantsRoughness: 0.72,
    extras: {
      hood: true,
      neckGaiter: true,
      slingPouch: true,
      fingerlessGloves: true,
      gloveColor: '#15171b',
      bagColor: '#1b1e23',
      gearKeys: ['LongSleeves', 'Hood', 'NeckGaiter', 'SlingBag', 'Gloves'],
    },
  },
  {
    id: 'boxing-cutoff',
    name: 'Underground Boxing Cut-Off',
    subtitle: 'Sleeveless Canvas Vest',
    originTag: 'STREET',
    description:
      'Kaos buntung gym garasi bau keringat murni + celana boxer siap baku hantam.',
    unlockHint: 'Kalahkan Stage 3 — Raka "Jab"',
    pattern: 'canvas',
    torsoColor: '#332f2b',
    accentColor: '#b52222',
    pantsColor: '#232428',
    pantsStyle: 'boxer',
    shoeColor: '#8d2424',
    shoeStyle: 'boxing_boots',
    soleColor: '#f2ece0',
    torsoRoughness: 0.91,
    torsoMetalness: 0.02,
    pantsRoughness: 0.88,
    extras: {
      sleeveless: true,
      handWraps: '#9d2525',
      gearKeys: ['HandWraps'],
    },
  },
  {
    id: 'muay-thai',
    name: 'Muay Thai Street Singlet',
    subtitle: 'Clinch & Knee Kit',
    originTag: 'STREET',
    description:
      'Singlet + celana pendek Muay Thai, nyeker di aspal bolong berasa biasa aja.',
    unlockHint: 'Kalahkan Stage 6 — Guntur "Bayangan"',
    pattern: 'canvas',
    torsoColor: '#1b2b48',
    accentColor: '#e5b23c',
    pantsColor: '#8d1d22',
    pantsStyle: 'muaythai',
    shoeColor: '#ece7dc',
    shoeStyle: 'barefoot',
    soleColor: '#c89570',
    torsoRoughness: 0.88,
    torsoMetalness: 0.04,
    pantsRoughness: 0.86,
    extras: {
      sleeveless: true,
      handWraps: '#ece7dc',
      headAccessories: ['bandana'],
      headAccessoryColor: '#e5b23c',
      gearKeys: ['HandWraps'],
    },
  },
  {
    id: 'cyber-ronin',
    name: 'Neo Jakarta Cyber Jacket',
    subtitle: 'Night-Pulse Tech Shell',
    originTag: 'STREET',
    description:
      'Jaket neon nyala-nyala kayak lampu kolong angkot, bikin musuh silau duluan.',
    unlockHint: 'Kalahkan Stage 8 — Kaito "Neon"',
    pattern: 'cyber',
    torsoColor: '#181e29',
    accentColor: '#38e8ff',
    undershirtColor: '#11141c',
    pantsColor: '#161a24',
    pantsStyle: 'track',
    shoeColor: '#12151d',
    shoeStyle: 'cyber_kicks',
    soleColor: '#38e8ff',
    torsoRoughness: 0.48,
    torsoMetalness: 0.16,
    pantsRoughness: 0.74,
    extras: {
      collarColor: '#181e29',
      gloveColor: '#131822',
      bagColor: '#161b26',
      headAccessories: ['cyber_visor'],
      headAccessoryColor: '#38e8ff',
      gearKeys: ['LongSleeves', 'JacketCollar', 'NeckGaiter', 'SlingBag', 'Gloves'],
    },
  },
  {
    id: 'yakuza-suit',
    name: 'Dragon White Boss Suit',
    subtitle: 'Tailored Underworld Suit',
    originTag: 'STREET',
    description:
      'Jas putih bos mafia bersih banget, kecipratan kuah soto dikit langsung ngamuk.',
    unlockHint: 'Kalahkan Stage 9 — Hendra "Soga"',
    pattern: 'suit',
    torsoColor: '#ebe6da',
    accentColor: '#9e1c24',
    undershirtColor: '#8c1820',
    pantsColor: '#e2dcd0',
    pantsStyle: 'long',
    shoeColor: '#1a1513',
    shoeStyle: 'loafers',
    soleColor: '#141110',
    torsoRoughness: 0.78,
    torsoMetalness: 0.05,
    pantsRoughness: 0.8,
    extras: {
      collarColor: '#ebe6da',
      knuckleRings: true,
      headAccessories: ['shades'],
      gearKeys: ['LongSleeves', 'JacketCollar', 'KnuckleRings'],
    },
  },
  {
    id: 'king-block-coat',
    name: 'King of the Block Coat',
    subtitle: 'Dampened Wool Overcoat',
    originTag: 'STREET',
    description:
      'Mantel panjang penguasa blok, baru jalan pelan warga udah auto minggir.',
    unlockHint: 'Kalahkan Boss Stage 10 atau tembus 85+ WPM',
    pattern: 'wool',
    torsoColor: '#1b1d23',
    accentColor: '#f0c451',
    undershirtColor: '#8c1d24',
    pantsColor: '#18181b',
    pantsStyle: 'long',
    shoeColor: '#1c1714',
    shoeStyle: 'loafers',
    soleColor: '#141110',
    torsoRoughness: 0.84,
    torsoMetalness: 0.06,
    pantsRoughness: 0.85,
    extras: {
      trenchTails: true,
      openShirtOverSinglet: true,
      collarColor: '#252831',
      knuckleRings: true,
      gearKeys: ['LongSleeves', 'JacketCollar', 'CoatTails', 'KnuckleRings'],
    },
  },
  // ---------- PASAR MALAM STREET LEGENDS (Stages 11-15 — Unique, Funny & Custom 3D Props!) ----------
  {
    id: 'kang-bakso',
    name: 'Juragan Bakso Keliling',
    subtitle: 'Pasar Malam • Topi Koki + Centong Bakso 3D',
    originTag: 'ID',
    description:
      'Bawa centong kuah raksasa rapi di punggung ala pendekar—salah ketik satu huruf langsung disiram sambel rawit!',
    unlockHint: 'Kalahkan Stage 11 — Mamat "Bakso Urat"',
    pattern: 'bakso_apron',
    torsoColor: '#f5efe2',
    accentColor: '#d42626',
    undershirtColor: '#242730',
    pantsColor: '#262b36',
    pantsStyle: 'cargo',
    shoeColor: '#1f232b',
    shoeStyle: 'sandals',
    soleColor: '#f5efe2',
    torsoRoughness: 0.86,
    torsoMetalness: 0.03,
    pantsRoughness: 0.88,
    extras: {
      propSet: 'bakso_chef',
      handWraps: '#f5efe2',
      gearKeys: ['HandWraps'],
    },
  },
  {
    id: 'sultan-sarung',
    name: 'Sultan Sarung & Peci',
    subtitle: 'Pasar Malam • Peci Emas + Selempang Sarung 3D',
    originTag: 'ID',
    description:
      'Peci beludru rapi + sarung kotak-kotak diselempangin miring ala jawara Betawi—abis ronda langsung adu ketik!',
    unlockHint: 'Kalahkan Stage 12 — Bang Udin "Sarung Sakti"',
    pattern: 'sarung_koko',
    torsoColor: '#f4f0e6',
    accentColor: '#d9a432',
    undershirtColor: '#155939',
    pantsColor: '#166e46',
    pantsStyle: 'long',
    shoeColor: '#221c18',
    shoeStyle: 'sandals',
    soleColor: '#1a1715',
    torsoRoughness: 0.88,
    torsoMetalness: 0.04,
    pantsRoughness: 0.9,
    extras: {
      propSet: 'peci_sultan',
      handWraps: '#f4f0e6',
      gearKeys: ['LongSleeves', 'HandWraps'],
    },
  },
  {
    id: 'pawang-hujan',
    name: 'Dukun Pawang Hujan',
    subtitle: 'Pasar Malam • Caping Jimat + Mangkok Kuningan 3D',
    originTag: 'ID',
    description:
      'Caping bambu, jimat kertas, & mangkok kuningan + pemukul di punggung—hujan badai aja minggir apalagi lawan typo!',
    unlockHint: 'Kalahkan Stage 13 — Mbah Kilat "Pawang"',
    pattern: 'pawang_robe',
    torsoColor: '#1f2338',
    accentColor: '#f4c438',
    undershirtColor: '#a61c22',
    pantsColor: '#1a1d2e',
    pantsStyle: 'long',
    shoeColor: '#d9a432',
    shoeStyle: 'barefoot',
    soleColor: '#c89570',
    torsoRoughness: 0.84,
    torsoMetalness: 0.08,
    pantsRoughness: 0.88,
    extras: {
      propSet: 'pawang_bowl',
      waistSash: true,
      handWraps: '#f4c438',
      gearKeys: ['LongSleeves', 'WaistSash', 'HandWraps'],
    },
  },
  {
    id: 'kucing-oyen',
    name: 'Maskot Kucing Oyen',
    subtitle: 'Pasar Malam • Kepala Oyen Barbar + Ekor & Lonceng 3D',
    originTag: 'ID',
    description:
      'Kucing oyen barbar naik panggung festival! Nggak ada takutnya, musuh sekuat apa pun dikira kotak kardus.',
    unlockHint: 'Kalahkan Stage 14 — Si Oyen "Barbar"',
    pattern: 'oyen_hoodie',
    torsoColor: '#f28524',
    accentColor: '#fdf5e6',
    undershirtColor: '#b84812',
    pantsColor: '#f28524',
    pantsStyle: 'track',
    shoeColor: '#fdf5e6',
    shoeStyle: 'runners',
    soleColor: '#ff7da0',
    torsoRoughness: 0.9,
    torsoMetalness: 0.02,
    pantsRoughness: 0.9,
    extras: {
      propSet: 'cat_oyen',
      gloveColor: '#fdf5e6',
      gearKeys: ['LongSleeves', 'Gloves'],
    },
  },
  {
    id: 'komandan-hansip',
    name: 'Komandan Hansip 3000',
    subtitle: 'Pasar Malam Boss • Helm Hansip + Pentungan & HT 3D',
    originTag: 'ID',
    description:
      'Komandan pos ronda bersenjata pentungan kayu di punggung & HT di pinggang—sekali teriak keyboard lawan nge-lag!',
    unlockHint: 'Kalahkan Boss Stage 15 — Pak RT "Komandan TOA"',
    pattern: 'hansip_tactical',
    torsoColor: '#3b6e3c',
    accentColor: '#f4c438',
    undershirtColor: '#1b2b1c',
    pantsColor: '#2c542d',
    pantsStyle: 'cargo',
    shoeColor: '#18191d',
    shoeStyle: 'combat_boots',
    soleColor: '#111216',
    torsoRoughness: 0.82,
    torsoMetalness: 0.06,
    pantsRoughness: 0.86,
    extras: {
      propSet: 'hansip_cap',
      collarColor: '#3b6e3c',
      gloveColor: '#1b1e22',
      knuckleRings: true,
      gearKeys: ['LongSleeves', 'JacketCollar', 'Gloves', 'KnuckleRings'],
    },
  },
  // ---------- ACT III: LEGENDA KOTA & GRAND FESTIVAL (Stages 16-20!) ----------
  {
    id: 'kang-parkir',
    name: 'Jukir Sakti "Terus Mas"',
    subtitle: 'Stage 16 • Topi Rimba + Rompi Parkir & Tongkat Lalin 3D',
    originTag: 'ID',
    description:
      'Baru nyalain mesin udah nongol dari bayangan—tiap bunyi peluit parkir, kecepatan ketik langsung ngebut 2x lipat!',
    unlockHint: 'Kalahkan Stage 16 — Bang Somad "Terus Mas"',
    pattern: 'jukir_vest',
    torsoColor: '#ff6b1a',
    accentColor: '#e4f046',
    undershirtColor: '#1c212b',
    pantsColor: '#232936',
    pantsStyle: 'cargo',
    shoeColor: '#1c1f26',
    shoeStyle: 'sandals',
    soleColor: '#f2eadc',
    torsoRoughness: 0.72,
    torsoMetalness: 0.08,
    pantsRoughness: 0.88,
    extras: {
      propSet: 'jukir_vest',
      handWraps: '#f2eadc',
      gearKeys: ['HandWraps'],
    },
  },
  {
    id: 'pendekar-kopi',
    name: 'Barista Warkop 24 Jam',
    subtitle: 'Stage 17 • Kupluk + Kacamata Bulat & Termos Jadul 3D',
    originTag: 'ID',
    description:
      'Nggak pernah tidur sejak 2021, darahnya udah 80% kopi saset—ketikannya sekencang blender es warkop.',
    unlockHint: 'Kalahkan Stage 17 — Mas Rian "Kopi Tubruk"',
    pattern: 'warkop_apron',
    torsoColor: '#efe6d5',
    accentColor: '#d9a441',
    undershirtColor: '#4a2c1a',
    pantsColor: '#28221e',
    pantsStyle: 'jeans',
    shoeColor: '#3b2416',
    shoeStyle: 'sneakers',
    soleColor: '#f5efe2',
    torsoRoughness: 0.88,
    torsoMetalness: 0.03,
    pantsRoughness: 0.88,
    extras: {
      propSet: 'warkop_barista',
      handWraps: '#dfd4c0',
      gearKeys: ['LongSleeves', 'HandWraps'],
    },
  },
  {
    id: 'pocong-gaul',
    name: 'Hypebeast Pocong Street',
    subtitle: 'Stage 18 • Jambul Pocong 3D + Kacamata & Pita Merah',
    originTag: 'ID',
    description:
      'Pocong versi naik daun—pakai sneakers mahal & kacamata item, loncat-loncat sambil nyampah kombo ketik.',
    unlockHint: 'Kalahkan Stage 18 — Bang Poci "Loncat Kilat"',
    pattern: 'pocong_hoodie',
    torsoColor: '#f4eee0',
    accentColor: '#d92c2c',
    undershirtColor: '#1a1b20',
    pantsColor: '#ece5d5',
    pantsStyle: 'track',
    shoeColor: '#d92c2c',
    shoeStyle: 'runners',
    soleColor: '#ffffff',
    torsoRoughness: 0.92,
    torsoMetalness: 0.02,
    pantsRoughness: 0.92,
    extras: {
      propSet: 'pocong_street',
      handWraps: '#f4eee0',
      gearKeys: ['LongSleeves', 'HandWraps'],
    },
  },
  {
    id: 'koki-warteg',
    name: 'Raja Warteg Bahari',
    subtitle: 'Stage 19 • Ikat Kepala + Tameng Wajan Baja 3D',
    originTag: 'ID',
    description:
      'Tamengnya bukan vibranium tapi wajan besi 30 tahun—tahan api, tahan sambel, tahan segala kombo lawan!',
    unlockHint: 'Kalahkan Stage 19 — Cak Budi "Orek Tempe"',
    pattern: 'warteg_apron',
    torsoColor: '#1b65b8',
    accentColor: '#f4c438',
    undershirtColor: '#f7f4ec',
    pantsColor: '#1f2633',
    pantsStyle: 'cargo',
    shoeColor: '#1b1e24',
    shoeStyle: 'combat_boots',
    soleColor: '#15171c',
    torsoRoughness: 0.84,
    torsoMetalness: 0.06,
    pantsRoughness: 0.88,
    extras: {
      propSet: 'warteg_king',
      handWraps: '#f4c438',
      gearKeys: ['HandWraps'],
    },
  },
  {
    id: 'raja-pasar-malam',
    name: 'Sultan Agung Festival',
    subtitle: 'Boss Stage 20 • Mahkota Emas + Mantel & Lambang Surya 3D',
    originTag: 'ID',
    description:
      'Bos pamungkas 20 Stage! Pemilik seluruh ruko, parkiran, & bianglala—kalahkan dia untuk jadi legenda sejati.',
    unlockHint: 'Kalahkan Boss Stage 20 — Raja Jaya "Sultan Festival"',
    pattern: 'sultan_fest',
    torsoColor: '#1a1d36',
    accentColor: '#f6c438',
    undershirtColor: '#b81a24',
    pantsColor: '#16182c',
    pantsStyle: 'long',
    shoeColor: '#1b1824',
    shoeStyle: 'combat_boots',
    soleColor: '#f6c438',
    torsoRoughness: 0.56,
    torsoMetalness: 0.18,
    pantsRoughness: 0.68,
    extras: {
      propSet: 'sultan_festival',
      trenchTails: true,
      collarColor: '#f6c438',
      gloveColor: '#b81a24',
      knuckleRings: true,
      gearKeys: ['LongSleeves', 'JacketCollar', 'CoatTails', 'Gloves', 'KnuckleRings'],
    },
  },
  // ---------- EXCLUSIVE MYTHIC VIP COSTUMES (Saweria Rp 30.000 • Cosmetic Only!) ----------
  {
    id: 'barongsai-legend',
    name: 'Barongsai Raja',
    subtitle: 'Mythic VIP • 3D Lion Dance Mask & Mane',
    originTag: 'VIP',
    supporterOnly: true,
    vipPack: 'mythic_vip',
    description:
      'Kepala Barongsai 3D + aura api merah-emas, tiap nonjok musuh berasa dapat angpao segepok.',
    unlockHint: 'Saweria VIP Pack (Rp 30.000)',
    pattern: 'barongsai',
    torsoColor: '#b81820',
    accentColor: '#f4c438',
    undershirtColor: '#1a1112',
    pantsColor: '#a8151d',
    pantsStyle: 'long',
    shoeColor: '#9e141c',
    shoeStyle: 'sneakers',
    soleColor: '#f5efe2',
    torsoRoughness: 0.52,
    torsoMetalness: 0.16,
    pantsRoughness: 0.65,
    extras: {
      vipSet: 'barongsai',
      waistSash: true,
      knuckleRings: true,
      collarColor: '#f4c438',
      gearKeys: ['LongSleeves', 'WaistSash', 'KnuckleRings'],
    },
  },
  {
    id: 'gatotkaca-mech',
    name: 'Gatotkaca Besi',
    subtitle: 'Mythic VIP • Mahkota, Bintang Kotang & Wings',
    originTag: 'VIP',
    supporterOnly: true,
    vipPack: 'mythic_vip',
    description:
      'Otot kawat, sayap wayang 3D & aura petir biru-emas, musuh auto terbang ke kecamatan sebelah.',
    unlockHint: 'Saweria VIP Pack (Rp 30.000)',
    pattern: 'wayang',
    torsoColor: '#1a1d26',
    accentColor: '#f4c438',
    undershirtColor: '#12141b',
    pantsColor: '#1d1816',
    pantsStyle: 'long',
    shoeColor: '#1a1817',
    shoeStyle: 'combat_boots',
    soleColor: '#f4c438',
    torsoRoughness: 0.44,
    torsoMetalness: 0.24,
    pantsRoughness: 0.62,
    extras: {
      vipSet: 'gatotkaca',
      waistSash: true,
      knuckleRings: true,
      gloveColor: '#221f1c',
      gearKeys: ['LongSleeves', 'WaistSash', 'Gloves', 'KnuckleRings'],
    },
  },
  {
    id: 'oni-cyber-shogun',
    name: 'Cyber Oni Shogun',
    subtitle: 'Mythic VIP • Oni Mask, Kabuto & Twin Katanas',
    originTag: 'VIP',
    supporterOnly: true,
    vipPack: 'mythic_vip',
    description:
      'Topeng iblis, 2 katana & aura iblis neon, wibu akut level dewa siap nebas keyboard.',
    unlockHint: 'Saweria VIP Pack (Rp 30.000)',
    pattern: 'samurai',
    torsoColor: '#161822',
    accentColor: '#3ef5ff',
    undershirtColor: '#a61822',
    pantsColor: '#14161f',
    pantsStyle: 'track',
    shoeColor: '#14161e',
    shoeStyle: 'combat_boots',
    soleColor: '#3ef5ff',
    torsoRoughness: 0.46,
    torsoMetalness: 0.2,
    pantsRoughness: 0.68,
    extras: {
      vipSet: 'oni_shogun',
      trenchTails: true,
      knuckleRings: true,
      collarColor: '#161822',
      gloveColor: '#151720',
      gearKeys: ['LongSleeves', 'JacketCollar', 'CoatTails', 'Gloves', 'KnuckleRings'],
    },
  },
  // ---------- EXCLUSIVE SUPERHERO VIP PACK (Saweria Rp 35.000 • Cosmetic Only!) ----------
  {
    id: 'iron-striker',
    name: 'Armor Crimson MK-88',
    subtitle: 'Superhero VIP • Armor Merah-Emas, Reaktor & Aura Plasma',
    originTag: 'VIP',
    supporterOnly: true,
    vipPack: 'superhero_pack',
    description:
      'Armor besi miliarder merah-emas + reaktor dada nyala & jet punggung, nonjok rasa laser repulsor.',
    unlockHint: 'Saweria Superhero Pack (Rp 35.000)',
    pattern: 'iron_armor',
    torsoColor: '#b8161f',
    accentColor: '#f4c438',
    undershirtColor: '#1a1d26',
    pantsColor: '#a8141c',
    pantsStyle: 'long',
    shoeColor: '#9c121a',
    shoeStyle: 'combat_boots',
    soleColor: '#8ef7ff',
    torsoRoughness: 0.34,
    torsoMetalness: 0.32,
    pantsRoughness: 0.38,
    extras: {
      vipSet: 'iron_striker',
      knuckleRings: true,
      gloveColor: '#b8161f',
      gearKeys: ['LongSleeves', 'Gloves', 'KnuckleRings'],
    },
  },
  {
    id: 'street-arachnid',
    name: 'Laba-Laba Jalanan',
    subtitle: 'Superhero VIP • Topeng Lensa Putih + Aura Bio-Listrik',
    originTag: 'VIP',
    supporterOnly: true,
    vipPack: 'superhero_pack',
    description:
      'Kostum jaring merah-biru + lensa mata putih & aura bio-listrik, lincah banget susah kena pukul.',
    unlockHint: 'Saweria Superhero Pack (Rp 35.000)',
    pattern: 'arachnid_web',
    torsoColor: '#d41c24',
    accentColor: '#1444a8',
    undershirtColor: '#1444a8',
    pantsColor: '#1444a8',
    pantsStyle: 'track',
    shoeColor: '#c81820',
    shoeStyle: 'runners',
    soleColor: '#1444a8',
    torsoRoughness: 0.56,
    torsoMetalness: 0.1,
    pantsRoughness: 0.58,
    extras: {
      vipSet: 'street_arachnid',
      gloveColor: '#c81820',
      gearKeys: ['LongSleeves', 'Gloves'],
    },
  },
  {
    id: 'captain-sentinel',
    name: 'Kapten Sentinel',
    subtitle: 'Superhero VIP • Helm Sayap + Perisai 3D + Aura Bintang',
    originTag: 'VIP',
    supporterOnly: true,
    vipPack: 'superhero_pack',
    description:
      'Helm sayap, bintang dada & perisai bundar 3D di punggung, tahan banting seharian anti tumbang.',
    unlockHint: 'Saweria Superhero Pack (Rp 35.000)',
    pattern: 'sentinel_hero',
    torsoColor: '#133880',
    accentColor: '#d11b24',
    undershirtColor: '#f4f7fc',
    pantsColor: '#13326e',
    pantsStyle: 'cargo',
    shoeColor: '#9e171f',
    shoeStyle: 'combat_boots',
    soleColor: '#1b1d24',
    torsoRoughness: 0.52,
    torsoMetalness: 0.16,
    pantsRoughness: 0.62,
    extras: {
      vipSet: 'captain_sentinel',
      gloveColor: '#a81922',
      gearKeys: ['LongSleeves', 'Gloves'],
    },
  },
  // ---------- ULTRA-RARE SKILL-ONLY GRANDMASTER PRESTIGE COSTUME (Cannot Be Bought!) ----------
  {
    id: 'sovereign-gold-24k',
    name: 'Sovereign 24K (Full Emas)',
    subtitle: 'Grandmaster Prestige • Skill-Only Solid Gold',
    originTag: 'PRESTIGE',
    description:
      'Full badan emas murni + aura emas menyala kayak patung sultan. Nggak bisa dibeli, khusus dewa ketik!',
    unlockHint: '10/10 Stage + 80 WPM + 15 Kombo (tanpa typo) + Wave 10 Endless',
    pattern: 'gold24k',
    torsoColor: '#f5c438',
    accentColor: '#fff3b0',
    undershirtColor: '#d99e16',
    pantsColor: '#eab326',
    pantsStyle: 'long',
    shoeColor: '#f2be32',
    shoeStyle: 'combat_boots',
    soleColor: '#fff2a6',
    torsoRoughness: 0.25,
    torsoMetalness: 0.35,
    pantsRoughness: 0.28,
    extras: {
      vipSet: 'gold_sovereign',
      fullGoldBody: true,
      trenchTails: true,
      knuckleRings: true,
      collarColor: '#ffe47a',
      gloveColor: '#f7cf4c',
      gearKeys: ['LongSleeves', 'JacketCollar', 'CoatTails', 'Gloves', 'KnuckleRings'],
    },
  },
];

export interface CustomCostumeData {
  id: string;
  name: string;
  pattern: FabricPattern;
  pantsStyle?: PantsStyle;
  shoeStyle?: ShoeStyle;
  torsoColor: string;
  accentColor: string;
  undershirtColor: string;
  pantsColor: string;
  shoeColor: string;
  soleColor?: string;
  helmetColor: string;
  wrapColor: string;
  headAccessoryColor: string;
  sleeveless: boolean;
  gearKeys: GearKey[];
  headAccessories: HeadAccessoryKey[];
  propSet?: StreetPropSetId;
  vipSet?: VipGearSetId;
}

export function createDefaultCustomCostume(): CustomCostumeData {
  return {
    id: 'custom-1',
    name: 'My Custom Fit',
    pattern: 'cotton',
    pantsStyle: 'cargo',
    shoeStyle: 'sneakers',
    torsoColor: '#2d3035',
    accentColor: '#f2b329',
    undershirtColor: '#181a20',
    pantsColor: '#282c36',
    shoeColor: '#1c1f26',
    soleColor: '#eee9df',
    helmetColor: '#00aa13',
    wrapColor: '#ece7dc',
    headAccessoryColor: '#c92a2a',
    sleeveless: false,
    gearKeys: ['HandWraps'],
    headAccessories: [],
  };
}

export interface UnlockedDiyParts {
  patterns: Set<FabricPattern>;
  pantsStyles: Set<PantsStyle>;
  shoeStyles: Set<ShoeStyle>;
  gear: Set<GearKey>;
  headAccessories: Set<HeadAccessoryKey>;
  propSets: Set<StreetPropSetId>;
  vipSets: Set<VipGearSetId>;
  sleeveless: boolean;
}

/**
 * Computes which DIY Studio patterns, pants, footwear, 3D gear layers, head accessories,
 * and sculpted 3D Street/VIP/Hero sets are unlocked based on the player's earned costumes.
 */
export function getUnlockedDiyParts(unlockedCostumeIds: string[]): UnlockedDiyParts {
  const unlockedSet = new Set(['kaos-polos', ...unlockedCostumeIds]);
  const patterns = new Set<FabricPattern>(['cotton']);
  const pantsStyles = new Set<PantsStyle>(['cargo']);
  const shoeStyles = new Set<ShoeStyle>(['sneakers', 'skate']);
  const gear = new Set<GearKey>(['HandWraps']);
  const headAccessories = new Set<HeadAccessoryKey>();
  const propSets = new Set<StreetPropSetId>();
  const vipSets = new Set<VipGearSetId>();
  let sleeveless = false;

  for (const c of COSTUMES) {
    if (!unlockedSet.has(c.id)) continue;
    patterns.add(c.pattern);
    if (c.pantsStyle) pantsStyles.add(c.pantsStyle);
    if (c.shoeStyle) shoeStyles.add(c.shoeStyle);
    if (c.extras.gearKeys) {
      for (const g of c.extras.gearKeys) gear.add(g);
    }
    if (c.extras.headAccessories) {
      for (const a of c.extras.headAccessories) headAccessories.add(a);
    }
    if (c.extras.propSet) propSets.add(c.extras.propSet);
    if (c.extras.vipSet) vipSets.add(c.extras.vipSet);
    if (c.extras.sleeveless) sleeveless = true;
  }

  return { patterns, pantsStyles, shoeStyles, gear, headAccessories, propSets, vipSets, sleeveless };
}

export function getDiyPartUnlockHint(
  kind: 'pattern' | 'pantsStyle' | 'shoeStyle' | 'gear' | 'headAccessory' | 'propSet' | 'vipSet' | 'sleeveless',
  value: string,
  uiLang: UiLang = 'id'
): string {
  const matching = COSTUMES.filter((c) => {
    if (kind === 'pattern') return c.pattern === value;
    if (kind === 'pantsStyle') return c.pantsStyle === value;
    if (kind === 'shoeStyle') return c.shoeStyle === value;
    if (kind === 'gear') return c.extras.gearKeys?.includes(value as GearKey);
    if (kind === 'headAccessory') return c.extras.headAccessories?.includes(value as HeadAccessoryKey);
    if (kind === 'propSet') return c.extras.propSet === value;
    if (kind === 'vipSet') return c.extras.vipSet === value;
    return Boolean(c.extras.sleeveless);
  });
  if (matching.length === 0) {
    return uiLang === 'id' ? 'Menang duel & tamatkan Stage untuk membuka' : 'Win fights & clear stages to unlock';
  }
  const first = matching[0];
  const copy = getCostumeCopy(first, uiLang);
  return uiLang === 'id'
    ? `Buka "${copy.name}" (${copy.unlockHint})`
    : `Unlock "${copy.name}" (${copy.unlockHint})`;
}

/** Ensures a custom costume only uses styles, gear, and accessories the player has unlocked. */
export function sanitizeCustomCostume(
  draft: CustomCostumeData,
  unlockedCostumeIds: string[]
): CustomCostumeData {
  const parts = getUnlockedDiyParts(unlockedCostumeIds);
  const pattern = parts.patterns.has(draft.pattern) ? draft.pattern : 'cotton';
  const pantsStyle = draft.pantsStyle && parts.pantsStyles.has(draft.pantsStyle) ? draft.pantsStyle : 'cargo';
  const shoeStyle = draft.shoeStyle && parts.shoeStyles.has(draft.shoeStyle) ? draft.shoeStyle : 'sneakers';
  const gearKeys = draft.gearKeys.filter((g) => parts.gear.has(g));
  const headAccessories = draft.headAccessories.filter((a) => parts.headAccessories.has(a));
  const propSet = draft.propSet && parts.propSets.has(draft.propSet) ? draft.propSet : undefined;
  const vipSet = !propSet && draft.vipSet && parts.vipSets.has(draft.vipSet) ? draft.vipSet : undefined;
  const sleeveless = parts.sleeveless && draft.sleeveless && !gearKeys.includes('LongSleeves');
  return {
    ...draft,
    pattern,
    pantsStyle,
    shoeStyle,
    soleColor: draft.soleColor ?? '#eee9df',
    gearKeys,
    headAccessories,
    propSet,
    vipSet,
    sleeveless,
  };
}

export function customDataToCostume(data: CustomCostumeData): CostumeDefinition {
  return {
    id: data.id,
    name: data.name.trim() || 'Custom Street Fit',
    subtitle: 'Custom Studio Outfit',
    originTag: 'CUSTOM',
    description: 'Hand-crafted custom street outfit designed in your 3D Street Studio.',
    unlockHint: 'Custom Creation',
    pattern: data.pattern,
    torsoColor: data.torsoColor,
    accentColor: data.accentColor,
    undershirtColor: data.undershirtColor,
    pantsColor: data.pantsColor,
    pantsStyle: data.pantsStyle ?? 'cargo',
    shoeColor: data.shoeColor,
    shoeStyle: data.shoeStyle ?? 'sneakers',
    soleColor: data.soleColor ?? '#eee9df',
    torsoRoughness: data.pattern === 'gold24k' || data.pattern === 'iron_armor' ? 0.3 : 0.82,
    torsoMetalness: data.pattern === 'gold24k' || data.pattern === 'iron_armor' ? 0.32 : 0.06,
    pantsRoughness: 0.86,
    isCustom: true,
    extras: {
      sleeveless: data.sleeveless && !data.gearKeys.includes('LongSleeves'),
      handWraps: data.wrapColor,
      helmetColor: data.helmetColor,
      collarColor: data.torsoColor,
      gloveColor: '#16181e',
      bagColor: '#181b22',
      headAccessories: [...data.headAccessories],
      headAccessoryColor: data.headAccessoryColor,
      gearKeys: [...data.gearKeys],
      propSet: data.propSet,
      vipSet: data.vipSet,
      fullGoldBody: data.vipSet === 'gold_sovereign' && data.pattern === 'gold24k',
    },
  };
}

export function getCostumeById(id: string, customCostumes?: CustomCostumeData[]): CostumeDefinition {
  if (customCostumes) {
    const foundCustom = customCostumes.find((c) => c.id === id);
    if (foundCustom) return customDataToCostume(foundCustom);
  }
  return COSTUMES.find((c) => c.id === id) ?? COSTUMES[0];
}
