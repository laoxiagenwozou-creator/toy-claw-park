(function (root) {
  'use strict';

  const Catalog =
    root.FishCatalog ||
    (typeof require === 'function' ? require('./catalog.js') : null);

  const STORAGE_KEY = 'pocket-fish-v2';
  const SCHEMA_VERSION = 1;
  const VALID_MODES = ['off', 'l1', 'l2'];

  function getTodayString(nowDate) {
    const d = nowDate instanceof Date ? nowDate : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function createEmptyDaily(dateStr) {
    return {
      date: dateStr || getTodayString(),
      caughtCount: 0,
      missionsCompleted: 0,
      chestsOpened: 0,
      feedCount: 0,
      pokeCount: 0,
      wordsHeard: [],
    };
  }

  function createDefaultProfile(nowDate) {
    return {
      schemaVersion: SCHEMA_VERSION,
      mode: 'l1',
      activeZone: 'reef',
      pearls: 0,
      totalCaught: 0,
      unlockedZones: ['reef'],
      caughtSpecies: {},
      unlockedDecorations: [],
      activeDecorations: [],
      bgmEnabled: true,
      voiceEnabled: true,
      daily: createEmptyDaily(getTodayString(nowDate)),
      updatedAt: (nowDate instanceof Date ? nowDate : new Date()).toISOString(),
    };
  }

  function isPlainObject(v) {
    return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
  }

  function validateProfileObject(data) {
    const errors = [];
    if (!isPlainObject(data)) {
      return { ok: false, errors: ['Root must be a JSON object'] };
    }
    if (data.schemaVersion !== SCHEMA_VERSION) {
      errors.push(`Unsupported schemaVersion: ${data.schemaVersion}`);
    }
    if (!VALID_MODES.includes(data.mode)) {
      errors.push(`Invalid mode: ${data.mode}`);
    }
    if (typeof data.pearls !== 'number' || !Number.isFinite(data.pearls) || data.pearls < 0) {
      errors.push('pearls must be a non-negative number');
    }
    if (typeof data.totalCaught !== 'number' || !Number.isFinite(data.totalCaught) || data.totalCaught < 0) {
      errors.push('totalCaught must be a non-negative number');
    }
    if (!Array.isArray(data.unlockedZones) || !data.unlockedZones.includes('reef')) {
      errors.push('unlockedZones must be an array including reef');
    }
    if (Catalog && !Catalog.ZONE_MAP[data.activeZone]) {
      errors.push(`Invalid activeZone: ${data.activeZone}`);
    }
    if (!isPlainObject(data.caughtSpecies)) {
      errors.push('caughtSpecies must be an object');
    } else {
      Object.keys(data.caughtSpecies).forEach((sid) => {
        if (Catalog && !Catalog.SPECIES_MAP[sid]) {
          errors.push(`Unknown species id: ${sid}`);
          return;
        }
        const entry = data.caughtSpecies[sid];
        if (!isPlainObject(entry) || typeof entry.count !== 'number' || entry.count < 1) {
          errors.push(`Invalid caughtSpecies entry for ${sid}`);
        }
      });
    }
    if (!Array.isArray(data.unlockedDecorations)) {
      errors.push('unlockedDecorations must be an array');
    }
    if (!Array.isArray(data.activeDecorations)) {
      errors.push('activeDecorations must be an array');
    }
    if (!isPlainObject(data.daily)) {
      errors.push('daily must be an object');
    } else {
      if (typeof data.daily.date !== 'string') errors.push('daily.date must be string');
      if (!Array.isArray(data.daily.wordsHeard)) errors.push('daily.wordsHeard must be array');
    }
    return { ok: errors.length === 0, errors };
  }

  function sanitizeProfile(raw, nowDate) {
    const base = createDefaultProfile(nowDate);
    if (!isPlainObject(raw)) return base;

    const out = Object.assign({}, base);
    out.mode = VALID_MODES.includes(raw.mode) ? raw.mode : 'l1';
    out.pearls = typeof raw.pearls === 'number' && Number.isFinite(raw.pearls) && raw.pearls >= 0
      ? Math.floor(raw.pearls)
      : 0;
    out.totalCaught = typeof raw.totalCaught === 'number' && Number.isFinite(raw.totalCaught) && raw.totalCaught >= 0
      ? Math.floor(raw.totalCaught)
      : 0;

    const validZones = new Set(['reef']);
    if (Array.isArray(raw.unlockedZones)) {
      raw.unlockedZones.forEach((zid) => {
        if (!Catalog || Catalog.ZONE_MAP[zid]) validZones.add(zid);
      });
    }
    out.unlockedZones = Array.from(validZones);
    out.activeZone =
      typeof raw.activeZone === 'string' && validZones.has(raw.activeZone)
        ? raw.activeZone
        : 'reef';

    const caught = {};
    if (isPlainObject(raw.caughtSpecies)) {
      Object.keys(raw.caughtSpecies).forEach((sid) => {
        if (Catalog && !Catalog.SPECIES_MAP[sid]) return;
        const entry = raw.caughtSpecies[sid];
        if (isPlainObject(entry) && typeof entry.count === 'number' && entry.count > 0) {
          caught[sid] = {
            count: Math.floor(entry.count),
            firstCaughtAt: typeof entry.firstCaughtAt === 'string' ? entry.firstCaughtAt : base.updatedAt,
          };
        }
      });
    }
    out.caughtSpecies = caught;

    const unlockedDecor = new Set();
    if (Array.isArray(raw.unlockedDecorations)) {
      raw.unlockedDecorations.forEach((did) => {
        if (!Catalog || Catalog.DECORATION_MAP[did]) unlockedDecor.add(did);
      });
    }
    out.unlockedDecorations = Array.from(unlockedDecor);

    const activeDecor = new Set();
    if (Array.isArray(raw.activeDecorations)) {
      raw.activeDecorations.forEach((did) => {
        if (unlockedDecor.has(did)) activeDecor.add(did);
      });
    }
    out.activeDecorations = Array.from(activeDecor);

    out.bgmEnabled = raw.bgmEnabled !== undefined ? Boolean(raw.bgmEnabled) : true;
    out.voiceEnabled = raw.voiceEnabled !== undefined ? Boolean(raw.voiceEnabled) : true;

    const today = getTodayString(nowDate);
    if (isPlainObject(raw.daily) && raw.daily.date === today) {
      out.daily = {
        date: today,
        caughtCount: Math.max(0, Math.floor(Number(raw.daily.caughtCount) || 0)),
        missionsCompleted: Math.max(0, Math.floor(Number(raw.daily.missionsCompleted) || 0)),
        chestsOpened: Math.max(0, Math.floor(Number(raw.daily.chestsOpened) || 0)),
        feedCount: Math.max(0, Math.floor(Number(raw.daily.feedCount) || 0)),
        pokeCount: Math.max(0, Math.floor(Number(raw.daily.pokeCount) || 0)),
        wordsHeard: Array.isArray(raw.daily.wordsHeard)
          ? Array.from(new Set(raw.daily.wordsHeard.filter((w) => typeof w === 'string' && w.trim())))
          : [],
      };
    } else {
      out.daily = createEmptyDaily(today);
    }

    out.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : base.updatedAt;
    return out;
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function getDefaultStorage() {
    try {
      if (typeof root.localStorage !== 'undefined' && root.localStorage) {
        return root.localStorage;
      }
    } catch (_e) {
      // ignore restricted storage access
    }
    return null;
  }

  function loadProfile(storage, nowDate) {
    const store = storage || getDefaultStorage();
    if (!store) return createDefaultProfile(nowDate);
    try {
      const rawText = store.getItem(STORAGE_KEY);
      if (!rawText) return createDefaultProfile(nowDate);
      const parsed = JSON.parse(rawText);
      return sanitizeProfile(parsed, nowDate);
    } catch (_e) {
      return createDefaultProfile(nowDate);
    }
  }

  function saveProfile(profile, storage, nowDate) {
    const store = storage || getDefaultStorage();
    const clean = sanitizeProfile(profile, nowDate);
    clean.updatedAt = (nowDate instanceof Date ? nowDate : new Date()).toISOString();
    if (store) {
      try {
        store.setItem(STORAGE_KEY, JSON.stringify(clean));
      } catch (_e) {
        // ignore quota errors
      }
    }
    return clean;
  }

  function ensureToday(profile, nowDate) {
    const today = getTodayString(nowDate);
    if (!profile.daily || profile.daily.date !== today) {
      profile.daily = createEmptyDaily(today);
    }
    return profile;
  }

  function recordWordsHeard(profile, words, nowDate) {
    ensureToday(profile, nowDate);
    const list = Array.isArray(words) ? words : [words];
    const set = new Set(profile.daily.wordsHeard || []);
    list.forEach((w) => {
      if (typeof w === 'string' && w.trim()) set.add(w.trim());
    });
    profile.daily.wordsHeard = Array.from(set).slice(0, 60);
    return profile;
  }

  function recordCatch(profile, speciesId, bonusPearls, nowDate) {
    const sp = Catalog ? Catalog.getSpecies(speciesId) : null;
    if (!sp) return { ok: false, isNew: false, earnedPearls: 0 };
    ensureToday(profile, nowDate);

    const isNew = !profile.caughtSpecies[speciesId];
    const nowIso = (nowDate instanceof Date ? nowDate : new Date()).toISOString();
    if (isNew) {
      profile.caughtSpecies[speciesId] = { count: 1, firstCaughtAt: nowIso };
    } else {
      profile.caughtSpecies[speciesId].count += 1;
    }

    const earned = Math.max(1, sp.pearls + (Number(bonusPearls) || 0) + (isNew ? 3 : 0));
    profile.pearls += earned;
    profile.totalCaught += 1;
    profile.daily.caughtCount += 1;
    recordWordsHeard(profile, [sp.nameEn, sp.color], nowDate);

    return { ok: true, isNew, earnedPearls: earned };
  }

  function recordMissionCompleted(profile, rewardPearls, nowDate) {
    ensureToday(profile, nowDate);
    const reward = Math.max(0, Math.floor(Number(rewardPearls) || 8));
    profile.pearls += reward;
    profile.daily.missionsCompleted += 1;
    return { ok: true, rewardPearls: reward };
  }

  function recordChestOpened(profile, rewardPearls, nowDate) {
    ensureToday(profile, nowDate);
    const reward = Math.max(0, Math.floor(Number(rewardPearls) || 18));
    profile.pearls += reward;
    profile.daily.chestsOpened += 1;
    return { ok: true, rewardPearls: reward };
  }

  function recordAquariumFeed(profile, nowDate) {
    ensureToday(profile, nowDate);
    profile.daily.feedCount += 1;
    return profile;
  }

  function recordAquariumPoke(profile, speciesId, nowDate) {
    ensureToday(profile, nowDate);
    profile.daily.pokeCount += 1;
    const sp = Catalog ? Catalog.getSpecies(speciesId) : null;
    if (sp) recordWordsHeard(profile, [sp.nameEn], nowDate);
    return profile;
  }

  function unlockZone(profile, zoneId) {
    const zone = Catalog ? Catalog.getZone(zoneId) : null;
    if (!zone || zone.id !== zoneId) return { ok: false, reason: 'unknown_zone' };
    if (profile.unlockedZones.includes(zoneId)) {
      profile.activeZone = zoneId;
      return { ok: true, alreadyUnlocked: true };
    }
    if (profile.pearls < zone.unlockCost) {
      return { ok: false, reason: 'insufficient_pearls', needed: zone.unlockCost - profile.pearls };
    }
    profile.pearls -= zone.unlockCost;
    profile.unlockedZones.push(zoneId);
    profile.activeZone = zoneId;
    return { ok: true, spent: zone.unlockCost };
  }

  function buyOrToggleDecoration(profile, decorId) {
    const decor = Catalog ? Catalog.getDecoration(decorId) : null;
    if (!decor) return { ok: false, reason: 'unknown_decoration' };

    if (profile.unlockedDecorations.includes(decorId)) {
      const idx = profile.activeDecorations.indexOf(decorId);
      if (idx >= 0) {
        profile.activeDecorations.splice(idx, 1);
        return { ok: true, action: 'removed', active: false };
      }
      profile.activeDecorations.push(decorId);
      return { ok: true, action: 'placed', active: true };
    }

    if (profile.pearls < decor.cost) {
      return { ok: false, reason: 'insufficient_pearls', needed: decor.cost - profile.pearls };
    }
    profile.pearls -= decor.cost;
    profile.unlockedDecorations.push(decorId);
    profile.activeDecorations.push(decorId);
    return { ok: true, action: 'bought', spent: decor.cost, active: true };
  }

  function exportProfileJson(profile) {
    return JSON.stringify(sanitizeProfile(profile), null, 2);
  }

  function importProfileJson(currentProfile, jsonText, storage, nowDate) {
    const snapshot = clone(currentProfile);
    if (typeof jsonText !== 'string' || !jsonText.trim()) {
      return { ok: false, profile: snapshot, error: '导入内容为空' };
    }
    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (_e) {
      return { ok: false, profile: snapshot, error: 'JSON 格式不正确，已自动回滚' };
    }
    const validation = validateProfileObject(parsed);
    if (!validation.ok) {
      return {
        ok: false,
        profile: snapshot,
        error: `存档校验失败: ${validation.errors[0]}`,
        errors: validation.errors,
      };
    }
    const clean = saveProfile(parsed, storage, nowDate);
    return { ok: true, profile: clean };
  }

  function resetToday(profile, storage, nowDate) {
    const next = clone(profile);
    next.daily = createEmptyDaily(getTodayString(nowDate));
    return saveProfile(next, storage, nowDate);
  }

  function resetAll(storage, nowDate) {
    const fresh = createDefaultProfile(nowDate);
    return saveProfile(fresh, storage, nowDate);
  }

  const api = {
    STORAGE_KEY,
    SCHEMA_VERSION,
    VALID_MODES,
    getTodayString,
    createDefaultProfile,
    validateProfileObject,
    sanitizeProfile,
    loadProfile,
    saveProfile,
    recordWordsHeard,
    recordCatch,
    recordMissionCompleted,
    recordChestOpened,
    recordAquariumFeed,
    recordAquariumPoke,
    unlockZone,
    buyOrToggleDecoration,
    exportProfileJson,
    importProfileJson,
    resetToday,
    resetAll,
  };

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.FishProfile = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
