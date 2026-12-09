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

console.log('Running Pocket Fish v2 (奇幻海洋大钓场 & 活体水族馆) test suite...\n');

// 1. Catalog integrity
await test('Catalog has 4 zones, 18 species (>=15), and 4 aquarium decorations', () => {
  assert.equal(Catalog.ZONES.length, 4);
  assert.deepEqual(
    Catalog.ZONES.map((z) => z.id),
    ['reef', 'pirate', 'arctic', 'abyss']
  );
  assert.ok(Catalog.SPECIES.length >= 15, `expected >= 15 species, got ${Catalog.SPECIES.length}`);
  assert.equal(Catalog.DECORATIONS.length, 4);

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

  for (const z of Catalog.ZONES) {
    const zSp = Catalog.getSpeciesByZone(z.id);
    assert.ok(zSp.length >= 4, `zone ${z.id} must have >=4 species`);
  }
});

// 2. Zero-frustration fishing state machine (NEVER snaps line, guaranteed catch)
await test('Fishing session cast -> bite -> pullTap guarantees catch with zero line snapping', () => {
  const rng = makeRng(101);
  const session = Engine.createFishingSession({ zoneId: 'pirate', rng });

  const castRes = session.castTo(0.55, 0.62);
  assert.equal(castRes.ok, true);
  assert.equal(session.getSnapshot().state, 'casting');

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
  assert.ok(landed.kind === 'fish' || landed.kind === 'chest');
});

// 3. Pirate Chest hook & guaranteed giant spawn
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

// 4. Captain Mission (off / l1 / l2) & zero-punishment teaching
await test('Captain missions respect off/l1/l2 and give friendly non-punishing feedback on mismatch', () => {
  const rng = makeRng(2026);
  assert.equal(Mission.generateMission('reef', 'off', rng), null);

  for (const mode of ['l1', 'l2']) {
    for (const z of Catalog.ZONES) {
      const m = Mission.generateMission(z.id, mode, rng);
      assert.ok(m, `mission missing for ${z.id} ${mode}`);
      assert.ok(m.voiceClips.length > 0);
      assert.ok(m.voiceClips.every((k) => typeof k === 'string' && k.length > 0), 'no empty voice clips');
    }
  }

  // Test explicit mismatch teaching vs match progress
  const mColor = {
    kind: 'color',
    targetColor: 'yellow',
    targetCount: 2,
    progress: 0,
    rewardPearls: 12,
  };
  const clown = Catalog.getSpecies('clownfish'); // orange
  const puffer = Catalog.getSpecies('pufferfish'); // yellow

  const miss = Mission.evaluateCatch(mColor, clown);
  assert.equal(miss.matched, false);
  assert.equal(mColor.progress, 0);
  assert.match(miss.textEn, /Clownfish/i);

  const hit1 = Mission.evaluateCatch(mColor, puffer);
  assert.equal(hit1.matched, true);
  assert.equal(hit1.completed, false);
  assert.equal(mColor.progress, 1);

  const hit2 = Mission.evaluateCatch(mColor, puffer);
  assert.equal(hit2.matched, true);
  assert.equal(hit2.completed, true);
  assert.equal(hit2.rewardPearls, 12);
});

// 5. Pirate Chest Shell Lock math puzzles (off / l1 / l2)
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
    assert.equal(p1.attempts, 1);

    const goodRes = Mission.checkChestAnswer(p1, p1.answer);
    assert.equal(goodRes.correct, true);
    assert.equal(goodRes.guaranteeGiant, true);
    assert.ok(goodRes.rewardPearls >= 15);
  }

  for (let i = 0; i < 20; i++) {
    const p2 = Mission.generateChestPuzzle('l2', rng);
    assert.equal(p2.kind, 'addition');
    assert.equal(p2.groups.length, 2);
    assert.equal(p2.groups[0] + p2.groups[1], p2.answer);
    assert.ok(p2.answer >= 2 && p2.answer <= 5);
    assert.ok(p2.choices.includes(p2.answer));
  }
});

// 6. Living Aquarium feeding & bespoke poke reactions
await test('Aquarium syncs caught species, drops food for chomping, and triggers poke reactions', () => {
  const rng = makeRng(99);
  const profile = Profile.createDefaultProfile();
  Profile.recordCatch(profile, 'pufferfish', 0);
  Profile.recordCatch(profile, 'octopus', 0);
  Profile.recordCatch(profile, 'electric_eel', 0);

  const aq = Engine.createAquariumWorld({ rng });
  const count = aq.syncFromProfile(profile);
  assert.equal(count, 3);

  // Poke pufferfish directly at its position -> inflate
  const pufferActor = aq.getSnapshot().actors.find((a) => a.species.id === 'pufferfish');
  const pokePuffer = aq.pokeAt(pufferActor.x, pufferActor.y);
  assert.ok(pokePuffer);
  assert.equal(pokePuffer.pokeType, 'inflate');
  assert.ok(pufferActor.pokeTimer > 0);

  // Poke octopus -> spawns ink cloud effect
  const octoActor = aq.getSnapshot().actors.find((a) => a.species.id === 'octopus');
  const pokeOcto = aq.pokeAt(octoActor.x, octoActor.y);
  assert.equal(pokeOcto.pokeType, 'ink');
  assert.ok(aq.getSnapshot().effects.some((e) => e.kind === 'ink'));

  // Drop food right on pufferfish -> chomps pellet and spawns heart
  aq.dropFood(pufferActor.x, pufferActor.y);
  let chomped = false;
  for (let i = 0; i < 80; i++) {
    const evs = aq.update(0.05);
    if (evs.some((e) => e.event === 'chomp')) {
      chomped = true;
      break;
    }
  }
  assert.equal(chomped, true, 'aquarium creatures should swarm and eat dropped pellets');
});

// 7. Profile storage ('pocket-fish-v2'), zone/decor unlocks, JSON export/import & rollback
await test('Profile persists to pocket-fish-v2, unlocks zones/decor, and rolls back invalid JSON imports', () => {
  const store = makeMemoryStorage();
  let p = Profile.loadProfile(store);
  assert.equal(Profile.STORAGE_KEY, 'pocket-fish-v2');
  assert.equal(p.mode, 'l1');
  assert.deepEqual(p.unlockedZones, ['reef']);

  // Catch several fish + chest to accumulate pearls
  Profile.recordCatch(p, 'clownfish', 0);
  Profile.recordChestOpened(p, 30);
  p = Profile.saveProfile(p, store);
  assert.ok(store.getItem('pocket-fish-v2'));

  // Unlock Pirate Bay (cost 25)
  const zRes = Profile.unlockZone(p, 'pirate');
  assert.equal(zRes.ok, true);
  assert.ok(p.unlockedZones.includes('pirate'));

  // Buy Glowing Coral (cost 15) -> not enough yet, add pearls then buy + toggle
  Profile.recordChestOpened(p, 20);
  const dBuy = Profile.buyOrToggleDecoration(p, 'decor_coral');
  assert.equal(dBuy.ok, true);
  assert.equal(dBuy.action, 'bought');
  assert.ok(p.activeDecorations.includes('decor_coral'));

  const dOff = Profile.buyOrToggleDecoration(p, 'decor_coral');
  assert.equal(dOff.action, 'removed');
  assert.equal(p.activeDecorations.includes('decor_coral'), false);

  // Export -> Import valid roundtrip
  const exported = Profile.exportProfileJson(p);
  const imported = Profile.importProfileJson(Profile.createDefaultProfile(), exported, store);
  assert.equal(imported.ok, true);
  assert.ok(imported.profile.unlockedZones.includes('pirate'));
  assert.ok(imported.profile.caughtSpecies.clownfish);

  // Invalid JSON rolls back cleanly
  const badJson = Profile.importProfileJson(imported.profile, '{broken json', store);
  assert.equal(badJson.ok, false);
  assert.deepEqual(badJson.profile.unlockedZones, imported.profile.unlockedZones);

  // Invalid schema rolls back cleanly
  const badSchema = Profile.importProfileJson(
    imported.profile,
    JSON.stringify({ schemaVersion: 999, mode: 'hack' }),
    store
  );
  assert.equal(badSchema.ok, false);
  assert.deepEqual(badSchema.profile.unlockedZones, imported.profile.unlockedZones);
});

// 8. Audio engine BGM ducking, stopVoice unduck, and speechSynthesis fallback
await test('Audio engine ducks BGM during speech, falls back to speechSynthesis, and unducks on stopVoice', async () => {
  let spoken = [];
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
  assert.equal(audio.getDebugState().isDucked, false, 'stopVoice must always restore BGM volume');

  const res = await audio.speak({ text: 'Catch a big blue shark!', clips: ['missing_clip'] });
  assert.equal(res.source, 'speechSynthesis');
  assert.equal(spoken[0], 'Catch a big blue shark!');
  assert.equal(audio.getDebugState().isDucked, false);
  audio.destroy();
});

// 9. Art loader & pack.py single-file build + escaping + < 5MB budget + valid JS syntax
await test('pack.py builds self-contained dist/index.html (<5MB), escapes </script & </style, and parses cleanly', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pocket-fish-pack-'));
  try {
    // Run real pack.py
    execFileSync('python3', [path.join(GAME_DIR, 'pack.py')], { stdio: 'pipe' });
    const distHtmlPath = path.join(ROOT, 'dist', 'index.html');
    assert.ok(fs.existsSync(distHtmlPath), 'dist/index.html must exist');

    const stat = fs.statSync(distHtmlPath);
    assert.ok(stat.size > 20000, 'packed HTML should not be empty');
    assert.ok(stat.size < 5 * 1024 * 1024, `packed HTML ${stat.size} bytes exceeds 5MB budget`);

    const html = fs.readFileSync(distHtmlPath, 'utf8');
    assert.ok(!html.includes('<!-- PACK:'), 'all PACK placeholders must be replaced');
    assert.ok(html.includes('window.SOUND_DATA ='), 'SOUND_DATA must be injected');
    assert.ok(html.includes('window.ART_DATA ='), 'ART_DATA must be injected');
    assert.ok(html.includes('pocket-fish-v2'), 'localStorage key must be present');

    // Verify every inline <script> block has valid JavaScript syntax
    const scriptMatches = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
    assert.ok(scriptMatches.length >= 3, 'expected SOUND_DATA, ART_DATA, and SCRIPTS blocks');
    scriptMatches.forEach((m, idx) => {
      new Function(m[1]);
      assert.ok(m[1].length > 10, `script block ${idx} unexpectedly empty`);
    });

    // Verify Renderer.createArtLoader recognizes ART_DATA keys
    const loader = Renderer.createArtLoader({ bg_reef: 'data:image/webp;base64,AA==' });
    assert.equal(loader.hasArt('bg_reef'), true);
    assert.equal(loader.hasArt('bg_missing'), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

console.log(`\nSummary: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}
