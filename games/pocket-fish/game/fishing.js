(function (root) {
  'use strict';

  const Catalog =
    root.FishCatalog ||
    (typeof require === 'function' ? require('./catalog.js') : null);

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  /**
   * Zero-frustration Fishing Session Engine.
   * Coordinates live swimmers, golden giant shadows, bubbling sunken chests,
   * tap-anywhere casting, bite attraction, and guaranteed pull-tap landing (NEVER snaps/escapes).
   */
  function createFishingSession(options) {
    const opts = options || {};
    const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;

    let zoneId = opts.zoneId || 'reef';
    let levelConfig = opts.level || null;
    let state = 'idle'; // 'idle' | 'casting' | 'waiting' | 'reeling' | 'caught' | 'chest_lock'
    let nextEntityId = 1;
    let swimmers = [];
    let chests = [];
    let guaranteedGiantPending = false;

    const bobber = {
      active: false,
      x: 0.5,
      y: 0.55,
      startX: 0.24,
      startY: 0.24,
      targetX: 0.5,
      targetY: 0.55,
      castProgress: 0,
      splashTimer: 0,
      bobPhase: 0,
    };

    const reel = {
      active: false,
      kind: null, // 'fish' | 'chest'
      entityId: null,
      species: null,
      taps: 0,
      tapsRequired: 4,
      strugglePulse: 0,
      lastTapTime: 0,
    };

    const leap = {
      active: false,
      kind: null,
      species: null,
      progress: 0,
      fromX: 0.5,
      fromY: 0.55,
    };

    function randomBetween(a, b) {
      return a + rng() * (b - a);
    }

    function pickSpeciesForZone(zId, preferGiant, preferMission) {
      const pool = Catalog.getSpeciesByZone(zId);
      if (!pool.length) return Catalog.SPECIES[0];

      if (preferGiant) {
        const giants = pool.filter((s) => s.isGiant || s.rarity === 'legendary' || s.rarity === 'rare');
        if (giants.length) {
          return giants[Math.floor(rng() * giants.length)];
        }
      }

      if (preferMission) {
        const matched = pool.filter((s) => {
          if (preferMission.targetSpeciesId) return s.id === preferMission.targetSpeciesId;
          if (preferMission.targetColor && preferMission.targetSize) {
            return s.color === preferMission.targetColor && s.size === preferMission.targetSize;
          }
          if (preferMission.targetColor) return s.color === preferMission.targetColor;
          if (preferMission.targetSize) return s.size === preferMission.targetSize;
          return true;
        });
        if (matched.length) {
          return matched[Math.floor(rng() * matched.length)];
        }
      }

      // Weighted: common 60%, rare 28%, legendary 12%
      const roll = rng();
      const commons = pool.filter((s) => s.rarity === 'common');
      const rares = pool.filter((s) => s.rarity === 'rare');
      const legends = pool.filter((s) => s.rarity === 'legendary');

      let bucket = pool;
      if (roll < 0.56 && commons.length) bucket = commons;
      else if (roll < 0.86 && rares.length) bucket = rares;
      else if (legends.length) bucket = legends;

      return bucket[Math.floor(rng() * bucket.length)];
    }

    function spawnSwimmer(optsSwimmer) {
      const o = optsSwimmer || {};
      const species = o.species || pickSpeciesForZone(zoneId, Boolean(o.forceGiant), o.mission);
      const fromLeft = o.fromLeft !== undefined ? o.fromLeft : rng() > 0.5;
      const startX = o.x !== undefined ? o.x : fromLeft ? randomBetween(0.06, 0.35) : randomBetween(0.65, 0.94);
      const minY = species.isGiant ? 0.58 : 0.44;
      const maxY = species.isGiant ? 0.84 : 0.82;
      const startY = o.y !== undefined ? o.y : randomBetween(minY, maxY);
      const baseSpeed = species.isGiant ? randomBetween(0.036, 0.055) : randomBetween(0.052, 0.092);

      const actor = {
        id: nextEntityId++,
        species,
        x: startX,
        y: startY,
        baseY: startY,
        dir: fromLeft ? 1 : -1,
        speed: baseSpeed,
        phase: randomBetween(0, Math.PI * 2),
        isGiantGlow: Boolean(species.isGiant || o.forceGiant || o.isBoss),
        isBoss: Boolean(o.isBoss),
        overrideTaps: o.overrideTaps ? clamp(o.overrideTaps, 3, 10) : null,
        state: 'swim', // 'swim' | 'approach' | 'hooked'
      };
      swimmers.push(actor);
      return actor;
    }

    function spawnChest(xPos) {
      const cx = xPos !== undefined ? xPos : randomBetween(0.22, 0.84);
      const chest = {
        id: nextEntityId++,
        x: cx,
        y: randomBetween(0.84, 0.89),
        bubblePhase: randomBetween(0, Math.PI * 2),
        hooked: false,
      };
      chests.push(chest);
      return chest;
    }

    function populateZone(newZoneId, activeMission, level) {
      zoneId = Catalog.getZone(newZoneId).id;
      if (level !== undefined) {
        levelConfig = level;
      }
      swimmers = [];
      chests = [];

      // Boss level guarantees its iconic Golden Boss creature!
      if (levelConfig && levelConfig.isBoss && levelConfig.bossSpeciesId) {
        const bossSp = Catalog.getSpecies(levelConfig.bossSpeciesId);
        if (bossSp) {
          spawnSwimmer({
            species: bossSp,
            forceGiant: true,
            isBoss: true,
            overrideTaps: levelConfig.bossTaps || 8,
            x: randomBetween(0.45, 0.72),
          });
        }
      } else if (levelConfig && levelConfig.featuredSpeciesId) {
        const featSp = Catalog.getSpecies(levelConfig.featuredSpeciesId);
        if (featSp) {
          spawnSwimmer({ species: featSp, x: randomBetween(0.32, 0.68) });
        }
      }

      // Ensure at least 2 mission-helpful fish, 1 giant shadow, and colorful variety (total 8)
      if (activeMission) {
        spawnSwimmer({ mission: activeMission, x: randomBetween(0.2, 0.45) });
        spawnSwimmer({ mission: activeMission, x: randomBetween(0.55, 0.82) });
      }
      if (!swimmers.some((s) => s.isGiantGlow)) {
        spawnSwimmer({ forceGiant: true, x: randomBetween(0.35, 0.72) });
      }
      while (swimmers.length < 8) {
        spawnSwimmer({ x: randomBetween(0.1, 0.9) });
      }

      // Spawn 1 (or 2 on double-chest/boss levels) bubbling pirate treasure chests on the seabed
      const chestCount = levelConfig && levelConfig.extraChests ? levelConfig.extraChests : 1;
      for (let i = 0; i < chestCount; i++) {
        const slotX = chestCount === 2 ? (i === 0 ? randomBetween(0.26, 0.44) : randomBetween(0.62, 0.82)) : randomBetween(0.32, 0.78);
        spawnChest(slotX);
      }
    }

    function setZone(newZoneId, activeMission, level) {
      resetToIdle();
      populateZone(newZoneId, activeMission, level !== undefined ? level : null);
    }

    function setLevel(level, activeMission) {
      const lv = level || Catalog.getLevel(1);
      resetToIdle();
      populateZone(lv.zoneId, activeMission, lv);
    }

    function triggerGuaranteedGiant() {
      guaranteedGiantPending = true;
      // Immediately swim in a gleaming giant fish!
      const alreadyGiant = swimmers.find((s) => s.isGiantGlow && s.state === 'swim');
      if (!alreadyGiant) {
        spawnSwimmer({ forceGiant: true, x: 0.14, fromLeft: true });
      }
    }

    function resetToIdle() {
      state = 'idle';
      bobber.active = false;
      bobber.castProgress = 0;
      reel.active = false;
      reel.kind = null;
      reel.entityId = null;
      reel.species = null;
      reel.taps = 0;
      leap.active = false;
      swimmers.forEach((s) => {
        if (s.state !== 'swim') s.state = 'swim';
      });
      chests.forEach((c) => {
        c.hooked = false;
      });
    }

    /**
     * Cast bobber to any tapped point on water (normX in 0.08..0.94, normY in 0.38..0.88).
     */
    function castTo(normX, normY) {
      if (state === 'reeling' || state === 'chest_lock') {
        return { ok: false, reason: 'busy' };
      }
      if (state === 'caught') {
        resetToIdle();
      }

      const rawX = Number(normX);
      const rawY = Number(normY);
      const tx = clamp(Number.isFinite(rawX) ? rawX : 0.5, 0.1, 0.92);
      const ty = clamp(Number.isFinite(rawY) ? rawY : 0.56, 0.4, 0.88);

      bobber.active = true;
      bobber.startX = 0.25;
      bobber.startY = 0.24;
      bobber.targetX = tx;
      bobber.targetY = ty;
      bobber.x = bobber.startX;
      bobber.y = bobber.startY;
      bobber.castProgress = 0;
      bobber.splashTimer = 0;

      // Clear previous approach targets
      swimmers.forEach((s) => {
        if (s.state === 'approach') s.state = 'swim';
      });
      chests.forEach((c) => {
        c.hooked = false;
      });

      state = 'casting';
      return { ok: true, x: tx, y: ty };
    }

    function chooseTargetForBobber() {
      // Check if user tapped right on a bubbling treasure chest
      let nearestChest = null;
      let bestChestDist = 0.14;
      for (let i = 0; i < chests.length; i++) {
        const c = chests[i];
        const d = Math.hypot(c.x - bobber.targetX, c.y - bobber.targetY);
        if (d < bestChestDist) {
          bestChestDist = d;
          nearestChest = c;
        }
      }
      if (nearestChest) {
        return { kind: 'chest', entity: nearestChest };
      }

      // If guaranteed giant pending from chest, prefer a giant swimmer!
      if (guaranteedGiantPending) {
        const giant = swimmers.find((s) => s.isGiantGlow && s.state === 'swim');
        if (giant) {
          guaranteedGiantPending = false;
          return { kind: 'fish', entity: giant };
        }
      }

      // Otherwise pick the nearest swimming fish to where the kid tapped
      let best = null;
      let bestDist = Infinity;
      for (let i = 0; i < swimmers.length; i++) {
        const s = swimmers[i];
        const d = Math.hypot(s.x - bobber.targetX, s.y - bobber.targetY);
        if (d < bestDist) {
          bestDist = d;
          best = s;
        }
      }
      if (!best) {
        best = spawnSwimmer({ x: bobber.targetX, y: bobber.targetY });
      }
      return { kind: 'fish', entity: best };
    }

    function beginReeling(target) {
      state = 'reeling';
      reel.active = true;
      reel.kind = target.kind;
      reel.entityId = target.entity.id;
      reel.taps = 0;
      reel.strugglePulse = 1;

      if (target.kind === 'chest') {
        target.entity.hooked = true;
        reel.species = null;
        reel.tapsRequired = 4;
      } else {
        target.entity.state = 'hooked';
        reel.species = target.entity.species;
        reel.tapsRequired = target.entity.overrideTaps || clamp(target.entity.species.tapsRequired || 4, 3, 8);
      }
      return {
        event: 'bite',
        kind: reel.kind,
        species: reel.species,
        tapsRequired: reel.tapsRequired,
      };
    }

    /**
     * Kids mash the giant PULL button! Never snaps line, never loses the fish.
     */
    function pullTap() {
      if (state !== 'reeling' || !reel.active) {
        return { ok: false };
      }
      reel.taps += 1;
      reel.strugglePulse = 1.0;

      // Visually pull bobber & hooked entity slightly closer toward the boat
      const frac = clamp(reel.taps / reel.tapsRequired, 0, 1);
      bobber.x = bobber.x + (0.28 - bobber.x) * 0.16;
      bobber.y = bobber.y + (0.36 - bobber.y) * 0.14;

      if (reel.taps < reel.tapsRequired) {
        return {
          ok: true,
          landed: false,
          taps: reel.taps,
          tapsRequired: reel.tapsRequired,
          progress: frac,
          kind: reel.kind,
          species: reel.species,
        };
      }

      // Landed!
      const landedKind = reel.kind;
      const landedSpecies = reel.species;
      const landedId = reel.entityId;
      const fromX = bobber.x;
      const fromY = bobber.y;

      reel.active = false;
      bobber.active = false;

      if (landedKind === 'chest') {
        chests = chests.filter((c) => c.id !== landedId);
        state = 'chest_lock';
        // Schedule replacement chest right away on another spot
        spawnChest(randomBetween(0.28, 0.84));
        return {
          ok: true,
          landed: true,
          kind: 'chest',
          fromX,
          fromY,
        };
      }

      swimmers = swimmers.filter((s) => s.id !== landedId);
      state = 'caught';
      leap.active = true;
      leap.kind = 'fish';
      leap.species = landedSpecies;
      leap.progress = 0;
      leap.fromX = fromX;
      leap.fromY = fromY;

      return {
        ok: true,
        landed: true,
        kind: 'fish',
        species: landedSpecies,
        fromX,
        fromY,
      };
    }

    function finishCatchAndContinue(activeMission) {
      resetToIdle();
      // Keep Boss creature represented on Boss levels
      if (levelConfig && levelConfig.isBoss && levelConfig.bossSpeciesId && !swimmers.some((s) => s.isBoss)) {
        const bossSp = Catalog.getSpecies(levelConfig.bossSpeciesId);
        if (bossSp) {
          spawnSwimmer({
            species: bossSp,
            forceGiant: true,
            isBoss: true,
            overrideTaps: levelConfig.bossTaps || 8,
            fromLeft: rng() > 0.5,
          });
        }
      }
      // Replenish swimmers so water is always lively
      while (swimmers.length < 8) {
        const wantMission = activeMission && swimmers.length === 7;
        const wantGiant = guaranteedGiantPending || (!swimmers.some((s) => s.isGiantGlow) && rng() < 0.35);
        spawnSwimmer({
          forceGiant: wantGiant,
          mission: wantMission ? activeMission : null,
          fromLeft: rng() > 0.5,
        });
      }
      const targetChests = levelConfig && levelConfig.extraChests ? levelConfig.extraChests : 1;
      while (chests.length < targetChests) {
        spawnChest();
      }
    }

    function update(dt, activeMission) {
      const step = clamp(Number(dt) || 0.016, 0.001, 0.08);
      const events = [];

      // Advance swimmers
      for (let i = 0; i < swimmers.length; i++) {
        const s = swimmers[i];
        s.phase += step * (s.state === 'hooked' ? 14 : 4.2);

        if (s.state === 'swim') {
          s.x += s.dir * s.speed * step;
          s.y = s.baseY + Math.sin(s.phase * 0.7) * 0.016;
          if (s.x > 0.94) {
            s.x = 0.94;
            s.dir = -1;
          } else if (s.x < 0.06) {
            s.x = 0.06;
            s.dir = 1;
          }
        } else if (s.state === 'approach') {
          const dx = bobber.x - s.x;
          const dy = bobber.y - s.y;
          const dist = Math.hypot(dx, dy);
          s.dir = dx >= 0 ? 1 : -1;
          if (dist < 0.045) {
            events.push(beginReeling({ kind: 'fish', entity: s }));
          } else {
            const chaseSpeed = 0.34;
            s.x += (dx / dist) * chaseSpeed * step;
            s.y += (dy / dist) * chaseSpeed * step;
          }
        } else if (s.state === 'hooked') {
          s.x = bobber.x + Math.sin(s.phase * 2.1) * 0.018;
          s.y = bobber.y + 0.03 + Math.cos(s.phase * 1.7) * 0.01;
          s.dir = Math.sin(s.phase) >= 0 ? 1 : -1;
        }
      }

      // Advance chests
      for (let i = 0; i < chests.length; i++) {
        chests[i].bubblePhase += step * 2.4;
      }

      // Advance casting arc
      if (state === 'casting' && bobber.active) {
        bobber.castProgress += step * 2.9;
        if (bobber.castProgress >= 1) {
          bobber.castProgress = 1;
          bobber.x = bobber.targetX;
          bobber.y = bobber.targetY;
          bobber.splashTimer = 0.55;
          state = 'waiting';
          events.push({ event: 'splash', x: bobber.x, y: bobber.y });

          const chosen = chooseTargetForBobber();
          if (chosen.kind === 'chest') {
            events.push(beginReeling(chosen));
          } else {
            chosen.entity.state = 'approach';
          }
        } else {
          const t = bobber.castProgress;
          bobber.x = bobber.startX + (bobber.targetX - bobber.startX) * t;
          const arc = Math.sin(t * Math.PI) * 0.16;
          bobber.y = bobber.startY + (bobber.targetY - bobber.startY) * t - arc;
        }
      }

      if (bobber.active) {
        bobber.bobPhase += step * (state === 'reeling' ? 14 : 4);
        if (bobber.splashTimer > 0) bobber.splashTimer = Math.max(0, bobber.splashTimer - step);
      }

      if (reel.strugglePulse > 0) {
        reel.strugglePulse = Math.max(0, reel.strugglePulse - step * 3.2);
      }

      if (leap.active) {
        leap.progress = Math.min(1, leap.progress + step * 1.85);
        if (leap.progress >= 1) {
          leap.active = false;
        }
      }

      // Keep active mission creature represented in water
      if (activeMission && state === 'idle' && swimmers.length < 8) {
        spawnSwimmer({ mission: activeMission });
      }

      return events;
    }

    function getSnapshot() {
      return {
        zoneId,
        state,
        swimmers,
        chests,
        bobber,
        reel,
        leap,
        guaranteedGiantPending,
      };
    }

    populateZone(zoneId, opts.mission || null, levelConfig);

    return {
      setZone,
      setLevel,
      castTo,
      pullTap,
      update,
      resetToIdle,
      finishCatchAndContinue,
      triggerGuaranteedGiant,
      getSnapshot,
    };
  }

  /**
   * Living Aquarium Simulation.
   * All unlocked species swim freely; supports dropping food pellets (swarming + chomping + hearts)
   * and poking any creature for its bespoke comical reaction.
   */
  function createAquariumWorld(options) {
    const opts = options || {};
    const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;

    let actors = [];
    let pellets = [];
    let effects = []; // ink clouds, hearts, lightning bolts, bubbles, water spouts
    let nextId = 1;

    function rand(a, b) {
      return a + rng() * (b - a);
    }

    function syncFromProfile(profile) {
      const caughtMap = (profile && profile.caughtSpecies) || {};
      const ownedIds = Object.keys(caughtMap).filter((id) => Boolean(Catalog.getSpecies(id)));

      const existingMap = {};
      actors.forEach((a) => {
        existingMap[a.species.id] = a;
      });

      const nextActors = [];
      ownedIds.forEach((id) => {
        if (existingMap[id]) {
          nextActors.push(existingMap[id]);
        } else {
          const sp = Catalog.getSpecies(id);
          nextActors.push({
            id: nextId++,
            species: sp,
            x: rand(0.14, 0.86),
            y: rand(0.24, 0.76),
            vx: (rng() > 0.5 ? 1 : -1) * rand(0.04, 0.08),
            vy: rand(-0.015, 0.015),
            dir: rng() > 0.5 ? 1 : -1,
            phase: rand(0, Math.PI * 2),
            pokeTimer: 0,
            pokeType: null,
            happyTimer: 0,
            targetPelletId: null,
          });
        }
      });
      actors = nextActors;
      return actors.length;
    }

    function dropFood(normX, normY) {
      const cx = clamp(Number(normX) || 0.5, 0.12, 0.88);
      const cy = clamp(Number(normY) || 0.24, 0.16, 0.55);
      const colors = ['#FF7A2F', '#FFD93D', '#7BC96F', '#FF6B9D', '#38BDF8'];
      const added = [];
      for (let i = 0; i < 5; i++) {
        const p = {
          id: nextId++,
          x: clamp(cx + rand(-0.06, 0.06), 0.08, 0.92),
          y: clamp(cy + rand(-0.02, 0.03), 0.14, 0.82),
          vy: rand(0.035, 0.058),
          color: colors[i % colors.length],
          eaten: false,
        };
        pellets.push(p);
        added.push(p);
      }
      // Cap total pellets to keep frame rate silky
      if (pellets.length > 24) {
        pellets = pellets.slice(pellets.length - 24);
      }
      return added;
    }

    function addEffect(kind, x, y, extra) {
      effects.push(
        Object.assign(
          {
            id: nextId++,
            kind,
            x,
            y,
            age: 0,
            duration: kind === 'ink' ? 2.4 : kind === 'heart' ? 1.5 : 1.4,
          },
          extra || {}
        )
      );
    }

    function pokeAt(normX, normY) {
      const tx = clamp(Number(normX) || 0.5, 0, 1);
      const ty = clamp(Number(normY) || 0.5, 0, 1);

      let hit = null;
      let bestDist = Infinity;
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        const hitRadius = 0.075 * clamp(a.species.scale || 1, 0.78, 1.55);
        const d = Math.hypot(a.x - tx, a.y - ty);
        if (d <= hitRadius && d < bestDist) {
          bestDist = d;
          hit = a;
        }
      }
      if (!hit) return null;

      hit.pokeTimer = 2.4;
      hit.pokeType = hit.species.pokeType;
      hit.happyTimer = 1.6;

      // Trigger bespoke comical reaction effects!
      const pt = hit.species.pokeType;
      if (pt === 'ink') {
        addEffect('ink', hit.x, hit.y, { radius: 0.09 });
        // Octopus darts away after squirting ink!
        hit.vx = -hit.dir * 0.24;
        hit.dir = hit.vx >= 0 ? 1 : -1;
      } else if (pt === 'zap') {
        addEffect('zap', hit.x, hit.y);
      } else if (pt === 'spout' || pt === 'breach') {
        addEffect('spout', hit.x, hit.y - 0.05);
      } else if (pt === 'honk') {
        addEffect('bubbles', hit.x - hit.dir * 0.08, hit.y);
      } else if (pt === 'bulb' || pt === 'glow' || pt === 'sparkle') {
        addEffect('sparkle', hit.x, hit.y);
      } else {
        addEffect('heart', hit.x, hit.y - 0.05);
      }

      return {
        actor: hit,
        species: hit.species,
        pokeType: pt,
      };
    }

    function update(dt) {
      const step = clamp(Number(dt) || 0.016, 0.001, 0.08);
      const events = [];

      // Update food pellets
      for (let i = pellets.length - 1; i >= 0; i--) {
        const p = pellets[i];
        p.y += p.vy * step;
        p.x += Math.sin(p.y * 22 + p.id) * 0.008 * step;
        if (p.y > 0.87 || p.eaten) {
          pellets.splice(i, 1);
        }
      }

      // Update swimming actors
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        a.phase += step * (a.pokeTimer > 0 ? 11 : 4.2);
        if (a.pokeTimer > 0) {
          a.pokeTimer = Math.max(0, a.pokeTimer - step);
          if (a.pokeTimer === 0) a.pokeType = null;
        }
        if (a.happyTimer > 0) {
          a.happyTimer = Math.max(0, a.happyTimer - step);
        }

        // Seek nearest uneaten pellet!
        let targetPellet = null;
        if (pellets.length > 0) {
          let bestDist = 0.65;
          for (let j = 0; j < pellets.length; j++) {
            const p = pellets[j];
            if (p.eaten) continue;
            const d = Math.hypot(p.x - a.x, p.y - a.y);
            if (d < bestDist) {
              bestDist = d;
              targetPellet = p;
            }
          }
        }

        if (targetPellet) {
          const dx = targetPellet.x - a.x;
          const dy = targetPellet.y - a.y;
          const dist = Math.hypot(dx, dy);
          a.dir = dx >= 0 ? 1 : -1;
          if (dist < 0.042) {
            targetPellet.eaten = true;
            a.happyTimer = 1.6;
            addEffect('heart', a.x, a.y - 0.05);
            events.push({ event: 'chomp', species: a.species, x: a.x, y: a.y });
          } else {
            const rushSpeed = 0.22;
            a.x += (dx / dist) * rushSpeed * step;
            a.y += (dy / dist) * rushSpeed * step;
          }
        } else {
          // Gentle relaxing swim
          const speedBoost = a.pokeType === 'zoom' && a.pokeTimer > 0 ? 2.4 : 1.0;
          a.vx += (a.dir * 0.055 * speedBoost - a.vx) * Math.min(1, step * 2.2);
          a.x += a.vx * step;
          a.y += Math.sin(a.phase * 0.65) * 0.018 * step + a.vy * step;
          if (a.x > 0.9) {
            a.x = 0.9;
            a.dir = -1;
            a.vx = -Math.abs(a.vx);
          } else if (a.x < 0.1) {
            a.x = 0.1;
            a.dir = 1;
            a.vx = Math.abs(a.vx);
          }
          if (a.y < 0.2) {
            a.y = 0.2;
            a.vy = Math.abs(a.vy);
          } else if (a.y > 0.78) {
            a.y = 0.78;
            a.vy = -Math.abs(a.vy);
          }
        }
      }

      // Update visual effects
      for (let i = effects.length - 1; i >= 0; i--) {
        const ef = effects[i];
        ef.age += step;
        if (ef.kind === 'heart' || ef.kind === 'bubbles') {
          ef.y -= step * 0.06;
        }
        if (ef.age >= ef.duration) {
          effects.splice(i, 1);
        }
      }

      return events;
    }

    function getSnapshot() {
      return { actors, pellets, effects };
    }

    return {
      syncFromProfile,
      dropFood,
      pokeAt,
      update,
      getSnapshot,
    };
  }

  const api = {
    createFishingSession,
    createAquariumWorld,
  };

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.FishEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
