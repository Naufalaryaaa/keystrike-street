import type { VipGearSetId } from '../fighters/VipGear3D';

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
  | 'gold24k';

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

export type HeadAccessoryKey = 'shades' | 'bandana' | 'cap';

export type PantsStyle = 'cargo' | 'long' | 'jeans' | 'track' | 'shorts' | 'boxer' | 'muaythai';
export type ShoeStyle =
  | 'sneakers'
  | 'runners'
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
  { id: 'runners', label: 'Sport Runners' },
  { id: 'boxing_boots', label: 'Boxing Boots' },
  { id: 'combat_boots', label: 'Combat Boots' },
  { id: 'sandals', label: 'Street Slides' },
  { id: 'barefoot', label: 'Barefoot Wrap' },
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
];

export const COSTUMES: CostumeDefinition[] = [
  {
    id: 'kaos-polos',
    name: 'Kaos Polos & Hand Wrap',
    subtitle: 'Starter Street Kit',
    originTag: 'ID',
    description:
      'Heavyweight charcoal cotton tee with white cloth knuckle wraps, worn cargo trousers, and scuffed canvas sneakers.',
    unlockHint: 'Unlocked by default',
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
      'Emerald green & black rider windbreaker with high-vis reflective stripes, green open-face helmet, full riding gloves, and sling pouch.',
    unlockHint: 'Win 1 street fight',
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
      'Thick washed-black cotton fleece hoodie with raised hood, kangaroo pocket, joggers, and strapped leather knuckle gloves.',
    unlockHint: 'Reach 45+ WPM in a winning round',
    pattern: 'fleece',
    torsoColor: '#23262e',
    accentColor: '#ebe6d8',
    pantsColor: '#26282e',
    pantsStyle: 'track',
    shoeColor: '#18181b',
    shoeStyle: 'sneakers',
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
      'Soga brown & gold Parang Rusak cotton batik shirt worn open over a fitted black singlet with taped wrists and dark chinos.',
    unlockHint: 'Win a fight with 94%+ accuracy',
    pattern: 'batik',
    torsoColor: '#4e2f1d',
    accentColor: '#d9a44e',
    undershirtColor: '#181a1f',
    pantsColor: '#262421',
    pantsStyle: 'long',
    shoeColor: '#2b2019',
    shoeStyle: 'combat_boots',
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
      'Sun-faded raw indigo denim trucker jacket with brass rivets and amber stitching over a cream tee.',
    unlockHint: 'Reach a 10-word unbroken combo',
    pattern: 'denim',
    torsoColor: '#2d4968',
    accentColor: '#d69f4c',
    undershirtColor: '#e3dccb',
    pantsColor: '#212328',
    pantsStyle: 'jeans',
    shoeColor: '#1e1f22',
    shoeStyle: 'sneakers',
    soleColor: '#ede8dc',
    torsoRoughness: 0.86,
    torsoMetalness: 0.05,
    pantsRoughness: 0.89,
    extras: {
      openShirtOverSinglet: true,
      collarColor: '#365678',
      handWraps: '#2c2c30',
      gearKeys: ['LongSleeves', 'JacketCollar', 'HandWraps'],
    },
  },
  {
    id: 'street-jersey',
    name: 'Jersey Jalanan #10',
    subtitle: 'Kampung Futsal Kit',
    originTag: 'ID',
    description:
      'Vibrant red-and-gold street soccer jersey #10 with contrast V-neck trim, taped wrists, and street cap.',
    unlockHint: 'Defeat Stage 2 — Joko "Kilat Ojol"',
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
      'Burgundy wool varsity jacket with cream leather sleeves, striped rib hem, bold K-patch, and street headband.',
    unlockHint: 'Defeat Stage 4 — Dika "Skater"',
    pattern: 'varsity',
    torsoColor: '#6b1d28',
    accentColor: '#ece4d0',
    undershirtColor: '#1b1d22',
    pantsColor: '#232732',
    pantsStyle: 'jeans',
    shoeColor: '#6b1d28',
    shoeStyle: 'sneakers',
    soleColor: '#f0eadb',
    torsoRoughness: 0.88,
    torsoMetalness: 0.02,
    pantsRoughness: 0.88,
    extras: {
      collarColor: '#1c1e24',
      handWraps: '#ece4d0',
      headAccessories: ['bandana'],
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
      'Cobalt & white tri-stripe zip track jacket with matching striped joggers and full athletic street gloves.',
    unlockHint: 'Defeat Stage 5 — Bagas "Track"',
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
      'Heavyweight black woven cotton pangsi tunic with traditional frog buttons, crimson-gold songket waist sash, and taped wrists.',
    unlockHint: 'Land 3 Perfect Parries in a single match',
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
      'Oil-weathered navy garage work shirt with red tool chest stripe, heavy work gloves, and dark utility cargos.',
    unlockHint: 'Win 3 street fights',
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
      'High-contrast scuffed black cowhide double-rider jacket with chrome zippers, dark shades, and heavy biker gloves.',
    unlockHint: 'Defeat Stage 7 or win a Night match cleanly',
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
      'Sleeveless studded leather battle vest over a distressed charcoal graphic tee with crimson plaid stripes and knuckle rings.',
    unlockHint: 'Reach a 18-word unbroken combo',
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
      'Matte DWR charcoal nylon parka with tactical chest webbing, hood, breathable half-face gaiter, and tactical sling.',
    unlockHint: 'Win a round with 98%+ accuracy',
    pattern: 'techwear',
    torsoColor: '#242930',
    accentColor: '#c8d7e6',
    pantsColor: '#1a1d21',
    pantsStyle: 'cargo',
    shoeColor: '#16181b',
    shoeStyle: 'runners',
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
      'Sleeveless heavy fight vest with crimson stripes, KO 09 gym stencil, crimson hand wraps, and boxing boots.',
    unlockHint: 'Defeat Stage 3 — Raka "Jab"',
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
      'Royal navy & gold Muay Thai fighter cut-off with crimson traditional headband and thick white fist wraps.',
    unlockHint: 'Defeat Stage 6 — Guntur "Bayangan"',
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
      'Stealth slate jacket lined with electric cyan reflective chevrons, high standing collar, tactical sling, and dark shades.',
    unlockHint: 'Defeat Stage 8 — Kaito "Neon"',
    pattern: 'cyber',
    torsoColor: '#181e29',
    accentColor: '#38e8ff',
    undershirtColor: '#11141c',
    pantsColor: '#161a24',
    pantsStyle: 'track',
    shoeColor: '#12151d',
    shoeStyle: 'runners',
    soleColor: '#38e8ff',
    torsoRoughness: 0.48,
    torsoMetalness: 0.16,
    pantsRoughness: 0.74,
    extras: {
      collarColor: '#181e29',
      gloveColor: '#131822',
      bagColor: '#161b26',
      headAccessories: ['shades'],
      gearKeys: ['LongSleeves', 'JacketCollar', 'NeckGaiter', 'SlingBag', 'Gloves'],
    },
  },
  {
    id: 'yakuza-suit',
    name: 'Dragon White Boss Suit',
    subtitle: 'Tailored Underworld Suit',
    originTag: 'STREET',
    description:
      'Crisp ivory double-lapel street suit worn over a crimson open-collar dress shirt, dark shades, and gold knuckle rings.',
    unlockHint: 'Defeat Stage 9 — Hendra "Soga"',
    pattern: 'suit',
    torsoColor: '#ebe6da',
    accentColor: '#9e1c24',
    undershirtColor: '#8c1820',
    pantsColor: '#e2dcd0',
    pantsStyle: 'long',
    shoeColor: '#1a1513',
    shoeStyle: 'combat_boots',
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
      'Long charcoal wool overcoat over a tailored street vest and crimson tie, gold boss buttons, and metallic knuckle rings.',
    unlockHint: 'Defeat Stage 10 Final Boss or reach 85+ WPM',
    pattern: 'wool',
    torsoColor: '#1b1d23',
    accentColor: '#f0c451',
    undershirtColor: '#8c1d24',
    pantsColor: '#18181b',
    pantsStyle: 'long',
    shoeColor: '#1c1714',
    shoeStyle: 'combat_boots',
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
  // ---------- EXCLUSIVE MYTHIC VIP COSTUMES (Saweria Rp 30.000 • Cosmetic Only!) ----------
  {
    id: 'barongsai-legend',
    name: 'Barongsai Raja',
    subtitle: 'Mythic VIP • 3D Lion Dance Mask & Mane',
    originTag: 'VIP',
    supporterOnly: true,
    description:
      'Full 3D sculpted crimson-gold Barongsai Lion head with fluffy white mane, unicorn horn, forehead mirror, cloud mantle, dragon-scale silk tunic, and Songket sash.',
    unlockHint: 'Saweria Supporter Pack (Rp 30.000)',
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
    description:
      'Sculpted 24K golden Javanese Mahkota crown, Sumping ear wings, glowing 8-point Bintang Kotang Antakusuma chestplate, and dramatic 3D mechanical Wayang back wings.',
    unlockHint: 'Saweria Supporter Pack (Rp 30.000)',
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
    description:
      'Full 3D crimson Demon Oni mask with glowing cyan eyes & ivory tusks, curved horns, Samurai Kabuto crescent crest, layered Sode shoulder armor, long haori coat, and crossed twin katanas.',
    unlockHint: 'Saweria Supporter Pack (Rp 30.000)',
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
  // ---------- ULTRA-RARE SKILL-ONLY GRANDMASTER PRESTIGE COSTUME (Cannot Be Bought!) ----------
  {
    id: 'sovereign-gold-24k',
    name: 'Sovereign 24K (Full Emas)',
    subtitle: 'Grandmaster Prestige • Skill-Only Solid Gold',
    originTag: 'PRESTIGE',
    description:
      'Pure solid 24K gold body & royal sovereign armor crowned with a floating golden halo, radiant 8-ray sunburst ring, and golden longcoat. Cannot be bought — earned ONLY by Grandmaster skill!',
    unlockHint: 'Clear 10/10 Stages + 100+ WPM + 30+ Combo + Endless Wave 10',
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
  sleeveless: boolean;
}

/**
 * Computes which DIY Studio patterns, pants, footwear, 3D gear layers, and head accessories are unlocked
 * based strictly on the costumes the player has earned through stages & milestones.
 */
export function getUnlockedDiyParts(unlockedCostumeIds: string[]): UnlockedDiyParts {
  const unlockedSet = new Set(['kaos-polos', ...unlockedCostumeIds]);
  const patterns = new Set<FabricPattern>(['cotton']);
  const pantsStyles = new Set<PantsStyle>(['cargo']);
  const shoeStyles = new Set<ShoeStyle>(['sneakers']);
  const gear = new Set<GearKey>(['HandWraps']);
  const headAccessories = new Set<HeadAccessoryKey>();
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
    if (c.extras.sleeveless) sleeveless = true;
  }

  return { patterns, pantsStyles, shoeStyles, gear, headAccessories, sleeveless };
}

export function getDiyPartUnlockHint(
  kind: 'pattern' | 'pantsStyle' | 'shoeStyle' | 'gear' | 'headAccessory' | 'sleeveless',
  value: string
): string {
  const matching = COSTUMES.filter((c) => {
    if (kind === 'pattern') return c.pattern === value;
    if (kind === 'pantsStyle') return c.pantsStyle === value;
    if (kind === 'shoeStyle') return c.shoeStyle === value;
    if (kind === 'gear') return c.extras.gearKeys?.includes(value as GearKey);
    if (kind === 'headAccessory') return c.extras.headAccessories?.includes(value as HeadAccessoryKey);
    return Boolean(c.extras.sleeveless);
  });
  if (matching.length === 0) return 'Win fights & clear stages to unlock';
  const first = matching[0];
  return `Unlock "${first.name}" (${first.unlockHint})`;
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
  const sleeveless = parts.sleeveless && draft.sleeveless && !gearKeys.includes('LongSleeves');
  return {
    ...draft,
    pattern,
    pantsStyle,
    shoeStyle,
    soleColor: draft.soleColor ?? '#eee9df',
    gearKeys,
    headAccessories,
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
    torsoRoughness: 0.82,
    torsoMetalness: 0.06,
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
