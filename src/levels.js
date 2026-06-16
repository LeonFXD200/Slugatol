(function () {
  "use strict";

  const NF = (window.NeonFrontline = window.NeonFrontline || {});

  NF.WIDTH = 960;
  NF.HEIGHT = 540;

  NF.PALETTE = {
    void: "#050710",
    skyTop: "#070915",
    skyBottom: "#12172a",
    ink: "#eaf8ff",
    muted: "#87a5b5",
    cyan: "#24efff",
    cyanDark: "#117b91",
    magenta: "#ff3bd4",
    amber: "#ffc247",
    orange: "#ff7a3d",
    red: "#ff3f5f",
    green: "#49ff8f",
    steel: "#4b6578",
    steelDark: "#223242",
    deck: "#6f8795",
    deckDark: "#263848",
    black: "#090b12",
    water: "#0c4b69"
  };

  NF.rectsOverlap = function rectsOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  };

  NF.clamp = function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  };

  NF.deepClone = function deepClone(data) {
    return JSON.parse(JSON.stringify(data));
  };

  NF.LEVELS = {
    dockyard: {
      name: "Sector 7: Neon Dockyard",
      width: 6420,
      height: 540,
      waterY: 504,
      deathY: 680,
      playerStart: { x: 78, y: 220 },
      checkpoint: { x: 3190, y: 360 },
      bossTriggerX: 5100,
      bossSpawn: { x: 5658, y: 118 },
      bossArena: { x: 5098, y: 0, w: 1112, h: 540 },
      platforms: [
        { x: -80, y: 456, w: 930, h: 130, kind: "dock" },
        { x: 910, y: 456, w: 675, h: 130, kind: "dock" },
        { x: 1665, y: 456, w: 780, h: 130, kind: "dock" },
        { x: 2520, y: 456, w: 970, h: 130, kind: "dock" },
        { x: 3570, y: 456, w: 1295, h: 130, kind: "dock" },
        { x: 5030, y: 456, w: 1340, h: 130, kind: "arena" },
        { x: 500, y: 363, w: 235, h: 22, kind: "cargo" },
        { x: 1105, y: 332, w: 220, h: 22, kind: "cargo" },
        { x: 1888, y: 374, w: 244, h: 22, kind: "cargo" },
        { x: 2180, y: 308, w: 178, h: 22, kind: "cargo" },
        { x: 2745, y: 352, w: 262, h: 22, kind: "cargo" },
        { x: 3250, y: 290, w: 222, h: 22, kind: "cargo" },
        { x: 3740, y: 360, w: 320, h: 22, kind: "cargo" },
        { x: 4240, y: 316, w: 246, h: 22, kind: "cargo" },
        { x: 4610, y: 382, w: 226, h: 22, kind: "cargo" },
        { x: 5235, y: 348, w: 306, h: 22, kind: "cargo" },
        { x: 5620, y: 376, w: 268, h: 22, kind: "cargo" },
        { x: 715, y: 408, w: 58, h: 48, kind: "crate" },
        { x: 1470, y: 408, w: 56, h: 48, kind: "crate" },
        { x: 2292, y: 408, w: 70, h: 48, kind: "crate" },
        { x: 3990, y: 408, w: 82, h: 48, kind: "crate" },
        { x: 5388, y: 408, w: 76, h: 48, kind: "crate" }
      ],
      prompts: [
        { x: 120, y: 354, text: "A/D or arrows: move" },
        { x: 440, y: 272, text: "W, Space, or Up: jump" },
        { x: 780, y: 384, text: "J fires. K throws grenades." },
        { x: 1190, y: 242, text: "S or Down: crouch" },
        { x: 2920, y: 260, text: "Checkpoint gate ahead" },
        { x: 5045, y: 260, text: "Plasma core signal detected" }
      ],
      pickups: [
        { type: "health", x: 638, y: 326 },
        { type: "ammo", x: 1268, y: 296 },
        { type: "grenade", x: 2040, y: 336 },
        { type: "rapid", x: 2910, y: 318 },
        { type: "health", x: 4118, y: 420 },
        { type: "ammo", x: 4680, y: 348 },
        { type: "grenade", x: 5356, y: 312 }
      ],
      enemySpawns: [
        { type: "trooper", x: 1035, y: 390, patrolMin: 940, patrolMax: 1320 },
        { type: "drone", x: 1510, y: 270 },
        { type: "trooper", x: 1970, y: 308, patrolMin: 1875, patrolMax: 2130 },
        { type: "drone", x: 2675, y: 262 },
        { type: "trooper", x: 3212, y: 390, patrolMin: 3000, patrolMax: 3440 },
        { type: "trooper", x: 3845, y: 294, patrolMin: 3735, patrolMax: 4060 },
        { type: "drone", x: 4360, y: 250 },
        { type: "trooper", x: 4720, y: 390, patrolMin: 4565, patrolMax: 4850 }
      ],
      signs: [
        { x: 310, y: 420, text: "S7" },
        { x: 1420, y: 420, text: "LOW POWER" },
        { x: 2840, y: 420, text: "REBEL CACHE" },
        { x: 5148, y: 418, text: "ORION-9 YARD" },
        { x: 5920, y: 418, text: "CORE BAY" }
      ],
      towers: [
        { x: 180, w: 95, h: 220, hue: "cyan" },
        { x: 810, w: 140, h: 300, hue: "magenta" },
        { x: 1540, w: 105, h: 250, hue: "amber" },
        { x: 2380, w: 150, h: 326, hue: "cyan" },
        { x: 3300, w: 118, h: 282, hue: "magenta" },
        { x: 4180, w: 135, h: 320, hue: "amber" },
        { x: 5210, w: 112, h: 280, hue: "cyan" },
        { x: 6030, w: 150, h: 350, hue: "magenta" }
      ],
      cranes: [
        { x: 620, y: 126, arm: 290, color: "#24efff" },
        { x: 2020, y: 94, arm: 360, color: "#ffc247" },
        { x: 3520, y: 112, arm: 300, color: "#ff3bd4" },
        { x: 5420, y: 86, arm: 390, color: "#24efff" }
      ]
    }
  };

  NF.createLevel = function createLevel(name) {
    return NF.deepClone(NF.LEVELS[name || "dockyard"]);
  };
})();
