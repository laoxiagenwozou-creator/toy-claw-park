import test from 'node:test';
import assert from 'node:assert/strict';
import {createPad} from '../web/gamepad.js';
test('standard pad edges, dead zone, analog trigger, right-stick rotation and disconnect',()=>{
  const actions=[],pad={index:0,id:'test',axes:[.04,-.04,0,0],buttons:Array.from({length:16},()=>({value:0}))};
  let source=pad;const input=createPad(v=>actions.push(v),()=>source);
  assert.equal(input.poll(.016).x,0);
  pad.buttons[0].value=1;input.poll(.016);input.poll(.016);pad.buttons[0].value=0;input.poll(.016);
  assert.deepEqual(actions,['primaryDown','primaryUp']);
  for(const i of [1,2,3,4,5,8])pad.buttons[i].value=1;
  pad.buttons[7].value=.37;pad.buttons[15].value=1;
  assert.equal(input.poll(.016).reel,.37);assert.equal(input.poll(.016).x,1);
  assert.deepEqual(actions.slice(2),['back','twitch','depth','prev','next','aquarium']);
  pad.buttons[7].value=0;let value=0;
  for(let i=0;i<50;i++){pad.axes[2]=Math.cos(i*.14);pad.axes[3]=Math.sin(i*.14);value=input.poll(.016,true).reel;}
  assert.ok(value>.9);pad.buttons[0].value=1;input.poll(.016);source=null;
  assert.equal(input.poll(.016).connected,false);assert.equal(actions.at(-1),'cancelCharge');
});
