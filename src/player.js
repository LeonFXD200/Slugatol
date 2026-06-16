(function () {
  "use strict";

  const NF = (window.NeonFrontline = window.NeonFrontline || {});
  const PAL = NF.PALETTE;

  class Player {
    constructor(level) {
      this.w = 34;
      this.h = 54;
      this.maxHealth = 100;
      this.lives = 3;
      this.maxAmmo = 220;
      this.maxGrenades = 9;
      this.reset(level.playerStart);
    }

    reset(spawn) {
      this.x = spawn.x;
      this.y = spawn.y;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.health = this.maxHealth;
      this.ammo = 150;
      this.grenades = 5;
      this.rapidTime = 0;
      this.shootCooldown = 0;
      this.grenadeCooldown = 0;
      this.invuln = 1.2;
      this.hurtTimer = 0;
      this.muzzleTimer = 0;
      this.onGround = false;
      this.crouching = false;
      this.dead = false;
      this.deathTimer = 0;
      this.state = "idle";
    }

    respawn(spawn) {
      this.x = spawn.x;
      this.y = spawn.y;
      this.vx = 0;
      this.vy = 0;
      this.health = this.maxHealth;
      this.invuln = 1.8;
      this.hurtTimer = 0;
      this.dead = false;
      this.deathTimer = 0;
      this.onGround = false;
      this.crouching = false;
      this.state = "idle";
    }

    rect() {
      return { x: this.x, y: this.y, w: this.w, h: this.h };
    }

    center() {
      return { x: this.x + this.w / 2, y: this.y + this.h / 2 };
    }

    update(dt, input, level, game) {
      this.shootCooldown = Math.max(0, this.shootCooldown - dt);
      this.grenadeCooldown = Math.max(0, this.grenadeCooldown - dt);
      this.invuln = Math.max(0, this.invuln - dt);
      this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      this.muzzleTimer = Math.max(0, this.muzzleTimer - dt);
      this.rapidTime = Math.max(0, this.rapidTime - dt);

      if (this.dead) {
        this.deathTimer = Math.max(0, this.deathTimer - dt);
        return;
      }

      const left = input.leftDown;
      const right = input.rightDown;
      this.crouching = input.downDown && this.onGround;

      let direction = 0;
      if (left) direction -= 1;
      if (right) direction += 1;
      if (direction !== 0) this.facing = direction;

      const maxSpeed = this.crouching ? 92 : 258;
      const targetVx = direction * maxSpeed;
      const accel = this.onGround ? 2350 : 1500;
      const delta = targetVx - this.vx;
      const step = accel * dt;
      if (Math.abs(delta) <= step) {
        this.vx = targetVx;
      } else {
        this.vx += Math.sign(delta) * step;
      }

      if (input.jumpPressed && this.onGround && !this.crouching) {
        this.vy = -635;
        this.onGround = false;
        game.playSound("jump");
        for (let i = 0; i < 8; i += 1) {
          game.addParticle(this.x + this.w / 2, this.y + this.h, {
            color: "rgba(135, 165, 181, 0.85)",
            vx: (Math.random() - 0.5) * 90,
            vy: -Math.random() * 90,
            life: 0.35,
            size: 2 + Math.random() * 3
          });
        }
      }

      if (input.shootDown) {
        this.tryShoot(game);
      }

      if (input.grenadePressed) {
        this.tryGrenade(game);
      }

      const oldX = this.x;
      const oldY = this.y;
      const gravity = 1740;
      this.vy = Math.min(900, this.vy + gravity * dt);

      this.x += this.vx * dt;
      this.resolveHorizontal(oldX, oldY, level.platforms);

      this.y += this.vy * dt;
      this.resolveVertical(oldX, oldY, level.platforms);

      this.x = NF.clamp(this.x, 0, level.width - this.w);

      if (this.y > level.deathY) {
        this.takeDamage(999, game);
      }

      if (this.dead) {
        this.state = "death";
      } else if (this.hurtTimer > 0) {
        this.state = "hurt";
      } else if (!this.onGround) {
        this.state = "jump";
      } else if (this.crouching) {
        this.state = "crouch";
      } else if (this.muzzleTimer > 0) {
        this.state = "shoot";
      } else if (Math.abs(this.vx) > 24) {
        this.state = "run";
      } else {
        this.state = "idle";
      }
    }

    resolveHorizontal(oldX, oldY, platforms) {
      const rect = this.rect();
      const old = { x: oldX, y: oldY, w: this.w, h: this.h };

      for (let i = 0; i < platforms.length; i += 1) {
        const p = platforms[i];
        if (!NF.rectsOverlap(rect, p)) continue;

        if (old.x + old.w <= p.x + 4) {
          this.x = p.x - this.w;
          this.vx = 0;
        } else if (old.x >= p.x + p.w - 4) {
          this.x = p.x + p.w;
          this.vx = 0;
        }
        rect.x = this.x;
      }
    }

    resolveVertical(oldX, oldY, platforms) {
      const rect = this.rect();
      const old = { x: oldX, y: oldY, w: this.w, h: this.h };
      this.onGround = false;

      for (let i = 0; i < platforms.length; i += 1) {
        const p = platforms[i];
        if (!NF.rectsOverlap(rect, p)) continue;

        if (this.vy >= 0 && old.y + old.h <= p.y + 10) {
          this.y = p.y - this.h;
          this.vy = 0;
          this.onGround = true;
        } else if (this.vy < 0 && old.y >= p.y + p.h - 8) {
          this.y = p.y + p.h;
          this.vy = 0;
        }
        rect.y = this.y;
      }
    }

    tryShoot(game) {
      if (this.shootCooldown > 0 || this.dead) {
        return;
      }

      if (this.ammo <= 0) {
        this.shootCooldown = 0.18;
        game.playSound("empty");
        return;
      }

      const rapid = this.rapidTime > 0;
      const speed = rapid ? 900 : 780;
      const y = this.y + (this.crouching ? 36 : 24);
      const x = this.x + (this.facing > 0 ? this.w - 1 : -13);
      game.spawnBullet({
        x,
        y,
        w: 15,
        h: 4,
        vx: speed * this.facing,
        vy: 0,
        owner: "player",
        damage: rapid ? 13 : 16,
        life: 1.15,
        color: rapid ? PAL.green : PAL.cyan,
        trail: rapid ? PAL.amber : PAL.magenta
      });
      this.ammo -= 1;
      this.shootCooldown = rapid ? 0.075 : 0.15;
      this.muzzleTimer = 0.075;
      game.playSound("shoot");
    }

    tryGrenade(game) {
      if (this.grenadeCooldown > 0 || this.dead || this.grenades <= 0) {
        return;
      }

      const x = this.x + this.w / 2 + this.facing * 18;
      const y = this.y + 18;
      game.spawnGrenade({
        x,
        y,
        vx: this.facing * 382 + this.vx * 0.25,
        vy: -510,
        timer: 1.22,
        owner: "player"
      });
      this.grenades -= 1;
      this.grenadeCooldown = 0.45;
      game.playSound("throw");
    }

    takeDamage(amount, game) {
      if (this.dead || this.invuln > 0) {
        return false;
      }

      this.health = Math.max(0, this.health - amount);
      this.invuln = 1.05;
      this.hurtTimer = 0.28;
      game.playSound("damage");
      game.shake(amount > 20 ? 10 : 5, 0.22);

      for (let i = 0; i < 12; i += 1) {
        game.addParticle(this.x + this.w / 2, this.y + 25, {
          color: i % 2 ? PAL.cyan : PAL.magenta,
          vx: (Math.random() - 0.5) * 170,
          vy: -70 - Math.random() * 130,
          life: 0.45,
          size: 2 + Math.random() * 3
        });
      }

      if (this.health <= 0) {
        this.dead = true;
        this.state = "death";
        this.deathTimer = 1.25;
        this.vx = 0;
        this.vy = -160;
        game.playSound("playerDown");
        game.shake(14, 0.36);
        return true;
      }

      return false;
    }

    draw(ctx, camera, time) {
      if (this.invuln > 0 && Math.floor(time * 22) % 2 === 0) {
        return;
      }

      const px = Math.round(this.x - camera.x);
      const py = Math.round(this.y - camera.y);

      ctx.save();
      ctx.translate(px, py);

      ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
      ctx.fillRect(1, this.h - 4, this.w + 6, 5);

      if (this.facing < 0) {
        ctx.translate(this.w, 0);
        ctx.scale(-1, 1);
      }

      if (this.dead || this.state === "death") {
        this.drawDeath(ctx);
      } else if (this.crouching) {
        this.drawCrouch(ctx);
      } else {
        this.drawStanding(ctx, time);
      }

      if (this.muzzleTimer > 0) {
        ctx.fillStyle = PAL.amber;
        ctx.fillRect(this.w + 6, 22, 14, 5);
        ctx.fillStyle = PAL.ink;
        ctx.fillRect(this.w + 18, 23, 5, 3);
      }

      ctx.restore();
    }

    drawStanding(ctx, time) {
      const run = this.state === "run";
      const step = run ? Math.sin(time * 16) : 0;
      const hurt = this.state === "hurt";
      const bodyColor = hurt ? PAL.red : PAL.cyanDark;
      const coatColor = hurt ? PAL.orange : "#1bb8c9";

      ctx.fillStyle = PAL.black;
      ctx.fillRect(9, 7, 20, 18);
      ctx.fillRect(7, 22, 24, 24);
      ctx.fillRect(9, 44, 7, 9 + Math.max(0, step) * 2);
      ctx.fillRect(22, 44, 7, 9 + Math.max(0, -step) * 2);

      ctx.fillStyle = "#f3b28d";
      ctx.fillRect(12, 8, 16, 15);
      ctx.fillStyle = PAL.magenta;
      ctx.fillRect(14, 12, 12, 5);
      ctx.fillStyle = PAL.ink;
      ctx.fillRect(25, 13, 3, 3);

      ctx.fillStyle = bodyColor;
      ctx.fillRect(10, 24, 20, 21);
      ctx.fillStyle = coatColor;
      ctx.fillRect(7, 24, 8, 24);
      ctx.fillRect(25, 24, 7, 24);
      ctx.fillStyle = PAL.magenta;
      ctx.fillRect(10, 22, 16, 4);

      ctx.fillStyle = "#182434";
      ctx.fillRect(9, 45, 8, 9 + Math.max(0, step) * 2);
      ctx.fillRect(22, 45, 8, 9 + Math.max(0, -step) * 2);
      ctx.fillStyle = PAL.amber;
      ctx.fillRect(6, 52, 12, 3);
      ctx.fillRect(21, 52, 12, 3);

      ctx.fillStyle = "#0b111c";
      ctx.fillRect(25, 26, 22, 6);
      ctx.fillStyle = PAL.cyan;
      ctx.fillRect(39, 24, 8, 3);
    }

    drawCrouch(ctx) {
      ctx.fillStyle = PAL.black;
      ctx.fillRect(8, 24, 23, 18);
      ctx.fillRect(10, 36, 22, 12);
      ctx.fillStyle = "#f3b28d";
      ctx.fillRect(13, 20, 16, 13);
      ctx.fillStyle = PAL.magenta;
      ctx.fillRect(15, 24, 12, 4);
      ctx.fillStyle = PAL.cyanDark;
      ctx.fillRect(8, 33, 24, 13);
      ctx.fillStyle = PAL.magenta;
      ctx.fillRect(9, 31, 18, 3);
      ctx.fillStyle = "#0b111c";
      ctx.fillRect(26, 34, 22, 5);
      ctx.fillStyle = PAL.amber;
      ctx.fillRect(6, 47, 29, 4);
    }

    drawDeath(ctx) {
      ctx.fillStyle = PAL.black;
      ctx.fillRect(3, 38, 40, 10);
      ctx.fillStyle = "#f3b28d";
      ctx.fillRect(26, 31, 14, 12);
      ctx.fillStyle = PAL.magenta;
      ctx.fillRect(29, 34, 9, 3);
      ctx.fillStyle = PAL.cyanDark;
      ctx.fillRect(7, 30, 25, 13);
      ctx.fillStyle = PAL.amber;
      ctx.fillRect(3, 47, 30, 4);
    }
  }

  NF.Player = Player;
})();
