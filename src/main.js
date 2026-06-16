(function () {
  "use strict";

  const NF = (window.NeonFrontline = window.NeonFrontline || {});
  const PAL = NF.PALETTE;
  const W = NF.WIDTH;
  const H = NF.HEIGHT;

  class Input {
    constructor() {
      this.down = new Set();
      this.pressed = new Set();
      this.onInput = null;
      this.controlCodes = new Set([
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "KeyA",
        "KeyD",
        "KeyW",
        "KeyS",
        "KeyJ",
        "KeyK",
        "KeyP",
        "KeyR",
        "Space",
        "Enter"
      ]);

      window.addEventListener("keydown", (event) => {
        if (this.controlCodes.has(event.code)) {
          event.preventDefault();
        }
        if (!this.down.has(event.code)) {
          this.pressed.add(event.code);
        }
        this.down.add(event.code);
        if (this.onInput) {
          this.onInput();
        }
      });

      window.addEventListener("keyup", (event) => {
        this.down.delete(event.code);
      });

      window.addEventListener("blur", () => {
        this.down.clear();
        this.pressed.clear();
      });
    }

    anyDown(codes) {
      for (let i = 0; i < codes.length; i += 1) {
        if (this.down.has(codes[i])) return true;
      }
      return false;
    }

    anyPressed(codes) {
      for (let i = 0; i < codes.length; i += 1) {
        if (this.pressed.has(codes[i])) return true;
      }
      return false;
    }

    snapshot() {
      return {
        leftDown: this.anyDown(["KeyA", "ArrowLeft"]),
        rightDown: this.anyDown(["KeyD", "ArrowRight"]),
        downDown: this.anyDown(["KeyS", "ArrowDown"]),
        jumpPressed: this.anyPressed(["KeyW", "Space", "ArrowUp"]),
        shootDown: this.anyDown(["KeyJ"]),
        grenadePressed: this.anyPressed(["KeyK"]),
        pausePressed: this.anyPressed(["KeyP"]),
        advancePressed: this.anyPressed(["Enter"]),
        restartPressed: this.anyPressed(["Enter", "KeyR"])
      };
    }

    endFrame() {
      this.pressed.clear();
    }
  }

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    unlock() {
      if (!this.enabled) return;
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) {
        this.enabled = false;
        return;
      }
      if (!this.ctx) {
        this.ctx = new AudioContext();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
    }

    play(name) {
      if (!this.enabled) return;
      this.unlock();
      if (!this.ctx) return;

      if (name === "shoot") this.sweep(880, 520, 0.06, "square", 0.035);
      else if (name === "enemyShoot") this.sweep(260, 180, 0.08, "sawtooth", 0.04);
      else if (name === "droneShoot") this.sweep(720, 420, 0.1, "triangle", 0.035);
      else if (name === "empty") this.tone(110, 0.05, "square", 0.025);
      else if (name === "jump") this.sweep(260, 520, 0.12, "triangle", 0.045);
      else if (name === "throw") this.sweep(180, 100, 0.08, "triangle", 0.035);
      else if (name === "pickup") this.chord([640, 960], 0.12, "triangle", 0.035);
      else if (name === "damage") this.sweep(190, 70, 0.18, "sawtooth", 0.05);
      else if (name === "enemyDown") this.noise(0.18, 0.045, 900);
      else if (name === "playerDown") this.sweep(160, 38, 0.45, "sawtooth", 0.06);
      else if (name === "explosion") {
        this.noise(0.34, 0.07, 420);
        this.sweep(92, 42, 0.28, "sawtooth", 0.06);
      } else if (name === "stomp") {
        this.noise(0.2, 0.08, 260);
        this.tone(64, 0.18, "square", 0.055);
      } else if (name === "bossWarning") {
        this.sweep(400, 180, 0.28, "square", 0.05);
      } else if (name === "victory") {
        this.sequence([440, 554, 659, 880], 0.1, "triangle", 0.045);
      } else if (name === "pause") {
        this.tone(330, 0.08, "square", 0.025);
      }
    }

    tone(freq, duration, type, gainValue) {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    sweep(from, to, duration, type, gainValue) {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + duration);
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    chord(freqs, duration, type, gainValue) {
      for (let i = 0; i < freqs.length; i += 1) {
        window.setTimeout(() => this.tone(freqs[i], duration, type, gainValue), i * 38);
      }
    }

    sequence(freqs, duration, type, gainValue) {
      for (let i = 0; i < freqs.length; i += 1) {
        window.setTimeout(() => this.tone(freqs[i], duration, type, gainValue), i * 95);
      }
    }

    noise(duration, gainValue, filterFreq) {
      const now = this.ctx.currentTime;
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * duration);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      const source = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      source.buffer = buffer;
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(filterFreq, now);
      gain.gain.setValueAtTime(gainValue, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      source.connect(filter).connect(gain).connect(this.ctx.destination);
      source.start(now);
      source.stop(now + duration + 0.02);
    }
  }

  class Game {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.ctx.imageSmoothingEnabled = false;
      this.input = new Input();
      this.audio = new AudioEngine();
      this.input.onInput = () => this.audio.unlock();
      this.last = 0;
      this.reset();
      window.requestAnimationFrame((time) => this.loop(time));
    }

    reset() {
      this.level = NF.createLevel("dockyard");
      this.player = new NF.Player(this.level);
      this.enemies = this.level.enemySpawns.map((spawn) => NF.createEnemy(spawn));
      this.pickups = this.level.pickups.map((pickup) => {
        const copy = Object.assign({}, pickup);
        copy.collected = false;
        copy.bob = Math.random() * Math.PI * 2;
        return copy;
      });
      this.bullets = [];
      this.grenades = [];
      this.particles = [];
      this.floatingTexts = [];
      this.camera = { x: 0, y: 0 };
      this.score = 0;
      this.time = 0;
      this.shakeAmount = 0;
      this.shakeTimer = 0;
      this.checkpointSpawn = {
        x: this.level.playerStart.x,
        y: this.level.playerStart.y
      };
      this.checkpointTriggered = false;
      this.bossIntroTriggered = false;
      this.bossActive = false;
      this.bossDefeated = false;
      this.boss = null;
      this.endingTimer = -1;
      this.objective = "Reach the Sector 7 checkpoint";
      this.state = "cutscene";
      this.startCutscene("opening", () => {
        this.state = "playing";
      });
    }

    loop(timestamp) {
      const dt = Math.min(0.033, (timestamp - this.last) / 1000 || 0);
      this.last = timestamp;
      this.update(dt);
      this.draw();
      this.input.endFrame();
      window.requestAnimationFrame((time) => this.loop(time));
    }

    update(dt) {
      this.time += dt;
      const input = this.input.snapshot();

      this.updateEffects(dt);

      if (input.pausePressed && (this.state === "playing" || this.state === "paused")) {
        this.state = this.state === "paused" ? "playing" : "paused";
        this.playSound("pause");
        return;
      }

      if ((this.state === "gameover" || this.state === "victory") && input.restartPressed) {
        this.reset();
        return;
      }

      if (this.state === "cutscene") {
        this.cutscene.update(dt, input);
        if (this.cutscene.finished) {
          const done = this.cutsceneDone;
          this.cutscene = null;
          this.cutsceneDone = null;
          if (done) done();
        }
        return;
      }

      if (this.state !== "playing") {
        return;
      }

      this.updatePlaying(dt, input);
    }

    updatePlaying(dt, input) {
      if (this.endingTimer >= 0) {
        this.endingTimer -= dt;
        if (this.endingTimer <= 0) {
          this.endingTimer = -1;
          this.startCutscene("ending", () => {
            this.state = "victory";
          });
          return;
        }
      }

      this.player.update(dt, input, this.level, this);

      if (this.bossActive && this.boss && this.boss.alive) {
        const minX = this.level.bossArena.x + 35;
        const maxX = this.level.bossArena.x + this.level.bossArena.w - this.player.w - 42;
        this.player.x = NF.clamp(this.player.x, minX, maxX);
      }

      this.handlePlayerLife();
      if (this.state !== "playing") return;

      if (!this.player.dead) {
        this.checkStoryTriggers();
      }
      if (this.state !== "playing") return;

      this.updatePickups();
      this.updateEnemies(dt);
      this.updateBullets(dt);
      this.updateGrenades(dt);
      this.updateCamera(dt);
    }

    checkStoryTriggers() {
      if (!this.checkpointTriggered && this.player.x > this.level.checkpoint.x) {
        this.checkpointTriggered = true;
        this.checkpointSpawn = {
          x: this.level.checkpoint.x + 38,
          y: this.level.checkpoint.y
        };
        this.objective = "Reach the plasma core bay";
        this.addFloatingText(this.player.x, this.player.y - 18, "CHECKPOINT", PAL.green);
        this.playSound("pickup");
        this.startCutscene("checkpoint", () => {
          this.state = "playing";
        });
        return;
      }

      if (!this.bossIntroTriggered && this.player.x > this.level.bossTriggerX) {
        this.bossIntroTriggered = true;
        this.objective = "Destroy the Titan Loader Mech";
        this.startCutscene("bossIntro", () => {
          this.spawnBoss();
          this.state = "playing";
        });
      }
    }

    handlePlayerLife() {
      if (!this.player.dead || this.player.deathTimer > 0) {
        return;
      }

      if (this.player.lives > 1) {
        this.player.lives -= 1;
        this.player.respawn(this.checkpointSpawn);
        this.bullets = this.bullets.filter((bullet) => bullet.owner !== "enemy");
        this.grenades = [];
        this.addFloatingText(this.player.x + 12, this.player.y - 16, "LIFE -1", PAL.red);
      } else {
        this.player.lives = 0;
        this.state = "gameover";
        this.playSound("playerDown");
      }
    }

    updatePickups() {
      const playerRect = this.player.rect();
      for (let i = 0; i < this.pickups.length; i += 1) {
        const pickup = this.pickups[i];
        if (pickup.collected) continue;
        const rect = { x: pickup.x, y: pickup.y, w: 26, h: 26 };
        if (!NF.rectsOverlap(playerRect, rect)) continue;
        pickup.collected = true;
        this.applyPickup(pickup);
      }
    }

    applyPickup(pickup) {
      let label = "";
      if (pickup.type === "health") {
        this.player.health = Math.min(this.player.maxHealth, this.player.health + 38);
        label = "HEALTH";
      } else if (pickup.type === "ammo") {
        this.player.ammo = Math.min(this.player.maxAmmo, this.player.ammo + 60);
        label = "AMMO";
      } else if (pickup.type === "grenade") {
        this.player.grenades = Math.min(this.player.maxGrenades, this.player.grenades + 3);
        label = "GRENADES";
      } else if (pickup.type === "rapid") {
        this.player.rapidTime = 8.5;
        label = "RAPID CHIP";
      }

      this.score += 50;
      this.playSound("pickup");
      this.addFloatingText(pickup.x, pickup.y - 16, label, PAL.green);
      for (let i = 0; i < 18; i += 1) {
        this.addParticle(pickup.x + 13, pickup.y + 13, {
          color: i % 2 ? PAL.green : PAL.cyan,
          vx: (Math.random() - 0.5) * 160,
          vy: -60 - Math.random() * 160,
          life: 0.46,
          size: 2 + Math.random() * 4
        });
      }
    }

    updateEnemies(dt) {
      const playerCenter = this.player.center();
      for (let i = 0; i < this.enemies.length; i += 1) {
        const enemy = this.enemies[i];
        if (!enemy.alive) continue;
        if (Math.abs(enemy.x - playerCenter.x) < 1150) {
          enemy.update(dt, this.level, this.player, this);
        }
        if (NF.rectsOverlap(enemy.rect(), this.player.rect())) {
          this.player.takeDamage(enemy.kind === "drone" ? 10 : 14, this);
        }
      }

      this.enemies = this.enemies.filter((enemy) => !enemy.remove);

      if (this.bossActive && this.boss && this.boss.alive) {
        this.boss.update(dt, this.level, this.player, this);
        if (NF.rectsOverlap(this.boss.rect(), this.player.rect())) {
          this.player.takeDamage(20, this);
        }
      }
    }

    updateBullets(dt) {
      const kept = [];
      for (let i = 0; i < this.bullets.length; i += 1) {
        const bullet = this.bullets[i];
        bullet.life -= dt;
        bullet.x += bullet.vx * dt;
        bullet.y += bullet.vy * dt;
        if (bullet.gravity) bullet.vy += bullet.gravity * dt;

        if (Math.random() < 0.8) {
          this.addParticle(bullet.x, bullet.y + bullet.h / 2, {
            color: bullet.trail || bullet.color,
            vx: -bullet.vx * 0.035 + (Math.random() - 0.5) * 18,
            vy: (Math.random() - 0.5) * 20,
            life: 0.18,
            size: 2
          });
        }

        let hit = false;
        const rect = this.bulletRect(bullet);

        if (bullet.owner === "player") {
          for (let e = 0; e < this.enemies.length; e += 1) {
            const enemy = this.enemies[e];
            if (enemy.alive && NF.rectsOverlap(rect, enemy.rect())) {
              enemy.takeDamage(bullet.damage, this, bullet);
              this.impact(bullet.x, bullet.y, bullet.color);
              hit = true;
              break;
            }
          }
          if (!hit && this.bossActive && this.boss && this.boss.alive && NF.rectsOverlap(rect, this.boss.rect())) {
            this.boss.takeDamage(bullet.damage, this, bullet);
            this.impact(bullet.x, bullet.y, bullet.color);
            hit = true;
          }
        } else if (bullet.owner === "enemy") {
          if (NF.rectsOverlap(rect, this.player.rect())) {
            this.player.takeDamage(bullet.damage, this);
            this.impact(bullet.x, bullet.y, bullet.color);
            hit = true;
          }
        }

        if (!hit && bullet.type !== "shockwave" && this.bulletHitsPlatform(rect)) {
          this.impact(bullet.x, bullet.y, bullet.color);
          hit = true;
        }

        const inWorld = bullet.x > -120 && bullet.x < this.level.width + 120 && bullet.y > -120 && bullet.y < H + 120;
        if (!hit && bullet.life > 0 && inWorld) {
          kept.push(bullet);
        }
      }
      this.bullets = kept;
    }

    updateGrenades(dt) {
      const kept = [];
      for (let i = 0; i < this.grenades.length; i += 1) {
        const grenade = this.grenades[i];
        const oldY = grenade.y;
        grenade.timer -= dt;
        grenade.vy += 1480 * dt;
        grenade.x += grenade.vx * dt;
        grenade.y += grenade.vy * dt;

        const rect = { x: grenade.x - 5, y: grenade.y - 5, w: 10, h: 10 };
        for (let p = 0; p < this.level.platforms.length; p += 1) {
          const platform = this.level.platforms[p];
          if (!NF.rectsOverlap(rect, platform)) continue;
          if (oldY + 5 <= platform.y + 8) {
            grenade.y = platform.y - 6;
            grenade.vy = -Math.abs(grenade.vy) * 0.36;
            grenade.vx *= 0.72;
            grenade.timer -= 0.08;
          }
        }

        if (grenade.timer <= 0 || grenade.y > this.level.deathY) {
          this.spawnExplosion(grenade.x, grenade.y, 94, 74);
        } else {
          kept.push(grenade);
        }
      }
      this.grenades = kept;
    }

    updateEffects(dt) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer <= 0) this.shakeAmount = 0;

      const particles = [];
      for (let i = 0; i < this.particles.length; i += 1) {
        const p = this.particles[i];
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += (p.gravity || 0) * dt;
        if (p.life > 0) particles.push(p);
      }
      this.particles = particles;

      const texts = [];
      for (let i = 0; i < this.floatingTexts.length; i += 1) {
        const text = this.floatingTexts[i];
        text.life -= dt;
        text.y -= 28 * dt;
        if (text.life > 0) texts.push(text);
      }
      this.floatingTexts = texts;
    }

    updateCamera(dt) {
      let targetX = this.player.x - 330;
      if (this.bossActive && this.boss) {
        const combinedCenter = (this.player.x + this.player.w / 2 + this.boss.x + this.boss.w / 2) / 2;
        targetX = NF.clamp(
          combinedCenter - W / 2,
          this.level.bossArena.x,
          this.level.bossArena.x + this.level.bossArena.w - W
        );
      }
      targetX = NF.clamp(targetX, 0, this.level.width - W);
      this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * 6.5);
      this.camera.y = 0;
    }

    startCutscene(key, done) {
      this.state = "cutscene";
      this.cutscene = new NF.Cutscene(NF.CUTSCENES[key]);
      this.cutsceneDone = done;
    }

    spawnBoss() {
      if (this.boss) return;
      this.bossActive = true;
      this.boss = new NF.TitanLoaderMech(this.level.bossSpawn, this.level);
      this.player.x = Math.max(this.player.x, this.level.bossArena.x + 48);
      this.camera.x = this.level.bossArena.x;
      this.playSound("bossWarning");
    }

    onBossDefeated() {
      if (this.bossDefeated) return;
      this.bossDefeated = true;
      this.bossActive = false;
      this.objective = "Extract with the plasma core";
      this.endingTimer = 1.25;
      this.addFloatingText(this.player.x, this.player.y - 20, "CORE SECURED", PAL.green);
    }

    spawnBullet(data) {
      this.bullets.push(Object.assign({}, data));
    }

    spawnGrenade(data) {
      this.grenades.push(Object.assign({}, data));
    }

    spawnShockwave(x, y, direction) {
      this.spawnBullet({
        x: x + direction * 12,
        y,
        w: 28,
        h: 18,
        vx: direction * 282,
        vy: 0,
        owner: "enemy",
        damage: 16,
        life: 1.0,
        color: PAL.cyan,
        trail: PAL.amber,
        type: "shockwave"
      });
    }

    spawnExplosion(x, y, radius, damage, options) {
      const opts = options || {};
      if (!opts.visualOnly || damage > 0) {
        this.playSound("explosion");
      }
      this.shake(Math.max(8, radius * 0.16), 0.28);
      const count = Math.floor(radius * 0.55);
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 80 + Math.random() * radius * 5;
        this.addParticle(x, y, {
          color: i % 3 === 0 ? PAL.amber : i % 3 === 1 ? PAL.magenta : PAL.cyan,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.34 + Math.random() * 0.38,
          size: 2 + Math.random() * 5,
          gravity: 280
        });
      }

      if (damage > 0) {
        this.damageEnemiesInRadius(x, y, radius, damage);
      }
    }

    damageEnemiesInRadius(x, y, radius, damage) {
      const targets = this.enemies.slice();
      if (this.bossActive && this.boss && this.boss.alive) {
        targets.push(this.boss);
      }

      for (let i = 0; i < targets.length; i += 1) {
        const enemy = targets[i];
        if (!enemy.alive) continue;
        const c = enemy.center();
        const dist = Math.hypot(c.x - x, c.y - y);
        if (dist <= radius + Math.max(enemy.w, enemy.h) * 0.35) {
          const falloff = NF.clamp(1 - dist / (radius * 1.35), 0.35, 1);
          enemy.takeDamage(damage * falloff, this);
        }
      }
    }

    addParticle(x, y, options) {
      const p = Object.assign(
        {
          x,
          y,
          vx: 0,
          vy: 0,
          life: 0.4,
          size: 3,
          color: PAL.ink,
          gravity: 0
        },
        options || {}
      );
      p.maxLife = p.life;
      this.particles.push(p);
    }

    addFloatingText(x, y, text, color) {
      this.floatingTexts.push({ x, y, text, color, life: 1.2 });
    }

    impact(x, y, color) {
      for (let i = 0; i < 8; i += 1) {
        this.addParticle(x, y, {
          color,
          vx: (Math.random() - 0.5) * 160,
          vy: (Math.random() - 0.5) * 130,
          life: 0.18 + Math.random() * 0.18,
          size: 2 + Math.random() * 2
        });
      }
    }

    bulletRect(bullet) {
      return {
        x: Math.min(bullet.x, bullet.x + bullet.vx * 0.016),
        y: bullet.y,
        w: Math.max(bullet.w, Math.abs(bullet.vx) * 0.016),
        h: bullet.h
      };
    }

    bulletHitsPlatform(rect) {
      for (let i = 0; i < this.level.platforms.length; i += 1) {
        if (NF.rectsOverlap(rect, this.level.platforms[i])) {
          return true;
        }
      }
      return false;
    }

    playSound(name) {
      this.audio.play(name);
    }

    shake(amount, duration) {
      this.shakeAmount = Math.max(this.shakeAmount, amount);
      this.shakeTimer = Math.max(this.shakeTimer, duration);
    }

    draw() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, W, H);

      ctx.save();
      if (this.shakeTimer > 0) {
        ctx.translate((Math.random() - 0.5) * this.shakeAmount, (Math.random() - 0.5) * this.shakeAmount);
      }

      this.drawBackground(ctx);
      this.drawLevel(ctx);
      this.drawPickups(ctx);
      this.drawGrenades(ctx);
      this.drawBullets(ctx);
      this.drawEnemies(ctx);
      this.player.draw(ctx, this.camera, this.time);
      this.drawParticles(ctx);
      this.drawForegroundRain(ctx);
      ctx.restore();

      this.drawUI(ctx);

      if (this.state === "cutscene" && this.cutscene) {
        this.cutscene.draw(ctx, W, H);
      } else if (this.state === "paused") {
        this.drawCenterOverlay(ctx, "PAUSED", "P to resume");
      } else if (this.state === "gameover") {
        this.drawCenterOverlay(ctx, "GAME OVER", "Enter or R to restart");
      } else if (this.state === "victory") {
        this.drawCenterOverlay(ctx, "MISSION COMPLETE", "Enter or R to restart");
      }
    }

    drawBackground(ctx) {
      const gradient = ctx.createLinearGradient(0, 0, 0, H);
      gradient.addColorStop(0, PAL.skyTop);
      gradient.addColorStop(0.6, PAL.skyBottom);
      gradient.addColorStop(1, "#050712");
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, W, H);

      this.drawStars(ctx);
      this.drawTowers(ctx);
      this.drawCranes(ctx);
      this.drawWater(ctx);
    }

    drawStars(ctx) {
      ctx.fillStyle = "rgba(234, 248, 255, 0.35)";
      for (let i = 0; i < 42; i += 1) {
        const x = (i * 173 - this.camera.x * 0.18) % (W + 40);
        const y = 28 + ((i * 67) % 180);
        ctx.fillRect(x < -4 ? x + W + 40 : x, y, 2, 2);
      }
    }

    drawTowers(ctx) {
      for (let i = 0; i < this.level.towers.length; i += 1) {
        const tower = this.level.towers[i];
        const x = Math.round(tower.x - this.camera.x * 0.32);
        const y = 456 - tower.h;
        if (x + tower.w < -80 || x > W + 80) continue;

        ctx.fillStyle = "#101525";
        ctx.fillRect(x, y, tower.w, tower.h);
        ctx.fillStyle = "#0a0d18";
        ctx.fillRect(x + 9, y + 16, tower.w - 18, tower.h - 16);
        const color = tower.hue === "magenta" ? PAL.magenta : tower.hue === "amber" ? PAL.amber : PAL.cyan;
        ctx.fillStyle = color;
        for (let wy = y + 28; wy < 440; wy += 26) {
          for (let wx = x + 17; wx < x + tower.w - 12; wx += 28) {
            if ((wx + wy) % 3 !== 0) {
              ctx.globalAlpha = 0.42;
              ctx.fillRect(wx, wy, 10, 4);
              ctx.globalAlpha = 1;
            }
          }
        }
        ctx.fillStyle = color;
        ctx.fillRect(x + 6, y, tower.w - 12, 3);
      }
    }

    drawCranes(ctx) {
      for (let i = 0; i < this.level.cranes.length; i += 1) {
        const crane = this.level.cranes[i];
        const x = Math.round(crane.x - this.camera.x * 0.52);
        if (x + crane.arm < -120 || x > W + 120) continue;

        ctx.strokeStyle = "rgba(15, 24, 38, 0.95)";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(x, 456);
        ctx.lineTo(x, crane.y);
        ctx.lineTo(x + crane.arm, crane.y + 20);
        ctx.stroke();

        ctx.strokeStyle = crane.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, crane.y);
        ctx.lineTo(x + crane.arm, crane.y + 20);
        ctx.stroke();

        ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
        for (let j = 34; j < crane.arm; j += 42) {
          ctx.beginPath();
          ctx.moveTo(x + j, crane.y + 2);
          ctx.lineTo(x + j - 30, crane.y + 34);
          ctx.stroke();
        }

        ctx.strokeStyle = crane.color;
        ctx.beginPath();
        ctx.moveTo(x + crane.arm - 32, crane.y + 18);
        ctx.lineTo(x + crane.arm - 32, crane.y + 92);
        ctx.stroke();
        ctx.fillStyle = crane.color;
        ctx.fillRect(x + crane.arm - 42, crane.y + 92, 20, 10);
      }
    }

    drawWater(ctx) {
      const y = this.level.waterY;
      const grad = ctx.createLinearGradient(0, y, 0, H);
      grad.addColorStop(0, "rgba(36, 239, 255, 0.18)");
      grad.addColorStop(1, "rgba(3, 15, 28, 0.9)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, y, W, H - y);
      for (let i = 0; i < 18; i += 1) {
        const waveX = (i * 89 - this.camera.x * 0.45 + this.time * 36) % (W + 120) - 60;
        ctx.fillStyle = i % 2 ? "rgba(255, 59, 212, 0.18)" : "rgba(36, 239, 255, 0.18)";
        ctx.fillRect(waveX, y + 12 + (i % 4) * 9, 54, 2);
      }
    }

    drawLevel(ctx) {
      for (let i = 0; i < this.level.platforms.length; i += 1) {
        const p = this.level.platforms[i];
        if (p.x + p.w < this.camera.x - 80 || p.x > this.camera.x + W + 80) continue;
        const x = Math.round(p.x - this.camera.x);
        const y = Math.round(p.y - this.camera.y);

        if (p.kind === "crate") {
          this.drawCrate(ctx, x, y, p.w, p.h);
        } else if (p.kind === "cargo") {
          this.drawCargoPlatform(ctx, x, y, p.w, p.h);
        } else {
          this.drawDock(ctx, x, y, p.w, p.h, p.kind);
        }
      }

      this.drawSigns(ctx);
      this.drawCheckpointGate(ctx);
      this.drawBossGates(ctx);
      this.drawPrompts(ctx);
    }

    drawDock(ctx, x, y, w, h, kind) {
      ctx.fillStyle = kind === "arena" ? "#293446" : PAL.deckDark;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = PAL.deck;
      ctx.fillRect(x, y, w, 10);
      ctx.fillStyle = "#111926";
      for (let px = x + 18; px < x + w; px += 68) {
        ctx.fillRect(px, y + 14, 3, h - 18);
      }
      ctx.fillStyle = "rgba(36, 239, 255, 0.45)";
      for (let px = x + 12; px < x + w; px += 132) {
        ctx.fillRect(px, y + 4, 50, 2);
      }
      ctx.fillStyle = PAL.amber;
      for (let px = x + 8; px < x + w; px += 46) {
        ctx.fillRect(px, y + 10, 22, 4);
      }
      ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
      ctx.fillRect(x, y + h - 18, w, 18);
    }

    drawCargoPlatform(ctx, x, y, w, h) {
      ctx.fillStyle = PAL.steelDark;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = PAL.steel;
      ctx.fillRect(x, y, w, 6);
      ctx.fillStyle = PAL.cyan;
      ctx.fillRect(x + 8, y + 3, w - 16, 2);
      ctx.fillStyle = "#111720";
      for (let px = x + 18; px < x + w; px += 36) {
        ctx.fillRect(px, y + 7, 4, h - 7);
      }
    }

    drawCrate(ctx, x, y, w, h) {
      ctx.fillStyle = "#5e3f38";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#8f6155";
      ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
      ctx.fillStyle = "#2d2024";
      ctx.fillRect(x + 8, y + 8, w - 16, 4);
      ctx.fillRect(x + 8, y + h - 12, w - 16, 4);
      ctx.fillStyle = PAL.amber;
      ctx.fillRect(x + 10, y + 18, w - 20, 3);
    }

    drawSigns(ctx) {
      ctx.font = "bold 11px 'Courier New', monospace";
      ctx.textBaseline = "middle";
      for (let i = 0; i < this.level.signs.length; i += 1) {
        const sign = this.level.signs[i];
        const x = Math.round(sign.x - this.camera.x);
        if (x < -140 || x > W + 140) continue;
        ctx.fillStyle = "#101622";
        ctx.fillRect(x, sign.y, 92, 24);
        ctx.strokeStyle = PAL.amber;
        ctx.strokeRect(x + 0.5, sign.y + 0.5, 91, 23);
        ctx.fillStyle = PAL.amber;
        ctx.fillText(sign.text, x + 8, sign.y + 13);
      }
    }

    drawCheckpointGate(ctx) {
      const x = Math.round(this.level.checkpoint.x - 18 - this.camera.x);
      if (x < -80 || x > W + 80) return;
      const color = this.checkpointTriggered ? PAL.green : PAL.magenta;
      ctx.fillStyle = "#111824";
      ctx.fillRect(x, 338, 18, 118);
      ctx.fillRect(x + 86, 338, 18, 118);
      ctx.fillStyle = color;
      ctx.fillRect(x + 4, 346, 5, 100);
      ctx.fillRect(x + 91, 346, 5, 100);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 12, 350, 80, 86);
    }

    drawBossGates(ctx) {
      if (!this.bossActive || this.bossDefeated) return;
      const left = Math.round(this.level.bossArena.x - this.camera.x);
      const right = Math.round(this.level.bossArena.x + this.level.bossArena.w - 18 - this.camera.x);
      [left, right].forEach((x) => {
        ctx.fillStyle = "rgba(9, 12, 20, 0.92)";
        ctx.fillRect(x, 258, 18, 198);
        ctx.fillStyle = PAL.red;
        for (let y = 270; y < 446; y += 32) {
          ctx.fillRect(x + 4, y, 10, 16);
        }
      });
    }

    drawPrompts(ctx) {
      ctx.font = "bold 13px 'Courier New', monospace";
      ctx.textBaseline = "middle";
      for (let i = 0; i < this.level.prompts.length; i += 1) {
        const prompt = this.level.prompts[i];
        if (Math.abs(prompt.x - this.player.x) > 330) continue;
        const x = Math.round(prompt.x - this.camera.x);
        const y = prompt.y;
        const width = Math.max(170, ctx.measureText(prompt.text).width + 28);
        ctx.fillStyle = "rgba(6, 10, 20, 0.82)";
        ctx.fillRect(x - 8, y - 16, width, 32);
        ctx.strokeStyle = PAL.cyan;
        ctx.strokeRect(x - 7.5, y - 15.5, width - 1, 31);
        ctx.fillStyle = PAL.ink;
        ctx.fillText(prompt.text, x + 6, y + 1);
      }
    }

    drawPickups(ctx) {
      for (let i = 0; i < this.pickups.length; i += 1) {
        const p = this.pickups[i];
        if (p.collected) continue;
        const x = Math.round(p.x - this.camera.x);
        const y = Math.round(p.y + Math.sin(this.time * 4 + p.bob) * 4);
        if (x < -40 || x > W + 40) continue;
        this.drawPickupIcon(ctx, p.type, x, y);
      }
    }

    drawPickupIcon(ctx, type, x, y) {
      let color = PAL.green;
      if (type === "ammo") color = PAL.cyan;
      if (type === "grenade") color = PAL.amber;
      if (type === "rapid") color = PAL.magenta;

      ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
      ctx.fillRect(x + 2, y + 24, 22, 4);
      ctx.fillStyle = "#101622";
      ctx.fillRect(x, y, 26, 26);
      ctx.strokeStyle = color;
      ctx.strokeRect(x + 0.5, y + 0.5, 25, 25);
      ctx.fillStyle = color;

      if (type === "health") {
        ctx.fillRect(x + 11, y + 5, 5, 16);
        ctx.fillRect(x + 6, y + 10, 15, 5);
      } else if (type === "ammo") {
        ctx.fillRect(x + 6, y + 6, 14, 4);
        ctx.fillRect(x + 6, y + 12, 14, 4);
        ctx.fillRect(x + 6, y + 18, 14, 3);
      } else if (type === "grenade") {
        ctx.fillRect(x + 9, y + 8, 10, 12);
        ctx.fillRect(x + 12, y + 5, 8, 4);
      } else {
        ctx.fillRect(x + 6, y + 11, 14, 4);
        ctx.fillRect(x + 14, y + 5, 4, 16);
      }
    }

    drawBullets(ctx) {
      for (let i = 0; i < this.bullets.length; i += 1) {
        const b = this.bullets[i];
        const x = Math.round(b.x - this.camera.x);
        const y = Math.round(b.y - this.camera.y);
        if (b.type === "shockwave") {
          ctx.fillStyle = "rgba(36, 239, 255, 0.26)";
          ctx.fillRect(x - 6, y - 2, b.w + 12, b.h + 5);
          ctx.fillStyle = b.color;
          ctx.fillRect(x, y + 5, b.w, 5);
          ctx.fillStyle = PAL.amber;
          ctx.fillRect(x + 5, y, b.w - 10, 3);
        } else {
          ctx.fillStyle = b.trail || b.color;
          ctx.fillRect(x - Math.sign(b.vx || 1) * 12, y + 1, 12, Math.max(2, b.h - 1));
          ctx.fillStyle = b.color;
          ctx.fillRect(x, y, b.w, b.h);
        }
      }
    }

    drawGrenades(ctx) {
      for (let i = 0; i < this.grenades.length; i += 1) {
        const g = this.grenades[i];
        const x = Math.round(g.x - this.camera.x);
        const y = Math.round(g.y - this.camera.y);
        ctx.fillStyle = PAL.black;
        ctx.fillRect(x - 5, y - 5, 10, 10);
        ctx.fillStyle = PAL.green;
        ctx.fillRect(x - 3, y - 3, 6, 6);
        ctx.fillStyle = PAL.amber;
        ctx.fillRect(x + 3, y - 5, 4, 2);
      }
    }

    drawEnemies(ctx) {
      for (let i = 0; i < this.enemies.length; i += 1) {
        this.enemies[i].draw(ctx, this.camera, this.time);
      }
      if (this.boss && this.boss.alive) {
        this.boss.draw(ctx, this.camera, this.time);
      }
    }

    drawParticles(ctx) {
      for (let i = 0; i < this.particles.length; i += 1) {
        const p = this.particles[i];
        const alpha = NF.clamp(p.life / p.maxLife, 0, 1);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(p.x - this.camera.x), Math.round(p.y - this.camera.y), p.size, p.size);
        ctx.globalAlpha = 1;
      }

      ctx.font = "bold 13px 'Courier New', monospace";
      ctx.textAlign = "center";
      for (let i = 0; i < this.floatingTexts.length; i += 1) {
        const text = this.floatingTexts[i];
        const alpha = NF.clamp(text.life / 1.2, 0, 1);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
        ctx.fillText(text.text, text.x - this.camera.x + 2, text.y - this.camera.y + 2);
        ctx.fillStyle = text.color;
        ctx.fillText(text.text, text.x - this.camera.x, text.y - this.camera.y);
        ctx.globalAlpha = 1;
      }
      ctx.textAlign = "left";
    }

    drawForegroundRain(ctx) {
      ctx.strokeStyle = "rgba(123, 218, 255, 0.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 84; i += 1) {
        const x = (i * 127 + this.time * 360 - this.camera.x * 0.25) % (W + 80) - 40;
        const y = (i * 61 + this.time * 510) % (H + 50) - 30;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 8, y + 20);
      }
      ctx.stroke();
    }

    drawUI(ctx) {
      ctx.fillStyle = "rgba(5, 7, 16, 0.82)";
      ctx.fillRect(0, 0, W, 64);
      ctx.fillStyle = PAL.cyan;
      ctx.fillRect(0, 62, W, 2);
      ctx.fillStyle = PAL.magenta;
      ctx.fillRect(0, 0, W, 2);

      ctx.font = "bold 18px 'Courier New', monospace";
      ctx.fillStyle = PAL.ink;
      ctx.fillText("NEON FRONTLINE", 18, 24);

      this.drawHealthBar(ctx, 18, 36, 190, 14, this.player.health / this.player.maxHealth);

      ctx.font = "bold 14px 'Courier New', monospace";
      ctx.fillStyle = PAL.amber;
      ctx.fillText("LIVES " + this.player.lives, 232, 24);
      ctx.fillStyle = PAL.cyan;
      ctx.fillText("AMMO " + this.player.ammo, 232, 48);
      ctx.fillStyle = PAL.green;
      ctx.fillText("GRN " + this.player.grenades, 330, 48);

      if (this.player.rapidTime > 0) {
        ctx.fillStyle = PAL.magenta;
        ctx.fillText("RAPID " + Math.ceil(this.player.rapidTime), 426, 48);
      }

      ctx.textAlign = "right";
      ctx.fillStyle = PAL.ink;
      ctx.fillText("SCORE " + String(this.score).padStart(6, "0"), W - 18, 24);
      ctx.fillStyle = PAL.muted;
      ctx.fillText(this.objective, W - 18, 48);
      ctx.textAlign = "left";

      if (this.bossActive && this.boss && this.boss.alive) {
        ctx.fillStyle = "rgba(5, 7, 16, 0.86)";
        ctx.fillRect(250, 76, 460, 24);
        ctx.strokeStyle = PAL.red;
        ctx.strokeRect(250.5, 76.5, 459, 23);
        this.drawHealthBar(ctx, 260, 83, 440, 10, this.boss.health / this.boss.maxHealth, PAL.red);
        ctx.font = "bold 12px 'Courier New', monospace";
        ctx.fillStyle = PAL.ink;
        ctx.fillText("TITAN LOADER MECH", 260, 72);
      }
    }

    drawHealthBar(ctx, x, y, w, h, value, color) {
      const fill = color || PAL.green;
      ctx.fillStyle = "#111622";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = PAL.red;
      ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
      ctx.fillStyle = fill;
      ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * NF.clamp(value, 0, 1)), h - 4);
      ctx.strokeStyle = PAL.ink;
      ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }

    drawCenterOverlay(ctx, title, subtitle) {
      ctx.fillStyle = "rgba(2, 4, 12, 0.72)";
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(8, 13, 26, 0.95)";
      ctx.fillRect(250, 184, 460, 154);
      ctx.strokeStyle = PAL.cyan;
      ctx.lineWidth = 3;
      ctx.strokeRect(251.5, 185.5, 457, 151);
      ctx.strokeStyle = PAL.magenta;
      ctx.lineWidth = 1;
      ctx.strokeRect(262.5, 196.5, 435, 129);
      ctx.textAlign = "center";
      ctx.font = "bold 34px 'Courier New', monospace";
      ctx.fillStyle = PAL.ink;
      ctx.fillText(title, W / 2, 244);
      ctx.font = "bold 16px 'Courier New', monospace";
      ctx.fillStyle = PAL.amber;
      ctx.fillText(subtitle, W / 2, 286);
      ctx.fillStyle = PAL.muted;
      ctx.fillText("A/D move  W jump  S crouch  J shoot  K grenades", W / 2, 314);
      ctx.textAlign = "left";
    }
  }

  window.addEventListener("load", () => {
    const canvas = document.getElementById("game");
    if (canvas) {
      window.neonFrontlineGame = new Game(canvas);
    }
  });
})();
