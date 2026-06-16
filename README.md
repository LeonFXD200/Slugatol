# Neon Frontline

Neon Frontline is a browser-based 2D run-and-gun arcade prototype built with HTML, CSS, vanilla JavaScript, and HTML5 Canvas. It is inspired by the pace and feel of classic 1990s side-scrolling shooters, but all names, characters, enemies, art, effects, story, and sound placeholders are original to this project.

## Story

The year is 2189. A rogue defence AI called ORION-9 controls abandoned military cities after a global energy war. Nova Vex, a rebel courier-soldier carrying hacked access codes, enters Sector 7: Neon Dockyard to recover a stolen plasma core before ORION-9 activates an orbital weapon.

## Controls

- Move: A/D or Arrow keys
- Jump: W, Space, or Up
- Crouch: S or Down
- Shoot: J
- Throw grenade: K
- Pause: P
- Advance cutscenes: Enter
- Restart from game over or ending: Enter or R

## Features

- Complete flow: opening cutscene, playable level, checkpoint, boss intro, Titan Loader Mech fight, ending cutscene, and restart option
- One full side-scrolling level: Sector 7: Neon Dockyard
- Player states for idle, run, jump, crouch, shoot, hurt, and death
- Dockyard Trooper, Hover Drone, and Titan Loader Mech enemy types
- Bullets, grenades, explosions, collision, health, lives, score, ammo, grenade count, pickups, pause, and game over
- Parallax industrial background, neon cranes, cargo platforms, warning signs, glowing water, rain, particles, muzzle flashes, and screen shake
- Original generated Web Audio placeholder effects for combat, pickups, damage, boss warning, and victory

## Run locally

Open `index.html` directly in a modern browser.

For a local web server, you can also run one of these from the project folder:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Deploy to GitHub Pages

1. Commit the project files to a GitHub repository.
2. In the repository settings, open **Pages**.
3. Set the source to the main branch and the repository root.
4. Save, then open the GitHub Pages URL after deployment completes.

No backend, package install, build step, or bundler is required.

## File structure

```text
.
+-- index.html
+-- style.css
+-- README.md
+-- assets/
|   +-- README.md
+-- src/
    +-- main.js
    +-- player.js
    +-- enemies.js
    +-- levels.js
    +-- cutscenes.js
```

## Legal note

All current visuals and sound effects are original placeholder assets generated procedurally in code for this prototype. They are not copied from Metal Slug or any other existing game. The project does not include copyrighted sprites, music, sound effects, characters, vehicle designs, maps, bosses, names, or UI from another title.
