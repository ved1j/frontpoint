'use strict';
// Skies. dir: towards the sun or moon; cov: cloud overhead; sea: height of the cloud sea; alt: camera height;
// haze: dust and moisture; E: light source strength; key: how bright the exposure sits; fog: local mist
const THEMES = {
  dawn:  {dir:[-.72,.13,.62],cov:.42,sea:-190,alt:60, haze:1.5,E:1,key:0.576,fog:.006,night:0,storm:0},
  noon:  {dir:[.5,.72,.52],  cov:.5, sea:-230,alt:120,haze:1.0,E:1,key:0.64,fog:.004,night:0,storm:0},
  gold:  {dir:[.78,.24,.5],  cov:.45,sea:-270,alt:200,haze:1.8,E:1,key:0.608,fog:.006,night:0,storm:0},
  dusk:  {dir:[-.82,.055,.5],cov:.62,sea:-300,alt:280,haze:2.1,E:1,key:0.48,fog:.007,night:0,storm:0},
  night: {dir:[.45,.6,.5],   cov:.32,sea:-340,alt:360,haze:1.0,E:.02,key:0.25,fog:.010,night:1,storm:0},
  storm: {dir:[.3,.8,.5],    cov:.9, sea:-300,alt:430,haze:3.0,E:1,key:0.48,fog:.055,night:0,storm:1},
  summit:{dir:[-.66,.16,.6], cov:.36,sea:-300,alt:470,haze:1.4,E:1,key:0.592,fog:.004,night:0,storm:0}
};
/* bands: [height, thickness, slope] rock belts that need a leap.
   lines: [height, speaker, text, weather it needs] radio chatter. wx: the weather the story brings. */
const LEVELS = [
 {name:'The Shelf',h:55,theme:'dawn',seed:11,rock:.3,brittle:0,bands:[[36,1.6,.05]],screws:2,par:75,
  brief:'Station Nine sits on the summit of Mount Karsk. It went silent four days ago, and the road up is watched. The north face is not, because nobody climbs the north face.',
  cache:{y:24,dx:3.2,log:'Tin 1. A ration card and a note: “If you find these, you came up the wrong way too. E. Marsh, winter survey.”'},
  lines:[[1,'Dahl','I’ll lead. Put your picks where mine went.'],[14,'Dahl','That’s it. Swing, pull, breathe.'],[30,'Dahl','Rock belt ahead. Steel won’t bite rock, so you’ll have to jump it.'],[47,'Dahl','Ledge is just above me. Nice and steady.']]},
 {name:'Blue Couloir',h:72,theme:'noon',seed:27,rock:.45,brittle:.45,bands:[[50,1.7,-.08]],ice:7.5,screws:3,par:95,
  brief:'The sun has been on the couloir all morning. The chalk-white ice is rotten, and pieces of the upper wall have started coming down.',
  cache:{y:41,dx:-3.4,log:'Tin 2. “Day three. Something is broadcasting from the top. It repeats every ninety seconds. It isn’t us.”'},
  lines:[[1,'Dahl','White ice is rotten. It’ll hold you for a second, maybe two.'],[12,'Dahl','Ice! Move out from under it!'],[34,'Base','Rope team, Base. You’re the only heat on that wall. Keep it that way.'],[60,'Dahl','I can see the shoulder. Keep moving.']]},
 {name:'Flyover',h:82,theme:'gold',seed:43,rock:.5,brittle:.35,bands:[[28,1.8,.1],[60,1.9,-.1]],ice:12,jets:[16,44,68],screws:3,par:115,
  brief:'Patrol jets run a circuit past the ridge. They won’t see two climbers. The wall will feel them, though, and so will you.',
  cache:{y:52,dx:3.5,log:'Tin 3. “We answered the broadcast. It used our names.”'},
  lines:[[1,'Base','Two fast movers on a circuit near you. Expect noise.'],[14,'Dahl','Hear that? Both picks in. Now.'],[40,'Dahl','They’re coming round again.'],[74,'Dahl','I liked it better when it was just the ice trying to kill us.']]},
 {name:'Broken Steps',h:84,theme:'dusk',seed:58,rock:.55,brittle:.5,bands:[[14,1.9,.12],[27,2,-.14],[41,2.1,.14],[55,2.1,-.1],[70,2.2,.1]],ice:13,gust:11,wx:['wind'],screws:3,par:125,
  brief:'An old rockfall cut the face into steps. There is no line around them. You go up by leaving the wall and hoping it’s still there when you come back.',
  cache:{y:48,dx:-3.5,log:'Tin 4. “Marsh thinks the station is empty. I heard someone breathing between the words.”'},
  lines:[[1,'Dahl','Five steps. Jump, swing, don’t think about it.'],[22,'Dahl','Wind’s picking up. Get both picks in when it hits.','wind'],[45,'Base','Weather’s closing. You have one night to make the summit.'],[76,'Dahl','That’s the last step. Remind me never to do that again.']]},
 {name:'Searchlight',h:88,theme:'night',seed:71,rock:.5,brittle:.45,bands:[[38,1.9,.08],[66,2,-.08]],light:1,ice:16,screws:3,par:150,
  brief:'Somebody at the station is awake after all. A drone is working the upper face with a lamp. It looks for movement, so when the light finds you, be ice.',
  cache:{y:57,dx:3.4,log:'Tin 5. “The lamp isn’t looking for intruders. It’s looking for the ones who left.”'},
  lines:[[1,'Dahl','Drone. If the light’s on you, don’t move. Not a finger.'],[20,'Dahl','Wait for it to pass. Then go.'],[48,'Base','…team, Base. We’re hearing the broadcast now too. It’s… wait one.'],[52,'Dahl','Base? Base, say again.'],[80,'Dahl','Lost them. It’s just us now.']]},
 {name:'Whiteout',h:104,theme:'storm',seed:90,rock:.5,brittle:.55,bands:[[24,2,.1],[52,2.1,-.12]],ice:11,gust:12,wx:['snow','wind','fog','cloud'],jets:[38],screws:4,par:175,finale:86,
  brief:'A hundred metres left, and the storm got here first. Station Nine is above you. Whatever has been calling from it knows you’re close.',
  cache:{y:66,dx:-3.3,log:'Tin 6. “It was never calling for help. It was telling people to stay down. Go home. Please.”'},
  lines:[[1,'Dahl','Can’t see my own hands. Follow the rope.','fog'],[30,'Dahl','Still with me? Good. Don’t make me climb this alone.'],[60,'Radio','…do not… come up… do not…'],[63,'Dahl','You heard that. Tell me you heard that.'],[80,'Dahl','I can see the lip! Twenty metres!']]}
];
const ENDING = 'The storm breaks as you stand up. Station Nine is dark, its door open, one lamp still burning. On the desk, a microphone is live, and the logbook beside it is signed by E. Marsh, dated this morning. Dahl picks up the handset. “This is Station Nine,” she says. “We’re here. Who else is on the wall?”';
const GEAR = [
 {id:'picks',name:'Forged picks',txt:'Rotten ice holds 40% longer per level.'},
 {id:'gloves',name:'Heated gloves',txt:'20% more grip per level.'},
 {id:'shaft',name:'Long shafts',txt:'7% more reach per level.'},
 {id:'boots',name:'Mono-point crampons',txt:'Leaps carry 6% further per level.'},
 {id:'rack',name:'Bigger rack',txt:'One more ice screw per level.'},
 {id:'rope',name:'Thicker rope',txt:'Survive one more fall per level.'}
];
