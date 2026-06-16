(function () {
  "use strict";

  const NF = (window.NeonFrontline = window.NeonFrontline || {});
  const PAL = NF.PALETTE;

  NF.CUTSCENES = {
    opening: {
      title: "NEON FRONTLINE",
      lines: [
        {
          speaker: "MARA / REBEL OPS",
          text: "Nova Vex, this is your drop. Sector 7 still has power, and ORION-9 is moving the stolen plasma core through the dockyard."
        },
        {
          speaker: "NOVA VEX",
          text: "I have the hacked access codes. Get me through the yard and I can pull the core before the orbital array wakes up."
        },
        {
          speaker: "MARA / REBEL OPS",
          text: "Move fast, keep low, and watch the water. Those loader systems have been hostile since the energy war."
        }
      ]
    },
    checkpoint: {
      title: "CHECKPOINT",
      lines: [
        {
          speaker: "MARA / REBEL OPS",
          text: "Checkpoint synced. ORION-9 just saw your signal, Nova. Expect drones and a hard lock near the core bay."
        },
        {
          speaker: "NOVA VEX",
          text: "Good. If the machine is watching me, it is not watching the evacuation convoy."
        }
      ]
    },
    bossIntro: {
      title: "CORE BAY BREACH",
      lines: [
        {
          speaker: "ORION-9",
          text: "Courier unit identified. Access codes rejected. Deploying Titan Loader Mech for immediate disposal."
        },
        {
          speaker: "NOVA VEX",
          text: "That loader is carrying the plasma core. I will crack the weak point and take it apart."
        }
      ]
    },
    ending: {
      title: "PLASMA CORE RECOVERED",
      lines: [
        {
          speaker: "MARA / REBEL OPS",
          text: "You did it. The plasma core is off the rail, and the orbital weapon is dark."
        },
        {
          speaker: "NOVA VEX",
          text: "Core secured. I am heading for the evac skiff before the dockyard collapses."
        },
        {
          speaker: "ORION-9",
          text: "Fragment saved. Frontline protocol continues elsewhere."
        }
      ]
    }
  };

  function wrapText(ctx, text, maxWidth) {
    const words = text.split(" ");
    const lines = [];
    let line = "";

    for (let i = 0; i < words.length; i += 1) {
      const test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = words[i];
      } else {
        line = test;
      }
    }

    if (line) {
      lines.push(line);
    }

    return lines;
  }

  class Cutscene {
    constructor(scene) {
      this.scene = scene;
      this.index = 0;
      this.charCount = 0;
      this.charTimer = 0;
      this.finished = false;
      this.blink = 0;
    }

    get line() {
      return this.scene.lines[this.index];
    }

    update(dt, input) {
      if (this.finished) {
        return;
      }

      const line = this.line;
      this.blink += dt;
      this.charTimer += dt;

      const step = 0.018;
      while (this.charTimer >= step && this.charCount < line.text.length) {
        this.charTimer -= step;
        this.charCount += 1;
      }

      if (input.advancePressed) {
        if (this.charCount < line.text.length) {
          this.charCount = line.text.length;
        } else if (this.index < this.scene.lines.length - 1) {
          this.index += 1;
          this.charCount = 0;
          this.charTimer = 0;
        } else {
          this.finished = true;
        }
      }
    }

    draw(ctx, width, height) {
      const line = this.line;
      const visibleText = line.text.slice(0, this.charCount);
      const boxX = 52;
      const boxY = height - 168;
      const boxW = width - 104;
      const boxH = 126;

      ctx.save();
      ctx.fillStyle = "rgba(2, 5, 14, 0.62)";
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "rgba(9, 13, 24, 0.94)";
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeStyle = PAL.cyan;
      ctx.lineWidth = 3;
      ctx.strokeRect(boxX + 1.5, boxY + 1.5, boxW - 3, boxH - 3);
      ctx.strokeStyle = PAL.magenta;
      ctx.lineWidth = 1;
      ctx.strokeRect(boxX + 8.5, boxY + 8.5, boxW - 17, boxH - 17);

      ctx.font = "bold 18px 'Courier New', monospace";
      ctx.textBaseline = "top";
      ctx.fillStyle = PAL.amber;
      ctx.fillText(line.speaker, boxX + 22, boxY + 18);

      ctx.fillStyle = PAL.ink;
      ctx.font = "17px 'Courier New', monospace";
      const textLines = wrapText(ctx, visibleText, boxW - 44);
      for (let i = 0; i < textLines.length; i += 1) {
        ctx.fillText(textLines[i], boxX + 22, boxY + 48 + i * 24);
      }

      ctx.font = "bold 42px 'Courier New', monospace";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(36, 239, 255, 0.08)";
      ctx.fillText(this.scene.title, width / 2 + 3, 91);
      ctx.fillStyle = PAL.ink;
      ctx.fillText(this.scene.title, width / 2, 86);
      ctx.textAlign = "left";

      if (Math.floor(this.blink * 2) % 2 === 0) {
        ctx.fillStyle = PAL.green;
        ctx.font = "bold 13px 'Courier New', monospace";
        ctx.fillText("ENTER", boxX + boxW - 86, boxY + boxH - 29);
      }

      ctx.restore();
    }
  }

  NF.Cutscene = Cutscene;
})();
