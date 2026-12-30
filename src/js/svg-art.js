/**
 * Semi-Realistic, Multi-Layered, Articulated SVG Art Engine
 * for "बिट्टूची जंगल सफारी" (Bittu chi Jangal Safari)
 *
 * 100% pure SVG + CSS GPU-accelerated transforms (zero external images).
 * Every animal includes layered gradients, soft ground shadows, blinking eyelids,
 * breathing cycles, and separate pivotable <g> groups for natural 60fps animation.
 */
(function () {
  const BALLOON_PALETTES = [
    { main: '#e53935', mid: '#ff5252', light: '#ffcdd2', dark: '#8e0000', stroke: '#5f0909', rim: '#ffab91' }, // ruby red
    { main: '#f9a825', mid: '#ffca28', light: '#fff9c4', dark: '#b26a00', stroke: '#6b3b00', rim: '#ffe082' }, // golden amber
    { main: '#039be5', mid: '#29b6f6', light: '#e1f5fe', dark: '#01579b', stroke: '#01345c', rim: '#81d4fa' }, // sky sapphire
    { main: '#43a047', mid: '#66bb6a', light: '#dcedc8', dark: '#1b5e20', stroke: '#0e3a12', rim: '#b9f6ca' }, // emerald
    { main: '#8e24aa', mid: '#ba68c8', light: '#f3e5f5', dark: '#4a148c', stroke: '#2d0857', rim: '#e1bee7' }, // amethyst
    { main: '#f4511e', mid: '#ff7043', light: '#ffe0b2', dark: '#a82700', stroke: '#661800', rim: '#ffab91' }  // tangerine
  ];

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ----------------------------------------------------------------
     ATMOSPHERIC LAYERED JUNGLE BACKDROP (Sky, God Rays, Misty Hills,
     Clouds, Gliding Birds, Floating Golden Dust Motes)
  ---------------------------------------------------------------- */
  function jungleBackdropSVG(idSuffix = 'bg', includeLake = false) {
    const motes = [
      [140, 260, 3.2, '0s'], [280, 190, 2.4, '-1.5s'], [460, 310, 3.0, '-3.1s'],
      [620, 160, 2.8, '-2.2s'], [790, 280, 3.4, '-0.8s'], [940, 200, 2.5, '-4.0s'],
      [1090, 320, 3.1, '-1.9s'], [370, 420, 2.2, '-2.7s'], [880, 410, 2.6, '-3.5s'],
      [560, 450, 2.3, '-0.4s']
    ];

    return `
    <svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" class="backdrop-svg" aria-hidden="true">
      <defs>
        <linearGradient id="sky-${idSuffix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1b82d1"/>
          <stop offset="32%" stop-color="#4db8f0"/>
          <stop offset="62%" stop-color="#9be0fa"/>
          <stop offset="84%" stop-color="#dff6e6"/>
          <stop offset="100%" stop-color="#fff4c8"/>
        </linearGradient>
        <radialGradient id="sunHalo-${idSuffix}" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98"/>
          <stop offset="22%" stop-color="#fff59d" stop-opacity="0.92"/>
          <stop offset="48%" stop-color="#ffd54f" stop-opacity="0.45"/>
          <stop offset="76%" stop-color="#ffe082" stop-opacity="0.12"/>
          <stop offset="100%" stop-color="#ffe082" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="ray-${idSuffix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff9c4" stop-opacity="0.34"/>
          <stop offset="65%" stop-color="#fff3b0" stop-opacity="0.10"/>
          <stop offset="100%" stop-color="#fff3b0" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="hillFar-${idSuffix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#76c4bc"/>
          <stop offset="100%" stop-color="#b6e2d2"/>
        </linearGradient>
        <linearGradient id="hillMid-${idSuffix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#439c70"/>
          <stop offset="100%" stop-color="#7cc98d"/>
        </linearGradient>
        <linearGradient id="hillNear-${idSuffix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#53b33a"/>
          <stop offset="55%" stop-color="#358724"/>
          <stop offset="100%" stop-color="#236117"/>
        </linearGradient>
        <linearGradient id="lake-${idSuffix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#b3e5fc"/>
          <stop offset="55%" stop-color="#29b6f6"/>
          <stop offset="100%" stop-color="#0277bd"/>
        </linearGradient>
        <filter id="softBlur-${idSuffix}" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.5"/>
        </filter>
        <filter id="mistBlur-${idSuffix}" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="1.8"/>
        </filter>
      </defs>

      <!-- Tropical Sky -->
      <rect width="1280" height="720" fill="url(#sky-${idSuffix})"/>

      <!-- Volumetric Diagonal Sunbeams (God Rays) -->
      <g class="god-rays" transform-origin="995px 118px">
        <polygon points="995,118 520,720 645,720" fill="url(#ray-${idSuffix})" class="god-ray r1"/>
        <polygon points="995,118 240,720 390,720" fill="url(#ray-${idSuffix})" class="god-ray r2"/>
        <polygon points="995,118 760,720 910,720" fill="url(#ray-${idSuffix})" class="god-ray r3"/>
        <polygon points="995,118 1020,720 1190,720" fill="url(#ray-${idSuffix})" class="god-ray r4"/>
      </g>

      <!-- Glowing Sun & Halo -->
      <g class="sun-group">
        <circle cx="995" cy="118" r="145" fill="url(#sunHalo-${idSuffix})"/>
        <circle cx="995" cy="118" r="46" fill="#fffde7" opacity="0.96"/>
      </g>

      <!-- Layered Soft Clouds -->
      <g class="bg-cloud cloud-drift-a" opacity="0.92">
        <ellipse cx="260" cy="128" rx="88" ry="26" fill="#d9f0fb"/>
        <ellipse cx="220" cy="114" rx="46" ry="30" fill="#ffffff"/>
        <ellipse cx="272" cy="104" rx="54" ry="36" fill="#ffffff"/>
        <ellipse cx="318" cy="118" rx="38" ry="24" fill="#fffdf6"/>
      </g>
      <g class="bg-cloud cloud-drift-b" opacity="0.86">
        <ellipse cx="760" cy="154" rx="76" ry="21" fill="#d8effa"/>
        <ellipse cx="728" cy="142" rx="38" ry="25" fill="#ffffff"/>
        <ellipse cx="768" cy="134" rx="44" ry="29" fill="#ffffff"/>
        <ellipse cx="808" cy="146" rx="32" ry="20" fill="#fffdf5"/>
      </g>
      <g class="bg-cloud cloud-drift-c" opacity="0.72">
        <ellipse cx="520" cy="88" rx="56" ry="15" fill="#eaf6fc"/>
        <ellipse cx="508" cy="79" rx="32" ry="18" fill="#ffffff"/>
        <ellipse cx="542" cy="82" rx="26" ry="15" fill="#ffffff"/>
      </g>

      <!-- Distant Gliding Bird Silhouettes -->
      <g class="sky-birds" fill="none" stroke="#2c5364" stroke-width="2.6" stroke-linecap="round" opacity="0.62">
        <g class="bird b1" transform="translate(390, 148)">
          <path class="bird-wings" d="M-12 2 Q-5 -7 0 1 Q5 -7 12 2"/>
        </g>
        <g class="bird b2" transform="translate(424, 134) scale(0.78)">
          <path class="bird-wings" d="M-12 2 Q-5 -7 0 1 Q5 -7 12 2"/>
        </g>
        <g class="bird b3" transform="translate(860, 212) scale(0.85)">
          <path class="bird-wings" d="M-12 2 Q-5 -7 0 1 Q5 -7 12 2"/>
        </g>
      </g>

      <!-- Far Misty Mountain Ridge -->
      <path d="M-20 490 Q140 340 310 410 Q480 300 660 405 Q840 320 1040 415 Q1180 360 1300 430 L1300 720 L-20 720 Z"
            fill="url(#hillFar-${idSuffix})" filter="url(#mistBlur-${idSuffix})" opacity="0.82"/>

      <!-- Mid Jungle Hills + Atmospheric Mist -->
      <path d="M-20 515 Q180 385 380 465 Q590 365 810 455 Q1020 385 1300 470 L1300 720 L-20 720 Z"
            fill="url(#hillMid-${idSuffix})" opacity="0.9"/>

      <!-- Distant Palm Silhouettes on Mid Hills -->
      <g fill="#2e7d57" opacity="0.58">
        <path d="M350 456 Q348 415 338 394 Q322 400 310 410 Q328 392 342 388 Q328 378 314 382 Q334 374 346 384 Q356 368 372 374 Q354 384 352 390 Q368 394 378 408 Q360 398 350 396 Q356 420 356 456 Z"/>
        <path d="M895 446 Q896 406 908 386 Q924 392 936 402 Q918 384 904 380 Q918 370 932 374 Q912 366 900 376 Q890 360 874 366 Q892 376 894 382 Q878 386 868 400 Q886 390 896 388 Q890 412 889 446 Z"/>
      </g>

      <!-- Soft valley mist band -->
      <ellipse cx="640" cy="490" rx="720" ry="52" fill="#e8fbf2" opacity="0.34" filter="url(#softBlur-${idSuffix})"/>

      <!-- Near Lush Hills -->
      <path d="M-20 545 Q220 455 460 520 Q720 448 990 525 Q1160 475 1300 525 L1300 720 L-20 720 Z"
            fill="url(#hillNear-${idSuffix})"/>

      ${includeLake ? `
        <!-- Distant winding river/lake for Balloon & Home scenes -->
        <path d="M510 500 Q620 492 745 505 Q700 536 740 572 Q650 612 520 606 Q565 562 510 500 Z"
              fill="url(#lake-${idSuffix})" stroke="#9be7ff" stroke-width="3" opacity="0.92"/>
        <ellipse cx="640" cy="542" rx="46" ry="5" fill="#ffffff" opacity="0.45"/>
        <ellipse cx="622" cy="574" rx="58" ry="6" fill="#ffffff" opacity="0.35"/>
      ` : ''}

      <!-- Golden Floating Dust Motes / Sunlight Fireflies -->
      <g class="dust-motes">
        ${motes
          .map(
            ([x, y, r, delay]) =>
              `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff9c4" opacity="0.7" class="mote" style="animation-delay:${delay};"/>`
          )
          .join('')}
      </g>
    </svg>`;
  }

  /* ----------------------------------------------------------------
     RICH FOREGROUND CANOPY, BARK TEXTURE, SWAYING FERNS & VINES
  ---------------------------------------------------------------- */
  function canopyFrameSVG(idSuffix = 'cf') {
    return `
    <svg viewBox="0 0 1280 720" preserveAspectRatio="none" class="canopy-svg" aria-hidden="true">
      <defs>
        <linearGradient id="barkL-${idSuffix}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#3e220c"/>
          <stop offset="48%" stop-color="#6e401d"/>
          <stop offset="82%" stop-color="#8b552a"/>
          <stop offset="100%" stop-color="#4e2c11"/>
        </linearGradient>
        <linearGradient id="barkR-${idSuffix}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#4a2810"/>
          <stop offset="22%" stop-color="#90592d"/>
          <stop offset="56%" stop-color="#6a3d1b"/>
          <stop offset="100%" stop-color="#381e0b"/>
        </linearGradient>
        <radialGradient id="folDark-${idSuffix}" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stop-color="#3a9132"/>
          <stop offset="100%" stop-color="#174d1b"/>
        </radialGradient>
        <radialGradient id="folLight-${idSuffix}" cx="35%" cy="25%" r="72%">
          <stop offset="0%" stop-color="#9ee853"/>
          <stop offset="55%" stop-color="#56b32f"/>
          <stop offset="100%" stop-color="#287323"/>
        </radialGradient>
        <linearGradient id="fern-${idSuffix}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#8de64c"/>
          <stop offset="100%" stop-color="#1f6b23"/>
        </linearGradient>
      </defs>

      <!-- Left Textured Tree Trunk & Parrot Branch -->
      <path d="M-15 725 L-15 -10 L98 -10 C84 125 76 238 124 316 L286 248 Q304 256 296 274 L132 362 C88 452 108 592 162 725 Z"
            fill="url(#barkL-${idSuffix})" stroke="#2d1706" stroke-width="4" stroke-linejoin="round"/>
      <!-- Bark Furrows & Moss -->
      <g fill="none" stroke="#3b1f0a" stroke-width="3" opacity="0.55" stroke-linecap="round">
        <path d="M18 82 Q36 175 24 285"/>
        <path d="M52 120 Q42 225 60 350"/>
        <path d="M36 390 Q58 510 48 640"/>
        <path d="M84 440 Q106 545 126 675"/>
        <path d="M138 326 Q198 302 252 272"/>
      </g>
      <path d="M128 310 Q176 286 226 266 Q204 284 156 308 Z" fill="#63ba38" opacity="0.65"/>

      <!-- Right Textured Tree Trunk -->
      <path d="M1295 725 L1295 -10 L1182 -10 C1198 135 1204 245 1158 342 C1192 465 1168 598 1116 725 Z"
            fill="url(#barkR-${idSuffix})" stroke="#2d1706" stroke-width="4" stroke-linejoin="round"/>
      <g fill="none" stroke="#3b1f0a" stroke-width="3" opacity="0.55" stroke-linecap="round">
        <path d="M1248 92 Q1232 195 1244 300"/>
        <path d="M1214 140 Q1226 250 1204 375"/>
        <path d="M1222 415 Q1196 530 1202 658"/>
      </g>

      <!-- Hanging Aerial Banyan Roots -->
      <g fill="none" stroke="#6d4320" stroke-width="4" opacity="0.65" stroke-linecap="round">
        <path d="M180 65 Q172 135 186 205"/>
        <path d="M1110 72 Q1118 148 1102 222"/>
      </g>

      <!-- Swaying Hanging Vines with Leaves & Blossoms -->
      <g class="sway-vine vine-l">
        <path d="M225 22 Q242 98 214 180" fill="none" stroke="#226120" stroke-width="4.5" stroke-linecap="round"/>
        <ellipse cx="232" cy="72" rx="13" ry="6" transform="rotate(28 232 72)" fill="#70cf3c" stroke="#1b4d16" stroke-width="1.5"/>
        <ellipse cx="222" cy="116" rx="12" ry="5.5" transform="rotate(-28 222 116)" fill="#58b92e" stroke="#1b4d16" stroke-width="1.5"/>
        <ellipse cx="220" cy="156" rx="10" ry="5" transform="rotate(22 220 156)" fill="#8de64c" stroke="#1b4d16" stroke-width="1.5"/>
        <circle cx="214" cy="180" r="6" fill="#ff6b81" stroke="#880e4f" stroke-width="1.5"/>
        <circle cx="214" cy="180" r="2.2" fill="#ffe066"/>
      </g>
      <g class="sway-vine vine-r">
        <path d="M1055 24 Q1038 96 1068 176" fill="none" stroke="#226120" stroke-width="4.5" stroke-linecap="round"/>
        <ellipse cx="1048" cy="72" rx="13" ry="6" transform="rotate(-28 1048 72)" fill="#70cf3c" stroke="#1b4d16" stroke-width="1.5"/>
        <ellipse cx="1058" cy="118" rx="12" ry="5.5" transform="rotate(28 1058 118)" fill="#58b92e" stroke="#1b4d16" stroke-width="1.5"/>
        <ellipse cx="1062" cy="152" rx="10" ry="5" transform="rotate(-22 1062 152)" fill="#8de64c" stroke="#1b4d16" stroke-width="1.5"/>
        <circle cx="1068" cy="176" r="6" fill="#ffd54f" stroke="#a14d00" stroke-width="1.5"/>
        <circle cx="1068" cy="176" r="2.2" fill="#ffffff"/>
      </g>

      <!-- Top-Left Canopy (Deep shadow + sunlit crown) -->
      <g class="sway-canopy-l">
        <g fill="url(#folDark-${idSuffix})" stroke="#133d14" stroke-width="3.5">
          <circle cx="32" cy="36" r="96"/>
          <circle cx="152" cy="16" r="82"/>
          <circle cx="268" cy="-8" r="68"/>
          <circle cx="64" cy="126" r="64"/>
        </g>
        <g fill="url(#folLight-${idSuffix})">
          <circle cx="48" cy="18" r="70"/>
          <circle cx="164" cy="-2" r="58"/>
          <circle cx="84" cy="108" r="42"/>
          <circle cx="250" cy="-16" r="44"/>
        </g>
      </g>

      <!-- Top-Right Canopy -->
      <g class="sway-canopy-r">
        <g fill="url(#folDark-${idSuffix})" stroke="#133d14" stroke-width="3.5">
          <circle cx="1248" cy="36" r="98"/>
          <circle cx="1128" cy="14" r="84"/>
          <circle cx="1012" cy="-10" r="66"/>
          <circle cx="1216" cy="128" r="64"/>
        </g>
        <g fill="url(#folLight-${idSuffix})">
          <circle cx="1226" cy="18" r="72"/>
          <circle cx="1116" cy="-4" r="58"/>
          <circle cx="1194" cy="108" r="42"/>
          <circle cx="1032" cy="-16" r="44"/>
        </g>
      </g>

      <!-- Swaying Foreground Tropical Ferns -->
      <g class="sway-fern fern-bl">
        <path d="M-8 712 Q46 618 118 594 Q78 632 52 666 Q98 634 146 626 Q94 662 62 692 Q108 672 154 676 Q92 706 16 720 Z"
              fill="url(#fern-${idSuffix})" stroke="#144316" stroke-width="2.5" stroke-linejoin="round"/>
      </g>
      <g class="sway-fern fern-br">
        <path d="M1288 712 Q1234 618 1162 594 Q1202 632 1228 666 Q1182 634 1134 626 Q1186 662 1218 692 Q1172 672 1126 676 Q1188 706 1264 720 Z"
              fill="url(#fern-${idSuffix})" stroke="#144316" stroke-width="2.5" stroke-linejoin="round"/>
      </g>
    </svg>`;
  }

  /* ----------------------------------------------------------------
     SEMI-REALISTIC ARTICULATED ANIMALS
  ---------------------------------------------------------------- */

  /** 1. Green Parrot (पोपट — Voice Guide) with breathing, blinking,
   *     head tilt, tail bob, wing flutter, speaking beak & glowing headphones */
  function parrotSVG(idSuffix = 'p') {
    return `
    <svg viewBox="0 0 190 240" class="char-svg parrot-svg" aria-hidden="true">
      <defs>
        <linearGradient id="pBody-${idSuffix}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#a8f04a"/>
          <stop offset="52%" stop-color="#4db828"/>
          <stop offset="100%" stop-color="#216e16"/>
        </linearGradient>
        <linearGradient id="pBelly-${idSuffix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff59d"/>
          <stop offset="65%" stop-color="#c6ec4d"/>
          <stop offset="100%" stop-color="#76c42d"/>
        </linearGradient>
        <linearGradient id="pWing-${idSuffix}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#66cc33"/>
          <stop offset="55%" stop-color="#2e8522"/>
          <stop offset="100%" stop-color="#195213"/>
        </linearGradient>
        <linearGradient id="pBeak-${idSuffix}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ff8a75"/>
          <stop offset="55%" stop-color="#e53935"/>
          <stop offset="100%" stop-color="#8e1b1b"/>
        </linearGradient>
        <linearGradient id="pHpBand-${idSuffix}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#1d3557"/>
          <stop offset="50%" stop-color="#45a8ff"/>
          <stop offset="100%" stop-color="#1d3557"/>
        </linearGradient>
      </defs>

      <!-- Soft branch contact shadow -->
      <ellipse cx="102" cy="176" rx="46" ry="8" fill="#1b3a12" opacity="0.28"/>

      <!-- Tail feathers (pivot at base) -->
      <g class="parrot-tail">
        <path d="M58 148 L18 220 Q34 228 48 202 L72 156 Z" fill="#1f6b23" stroke="#123d13" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M68 152 L42 230 Q58 232 68 206 L82 156 Z" fill="#43a047" stroke="#123d13" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M78 152 L70 212 Q84 214 90 188 L94 154 Z" fill="#039be5" stroke="#0d3b66" stroke-width="2.5" stroke-linejoin="round"/>
      </g>

      <!-- Feet gripping branch -->
      <g fill="#f4a227" stroke="#6d3c00" stroke-width="2.2">
        <path d="M84 158 Q79 172 86 179 Q93 181 97 174 L97 158 Z"/>
        <path d="M108 158 Q103 172 110 179 Q117 181 121 174 L121 158 Z"/>
      </g>

      <!-- Breathing Body + Wing -->
      <g class="parrot-breath">
        <path d="M54 98 C50 56 80 34 114 42 C142 50 152 84 142 122 C134 152 114 169 86 167 C62 165 56 134 54 98 Z"
              fill="url(#pBody-${idSuffix})" stroke="#174212" stroke-width="3.2"/>
        <!-- Soft sunlit belly -->
        <path d="M104 82 C128 84 140 108 134 135 C128 155 110 164 95 157 C84 142 84 102 104 82 Z"
              fill="url(#pBelly-${idSuffix})" opacity="0.92"/>
        <!-- Scalloped chest feather lines -->
        <g fill="none" stroke="#8ab82d" stroke-width="1.6" opacity="0.55">
          <path d="M98 118 Q108 124 118 118"/>
          <path d="M102 132 Q112 138 122 132"/>
          <path d="M100 146 Q110 152 120 146"/>
        </g>

        <!-- Articulated Wing -->
        <g class="parrot-wing">
          <path d="M62 96 C46 118 45 148 58 162 C80 162 98 145 104 120 C102 100 84 90 62 96 Z"
                fill="url(#pWing-${idSuffix})" stroke="#174212" stroke-width="2.8"/>
          <path d="M57 118 C65 115 80 120 90 130 C78 137 62 137 54 130 Z" fill="#ffd54f" stroke="#174212" stroke-width="1.8"/>
          <path d="M54 132 C64 132 78 137 87 145 C72 151 60 151 52 142 Z" fill="#29b6f6" stroke="#174212" stroke-width="1.8"/>
          <path d="M54 146 C64 146 74 150 81 157 C68 161 58 161 53 152 Z" fill="#ffca28" stroke="#174212" stroke-width="1.8"/>
        </g>

        <!-- Articulated Head Group -->
        <g class="parrot-head">
          <!-- Head crest tuft -->
          <path d="M96 42 Q106 23 122 33 Q116 40 112 44 Z" fill="#8df043" stroke="#174212" stroke-width="2.2"/>
          <!-- Cheek blush -->
          <ellipse cx="110" cy="83" rx="7" ry="4" fill="#ff8a80" opacity="0.62"/>
          <!-- Eye patch -->
          <ellipse cx="119" cy="69" rx="16.5" ry="14.5" fill="#fffdf0" stroke="#174212" stroke-width="2.2"/>
          <!-- Eye -->
          <circle cx="122" cy="69" r="8.2" fill="#18202c"/>
          <circle cx="124.8" cy="65.8" r="3.1" fill="#ffffff"/>
          <circle cx="120" cy="72" r="1.2" fill="#ffffff"/>
          <!-- Blinking Eyelid -->
          <ellipse cx="119" cy="69" rx="16" ry="14" fill="#52b82a" class="eyelid parrot-eyelid"/>

          <!-- Articulated Beak -->
          <g class="parrot-beak-upper">
            <path d="M133 61 C156 59 166 76 156 91 C149 94 141 87 137 80 Z"
                  fill="url(#pBeak-${idSuffix})" stroke="#5c0d0d" stroke-width="2.8" stroke-linejoin="round"/>
            <path d="M140 65 Q150 66 154 73" fill="none" stroke="#ffbbb0" stroke-width="2.2" stroke-linecap="round" opacity="0.7"/>
          </g>
          <g class="parrot-beak-lower">
            <path d="M134 79 C144 79 150 86 146 95 C137 97 130 90 131 83 Z"
                  fill="#c62828" stroke="#5c0d0d" stroke-width="2.4"/>
          </g>

          <!-- Headphones Band -->
          <path d="M74 70 C74 26 125 20 130 50" fill="none" stroke="#10253f" stroke-width="10" stroke-linecap="round"/>
          <path d="M74 70 C74 26 125 20 130 50" fill="none" stroke="url(#pHpBand-${idSuffix})" stroke-width="5" stroke-linecap="round"/>
          <!-- Glowing Earcup -->
          <g transform="rotate(-12 80 76)">
            <rect x="65" y="57" width="28" height="38" rx="13" fill="#17304d" stroke="#091522" stroke-width="3"/>
            <rect x="69" y="62" width="18" height="28" rx="9" fill="#ffb300"/>
            <rect x="72" y="65" width="9" height="11" rx="4.5" fill="#fff59d" class="hp-glow"/>
          </g>
          <!-- Mic boom -->
          <path d="M84 87 Q105 100 134 92" fill="none" stroke="#17304d" stroke-width="3.5" stroke-linecap="round"/>
          <circle cx="136" cy="91" r="4.8" fill="#263238" stroke="#4fc3f7" stroke-width="1.8" class="hp-glow"/>
        </g>
      </g>
    </svg>`;
  }

  /** 2. Baby Elephant (हत्ती — Cheering Friend) with flapping ears,
   *     swaying trunk, blinking eyes, wagging tail & sparkling water spray */
  function elephantSVG(idSuffix = 'e') {
    return `
    <svg viewBox="0 0 225 200" class="char-svg elephant-svg" aria-hidden="true">
      <defs>
        <linearGradient id="eSkin-${idSuffix}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#d2dce6"/>
          <stop offset="52%" stop-color="#9aaab9"/>
          <stop offset="100%" stop-color="#69798a"/>
        </linearGradient>
        <linearGradient id="eSkinDark-${idSuffix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#8b9bae"/>
          <stop offset="100%" stop-color="#5d6d7e"/>
        </linearGradient>
        <radialGradient id="eEarIn-${idSuffix}" cx="45%" cy="45%" r="60%">
          <stop offset="0%" stop-color="#ffd1e1"/>
          <stop offset="100%" stop-color="#ec7aa1"/>
        </radialGradient>
      </defs>

      <!-- Soft ground contact shadow -->
      <ellipse cx="98" cy="186" rx="68" ry="11" fill="#1e3f16" opacity="0.28"/>

      <!-- Wagging Tail -->
      <g class="ele-tail">
        <path d="M38 118 Q16 130 18 150" fill="none" stroke="#6d7e90" stroke-width="5.5" stroke-linecap="round"/>
        <ellipse cx="18" cy="154" rx="6" ry="9" fill="#4f5f70"/>
      </g>

      <!-- Back legs -->
      <rect x="48" y="136" width="29" height="46" rx="13" fill="url(#eSkinDark-${idSuffix})" stroke="#2d3c4d" stroke-width="3"/>
      <rect x="106" y="138" width="29" height="45" rx="13" fill="url(#eSkinDark-${idSuffix})" stroke="#2d3c4d" stroke-width="3"/>

      <!-- Breathing Body -->
      <g class="ele-breath">
        <ellipse cx="90" cy="121" rx="58" ry="46" fill="url(#eSkin-${idSuffix})" stroke="#2d3c4d" stroke-width="3.2"/>
        <!-- Soft sunlit back rim -->
        <path d="M46 100 Q88 68 134 94" fill="none" stroke="#e9eff5" stroke-width="6" stroke-linecap="round" opacity="0.45"/>

        <!-- Front legs -->
        <rect x="58" y="140" width="31" height="47" rx="13" fill="url(#eSkin-${idSuffix})" stroke="#2d3c4d" stroke-width="3"/>
        <rect x="98" y="140" width="31" height="47" rx="13" fill="url(#eSkin-${idSuffix})" stroke="#2d3c4d" stroke-width="3"/>
        <!-- Rounded Toenails -->
        <g fill="#f8fafc" stroke="#475569" stroke-width="1.5">
          <path d="M62 185 Q66 177 70 185 Z"/><path d="M72 185 Q76 177 80 185 Z"/><path d="M81 185 Q84 178 87 185 Z"/>
          <path d="M102 185 Q106 177 110 185 Z"/><path d="M112 185 Q116 177 120 185 Z"/><path d="M121 185 Q124 178 127 185 Z"/>
        </g>

        <!-- Back Ear (flaps softly) -->
        <g class="ele-ear-back">
          <ellipse cx="152" cy="70" rx="23" ry="31" transform="rotate(15 152 70)" fill="#98a7b8" stroke="#2d3c4d" stroke-width="3"/>
          <ellipse cx="152" cy="72" rx="14" ry="21" transform="rotate(15 152 72)" fill="url(#eEarIn-${idSuffix})"/>
        </g>

        <!-- Head -->
        <circle cx="124" cy="78" r="45" fill="url(#eSkin-${idSuffix})" stroke="#2d3c4d" stroke-width="3.2"/>
        <!-- Hair tuft -->
        <path d="M118 33 Q122 20 128 33 M126 34 Q134 22 136 35" fill="none" stroke="#475569" stroke-width="3" stroke-linecap="round"/>

        <!-- Articulated Swaying Trunk + Water Spray -->
        <g class="ele-trunk">
          <path d="M152 88 C176 88 190 74 186 54 C184 46 200 42 202 58 C206 90 184 122 146 118 Z"
                fill="url(#eSkin-${idSuffix})" stroke="#2d3c4d" stroke-width="3.2" stroke-linejoin="round"/>
          <path d="M168 96 Q177 98 179 105" fill="none" stroke="#475569" stroke-width="2" stroke-linecap="round"/>
          <path d="M176 86 Q185 88 188 93" fill="none" stroke="#475569" stroke-width="2" stroke-linecap="round"/>
          <!-- Sparkling Water Droplet Spray (visible during .cheering!) -->
          <g class="ele-water-spray">
            <path d="M194 46 Q204 22 222 14" fill="none" stroke="#b3e5fc" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="4,5"/>
            <path d="M192 44 Q192 16 178 6" fill="none" stroke="#81d4fa" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="4,5"/>
            <path d="M196 48 Q210 34 220 38" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-dasharray="3,4"/>
            <circle cx="206" cy="18" r="4.5" fill="#e1f5fe"/>
            <circle cx="182" cy="12" r="4" fill="#81d4fa"/>
            <circle cx="218" cy="28" r="3.5" fill="#ffffff"/>
            <circle cx="195" cy="22" r="3" fill="#4fc3f7"/>
          </g>
        </g>

        <!-- Smile -->
        <path d="M134 106 Q144 120 154 108" fill="#ff6b8b" stroke="#2d3c4d" stroke-width="2.4"/>
        <!-- Cheek blush -->
        <ellipse cx="124" cy="90" rx="8.5" ry="4.5" fill="#f48fb1" opacity="0.58"/>
        <!-- Expressive Eye -->
        <ellipse cx="138" cy="72" rx="9.5" ry="11" fill="#ffffff" stroke="#2d3c4d" stroke-width="2.2"/>
        <circle cx="141" cy="73" r="6" fill="#1b2638"/>
        <circle cx="143" cy="70" r="2.4" fill="#ffffff"/>
        <ellipse cx="138" cy="72" rx="9.5" ry="11" fill="#9aaab9" class="eyelid ele-eyelid"/>

        <!-- Front Big Flapping Ear -->
        <g class="ele-ear-front">
          <path d="M100 54 C64 38 44 62 50 94 C56 122 84 127 100 108 Z"
                fill="url(#eSkin-${idSuffix})" stroke="#2d3c4d" stroke-width="3.2"/>
          <path d="M93 62 C70 52 57 69 62 90 C66 108 83 112 93 100 Z"
                fill="url(#eEarIn-${idSuffix})"/>
        </g>
      </g>
    </svg>`;
  }

  /** 3. Spotted Deer (हरीण — Home Screen) with blinking, ear twitches & gentle head nod */
  function deerSVG() {
    return `
    <svg viewBox="0 0 185 180" class="char-svg deer-svg" aria-hidden="true">
      <defs>
        <linearGradient id="dCoat" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#e3a660"/>
          <stop offset="60%" stop-color="#c47e39"/>
          <stop offset="100%" stop-color="#8c501d"/>
        </linearGradient>
      </defs>

      <!-- Soft ground shadow -->
      <ellipse cx="84" cy="166" rx="58" ry="10" fill="#1f4117" opacity="0.28"/>

      <!-- Tail -->
      <ellipse cx="32" cy="118" rx="12" ry="8" transform="rotate(-24 32 118)" fill="#fff8e1" stroke="#6d4c41" stroke-width="2.4"/>

      <!-- Breathing Body -->
      <g class="deer-breath">
        <ellipse cx="78" cy="128" rx="50" ry="31" fill="url(#dCoat)" stroke="#4f2f12" stroke-width="3.2"/>
        <rect x="64" y="140" width="54" height="23" rx="11" fill="#b47030" stroke="#4f2f12" stroke-width="2.8"/>
        <ellipse cx="118" cy="153" rx="10" ry="8" fill="#4f2f12"/>
        <!-- Dappled spots -->
        <g fill="#fff5d8" opacity="0.92">
          <circle cx="56" cy="118" r="5"/><circle cx="74" cy="112" r="4.6"/><circle cx="90" cy="124" r="5.2"/>
          <circle cx="64" cy="132" r="3.6"/><circle cx="48" cy="132" r="3.5"/><circle cx="80" cy="136" r="3.2"/>
        </g>

        <!-- Neck -->
        <path d="M98 114 L108 72 L132 78 L124 122 Z" fill="url(#dCoat)" stroke="#4f2f12" stroke-width="3"/>
        <path d="M114 78 L128 82 L120 118 L108 116 Z" fill="#fff5d8"/>

        <!-- Articulated Head Group -->
        <g class="deer-head">
          <!-- Antlers -->
          <path d="M108 42 Q112 18 100 12 M109 28 Q119 22 123 15" fill="none" stroke="#6d4c41" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M126 42 Q132 18 145 14 M131 28 Q126 20 128 14" fill="none" stroke="#6d4c41" stroke-width="4.5" stroke-linecap="round"/>
          <!-- Twitching Ears -->
          <g class="deer-ear-r">
            <ellipse cx="136" cy="52" rx="17" ry="9.5" transform="rotate(-20 136 52)" fill="url(#dCoat)" stroke="#4f2f12" stroke-width="2.8"/>
            <ellipse cx="136" cy="52" rx="10" ry="4.5" transform="rotate(-20 136 52)" fill="#ffd8c2"/>
          </g>
          <g class="deer-ear-l">
            <ellipse cx="96" cy="52" rx="18" ry="10" transform="rotate(20 96 52)" fill="url(#dCoat)" stroke="#4f2f12" stroke-width="2.8"/>
            <ellipse cx="96" cy="52" rx="10" ry="5" transform="rotate(20 96 52)" fill="#ffd8c2"/>
          </g>
          <!-- Head -->
          <ellipse cx="118" cy="66" rx="29" ry="26" fill="url(#dCoat)" stroke="#4f2f12" stroke-width="3.2"/>
          <ellipse cx="136" cy="78" rx="14.5" ry="11" fill="#fff5d8" stroke="#4f2f12" stroke-width="2.4"/>
          <ellipse cx="145" cy="74" rx="5.5" ry="4" fill="#3a2016"/>
          <path d="M133 82 Q139 87 145 82" fill="none" stroke="#3a2016" stroke-width="2.2" stroke-linecap="round"/>
          <ellipse cx="110" cy="75" rx="6.5" ry="3.5" fill="#ff9e80" opacity="0.55"/>
          <!-- Blinking Eye -->
          <ellipse cx="122" cy="62" rx="8.8" ry="10.2" fill="#2c170d"/>
          <circle cx="124.8" cy="58.5" r="3.2" fill="#ffffff"/>
          <circle cx="120" cy="65" r="1.4" fill="#ffffff"/>
          <ellipse cx="122" cy="62" rx="9.2" ry="10.5" fill="#c47e39" class="eyelid deer-eyelid"/>
        </g>
      </g>
    </svg>`;
  }

  /** 4. Smiling Lion (सिंह — Home Screen & Victory) with swaying mane,
   *     swinging tail, waving paw, blinking eyes & victory sparkles */
  function lionSVG(idSuffix = 'l') {
    return `
    <svg viewBox="0 0 218 218" class="char-svg lion-svg" aria-hidden="true">
      <defs>
        <radialGradient id="lMane-${idSuffix}" cx="45%" cy="35%" r="65%">
          <stop offset="0%" stop-color="#ffb72b"/>
          <stop offset="60%" stop-color="#c96408"/>
          <stop offset="100%" stop-color="#7c3605"/>
        </radialGradient>
        <linearGradient id="lFur-${idSuffix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffe082"/>
          <stop offset="60%" stop-color="#f2aa3c"/>
          <stop offset="100%" stop-color="#c97b1e"/>
        </linearGradient>
      </defs>

      <!-- Ground shadow -->
      <ellipse cx="112" cy="200" rx="54" ry="10" fill="#1f4117" opacity="0.28"/>

      <!-- Swinging Tail -->
      <g class="lion-tail">
        <path d="M150 162 Q188 158 192 122" fill="none" stroke="#d97706" stroke-width="7.5" stroke-linecap="round"/>
        <path d="M192 122 C178 112 184 96 198 100 C210 105 206 124 192 126 Z" fill="#a84805" stroke="#4f2304" stroke-width="2.5"/>
      </g>

      <!-- Legs -->
      <rect x="80" y="160" width="27" height="38" rx="12" fill="url(#lFur-${idSuffix})" stroke="#4f2304" stroke-width="3"/>
      <rect x="118" y="160" width="27" height="38" rx="12" fill="url(#lFur-${idSuffix})" stroke="#4f2304" stroke-width="3"/>

      <!-- Breathing Body -->
      <g class="lion-breath">
        <ellipse cx="112" cy="150" rx="45" ry="39" fill="url(#lFur-${idSuffix})" stroke="#4f2304" stroke-width="3.2"/>
        <ellipse cx="110" cy="152" rx="25" ry="25" fill="#fff4c4"/>

        <!-- Waving Paw -->
        <g class="lion-paw-wave">
          <path d="M74 136 Q46 124 40 100" fill="none" stroke="#4f2304" stroke-width="24" stroke-linecap="round"/>
          <path d="M74 136 Q46 124 40 100" fill="none" stroke="#f2aa3c" stroke-width="18" stroke-linecap="round"/>
          <circle cx="38" cy="96" r="14.5" fill="#ffe082" stroke="#4f2304" stroke-width="3"/>
          <circle cx="34" cy="94" r="3" fill="#e59a32"/>
          <circle cx="42" cy="93" r="3" fill="#e59a32"/>
        </g>

        <!-- Right arm -->
        <path d="M144 136 Q160 150 148 170" fill="none" stroke="#4f2304" stroke-width="23" stroke-linecap="round"/>
        <path d="M144 136 Q160 150 148 170" fill="none" stroke="#f2b24c" stroke-width="17" stroke-linecap="round"/>

        <!-- Swaying Fluffy Mane + Face -->
        <g class="lion-mane-sway">
          <path d="M112 20 C130 18 145 26 153 39 C170 43 178 58 174 74 C182 88 176 109 162 117 C157 132 140 140 124 136 C112 144 96 140 87 130 C68 132 54 118 54 100 C43 85 48 64 62 56 C62 37 77 25 94 26 C100 20 106 20 112 20 Z"
                fill="url(#lMane-${idSuffix})" stroke="#4f2304" stroke-width="3.2" stroke-linejoin="round"/>
          <!-- Ears -->
          <circle cx="79" cy="52" r="13.5" fill="#ffe082" stroke="#4f2304" stroke-width="3"/>
          <circle cx="79" cy="52" r="7" fill="#ffb899"/>
          <circle cx="145" cy="52" r="13.5" fill="#ffe082" stroke="#4f2304" stroke-width="3"/>
          <circle cx="145" cy="52" r="7" fill="#ffb899"/>
          <!-- Face -->
          <circle cx="112" cy="85" r="39" fill="url(#lFur-${idSuffix})" stroke="#4f2304" stroke-width="3"/>
          <!-- Cheeks -->
          <ellipse cx="84" cy="94" rx="7.5" ry="4" fill="#ff9e80" opacity="0.58"/>
          <ellipse cx="140" cy="94" rx="7.5" ry="4" fill="#ff9e80" opacity="0.58"/>
          <!-- Eyes + Blinking eyelids -->
          <circle cx="97" cy="79" r="7.8" fill="#18202c"/>
          <circle cx="99.6" cy="76" r="2.8" fill="#ffffff"/>
          <circle cx="127" cy="79" r="7.8" fill="#18202c"/>
          <circle cx="129.6" cy="76" r="2.8" fill="#ffffff"/>
          <circle cx="97" cy="79" r="8.2" fill="#f2aa3c" class="eyelid lion-eyelid"/>
          <circle cx="127" cy="79" r="8.2" fill="#f2aa3c" class="eyelid lion-eyelid"/>
          <!-- Muzzle -->
          <ellipse cx="102" cy="98" rx="13.5" ry="10.5" fill="#fff4c4"/>
          <ellipse cx="122" cy="98" rx="13.5" ry="10.5" fill="#fff4c4"/>
          <path d="M99 103 Q112 120 125 103 Z" fill="#e53935" stroke="#4f2304" stroke-width="2"/>
          <path d="M104 89 Q112 85 120 89 Q112 97 104 89 Z" fill="#4f2304"/>
        </g>
      </g>
    </svg>`;
  }

  /** 5. Mischievous Brown Monkey (माकड) in 3 articulated poses: 'wave' | 'pump' | 'laugh' */
  function monkeySVG(pose = 'wave', idSuffix = 'm') {
    const face = (eyelidClass) => `
      <!-- Ears -->
      <circle cx="67" cy="68" r="17.5" fill="url(#mFur-${idSuffix})" stroke="#382014" stroke-width="3"/>
      <circle cx="67" cy="68" r="10.5" fill="#f7cfa8"/>
      <circle cx="137" cy="68" r="17.5" fill="url(#mFur-${idSuffix})" stroke="#382014" stroke-width="3"/>
      <circle cx="137" cy="68" r="10.5" fill="#f7cfa8"/>
      <!-- Head -->
      <ellipse cx="102" cy="72" rx="38" ry="35" fill="url(#mFur-${idSuffix})" stroke="#382014" stroke-width="3.2"/>
      <!-- Tuft -->
      <path d="M90 38 Q98 22 106 37 Q113 26 119 39" fill="#8d5524" stroke="#382014" stroke-width="2.5" stroke-linejoin="round"/>
      <!-- Warm heart-shaped face mask -->
      <path d="M73 68 C73 51 94 49 102 60 C110 49 131 51 131 68 C135 91 120 103 102 103 C84 103 69 91 73 68 Z"
            fill="url(#mFace-${idSuffix})" stroke="#5c3a21" stroke-width="2"/>
      <!-- Cheeks -->
      <ellipse cx="81" cy="81" rx="6.5" ry="3.5" fill="#ff8a80" opacity="0.58"/>
      <ellipse cx="123" cy="81" rx="6.5" ry="3.5" fill="#ff8a80" opacity="0.58"/>
      <!-- Expressive Eyes + Blinking eyelids -->
      <circle cx="90" cy="68" r="7.2" fill="#18202c"/>
      <circle cx="92.2" cy="65.5" r="2.6" fill="#ffffff"/>
      <circle cx="114" cy="68" r="7.2" fill="#18202c"/>
      <circle cx="116.2" cy="65.5" r="2.6" fill="#ffffff"/>
      <circle cx="90" cy="68" r="7.6" fill="#f3c59b" class="eyelid ${eyelidClass}"/>
      <circle cx="114" cy="68" r="7.6" fill="#f3c59b" class="eyelid ${eyelidClass}"/>
      <!-- Nose & Grin -->
      <circle cx="99" cy="77" r="2" fill="#5c3a21"/>
      <circle cx="105" cy="77" r="2" fill="#5c3a21"/>
      <path d="M87 85 Q102 103 117 85 Z" fill="#c62828" stroke="#382014" stroke-width="2.2"/>
      <path d="M92 86 Q102 90 112 86" fill="#ffffff"/>
    `;

    const defs = `
      <defs>
        <linearGradient id="mFur-${idSuffix}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#a86832"/>
          <stop offset="55%" stop-color="#844d20"/>
          <stop offset="100%" stop-color="#572f10"/>
        </linearGradient>
        <linearGradient id="mFace-${idSuffix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffe1c2"/>
          <stop offset="100%" stop-color="#ebb687"/>
        </linearGradient>
      </defs>`;

    if (pose === 'pump') {
      return `
      <svg viewBox="0 0 240 212" class="char-svg monkey-svg monkey-pump" aria-hidden="true">
        ${defs}
        <ellipse cx="122" cy="194" rx="88" ry="11" fill="#1e3f16" opacity="0.28"/>
        <!-- Swinging Curled Tail -->
        <g class="monkey-tail">
          <path d="M170 150 C212 152 224 96 198 84 C182 78 176 96 190 102" fill="none" stroke="#844d20" stroke-width="11.5" stroke-linecap="round"/>
          <path d="M170 150 C212 152 224 96 198 84 C182 78 176 96 190 102" fill="none" stroke="#382014" stroke-width="2.8" stroke-linecap="round" opacity="0.3"/>
        </g>
        <!-- Air hose -->
        <path d="M74 178 Q42 186 22 176" fill="none" stroke="#263238" stroke-width="6.5" stroke-linecap="round"/>
        <!-- Deflated balloons on ground -->
        <ellipse cx="18" cy="178" rx="14" ry="9" fill="#ec407a" stroke="#382014" stroke-width="2"/>
        <ellipse cx="42" cy="188" rx="13" ry="8" fill="#ffca28" stroke="#382014" stroke-width="2"/>
        <ellipse cx="204" cy="184" rx="14" ry="8" fill="#29b6f6" stroke="#382014" stroke-width="2"/>
        <!-- Brass/Wood Air Pump Base & Cylinder -->
        <rect x="64" y="172" width="44" height="13" rx="4" fill="#c68b59" stroke="#382014" stroke-width="3"/>
        <rect x="78" y="124" width="16" height="52" rx="4" fill="#ffd54f" stroke="#5c3600" stroke-width="3"/>
        <rect x="81" y="126" width="4" height="46" fill="#fff9c4" opacity="0.7"/>
        <!-- Monkey Body & Legs -->
        <g class="monkey-body-bob">
          <ellipse cx="150" cy="140" rx="35" ry="39" fill="url(#mFur-${idSuffix})" stroke="#382014" stroke-width="3.2"/>
          <ellipse cx="144" cy="144" rx="21" ry="26" fill="url(#mFace-${idSuffix})"/>
          <ellipse cx="124" cy="179" rx="18" ry="10" fill="#f7cfa8" stroke="#382014" stroke-width="3"/>
          <ellipse cx="166" cy="180" rx="18" ry="10" fill="#f7cfa8" stroke="#382014" stroke-width="3"/>
          <!-- Pumping Plunger + Arms -->
          <g class="pump-plunger">
            <rect x="83" y="96" width="6" height="32" fill="#90a4ae" stroke="#263238" stroke-width="2"/>
            <rect x="59" y="90" width="54" height="11" rx="5" fill="#8d5524" stroke="#382014" stroke-width="3"/>
            <path d="M128 118 Q105 102 92 96" fill="none" stroke="#844d20" stroke-width="14.5" stroke-linecap="round"/>
            <circle cx="92" cy="96" r="9.5" fill="#f7cfa8" stroke="#382014" stroke-width="2.5"/>
            <path d="M140 124 Q112 108 74 96" fill="none" stroke="#844d20" stroke-width="14.5" stroke-linecap="round"/>
            <circle cx="74" cy="96" r="9.5" fill="#f7cfa8" stroke="#382014" stroke-width="2.5"/>
          </g>
          <g transform="translate(46, 6)">${face('monkey-eyelid')}</g>
        </g>
      </svg>`;
    }

    if (pose === 'laugh') {
      return `
      <svg viewBox="0 0 212 222" class="char-svg monkey-svg monkey-laugh" aria-hidden="true">
        ${defs}
        <ellipse cx="102" cy="204" rx="48" ry="10" fill="#2d1706" opacity="0.34"/>
        <g class="monkey-tail">
          <path d="M134 148 C178 150 190 94 168 80 C152 70 144 88 158 96" fill="none" stroke="#844d20" stroke-width="11.5" stroke-linecap="round"/>
        </g>
        <rect x="74" y="160" width="22" height="36" rx="10" fill="url(#mFur-${idSuffix})" stroke="#382014" stroke-width="3"/>
        <ellipse cx="82" cy="196" rx="15" ry="9" fill="#f7cfa8" stroke="#382014" stroke-width="3"/>
        <rect x="110" y="160" width="22" height="36" rx="10" fill="url(#mFur-${idSuffix})" stroke="#382014" stroke-width="3"/>
        <ellipse cx="122" cy="196" rx="15" ry="9" fill="#f7cfa8" stroke="#382014" stroke-width="3"/>
        <g class="monkey-laugh-body">
          <ellipse cx="102" cy="140" rx="34" ry="38" fill="url(#mFur-${idSuffix})" stroke="#382014" stroke-width="3.2"/>
          <ellipse cx="102" cy="144" rx="20" ry="25" fill="url(#mFace-${idSuffix})"/>
          <path d="M128 124 Q154 140 126 152" fill="none" stroke="#844d20" stroke-width="14.5" stroke-linecap="round"/>
          <circle cx="124" cy="152" r="9.5" fill="#f7cfa8" stroke="#382014" stroke-width="2.5"/>
          ${face('monkey-eyelid')}
          <g class="monkey-giggle-hand">
            <path d="M74 122 Q56 106 82 90" fill="none" stroke="#844d20" stroke-width="14.5" stroke-linecap="round"/>
            <circle cx="86" cy="90" r="10.5" fill="#f7cfa8" stroke="#382014" stroke-width="2.5"/>
          </g>
        </g>
      </svg>`;
    }

    // Default 'wave' pose
    return `
    <svg viewBox="0 0 212 222" class="char-svg monkey-svg monkey-wave" aria-hidden="true">
      ${defs}
      <ellipse cx="102" cy="204" rx="48" ry="10" fill="#1e3f16" opacity="0.28"/>
      <g class="monkey-tail">
        <path d="M134 148 C178 148 190 94 168 80 C152 70 144 88 158 96" fill="none" stroke="#844d20" stroke-width="11.5" stroke-linecap="round"/>
      </g>
      <rect x="74" y="160" width="22" height="36" rx="10" fill="url(#mFur-${idSuffix})" stroke="#382014" stroke-width="3"/>
      <ellipse cx="82" cy="196" rx="15" ry="9" fill="#f7cfa8" stroke="#382014" stroke-width="3"/>
      <rect x="110" y="160" width="22" height="36" rx="10" fill="url(#mFur-${idSuffix})" stroke="#382014" stroke-width="3"/>
      <ellipse cx="122" cy="196" rx="15" ry="9" fill="#f7cfa8" stroke="#382014" stroke-width="3"/>
      <g class="monkey-body-bob">
        <ellipse cx="102" cy="140" rx="34" ry="38" fill="url(#mFur-${idSuffix})" stroke="#382014" stroke-width="3.2"/>
        <ellipse cx="102" cy="144" rx="20" ry="25" fill="url(#mFace-${idSuffix})"/>
        <g class="monkey-arm-wave">
          <path d="M74 122 Q48 112 40 88" fill="none" stroke="#844d20" stroke-width="14.5" stroke-linecap="round"/>
          <circle cx="38" cy="84" r="10.5" fill="#f7cfa8" stroke="#382014" stroke-width="2.5"/>
        </g>
        <path d="M130 126 Q150 140 142 158" fill="none" stroke="#844d20" stroke-width="14.5" stroke-linecap="round"/>
        <circle cx="141" cy="160" r="9.5" fill="#f7cfa8" stroke="#382014" stroke-width="2.5"/>
        ${face('monkey-eyelid')}
      </g>
    </svg>`;
  }

  /* ----------------------------------------------------------------
     REALISTIC WOODEN SAILBOAT WITH FOAM WAKE & CRISP HIGH-CONTRAST SAIL
  ---------------------------------------------------------------- */
  function boatSVG(text, isSentence) {
    const len = [...text].length;
    let fontSize = 54;
    if (isSentence || len > 12) fontSize = 22;
    else if (len > 8) fontSize = 28;
    else if (len > 5) fontSize = 35;
    else if (len > 3) fontSize = 44;

    const uid = `b${Math.floor(Math.random() * 99999)}`;
    return `
    <div class="boat-graphic">
      <svg viewBox="0 0 290 236" class="boat-svg" aria-hidden="true">
        <defs>
          <linearGradient id="sailG-${uid}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="68%" stop-color="#fff8e6"/>
            <stop offset="100%" stop-color="#e5d0ad"/>
          </linearGradient>
          <linearGradient id="hullG-${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#d4924c"/>
            <stop offset="45%" stop-color="#a35e21"/>
            <stop offset="100%" stop-color="#5e320d"/>
          </linearGradient>
        </defs>
        <!-- Water Contact Shadow -->
        <ellipse cx="144" cy="216" rx="122" ry="11" fill="#013d63" opacity="0.34"/>
        <!-- Trailing Foam Wake -->
        <g class="boat-wake" fill="#ffffff" opacity="0.88">
          <ellipse cx="26" cy="214" rx="22" ry="6"/>
          <ellipse cx="56" cy="217" rx="18" ry="5"/>
          <ellipse cx="8" cy="212" rx="12" ry="4" opacity="0.65"/>
        </g>
        <!-- Mast -->
        <rect x="139" y="14" width="12" height="164" rx="5" fill="#7c4e24" stroke="#3c2008" stroke-width="2.8"/>
        <circle cx="145" cy="14" r="7.5" fill="#e0a96f" stroke="#3c2008" stroke-width="2.4"/>
        <!-- Rigging -->
        <path d="M144 22 L28 156 M146 22 L262 156" stroke="#7d5c48" stroke-width="2.4" stroke-dasharray="4,2" opacity="0.85"/>
        <!-- Yardarms -->
        <rect x="54" y="40" width="182" height="10" rx="5" fill="#9c6633" stroke="#3c2008" stroke-width="2.8"/>
        <rect x="60" y="142" width="170" height="9" rx="4" fill="#9c6633" stroke="#3c2008" stroke-width="2.4"/>
        <!-- High-contrast Billowing Sail -->
        <path d="M60 48 Q145 36 230 48 C222 86 224 120 232 146 Q145 134 58 146 C66 114 68 84 60 48 Z"
              fill="url(#sailG-${uid})" stroke="#7c5333" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M70 56 Q96 98 68 138" fill="none" stroke="#dcc39d" stroke-width="6" opacity="0.48"/>
        <!-- Realistic Planked Boat Hull -->
        <path d="M22 158 Q145 174 268 158 L244 206 Q145 222 46 206 Z"
              fill="url(#hullG-${uid})" stroke="#3c2008" stroke-width="3.8" stroke-linejoin="round"/>
        <path d="M22 158 Q145 170 268 158 Q250 148 145 153 Q40 148 22 158 Z"
              fill="#e0a569" stroke="#3c2008" stroke-width="2.8"/>
        <!-- Plank Grain Lines & Brass Rivets -->
        <path d="M36 178 Q145 192 254 178" fill="none" stroke="#4f290a" stroke-width="2.4"/>
        <path d="M44 194 Q145 207 246 194" fill="none" stroke="#4f290a" stroke-width="2"/>
        <g fill="#f6c768" stroke="#4f290a" stroke-width="1">
          <circle cx="52" cy="171" r="2.6"/><circle cx="145" cy="179" r="2.6"/><circle cx="238" cy="171" r="2.6"/>
        </g>
        <!-- Rope swag -->
        <path d="M44 170 Q72 192 100 172 Q128 192 156 172 Q184 192 212 172 Q232 184 248 170"
              fill="none" stroke="#f2dab0" stroke-width="4" stroke-linecap="round"/>
        <!-- Sparkling Bow Foam -->
        <g fill="#ffffff" opacity="0.94">
          <ellipse cx="100" cy="215" rx="28" ry="7"/>
          <ellipse cx="158" cy="217" rx="30" ry="7.5"/>
          <ellipse cx="212" cy="214" rx="26" ry="7"/>
          <ellipse cx="252" cy="208" rx="20" ry="6"/>
        </g>
      </svg>
      <div class="boat-word" style="font-size:${fontSize}px">${escapeHtml(text)}</div>
    </div>`;
  }

  /* ----------------------------------------------------------------
     3D GLOSSY SHADED BALLOONS
  ---------------------------------------------------------------- */
  function balloonHTML(text, paletteIdx, isSentence) {
    const p = BALLOON_PALETTES[paletteIdx % BALLOON_PALETTES.length];
    const len = [...text].length;
    let fontSize = 54;
    if (isSentence || len > 12) fontSize = 18;
    else if (len > 8) fontSize = 23;
    else if (len > 5) fontSize = 29;
    else if (len > 3) fontSize = 37;
    else if (len >= 2) fontSize = 44;

    const gradId = `b3D-${paletteIdx}`;
    return `
    <div class="balloon-graphic">
      <svg viewBox="0 0 156 220" class="balloon-svg" aria-hidden="true">
        <defs>
          <radialGradient id="${gradId}" cx="32%" cy="26%" r="74%">
            <stop offset="0%" stop-color="${p.light}"/>
            <stop offset="28%" stop-color="${p.mid}"/>
            <stop offset="68%" stop-color="${p.main}"/>
            <stop offset="100%" stop-color="${p.dark}"/>
          </radialGradient>
        </defs>
        <!-- Wavy String -->
        <path class="balloon-string" d="M78 140 Q62 164 78 184 Q94 202 74 218" fill="none" stroke="${p.stroke}" stroke-width="2.6" stroke-linecap="round" opacity="0.82"/>
        <!-- Rubber Knot -->
        <path d="M70 135 L86 135 L82 144 L74 144 Z" fill="${p.dark}" stroke="${p.stroke}" stroke-width="2"/>
        <!-- 3D Balloon Oval -->
        <ellipse cx="78" cy="75" rx="62" ry="67" fill="url(#${gradId})" stroke="${p.stroke}" stroke-width="3.2"/>
        <!-- Warm bounce rim on bottom-right -->
        <path d="M108 118 Q128 96 126 68" fill="none" stroke="${p.rim}" stroke-width="4" stroke-linecap="round" opacity="0.45"/>
        <!-- Crisp Specular Window Reflection -->
        <ellipse cx="50" cy="43" rx="14" ry="24" transform="rotate(28 50 43)" fill="#ffffff" opacity="0.54"/>
        <circle cx="38" cy="70" r="5.5" fill="#ffffff" opacity="0.48"/>
      </svg>
      <div class="balloon-word" style="font-size:${fontSize}px">${escapeHtml(text)}</div>
    </div>`;
  }

  /* ----------------------------------------------------------------
     DETAILED BANYAN TREEHOUSE (Bark grain, aerial roots, integrated shutter)
  ---------------------------------------------------------------- */
  function treehouseSVG(misses) {
    const rungs = [];
    for (let i = 0; i < 5; i++) {
      const built = i < misses;
      const y = 278 - i * 26;
      rungs.push(
        built
          ? `<g class="ladder-rung-built">
               <rect x="44" y="${y}" width="58" height="11" rx="4" fill="#dda15e" stroke="#3c2008" stroke-width="2.4"/>
               <line x1="48" y1="${y + 4}" x2="98" y2="${y + 4}" stroke="#8c5319" stroke-width="1.4" opacity="0.6"/>
             </g>`
          : `<rect x="44" y="${y}" width="58" height="9" rx="4" fill="#8b5a2b" stroke="#3c2008" stroke-width="1.5" opacity="0.22" stroke-dasharray="5,4"/>`
      );
    }

    return `
    <svg viewBox="0 0 290 350" class="treehouse-svg" aria-hidden="true">
      <defs>
        <linearGradient id="thBark" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#4e2b10"/>
          <stop offset="40%" stop-color="#8b552a"/>
          <stop offset="78%" stop-color="#6b3e1a"/>
          <stop offset="100%" stop-color="#3c2008"/>
        </linearGradient>
        <linearGradient id="thRoof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#c68642"/>
          <stop offset="100%" stop-color="#724118"/>
        </linearGradient>
      </defs>

      <!-- Root Shadow -->
      <ellipse cx="166" cy="340" rx="92" ry="11" fill="#1d3c14" opacity="0.32"/>

      <!-- Banyan Trunk with Aerial Roots -->
      <path d="M124 190 L122 338 L228 338 L224 190 Z" fill="url(#thBark)" stroke="#3c2008" stroke-width="3.8"/>
      <path d="M122 308 Q104 328 96 340 L132 340 Z" fill="#6b3e1a" stroke="#3c2008" stroke-width="2.5"/>
      <path d="M226 306 Q244 326 254 340 L216 340 Z" fill="#5e3413" stroke="#3c2008" stroke-width="2.5"/>
      <g fill="none" stroke="#3a1e09" stroke-width="2.6" opacity="0.6" stroke-linecap="round">
        <path d="M148 212 Q140 270 144 334"/>
        <path d="M186 208 Q198 270 192 334"/>
        <path d="M168 232 Q165 288 172 332"/>
      </g>
      <!-- Hanging banyan roots under deck -->
      <g fill="none" stroke="#6d4320" stroke-width="3.5" opacity="0.72" stroke-linecap="round">
        <path d="M214 202 Q220 250 212 292"/>
        <path d="M236 202 Q242 238 234 268"/>
      </g>

      <!-- Elevated Deck Platform & Railings -->
      <rect x="26" y="182" width="242" height="22" rx="6" fill="#cf9150" stroke="#3c2008" stroke-width="3.8"/>
      <g stroke="#3c2008" stroke-width="2.8">
        <rect x="34" y="140" width="12" height="44" rx="4" fill="#a86d32"/>
        <rect x="242" y="140" width="12" height="44" rx="4" fill="#a86d32"/>
        <rect x="32" y="144" width="60" height="8" rx="4" fill="#e0a569"/>
        <rect x="198" y="144" width="56" height="8" rx="4" fill="#e0a569"/>
        <line x1="40" y1="152" x2="78" y2="182" stroke="#c68642" stroke-width="5"/>
        <line x1="246" y1="152" x2="210" y2="182" stroke="#c68642" stroke-width="5"/>
      </g>

      <!-- Wooden Cabin -->
      <rect x="74" y="76" width="144" height="108" fill="#bf7f40" stroke="#3c2008" stroke-width="3.8"/>
      <g stroke="#7c4a1d" stroke-width="2" opacity="0.65">
        <line x1="94" y1="76" x2="94" y2="184"/><line x1="114" y1="76" x2="114" y2="184"/>
        <line x1="134" y1="76" x2="134" y2="184"/><line x1="154" y1="76" x2="154" y2="184"/>
        <line x1="174" y1="76" x2="174" y2="184"/><line x1="194" y1="76" x2="194" y2="184"/>
      </g>

      <!-- Computer Shop Window with Integrated Shutter Header -->
      <rect x="94" y="96" width="88" height="68" rx="6" fill="#1e293b" stroke="#3c2008" stroke-width="4"/>
      <rect x="108" y="112" width="58" height="36" rx="3" fill="#4fc3f7" stroke="#0f172a" stroke-width="2"/>
      <rect x="114" y="117" width="16" height="6" rx="2" fill="#e1f5fe" opacity="0.75"/>
      <rect x="130" y="148" width="14" height="8" fill="#90a4ae"/>
      <!-- Mini metallic shutter housing -->
      <rect x="94" y="96" width="88" height="13" rx="2" fill="#cbd5e1" stroke="#334155" stroke-width="2"/>
      <circle cx="102" cy="102.5" r="2.4" fill="#ef4444"/>
      <circle cx="110" cy="102.5" r="2.4" fill="#facc15"/>
      <circle cx="118" cy="102.5" r="2.4" fill="#22c55e"/>

      <!-- Shingled Roof + Mossy Vines -->
      <polygon points="42,82 146,16 250,82" fill="#6b3e1a" stroke="#3c2008" stroke-width="3.8" stroke-linejoin="round"/>
      <polygon points="60,82 146,28 232,82" fill="url(#thRoof)"/>
      <path d="M180 42 Q196 58 214 52 Q222 68 238 62" fill="none" stroke="#2e7d32" stroke-width="5" stroke-linecap="round"/>
      <circle cx="192" cy="54" r="6" fill="#66bb6a"/>
      <circle cx="218" cy="64" r="6" fill="#8de64c"/>

      <!-- Ladder Rails & Dynamic Rungs -->
      <g class="treehouse-ladder">
        <rect x="34" y="156" width="12" height="166" rx="5" fill="#9c6230" stroke="#3c2008" stroke-width="3"/>
        <rect x="100" y="156" width="12" height="166" rx="5" fill="#9c6230" stroke="#3c2008" stroke-width="3"/>
        ${rungs.join('\n')}
      </g>
    </svg>`;
  }

  /** Victory Peacock SVG */
  function peacockSVG() {
    return `
    <svg viewBox="0 0 220 195" class="char-svg peacock-svg" aria-hidden="true">
      <g class="peacock-fan" transform="translate(110, 128)">
        ${[-68, -46, -24, 0, 24, 46, 68]
          .map(
            (deg) => `
          <g transform="rotate(${deg})">
            <ellipse cx="0" cy="-70" rx="18" ry="44" fill="#16a34a" stroke="#14532d" stroke-width="2"/>
            <ellipse cx="0" cy="-86" rx="11" ry="13" fill="#0ea5e9"/>
            <ellipse cx="0" cy="-86" rx="6" ry="7.5" fill="#facc15"/>
            <circle cx="0" cy="-86" r="3.5" fill="#1e1b4b"/>
          </g>`
          )
          .join('')}
      </g>
      <ellipse cx="110" cy="136" rx="28" ry="34" fill="#0284c7" stroke="#0c4a6e" stroke-width="3"/>
      <path d="M100 112 Q96 86 110 74 Q124 86 120 112 Z" fill="#0369a1" stroke="#0c4a6e" stroke-width="3"/>
      <circle cx="110" cy="68" r="18" fill="#0284c7" stroke="#0c4a6e" stroke-width="3"/>
      <g stroke="#0c4a6e" stroke-width="2.5">
        <line x1="104" y1="50" x2="98" y2="34"/>
        <line x1="110" y1="50" x2="110" y2="31"/>
        <line x1="116" y1="50" x2="122" y2="34"/>
      </g>
      <circle cx="98" cy="33" r="4" fill="#facc15"/>
      <circle cx="110" cy="30" r="4" fill="#facc15"/>
      <circle cx="122" cy="33" r="4" fill="#facc15"/>
      <circle cx="104" cy="66" r="3.5" fill="#ffffff"/>
      <circle cx="104.5" cy="66" r="2" fill="#0f172a"/>
      <circle cx="116" cy="66" r="3.5" fill="#ffffff"/>
      <circle cx="116.5" cy="66" r="2" fill="#0f172a"/>
      <polygon points="105,72 115,72 110,80" fill="#fbbf24" stroke="#92400e" stroke-width="1.5"/>
    </svg>`;
  }

  /** Pulsing cartoon microphone icon */
  function micSVG(idSuffix = 'mic') {
    return `
    <svg viewBox="0 0 90 100" class="mic-svg" aria-hidden="true">
      <defs>
        <linearGradient id="micBody-${idSuffix}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#fff176"/>
          <stop offset="55%" stop-color="#ffc107"/>
          <stop offset="100%" stop-color="#e65100"/>
        </linearGradient>
      </defs>
      <path class="mic-wave mic-wave-1" d="M18 32 Q8 46 18 60" fill="none" stroke="#ffeb3b" stroke-width="4" stroke-linecap="round"/>
      <path class="mic-wave mic-wave-2" d="M10 22 Q-2 46 10 70" fill="none" stroke="#fff59d" stroke-width="3.5" stroke-linecap="round"/>
      <path class="mic-wave mic-wave-1" d="M72 32 Q82 46 72 60" fill="none" stroke="#ffeb3b" stroke-width="4" stroke-linecap="round"/>
      <path class="mic-wave mic-wave-2" d="M80 22 Q92 46 80 70" fill="none" stroke="#fff59d" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M26 48 C26 70 64 70 64 48" fill="none" stroke="#37474f" stroke-width="6" stroke-linecap="round"/>
      <line x1="45" y1="68" x2="45" y2="86" stroke="#37474f" stroke-width="6"/>
      <ellipse cx="45" cy="88" rx="18" ry="6" fill="#546e7a" stroke="#263238" stroke-width="2.5"/>
      <rect x="31" y="12" width="28" height="48" rx="14" fill="url(#micBody-${idSuffix})" stroke="#263238" stroke-width="3.5"/>
      <g stroke="#7c2d12" stroke-width="2.5" opacity="0.65">
        <line x1="36" y1="24" x2="54" y2="24"/>
        <line x1="34" y1="32" x2="56" y2="32"/>
        <line x1="36" y1="40" x2="54" y2="40"/>
      </g>
    </svg>`;
  }

  /** Golden star icon */
  function starSVG(filled = true) {
    return `
    <svg viewBox="0 0 64 64" class="star-icon ${filled ? 'filled' : 'empty'}" aria-hidden="true">
      <path d="M32 6 L40 22 L58 24.5 L45 37 L48.2 55 L32 46.2 L15.8 55 L19 37 L6 24.5 L24 22 Z"
            fill="${filled ? '#ffd54f' : '#5f4328'}"
            stroke="${filled ? '#b45309' : '#3a2410'}"
            stroke-width="3.5"
            stroke-linejoin="round"/>
      ${filled ? '<path d="M32 12 L37 23 L48 25 L35 34 L28 24 Z" fill="#fff59d" opacity="0.72"/>' : ''}
    </svg>`;
  }

  /** Section icon badges for Home screen */
  function sectionIconSVG(id) {
    switch (id) {
      case 'mulakshare':
        return `<span class="sec-badge-icon badge-abc"><b>अ</b><b>आ</b><b>इ</b></span>`;
      case 'barakhadi':
        return `<span class="sec-badge-icon badge-barakhadi">क का<br>कि की</span>`;
      case 'sope_shabda':
        return `<span class="sec-badge-icon">📖</span>`;
      case 'jodakshare':
        return `<span class="sec-badge-icon">⭐</span>`;
      case 'vakya_vachan':
        return `<span class="sec-badge-icon">💬</span>`;
      default:
        return `<span class="sec-badge-icon">🌿</span>`;
    }
  }

  window.JVSArt = {
    BALLOON_PALETTES,
    jungleBackdropSVG,
    canopyFrameSVG,
    parrotSVG,
    elephantSVG,
    deerSVG,
    lionSVG,
    monkeySVG,
    boatSVG,
    balloonHTML,
    treehouseSVG,
    peacockSVG,
    micSVG,
    starSVG,
    sectionIconSVG,
    escapeHtml
  };
})();
