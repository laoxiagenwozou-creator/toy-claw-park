(function (root) {
  'use strict';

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
    let activeMission = Mission.generateMission(profile.activeZone, profile.mode);
    let activeChestPuzzle = null;

    const audio = Audio.createAudioEngine();
    audio.setBgmEnabled(profile.bgmEnabled);
    audio.setVoiceEnabled(profile.voiceEnabled);

    const fishing = Engine.createFishingSession({
      zoneId: profile.activeZone,
      mission: activeMission,
    });

    const aquarium = Engine.createAquariumWorld();
    aquarium.syncFromProfile(profile);

    function persist() {
      profile = Profile.saveProfile(profile);
    }

    function refreshAllUI() {
      ui.renderHeader(profile, activeView);
      ui.renderMission(activeMission, activeView);
      ui.renderFishingState(fishing.getSnapshot(), activeView);
    }

    function announceMission() {
      if (!activeMission) return;
      Profile.recordWordsHeard(profile, activeMission.words);
      persist();
      audio.speak({
        text: activeMission.textEn,
        clips: activeMission.voiceClips,
      });
    }

    function assignNextMission() {
      activeMission = Mission.generateMission(profile.activeZone, profile.mode);
      ui.renderMission(activeMission, activeView);
      if (activeMission) {
        setTimeout(() => {
          if (activeView === 'fishing') announceMission();
        }, 450);
      }
    }

    const ui = UI.createUI({
      onSwitchView(view) {
        audio.unlock();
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

      onSelectZone(zoneId) {
        audio.unlock();
        const zone = Catalog.getZone(zoneId);
        const res = Profile.unlockZone(profile, zoneId);
        if (!res.ok) {
          audio.playGentleWiggle();
          ui.showToast(`🔒 还差 ${res.needed} 颗珍珠就能解锁【${zone.nameZh}】啦！`, 2400);
          return;
        }
        persist();
        if (res.spent) {
          audio.playChestUnlock();
          ui.showToast(`🎉 解锁新海域：${zone.icon} ${zone.nameZh}！`, 2600);
        } else {
          audio.playPearlChime();
        }
        activeMission = Mission.generateMission(profile.activeZone, profile.mode);
        fishing.setZone(profile.activeZone, activeMission);
        refreshAllUI();
        if (activeMission) announceMission();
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
          if (ny < 0.28) return; // avoid accidental sky/HUD cast
          const res = fishing.castTo(nx, Math.max(0.4, ny));
          if (res.ok) {
            audio.playCastPlop();
          }
          return;
        }

        // Aquarium interaction: try poking a creature first; if open water, drop fish food!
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

        // Landed Pirate Treasure Chest!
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

        // Landed Marine Creature!
        const sp = res.species;
        audio.playCatchFanfare(sp.isGiant);
        const evalRes = Mission.evaluateCatch(activeMission, sp);
        let bonus = 0;
        if (evalRes.completed) {
          bonus = evalRes.rewardPearls || 0;
          Profile.recordMissionCompleted(profile, 0);
        }
        const catchRes = Profile.recordCatch(profile, sp.id, bonus);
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
          feedbackZh: evalRes.textZh,
        });

        if (evalRes.completed) {
          activeMission = Mission.generateMission(profile.activeZone, profile.mode);
          ui.renderMission(activeMission, activeView);
        }
      },

      onKeepFishing() {
        audio.unlock();
        ui.hideCatchModal();
        fishing.finishCatchAndContinue(activeMission);
        refreshAllUI();
      },

      onChestChoice(choiceNum) {
        audio.unlock();
        if (!activeChestPuzzle) return;
        const check = Mission.checkChestAnswer(activeChestPuzzle, choiceNum);
        if (!check.correct) {
          audio.playGentleWiggle();
          ui.wiggleChestModal();
          audio.speak({ text: 'Try again!', clips: check.voiceClips });
          return;
        }
        audio.playChestUnlock();
        Profile.recordChestOpened(profile, check.rewardPearls);
        persist();
        if (check.guaranteeGiant) {
          fishing.triggerGuaranteedGiant();
        }
        refreshAllUI();
        ui.showChestUnlocked(check.rewardPearls);
        audio.speak({
          text: 'Treasure chest open! Look, a giant fish!',
          clips: check.voiceClips,
        });
      },

      onChestClosed() {
        activeChestPuzzle = null;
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
        profile.mode = mode;
        persist();
        activeMission = Mission.generateMission(profile.activeZone, profile.mode);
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

      onExportJson() {
        return Profile.exportProfileJson(profile);
      },

      onImportJson(text) {
        const res = Profile.importProfileJson(profile, text);
        if (res.ok) {
          profile = res.profile;
          audio.setBgmEnabled(profile.bgmEnabled);
          audio.setVoiceEnabled(profile.voiceEnabled);
          activeMission = Mission.generateMission(profile.activeZone, profile.mode);
          fishing.setZone(profile.activeZone, activeMission);
          aquarium.syncFromProfile(profile);
          ui.renderParentPanel(profile);
          refreshAllUI();
        }
        return res;
      },

      onResetToday() {
        profile = Profile.resetToday(profile);
        ui.renderParentPanel(profile);
      },

      onResetAll() {
        profile = Profile.resetAll();
        audio.setBgmEnabled(profile.bgmEnabled);
        audio.setVoiceEnabled(profile.voiceEnabled);
        activeMission = Mission.generateMission(profile.activeZone, profile.mode);
        fishing.setZone(profile.activeZone, activeMission);
        aquarium.syncFromProfile(profile);
        ui.renderParentPanel(profile);
        refreshAllUI();
      },
    });

    const renderer = Renderer.createRenderer(ui.els.canvas);
    refreshAllUI();

    // 60fps Game Loop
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
          if (evs[i].event === 'chomp') {
            audio.playChomp();
          }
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

    // Expose debug handle for automated checks
    root.__POCKET_FISH__ = {
      getProfile: () => profile,
      getActiveView: () => activeView,
      getMission: () => activeMission,
    };
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else {
      boot();
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
