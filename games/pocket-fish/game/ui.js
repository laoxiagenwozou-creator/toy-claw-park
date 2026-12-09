(function (root) {
  'use strict';

  const Catalog = root.FishCatalog;

  function createUI(handlers) {
    const h = handlers || {};

    const els = {
      canvas: document.getElementById('oceanCanvas'),
      btnViewFishing: document.getElementById('btnViewFishing'),
      btnViewAquarium: document.getElementById('btnViewAquarium'),
      aquariumCountBadge: document.getElementById('aquariumCountBadge'),
      zoneBar: document.getElementById('zoneBar'),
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
      catchPearlGain: document.getElementById('catchPearlGain'),
      btnKeepFishing: document.getElementById('btnKeepFishing'),
      btnGoAquarium: document.getElementById('btnGoAquarium'),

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

    function renderHeader(profile, activeView) {
      if (els.pearlCount) els.pearlCount.textContent = String(profile.pearls || 0);
      const ownedCount = Object.keys(profile.caughtSpecies || {}).length;
      if (els.aquariumCountBadge) {
        els.aquariumCountBadge.textContent = `${ownedCount}/${Catalog.SPECIES.length}`;
      }
      if (els.btnViewFishing) els.btnViewFishing.classList.toggle('active', activeView === 'fishing');
      if (els.btnViewAquarium) els.btnViewAquarium.classList.toggle('active', activeView === 'aquarium');
      if (els.zoneBar) els.zoneBar.hidden = activeView !== 'fishing';
      if (els.aquariumDock) els.aquariumDock.hidden = activeView !== 'aquarium';
      if (els.aquariumEmpty) els.aquariumEmpty.hidden = !(activeView === 'aquarium' && ownedCount === 0);
      if (els.btnAudioToggle) els.btnAudioToggle.textContent = profile.bgmEnabled ? '🎵' : '🔇';

      if (els.zoneBar) {
        els.zoneBar.innerHTML = '';
        Catalog.ZONES.forEach((z) => {
          const unlocked = profile.unlockedZones.includes(z.id);
          const canUnlock = !unlocked && profile.pearls >= z.unlockCost;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'zone-pill' +
            (profile.activeZone === z.id ? ' active' : '') +
            (!unlocked ? ' locked' : '') +
            (canUnlock ? ' can-unlock' : '');
          btn.textContent = unlocked
            ? `${z.icon} ${z.nameZh}`
            : `🔒 ${z.nameZh} (${z.unlockCost}🦪)`;
          btn.addEventListener('click', () => h.onSelectZone && h.onSelectZone(z.id));
          els.zoneBar.appendChild(btn);
        });
      }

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
          els.pullTitle.textContent = '🌟 超级大巨鱼咬钩啦！快使劲狂点！';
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
      // Draw single specimen nicely centered using a lightweight aquarium snapshot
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
      els.catchPearlGain.textContent = `+${payload.earnedPearls} 🦪 珍珠`;
      els.catchModal.hidden = false;
    }

    function hideCatchModal() {
      if (els.catchModal) els.catchModal.hidden = true;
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

    function showChestUnlocked(rewardPearls) {
      els.chestChoices.innerHTML = '';
      els.chestResultBanner.textContent = `🎉 咔哒解锁！爆出 +${rewardPearls} 🦪 珍珠，海里游来了一条超级巨鱼！`;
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

      const d = profile.daily || {};
      const stats = [
        { val: d.caughtCount || 0, lbl: '今日钓起海洋朋友' },
        { val: d.missionsCompleted || 0, lbl: '完成英文任务' },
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

    // Canvas Tap Handler (Cast in Fishing View; Poke Fish or Drop Food in Aquarium View)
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
