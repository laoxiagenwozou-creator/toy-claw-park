(function (root) {
  'use strict';

  const Catalog =
    root.FishCatalog ||
    (typeof require === 'function' ? require('./catalog.js') : null);

  function createArtLoader(artData) {
    const cache = Object.create(null);
    const data = artData || root.ART_DATA || {};

    function getImage(key) {
      if (!data || !data[key]) return null;
      if (cache[key]) return cache[key].loaded ? cache[key].img : null;
      if (typeof Image === 'undefined') return null;
      const entry = { img: new Image(), loaded: false };
      entry.img.onload = () => {
        entry.loaded = true;
      };
      entry.img.src = data[key];
      cache[key] = entry;
      return null;
    }

    return { getImage, hasArt: (k) => Boolean(data && data[k]) };
  }

  function createRenderer(canvas, opts) {
    const options = opts || {};
    const ctx = canvas ? canvas.getContext('2d') : null;
    const art = createArtLoader(options.artData);

    const bubbles = [];
    const splashes = [];
    let shakeTime = 0;
    let shakePower = 0;
    let clock = 0;

    for (let i = 0; i < 24; i++) {
      bubbles.push({
        x: Math.random(),
        y: 0.36 + Math.random() * 0.62,
        r: 2 + Math.random() * 5,
        speed: 0.03 + Math.random() * 0.05,
        wobble: Math.random() * Math.PI * 2,
      });
    }

    function triggerShake(power, duration) {
      shakePower = Math.max(shakePower, power || 6);
      shakeTime = Math.max(shakeTime, duration || 0.22);
    }

    function addSplash(normX, normY, count, color) {
      const n = count || 12;
      for (let i = 0; i < n; i++) {
        const angle = -Math.PI * (0.15 + Math.random() * 0.7);
        const speed = 0.14 + Math.random() * 0.26;
        splashes.push({
          x: normX,
          y: normY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.06,
          r: 3 + Math.random() * 5,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          color: color || '#E6FBFF',
        });
      }
    }

    function resize() {
      if (!canvas) return { w: 1024, h: 640 };
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width || window.innerWidth || 1024));
      const h = Math.max(240, Math.round(rect.height || window.innerHeight || 640));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      return { w, h };
    }

    function drawTyndallRays(w, h, waterY, tint) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 4; i++) {
        const baseX = w * (0.14 + i * 0.24) + Math.sin(clock * 0.6 + i) * 24;
        const grad = ctx.createLinearGradient(baseX, waterY, baseX + 90, h * 0.92);
        grad.addColorStop(0, tint || 'rgba(255, 250, 210, 0.22)');
        grad.addColorStop(1, 'rgba(255, 250, 210, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(baseX - 24, waterY);
        ctx.lineTo(baseX + 42, waterY);
        ctx.lineTo(baseX + 145, h * 0.94);
        ctx.lineTo(baseX + 20, h * 0.94);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function drawWaves(w, waterY, zone) {
      const layers = [
        { amp: 6, freq: 0.018, speed: 1.5, alpha: 0.35, dy: -4, color: '#FFFFFF' },
        { amp: 5, freq: 0.025, speed: -2.1, alpha: 0.72, dy: 0, color: zone.waterTop },
        { amp: 4, freq: 0.032, speed: 2.6, alpha: 0.45, dy: 4, color: '#E0FCFF' },
      ];
      layers.forEach((l) => {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(0, waterY + 26);
        for (let x = 0; x <= w; x += 24) {
          const y = waterY + l.dy + Math.sin(x * l.freq + clock * l.speed) * l.amp;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, waterY + 26);
        ctx.closePath();
        ctx.globalAlpha = l.alpha;
        ctx.fillStyle = l.color;
        ctx.fill();
        ctx.restore();
      });
    }

    function drawZoneBackground(w, h, zone, isAquarium) {
      const bgImg = art.getImage(`bg_${zone.id}`);
      const waterY = isAquarium ? h * 0.11 : h * 0.32;

      if (bgImg && !isAquarium) {
        ctx.drawImage(bgImg, 0, 0, w, h);
        drawTyndallRays(w, h, waterY, 'rgba(255, 250, 210, 0.16)');
        drawWaves(w, waterY, zone);
        return waterY;
      }

      // 1. Sky
      if (!isAquarium) {
        const skyGrad = ctx.createLinearGradient(0, 0, 0, waterY);
        skyGrad.addColorStop(0, zone.skyTop);
        skyGrad.addColorStop(1, zone.skyBottom);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, w, waterY + 12);

        // Sky scenery by zone
        if (zone.id === 'reef') {
          // Warm smiling sun
          ctx.save();
          ctx.fillStyle = '#FFE066';
          ctx.beginPath();
          ctx.arc(w * 0.84, waterY * 0.38, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 224, 102, 0.45)';
          ctx.lineWidth = 10;
          ctx.stroke();
          ctx.restore();
          drawCloud(w * 0.16 + Math.sin(clock * 0.15) * 14, waterY * 0.3, 1.0);
          drawCloud(w * 0.56 + Math.cos(clock * 0.12) * 16, waterY * 0.25, 0.85);
        } else if (zone.id === 'pirate') {
          // Golden sunset orb + distant pirate island
          ctx.fillStyle = '#FFD166';
          ctx.beginPath();
          ctx.arc(w * 0.78, waterY * 0.65, 42, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#6D4C41';
          ctx.beginPath();
          ctx.moveTo(w * 0.62, waterY + 4);
          ctx.quadraticCurveTo(w * 0.76, waterY * 0.22, w * 0.96, waterY + 4);
          ctx.fill();
          // Palm silhouette
          ctx.strokeStyle = '#4E342E';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(w * 0.72, waterY * 0.56);
          ctx.quadraticCurveTo(w * 0.7, waterY * 0.32, w * 0.67, waterY * 0.24);
          ctx.stroke();
        } else if (zone.id === 'arctic') {
          // Pastel aurora ribbon + floating icebergs
          ctx.save();
          ctx.strokeStyle = 'rgba(134, 239, 172, 0.45)';
          ctx.lineWidth = 18;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(w * 0.1, waterY * 0.32);
          ctx.bezierCurveTo(w * 0.35, waterY * 0.08, w * 0.62, waterY * 0.46, w * 0.9, waterY * 0.18);
          ctx.stroke();
          ctx.restore();
          // Icebergs
          ctx.fillStyle = '#F0F9FF';
          ctx.strokeStyle = '#93C5FD';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(w * 0.62, waterY + 4);
          ctx.lineTo(w * 0.71, waterY * 0.28);
          ctx.lineTo(w * 0.79, waterY * 0.48);
          ctx.lineTo(w * 0.84, waterY * 0.2);
          ctx.lineTo(w * 0.94, waterY + 4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (zone.id === 'abyss') {
          // Twinkling stars + crescent moon
          for (let i = 0; i < 18; i++) {
            const sx = ((i * 197) % 100) / 100 * w;
            const sy = ((i * 83) % 75) / 100 * waterY;
            const alpha = 0.45 + 0.5 * Math.sin(clock * 2.4 + i);
            ctx.fillStyle = `rgba(255, 252, 200, ${alpha})`;
            ctx.beginPath();
            ctx.arc(sx, sy, (i % 3) + 1.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(w * 0.84, waterY * 0.36, 24, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = zone.skyTop;
          ctx.beginPath();
          ctx.arc(w * 0.84 + 9, waterY * 0.36 - 5, 21, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 2. Underwater gradient
      const waterGrad = ctx.createLinearGradient(0, waterY, 0, h);
      waterGrad.addColorStop(0, isAquarium ? '#32C5E9' : zone.waterTop);
      waterGrad.addColorStop(0.52, isAquarium ? '#1273A8' : zone.waterMid);
      waterGrad.addColorStop(1, isAquarium ? '#08375E' : zone.waterBottom);
      ctx.fillStyle = waterGrad;
      ctx.fillRect(0, isAquarium ? 0 : waterY, w, h);

      // 3. Tyndall Sunbeams
      drawTyndallRays(
        w,
        h,
        isAquarium ? 0 : waterY,
        zone.id === 'abyss' && !isAquarium ? 'rgba(192, 132, 252, 0.14)' : 'rgba(255, 252, 215, 0.2)'
      );

      // 4. Seabed hills & decorative kelp/coral
      const seabedY = h * 0.88;
      ctx.fillStyle = isAquarium ? '#EBC988' : zone.sandColor;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, seabedY);
      ctx.quadraticCurveTo(w * 0.25, seabedY - 22, w * 0.5, seabedY - 4);
      ctx.quadraticCurveTo(w * 0.78, seabedY + 14, w, seabedY - 16);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Swaying sea kelp stalks on edges
      drawKelp(w * 0.06, seabedY + 8, 76, '#38A169');
      drawKelp(w * 0.1, seabedY + 12, 58, '#48BB78');
      drawKelp(w * 0.91, seabedY + 6, 72, '#38A169');
      drawKelp(w * 0.95, seabedY + 10, 52, '#2F855A');

      // Zone-specific background seabed props
      if (!isAquarium && zone.id === 'reef') {
        drawCoralCluster(w * 0.19, seabedY + 2, '#FF6B9D', 1.0);
        drawCoralCluster(w * 0.81, seabedY + 4, '#FF9F1C', 0.9);
      } else if (!isAquarium && zone.id === 'pirate') {
        drawSunkenHullBg(w * 0.18, seabedY - 2);
      } else if (!isAquarium && zone.id === 'abyss') {
        drawCoralCluster(w * 0.2, seabedY + 2, '#C084FC', 1.1);
        drawCoralCluster(w * 0.8, seabedY + 4, '#2DD4BF', 1.0);
      }

      // 5. Animated Waves at surface
      if (!isAquarium) {
        drawWaves(w, waterY, zone);
      } else {
        // Aquarium top water shimmer
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 24) {
          const y = 26 + Math.sin(x * 0.02 + clock * 2.1) * 4;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }

      return waterY;
    }

    function drawCloud(x, y, s) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.beginPath();
      ctx.arc(-20, 4, 16, 0, Math.PI * 2);
      ctx.arc(0, -4, 22, 0, Math.PI * 2);
      ctx.arc(22, 4, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawKelp(x, baseY, height, color) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      const sway = Math.sin(clock * 1.9 + x * 0.02) * 14;
      ctx.quadraticCurveTo(x + sway, baseY - height * 0.5, x - sway * 0.6, baseY - height);
      ctx.stroke();
      ctx.restore();
    }

    function drawCoralCluster(x, baseY, color, scale) {
      ctx.save();
      ctx.translate(x, baseY);
      ctx.scale(scale, scale);
      ctx.strokeStyle = color;
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      const branches = [
        [0, 0, -18, -34],
        [0, -10, 0, -46],
        [0, -4, 20, -32],
        [-10, -20, -26, -24],
        [10, -18, 28, -22],
      ];
      branches.forEach((b) => {
        ctx.beginPath();
        ctx.moveTo(b[0], b[1]);
        ctx.lineTo(b[2], b[3]);
        ctx.stroke();
      });
      ctx.restore();
    }

    function drawSunkenHullBg(x, y) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.12);
      ctx.fillStyle = 'rgba(78, 52, 46, 0.72)';
      ctx.strokeStyle = '#3E2723';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-55, -24);
      ctx.lineTo(52, -24);
      ctx.lineTo(36, 12);
      ctx.lineTo(-42, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Mast
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(0, -76);
      ctx.stroke();
      ctx.restore();
    }

    function drawBubbles(w, h, dt) {
      ctx.save();
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.y -= b.speed * dt;
        b.wobble += dt * 2.6;
        if (b.y < 0.33) {
          b.y = 0.96;
          b.x = Math.random();
        }
        const px = b.x * w + Math.sin(b.wobble) * 5;
        const py = b.y * h;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawSplashes(w, h, dt) {
      ctx.save();
      for (let i = splashes.length - 1; i >= 0; i--) {
        const s = splashes[i];
        s.life += dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 0.65 * dt;
        if (s.life >= s.maxLife) {
          splashes.splice(i, 1);
          continue;
        }
        const alpha = 1 - s.life / s.maxLife;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    function drawBoatCaptain(w, h, waterY, isReeling) {
      const bx = w * 0.18;
      const bob = Math.sin(clock * 2.4) * 5 + (isReeling ? Math.sin(clock * 18) * 3 : 0);
      const tilt = Math.sin(clock * 1.8) * 0.045 + (isReeling ? -0.07 : 0);
      const by = waterY - 8 + bob;

      const boatImg = art.getImage('boat_captain');
      if (boatImg) {
        ctx.save();
        ctx.translate(bx, by - 22);
        ctx.rotate(tilt);
        ctx.drawImage(boatImg, -68, -62, 136, 110);
        ctx.restore();
        return { rodTipX: bx + 86, rodTipY: by - 58 };
      }

      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(tilt);

      // Cute wooden boat hull
      ctx.fillStyle = '#D98A46';
      ctx.strokeStyle = '#4A3728';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-62, -10);
      ctx.lineTo(64, -10);
      ctx.quadraticCurveTo(54, 22, 30, 24);
      ctx.lineTo(-34, 24);
      ctx.quadraticCurveTo(-56, 22, -62, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cream stripe on hull
      ctx.fillStyle = '#FFF8EA';
      ctx.fillRect(-52, -4, 106, 8);

      // Little Penguin Captain!
      // Body
      ctx.fillStyle = '#2B3A55';
      ctx.beginPath();
      ctx.ellipse(-6, -34, 22, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // White belly
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(-2, -30, 14, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      // Captain hat!
      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.ellipse(-6, -59, 19, 8, -0.06, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3B82F6';
      ctx.fillRect(-20, -56, 28, 7);
      ctx.strokeRect(-20, -56, 28, 7);
      // Cute yellow anchor star on hat
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(-6, -60, 4, 0, Math.PI * 2);
      ctx.fill();
      // Eyes & cheerful orange beak
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(3, -42, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(4, -43, 1.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FF9F1C';
      ctx.beginPath();
      ctx.moveTo(10, -40);
      ctx.lineTo(22, -36);
      ctx.lineTo(10, -33);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Red scarf
      ctx.fillStyle = '#EF476F';
      ctx.beginPath();
      ctx.roundRect(-22, -25, 32, 8, 4);
      ctx.fill();
      ctx.stroke();

      // Fishing rod extending right
      const bend = isReeling ? 22 + Math.sin(clock * 20) * 6 : 4;
      ctx.strokeStyle = '#6D4C41';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(8, -26);
      ctx.quadraticCurveTo(54, -74 + bend * 0.4, 92, -56 + bend);
      ctx.stroke();

      ctx.restore();
      return { rodTipX: bx + 92, rodTipY: by - 56 + (isReeling ? 22 : 4) };
    }

    function drawChestSprite(x, y, isOpen, bubblePhase) {
      const key = isOpen ? 'chest_open' : 'chest_closed';
      const img = art.getImage(key);
      ctx.save();
      ctx.translate(x, y);

      // Golden underwater treasure shimmer
      const glow = 0.25 + 0.15 * Math.sin(clock * 3.5 + (bubblePhase || 0));
      ctx.fillStyle = `rgba(255, 224, 102, ${glow})`;
      ctx.beginPath();
      ctx.arc(0, -6, 36, 0, Math.PI * 2);
      ctx.fill();

      if (img) {
        ctx.drawImage(img, -30, -28, 60, 52);
      } else {
        // Storybook wooden treasure chest
        ctx.fillStyle = '#B45309';
        ctx.strokeStyle = '#4A3728';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(-24, -14, 48, 28, 6);
        ctx.fill();
        ctx.stroke();
        // Lid
        ctx.fillStyle = '#D97706';
        ctx.beginPath();
        ctx.roundRect(-26, -24, 52, 13, [10, 10, 2, 2]);
        ctx.fill();
        ctx.stroke();
        // Gold bands & lock
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(-16, -24, 6, 38);
        ctx.fillRect(10, -24, 6, 38);
        ctx.beginPath();
        ctx.arc(0, -10, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Rising chest bubbles
      const b1 = ((clock * 28 + (bubblePhase || 0) * 12) % 36);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.arc(-6 + Math.sin(clock * 3) * 4, -26 - b1, 4, 0, Math.PI * 2);
      ctx.arc(9 + Math.cos(clock * 2.5) * 4, -18 - ((b1 + 18) % 36), 3, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    /**
     * Draw any of the 18 marine creatures facing RIGHT (flipped by dir automatically).
     * Supports window.ART_DATA['fish_' + species.id] OR vivid picture-book vector art.
     */
    function drawCreature(species, x, y, dir, phase, optsDraw) {
      const o = optsDraw || {};
      const pokeTimer = o.pokeTimer || 0;
      const pokeType = o.pokeType || null;
      const isShadow = Boolean(o.isShadow);
      const isGiantGlow = Boolean(o.isGiantGlow);
      const baseScale = (species.scale || 1) * (o.extraScale || 1);

      // Pufferfish inflates huge when poked!
      const inflateMult = pokeType === 'inflate' && pokeTimer > 0
        ? 1 + Math.sin(Math.min(1, pokeTimer) * Math.PI * 0.5) * 0.72
        : 1;
      const spinAngle =
        pokeType === 'spin' && pokeTimer > 0
          ? (2.4 - pokeTimer) * Math.PI * 2.5
          : pokeType === 'flip' && pokeTimer > 0
            ? Math.sin(pokeTimer * 8) * 0.6
            : Math.sin(phase) * 0.05;

      const sx = baseScale * inflateMult;
      const sy = baseScale * inflateMult;

      ctx.save();
      ctx.translate(x, y);

      // Giant golden aura for thrilling shadow spotting!
      if (isGiantGlow) {
        const pulse = 1 + Math.sin(clock * 4.2 + phase) * 0.1;
        const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, 56 * baseScale * pulse);
        grad.addColorStop(0, 'rgba(255, 224, 102, 0.52)');
        grad.addColorStop(0.65, 'rgba(255, 200, 60, 0.2)');
        grad.addColorStop(1, 'rgba(255, 200, 60, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 56 * baseScale * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.rotate(spinAngle);
      ctx.scale(dir >= 0 ? sx : -sx, sy);

      // If PNG sprite exists in ART_DATA, draw it with sinusoidal squash-stretch tail feel
      const img = !isShadow ? art.getImage(`fish_${species.id}`) : null;
      if (img) {
        const wag = 1 + Math.sin(phase * 1.4) * 0.04;
        ctx.scale(wag, 2 - wag);
        ctx.drawImage(img, -46, -38, 92, 76);
        ctx.restore();
        return;
      }

      const wag = Math.sin(phase * 1.5) * 7;
      const bodyFill = isShadow
        ? isGiantGlow
          ? 'rgba(255, 226, 118, 0.76)'
          : species.bodyColor
        : species.bodyColor;
      const strokeCol = isShadow ? 'rgba(15, 36, 62, 0.65)' : '#3E2B22';

      if (isShadow) {
        ctx.globalAlpha = isGiantGlow ? 0.92 : 0.86;
      }

      ctx.lineWidth = 2.8;
      ctx.strokeStyle = strokeCol;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      const id = species.id;

      if (id === 'starfish') {
        // 5-arm smiling cute starfish
        ctx.fillStyle = bodyFill;
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? 28 : 13;
          const ang = (i * Math.PI) / 5 - Math.PI / 2 + Math.sin(phase) * 0.08;
          const px = Math.cos(ang) * rad;
          const py = Math.sin(ang) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        drawCuteFace(4, -2, false);
      } else if (id === 'turtle') {
        // Flippers
        ctx.fillStyle = '#74C69D';
        ctx.beginPath();
        ctx.ellipse(-6, 14 + wag * 0.3, 12, 6, 0.5, 0, Math.PI * 2);
        ctx.ellipse(10, 14 - wag * 0.3, 13, 6, -0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Head (tucks in during peek-a-boo!)
        const tuck = pokeType === 'shell' && pokeTimer > 0 ? -12 : 0;
        ctx.beginPath();
        ctx.arc(28 + tuck, -2, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Patterned dome shell
        ctx.fillStyle = bodyFill;
        ctx.beginPath();
        ctx.ellipse(-2, 0, 26, 17, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = species.accentColor;
        ctx.beginPath();
        ctx.arc(-10, -7, 5, 0, Math.PI * 2);
        ctx.arc(2, -9, 6, 0, Math.PI * 2);
        ctx.arc(12, -5, 4.5, 0, Math.PI * 2);
        ctx.fill();
        if (tuck === 0) drawCuteFace(31, -4, false);
      } else if (id === 'octopus') {
        // 5 curly tentacles
        ctx.strokeStyle = bodyFill;
        ctx.lineWidth = 6.5;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 7, 10);
          ctx.quadraticCurveTo(i * 11 + wag * 0.5, 22, i * 14 - wag * 0.6, 28);
          ctx.stroke();
        }
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.8;
        // Round cheerful head
        ctx.fillStyle = bodyFill;
        ctx.beginPath();
        ctx.arc(0, -4, 21, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        drawCuteFace(8, -4, false);
      } else if (id === 'jellyfish') {
        // Bioluminescent glow!
        const extraGlow = pokeType === 'glow' && pokeTimer > 0 ? 1.5 : 1;
        ctx.save();
        ctx.shadowColor = species.accentColor;
        ctx.shadowBlur = 18 * extraGlow;
        // Waving tentacles
        ctx.strokeStyle = species.stripeColor;
        ctx.lineWidth = 3.2;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 6, 4);
          ctx.quadraticCurveTo(i * 7 + wag * 0.6, 18, i * 5 - wag * 0.5, 30);
          ctx.stroke();
        }
        // Translucent bell dome
        ctx.fillStyle = bodyFill;
        ctx.strokeStyle = strokeCol;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 4, 21, Math.PI, 0);
        ctx.quadraticCurveTo(10, 10, 0, 6);
        ctx.quadraticCurveTo(-10, 10, -21, 4);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        drawCuteFace(6, -5, false);
      } else if (id === 'submarine') {
        // Yellow Mechanical Submarine!
        // Periscope
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(-4, -32, 7, 16);
        ctx.strokeRect(-4, -32, 7, 16);
        ctx.fillRect(-4, -34, 15, 6);
        ctx.strokeRect(-4, -34, 15, 6);
        // Spinning rear propeller
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.ellipse(-36, Math.sin(phase * 3) * 4, 5, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Hull
        ctx.fillStyle = bodyFill;
        ctx.beginPath();
        ctx.ellipse(0, 0, 34, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Red racing stripe
        ctx.fillStyle = species.stripeColor;
        ctx.fillRect(-26, 2, 52, 5);
        // 3 round sky-blue portholes
        ctx.fillStyle = '#BAE6FD';
        [-14, 0, 14].forEach((px) => {
          ctx.beginPath();
          ctx.arc(px, -3, 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        });
      } else if (id === 'electric_eel') {
        // Sleek wavy electric eel
        ctx.strokeStyle = bodyFill;
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(-34, wag * 0.5);
        ctx.quadraticCurveTo(-12, -10 - wag * 0.4, 8, wag * 0.3);
        ctx.quadraticCurveTo(22, 6, 30, -2);
        ctx.stroke();
        ctx.strokeStyle = species.stripeColor;
        ctx.lineWidth = 4;
        ctx.setLineDash([6, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
        drawCuteFace(26, -3, false);
      } else if (id === 'penguin' || id === 'seal') {
        // Cute swimming penguin or snow seal
        ctx.fillStyle = bodyFill;
        ctx.beginPath();
        ctx.ellipse(0, 0, 26, 15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // White belly
        ctx.fillStyle = species.stripeColor;
        ctx.beginPath();
        ctx.ellipse(2, 5, 18, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        // Tail & flipper
        ctx.fillStyle = bodyFill;
        ctx.beginPath();
        ctx.moveTo(-22, 0);
        ctx.lineTo(-36, -8 + wag * 0.6);
        ctx.lineTo(-35, 9 + wag * 0.6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (id === 'penguin') {
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.moveTo(24, -2);
          ctx.lineTo(35, 2);
          ctx.lineTo(24, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        drawCuteFace(15, -4, false);
      } else {
        // Fish / Shark / Whale / Narwhal / Pufferfish / Anglerfish
        const isShark = id === 'great_white' || id === 'hammerhead';
        const isWhale = id === 'blue_whale' || id === 'orca' || id === 'narwhal';
        const isPuffer = id === 'pufferfish';
        const isAngler = id === 'anglerfish';

        const rx = isPuffer ? 21 : isWhale ? 36 : isShark ? 34 : 26;
        const ry = isPuffer ? 20 : isWhale ? 18 : isShark ? 15 : 16;

        // Pufferfish spikes when inflated!
        if (isPuffer && pokeType === 'inflate' && pokeTimer > 0) {
          ctx.fillStyle = '#F59E0B';
          for (let a = 0; a < 12; a++) {
            const ang = (a * Math.PI * 2) / 12;
            ctx.beginPath();
            ctx.moveTo(Math.cos(ang) * 19, Math.sin(ang) * 18);
            ctx.lineTo(Math.cos(ang) * 28, Math.sin(ang) * 27);
            ctx.lineTo(Math.cos(ang + 0.18) * 19, Math.sin(ang + 0.18) * 18);
            ctx.closePath();
            ctx.fill();
          }
        }

        // Tail fin
        ctx.fillStyle = isShark || isWhale ? bodyFill : species.accentColor;
        ctx.beginPath();
        ctx.moveTo(-rx + 4, 0);
        ctx.lineTo(-rx - 16, -13 + wag);
        ctx.quadraticCurveTo(-rx - 10, wag * 0.3, -rx - 16, 13 + wag);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Dorsal fin for sharks / orca / yellow tang
        if (isShark || id === 'orca' || id === 'yellow_tang' || id === 'red_snapper') {
          ctx.fillStyle = bodyFill;
          ctx.beginPath();
          ctx.moveTo(-6, -ry + 2);
          ctx.quadraticCurveTo(2, -ry - 18, 12, -ry + 3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Main rounded body
        ctx.fillStyle = bodyFill;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // White belly on sharks & whales
        if (isShark || isWhale) {
          ctx.fillStyle = species.stripeColor;
          ctx.beginPath();
          ctx.ellipse(4, ry * 0.45, rx * 0.72, ry * 0.44, 0, 0, Math.PI);
          ctx.fill();
        }

        // Orca white eye patch
        if (id === 'orca') {
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.ellipse(14, -6, 7, 4, -0.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Clownfish bold white stripes
        if (id === 'clownfish') {
          ctx.fillStyle = '#FFFDF7';
          ctx.fillRect(-10, -14, 7, 28);
          ctx.fillRect(6, -15, 7, 30);
        }

        // Narwhal golden magic tusk!
        if (id === 'narwhal') {
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.moveTo(rx - 4, -4);
          ctx.lineTo(rx + 28, -9);
          ctx.lineTo(rx - 2, 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Hammerhead T-head knob
        if (id === 'hammerhead') {
          ctx.fillStyle = bodyFill;
          ctx.beginPath();
          ctx.roundRect(rx - 10, -16, 12, 32, 5);
          ctx.fill();
          ctx.stroke();
        }

        // Anglerfish glowing lantern bulb!
        if (isAngler) {
          const flash = pokeType === 'bulb' && pokeTimer > 0 ? 1.8 : 1;
          ctx.strokeStyle = '#CBD5E1';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(10, -ry + 2);
          ctx.quadraticCurveTo(26, -ry - 16, 32, -ry + 2);
          ctx.stroke();
          ctx.save();
          ctx.shadowColor = '#FFE66D';
          ctx.shadowBlur = 18 * flash;
          ctx.fillStyle = '#FFF3B0';
          ctx.beginPath();
          ctx.arc(33, -ry + 4, 5.5 * (flash > 1 ? 1.35 : 1), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        const openMouth = pokeType === 'chomp' && pokeTimer > 0;
        drawCuteFace(rx * 0.48, -ry * 0.22, openMouth);
      }

      ctx.restore();
    }

    function drawCuteFace(ex, ey, openMouth) {
      // Big expressive storybook eye
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex, ey, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3E2B22';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(ex + 1.4, ey, 2.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + 2.2, ey - 1.2, 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Rosy cheek
      ctx.fillStyle = 'rgba(255, 130, 160, 0.5)';
      ctx.beginPath();
      ctx.arc(ex - 2, ey + 6.5, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Smile or friendly wide chomp grin
      if (openMouth) {
        ctx.fillStyle = '#EF476F';
        ctx.beginPath();
        ctx.arc(ex + 4, ey + 7, 6.5, 0, Math.PI);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#3E2B22';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ex + 3, ey + 5, 4.2, 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }

    function drawAquariumDecorations(w, h, activeDecorations) {
      const list = Array.isArray(activeDecorations) ? activeDecorations : [];
      const baseY = h * 0.88;

      list.forEach((decorId) => {
        const dec = Catalog.getDecoration(decorId);
        if (!dec) return;
        const dx = w * dec.xNorm;
        const img = art.getImage(decorId);
        if (img) {
          ctx.drawImage(img, dx - 54, baseY - 88, 108, 96);
          return;
        }

        ctx.save();
        ctx.translate(dx, baseY);
        if (decorId === 'decor_coral') {
          ctx.shadowColor = '#FF70A6';
          ctx.shadowBlur = 12 + Math.sin(clock * 3) * 5;
          drawCoralCluster(0, 6, '#FF70A6', 1.35);
          drawCoralCluster(24, 8, '#72EFDD', 0.95);
        } else if (decorId === 'decor_shipwreck') {
          ctx.rotate(-0.08);
          ctx.fillStyle = '#8D5524';
          ctx.strokeStyle = '#3E2723';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-58, -32);
          ctx.lineTo(58, -32);
          ctx.lineTo(42, 8);
          ctx.lineTo(-44, 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Portholes
          ctx.fillStyle = '#FFE066';
          [-26, 0, 26].forEach((px) => {
            ctx.beginPath();
            ctx.arc(px, -14, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          });
          // Broken mast
          ctx.beginPath();
          ctx.moveTo(4, -32);
          ctx.lineTo(4, -84);
          ctx.stroke();
        } else if (decorId === 'decor_volcano') {
          // Cute bubbling underwater volcano!
          ctx.fillStyle = '#5C4742';
          ctx.strokeStyle = '#2D1E1B';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(-52, 8);
          ctx.lineTo(-18, -68);
          ctx.lineTo(18, -68);
          ctx.lineTo(52, 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Warm lava glow rim
          ctx.fillStyle = '#FF6B35';
          ctx.beginPath();
          ctx.ellipse(0, -68, 18, 6, 0, 0, Math.PI * 2);
          ctx.fill();
          // Rising colored bubbles
          for (let i = 0; i < 4; i++) {
            const lift = ((clock * 55 + i * 24) % 92);
            ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 224, 102, 0.72)' : 'rgba(186, 230, 253, 0.72)';
            ctx.beginPath();
            ctx.arc(Math.sin(clock * 4 + i) * 10, -74 - lift, 4 + (i % 3), 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (decorId === 'decor_pirate_flag') {
          // Pole
          ctx.strokeStyle = '#4A3728';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(0, 8);
          ctx.lineTo(0, -84);
          ctx.stroke();
          // Waving black pirate flag with cute smiling skull dot
          const wave = Math.sin(clock * 3.2) * 5;
          ctx.fillStyle = '#1E293B';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(2, -82);
          ctx.quadraticCurveTo(26, -86 + wave, 50, -78 - wave);
          ctx.lineTo(44, -52 - wave);
          ctx.quadraticCurveTo(24, -56 + wave, 2, -52);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFDF7';
          ctx.beginPath();
          ctx.arc(24, -67, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
    }

    function drawAquariumEffects(w, h, effects) {
      effects.forEach((ef) => {
        const px = ef.x * w;
        const py = ef.y * h;
        const t = ef.age / ef.duration;
        const alpha = Math.max(0, 1 - t);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (ef.kind === 'ink') {
          const rad = (24 + t * 54);
          ctx.fillStyle = 'rgba(30, 20, 48, 0.78)';
          ctx.beginPath();
          ctx.arc(px, py, rad, 0, Math.PI * 2);
          ctx.arc(px - rad * 0.55, py + 8, rad * 0.6, 0, Math.PI * 2);
          ctx.arc(px + rad * 0.55, py - 8, rad * 0.55, 0, Math.PI * 2);
          ctx.fill();
        } else if (ef.kind === 'zap') {
          ctx.strokeStyle = '#FFE66D';
          ctx.lineWidth = 4;
          for (let k = 0; k < 3; k++) {
            const ang = (k * Math.PI * 2) / 3 + clock * 4;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px + Math.cos(ang) * 28, py + Math.sin(ang) * 28 - 8);
            ctx.lineTo(px + Math.cos(ang) * 44, py + Math.sin(ang) * 44 + 8);
            ctx.stroke();
          }
        } else if (ef.kind === 'spout') {
          ctx.strokeStyle = '#BAE6FD';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px - 18, py - 58, px - 34, py - 42);
          ctx.moveTo(px, py);
          ctx.quadraticCurveTo(px + 18, py - 58, px + 34, py - 42);
          ctx.stroke();
        } else if (ef.kind === 'sparkle') {
          ctx.fillStyle = '#FEF08A';
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI) / 3 + clock * 2;
            const r = 18 + t * 34;
            ctx.beginPath();
            ctx.arc(px + Math.cos(a) * r, py + Math.sin(a) * r, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (ef.kind === 'bubbles') {
          ctx.fillStyle = 'rgba(224, 252, 255, 0.85)';
          for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.arc(px - i * 10, py - i * 9 - t * 24, 5 + (i % 3), 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (ef.kind === 'heart') {
          ctx.fillStyle = '#FF6B9D';
          ctx.font = 'bold 26px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('❤', px, py);
        }
        ctx.restore();
      });
    }

    function renderFishing(snapshot, dt) {
      if (!ctx || !canvas) return;
      clock += dt;
      const dim = resize();
      const w = dim.w;
      const h = dim.h;

      ctx.save();
      if (shakeTime > 0) {
        shakeTime = Math.max(0, shakeTime - dt);
        const mag = shakePower * (shakeTime / 0.25);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      } else {
        shakePower = 0;
      }

      const zone = Catalog.getZone(snapshot.zoneId);
      const waterY = drawZoneBackground(w, h, zone, false);
      drawBubbles(w, h, dt);

      // Draw bubbling sunken pirate chests
      snapshot.chests.forEach((c) => {
        drawChestSprite(c.x * w, c.y * h, false, c.bubblePhase);
      });

      // Draw underwater swimmers
      snapshot.swimmers.forEach((s) => {
        drawCreature(s.species, s.x * w, s.y * h, s.dir, s.phase, {
          isShadow: false,
          isGiantGlow: s.isGiantGlow,
        });
      });

      // Draw Penguin Captain Boat & Rod
      const isReeling = snapshot.state === 'reeling';
      const rodTip = drawBoatCaptain(w, h, waterY, isReeling);

      // Draw fishing line & bobber
      if (snapshot.bobber.active) {
        const bx = snapshot.bobber.x * w;
        const by = snapshot.bobber.y * h + Math.sin(snapshot.bobber.bobPhase) * (isReeling ? 7 : 3);

        // Taut / gently curved fishing line
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(rodTip.rodTipX, rodTip.rodTipY);
        const sag = isReeling ? 0 : 18;
        ctx.quadraticCurveTo((rodTip.rodTipX + bx) * 0.5, (rodTip.rodTipY + by) * 0.5 + sag, bx, by);
        ctx.stroke();

        // Ripple ring around bobber
        const ringR = 14 + Math.sin(clock * (isReeling ? 14 : 4)) * 5;
        ctx.strokeStyle = isReeling ? 'rgba(255, 230, 109, 0.9)' : 'rgba(255, 255, 255, 0.72)';
        ctx.lineWidth = isReeling ? 3.5 : 2;
        ctx.beginPath();
        ctx.ellipse(bx, by + 6, ringR * 1.5, ringR * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Classic red-and-white bobber
        ctx.fillStyle = '#EF476F';
        ctx.strokeStyle = '#3E2B22';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(bx, by, 12, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFDF7';
        ctx.beginPath();
        ctx.arc(bx, by, 12, 0, Math.PI);
        ctx.fill();
        ctx.stroke();

        // Exclamation bubble when biting!
        if (isReeling) {
          ctx.fillStyle = '#FFE066';
          ctx.strokeStyle = '#4A3728';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(bx, by - 32, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#D62828';
          ctx.font = '900 22px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', bx, by - 31);
        }
        ctx.restore();
      }

      // Draw leaping caught fish flying cleanly into the boat!
      if (snapshot.leap && snapshot.leap.active && snapshot.leap.species) {
        const t = snapshot.leap.progress;
        const lx = (snapshot.leap.fromX + (0.22 - snapshot.leap.fromX) * t) * w;
        const ly = (snapshot.leap.fromY + (0.28 - snapshot.leap.fromY) * t - Math.sin(t * Math.PI) * 0.28) * h;
        drawCreature(snapshot.leap.species, lx, ly, -1, clock * 14, { extraScale: 1.2 });
      }

      drawSplashes(w, h, dt);
      ctx.restore();
    }

    function renderAquarium(aquariumSnap, activeDecorations, dt) {
      if (!ctx || !canvas) return;
      clock += dt;
      const dim = resize();
      const w = dim.w;
      const h = dim.h;

      const zone = Catalog.getZone('reef');
      drawZoneBackground(w, h, zone, true);
      drawBubbles(w, h, dt);
      drawAquariumDecorations(w, h, activeDecorations);

      // Draw falling colorful fish-food pellets
      aquariumSnap.pellets.forEach((p) => {
        ctx.save();
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#3E2B22';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x * w, p.y * h, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Draw all swimming owned marine friends
      aquariumSnap.actors.forEach((a) => {
        drawCreature(a.species, a.x * w, a.y * h, a.dir, a.phase, {
          pokeTimer: a.pokeTimer,
          pokeType: a.pokeType,
          extraScale: 1.05,
        });
      });

      drawAquariumEffects(w, h, aquariumSnap.effects);
      drawSplashes(w, h, dt);
    }

    return {
      resize,
      triggerShake,
      addSplash,
      renderFishing,
      renderAquarium,
      hasArt: art.hasArt,
    };
  }

  const api = { createRenderer, createArtLoader };

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.FishRenderer = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
