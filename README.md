<div align="center">

# 🥊 KEYSTRIKE — 3D Street Typing Brawler

**A cel-shaded 3D Indonesian street fighting game powered by typing speed, timing, and reflexes — built from scratch with Three.js, TypeScript, and Web Audio.**

[![Live Demo](https://img.shields.io/badge/PLAY%20LIVE-keystrike--street.vercel.app-F2B329?style=for-the-badge&logo=vercel&logoColor=111216)](https://keystrike-street.vercel.app)
[![Three.js](https://img.shields.io/badge/Three.js-0.172-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vite.dev/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%26%20Leaderboard-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)

<br />

![KEYSTRIKE Main Menu — Street Alley 3D](docs/screenshots/01-main-menu.png)

</div>

---

## ✨ Overview

**KEYSTRIKE** blends arcade fighting-game feel (hit-stop, bullet-time slow-mo, perfect parries, Overdrive finishers, and 3D cinematic KO cameras) with fast-paced typing combat set in two living 360° Indonesian street environments — **Gang Ruko (Street Alley)** and **Pasar Malam (Night Market)**.

Every punch, kick, parry, cloth texture, manga impact burst, and street ambience sound is procedurally driven or custom-rigged directly in the browser with **zero game engine overhead** and full mobile + desktop keyboard support.

---

## 📸 Screenshots

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/02-combat-alley.png" alt="Live 3D Typing Combat in Gang Ruko" />
      <p align="center"><strong>Gang Ruko (Street Alley) — Live 3D Typing Combat</strong><br/>Mirrored HP &amp; Overdrive HUD, live WPM/Accuracy strip, and 22 cheering street spectators.</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/03-pasar-malam-parry.png" alt="Pasar Malam Night Market Parry Combat" />
      <p align="center"><strong>Pasar Malam (Night Market) — Urgent Parry Timing</strong><br/>Iron Gatotkaca with live electric aura facing incoming strike parry windows under carnival lights.</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/04-street-studio-vip.png" alt="3D Street Studio Outfits & VIP Showcase" />
      <p align="center"><strong>3D Street Studio — 35+ Outfits, VIP &amp; Superhero Packs</strong><br/>360° interactive orbit camera with live Arena, Time-of-Day, Weather, and 3D Aura preview.</p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/05-custom-diy.png" alt="Custom DIY Outfit Studio" />
      <p align="center"><strong>Custom DIY Studio — Mix &amp; Match 3D Builder</strong><br/>34 shirt patterns, 17 3D prop/VIP sets, 16 hairstyles, 10 high-res 512px shoe styles &amp; 6 head accessories.</p>
    </td>
  </tr>
</table>

---

## 🔥 Key Features

### 🥊 Fighting-Game Typing Combat
- **True-Contact Procedural Animation:** Custom GLB skeletal rig with grounded 2-bone leg IK, zero-twist limb solver, and 25+ distinct martial arts strikes (`jab`, `roundhouse`, `spinning_back_kick`, `flying_knee`, `dragon_upper`, `hurricane_kick`, handheld weapon moves, and more).
- **Perfect Parry & PvP Overdrive Guard:**
  - **Heavy Combos** trigger an urgent Parry window (0 damage + automatic counter-strike).
  - **Overdrive Finishers** in Online PvP grant the defender a tight **Guard window** that cuts damage by **50%** (chip damage still lands and can KO, with no parry counter), while **both fighters' Overdrive bars** are synced live on the top HUD.
- **Tiered 3D Cinematic KO Cutscenes:**
  - Smooth C2-continuous 3D camera choreography, dynamic arena spotlight dimming, volumetric 3D sky-beams, staggered 3D shockwave rings, and procedural Web Audio stings differentiated across **Standard**, **Mythic VIP** (155° Imperial Crane Orbit + golden aura halos), and **Superhero** (185° Bullet-Time Asphalt Whip + Avengers low-angle push-in) finishes.
- **Bilingual Word Banks & UI:** Switch seamlessly between **Bahasa Indonesia** and **English** for both UI and typing prompts.

### 🌆 Two Full 360° Indonesian 3D Arenas
- **Gang Ruko (Street Alley):** Bespoke Indonesian shophouse signage (*Warteg Bahari*, *Warnet 24 Jam*, *Minimarket*, *Pangkas Rambut*, *Pos Ronda*, *Counter Pulsa*), JPO overpass, traffic lights, skyline backdrop, animated passing scooters/cars, and rattling rolling shutters on heavy impacts.
- **Pasar Malam (Night Market):** Glowing Ferris wheel, *Tong Setan*, *Rumah Hantu*, *Boneka Capit*, *Kopi Keliling*, *Kerak Telor*, and colorful festival pennant lights.
- **Dynamic Atmosphere:** Full **Day / Dusk / Night** lighting + **Clear / Rain / Storm** (with real-time lightning flashes & puddle ripples).

### 🎮 4 Game Modes
1. **Street Ladder (20 Stages):** Story progression across 20 unique Indonesian street & night-market bosses with custom fighting gimmicks (Flicker Words, Double Parry Chains, Feint Swaps).
2. **Endless Survival:** Wave-by-wave endurance ladder with HP recovery per wave and live Global Leaderboard checkpoints.
3. **1v1 Online Friend PvP:** Real-time room-code & invite-link duels over **PeerJS (WebRTC)** with automatic **Supabase Realtime** fallback, synced custom 3D avatars, configurable Best-of-N rounds, and live rival WPM/Overdrive telemetry.
4. **Free Practice:** No-KO sparring & parry timing lab.

### 👕 3D Street Studio & Custom DIY
- **35+ Unlockable Outfits:** Street classics (*Jaket Ojol*, *Batik Jalanan*, *Pangsi Silat*, *Yakuza Suit*), Stage 11–20 Indonesian street legends (*Juragan Bakso*, *Sultan Sarung*, *Pawang Hujan*, *Kucing Oyen*, *Pocong Gaul*, *Koki Warteg*, *Raja Pasar Malam*), **Mythic VIP** (*Barongsai Raja*, *Gatotkaca Besi*, *Cyber Oni Shogun*), **Superhero** (*Armor Crimson MK-88*, *Laba-Laba Jalanan*, *Kapten Sentinel*), and skill-only **Sovereign 24K**.
- **Full Custom DIY Builder:** Combine **34 shirt patterns**, **7 pants styles**, **10 polished 512px footwear designs** (*Sneakers*, *Skate Low-Tops*, *Retro High-Tops*, *Tech Runners*, *Cyber Kicks*, *Boss Loafers*, *Boxing Boots*, *Combat Boots*, *Street Slides*, *Foot Wraps*), **12 3D gear layers**, **6 3D head accessories** (*Shades*, *Bandana*, *Cap*, *Beanie*, *Headphones*, *Cyber Visor*), and **17 sculpted 3D Street/VIP/Hero gear sets**.
- **Character Customizer:** **16 sculpted 3D hairstyles** (including *Punk Mohawk*, *Pompadour*, *Modern Mullet*, *Comma Hair*, *Slick Undercut*, *Wolf Cut*, *Samurai Bun*, *Cornrows*), custom skin & hair color pickers, and **7 fighting stances** (*Pro Boxer*, *Pencak Silat*, *Street Brawler*, *Muay Thai*, *Karate Master*, *Kickboxer*, *Wing Chun*).

### ☁️ Cloud Save, Hybrid Guest Mode & World Leaderboard
- Play immediately via **Guest Mode** (saves locally and auto-merges upon signing in with Google) or sign in with **Google OAuth (Supabase)** to unlock Online PvP, cloud-synced outfits/stats, and the live **World Leaderboard**.
- Optional **Saweria Webhook** automation (Vercel Serverless API + Supabase) for automatic supporter pack unlocks.

---

## 🕹️ Controls & Combat Basics

| Input | Action |
| :--- | :--- |
| **`A–Z` / `Space`** | Type the active prompt to throw Light Strikes, Heavy Combos, or Overdrive Finishers |
| **Red Prompt (`PARRY!`)** | Type before the ring timer expires to deflect for **0 damage** and launch a **Parry Counter** |
| **Orange-Gold Prompt (`GUARD!`)** | PvP Overdrive Guard — type in time to cut incoming Overdrive damage by **50%** |
| **`Esc`** | Pause / Resume match, or close active modals |
| **Mouse Drag + Scroll** *(Studio / KO Photo Mode)* | Orbit 360° & zoom around your 3D fighter |
| **Mobile Touch** | Tap the typing deck to open the virtual keyboard (VisualViewport-aware layout) |

---

## 🛠️ Tech Stack & Architecture

- **3D Rendering:** [Three.js](https://threejs.org/) (`WebGLRenderer`, custom cel-shaded toon pipeline, inverted-hull outlines, instanced particles, merged static arena batches, custom skinned aura shaders)
- **Language & Build:** TypeScript 5.7 + Vite 6
- **Audio:** 100% procedural Web Audio API synthesizer (`StreetAudio.ts` — punch impacts, hit FX packs, street ambience, crowd cheers, and tiered KO audio stings)
- **Multiplayer & Backend:** PeerJS (WebRTC P2P), Supabase (Auth, Postgres Profiles/Leaderboard, Realtime PvP signaling), Vercel Serverless Functions (`api/saweria-webhook.ts`)

```text
keystrike-street/
├── api/                     # Vercel serverless functions (Saweria webhook)
├── docs/screenshots/        # Repository showcase screenshots
├── public/models/           # Rigged fighter_base.glb & arena assets
├── supabase/                # Postgres schema, RLS policies & migrations
└── src/
    ├── audio/               # Procedural Web Audio combat & street ambience engine
    ├── combat/              # Typing combat state machine, WPM, Parry & Overdrive logic
    ├── core/                # CameraRig (C2 cinema curves), i18n, persistence, Supabase cloud
    ├── data/                # 35+ Costumes, 20 Stages, EN/ID Word Banks, Monetization config
    ├── fighters/            # FighterRig (2-bone IK), HairStyles (16), StreetProps3D, VipGear3D
    ├── net/                 # OnlinePvpManager (PeerJS WebRTC + Supabase Realtime)
    ├── ui/                  # Manga-styled HUD, 3D Street Studio, Leaderboard & Modals
    └── world/               # StreetStage, StreetRukoEnv, PasarMalamEnv, AuthenticSignage,
                             # StreetCrowd, StreetVehicles, Particles & 512px garment textures
```

---

## 🚀 Getting Started Locally

### Prerequisites
- **Node.js 18+** and **npm**

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Naufalaryaaa/keystrike-street.git
cd keystrike-street

# 2. Install dependencies
npm install

# 3. (Optional) Configure environment variables for Google Auth, Cloud Leaderboard & PvP fallback
cp .env.example .env.local
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY

# 4. Run development server
npm run dev
```

Open `http://localhost:5173` in your browser. *(Without Supabase env vars, the game still runs fully offline in Single-Player, Endless Survival, Practice, and Street Studio!)*

### Production Build

```bash
npm run build
npm run preview
```

### Optional Integrations
- **Supabase Google Login & Global Leaderboard:** See [SETUP_SUPABASE_GOOGLE.md](./SETUP_SUPABASE_GOOGLE.md)
- **Saweria Automated VIP Webhook (Vercel):** See [DEPLOY_SAWERIA.md](./DEPLOY_SAWERIA.md)

---

## 📄 License

This project is open-source for portfolio and educational purposes. Feel free to explore, fork, and star the repo if you enjoyed playing **KEYSTRIKE**!
