(function (root) {
  'use strict';

  const Catalog = root.FishCatalog;
  const Profile = root.FishProfile;

  function createUI(handlers) {
    const h = handlers || {};

    const els = {
      canvas: document.getElementById('oceanCanvas'),
      btnViewFishing: document.getElementById('btnViewFishing'),
      btnViewAquarium: document.getElementById('btnViewAquarium'),
      aquariumCountBadge: document.getElementById('aquariumCountBadge'),
      voyageHud: document.getElementById('voyageHud'),
      btnOpenMap: document.getElementById('btnOpenMap'),
      levelScorePill: document.getElementById('levelScorePill'),
      levelBadge: document.getElementById('levelBadge'),
      levelTitle: document.getElementById('levelTitle'),
      levelBarFill: document.getElementById('levelBarFill'),
      levelScoreText: document.getElementById('levelScoreText'),
      pearlCount: document.getElementById('pearlCount'),
      btnAudioToggle: document.getElementById('btnAudioToggle'),
      btnParentHold: document.getElementById('btnParentHold'),

      missionBanner: document.getElementById('missionBanner'),
      btnMissionReplay: document.getElementById('btnMissionReplay'),
      missionTextEn: document.getElementById('missionTextEn'),
      missionTextZh: document.getElementById('missionTextZh'),
      missionDots: document.getElementById('missionDots'),

      fishingHint: document.getElementById('fishingHint'),
      pullOverlay: document.getElementById('pullOverlay'),
      pullTitle: document.getElementById('pullTitle'),
      pullProgressBar: document.getElementById('pullProgressBar'),
      btnPull: document.getElementById('btnPull'),
      pullTapCounter: document.getElementById('pullTapCounter'),

      catchModal: document.getElementById('catchModal'),
      catchBadge: document.getElementById('catchBadge'),
      catchArtBox: document.getElementById('catchArtBox'),
      catchNameZh: document.getElementById('catchNameZh'),
      catchNameEn: document.getElementById('catchNameEn'),
      catchFeedback: document.getElementById('catchFeedback'),
      catchScoreGain: document.getElementById('catchScoreGain'),
      catchPearlGain: document.getElementById('catchPearlGain'),
      btnKeepFishing: document.getElementById('btnKeepFishing'),
      btnGoAquarium: document.getElementById('btnGoAquarium'),

      levelClearModal: document.getElementById('levelClearModal'),
      clearFireworks: document.getElementById('clearFireworks'),
      clearTitle: document.getElementById('clearTitle'),
      clearLevelName: document.getElementById('clearLevelName'),
      clearStars: document.getElementById('clearStars'),
      clearStats: document.getElementById('clearStats'),
      clearUnlockBanner: document.getElementById('clearUnlockBanner'),
      btnNextLevel: document.getElementById('btnNextLevel'),
      btnReplayLevel: document.getElementById('btnReplayLevel'),
      btnClearOpenMap: document.getElementById('btnClearOpenMap'),

      mapModal: document.getElementById('mapModal'),
      btnMapClose: document.getElementById('btnMapClose'),
      mapTrophyBanner: document.getElementById('mapTrophyBanner'),
      mapChapters: document.getElementById('mapChapters'),

      chestModal: document.getElementById('chestModal'),
      chestCard: document.getElementById('chestCard'),
      chestPromptEn: document.getElementById('chestPromptEn'),
      chestPromptZh: document.getElementById('chestPromptZh'),
      chestShellVisual: document.getElementById('chestShellVisual'),
      chestChoices: document.getElementById('chestChoices'),
      chestResultBanner: document.getElementById('chestResultBanner'),

      aquariumEmpty: document.getElementById('aquariumEmpty'),
      btnEmptyGoFish: document.getElementById('btnEmptyGoFish'),
      aquariumDock: document.getElementById('aquariumDock'),
      btnDropFood: document.getElementById('btnDropFood'),
      decorList: document.getElementById('decorList'),

      toastBanner: document.getElementById('toastBanner'),

      parentModal: document.getElementById('parentModal'),
      btnParentClose: document.getElementById('btnParentClose'),
      parentModeGroup: document.getElementById('parentModeGroup'),
      chkBgm: document.getElementById('chkBgm'),
      chkVoice: document.getElementById('chkVoice'),
      chkUnlockAll: document.getElementById('chkUnlockAll'),
      parentReport: document.getElementById('parentReport'),
      parentWords: document.getElementById('parentWords'),
      btnExportJson: document.getElementById('btnExportJson'),
      btnImportJson: document.getElementById('btnImportJson'),
      btnResetToday: document.getElementById('btnResetToday'),
      btnResetAll: document.getElementById('btnResetAll'),
      jsonBox: document.getElementById('jsonBox'),
      parentStatusMsg: document.getElementById('parentStatusMsg'),
    };

    let toastTimer = null;
    let holdTimer = null;

    function showToast(text, durationMs) {
      if (!els.toastBanner) return;
      if (toastTimer) clearTimeout(toastTimer);
      els.toastBanner.textContent = text;
      els.toastBanner.hidden = false;
      toastTimer = setTimeout(() => {
        els.toastBanner.hidden = true;
      }, durationMs || 2600);
    }

    function renderHeader(profile, activeView, levelScore) {
      if (els.pearlCount) els.pearlCount.textContent = String(profile.pearls || 0);
      const ownedCount = Object.keys(profile.caughtSpecies || {}).length;
      if (els.aquariumCountBadge) {
        els.aquariumCountBadge.textContent = `${ownedCount}/${Catalog.SPECIES.length}`;
      }
      if (els.btnViewFishing) els.btnViewFishing.classList.toggle('active', activeView === 'fishing');
      if (els.btnViewAquarium) els.btnViewAquarium.classList.toggle('active', activeView === 'aquarium');
      if (els.voyageHud) els.voyageHud.hidden = activeView !== 'fishing';
      if (els.aquariumDock) els.aquariumDock.hidden = activeView !== 'aquarium';
      if (els.aquariumEmpty) els.aquariumEmpty.hidden = !(activeView === 'aquarium' && ownedCount === 0);
      if (els.btnAudioToggle) els.btnAudioToggle.textContent = profile.bgmEnabled ? '🎵' : '🔇';

      // Level progress bar
      const lv = Catalog.getLevel(profile.activeLevelId || 1);
      const sc = Math.max(0, Math.floor(Number(levelScore) || 0));
      const pct = Math.min(100, Math.round((sc / lv.targetScore) * 100));
      if (els.levelBadge) {
        els.levelBadge.textContent = lv.isBoss ? `👑 L${lv.id}` : `L${lv.id}`;
        els.levelBadge.classList.toggle('boss', Boolean(lv.isBoss));
      }
      if (els.levelTitle) els.levelTitle.textContent = lv.titleZh;
      if (els.levelBarFill) els.levelBarFill.style.width = `${pct}%`;
      if (els.levelScoreText) els.levelScoreText.textContent = `${sc}/${lv.targetScore}`;

      if (els.decorList && activeView === 'aquarium') {
        els.decorList.innerHTML = '';
        Catalog.DECORATIONS.forEach((d) => {
          const owned = profile.unlockedDecorations.includes(d.id);
          const placed = profile.activeDecorations.includes(d.id);
          const affordable = !owned && profile.pearls >= d.cost;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'decor-btn' + (placed ? ' active' : '') + (affordable ? ' affordable' : '');
          btn.textContent = owned
            ? `${d.icon} ${d.nameZh}${placed ? ' ✓' : ''}`
            : `${d.icon} ${d.nameZh} (${d.cost}🦪)`;
          btn.addEventListener('click', () => h.onClickDecor && h.onClickDecor(d.id));
          els.decorList.appendChild(btn);
        });
      }
    }

    function renderMission(mission, activeView) {
      if (!els.missionBanner) return;
      if (activeView !== 'fishing' || !mission) {
        els.missionBanner.hidden = true;
        return;
      }
      els.missionBanner.hidden = false;
      els.missionTextEn.textContent = mission.textEn;
      els.missionTextZh.textContent = mission.textZh;
      els.missionDots.innerHTML = '';
      for (let i = 0; i < mission.targetCount; i++) {
        const dot = document.createElement('span');
        dot.className = 'mission-dot' + (i < mission.progress ? ' filled' : '');
        dot.textContent = i < mission.progress ? '⭐' : '';
        els.missionDots.appendChild(dot);
      }
    }

    function renderFishingState(snapshot, activeView) {
      const showPull = activeView === 'fishing' && snapshot.state === 'reeling';
      if (els.pullOverlay) els.pullOverlay.hidden = !showPull;
      if (els.fishingHint) {
        els.fishingHint.hidden = !(activeView === 'fishing' && snapshot.state === 'idle');
      }
      if (showPull) {
        const pct = Math.min(100, Math.round((snapshot.reel.taps / snapshot.reel.tapsRequired) * 100));
        els.pullProgressBar.style.width = `${pct}%`;
        els.pullTapCounter.textContent = `${snapshot.reel.taps} / ${snapshot.reel.tapsRequired}`;
        if (snapshot.reel.kind === 'chest') {
          els.pullTitle.textContent = '🏴‍☠️ 钩到沉底海盗宝箱啦！狂点拉上来！';
        } else if (snapshot.reel.species && snapshot.reel.species.isGiant) {
          els.pullTitle.textContent = '👑 超级大巨鱼咬钩啦！快使劲狂点！';
        } else {
          els.pullTitle.textContent = '🎣 小鱼咬钩啦！狂点按钮拉进船舱！';
        }
      }
    }

    function drawMiniSpeciesPreview(species) {
      const artData = root.ART_DATA || {};
      if (artData[`fish_${species.id}`]) {
        const img = document.createElement('img');
        img.src = artData[`fish_${species.id}`];
        img.alt = species.nameZh;
        return img;
      }
      const c = document.createElement('canvas');
      c.width = 200;
      c.height = 120;
      const miniRenderer = root.FishRenderer.createRenderer(c, { artData });
      miniRenderer.renderAquarium(
        {
          actors: [{ species, x: 0.5, y: 0.5, dir: 1, phase: 0.4, pokeTimer: 0, pokeType: null }],
          pellets: [],
          effects: [],
        },
        [],
        0.016
      );
      return c;
    }

    function showCatchModal(payload) {
      const sp = payload.species;
      els.catchBadge.textContent = payload.isNew
        ? '✨ 新朋友！已自动入住你的水族馆！'
        : '🐠 钓到老朋友啦！水族馆更热闹了！';
      els.catchArtBox.innerHTML = '';
      els.catchArtBox.appendChild(drawMiniSpeciesPreview(sp));
      els.catchNameZh.textContent = sp.nameZh;
      els.catchNameEn.textContent = sp.nameEn;
      els.catchFeedback.textContent = payload.feedbackZh || `太棒了！钓到了${sp.nameZh}！`;
      if (els.catchScoreGain) els.catchScoreGain.textContent = `+${payload.scoreGain || 10} ⭐ 航海分`;
      els.catchPearlGain.textContent = `+${payload.earnedPearls} 🦪 珍珠`;
      els.catchModal.hidden = false;
    }

    function hideCatchModal() {
      if (els.catchModal) els.catchModal.hidden = true;
    }

    function showLevelClearModal(info) {
      const lv = info.level;
      const starsStr = '⭐'.repeat(Math.max(1, Math.min(3, info.stars || 3)));
      els.clearFireworks.textContent = info.isGrandFinale ? '🏆 🎆 🐋 🎆 🏆' : lv.isBoss ? '👑 🎉 🦈 🎉 👑' : '🎉 ⭐ ⛵ ⭐ 🎉';
      els.clearTitle.textContent = info.isGrandFinale
        ? '全 16 关终极大通关！'
        : lv.isBoss
          ? 'Boss 大挑战胜利！'
          : '航海过关啦！';
      els.clearLevelName.textContent = `L${lv.id} · ${lv.titleZh}`;
      els.clearStars.textContent = starsStr;
      els.clearStats.textContent = `本关得分 ${info.score} / ${lv.targetScore} · 过关奖励 +${info.rewardPearls} 🦪 珍珠`;

      if (info.isGrandFinale) {
        els.clearUnlockBanner.textContent = '🏆 荣获【海洋探险家终极奖杯】！你征服了全部 4 大奇幻海域！';
        els.clearUnlockBanner.hidden = false;
      } else if (info.unlockedZoneId) {
        const uz = Catalog.getZone(info.unlockedZoneId);
        els.clearUnlockBanner.textContent = `🔓 解锁全新海域：${uz.icon} ${uz.nameZh}！`;
        els.clearUnlockBanner.hidden = false;
      } else {
        els.clearUnlockBanner.hidden = true;
      }

      if (els.btnNextLevel) {
        els.btnNextLevel.hidden = !info.unlockedNextLevelId;
      }
      els.levelClearModal.hidden = false;
    }

    function hideLevelClearModal() {
      if (els.levelClearModal) els.levelClearModal.hidden = true;
    }

    function openMapModal(profile) {
      if (els.mapTrophyBanner) {
        els.mapTrophyBanner.hidden = !profile.explorerTrophy;
      }
      els.mapChapters.innerHTML = '';
      Catalog.ZONES.forEach((zone) => {
        const box = document.createElement('div');
        box.className = 'chapter-box';

        const head = document.createElement('div');
        head.className = 'chapter-head';
        const title = document.createElement('div');
        title.className = 'chapter-title';
        title.textContent = `第 ${zone.index} 海域 · ${zone.icon} ${zone.nameZh} (${zone.nameEn})`;
        head.appendChild(title);

        const zoneUnlocked = profile.unlockedZones.includes(zone.id) || profile.unlockAllLevels;
        if (!zoneUnlocked && zone.unlockCost > 0) {
          const unlockBtn = document.createElement('button');
          unlockBtn.type = 'button';
          unlockBtn.className = 'chapter-unlock-btn';
          unlockBtn.textContent = `🦪 用 ${zone.unlockCost} 珍珠提前解锁`;
          unlockBtn.addEventListener('click', () => h.onSelectZone && h.onSelectZone(zone.id));
          head.appendChild(unlockBtn);
        }
        box.appendChild(head);

        const grid = document.createElement('div');
        grid.className = 'chapter-grid';
        const levels = Catalog.getLevelsByZone(zone.id);
        levels.forEach((lv) => {
          const entry = (profile.levelProgress && profile.levelProgress[String(lv.id)]) || {};
          const unlocked = Profile.isLevelUnlocked(profile, lv.id);
          const isActive = profile.activeLevelId === lv.id;
          const card = document.createElement('button');
          card.type = 'button';
          card.className = 'level-card' +
            (isActive ? ' active' : '') +
            (entry.passed ? ' passed' : '') +
            (lv.isBoss ? ' boss' : '') +
            (!unlocked ? ' locked' : '');

          const starsText = entry.passed ? '⭐'.repeat(entry.stars || 1) : unlocked ? `目标 ${lv.targetScore}分` : '🔒 未解锁';
          card.innerHTML =
            `<div class="level-card-num">${lv.isBoss ? '👑 ' : ''}L${lv.id}</div>` +
            `<div class="level-card-name">${lv.titleZh}</div>` +
            `<div class="level-card-meta">${starsText}</div>`;
          card.addEventListener('click', () => h.onSelectLevel && h.onSelectLevel(lv.id));
          grid.appendChild(card);
        });

        box.appendChild(grid);
        els.mapChapters.appendChild(box);
      });

      els.mapModal.hidden = false;
    }

    function closeMapModal() {
      if (els.mapModal) els.mapModal.hidden = true;
    }

    function showChestModal(puzzle) {
      els.chestPromptEn.textContent = puzzle.promptEn;
      els.chestPromptZh.textContent = puzzle.promptZh;
      els.chestResultBanner.hidden = true;
      els.chestShellVisual.innerHTML = '';
      els.chestChoices.innerHTML = '';

      if (puzzle.kind === 'instant') {
        const bigBtn = document.createElement('button');
        bigBtn.type = 'button';
        bigBtn.className = 'primary-btn';
        bigBtn.textContent = '✨ 点我打开海盗宝箱！';
        bigBtn.addEventListener('click', () => h.onChestChoice && h.onChestChoice(0));
        els.chestChoices.appendChild(bigBtn);
      } else {
        puzzle.groups.forEach((count, gIdx) => {
          if (gIdx > 0) {
            const plus = document.createElement('span');
            plus.className = 'plus-sign';
            plus.textContent = '+';
            els.chestShellVisual.appendChild(plus);
          }
          const grp = document.createElement('div');
          grp.className = 'pearl-group';
          for (let i = 0; i < count; i++) {
            const orb = document.createElement('span');
            orb.className = 'pearl-orb';
            grp.appendChild(orb);
          }
          els.chestShellVisual.appendChild(grp);
        });

        puzzle.choices.forEach((num) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'choice-btn';
          const numEl = document.createElement('span');
          numEl.className = 'choice-num';
          numEl.textContent = String(num);
          const dots = document.createElement('span');
          dots.className = 'choice-dots';
          for (let d = 0; d < num; d++) {
            const dot = document.createElement('span');
            dot.className = 'choice-dot';
            dots.appendChild(dot);
          }
          btn.appendChild(numEl);
          btn.appendChild(dots);
          btn.addEventListener('click', () => h.onChestChoice && h.onChestChoice(num));
          els.chestChoices.appendChild(btn);
        });
      }

      els.chestModal.hidden = false;
    }

    function wiggleChestModal() {
      if (!els.chestCard) return;
      els.chestCard.classList.remove('wiggle');
      void els.chestCard.offsetWidth;
      els.chestCard.classList.add('wiggle');
    }

    function showChestUnlocked(rewardPearls, scoreGain) {
      els.chestChoices.innerHTML = '';
      els.chestResultBanner.textContent = `🎉 咔哒解锁！+${scoreGain || 25} ⭐ 航海分 & +${rewardPearls} 🦪 珍珠，海里游来了超级巨鱼！`;
      els.chestResultBanner.hidden = false;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'primary-btn';
      btn.textContent = '🦈 去钓超级巨鱼！';
      btn.addEventListener('click', () => {
        els.chestModal.hidden = true;
        if (h.onChestClosed) h.onChestClosed();
      });
      els.chestChoices.appendChild(btn);
    }

    function renderParentPanel(profile) {
      els.parentModeGroup.innerHTML = '';
      Catalog.MODES.forEach((m) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mode-btn' + (profile.mode === m.id ? ' active' : '');
        btn.innerHTML = `<div>${m.labelZh}</div><small style="color:#6C584C;font-weight:700">${m.descZh}</small>`;
        btn.addEventListener('click', () => h.onChangeMode && h.onChangeMode(m.id));
        els.parentModeGroup.appendChild(btn);
      });

      els.chkBgm.checked = Boolean(profile.bgmEnabled);
      els.chkVoice.checked = Boolean(profile.voiceEnabled);
      if (els.chkUnlockAll) els.chkUnlockAll.checked = Boolean(profile.unlockAllLevels);

      const d = profile.daily || {};
      const stats = [
        { val: d.caughtCount || 0, lbl: '今日钓起海洋朋友' },
        { val: d.levelsCleared || 0, lbl: '今日通关次数' },
        { val: d.chestsOpened || 0, lbl: '解锁海盗宝箱' },
        { val: d.feedCount || 0, lbl: '水族馆喂食次数' },
        { val: d.pokeCount || 0, lbl: '戳一戳互动次数' },
        { val: `${Object.keys(profile.caughtSpecies || {}).length}/${Catalog.SPECIES.length}`, lbl: '图鉴收集进度' },
      ];
      els.parentReport.innerHTML = stats
        .map((s) => `<div class="report-item"><div class="report-val">${s.val}</div><div class="report-lbl">${s.lbl}</div></div>`)
        .join('');

      const words = Array.isArray(d.wordsHeard) ? d.wordsHeard : [];
      els.parentWords.textContent = words.length
        ? `今日听过的英语词：${words.join(' · ')}`
        : '今日还没有英文听词记录，去出海钓鱼试试吧！';
    }

    function openParentModal(profile) {
      renderParentPanel(profile);
      els.parentStatusMsg.textContent = '';
      els.parentModal.hidden = false;
    }

    function closeParentModal() {
      els.parentModal.hidden = true;
    }

    // ---- Bind DOM Events ----
    if (els.btnViewFishing) {
      els.btnViewFishing.addEventListener('click', () => h.onSwitchView && h.onSwitchView('fishing'));
    }
    if (els.btnViewAquarium) {
      els.btnViewAquarium.addEventListener('click', () => h.onSwitchView && h.onSwitchView('aquarium'));
    }
    if (els.btnEmptyGoFish) {
      els.btnEmptyGoFish.addEventListener('click', () => h.onSwitchView && h.onSwitchView('fishing'));
    }
    if (els.btnOpenMap) {
      els.btnOpenMap.addEventListener('click', () => h.onOpenMap && h.onOpenMap());
    }
    if (els.levelScorePill) {
      els.levelScorePill.addEventListener('click', () => h.onOpenMap && h.onOpenMap());
    }
    if (els.btnMapClose) {
      els.btnMapClose.addEventListener('click', closeMapModal);
    }
    if (els.btnAudioToggle) {
      els.btnAudioToggle.addEventListener('click', () => h.onToggleBgm && h.onToggleBgm());
    }
    if (els.btnMissionReplay) {
      els.btnMissionReplay.addEventListener('click', () => h.onReplayMission && h.onReplayMission());
    }
    if (els.btnPull) {
      els.btnPull.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (h.onPullTap) h.onPullTap();
      });
    }
    if (els.btnKeepFishing) {
      els.btnKeepFishing.addEventListener('click', () => h.onKeepFishing && h.onKeepFishing());
    }
    if (els.btnGoAquarium) {
      els.btnGoAquarium.addEventListener('click', () => {
        hideCatchModal();
        if (h.onSwitchView) h.onSwitchView('aquarium');
      });
    }
    if (els.btnNextLevel) {
      els.btnNextLevel.addEventListener('click', () => {
        hideLevelClearModal();
        if (h.onNextLevel) h.onNextLevel();
      });
    }
    if (els.btnReplayLevel) {
      els.btnReplayLevel.addEventListener('click', () => {
        hideLevelClearModal();
        if (h.onReplayLevel) h.onReplayLevel();
      });
    }
    if (els.btnClearOpenMap) {
      els.btnClearOpenMap.addEventListener('click', () => {
        hideLevelClearModal();
        if (h.onOpenMap) h.onOpenMap();
      });
    }
    if (els.btnDropFood) {
      els.btnDropFood.addEventListener('click', () => h.onDropFoodButton && h.onDropFoodButton());
    }

    // 1.2s Long-Press Parent Gate
    if (els.btnParentHold) {
      const startHold = (e) => {
        e.preventDefault();
        els.btnParentHold.classList.add('holding');
        if (holdTimer) clearTimeout(holdTimer);
        holdTimer = setTimeout(() => {
          els.btnParentHold.classList.remove('holding');
          if (h.onOpenParent) h.onOpenParent();
        }, 1200);
      };
      const cancelHold = () => {
        els.btnParentHold.classList.remove('holding');
        if (holdTimer) {
          clearTimeout(holdTimer);
          holdTimer = null;
        }
      };
      els.btnParentHold.addEventListener('pointerdown', startHold);
      els.btnParentHold.addEventListener('pointerup', cancelHold);
      els.btnParentHold.addEventListener('pointerleave', cancelHold);
      els.btnParentHold.addEventListener('pointercancel', cancelHold);
    }

    if (els.btnParentClose) {
      els.btnParentClose.addEventListener('click', closeParentModal);
    }
    if (els.chkBgm) {
      els.chkBgm.addEventListener('change', () => h.onSetBgm && h.onSetBgm(els.chkBgm.checked));
    }
    if (els.chkVoice) {
      els.chkVoice.addEventListener('change', () => h.onSetVoice && h.onSetVoice(els.chkVoice.checked));
    }
    if (els.chkUnlockAll) {
      els.chkUnlockAll.addEventListener('change', () => h.onSetUnlockAll && h.onSetUnlockAll(els.chkUnlockAll.checked));
    }
    if (els.btnExportJson) {
      els.btnExportJson.addEventListener('click', () => {
        if (!h.onExportJson) return;
        const txt = h.onExportJson();
        els.jsonBox.value = txt;
        els.parentStatusMsg.textContent = '✅ 已导出当前存档 JSON（可复制保存）';
      });
    }
    if (els.btnImportJson) {
      els.btnImportJson.addEventListener('click', () => {
        if (!h.onImportJson) return;
        const res = h.onImportJson(els.jsonBox.value);
        els.parentStatusMsg.textContent = res.ok ? '✅ 存档导入成功！' : `⚠️ ${res.error}`;
      });
    }
    if (els.btnResetToday) {
      els.btnResetToday.addEventListener('click', () => {
        if (h.onResetToday) h.onResetToday();
        els.parentStatusMsg.textContent = '✅ 已清空今日战报';
      });
    }
    if (els.btnResetAll) {
      els.btnResetAll.addEventListener('click', () => {
        if (h.onResetAll) h.onResetAll();
        els.parentStatusMsg.textContent = '✅ 已重置全部钓鱼与水族馆进度';
      });
    }

    // Canvas Tap Handler
    if (els.canvas) {
      els.canvas.addEventListener('pointerdown', (e) => {
        const rect = els.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;
        if (h.onCanvasTap) h.onCanvasTap(nx, ny);
      });
    }

    return {
      els,
      showToast,
      renderHeader,
      renderMission,
      renderFishingState,
      showCatchModal,
      hideCatchModal,
      showLevelClearModal,
      hideLevelClearModal,
      openMapModal,
      closeMapModal,
      showChestModal,
      wiggleChestModal,
      showChestUnlocked,
      renderParentPanel,
      openParentModal,
      closeParentModal,
    };
  }

  const api = { createUI };
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.FishUI = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
