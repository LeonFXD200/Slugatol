(function () {
  "use strict";

  const NF = (window.NeonFrontline = window.NeonFrontline || {});
  const PAL = NF.PALETTE;

  class Enemy {
    constructor(x, y, w, h, maxHealth) {
      this.x = x;
      this.y = y;
      this.w = w;
      this.h = h;
      this.vx = 0;
      this.vy = 0;
      this.maxHealth = maxHealth;
      this.health = maxHealth;
      this.alive = true;
      this.remove = false;
      this.facing = -1;
      this.flash = 0;
      this.scoreValue = 100;
      this.kind = "enemy";
    }

    rect() {
      return { x: this.x, y: this.y, w: this.w, h: this.h };
    }

    center() {
      return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
    }

    update(dt) {
      this.flash = Math.max(0, this.flash - dt);
    }

    takeDamage(amount, game) {
      if (!this.alive) {
        return;
      }

      this.health -= amount;
      this.flash = 0.08;
      const c = this.center();
      for (let i = 0; i < 7; i += 1) {
        game.addParticle(c.x, c.y, {
          color: i % 2 ? PAL.amber : PAL.cyan,
          vx: (Math.random() - 0.5) * 180,
          vy: -60 - Math.random() * 110,
          life: 0.32,
          size: 2 + Math.random() * 3
        });
      }

      if (this.health <= 0) {
        this.die(game);
      }
    }

    die(game) {
      if (!this.alive) {
        return;
      }
      this.alive = false;
      this.remove = true;
      game.score += this.scoreValue;
      game.playSound("enemyDown");
      const c = this.center();
      game.spawnExplosion(c.x, c.y, 28, 0, { visualOnly: true });
    }
  }

  class DockyardTrooper extends Enemy {
    constructor(data) {
      super(data.x, data.y, 38, 50, 52);
      this.kind = "trooper";
      this.patrolMin = data.patrolMin || data.x - 120;
      this.patrolMax = data.patrolMax || data.x + 120;
      this.speed = 60;
      this.shootCooldown = 0.7 + Math.random() * 0.8;
      this.alert = false;
      this.scoreValue = 180;
    }

    update(dt, level, player, game) {
      super.update(dt);
      if (!this.alive) return;

      const dx = player.x + player.w / 2 - (this.x + this.w / 2);
      const dy = Math.abs(player.y - this.y);
      this.alert = Math.abs(dx) < 590 && dy < 170;
      this.shootCooldown = Math.max(0, this.shootCooldown - dt);

      if (this.alert) {
        this.facing = dx >= 0 ? 1 : -1;
        this.vx *= 0.76;
        if (this.shootCooldown <= 0) {
          this.fire(game, player);
          this.shootCooldown = 1.05 + Math.random() * 0.55;
        }
      } else {
        if (this.facing > 0 && this.x > this.patrolMax) this.facing = -1;
        if (this.facing < 0 && this.x < this.patrolMin) this.facing = 1;
        this.vx = this.facing * this.speed;
      }

      this.applyPhysics(dt, level.platforms);
    }

    applyPhysics(dt, platforms) {
      const oldX = this.x;
      const oldY = this.y;
      this.vy = Math.min(760, this.vy + 1500 * dt);
      this.x += this.vx * dt;

      let rect = this.rect();
      const old = { x: oldX, y: oldY, w: this.w, h: this.h };
      for (let i = 0; i < platforms.length; i += 1) {
        const p = platforms[i];
        if (!NF.rectsOverlap(rect, p)) continue;
        if (old.x + old.w <= p.x + 4) {
          this.x = p.x - this.w;
          this.vx = 0;
          this.facing = -1;
        } else if (old.x >= p.x + p.w - 4) {
          this.x = p.x + p.w;
          this.vx = 0;
          this.facing = 1;
        }
        rect = this.rect();
      }

      this.y += this.vy * dt;
      rect = this.rect();
      for (let i = 0; i < platforms.length; i += 1) {
        const p = platforms[i];
        if (!NF.rectsOverlap(rect, p)) continue;
        if (this.vy >= 0 && old.y + old.h <= p.y + 8) {
          this.y = p.y - this.h;
          this.vy = 0;
        } else if (this.vy < 0 && old.y >= p.y + p.h - 8) {
          this.y = p.y + p.h;
          this.vy = 0;
        }
        rect = this.rect();
      }
    }

    fire(game, player) {
      const y = this.y + 22;
      const speed = 380;
      game.spawnBullet({
        x: this.x + (this.facing > 0 ? this.w : -12),
        y,
        w: 12,
        h: 5,
        vx: this.facing * speed,
        vy: (player.y - this.y) * 0.12,
        owner: "enemy",
        damage: 12,
        life: 2.2,
        color: PAL.orange,
        trail: PAL.red
      });
      game.playSound("enemyShoot");
    }

    draw(ctx, camera, time) {
      if (!this.alive) return;

      const x = Math.round(this.x - camera.x);
      const y = Math.round(this.y - camera.y);
      ctx.save();
      ctx.translate(x, y);
      if (this.facing < 0) {
        ctx.translate(this.w, 0);
        ctx.scale(-1, 1);
      }

      const step = Math.sin(time * 10 + this.x * 0.1);
      ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
      ctx.fillRect(-1, this.h - 3, this.w + 4, 4);
      ctx.fillStyle = PAL.black;
      ctx.fillRect(8, 6, 22, 17);
      ctx.fillRect(7, 23, 24, 21);
      ctx.fillRect(10, 43, 7, 8 + Math.max(0, step));
      ctx.fillRect(22, 43, 7, 8 + Math.max(0, -step));
      ctx.fillStyle = this.flash > 0 ? PAL.ink : "#49566c";
      ctx.fillRect(10, 9, 18, 12);
      ctx.fillStyle = PAL.red;
      ctx.fillRect(13, 13, 12, 4);
      ctx.fillStyle = this.flash > 0 ? PAL.ink : "#75818d";
      ctx.fillRect(8, 24, 22, 19);
      ctx.fillStyle = PAL.amber;
      ctx.fillRect(9, 23, 20, 4);
      ctx.fillStyle = "#101622";
      ctx.fillRect(27, 27, 22, 5);
      ctx.fillStyle = PAL.orange;
      ctx.fillRect(44, 26, 5, 3);
      ctx.restore();
    }
  }

  class HoverDrone extends Enemy {
    constructor(data) {
      super(data.x, data.y, 46, 30, 38);
      this.kind = "drone";
      this.baseY = data.y;
      this.phase = Math.random() * Math.PI * 2;
      this.shootCooldown = 1.2 + Math.random();
      this.scoreValue = 240;
    }

    update(dt, level, player, game) {
      super.update(dt);
      if (!this.alive) return;

      this.phase += dt * 3.1;
      this.shootCooldown = Math.max(0, this.shootCooldown - dt);
      const targetX = player.x + player.w / 2 - this.w / 2;
      const targetY = player.y - 92 + Math.sin(this.phase) * 18;
      const distance = Math.abs(targetX - this.x);

      if (distance < 760) {
        this.vx += (targetX - this.x) * 0.45 * dt;
        this.vy += (targetY - this.y) * 0.55 * dt;
      } else {
        this.vx += Math.sin(this.phase) * 22 * dt;
        this.vy += (this.baseY - this.y) * 0.45 * dt;
      }

      this.vx = NF.clamp(this.vx, -92, 92);
      this.vy = NF.clamp(this.vy, -80, 80);
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vx *= 0.985;
      this.vy *= 0.985;
      this.facing = targetX > this.x ? 1 : -1;

      if (distance < 620 && this.shootCooldown <= 0) {
        this.fire(game, player);
        this.shootCooldown = 1.35 + Math.random() * 0.65;
      }
    }

    fire(game, player) {
      const c = this.center();
      const pc = player.center();
      const dx = pc.x - c.x;
      const dy = pc.y - c.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      const speed = 315;
      game.spawnBullet({
        x: c.x - 4,
        y: c.y - 3,
        w: 10,
        h: 10,
        vx: (dx / length) * speed,
        vy: (dy / length) * speed,
        owner: "enemy",
        damage: 10,
        life: 2.8,
        color: PAL.magenta,
        trail: PAL.cyan
      });
      game.playSound("droneShoot");
    }

    draw(ctx, camera, time) {
      if (!this.alive) return;
      const x = Math.round(this.x - camera.x);
      const y = Math.round(this.y - camera.y);
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = "rgba(36, 239, 255, 0.12)";
      ctx.fillRect(4, 25, 38, 8);
      ctx.fillStyle = this.flash > 0 ? PAL.ink : "#222b3c";
      ctx.fillRect(6, 8, 34, 16);
      ctx.fillStyle = PAL.black;
      ctx.fillRect(0, 12, 9, 8);
      ctx.fillRect(37, 12, 9, 8);
      ctx.fillStyle = PAL.cyan;
      ctx.fillRect(8, 6, 30, 3);
      ctx.fillStyle = PAL.magenta;
      ctx.fillRect(17, 13, 12, 5);
      ctx.fillStyle = PAL.amber;
      ctx.fillRect(5, 24, 5, 4 + Math.sin(time * 24) * 2);
      ctx.fillRect(36, 24, 5, 4 + Math.cos(time * 24) * 2);
      ctx.restore();
    }
  }

  class TitanLoaderMech extends Enemy {
    constructor(data, level) {
      super(data.x, data.y, 138, 132, 560);
      this.kind = "titan";
      this.isBoss = true;
      this.scoreValue = 3000;
      this.targetY = 456 - this.h;
      this.arena = level.bossArena;
      this.state = "drop";
      this.attackTimer = 1.0;
      this.burstCount = 0;
      this.burstDelay = 0;
      this.stompWindup = 0;
      this.weakOpen = false;
      this.dropSounded = false;
      this.vy = 0;
    }

    update(dt, level, player, game) {
      super.update(dt);
      if (!this.alive) return;

      this.weakOpen = this.health <= this.maxHealth * 0.48;
      this.facing = player.x + player.w / 2 >= this.x + this.w / 2 ? 1 : -1;

      if (this.state === "drop") {
        if (!this.dropSounded) {
          this.dropSounded = true;
          game.playSound("bossWarning");
        }
        this.vy += 1700 * dt;
        this.y += this.vy * dt;
        if (this.y >= this.targetY) {
          this.y = this.targetY;
          this.vy = 0;
          this.state = "fight";
          game.shake(18, 0.45);
          game.spawnExplosion(this.x + this.w / 2, this.y + this.h - 6, 42, 0, {
            visualOnly: true
          });
        }
        return;
      }

      const leftLimit = this.arena.x + 470;
      const rightLimit = this.arena.x + this.arena.w - this.w - 64;
      const playerCenter = player.x + player.w / 2;
      const myCenter = this.x + this.w / 2;
      const desired = playerCenter < myCenter ? -1 : 1;
      const near = Math.abs(playerCenter - myCenter) < 145;
      this.vx = near ? 0 : desired * (this.weakOpen ? 68 : 46);
      this.x = NF.clamp(this.x + this.vx * dt, leftLimit, rightLimit);

      if (this.stompWindup > 0) {
        this.stompWindup -= dt;
        if (this.stompWindup <= 0) {
          this.doStomp(game, player);
        }
        return;
      }

      if (this.burstCount > 0) {
        this.burstDelay -= dt;
        if (this.burstDelay <= 0) {
          this.fireBurst(game, player);
          this.burstCount -= 1;
          this.burstDelay = this.weakOpen ? 0.115 : 0.16;
        }
      }

      this.attackTimer -= dt;
      if (this.attackTimer <= 0 && this.burstCount <= 0) {
        if (Math.abs(playerCenter - myCenter) < 235 && (this.weakOpen || Math.random() < 0.55)) {
          this.stompWindup = 0.46;
          this.attackTimer = this.weakOpen ? 1.7 : 2.3;
          game.playSound("bossWarning");
        } else {
          this.burstCount = this.weakOpen ? 5 : 3;
          this.burstDelay = 0.02;
          this.attackTimer = this.weakOpen ? 1.45 : 2.0;
        }
      }
    }

    fireBurst(game, player) {
      const pc = player.center();
      const origin = {
        x: this.x + (this.facing > 0 ? this.w - 18 : 12),
        y: this.y + 48 + (Math.random() - 0.5) * 18
      };
      const dx = pc.x - origin.x;
      const dy = pc.y - origin.y;
      const length = Math.max(1, Math.hypot(dx, dy));
      const speed = this.weakOpen ? 430 : 390;
      game.spawnBullet({
        x: origin.x,
        y: origin.y,
        w: 15,
        h: 8,
        vx: (dx / length) * speed,
        vy: (dy / length) * speed,
        owner: "enemy",
        damage: this.weakOpen ? 13 : 12,
        life: 3,
        color: PAL.amber,
        trail: PAL.red
      });
      game.playSound("enemyShoot");
    }

    doStomp(game, player) {
      const footX = this.x + this.w / 2 + this.facing * 26;
      const footY = this.y + this.h - 10;
      game.shake(20, 0.34);
      game.spawnExplosion(footX, footY, 50, 0, { visualOnly: true });
      game.spawnShockwave(footX, footY - 12, -1);
      game.spawnShockwave(footX, footY - 12, 1);
      if (player.onGround && Math.abs(player.x + player.w / 2 - footX) < 188) {
        player.takeDamage(22, game);
      }
      game.playSound("stomp");
    }

    takeDamage(amount, game) {
      if (!this.alive) return;
      const boosted = this.weakOpen ? amount * 1.35 : amount;
      super.takeDamage(boosted, game);
      if (this.alive && this.weakOpen && Math.random() < 0.2) {
        game.addFloatingText(this.x + this.w / 2, this.y + 34, "WEAK POINT", PAL.green);
      }
    }

    die(game) {
      if (!this.alive) return;
      this.alive = false;
      this.remove = true;
      game.score += this.scoreValue;
      game.playSound("victory");
      game.shake(28, 0.8);
      for (let i = 0; i < 7; i += 1) {
        game.spawnExplosion(
          this.x + 20 + Math.random() * (this.w - 40),
          this.y + 20 + Math.random() * (this.h - 28),
          44 + Math.random() * 24,
          0,
          { visualOnly: true }
        );
      }
      game.onBossDefeated();
    }

    draw(ctx, camera, time) {
      if (!this.alive) return;
      const x = Math.round(this.x - camera.x);
      const y = Math.round(this.y - camera.y);

      ctx.save();
      ctx.translate(x, y);
      if (this.facing < 0) {
        ctx.translate(this.w, 0);
        ctx.scale(-1, 1);
      }

      const flash = this.flash > 0;
      const core = this.weakOpen ? PAL.green : PAL.red;
      const metal = flash ? PAL.ink : "#9a7a3f";
      const dark = "#252b34";

      ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
      ctx.fillRect(10, this.h - 8, this.w - 2, 9);

      if (this.stompWindup > 0) {
        ctx.translate(0, Math.sin(time * 80) * 3);
      }

      ctx.fillStyle = PAL.black;
      ctx.fillRect(24, 18, 74, 78);
      ctx.fillRect(10, 58, 36, 20);
      ctx.fillRect(92, 46, 34, 46);
      ctx.fillRect(30, 94, 28, 34);
      ctx.fillRect(75, 92, 32, 36);

      ctx.fillStyle = metal;
      ctx.fillRect(28, 20, 65, 24);
      ctx.fillRect(20, 45, 78, 49);
      ctx.fillStyle = "#d49b37";
      ctx.fillRect(31, 25, 56, 8);
      ctx.fillRect(30, 74, 61, 9);

      ctx.fillStyle = dark;
      ctx.fillRect(38, 45, 39, 25);
      ctx.fillStyle = core;
      ctx.fillRect(47, 51, 20, 12);
      if (this.weakOpen) {
        ctx.fillStyle = "rgba(73, 255, 143, 0.35)";
        ctx.fillRect(43, 47, 28, 20);
      }

      ctx.fillStyle = PAL.black;
      ctx.fillRect(100, 48, 28, 13);
      ctx.fillRect(116, 55, 10, 30);
      ctx.fillStyle = "#b5b0a0";
      ctx.fillRect(104, 51, 22, 7);
      ctx.fillStyle = PAL.amber;
      ctx.fillRect(124, 53, 8, 4);

      ctx.fillStyle = "#313946";
      ctx.fillRect(12, 62, 25, 12);
      ctx.fillRect(6, 72, 12, 28);
      ctx.fillStyle = PAL.red;
      ctx.fillRect(4, 96, 19, 8);

      ctx.fillStyle = "#4b5360";
      ctx.fillRect(31, 96, 25, 27);
      ctx.fillRect(78, 95, 27, 28);
      ctx.fillStyle = "#151a24";
      ctx.fillRect(25, 122, 38, 8);
      ctx.fillRect(73, 121, 40, 9);

      ctx.fillStyle = PAL.black;
      ctx.fillRect(34, 10, 49, 12);
      ctx.fillStyle = PAL.magenta;
      ctx.fillRect(42, 13, 32, 4);

      if (this.state === "drop") {
        ctx.fillStyle = PAL.cyan;
        ctx.fillRect(35, this.h, 8, 22 + Math.sin(time * 30) * 4);
        ctx.fillRect(84, this.h, 8, 20 + Math.cos(time * 25) * 4);
      }

      ctx.restore();
    }
  }

  NF.DockyardTrooper = DockyardTrooper;
  NF.HoverDrone = HoverDrone;
  NF.TitanLoaderMech = TitanLoaderMech;

  NF.createEnemy = function createEnemy(data) {
    if (data.type === "trooper") return new DockyardTrooper(data);
    if (data.type === "drone") return new HoverDrone(data);
    throw new Error("Unknown enemy type: " + data.type);
  };
})();
