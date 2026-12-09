// Injected at document start into the bundled game.
(() => {
  const post = body => window.webkit.messageHandlers.fish.postMessage(body);
  let pad = null;
  const rumble = (duration, weak, strong) => post({ action: 'rumble', duration, weak, strong });
  const actuator = {
    playEffect(_kind, { duration, weakMagnitude, strongMagnitude, startDelay = 0 }) {
      const pulse = () => rumble(duration, weakMagnitude, strongMagnitude);
      if (startDelay) setTimeout(pulse, startDelay);
      else pulse();
      return Promise.resolve('complete');
    }
  };
  Object.defineProperty(window, 'FishNative', {value: Object.freeze({
    hasCamera: hasFrontCamera,
    setCameraEnabled(enabled) { post({ action: 'camera', enabled }); },
    rumble,
    get gamepad() { return pad; },
    updateController(snapshot) {
      pad = snapshot && {
        ...snapshot,
        connected: true, mapping: 'standard', index: 0,
        buttons: snapshot.buttons.map(value => ({ value, pressed: value > 0.45 })),
        vibrationActuator: snapshot.haptics ? actuator : null
      };
    }
  })});
})();
