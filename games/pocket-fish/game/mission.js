(function (root) {
  'use strict';

  const Catalog =
    root.FishCatalog ||
    (typeof require === 'function' ? require('./catalog.js') : null);

  function cleanClips(list) {
    return (Array.isArray(list) ? list : []).filter((k) => typeof k === 'string' && k.trim().length > 0);
  }

  function pickOne(arr, rng) {
    if (!arr || !arr.length) return null;
    const r = typeof rng === 'function' ? rng() : Math.random();
    const idx = Math.max(0, Math.min(arr.length - 1, Math.floor(r * arr.length)));
    return arr[idx];
  }

  /**
   * Generate a Captain's English & counting mission for the current ocean zone.
   * mode: 'off' | 'l1' | 'l2'
   */
  function generateMission(zoneId, mode, rng) {
    if (mode === 'off') return null;
    const zoneSpecies = Catalog.getSpeciesByZone(zoneId);
    if (!zoneSpecies.length) return null;

    const r = typeof rng === 'function' ? rng : Math.random;
    const isL2 = mode === 'l2';

    // Build candidate mission styles that are always satisfiable in this zone
    const bigOnes = zoneSpecies.filter((s) => s.size === 'big');
    const smallOnes = zoneSpecies.filter((s) => s.size === 'small');

    // Group species by color in this zone
    const colorMap = {};
    zoneSpecies.forEach((s) => {
      if (!colorMap[s.color]) colorMap[s.color] = [];
      colorMap[s.color].push(s);
    });
    const colors = Object.keys(colorMap);

    const templates = [];

    // 1. Specific BIG giant catch ("Catch a BIG blue shark!")
    if (bigOnes.length > 0) {
      templates.push(() => {
        const sp = pickOne(bigOnes, r);
        const col = Catalog.COLORS[sp.color];
        const targetCount = isL2 && r() > 0.55 ? 2 : 1;
        const textEn =
          targetCount === 1
            ? `Catch a BIG ${sp.color} ${sp.nameEn.toLowerCase()}!`
            : `Catch ${targetCount} BIG ${sp.color} sea friends!`;
        const textZh =
          targetCount === 1
            ? `钓一条大大的${sp.colorZh}${sp.nameZh}！`
            : `钓 ${targetCount} 条大大的${sp.colorZh}海洋巨兽！`;
        const voiceClips =
          targetCount === 1
            ? cleanClips(['phrase_catch_a', 'word_big', col && col.voiceKey, sp.voiceKey])
            : cleanClips(['phrase_catch', Catalog.numberVoiceKey(targetCount), 'word_big', col && col.voiceKey, 'word_fish']);
        return {
          id: `m_big_${sp.id}_${targetCount}`,
          zoneId,
          mode,
          kind: targetCount === 1 ? 'species' : 'size_color',
          targetSpeciesId: targetCount === 1 ? sp.id : null,
          targetSize: 'big',
          targetColor: sp.color,
          targetCount,
          progress: 0,
          rewardPearls: isL2 ? 12 : 9,
          textEn,
          textZh,
          badgeIcon: '🦈',
          voiceClips,
          reminderClips: voiceClips,
          words: [sp.nameEn, 'big', sp.color],
        };
      });
    }

    // 2. Color + count mission ("Catch 2 yellow fish!")
    if (colors.length > 0) {
      templates.push(() => {
        const colorKey = pickOne(colors, r);
        const col = Catalog.COLORS[colorKey];
        const count = isL2 ? (r() > 0.5 ? 3 : 2) : (r() > 0.45 ? 2 : 1);
        const textEn =
          count === 1
            ? `Catch a ${col.en} sea friend!`
            : `Catch ${count} ${col.en} fish!`;
        const textZh =
          count === 1
            ? `找一条${col.zh}的海洋朋友！`
            : `钓 ${count} 条${col.zh}的小鱼！`;
        const voiceClips =
          count === 1
            ? cleanClips(['phrase_catch_a', col.voiceKey, 'word_fish'])
            : cleanClips(['phrase_catch', Catalog.numberVoiceKey(count), col.voiceKey, 'word_fish']);
        return {
          id: `m_col_${colorKey}_${count}`,
          zoneId,
          mode,
          kind: 'color',
          targetSpeciesId: null,
          targetSize: null,
          targetColor: colorKey,
          targetCount: count,
          progress: 0,
          rewardPearls: count * 4 + 4,
          textEn,
          textZh,
          badgeIcon: '🐠',
          voiceClips,
          reminderClips: voiceClips,
          words: [col.en, 'fish'],
        };
      });
    }

    // 3. Small creature mission ("Catch a SMALL clownfish!")
    if (smallOnes.length > 0) {
      templates.push(() => {
        const sp = pickOne(smallOnes, r);
        const targetCount = isL2 ? 2 : 1;
        const textEn =
          targetCount === 1
            ? `Catch a SMALL ${sp.nameEn.toLowerCase()}!`
            : `Catch ${targetCount} SMALL sea friends!`;
        const textZh =
          targetCount === 1
            ? `钓一只小小的${sp.nameZh}！`
            : `钓 ${targetCount} 只小小的海洋朋友！`;
        const voiceClips =
          targetCount === 1
            ? cleanClips(['phrase_catch_a', 'word_small', sp.voiceKey])
            : cleanClips(['phrase_catch', Catalog.numberVoiceKey(targetCount), 'word_small', 'word_fish']);
        return {
          id: `m_small_${sp.id}_${targetCount}`,
          zoneId,
          mode,
          kind: targetCount === 1 ? 'species' : 'size',
          targetSpeciesId: targetCount === 1 ? sp.id : null,
          targetSize: 'small',
          targetColor: null,
          targetCount,
          progress: 0,
          rewardPearls: isL2 ? 10 : 8,
          textEn,
          textZh,
          badgeIcon: '🐡',
          voiceClips,
          reminderClips: voiceClips,
          words: [sp.nameEn, 'small'],
        };
      });
    }

    // 4. Counting any ocean friends ("Catch 2 sea friends!")
    templates.push(() => {
      const count = isL2 ? (r() > 0.5 ? 4 : 3) : 2;
      const textEn = `Catch ${count} sea friends!`;
      const textZh = `一起钓 ${count} 位海洋好朋友吧！`;
      const voiceClips = cleanClips(['phrase_catch', Catalog.numberVoiceKey(count), 'word_fish']);
      return {
        id: `m_any_${zoneId}_${count}`,
        zoneId,
        mode,
        kind: 'any',
        targetSpeciesId: null,
        targetSize: null,
        targetColor: null,
        targetCount: count,
        progress: 0,
        rewardPearls: count * 3 + 4,
        textEn,
        textZh,
        badgeIcon: '🪣',
        voiceClips,
        reminderClips: voiceClips,
        words: ['fish'],
      };
    });

    const chosen = pickOne(templates, r);
    return chosen();
  }

  function matchesMission(mission, species) {
    if (!mission || !species) return false;
    if (mission.kind === 'any') return true;
    if (mission.kind === 'species') return species.id === mission.targetSpeciesId;
    if (mission.kind === 'color') return species.color === mission.targetColor;
    if (mission.kind === 'size') return species.size === mission.targetSize;
    if (mission.kind === 'size_color') {
      return species.size === mission.targetSize && species.color === mission.targetColor;
    }
    return false;
  }

  /**
   * Evaluate a caught creature against the current mission.
   * Zero punishment on non-target catches: cheerfully teaches the caught creature's English name!
   */
  function evaluateCatch(mission, species) {
    if (!species) {
      return { matched: false, completed: false, voiceClips: [], textEn: '', textZh: '' };
    }
    if (!mission) {
      return {
        matched: false,
        completed: false,
        textEn: `Yay! You caught a ${species.nameEn}!`,
        textZh: `哇！钓到了${species.nameZh}！`,
        voiceClips: cleanClips(['phrase_yay', species.voiceKey]),
      };
    }

    if (matchesMission(mission, species)) {
      mission.progress = Math.min(mission.targetCount, (mission.progress || 0) + 1);
      const completed = mission.progress >= mission.targetCount;
      const countKey = Catalog.numberVoiceKey(mission.progress);
      if (completed) {
        return {
          matched: true,
          completed: true,
          progress: mission.progress,
          targetCount: mission.targetCount,
          rewardPearls: mission.rewardPearls,
          textEn: `${mission.progress}! Awesome! You got the ${species.nameEn}!`,
          textZh: `${mission.progress}！太棒了！船长任务完成，获得 +${mission.rewardPearls} 珍珠！`,
          voiceClips: cleanClips([countKey, 'phrase_awesome', species.voiceKey]),
        };
      }
      const left = mission.targetCount - mission.progress;
      return {
        matched: true,
        completed: false,
        progress: mission.progress,
        targetCount: mission.targetCount,
        textEn: `${mission.progress}! Great ${species.nameEn}! ${left} more to go!`,
        textZh: `已经钓到 ${mission.progress} 条啦！还差 ${left} 条哦！`,
        voiceClips: cleanClips([countKey, 'phrase_great', species.voiceKey]),
      };
    }

    // Friendly zero-punishment teaching response!
    return {
      matched: false,
      completed: false,
      progress: mission.progress || 0,
      targetCount: mission.targetCount,
      textEn: `Haha, a ${species.nameEn}! Into the aquarium! Let's keep looking!`,
      textZh: `哈哈，是一只${species.nameZh}！放进水族馆啦，我们继续找目标吧！`,
      voiceClips: cleanClips(['phrase_haha', species.voiceKey, 'phrase_keep_looking']),
    };
  }

  /**
   * Generate a Pirate Treasure Chest Shell Lock puzzle.
   * - 'off': instant unlock (no math prompt)
   * - 'l1': count 1..5 glowing pearls
   * - 'l2': concrete addition within 5 (a + b <= 5)
   */
  function generateChestPuzzle(mode, rng) {
    const r = typeof rng === 'function' ? rng : Math.random;
    const rewardPearls = mode === 'l2' ? 22 : 18;

    if (mode === 'off') {
      return {
        mode: 'off',
        kind: 'instant',
        answer: 0,
        choices: [],
        groups: [],
        promptEn: 'Tap to open the pirate treasure chest!',
        promptZh: '点一下打开海盗大宝箱！',
        rewardPearls,
        guaranteeGiant: true,
        voiceClips: cleanClips(['phrase_treasure_chest']),
      };
    }

    let answer;
    let groups;
    let promptEn;
    let promptZh;
    let voiceClips;

    if (mode === 'l2') {
      // Concrete addition within 5: (a + b), a >= 1, b >= 1, a + b <= 5
      const pairs = [
        [1, 1],
        [1, 2],
        [2, 1],
        [2, 2],
        [1, 3],
        [3, 1],
        [2, 3],
        [3, 2],
        [1, 4],
        [4, 1],
      ];
      const pair = pickOne(pairs, r);
      const a = pair[0];
      const b = pair[1];
      answer = a + b;
      groups = [a, b];
      promptEn = `How many pearls? ${a} plus ${b}!`;
      promptZh = `数一数一共有几颗珍珠？${a} + ${b} = ?`;
      voiceClips = cleanClips([
        'phrase_count_pearls',
        Catalog.numberVoiceKey(a),
        'word_plus',
        Catalog.numberVoiceKey(b),
      ]);
    } else {
      // L1: Count 1..5 pearls
      answer = Math.floor(r() * 5) + 1;
      groups = [answer];
      promptEn = 'Count the pearls to unlock the chest!';
      promptZh = '数一数贝壳里有几颗珍珠，点下面一样的数字开锁！';
      voiceClips = cleanClips(['phrase_count_pearls']);
    }

    // Build 3 unique choices in [1..5] containing `answer`
    const pool = [1, 2, 3, 4, 5].filter((n) => n !== answer);
    // Shuffle pool deterministically with rng
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    const choices = [answer, pool[0], pool[1]].sort((x, y) => x - y);

    return {
      mode,
      kind: mode === 'l2' ? 'addition' : 'count',
      answer,
      groups,
      choices,
      attempts: 0,
      rewardPearls,
      guaranteeGiant: true,
      promptEn,
      promptZh,
      voiceClips,
    };
  }

  function checkChestAnswer(puzzle, choice) {
    if (!puzzle) return { correct: false, rewardPearls: 0, guaranteeGiant: false, voiceClips: [] };
    if (puzzle.kind === 'instant' || Number(choice) === puzzle.answer) {
      return {
        correct: true,
        rewardPearls: puzzle.rewardPearls,
        guaranteeGiant: Boolean(puzzle.guaranteeGiant),
        voiceClips: cleanClips([
          puzzle.answer > 0 ? Catalog.numberVoiceKey(puzzle.answer) : '',
          'phrase_treasure_open',
        ]),
      };
    }
    puzzle.attempts = (puzzle.attempts || 0) + 1;
    return {
      correct: false,
      attempts: puzzle.attempts,
      rewardPearls: 0,
      guaranteeGiant: false,
      voiceClips: cleanClips(['phrase_try_again']),
    };
  }

  const SCORE_RULES = {
    MISSION_MATCH_CATCH: 20,
    NON_TARGET_CATCH: 10,
    CHEST_UNLOCK: 25,
  };

  function scoreCatch(matched, mode) {
    // In 'off' mode, every catch counts generously so kids clear levels joyfully
    if (mode === 'off') return SCORE_RULES.MISSION_MATCH_CATCH;
    return matched ? SCORE_RULES.MISSION_MATCH_CATCH : SCORE_RULES.NON_TARGET_CATCH;
  }

  function scoreChestUnlock() {
    return SCORE_RULES.CHEST_UNLOCK;
  }

  function computeLevelStars(level, score, wrongChestAttempts) {
    if (!level || score < level.targetScore) return 0;
    const wrong = Math.max(0, Math.floor(Number(wrongChestAttempts) || 0));
    if (wrong === 0 || (wrong === 1 && score >= level.targetScore + 15)) return 3;
    if (wrong <= 2) return 2;
    return 1;
  }

  function checkLevelProgress(level, currentScore, wrongChestAttempts) {
    if (!level) return { cleared: false, stars: 0, ratio: 0 };
    const score = Math.max(0, Math.floor(Number(currentScore) || 0));
    const cleared = score >= level.targetScore;
    const stars = cleared ? computeLevelStars(level, score, wrongChestAttempts) : 0;
    const ratio = Math.min(1, level.targetScore > 0 ? score / level.targetScore : 1);
    return { cleared, stars, ratio, score, targetScore: level.targetScore };
  }

  const api = {
    SCORE_RULES,
    cleanClips,
    generateMission,
    matchesMission,
    evaluateCatch,
    generateChestPuzzle,
    checkChestAnswer,
    scoreCatch,
    scoreChestUnlock,
    computeLevelStars,
    checkLevelProgress,
  };

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.FishMission = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
