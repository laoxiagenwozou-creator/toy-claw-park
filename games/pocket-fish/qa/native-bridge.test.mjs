import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source = readFileSync(new URL('../native/Bridge.js', import.meta.url), 'utf8');

function bridge(hasFrontCamera = true) {
  const messages = [];
  const window = {webkit:{messageHandlers:{fish:{postMessage: m => messages.push({...m})}}}};
  runInNewContext(source, {window, hasFrontCamera, setTimeout});
  return {native: window.FishNative, messages};
}

test('native bridge preserves trigger range, axes, and releases the disconnected controller', () => {
  const {native} = bridge(false);
  assert.equal(native.hasCamera, false);
  assert.equal(native.gamepad, null);
  native.updateController({id:'pad', axes:[0.5,-0.8,1,0], buttons:[0,0.33,1], haptics:true});
  assert.deepEqual(native.gamepad.axes, [0.5,-0.8,1,0]);
  assert.equal(native.gamepad.buttons[1].value, 0.33);
  assert.equal(native.gamepad.buttons[2].pressed, true);
  assert.equal(native.gamepad.buttons[0].pressed, false);
  native.updateController(null);
  assert.equal(native.gamepad, null);
});

test('native camera and left/right haptic requests keep distinct channels', async () => {
  const {native, messages} = bridge();
  native.setCameraEnabled(true);
  native.updateController({id:'pad', axes:[], buttons:[], haptics:true});
  await native.gamepad.vibrationActuator.playEffect('dual-rumble',
    {duration:60, weakMagnitude:0.18, strongMagnitude:0.74});
  assert.deepEqual(messages, [{action:'camera',enabled:true},
    {action:'rumble',duration:60,weak:0.18,strong:0.74}]);
  native.updateController({id:'pad', axes:[], buttons:[], haptics:false});
  assert.equal(native.gamepad.vibrationActuator, null);
});
