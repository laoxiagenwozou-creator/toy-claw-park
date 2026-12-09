(function (root) {
  'use strict';

  /**
   * Managed announce timer helper to guarantee stale delayed voice announcements
   * are always cancelled on level/zone switch, view switch, or reset.
   */
  function createAnnounceScheduler(setTimerFn, clearTimerFn) {
    const _set = setTimerFn || setTimeout;
    const _clear = clearTimerFn || clearTimeout;
    let announceTimer = null;

    function cancel() {
      if (announceTimer !== null) {
        _clear(announceTimer);
        announceTimer = null;
      }
    }

    function schedule(fn, delayMs) {
      cancel();
      announceTimer = _set(() => {
        announceTimer = null;
        if (typeof fn === 'function') fn();
      }, delayMs || 450);
      return announceTimer;
    }

    function hasPending() {
      return announceTimer !== null;
    }

    return { schedule, cancel, hasPending };
  }

  function boot() {
    if (typeof document === 'undefined') return;

    const Catalog = root.FishCatalog;
    const Profile = root.FishProfile;
    const Mission = root.FishMission;
    const Engine = root.FishEngine;
    const Audio = root.FishAudio;
    const Renderer = root.FishRenderer;
    const UI = root.FishUI;

    let profile = Profile.loadProfile();
    let activeView = 'fishing'; // 'fishing' | 'aquarium'
    let activeLevel = Catalog.getLevel(profile.activeLevelId || 1);
    let activeMission = Mission.generateMission(activeLevel.zoneId, profile.mode);
    let activeChestPuzzle = null;
    let levelScore = 0;
    let wrongChestAttempts = 0;
    let levelClearedThisRun = false;
    let pendingLevelClearInfo = null;

    const announceScheduler = createAnnounceScheduler();
    const audio = Audio.createAudioEngine();
    audio.setBgmEnabled(profile.bgmEnabled);
    audio.setVoiceEnabled(profile.voiceEnabled);

    const fishing = Engine.createFishingSession({
      zoneId: activeLevel.zoneId,
      level: activeLevel,
      mission: activeMission,
    });

    const aquarium = Engine.createAquariumWorld();
    aquarium.syncFromProfile(profile);

    function persist() {
      profile = Profile.saveProfile(profile);
    }

    function refreshAllUI() {
      ui.renderHeader(profile, activeView, levelScore);
      ui.renderMission(activeMission, activeView);
      ui.renderFishingState(fishing.getSnapshot(), activeView);
    }

    function announceMission() {
      announceScheduler.cancel();
      if (!activeMission) return;
      Profile.recordWordsHeard(profile, activeMission.words);
      persist();
      audio.speak({
        text: activeMission.textEn,
        clips: activeMission.voiceClips,
      });
    }

    function startLevel(levelId, shouldSpeak) {
      announceScheduler.cancel();
      audio.stopVoice();
      activeLevel = Catalog.getLevel(levelId);
      profile.activeLevelId = activeLevel.id;
      profile.activeZone = activeLevel.zoneId;
      persist();

      levelScore = 0;
      wrongChestAttempts = 0;
      levelClearedThisRun = false;
      pendingLevelClearInfo = null;
      activeChestPuzzle = null;
      activeView = 'fishing';

      activeMission = Mission.generateMission(activeLevel.zoneId, profile.mode);
      fishing.setLevel(activeLevel, activeMission);
      ui.hideCatchModal();
      ui.hideLevelClearModal();
      ui.closeMapModal();
      refreshAllUI();

      if (activeLevel.isBoss) {
        ui.showToast(`👑 Boss 战开启：${activeLevel.titleZh}（目标 ${activeLevel.targetScore} 分）！`, 3000);
        if (shouldSpeak) {
          announceScheduler.schedule(() => {
            if (activeView === 'fishing') {
              audio.speak({
                text: 'Boss time! Catch the giant sea friend!',
                clips: ['phrase_boss_time'],
              });
            }
          }, 350);
        }
      } else if (shouldSpeak && activeMission) {
        announceScheduler.schedule(() => {
          if (activeView === 'fishing') announceMission();
        }, 420);
      }
    }

    function checkAndQueueLevelClear() {
      if (levelClearedThisRun) return false;
      const check = Mission.checkLevelProgress(activeLevel, levelScore, wrongChestAttempts);
      if (!check.cleared) return false;

      levelClearedThisRun = true;
      const passRes = Profile.recordLevelPass(profile, activeLevel.id, levelScore, check.stars);
      persist();
      pendingLevelClearInfo = Object.assign({}, passRes, {
        level: activeLevel,
        score: levelScore,
        stars: check.stars,
      });
      return true;
    }

    function presentPendingLevelClear() {
      if (!pendingLevelClearInfo) return false;
      const info = pendingLevelClearInfo;
      pendingLevelClearInfo = null;
      announceScheduler.cancel();
      audio.playCatchFanfare(true);
      ui.showLevelClearModal(info);
      audio.speak({
        text: info.isGrandFinale ? 'Hooray! You beat all levels! Ocean explorer champion!' : 'Level clear! Awesome job!',
        clips: [info.isGrandFinale ? 'phrase_grand_champion' : 'phrase_level_clear'],
      });
      refreshAllUI();
      return true;
    }

    const ui = UI.createUI({
      onSwitchView(view) {
        audio.unlock();
        announceScheduler.cancel();
        audio.stopVoice();
        activeView = view;
        if (view === 'aquarium') {
          aquarium.syncFromProfile(profile);
          fishing.resetToIdle();
          ui.showToast('🐠 点水面撒鱼食 · 点游动的小鱼戳一戳变身！', 2800);
        } else {
          fishing.finishCatchAndContinue(activeMission);
        }
        refreshAllUI();
      },

      onOpenMap() {
        audio.unlock();
        ui.openMapModal(profile);
      },

      onSelectLevel(levelId) {
        audio.unlock();
        const res = Profile.selectLevel(profile, levelId);
        if (!res.ok) {
          audio.playGentleWiggle();
          ui.showToast('🔒 先通关前面的关卡，或者用珍珠解锁海域就能玩啦！', 2400);
          return;
        }
        audio.playPearlChime();
        startLevel(levelId, true);
      },

      onSelectZone(zoneId) {
        audio.unlock();
        const zone = Catalog.getZone(zoneId);
        const res = Profile.unlockZone(profile, zoneId);
        if (!res.ok) {
          audio.playGentleWiggle();
          ui.showToast(`🔒 还差 ${res.needed} 颗珍珠就能提前解锁【${zone.nameZh}】啦！`, 2400);
          return;
        }
        persist();
        if (res.spent) {
          audio.playChestUnlock();
          ui.showToast(`🎉 解锁新海域：${zone.icon} ${zone.nameZh}！`, 2600);
        } else {
          audio.playPearlChime();
        }
        startLevel(res.levelId || profile.activeLevelId, true);
      },

      onNextLevel() {
        audio.unlock();
        const nextId = Math.min(Catalog.LEVELS.length, activeLevel.id + 1);
        startLevel(nextId, true);
      },

      onReplayLevel() {
        audio.unlock();
        startLevel(activeLevel.id, true);
      },

      onToggleBgm() {
        audio.unlock();
        profile.bgmEnabled = !profile.bgmEnabled;
        audio.setBgmEnabled(profile.bgmEnabled);
        persist();
        refreshAllUI();
      },

      onReplayMission() {
        audio.unlock();
        announceMission();
      },

      onCanvasTap(nx, ny) {
        audio.unlock();
        if (activeView === 'fishing') {
          if (ny < 0.28) return;
          const res = fishing.castTo(nx, Math.max(0.4, ny));
          if (res.ok) audio.playCastPlop();
          return;
        }

        const pokeRes = aquarium.pokeAt(nx, ny);
        if (pokeRes) {
          const sp = pokeRes.species;
          Profile.recordAquariumPoke(profile, sp.id);
          persist();
          audio.playPokeSfx(sp.pokeType);
          audio.speak({
            text: sp.pokePhrase,
            clips: [sp.pokeVoiceKey],
          });
          ui.showToast(`✨ ${sp.nameZh}：${sp.pokePhraseZh} (${sp.pokePhrase})`, 2400);
        } else {
          aquarium.dropFood(nx, ny);
          Profile.recordAquariumFeed(profile);
          persist();
          audio.playFeedDrop();
        }
      },

      onPullTap() {
        audio.unlock();
        const res = fishing.pullTap();
        if (!res.ok) return;

        const snap = fishing.getSnapshot();
        const isGiant = Boolean(res.species && res.species.isGiant);
        renderer.triggerShake(isGiant ? 9 : 4.5, 0.22);
        renderer.addSplash(snap.bobber.x || 0.5, snap.bobber.y || 0.45, isGiant ? 16 : 9);

        if (!res.landed) {
          audio.playPullPop(res.progress);
          ui.renderFishingState(snap, activeView);
          return;
        }

        if (res.kind === 'chest') {
          audio.playCatchFanfare(true);
          activeChestPuzzle = Mission.generateChestPuzzle(profile.mode);
          ui.renderFishingState(fishing.getSnapshot(), activeView);
          ui.showChestModal(activeChestPuzzle);
          audio.speak({
            text: activeChestPuzzle.promptEn,
            clips: activeChestPuzzle.voiceClips,
          });
          return;
        }

        const sp = res.species;
        audio.playCatchFanfare(sp.isGiant);
        const evalRes = Mission.evaluateCatch(activeMission, sp);
        const scoreGain = Mission.scoreCatch(evalRes.matched, profile.mode);
        levelScore += scoreGain;

        let bonus = 0;
        if (evalRes.completed) {
          bonus = evalRes.rewardPearls || 0;
          Profile.recordMissionCompleted(profile, 0);
        }
        const catchRes = Profile.recordCatch(profile, sp.id, bonus);
        checkAndQueueLevelClear();
        persist();
        aquarium.syncFromProfile(profile);
        refreshAllUI();

        audio.speak({
          text: evalRes.textEn,
          clips: evalRes.voiceClips,
        });

        ui.showCatchModal({
          species: sp,
          isNew: catchRes.isNew,
          earnedPearls: catchRes.earnedPearls,
          scoreGain,
          feedbackZh: evalRes.textZh,
        });

        if (evalRes.completed) {
          activeMission = Mission.generateMission(activeLevel.zoneId, profile.mode);
          ui.renderMission(activeMission, activeView);
        }
      },

      onKeepFishing() {
        audio.unlock();
        ui.hideCatchModal();
        if (presentPendingLevelClear()) return;
        fishing.finishCatchAndContinue(activeMission);
        refreshAllUI();
      },

      onChestChoice(choiceNum) {
        audio.unlock();
        if (!activeChestPuzzle) return;
        const check = Mission.checkChestAnswer(activeChestPuzzle, choiceNum);
        if (!check.correct) {
          wrongChestAttempts += 1;
          audio.playGentleWiggle();
          ui.wiggleChestModal();
          audio.speak({ text: 'Try again!', clips: check.voiceClips });
          return;
        }
        audio.playChestUnlock();
        const scoreGain = Mission.scoreChestUnlock();
        levelScore += scoreGain;
        Profile.recordChestOpened(profile, check.rewardPearls);
        checkAndQueueLevelClear();
        persist();
        if (check.guaranteeGiant) {
          fishing.triggerGuaranteedGiant();
        }
        refreshAllUI();
        ui.showChestUnlocked(check.rewardPearls, scoreGain);
        audio.speak({
          text: 'Treasure chest open! Look, a giant fish!',
          clips: check.voiceClips,
        });
      },

      onChestClosed() {
        activeChestPuzzle = null;
        if (presentPendingLevelClear()) return;
        fishing.finishCatchAndContinue(activeMission);
        refreshAllUI();
      },

      onDropFoodButton() {
        audio.unlock();
        aquarium.dropFood(0.32 + Math.random() * 0.36, 0.22);
        Profile.recordAquariumFeed(profile);
        persist();
        audio.playFeedDrop();
        ui.showToast('🍤 撒下彩色鱼食啦！小鱼们冲过来抢食咯！', 2000);
      },

      onClickDecor(decorId) {
        audio.unlock();
        const dec = Catalog.getDecoration(decorId);
        const res = Profile.buyOrToggleDecoration(profile, decorId);
        if (!res.ok) {
          audio.playGentleWiggle();
          ui.showToast(`🦪 还差 ${res.needed} 颗珍珠就能买【${dec.nameZh}】啦！`, 2200);
          return;
        }
        persist();
        if (res.action === 'bought') {
          audio.playChestUnlock();
          ui.showToast(`🎉 买下【${dec.nameZh}】并放进水族馆啦！`, 2400);
        } else {
          audio.playPearlChime();
          ui.showToast(res.active ? `✨ 摆出了【${dec.nameZh}】！` : `已暂时收起【${dec.nameZh}】`, 1600);
        }
        refreshAllUI();
      },

      onOpenParent() {
        audio.unlock();
        ui.openParentModal(profile);
      },

      onChangeMode(mode) {
        announceScheduler.cancel();
        profile.mode = mode;
        persist();
        activeMission = Mission.generateMission(activeLevel.zoneId, profile.mode);
        ui.renderParentPanel(profile);
        refreshAllUI();
      },

      onSetBgm(enabled) {
        profile.bgmEnabled = Boolean(enabled);
        audio.setBgmEnabled(profile.bgmEnabled);
        persist();
        refreshAllUI();
      },

      onSetVoice(enabled) {
        profile.voiceEnabled = Boolean(enabled);
        audio.setVoiceEnabled(profile.voiceEnabled);
        persist();
      },

      onSetUnlockAll(enabled) {
        profile.unlockAllLevels = Boolean(enabled);
        persist();
        ui.renderParentPanel(profile);
        refreshAllUI();
      },

      onExportJson() {
        return Profile.exportProfileJson(profile);
      },

      onImportJson(text) {
        announceScheduler.cancel();
        const res = Profile.importProfileJson(profile, text);
        if (res.ok) {
          profile = res.profile;
          audio.setBgmEnabled(profile.bgmEnabled);
          audio.setVoiceEnabled(profile.voiceEnabled);
          startLevel(profile.activeLevelId || 1, false);
          aquarium.syncFromProfile(profile);
          ui.renderParentPanel(profile);
        }
        return res;
      },

      onResetToday() {
        profile = Profile.resetToday(profile);
        ui.renderParentPanel(profile);
      },

      onResetAll() {
        announceScheduler.cancel();
        profile = Profile.resetAll();
        audio.setBgmEnabled(profile.bgmEnabled);
        audio.setVoiceEnabled(profile.voiceEnabled);
        startLevel(1, false);
        aquarium.syncFromProfile(profile);
        ui.renderParentPanel(profile);
      },
    });

    const renderer = Renderer.createRenderer(ui.els.canvas);
    refreshAllUI();

    let lastTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    function tick(now) {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      if (activeView === 'fishing') {
        const evs = fishing.update(dt, activeMission);
        const snap = fishing.getSnapshot();
        for (let i = 0; i < evs.length; i++) {
          const ev = evs[i];
          if (ev.event === 'splash') {
            renderer.addSplash(ev.x, ev.y, 10);
          } else if (ev.event === 'bite') {
            audio.playBiteAlert();
            renderer.addSplash(snap.bobber.x, snap.bobber.y, 14, '#FFE066');
            ui.renderFishingState(snap, activeView);
          }
        }
        renderer.renderFishing(snap, dt);
      } else {
        const evs = aquarium.update(dt);
        for (let i = 0; i < evs.length; i++) {
          if (evs[i].event === 'chomp') audio.playChomp();
        }
        renderer.renderAquarium(aquarium.getSnapshot(), profile.activeDecorations, dt);
      }

      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(tick);
      }
    }

    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(tick);
    }

    root.__POCKET_FISH__ = {
      getProfile: () => profile,
      getActiveView: () => activeView,
      getActiveLevel: () => activeLevel,
      getLevelScore: () => levelScore,
      getMission: () => activeMission,
    };
  }

  const api = { createAnnounceScheduler, boot };
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.FishGame = api;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
