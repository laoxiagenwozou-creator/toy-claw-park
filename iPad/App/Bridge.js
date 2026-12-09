// Host-scoped native bridge for the 4-in-1 Family Game Park WKWebView.
(() => {
  const hostName = window.location && window.location.host;

  // 1. Toy Claw Park bridge (https://pupclaw.invalid/)
  if (hostName === 'pupclaw.invalid' && window.webkit?.messageHandlers?.park) {
    const host = window.webkit.messageHandlers.park;
    Object.defineProperty(window, 'BudNative', {value: Object.freeze({
      ...(parkHasFrontCamera ? {
        setCameraEnabled(enabled) { host.postMessage({action: 'camera', enabled}); }
      } : {}),
      setGameActive(active) { host.postMessage({action: 'game', active}); },
      confirmParent(ticket) { host.postMessage({action: 'parent', ticket}); }
    })});
    document.addEventListener('DOMContentLoaded', () => {
      const target = document.getElementById('view-options');
      if (!target) return;
      const note = document.createElement('small');
      note.textContent = parkHasFrontCamera ? '裸眼 3D · 横放 iPad，正对屏幕停一下，再左右探头。关闭探头后可拖动换角度。' : '可拖动换角度。此设备没有可用的前置摄像头。';
      note.style.cssText = 'max-width:16em;padding:4px 8px;line-height:1.4;color:#31474e';
      target.append(note);
    });
    return;
  }

  // 2. Pocket Fish 3D bridge (https://pocketfish.invalid/)
  if (hostName === 'pocketfish.invalid' && window.webkit?.messageHandlers?.fish) {
    const post = body => window.webkit.messageHandlers.fish.postMessage(body);
    Object.defineProperty(window, 'FishNative', {value: Object.freeze({
      hasCamera: parkHasFrontCamera,
      setCameraEnabled(enabled) { post({ action: 'camera', enabled }); },
      rumble() {},
      get gamepad() { return null; },
      updateController() {}
    })});
  }
})();
