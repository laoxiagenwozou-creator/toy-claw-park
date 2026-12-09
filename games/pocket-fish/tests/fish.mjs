import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const GAME_DIR = path.join(ROOT, 'game');
const require = createRequire(import.meta.url);

const Catalog = require(path.join(GAME_DIR, 'catalog.js'));
const Profile = require(path.join(GAME_DIR, 'profile.js'));
const Mission = require(path.join(GAME_DIR, 'mission.js'));
const Engine = require(path.join(GAME_DIR, 'fishing.js'));
const Audio = require(path.join(GAME_DIR, 'audio.js'));
const Renderer = require(path.join(GAME_DIR, 'renderer.js'));
const GameMod = require(path.join(GAME_DIR, 'game.js'));

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error(`        ${err && err.stack ? err.stack : err}`);
  }
}

function makeMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

function makeRng(seed = 42) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

console.log('Running Pocket Fish v2.1 (16-Level Ocean Adventure & Living Aquarium) test suite...\n');

// 1. Catalog integrity: 4 zones, 18 species, 4 decorations, 16 levels
await test('Catalog has 4 zones, 18 species (>=15), 4 decorations, and 16 progressive levels', () => {
  assert.equal(Catalog.ZONES.length, 4);
  assert.deepEqual(
    Catalog.ZONES.map((z) => z.id),
    ['reef', 'pirate', 'arctic', 'abyss']
  );
  assert.ok(Catalog.SPECIES.length >= 15, `expected >= 15 species, got ${Catalog.SPECIES.length}`);
  assert.equal(Catalog.DECORATIONS.length, 4);
  assert.equal(Catalog.LEVELS.length, 16);

  const ids = new Set();
  for (const sp of Catalog.SPECIES) {
    assert.ok(!ids.has(sp.id), `duplicate species id ${sp.id}`);
    ids.add(sp.id);
    assert.ok(Catalog.ZONE_MAP[sp.zoneId], `invalid zoneId ${sp.zoneId}`);
    assert.ok(Catalog.COLORS[sp.color], `invalid color ${sp.color}`);
    assert.ok(sp.tapsRequired >= 3 && sp.tapsRequired <= 8, `taps out of range for ${sp.id}`);
    assert.ok(sp.pearls > 0);
    assert.ok(sp.voiceKey && sp.pokeVoiceKey);
  }

  for (let i = 0; i < 16; i++) {
    const lv = Catalog.LEVELS[i];
    assert.equal(lv.id, i + 1);
    assert.ok(Catalog.ZONE_MAP[lv.zoneId], `invalid level zone ${lv.zoneId}`);
    assert.ok(lv.targetScore >= 30 && lv.targetScore <= 160);
    assert.ok(lv.bonusPearls > 0);
    if (lv.isBoss) {
      assert.ok(Catalog.SPECIES_MAP[lv.bossSpeciesId], `invalid bossSpeciesId on L${lv.id}`);
      assert.equal(lv.bossTaps, 8);
    }
  }
  assert.deepEqual(
    Catalog.LEVELS.filter((l) => l.isBoss).map((l) => l.id),
    [4, 8, 12, 16]
  );
  assert.equal(Catalog.getLevel(16).isGrandFinale, true);
});

// 2. Zero-frustration fishing state machine & castTo(0, 0) boundary fix
await test('Fishing session castTo(0, 0) clamps cleanly without falsy fallback and guarantees catch', () => {
  const rng = makeRng(101);
  const session = Engine.createFishingSession({ zoneId: 'pirate', rng });

  // Regression test for Bug #2: castTo(0, 0) must clamp to (0.1, 0.4), NOT fallback to (0.5, 0.56)
  const zeroRes = session.castTo(0, 0);
  assert.equal(zeroRes.ok, true);
  assert.equal(zeroRes.x, 0.1);
  assert.equal(zeroRes.y, 0.4);

  // Advance simulation until bobber splashes and fish bites
  let biteEvent = null;
  for (let i = 0; i < 240; i++) {
    const evs = session.update(0.05, null);
    const b = evs.find((e) => e.event === 'bite');
    if (b) {
      biteEvent = b;
      break;
    }
  }
  assert.ok(biteEvent, 'expected fish or chest bite');
  assert.equal(session.getSnapshot().state, 'reeling');

  // Even after waiting without tapping, fish NEVER escapes or snaps!
  for (let i = 0; i < 120; i++) {
    session.update(0.05, null);
  }
  assert.equal(session.getSnapshot().state, 'reeling', 'line must never snap or lose fish');

  // Pull taps until landed
  let landed = null;
  for (let t = 0; t < 12; t++) {
    const r = session.pullTap();
    assert.equal(r.ok, true);
    if (r.landed) {
      landed = r;
      break;
    }
  }
  assert.ok(landed && landed.landed, 'pull taps must always land the catch');
});

// 3. Boss level spawns guaranteed Golden Boss creature with 8 pull taps
await test('Boss level L4 spawns golden Great White Shark boss with 8 pull taps', () => {
  const rng = makeRng(19);
  const lv4 = Catalog.getLevel(4);
  const session = Engine.createFishingSession({ zoneId: lv4.zoneId, level: lv4, rng });
  const boss = session.getSnapshot().swimmers.find((s) => s.isBoss);
  assert.ok(boss, 'Boss level must spawn its boss swimmer immediately');
  assert.equal(boss.species.id, 'great_white');
  assert.equal(boss.isGiantGlow, true);
  assert.equal(boss.overrideTaps, 8);
});

// 4. Pirate Chest hook & guaranteed giant spawn
await test('Tapping sunken treasure chest hooks chest and triggers chest_lock state', () => {
  const rng = makeRng(7);
  const session = Engine.createFishingSession({ zoneId: 'reef', rng });
  const chest = session.getSnapshot().chests[0];
  assert.ok(chest, 'zone should spawn a bubbling sunken chest');

  session.castTo(chest.x, chest.y);
  for (let i = 0; i < 60; i++) {
    session.update(0.05, null);
    if (session.getSnapshot().state === 'reeling') break;
  }
  assert.equal(session.getSnapshot().state, 'reeling');
  assert.equal(session.getSnapshot().reel.kind, 'chest');

  let landed = null;
  for (let t = 0; t < 6; t++) {
    const r = session.pullTap();
    if (r.landed) {
      landed = r;
      break;
    }
  }
  assert.equal(landed.kind, 'chest');
  assert.equal(session.getSnapshot().state, 'chest_lock');

  session.triggerGuaranteedGiant();
  assert.equal(session.getSnapshot().guaranteedGiantPending, true);
});

// 5. Captain Mission, Level Scoring (+20/+10/+25), Star Rating & Next-Level/Zone Unlock
await test('Level scoring, 1-3 star rating, Boss zone unlock, and L16 Grand Finale trophy work end-to-end', () => {
  assert.equal(Mission.scoreCatch(true, 'l1'), 20);
  assert.equal(Mission.scoreCatch(false, 'l1'), 10);
  assert.equal(Mission.scoreCatch(false, 'off'), 20);
  assert.equal(Mission.scoreChestUnlock(), 25);

  const lv1 = Catalog.getLevel(1); // target 30
  assert.equal(Mission.checkLevelProgress(lv1, 20, 0).cleared, false);
  assert.equal(Mission.checkLevelProgress(lv1, 30, 0).stars, 3);
  assert.equal(Mission.checkLevelProgress(lv1, 30, 1).stars, 2);
  assert.equal(Mission.checkLevelProgress(lv1, 30, 3).stars, 1);

  const profile = Profile.createDefaultProfile();
  assert.equal(Profile.isLevelUnlocked(profile, 1), true);
  assert.equal(Profile.isLevelUnlocked(profile, 2), false);

  // Clear L1 -> unlocks L2
  const r1 = Profile.recordLevelPass(profile, 1, 40, 3);
  assert.equal(r1.ok, true);
  assert.equal(r1.unlockedNextLevelId, 2);
  assert.equal(Profile.isLevelUnlocked(profile, 2), true);
  assert.equal(profile.levelProgress['1'].stars, 3);

  // Clear Boss L4 -> unlocks L5 AND Pirate Bay zone
  const r4 = Profile.recordLevelPass(profile, 4, 90, 3);
  assert.equal(r4.unlockedNextLevelId, 5);
  assert.equal(r4.unlockedZoneId, 'pirate');
  assert.ok(profile.unlockedZones.includes('pirate'));
  assert.equal(Profile.isLevelUnlocked(profile, 5), true);

  // Clear Grand Finale L16 -> awards Ocean Explorer Trophy
  const r16 = Profile.recordLevelPass(profile, 16, 175, 3);
  assert.equal(r16.isGrandFinale, true);
  assert.equal(profile.explorerTrophy, true);
});

// 6. Pirate Chest Shell Lock math puzzles (off / l1 / l2)
await test('Pirate Chest Shell Lock validates L1 counting (1-5) and L2 addition (<=5)', () => {
  const rng = makeRng(55);

  const pOff = Mission.generateChestPuzzle('off', rng);
  assert.equal(pOff.kind, 'instant');
  assert.equal(Mission.checkChestAnswer(pOff, 0).correct, true);

  for (let i = 0; i < 20; i++) {
    const p1 = Mission.generateChestPuzzle('l1', rng);
    assert.equal(p1.kind, 'count');
    assert.ok(p1.answer >= 1 && p1.answer <= 5);
    assert.equal(p1.choices.length, 3);
    assert.ok(p1.choices.includes(p1.answer));

    const wrong = p1.choices.find((c) => c !== p1.answer);
    const badRes = Mission.checkChestAnswer(p1, wrong);
    assert.equal(badRes.correct, false);

    const goodRes = Mission.checkChestAnswer(p1, p1.answer);
    assert.equal(goodRes.correct, true);
    assert.equal(goodRes.guaranteeGiant, true);
  }

  for (let i = 0; i < 20; i++) {
    const p2 = Mission.generateChestPuzzle('l2', rng);
    assert.equal(p2.kind, 'addition');
    assert.equal(p2.groups[0] + p2.groups[1], p2.answer);
    assert.ok(p2.answer >= 2 && p2.answer <= 5);
  }
});

// 7. Living Aquarium feeding & bespoke poke reactions
await test('Aquarium syncs caught species, drops food for chomping, and triggers poke reactions', () => {
  const rng = makeRng(99);
  const profile = Profile.createDefaultProfile();
  Profile.recordCatch(profile, 'pufferfish', 0);
  Profile.recordCatch(profile, 'octopus', 0);
  Profile.recordCatch(profile, 'electric_eel', 0);

  const aq = Engine.createAquariumWorld({ rng });
  assert.equal(aq.syncFromProfile(profile), 3);

  const pufferActor = aq.getSnapshot().actors.find((a) => a.species.id === 'pufferfish');
  const pokePuffer = aq.pokeAt(pufferActor.x, pufferActor.y);
  assert.equal(pokePuffer.pokeType, 'inflate');

  const octoActor = aq.getSnapshot().actors.find((a) => a.species.id === 'octopus');
  const pokeOcto = aq.pokeAt(octoActor.x, octoActor.y);
  assert.equal(pokeOcto.pokeType, 'ink');
  assert.ok(aq.getSnapshot().effects.some((e) => e.kind === 'ink'));

  aq.dropFood(pufferActor.x, pufferActor.y);
  let chomped = false;
  for (let i = 0; i < 80; i++) {
    if (aq.update(0.05).some((e) => e.event === 'chomp')) {
      chomped = true;
      break;
    }
  }
  assert.equal(chomped, true);
});

// 8. Backward-compatible v1 -> v2 profile migration, unlockAllLevels & rollback
await test('Profile migrates legacy v1 pocket-fish-v2 saves losslessly and supports unlockAllLevels', () => {
  const store = makeMemoryStorage();
  const legacyV1 = {
    schemaVersion: 1,
    mode: 'l2',
    activeZone: 'pirate',
    pearls: 42,
    totalCaught: 9,
    unlockedZones: ['reef', 'pirate'],
    caughtSpecies: {
      clownfish: { count: 3, firstCaughtAt: '2026-12-09T10:00:00.000Z' },
      octopus: { count: 2, firstCaughtAt: '2026-12-09T10:05:00.000Z' },
    },
    unlockedDecorations: ['decor_coral'],
    activeDecorations: ['decor_coral'],
    bgmEnabled: true,
    voiceEnabled: true,
    daily: { date: Profile.getTodayString(), caughtCount: 5, missionsCompleted: 2, chestsOpened: 1, wordsHeard: ['Clownfish'] },
  };
  store.setItem('pocket-fish-v2', JSON.stringify(legacyV1));

  const migrated = Profile.loadProfile(store);
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.pearls, 42);
  assert.equal(migrated.caughtSpecies.octopus.count, 2);
  assert.deepEqual(migrated.activeDecorations, ['decor_coral']);
  assert.equal(Profile.isLevelUnlocked(migrated, 1), true);
  assert.equal(Profile.isLevelUnlocked(migrated, 5), true, 'previously unlocked Pirate zone must unlock L5');
  assert.equal(migrated.activeLevelId, 5);

  // Parent unlockAllLevels toggle unlocks all 16 levels immediately
  migrated.unlockAllLevels = true;
  for (let id = 1; id <= 16; id++) {
    assert.equal(Profile.isLevelUnlocked(migrated, id), true);
  }

  // Import legacy v1 JSON directly works; invalid JSON rolls back cleanly
  const impV1 = Profile.importProfileJson(Profile.createDefaultProfile(), JSON.stringify(legacyV1), store);
  assert.equal(impV1.ok, true);
  assert.equal(impV1.profile.pearls, 42);

  const bad = Profile.importProfileJson(impV1.profile, '{broken', store);
  assert.equal(bad.ok, false);
  assert.equal(bad.profile.pearls, 42);
});

// 9. Regression test for Bug #1: announceTimer cancels stale voice callbacks on level/view switch
await test('announceTimer scheduler cancels pending announcement on switch so stale voice never fires', () => {
  let nextId = 1;
  const timers = new Map();
  const fakeSet = (fn) => {
    const id = nextId++;
    timers.set(id, fn);
    return id;
  };
  const fakeClear = (id) => {
    timers.delete(id);
  };

  const sched = GameMod.createAnnounceScheduler(fakeSet, fakeClear);
  let firedOld = false;
  let firedNew = false;

  sched.schedule(() => {
    firedOld = true;
  }, 450);
  assert.equal(sched.hasPending(), true);

  // Simulate switching level/zone/aquarium before old timer fires
  sched.cancel();
  assert.equal(sched.hasPending(), false);
  assert.equal(timers.size, 0, 'stale timer must be cleared');

  // Schedule new level announcement
  sched.schedule(() => {
    firedNew = true;
  }, 450);
  assert.equal(timers.size, 1);
  for (const fn of timers.values()) fn();

  assert.equal(firedOld, false);
  assert.equal(firedNew, true);
});

// 10. Audio engine BGM ducking, stopVoice unduck, and speechSynthesis fallback
await test('Audio engine ducks BGM during speech, falls back to speechSynthesis, and unducks on stopVoice', async () => {
  const spoken = [];
  const fakeSpeech = {
    cancel() {},
    speak(utt) {
      spoken.push(utt.text);
      setTimeout(() => utt.onend && utt.onend(), 10);
    },
  };
  function FakeUtterance(text) {
    this.text = text;
  }

  const audio = Audio.createAudioEngine({
    soundData: {},
    speechSynthesis: fakeSpeech,
    UtteranceCtor: FakeUtterance,
  });

  audio.duckBgm();
  assert.equal(audio.getDebugState().isDucked, true);
  audio.stopVoice();
  assert.equal(audio.getDebugState().isDucked, false);

  const res = await audio.speak({ text: 'Level clear! Awesome job!', clips: ['missing_clip'] });
  assert.equal(res.source, 'speechSynthesis');
  assert.equal(spoken[0], 'Level clear! Awesome job!');
  assert.equal(audio.getDebugState().isDucked, false);
  audio.destroy();
});

// 11. pack.py single-file build, ART_DATA coverage & fallback, < 6MB budget, valid JS syntax
await test('pack.py builds dist/index.html (<6MB), bundles ART_DATA & SOUND_DATA, and falls back safely', () => {
  execFileSync('python3', [path.join(GAME_DIR, 'pack.py')], { stdio: 'pipe' });
  const distHtmlPath = path.join(ROOT, 'dist', 'index.html');
  assert.ok(fs.existsSync(distHtmlPath), 'dist/index.html must exist');

  const stat = fs.statSync(distHtmlPath);
  assert.ok(stat.size > 20000);
  assert.ok(stat.size < 6 * 1024 * 1024, `packed HTML ${stat.size} bytes exceeds 6MB budget`);

  const html = fs.readFileSync(distHtmlPath, 'utf8');
  assert.ok(!html.includes('<!-- PACK:'), 'all PACK placeholders must be replaced');
  assert.ok(html.includes('window.SOUND_DATA ='), 'SOUND_DATA must be injected');
  assert.ok(html.includes('window.ART_DATA ='), 'ART_DATA must be injected');
  assert.ok(html.includes('"bg_reef":"data:image/webp;base64,'), 'bg_reef WebP art must be packed into ART_DATA');

  const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
  assert.ok(scriptMatches.length >= 3);
  scriptMatches.forEach((m) => new Function(m[1]));

  // Verify ART_DATA lookup for all species keys + safe fallback when absent
  const fullArt = {};
  Catalog.SPECIES.forEach((sp) => {
    fullArt[`fish_${sp.id}`] = 'data:image/webp;base64,AA==';
  });
  const fullLoader = Renderer.createArtLoader(fullArt);
  Catalog.SPECIES.forEach((sp) => {
    assert.equal(fullLoader.hasArt(`fish_${sp.id}`), true);
  });

  const emptyLoader = Renderer.createArtLoader({});
  Catalog.SPECIES.forEach((sp) => {
    assert.equal(emptyLoader.hasArt(`fish_${sp.id}`), false);
    assert.equal(emptyLoader.getImage(`fish_${sp.id}`), null);
  });
});

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
