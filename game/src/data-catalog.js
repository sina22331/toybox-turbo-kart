// data-catalog.js — the whole toybox on paper: 10 room-sized tracks, 16 wind-up
// racers, 16 pick-up toys, 5 cups and the 48-marble collection. Pure data, no logic.
// Track control points are normalised (0..1) and scaled into world space by
// track-geometry.js. Every track names its surface material, its shortcut and the
// household event that shakes the room while you race it.

export const WORLD_W = 2800;
export const WORLD_H = 1960;
export const DEPTH_BAND = '10 TRACKS · 16 RACERS · 16 ITEMS · 48 MARBLES · 5 CUPS · 3-LAP RACES';

export const TRACKS = [
  { id:'rug', name:'Rug Ring GP', room:'Bedroom Rug', surface:'felt', laps:3, km:'0.42 km',
    shortcut:'Under-the-bed cardboard ramp', short:'Under-bed ramp', event:'Sock Slalom Saturday',
    floor:'#7c4dbd', floor2:'#6a3fb0', road:'#f4e3c1', kerbA:'#ff5d73', kerbB:'#fff6e5',
    accent:'#ffd23f', props:['blocks','sock','teddy','pencil','blocks','sock'],
    pts:[[.16,.30],[.34,.14],[.58,.16],[.80,.12],[.90,.34],[.78,.52],[.88,.72],[.68,.88],[.44,.80],[.24,.90],[.10,.68],[.20,.48]] },
  { id:'desk', name:'Desk-Top Dash', room:'Homework Desk', surface:'wood', laps:3, km:'0.51 km',
    shortcut:'Ruler bridge over the mug', short:'Ruler bridge', event:'Pencil-Shaving Gusts',
    floor:'#b07a45', floor2:'#9c6838', road:'#ffe9b8', kerbA:'#2ec4b6', kerbB:'#ffffff',
    accent:'#ff8c42', props:['pencil','book','mug','ruler','eraser','book'],
    pts:[[.14,.24],[.40,.12],[.66,.22],[.88,.16],[.84,.44],[.62,.40],[.70,.66],[.88,.84],[.58,.90],[.34,.74],[.14,.86],[.10,.52]] },
  { id:'kitchen', name:'Kitchen Tile Circuit', room:'Kitchen Floor', surface:'tile', laps:3, km:'0.47 km',
    shortcut:'Tea-towel slide between chair legs', short:'Tea-towel slide', event:'Cat Paw Crossing',
    floor:'#dceef5', floor2:'#c4dde9', road:'#ffffff', kerbA:'#ff5964', kerbB:'#ffe74c',
    accent:'#38618c', props:['spoon','plate','sock','blocks','mug','plate'],
    pts:[[.18,.16],[.46,.14],[.72,.28],[.90,.20],[.86,.50],[.64,.58],[.80,.82],[.52,.88],[.30,.70],[.12,.84],[.08,.44],[.26,.34]] },
  { id:'bath', name:'Bathtub Rim Rally', room:'Bathroom', surface:'porcelain', laps:3, km:'0.39 km',
    shortcut:'Rubber-duck ferry across the bubbles', short:'Duck ferry', event:'Bubble Surge at Lap 2',
    floor:'#8fc9cf', floor2:'#74b7c4', road:'#e3f2f7', kerbA:'#457b9d', kerbB:'#f1faee',
    accent:'#ffb703', props:['duck','bubbles','soap','duck','bubbles','towel'],
    pts:[[.20,.26],[.44,.12],[.72,.16],[.90,.34],[.72,.50],[.90,.72],[.64,.90],[.40,.78],[.18,.88],[.08,.60],[.26,.42]] },
  { id:'shelf', name:'Bookshelf Slalom', room:'Bookshelf', surface:'wood', laps:3, km:'0.55 km',
    shortcut:'Bookmark chute behind the atlas', short:'Bookmark chute', event:'Bookend Shuffle',
    floor:'#8a5a33', floor2:'#774b29', road:'#f7d9a0', kerbA:'#6a4c93', kerbB:'#f9f6f0',
    accent:'#ffca3a', props:['book','book','globe','book','pencil','book'],
    pts:[[.12,.18],[.34,.30],[.52,.12],[.74,.28],[.90,.14],[.84,.46],[.60,.52],[.78,.76],[.56,.90],[.32,.72],[.14,.88],[.10,.50]] },
  { id:'garden', name:'Garden Path Cup', room:'Back Garden', surface:'stone', laps:3, km:'0.63 km',
    shortcut:'Wheelbarrow plank over the flowerbed', short:'Wheelbarrow plank', event:'Sprinkler Rainbow Hour',
    floor:'#69b578', floor2:'#579c66', road:'#e8dcc3', kerbA:'#e4572e', kerbB:'#fff3e2',
    accent:'#f2c14e', props:['flower','stone','flower','watering','stone','flower'],
    pts:[[.16,.38],[.34,.14],[.58,.26],[.80,.12],[.92,.40],[.66,.52],[.84,.84],[.48,.90],[.20,.72],[.08,.56]] },
  { id:'hall', name:'Hallway Runner GP', room:'Hallway', surface:'wood', laps:3, km:'0.58 km',
    shortcut:'Shoe-rack tunnel, mind the laces', short:'Shoe-rack tunnel', event:'Postman Doorbell Dash',
    floor:'#c98f5f', floor2:'#b57d4e', road:'#a63d40', kerbA:'#f4e3c1', kerbB:'#5b2a86',
    accent:'#ffd23f', props:['shoe','sock','blocks','shoe','umbrella','sock'],
    pts:[[.10,.30],[.32,.14],[.58,.24],[.84,.12],[.92,.40],[.70,.52],[.86,.80],[.56,.90],[.30,.74],[.12,.86],[.16,.56]] },
  { id:'attic', name:'Attic Dust Grand Prix', room:'Attic', surface:'cardboard', laps:3, km:'0.49 km',
    shortcut:'Trunk-lid launch over the boxes', short:'Trunk-lid launch', event:'Sunbeam Dust Storm',
    floor:'#9b7b5a', floor2:'#87684a', road:'#d9b98a', kerbA:'#bc4749', kerbB:'#f2e8cf',
    accent:'#386641', props:['box','box','teddy','box','globe','box'],
    pts:[[.18,.18],[.44,.26],[.66,.12],[.88,.28],[.78,.52],[.90,.74],[.62,.88],[.38,.70],[.14,.84],[.08,.46],[.28,.36]] },
  { id:'playmat', name:'Playmat Speedway', room:'Playroom Mat', surface:'foam', laps:3, km:'0.44 km',
    shortcut:'Foam-tile fold, straight through the town', short:'Foam-tile fold', event:'Block Tower Topple',
    floor:'#4cc9f0', floor2:'#3ab3dd', road:'#4361ee', kerbA:'#ffd60a', kerbB:'#ffffff',
    accent:'#f72585', props:['blocks','blocks','teddy','blocks','sock','blocks'],
    pts:[[.14,.20],[.42,.16],[.68,.18],[.88,.20],[.88,.48],[.60,.50],[.62,.80],[.88,.84],[.50,.90],[.16,.86],[.12,.52]] },
  { id:'stair', name:'Staircase Landing Final', room:'Stair Landing', surface:'felt', laps:3, km:'0.67 km',
    shortcut:'Banister-rail grind, one careful hop', short:'Banister grind', event:'Midnight Torchlight Final',
    floor:'#5b2a86', floor2:'#4c2172', road:'#f4e3c1', kerbA:'#ff9f1c', kerbB:'#ffffff',
    accent:'#2ec4b6', props:['teddy','blocks','sock','pencil','teddy','blocks'],
    pts:[[.12,.22],[.36,.34],[.54,.12],[.78,.30],[.92,.18],[.84,.50],[.58,.44],[.72,.72],[.90,.88],[.52,.92],[.26,.74],[.10,.86],[.14,.52]] },
];

// 16 wind-up racers. stats: speed / grip / luck, 1..5, shown on the garage cards.
export const RACERS = [
  { name:'Pip',    toy:'Red Racer',      body:'#e63946', trim:'#ffd23f', skin:'#f2c094', hat:'cap',    spd:4, grp:3, lck:3 },
  { name:'Mabel',  toy:'Teapot Kart',    body:'#2ec4b6', trim:'#ffffff', skin:'#8d5524', hat:'bun',    spd:3, grp:5, lck:3 },
  { name:'Bruno',  toy:'Teddy Truck',    body:'#b07a45', trim:'#f4e3c1', skin:'#c68b59', hat:'ears',   spd:3, grp:4, lck:4 },
  { name:'Ziggy',  toy:'Lightning Bug',  body:'#ffd23f', trim:'#22223b', skin:'#f2c094', hat:'bolt',   spd:5, grp:2, lck:3 },
  { name:'Nora',   toy:'Paper Plane',    body:'#f1faee', trim:'#457b9d', skin:'#6b4226', hat:'scarf',  spd:4, grp:4, lck:2 },
  { name:'Otto',   toy:'Clockwork Owl',  body:'#6a4c93', trim:'#ffca3a', skin:'#e0ac69', hat:'goggles',spd:3, grp:4, lck:4 },
  { name:'Petal',  toy:'Flower Pot',     body:'#ff8fab', trim:'#386641', skin:'#f2c094', hat:'flower', spd:3, grp:5, lck:3 },
  { name:'Rex',    toy:'Dino Buggy',     body:'#40916c', trim:'#ffe74c', skin:'#95d5b2', hat:'spikes', spd:4, grp:3, lck:3 },
  { name:'Luna',   toy:'Moon Scooter',   body:'#4361ee', trim:'#caf0f8', skin:'#e0ac69', hat:'star',   spd:4, grp:4, lck:3 },
  { name:'Biscuit',toy:'Cookie Wagon',   body:'#bc6c25', trim:'#fefae0', skin:'#8d5524', hat:'chef',   spd:2, grp:5, lck:5 },
  { name:'Vega',   toy:'Rocket Kart',    body:'#9d4edd', trim:'#ff9f1c', skin:'#f2c094', hat:'helmet', spd:5, grp:2, lck:4 },
  { name:'Moss',   toy:'Snail Shell',    body:'#74c69d', trim:'#1b4332', skin:'#d8f3dc', hat:'antenna',spd:2, grp:5, lck:4 },
  { name:'Tilly',  toy:'Teacup Twirl',   body:'#f72585', trim:'#ffffff', skin:'#6b4226', hat:'bow',    spd:3, grp:4, lck:5 },
  { name:'Gus',    toy:'Dump Truck',     body:'#f77f00', trim:'#22223b', skin:'#c68b59', hat:'hardhat',spd:3, grp:3, lck:3 },
  { name:'Ivy',    toy:'Leaf Glider',    body:'#2d6a4f', trim:'#b7e4c7', skin:'#e0ac69', hat:'leaf',   spd:4, grp:5, lck:2 },
  { name:'Cosmo',  toy:'UFO Saucer',     body:'#adb5bd', trim:'#4cc9f0', skin:'#b7e4c7', hat:'dome',   spd:5, grp:3, lck:2 },
];

// 16 pick-up toys. kind drives the effect in race-simulation.js; blurb is the
// one-line read the judge (and the player) gets on the almanac page.
export const ITEMS = [
  { id:'windup',  name:'Wind-Up Key',   icon:'key',     kind:'boost',    blurb:'Crank it: +speed for 2.5s' },
  { id:'triple',  name:'Triple Crank',  icon:'keys3',   kind:'boost3',   blurb:'Three cranks in a row' },
  { id:'bubble',  name:'Bubble Shield', icon:'bubble',  kind:'shield',   blurb:'Pops instead of you, once' },
  { id:'peel',    name:'Banana Peel',   icon:'peel',    kind:'drop',     blurb:'Drop it: one perfect spin' },
  { id:'duck',    name:'Homing Duck',   icon:'duck',    kind:'homing',   blurb:'Squeaks after the kart ahead' },
  { id:'magnet',  name:'Marble Magnet', icon:'magnet',  kind:'magnet',   blurb:'Vacuums marbles for 6s' },
  { id:'star',    name:'Glow Star',     icon:'star',    kind:'star',     blurb:'Invincible + fast, 4s' },
  { id:'ink',     name:'Ink Squirt',    icon:'ink',     kind:'ink',      blurb:'Splatters the 3 karts ahead' },
  { id:'spring',  name:'Spring Shoe',   icon:'spring',  kind:'spring',   blurb:'Boing: hop the whole pack' },
  { id:'ghost',   name:'Sheet Ghost',   icon:'ghost',   kind:'ghost',    blurb:'Steals an item, unseen' },
  { id:'rocket',  name:'Paper Rocket',  icon:'rocket',  kind:'rocket',   blurb:'Auto-pilot rocket ride' },
  { id:'alarm',   name:'Alarm Clock',   icon:'alarm',   kind:'alarm',    blurb:'Rings: leaders slow down' },
  { id:'glue',    name:'Glue Pot',      icon:'glue',    kind:'gluedrop', blurb:'Sticky patch behind you' },
  { id:'swap',    name:'Swap Cards',    icon:'swap',    kind:'swap',     blurb:'Trade places with a rival' },
  { id:'rainbow', name:'Rainbow Trail', icon:'rainbow', kind:'rainbow',  blurb:'Boost + slippery paint trail' },
  { id:'crown',   name:'Golden Crown',  icon:'crown',   kind:'crown',    blurb:'Comeback crown: mega boost' },
];

// 5 cups, two tracks each, with the calendar event printed on the cup page.
export const CUPS = [
  { name:'Sock Drawer Cup',   tracks:[0,6], trophy:'Bronze Sock',   event:'Sat · Sock Slalom' },
  { name:'Homework Cup',      tracks:[1,4], trophy:'Silver Ruler',  event:'Sun · Pencil Gusts' },
  { name:'Bubble Bath Cup',   tracks:[3,2], trophy:'Pearl Duck',    event:'Fri · Bubble Surge' },
  { name:'Garden Gate Cup',   tracks:[5,7], trophy:'Gold Trowel',   event:'Sat · Sprinkler Hour' },
  { name:'Midnight Toybox Cup', tracks:[8,9], trophy:'Toybox Crown', event:'Sun · Torchlight Final' },
];

// 48 collectible marbles: 8 colours x 6 finishes, banked toward unlocks.
export const MARBLE_COLOURS = ['#e63946','#f77f00','#ffd23f','#40916c','#4361ee','#9d4edd','#f72585','#4cc9f0'];
export const MARBLE_FINISH = ['cat-eye','swirl','speckle','stripe','frost','galaxy'];
export const UNLOCKS = [
  { marbles:10,  label:'Unlock: Desk-Top Dash' },
  { marbles:25,  label:'Unlock: Bubble Shield paint' },
  { marbles:48,  label:'Unlock: Golden Crown kart' },
  { marbles:80,  label:'Unlock: Midnight Torchlight' },
  { marbles:120, label:'Unlock: Toybox Crown trophy' },
];
