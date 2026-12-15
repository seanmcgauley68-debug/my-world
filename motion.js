(()=>{
'use strict';
// Visual effects never control game state. Turning them off must never
// disable speech, touch input, communication, or the learning activities.
const $=id=>document.getElementById(id);
const button=$('motionToggle');
if(!button)return;
const storageKey='my-world-motion-v1';
const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
let choice='on';
try{const saved=localStorage.getItem(storageKey);if(saved==='off')choice='off';}catch{}
let enabled=false;
const timers=new WeakMap();
const activeEffects=new Set();

function motionEnabled(){return enabled&&!reduced?.matches;}
function updateToggle(){
 enabled=choice==='on'&&!reduced?.matches;
 document.documentElement.dataset.myworldMotion=enabled?'on':'off';
 button.setAttribute('aria-pressed',String(enabled));
 button.textContent=enabled?'✨ Motion on':'⏸ Motion off';
 button.setAttribute('aria-label',enabled?'Pause sensory animations':'Turn sensory animations on');
 button.disabled=!!reduced?.matches;
 button.title=reduced?.matches?'Movement is disabled by the device’s reduced-motion setting.':
  enabled?'Tap to pause all motion':'Tap for gentle animation';
 if(!enabled){
  for(const node of activeEffects)node.remove();
  activeEffects.clear();
  document.querySelectorAll('.mw-pouring,.mw-fizzing,.mw-card-tap,.mw-brick-land,.mw-word-complete,.mw-just-changed')
   .forEach(el=>el.classList.remove('mw-pouring','mw-fizzing','mw-card-tap','mw-brick-land','mw-word-complete','mw-just-changed'));
 }
}
button.addEventListener('click',()=>{
 if(reduced?.matches)return;
 choice=enabled?'off':'on';
 try{localStorage.setItem(storageKey,choice)}catch{}
 updateToggle();
});
if(reduced?.addEventListener)reduced.addEventListener('change',updateToggle);
updateToggle();

function playOnce(el,cls,ms=650){
 if(!motionEnabled()||!el)return;
 const old=timers.get(el);
 if(old)clearTimeout(old);
 el.classList.remove(cls);
 void el.offsetWidth; // Allow repeated taps to restart a single gentle effect.
 el.classList.add(cls);
 timers.set(el,setTimeout(()=>{el.classList.remove(cls);timers.delete(el)},ms));
}
function transient(el,ms=1000){
 activeEffects.add(el);
 const remove=()=>{activeEffects.delete(el);el.remove();};
 el.addEventListener('animationend',remove,{once:true});
 setTimeout(remove,ms); // Cleanup even when the tab loses focus.
}
function bubbleBurst(e){
 const target=e.target.closest?.('.bubble');
 if(!target||!motionEnabled())return;
 const scene=$('bubbleScene'),box=target.getBoundingClientRect(),bounds=scene.getBoundingClientRect();
 if(!box.width||!box.height)return;
 const ring=document.createElement('span');
 ring.className='mw-pop-ring';
 ring.setAttribute('aria-hidden','true');
 ring.style.left=(box.left-bounds.left+box.width/2)+'px';
 ring.style.top=(box.top-bounds.top+box.height/2)+'px';
 scene.append(ring);
 transient(ring,900);
}
$('bubbleScene').addEventListener('click',bubbleBurst,true);

// Animate only the brick that has just been added, not the whole wall.
let bricksCount=0;
$('buildColours').addEventListener('click',()=>{
 const count=$('buildWall').querySelectorAll('.build-brick').length;
 if(count>bricksCount){
  const bricks=$('buildWall').querySelectorAll('.build-brick');
  playOnce(bricks[bricks.length-1],'mw-brick-land',490);
  if(count===10)playOnce($('buildCountFeedback'),'mw-word-complete',700);
 }
 bricksCount=count;
});
for(const id of ['buildUndo','buildRestart']){
 $(id).addEventListener('click',()=>{
  bricksCount=$('buildWall').querySelectorAll('.build-brick').length;
 });
}
let currentLetters=0;
$('buildLetters').addEventListener('click',()=>{
 const slots=$('buildSlots').querySelectorAll('.build-slot.filled');
 if(slots.length>currentLetters){
  playOnce(slots[slots.length-1],'mw-brick-land',490);
  if(slots.length===3)playOnce($('buildWordFeedback'),'mw-word-complete',700);
 }
 currentLetters=slots.length;
});
for(const id of ['buildNext','buildRetry','buildPictures']){
 $(id).addEventListener('click',()=>{currentLetters=$('buildSlots').querySelectorAll('.build-slot.filled').length;});
}
$('cards').addEventListener('click',e=>{
 const picture=e.target.closest?.('.card')?.querySelector('.picture');
 if(picture)playOnce(picture,'mw-card-tap',570);
});
$('core').addEventListener('click',e=>{
 const picture=e.target.closest?.('.core-button')?.querySelector('.picture');
 if(picture)playOnce(picture,'mw-card-tap',570);
});

// A quiet pulse marks a changed now/next picture, never an automatic
// countdown, flashing scene or forced transition.
function sequenceChange(){
 playOnce($('nowPicture'),'mw-just-changed',650);
 playOnce($('nextPicture'),'mw-just-changed',650);
}
for(const id of ['nowChoice','nextChoice']){
 $(id).addEventListener('change',sequenceChange);
}
for(const id of ['nextNow','saySequence']){
 if(id==='nextNow')$(id).addEventListener('click',sequenceChange);
}
for(const b of document.querySelectorAll('[data-now-preset]')){
 b.addEventListener('click',sequenceChange);
}

// The original matching logic handles correct/incorrect choices. A temporary
// picture travels into the correct box, using only the genuine selected icon.
$('matchBoxes').addEventListener('click',e=>{
 if(!motionEnabled())return;
 const box=e.target.closest?.('.match-box');
 if(!box)return;
 const correctLabel='Put in '+$('matchName').textContent+' box';
 if(box.getAttribute('aria-label')!==correctLabel)return;
 if($('matchObject').hidden)return; // No replay after a completed round.
 const from=$('matchIcon').getBoundingClientRect();
 const to=box.getBoundingClientRect();
 if(!from.width||!to.width)return;
 const ghost=document.createElement('span');
 ghost.className='posting-ghost';
 ghost.setAttribute('aria-hidden','true');
 ghost.textContent=$('matchIcon').textContent;
 ghost.style.left=(from.left+from.width/2-36)+'px';
 ghost.style.top=(from.top+from.height/2-36)+'px';
 ghost.style.setProperty('--mw-dx',(to.left+to.width/2-from.left-from.width/2)+'px');
 ghost.style.setProperty('--mw-dy',(to.top+to.height/2-from.top-from.height/2)+'px');
 document.body.append(ghost);
 transient(ghost,1050);
},true);

// A short flowing stream accompanies the existing visible filling-cup state.
const waterScene=$('waterPour').closest('.sensory-scene');
const stream=document.createElement('span');
stream.className='pour-stream';
stream.setAttribute('aria-hidden','true');
waterScene.append(stream);
let lastWaterHeight='0%';
$('waterPour').addEventListener('click',()=>{
 const height=$('waterFill').style.height||'0%';
 $('waterFill').classList.toggle('mw-has-water',height!=='0%');
 if(height!==lastWaterHeight){
  playOnce(waterScene,'mw-pouring',790);
  lastWaterHeight=height;
 }
});
$('waterEmpty').addEventListener('click',()=>{
 lastWaterHeight='0%';
 $('waterFill').classList.remove('mw-has-water');
 waterScene.classList.remove('mw-pouring');
});

// Float is animated through existing data-up on each large tap. No extra
// controls, timers or actions are needed for the child.

// The foam level tracks the same five fizz taps as the original game.
const beaker=$('fizzTap');
const foam=document.createElement('span');
foam.className='foam-cloud';
foam.setAttribute('aria-hidden','true');
beaker.append(foam);
let lastFizzCount=0;
function updateFoam(){
 const count=[...$('fizzDots').children].filter(dot=>!dot.hidden).length;
 foam.style.height=(Math.min(count,5)*13)+'%';
 if(count>lastFizzCount)playOnce(beaker,'mw-fizzing',590);
 lastFizzCount=count;
}
$('fizzTap').addEventListener('click',updateFoam);
$('fizzAgain').addEventListener('click',()=>{
 lastFizzCount=0;
 foam.style.height='0%';
 beaker.classList.remove('mw-fizzing');
});
updateFoam();
})();
