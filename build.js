(()=>{
'use strict';
const $=id=>document.getElementById(id);
const countWords=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten'];
const colours=[
 {name:'Red',colour:'#ee816a'},
 {name:'Blue',colour:'#78b9f1'},
 {name:'Yellow',colour:'#ffd369'},
 {name:'Green',colour:'#8ed8ac'}
];
const words=[
 {word:'CAT',name:'Cat',picture:'🐱'},
 {word:'DOG',name:'Dog',picture:'🐶'},
 {word:'SUN',name:'Sun',picture:'☀️'},
 {word:'CAR',name:'Car',picture:'🚗'},
 {word:'BUS',name:'Bus',picture:'🚌'},
 {word:'HAT',name:'Hat',picture:'🧢'}
];
const placed=[];
let mode='count',wordIndex=0,lettersBuilt=0,voiceOn=true;
try{voiceOn=localStorage.getItem('my-world-voice')!=='off'}catch{}
function announce(text){
 $(mode==='count'?'countFeedback':'wordFeedback').textContent=text;
}
function speak(text){
 if(!voiceOn)return;
 if(!('speechSynthesis' in window))return;
 try{
  const synth=window.speechSynthesis;
  synth.cancel();
  const utterance=new SpeechSynthesisUtterance(text);
  utterance.lang='en-GB';utterance.rate=.84;utterance.pitch=1.05;
  const voices=synth.getVoices();
  utterance.voice=voices.find(v=>v.lang==='en-GB'&&v.localService)||
   voices.find(v=>v.lang==='en-GB')||voices.find(v=>v.lang.startsWith('en')&&v.localService)||null;
  synth.speak(utterance);
 }catch{}
}
function vibrate(){if(navigator.vibrate)navigator.vibrate(12);}
function soundButton(){
 $('soundToggle').textContent=voiceOn?'🔊 Voice on':'🔇 Voice off';
 $('soundToggle').setAttribute('aria-pressed',String(voiceOn));
 $('soundToggle').setAttribute('aria-label',voiceOn?'Turn speech off':'Turn speech on');
}
function make(tag,className,text){
 const el=document.createElement(tag);
 if(className)el.className=className;
 if(text!==undefined)el.textContent=text;
 return el;
}
function toyBrick(colour,letter){
 const brick=make('span','toy-brick');
 brick.style.setProperty('--brick-color',colour);
 const studs=make('span','studs');studs.setAttribute('aria-hidden','true');
 studs.append(make('i','stud'),make('i','stud'));
 brick.append(studs);
 if(letter!==undefined)brick.append(make('span','brick-letter',letter));
 return brick;
}
function renderWall(){
 const wall=$('wall');wall.replaceChildren();
 for(let row=0;row<Math.ceil(placed.length/2);row++){
  const shelf=make('div','wall-row');
  for(const colour of placed.slice(row*2,row*2+2))shelf.append(toyBrick(colour));
  wall.append(shelf);
 }
 const n=placed.length;
 wall.setAttribute('aria-label',n===0?'Empty building wall':n+' '+(n===1?'brick':'bricks')+' in the wall');
 $('countNumber').textContent=String(n);
 $('countWord').textContent=n?countWords[n]:'Let’s build';
 $('undoBrick').disabled=!n;
 $('resetWall').disabled=!n;
}
function addBrick(colour){
 if(placed.length>=10){
  announce('Ten! A brilliant big wall!');
  speak('Ten! You built a big wall!');
  return;
 }
 placed.push(colour);vibrate();renderWall();
 const n=placed.length;
 const response=n===10?'Ten! You built a wall!':countWords[n]+' '+(n===1?'brick':'bricks')+'!';
 announce(response);
 speak(response);
}
function renderPalette(){
 const palette=$('brickPalette');palette.replaceChildren();
 for(const item of colours){
  const button=make('button','brick-choice');button.type='button';
  button.setAttribute('aria-label','Add '+item.name.toLowerCase()+' brick');
  button.append(toyBrick(item.colour),make('span','',item.name));
  button.addEventListener('click',()=>addBrick(item.colour));
  palette.append(button);
 }
}
function renderPictures(){
 const chooser=$('pictureChoices');chooser.replaceChildren();
 words.forEach((entry,i)=>{
  const b=make('button','picture-choice');b.type='button';
  b.setAttribute('aria-label','Choose '+entry.name);
  b.setAttribute('aria-pressed',String(wordIndex===i));
  b.append(make('span','',entry.picture),make('strong','',entry.name));
  b.addEventListener('click',()=>{
   wordIndex=i;lettersBuilt=0;renderWord();
   announce('Let’s build '+entry.name+'!');
   speak(entry.name);vibrate();
  });
  chooser.append(b);
 });
}
function renderWord(){
 const chosen=words[wordIndex],letters=[...chosen.word];
 $('pictureIcon').textContent=chosen.picture;
 $('pictureName').textContent=chosen.name;
 $('wordPicture').setAttribute('aria-label','Hear the word '+chosen.name);
 const slots=$('letterSlots');slots.replaceChildren();
 letters.forEach((letter,i)=>{
  const done=i<lettersBuilt;
  const slot=make('span','letter-slot'+(done?' filled':i===lettersBuilt?' next':''),
   done?letter:'•');
  if(done)slot.style.setProperty('--brick-color',colours[i%colours.length].colour);
  slot.setAttribute('aria-label',done?letter+' placed':'Letter '+(i+1)+' not placed');
  slots.append(slot);
 });
 slots.setAttribute('aria-label',lettersBuilt+' of '+letters.length+' letters built');
 const lettersTray=$('letterPalette');lettersTray.replaceChildren();
 letters.forEach((letter,i)=>{
  const button=make('button','letter-choice'+(i===lettersBuilt?' current':i<lettersBuilt?' used':''));
  button.type='button';button.setAttribute('aria-label','Letter '+letter);
  button.setAttribute('aria-pressed',String(i<lettersBuilt));
  button.append(toyBrick(colours[i%colours.length].colour,letter));
  button.addEventListener('click',()=>{
   if(i===lettersBuilt){
    lettersBuilt++;vibrate();renderWord();
    if(lettersBuilt===letters.length){
     const message=chosen.name+'! You built '+chosen.word+'!';
     announce('🎉 '+message);speak(message);
    }else{
     announce('Great! Now tap '+letters[lettersBuilt]+'.');speak(letter);
    }
   }else{
    // Every letter can be explored. No penalties, sounds of failure or scores.
    speak(letter);
   }
  });
  lettersTray.append(button);
 });
 renderPictures();
 $('wordFeedback').textContent=lettersBuilt===letters.length?
  '🎉 '+chosen.name+'! Well done!':'Tap the '+letters[lettersBuilt]+' brick.';
}
function setMode(next){
 mode=next;
 $('countPanel').hidden=next!=='count';
 $('wordsPanel').hidden=next!=='words';
 document.querySelectorAll('[data-mode]').forEach(b=>
  b.setAttribute('aria-pressed',String(b.dataset.mode===next)));
}
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{
 setMode(b.dataset.mode);
}));
$('undoBrick').addEventListener('click',()=>{
 if(!placed.length)return;
 placed.pop();renderWall();
 announce(placed.length?countWords[placed.length]+' bricks.':'Your wall is empty.');
 speak(placed.length?countWords[placed.length]:'Zero');
});
$('resetWall').addEventListener('click',()=>{
 placed.length=0;renderWall();announce('Let’s build again!');speak('Let’s build again!');
});
$('wordPicture').addEventListener('click',()=>speak(words[wordIndex].name));
$('nextWord').addEventListener('click',()=>{
 wordIndex=(wordIndex+1)%words.length;
 lettersBuilt=0;renderWord();announce('Let’s build '+words[wordIndex].name+'!');
 speak(words[wordIndex].name);
});
$('resetWord').addEventListener('click',()=>{
 lettersBuilt=0;renderWord();speak(words[wordIndex].name);
});
$('help').addEventListener('click',()=>{announce('Help me, please.');speak('Help me, please.');});
$('stop').addEventListener('click',()=>{announce('Stop, please.');speak('Stop, please.');});
$('soundToggle').addEventListener('click',()=>{
 voiceOn=!voiceOn;
 if(!voiceOn&&'speechSynthesis' in window)window.speechSynthesis.cancel();
 try{localStorage.setItem('my-world-voice',voiceOn?'on':'off')}catch{}
 soundButton();
});
renderPalette();renderWall();renderWord();setMode('count');soundButton();
if('serviceWorker' in navigator&&location.protocol==='https:'){
 navigator.serviceWorker.register('./service-worker.js').catch(()=>{});
}
})();