(()=>{
'use strict';
// Play is child-led. No scores, timers, accounts, analytics or forced transitions.
const $=id=>document.getElementById(id);
const make=(tag,cls,text)=>{
 const node=document.createElement(tag);
 if(cls)node.className=cls;
 if(text!==undefined)node.textContent=text;
 return node;
};
function say(phrase){
 try{
  if(localStorage.getItem('my-world-voice')==='off')return;
 }catch{}
 if(!('speechSynthesis' in window))return;
 try{
  window.speechSynthesis.cancel();
  const msg=new SpeechSynthesisUtterance(phrase);
  msg.lang='en-GB';msg.rate=.88;msg.pitch=1.03;
  window.speechSynthesis.speak(msg);
 }catch{}
}
const activities=[
 {id:'tidy',label:'Tidy up',icon:'🧺'},
 {id:'bubbles',label:'Bubbles',icon:'🫧'},
 {id:'water',label:'Water play',icon:'💧'},
 {id:'snack',label:'Snack',icon:'🍎'},
 {id:'outside',label:'Outside',icon:'🌳'},
 {id:'wash',label:'Wash hands',icon:'🧼'},
 {id:'play',label:'Play',icon:'🧩'},
 {id:'break',label:'Break',icon:'🛋️'},
 {id:'soft-play',label:'Soft play',icon:'🛝'},
 {id:'swim',label:'Swimming',icon:'🏊'},
 {id:'sensory',label:'Sensory room',icon:'✨'},
 {id:'finished',label:'Finished',icon:'🏁'},
 {id:'choose',label:'Choose next',icon:'❔'}
];
const byId=Object.fromEntries(activities.map(a=>[a.id,a]));
let nowId='tidy',nextId='bubbles';
function paintSequence(){
 const now=byId[nowId],next=byId[nextId];
 $('nowPictureIcon').textContent=now.icon;
 $('nowPictureText').textContent=now.label;
 $('nowPicture').setAttribute('aria-label','Now: '+now.label+'. Tap to hear.');
 $('nextPictureIcon').textContent=next.icon;
 $('nextPictureText').textContent=next.label;
 $('nextPicture').setAttribute('aria-label','Next: '+next.label+'. Tap to hear.');
 $('nowChoice').value=nowId;
 $('nextChoice').value=nextId;
}
for(const [id,select] of [['nowChoice',$('nowChoice')],['nextChoice',$('nextChoice')]]){
 for(const task of activities){
  const opt=make('option','',task.label);opt.value=task.id;
  select.append(opt);
 }
 select.addEventListener('change',()=>{
  if(id==='nowChoice')nowId=select.value;
  else nextId=select.value;
  paintSequence();
 });
}
$('nowPicture').addEventListener('click',()=>say('Now, '+byId[nowId].label));
$('nextPicture').addEventListener('click',()=>say('Next, '+byId[nextId].label));
$('saySequence').addEventListener('click',()=>{
 if(nextId==='choose')say('Now, '+byId[nowId].label);
 else say('Now, '+byId[nowId].label+'. Next, '+byId[nextId].label+'.');
});
$('nextNow').addEventListener('click',()=>{
 if(nextId==='choose'){say('Choose what is next');return;}
 nowId=nextId;nextId='choose';
 paintSequence();
 say('Now, '+byId[nowId].label);
});
document.querySelectorAll('[data-now-preset]').forEach(btn=>btn.addEventListener('click',()=>{
 const [now,next]=btn.dataset.nowPreset.split(',');
 if(!byId[now]||!byId[next])return;
 nowId=now;nextId=next;paintSequence();
 say('Now, '+byId[now].label+'. Next, '+byId[next].label+'.');
}));
paintSequence();

// Posting game: one familiar object, two large boxes. A tap is enough;
// no dragging, fine-motor precision or spoken answer is required.
const rounds=[
 {name:'Bubbles',icon:'🫧',other:'Water',otherIcon:'💧'},
 {name:'Teddy',icon:'🧸',other:'Car',otherIcon:'🚗'},
 {name:'Star',icon:'⭐',other:'Ball',otherIcon:'⚽'},
 {name:'Water',icon:'💧',other:'Bubbles',otherIcon:'🫧'},
 {name:'Ball',icon:'⚽',other:'Teddy',otherIcon:'🧸'},
 {name:'Car',icon:'🚗',other:'Star',otherIcon:'⭐'}
];
let round=0,posted=false;
function paintMatch(){
 const data=rounds[round],root=$('matchBoxes');
 posted=false;
 $('matchObject').hidden=false;
 $('matchIcon').textContent=data.icon;
 $('matchName').textContent=data.name;
 $('matchObject').setAttribute('aria-label',data.name+'. Tap to hear the picture name.');
 $('matchFeedback').textContent='Find the same picture.';
 root.replaceChildren();
 const options=[
  {name:data.name,icon:data.icon,correct:true},
  {name:data.other,icon:data.otherIcon,correct:false}
 ];
 if(round%2)options.reverse();
 for(const option of options){
  const button=make('button','match-box');button.type='button';
  button.setAttribute('aria-label','Put in '+option.name+' box');
  button.append(make('span','match-icon',option.icon),make('span','match-box-label',option.name));
  button.addEventListener('click',()=>{
   if(posted)return;
   if(option.correct){
    posted=true;
    button.classList.add('correct');
    $('matchObject').hidden=true;
    $('matchFeedback').textContent='In! '+data.name+'!';
    say(data.name+'. In!');
   }else{
    // Never play a failure sound, remove a turn or show a red cross.
    $('matchFeedback').textContent='Find '+data.name+'.';
    say('Find '+data.name);
   }
  });
  root.append(button);
 }
}
$('matchObject').addEventListener('click',()=>say(rounds[round].name));
$('matchAgain').addEventListener('click',()=>{paintMatch();say(rounds[round].name);});
$('matchNext').addEventListener('click',()=>{
 round=(round+1)%rounds.length;paintMatch();say(rounds[round].name);
});
paintMatch();

// Simple sensory cause-and-effect: optional voice, no continuous animation.
// Water: tap the jug for a visible rise, empty to repeat.
let pours=0;
function paintWater(){
 $('waterFill').style.height=(pours*20)+'%';
 $('waterCount').textContent=pours?String(pours):'';
 $('waterFeedback').textContent=pours===0?'Tap the jug to pour.':
  pours===5?'Full! You can empty it and start again.':'Splash! More water?';
 $('waterPour').setAttribute('aria-label',pours===5?'Cup full. Empty it to pour again.':'Pour water into the cup');
}
$('waterPour').addEventListener('click',()=>{
 if(pours>=5){say('Full');return;}
 pours++;paintWater();
 say(pours===5?'Full!':'Pour!');
});
$('waterEmpty').addEventListener('click',()=>{
 pours=0;paintWater();say('Empty. More water?');
});
paintWater();

// Floating: deliberate, repeatable up/down movement by touching the picture.
for(const button of document.querySelectorAll('[data-float-object]')){
 const name=button.dataset.floatObject;
 button.dataset.up='false';
 button.setAttribute('aria-label',name+'. Tap to float up.');
 button.addEventListener('click',()=>{
  const up=button.dataset.up!=='true';
  button.dataset.up=String(up);
  button.setAttribute('aria-label',name+'. Tap to float '+(up?'down':'up')+'.');
  $('floatFeedback').textContent=name+' goes '+(up?'up!':'down!');
  say(up?'Up!':'Down!');
 });
}
$('floatReset').addEventListener('click',()=>{
 for(const button of document.querySelectorAll('[data-float-object]')){
  button.dataset.up='false';
  button.setAttribute('aria-label',button.dataset.floatObject+'. Tap to float up.');
 }
 $('floatFeedback').textContent='Tap something to make it float.';
 say('Again');
});

// Fizz and foam: bubbles appear gradually, never flash or animate on their own.
let fizzCount=0;
const dots=$('fizzDots');
for(let i=0;i<5;i++){
 const bubble=make('span','fizz-dot');bubble.hidden=true;
 bubble.setAttribute('aria-hidden','true');dots.append(bubble);
}
function paintFizz(){
 [...dots.children].forEach((b,i)=>b.hidden=i>=fizzCount);
 $('fizzFeedback').textContent=fizzCount===0?'Tap to make fizz.':
  fizzCount===5?'Lots of fizz! More?':'Fizz! Bubbles are growing.';
}
$('fizzTap').addEventListener('click',()=>{
 if(fizzCount>=5){say('More fizz?');return;}
 fizzCount++;paintFizz();say('Fizz!');
});
$('fizzAgain').addEventListener('click',()=>{
 fizzCount=0;paintFizz();say('More fizz!');
});
paintFizz();

function showSensory(name){
 for(const section of ['water','float','fizz']){
  $('sensory'+section[0].toUpperCase()+section.slice(1)).hidden=name!==section;
  $('sensory'+section[0].toUpperCase()+section.slice(1)+'Tab')
   .setAttribute('aria-pressed',String(name===section));
 }
}
for(const kind of ['water','float','fizz']){
 $('sensory'+kind[0].toUpperCase()+kind.slice(1)+'Tab').addEventListener('click',()=>showSensory(kind));
}
showSensory('water');
})();
