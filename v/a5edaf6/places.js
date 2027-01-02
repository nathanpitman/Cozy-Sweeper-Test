// Everything that belongs to one street and not to the game: where it is, what stands there and what it is called.
// To add a street, add an entry here, put its data in data/<id>/ and site/<id>/, and see the checklist in docs/map-rules.md.
// Roads and paths (c) OpenStreetMap contributors, ODbL. Tree canopy: National Trees Outside Woodland Map v1 (c) Forestry Commission 2025, OGL v3.
// All positions are in metres (x east, y south). Lines are "M x y L x y ..." and outlines "x,y x,y ...".
// waits: where the sweeper is parked on the title screen: metres past the van, how far across the road to look for the nearest kerb, 1 to face back the way it came
// power: electricity substations, as x, y, hut or box (see substations.js), and the angle of its walls. The Bracknell ones are SSEN's, Parwich's is OpenStreetMap's (see docs/quintilis-inputs.md)
// ways are named E and W (the main road's first and second part), r2, p0, t1 (road, path or track by number)
export const places = {
  quintilis: {
    greener: { borders: .3 },   // made-up planting on top of what the survey finds (see greenery.js)
    power: [[253.6, 208.1, 'hut', 1.19]],
    oneFence: true, id: 'quintilis', name: 'Quintilis', town: 'Bracknell', key: 'quintilis-demo', centre: [235, 290],
    words: 'acorn birch conker maple hazel robin badger bramble willow pippin crumble teapot biscuit mitten puddle hedgehog rowan beech custard bobble bonfire toffee wellie pumpkin',
    sides: [1, 2, 1, 1, 2],                                    // which round each road belongs to, in the order of streets.js
    tracks: "M299 452L279 434L259 401L256 399L246 392L242 389L239 366L246 325L249 307L241 287L249 248L254 230M256 399L256 389L261 369L264 363L270 359M246 392L241 399L240 403L237 404L233 406L224 405L212 405.8L200 405.6L194.5 407.5L191.3 412.5L187.4 423.5L184.6 432L185.4 436L188 438",
    outer: [["M81 407L94 375L107 342L125 297L151 243L178 184L214 108L233 72L250 42", 3.6], ["M96 517L127 512L180 502L192 500L258 488L308 480L365 469L420 458", 3.2], ["M215 12L261 41L293 62L321 79L336 89L365 109L410 140", 3.0]],
    stream: "M291 464L287 461L274 452L260 443L250 433L241 418L235 405L233 375L233 339L238 298L243 259L246 249L245 240",
    woods: ["214,473 221,455 228,436 214,418 194,401 211,343 201,294 215,264 231,256 239,238 256,237 253,247 252,251 245,284 252,312 277,299 264,340 264,357 273,385 286,405 283,417 298,438 332,424 365,425 365,464 334,470 207,493", "252,42 226,91 100,378 76,480 85,471 103,439 143,308 221,148 260,70 267,59 269,54", "77,495 85,471 97,476 150,496 164,481 214,473 207,493 147,503 119,506 91,502"],
    playArea: "250,367 246,388 253,394 255,385 259,369",
    // larger canopy patches, outlines simplified on the sweeping plan
    canopies: "M325 411L318 405L318 402L324 398L325 393L334 394L335 412L325 413ZM182 478L185 470L194 473L202 471L214 458L207 476ZM216 429L207 421L187 415L182 410L182 405L185 403L189 407L218 419L221 424L219 431ZM347 475L342 472L338 477L317 481L315 475L349 468L350 475ZM306 436L312 429L311 425L315 422L324 426L325 413L329 412L335 412L334 417L343 418L354 413L356 420L361 417L369 417L371 414L378 415L381 412L384 419L390 417L399 420L330 422L305 442L300 435ZM205 341L201 341L200 327L196 324L196 319L192 315L193 310L197 307L203 319L208 345ZM192 291L190 283L195 278L195 269L199 272L205 270L195 295L195 303L191 300ZM180 249L177 261L171 265L168 285L161 292L184 228L188 237ZM170 214L170 208L180 191L173 208L183 213L181 223L166 216L155 241L155 230L162 223L165 215ZM224 248L223 241L233 235L241 234L246 238L249 249L248 251L246 241L241 237L232 242L221 255ZM277 330L283 331L285 336L279 346L275 344L274 339ZM256 214L260 208L265 209L268 214L274 216L274 224L263 231ZM338 105L344 101L350 102L349 108L353 111L351 117L344 120L338 114ZM147 443L155 438L162 439L165 443L165 450L158 462L157 473L151 472L146 465L144 458ZM301 323L316 312L313 308L308 313L304 312L305 306L309 303L307 299L314 292L313 276L309 270L315 264L322 266L324 272L330 270L327 264L335 265L339 277L351 278L350 281L338 284L337 298L327 291L329 286L325 286L320 294L319 302L324 314L321 321L325 325L322 333L322 351L324 353L331 350L344 351L347 344L351 347L361 345L368 347L373 335L381 337L384 333L386 337L385 349L382 354L376 353L374 349L367 354L356 352L353 357L344 354L331 361L330 370L336 380L331 382L332 386L328 388L326 373L320 366L316 365L317 362L322 361L321 355L314 352L310 355L312 351L305 342L305 334L301 332ZM306 208L318 205L321 213L318 222L321 227L317 231L319 233L318 250L315 254L308 248L315 242L312 238L312 224L307 216ZM283 204L286 197L289 197L295 207L289 205L286 208L289 216L281 220L278 207ZM326 191L325 184L329 178L326 174L326 168L328 168L330 175L333 175L334 167L342 164L339 156L341 153L340 149L343 148L349 158L348 164L342 166L342 171L336 181L338 186L342 186L345 191L352 187L354 204L350 207L342 205L337 210L335 219L327 215L325 209L327 201L323 201L322 196Z",
    singleTrees: [[189,385,5.1],[125,386,5.7],[203,365,5],[289,420,5.7],[269,365,4.3],[267,336,2.5],[278,302,3.6],[138,344,2.3],[147,316,4.8],[159,300,2.3],[157,221,2],[185,179,2.6],[192,163,3.1],[205,136,2.3],[201,125,2],[213,119,2],[217,90,4.2],[179,438,3.7],[157,426,2.1],[160,404,2.1],[161,363,2.8],[302,400,2.8],[299,393,4.4],[170,338,2],[170,290,3.9],[180,266,2.3],[236,180,3],[316,259,2.9],[255,241,3.7],[265,238,2.5],[306,236,2.2],[246,227,3.9],[249,201,3],[294,145,2.3],[278,144,2.2],[273,139,2.4],[261,134,2.1],[297,109,3.9],[289,103,2.4],[187,249,4.1],[346,87,5.5]],
    // deepest leaves, lettered as on the plan (plan pixels -> metres), and how deep
    spots: [[337, 396, 5], [367, 577, 5], [194, 454, 9], [361, 368, 6], [145, 780, 6]].map(([px, py, a]) => [(px + 107.25) / 1.75, (py + 6) / 1.75, a]),
    view: 2.65,                                                // which way round the camera stands: north-east, where Quintilis meets the main road
    bark: true,                                                // the paths in the woods are damp bark
    entrance: { sign: [338.1, 100.7], grey: [312.2, 104.1], fence: [[332.3, 107.4], [342.7, 116.3], [329.7, 111.4]] }, box: [341.5, 104.5],   // the way in, after a photograph (see quintilis.js): the second name sign, the grey house, the garden fence and the end of the hedge on its corner
    vanAt: [269, 352], waits: [4, 2, 1], parkedFrom: [287, 188], bridgeAt: [235, 405],
    drives: true, tallest: 7.6,
    route: [[410, 140], [365, 109], [340, 93]],                // where passing cars come from, before they turn in
    folk: [['E', 60, 1, 3.4], ['E', 150, -1, -3.4], ['W', 60, 1, 3.4], ['W', 150, -1, -3.4], ['W', 205, -1, 3.4], ['t0', 40, 1, .3], ['t0', 120, -1, -.3], ['t2', 20, 1, .2], ['p2', 20, -1, .4], ['E', 215, -1, 3.4]],
    cats: [['W', 128, .5], ['r2', 20, -.4]],
    finds: [['A red woolly glove', 'E', 40, 1.2], ['A shiny conker', 'W', 38, -1.5], ['A toy car', 'E', 128, -1.2], ['A lucky penny', 'p2', 22, .1], ['A blue marble', 'W', 142, 1.4], ['Somebody’s door key', 'W', 222, -.8]],
    // who each of those belongs to, for three of them: where they live (the front door), where they stand, and what they put out to say thank you (see neighbours.js and gifts.js). All made up. tools/check-neighbours.mjs keeps them off the paths and roads
    neighbours: [
      { id: 'maureen', n: 'Maureen', them: 'her', find: 5, home: [-43.8, 118.5], at: [-42.2, 117.08], gift: 'pots', spots: [[-43.84, 116.91], [-42.89, 116.62], [-42.36, 115.75]], tag: 'The tag says Maureen.', has: 'Maureen’s key', story: '“Oh, you star! That’s my spare. I’ve been climbing in through the kitchen window since Tuesday, and I’m 74.”', ok: 'Mind how you go', gave: 'Maureen’s put flowers out by her path. They’re here to stay.', did: 'Got her key back. Put flowers out by the path.', says: 'Morning, love!', look: { skin: '#f6cdb2', blush: '#ee9a86', head: 'curls', hair: '#fbf7f0', glasses: '#c98a3a', coat: '#8a5fb4', scarf: '#f2a6bc', leg: '#5a4570', boot: '#8a5436', behind: '#f6dccb' } },
      { id: 'desmond', n: 'Desmond', them: 'him', find: 0, home: [26.5, -118.3], at: [28.21, -119.23], gift: 'bird', spots: [[26.26, -120.25]], tag: 'It has Desmond’s name sewn in.', has: 'Desmond’s glove', story: '“My granddaughter knitted those. One’s bigger than the other, and I wouldn’t swap them for the world.”', ok: 'Keep warm', gave: 'Desmond’s put up a bird table. The birds have found it already.', did: 'Got his glove back. Put up a bird table.', says: 'Warm hands, thanks to you!', look: { skin: '#96603f', blush: '#a85f42', head: 'cap', hat: '#4f7a68', hair: '#fbf7f0', beard: '#fbf7f0', coat: '#eda92c', scarf: '#d94b3a', leg: '#6a5a4a', boot: '#5d3b28', behind: '#dfe8cc' } },
      { id: 'alfie', n: 'Alfie', them: 'him', find: 2, home: [21.6, -22], at: [23.37, -23.08], gift: 'windmills', spots: [[22.54, -23.28], [23.29, -23.97], [24.14, -24.49]], tag: 'Alfie’s scratched his name underneath.', has: 'Alfie’s toy car', story: '“That was my dad’s when HE was little! I told him I hadn’t lost it. I had.”', ok: 'Your secret’s safe', gave: 'Alfie’s planted his windmills out front. They’re here to stay.', did: 'Got his car back. Planted some windmills.', says: 'Beep beep!', look: { small: 1, skin: '#f8d0b0', blush: '#f09a86', head: 'bobble', hat: '#d8402f', hair: '#c8692e', coat: '#62994a', scarf: '#3fa9c0', mit: '#d8402f', leg: '#4a6078', boot: '#f2c030', behind: '#cfe5ec' } },
    ],
    map: { x: [-100, 86], z: [-152, 152], turn: 2 },           // the menu map: how much to show, and quarter turns that put the way in at the bottom
    outro: { x: -8, z: 0, across: 190, up: 262, yaw: Math.PI },
    rounds: ['East side', 'West side'], next: 'East side’s looking good. Next, the west side, over the top of the loop.',
    done: 'Both sides swept and the van’s nicely full.', fact: 'Quintilis is the old Roman name for July.', legend: 'Leaves still to sweep. Dashed paths aren’t tarmac, so they stay leafy.', sticker: 'Sweep both sides of Quintilis',
  },
  holbeck: {
    greener: { greens: .5, borders: .45 },   // made-up planting on top of what the survey finds (see greenery.js)
    power: [[237.1, -533.4, 'box', 0.26], [104.6, -658.7, 'box', 0.22], [353.1, -370.4, 'box', 2.46]],
    oneFence: true, id: 'holbeck', name: 'Holbeck', town: 'Bracknell', key: 'holbeck-demo', centre: [222, -515],
    words: 'otter heron pebble lantern mushroom squirrel thistle clover marmalade muffin dumpling cobble barrow bobbin sparrow whistle kettle crumpet walnut sycamore blanket nettle parsnip scarf',
    sides: [1, 2, 1, 1, 1, 1, 2, 2, 2, 2],
    tracks: '', stream: '',
    outer: [['M232.7 -734.7L245.7 -727.8L264.1 -712.9L277.3 -693.3L286.8 -672.8L298.2 -646.6L307.1 -620.2L311.6 -606.9L315.9 -593.6L330.1 -549.9L340.4 -529.7L348 -509.1L353.2 -498.9L357.9 -489.6L364 -479.6L375.7 -464.2L390.9 -450L426.1 -432.9L469.2 -432.5', 3.2]],
    woods: ["22,-242.2 30,-218.5 46.9,-192.4 78.8,-176.9 91.6,-173.5 98.6,-175.4 113.1,-193.1 150.7,-247.7 170.7,-279.1 167.8,-285.5 143.6,-285.6 98.2,-262.3 77.8,-266.7 64.9,-271 19.8,-263.4 17.9,-261.7 14.9,-259.2", "262,31.3 271.4,40.1 347.9,-72.9 363.1,-85.4 367.9,-114.9 375.9,-131.6 385,-144.7 395.9,-151.1 403.8,-172 427.5,-173 462.5,-253.5 497.3,-307 528.2,-329.2 583.7,-374.8 677.1,-481.5 701.2,-456.7 704.7,-463.7 686.1,-487.5 692.9,-488.5 742.6,-430 751.5,-442.8 763,-453.7 751.9,-476 754.3,-493.5 749.4,-513.3 703.2,-513 682.8,-508.9 657.2,-496.6 533.2,-362.2 481.6,-300.5 338.8,-94.8 291,-19.7", "234,-275.7 217.2,-278.7 198.6,-258 216,-229.7 225.7,-227.4 264.5,-189.1 271.5,-184.9 264.4,-176.7 272.4,-149.7 294.1,-129.9 294.1,-110.9 299.7,-119.3 302.1,-123.1 328,-162.4", "302.1,-123.1 314.5,-102.6 325.4,-98.2 490.5,-333.1 574,-438.1 624.8,-493.3 659.1,-516.5 639.6,-536.7 592.5,-508.5 590.1,-480.5 547.4,-451.3 514.1,-432.8 498.7,-394.3 489,-362.7 328,-162.4"],
    playArea: '214,-290.1 211.5,-304.4 197.4,-300.9 200,-287.8 207,-288.9',
    canopies: '', singleTrees: [],
    spots: [],                                                 // none by hand: the trees and the wind decide (see life.js)
    view: 2.05,                                                // from the east, where Holbeck leaves Great Hollands Road
    vanAt: [292, -537], waits: [2, -2, 1], parkedFrom: [252, -527.5], bridgeAt: null,
    runOn: true,                                               // its footpaths are all tarmac, with bollards where the sweeper can't follow one (see courts.js)
    drives: false, tallest: 10.5, drawn: [134, 150],                    // homes on footpaths, flats among them. Homes further out than this are left off
    route: [[277.3, -693.3], [298.2, -646.6], [311.6, -606.9], [319, -581], [321.5, -562]],
    folk: [['p0', 20, 1, .4], ['p0', 60, -1, -.4], ['p2', 30, 1, .3], ['p2', 70, -1, -.3], ['p4', 25, 1, .4], ['p4', 60, -1, -.4], ['p7', 20, 1, .3], ['p7', 45, -1, -.3], ['s0', 12, 1, .2], ['s1', 20, -1, .3]],
    strolls: 'M241.4 -466.3L231 -513M215 -577.5L207 -530L212 -520M262 -594L255 -622',   // paths neighbours use, but the sweeper does not
    cats: [['r4', 22, .5], ['p7', 34, -.4]],
    finds: [['A stripy scarf', 'E', 62, 1.2], ['A golden acorn button', 'r3', 12, -1], ['A tiny wooden boat', 'p4', 40, .2], ['A marble with a star in it', 'W', 28, -1.2], ['Somebody’s bus pass', 'p2', 55, .1], ['A red yo-yo', 'r9', 24, .9]],
    neighbours: [
      { id: 'pearl', n: 'Pearl', them: 'her', find: 4, home: [23.8, 18.8], at: [24.32, 17.81], gift: 'boxes', spots: [], tag: 'The photo on it is Pearl.', has: 'Pearl’s bus pass', story: '“I’ve been walking to bingo all week. My legs have never looked better, but my feet want a word.”', ok: 'Enjoy the ride', gave: 'Pearl’s filled her window boxes. They’re here to stay.', did: 'Got her bus pass back. Filled her window boxes.', says: 'Two fat ladies, love!', look: { skin: '#96603f', blush: '#b5664a', head: 'bun', hat: '#e0a94a', hair: '#cfc8c0', brow: '#8f8880', glasses: '#7a4a8a', coat: '#2f8f8a', scarf: '#f0b04a', leg: '#3f4a5a', boot: '#6b3f30', behind: '#f3dfc0' } },
      { id: 'bernard', n: 'Bernard', them: 'him', find: 1, home: [-39.5, 50.7], at: [-40.14, 47.96], gift: 'bench', spots: [[-40.25, 49.32]], tag: 'That’s off Bernard’s best coat.', has: 'Bernard’s button', story: '“My wife sewed that on in 1971. It’s the only button that’s never let me down, and then I let it down.”', ok: 'Button up warm', gave: 'Bernard’s put a bench out front. Anyone can sit on it.', did: 'Got his button back. Put a bench out front.', says: 'Come and sit down!', look: { skin: '#f3c4a8', blush: '#e88a78', head: 'cap', hat: '#8a6a4a', hair: '#d8d4cc', beard: '#d8d4cc', coat: '#3f6f9a', scarf: '#e8d9b0', leg: '#5a5148', boot: '#4a3428', behind: '#d6e3ea' } },
      { id: 'poppy', n: 'Poppy', them: 'her', find: 5, home: [63.3, 24.3], at: [65.51, 23.62], gift: 'bunting', spots: [], tag: 'Poppy’s drawn a star on it.', has: 'Poppy’s yo-yo', story: '“I can do walk the dog, round the world and bonk myself on the nose. Want to see?”', ok: 'Go on, then', gave: 'Poppy’s put the bunting up. It’s staying up, too.', did: 'Got her yo-yo back. Put the bunting up.', says: 'Watch this one!', look: { small: 1, skin: '#c98d67', blush: '#d0795c', head: 'curls', hair: '#4a2f24', coat: '#e8603f', scarf: '#ffd23a', leg: '#4a5a8a', boot: '#3fa9a0', behind: '#fbe3b4' } },
    ],
    map: { x: [-98, 92], z: [-72, 58], turn: 1 },
    outro: { x: 6, z: -4, across: 150, up: 225, yaw: Math.PI / 2 },
    rounds: ['East end', 'West end'], next: 'East end’s looking good. Next, the west end, further along the main road.',
    done: 'Both ends swept and the van’s nicely full.', fact: 'Holbeck is a street of terraces on footpaths, with the cars and garages kept round the back.', legend: 'Leaves still to sweep.', sticker: 'Sweep both ends of Holbeck',
  },
  // the square at the middle of Jennett's Park, and the lanes off it. ends: roads that carry on out of the map at their far end too. calm: no main road, so nothing drives by beyond the gates
  tawnyowl: {
    greener: { greens: .3, verges: .75, borders: .45 },   // made-up planting on top of what the survey finds (see greenery.js)
    power: [[-797.7, -1460.8, 'box', 0]],
    id: 'tawnyowl', name: 'Tawny Owl Square', town: 'Bracknell', key: 'tawnyowl-demo', centre: [-678, -1480],
    words: 'owlet falcon merlin plover siskin linnet wagtail swallow swift dunnock warbler lapwing kestrel puffin goshawk nuthatch jackdaw magpie curlew wren finch starling bullfinch goldcrest',
    sides: [1, 2, 1, 2, 2, 2, 2], ends: ['E', 'W'], calm: true,
    tracks: 'M-664 -1553.5L-660.4 -1556.1L-650.5 -1546.2L-620.9 -1533L-603.5 -1522.5L-590.2 -1517.3L-576 -1511.5L-571.7 -1490.1L-569.8 -1473.8L-565.5 -1434M-590.2 -1517.3L-593.5 -1512.6', stream: '',
    outer: [['M-753.6 -1357.5L-753.8 -1369.8L-752.3 -1379L-744.6 -1404', 2.2], ['M-743.6 -1562.5L-747.8 -1579.3L-752.5 -1600.5L-752.9 -1607.9L-753.7 -1615.1L-756.2 -1623L-759.4 -1629.1L-775.8 -1651.1L-782.2 -1661.6L-788.7 -1674.8', 2.2], ['M-551.4 -1433.2L-533.5 -1435.7L-506.4 -1438.4L-477.5 -1439.3L-450 -1435.7', 2.2]],
    woods: ['-328.4,-1796.7 -413.3,-1828 -460.9,-1825 -574.1,-1783.3 -618.8,-1774.4 -669.4,-1743.1 -660.3,-1726.3 -646.3,-1700.9 -609.9,-1634.4 -663.5,-1606.1 -644.1,-1554 -516.1,-1518.2 -507.1,-1536.1 -416.3,-1570.3 -341.8,-1631.4 -358.2,-1732.7', '-628.1,-1281.1 -566.1,-1319.1 -680.3,-1342.8 -735.6,-1369.4 -739.5,-1355 -716.8,-1322.9', '-535.5,-1273.9 -546,-1269.1 -562.9,-1305 -559.1,-1317.3 -550.2,-1306'],
    playArea: '-615.3,-1348.8 -627.8,-1370.9 -639.9,-1364.8 -634.1,-1353.7 -628.4,-1342.7',
    canopies: '', singleTrees: [],
    spots: [[-770, -1497, 6], [-779, -1466, 6], [-668, -1550, 7], [-596, -1511, 7], [-622, -1406, 6]],
    view: -1.05,                                               // from the west-south-west, over the square towards the lanes
    vanAt: [-721.6, -1490.9], waits: [4, -2, 1], parkedFrom: [-727.6, -1517.5], bridgeAt: null,
    drives:true, anyDrive:true, oneFence: true, hedges: [[[-696, -1498.9], [-690.4, -1499.7], [-682.6, -1501.3], [-674, -1502.6], [-674, -1501.6], [-678.3, -1500.8], [-683, -1499.5], [-688.2, -1498.7], [-693, -1497.3], [-696, -1497.3]], [[-695.8, -1429.4], [-695.2, -1426.4], [-691.9, -1421.4], [-693.6, -1420.1], [-699, -1416.6]]], narrow: 2.6, tallest: 10.5, drawn: [134, 150],
    signAt: [[-740, -1549], -1], box: [-756.7, -1444.6],
    vanFrom: [[-788.7, -1674.8], [-775.8, -1651.1], [-759.4, -1629.1], [-753.7, -1615.1], [-752.5, -1600.5], [-747.8, -1579.3]],   // the van comes in at the far end of the road from the passing cars (Nathan's choice), by this way
    route: [[-777.5, -1295.4], [-758.7, -1343], [-753.6, -1357.5], [-753.8, -1369.8], [-752.3, -1379], [-746.5, -1397.5]],
    folk: [['E', 40, 1, 3.4], ['s0', 10, 1, .2], ['p0', 30, 1, .4], ['p0', 75, -1, -.4], ['W', 30, 1, 3.4], ['r3', 60, 1, 3.4], ['r3', 150, -1, -3.4], ['s1', 12, -1, .2], ['r4', 20, 1, 3.4], ['W', 80, -1, -3.4]],
    strolls: 'M-803 -1485.2L-784.7 -1479.5L-767.8 -1474.3L-748 -1475L-737 -1466L-727 -1459.5M-716.8 -1461.4L-694.1 -1453.1L-671.8 -1446.2L-660.8 -1442.8L-649.3 -1434',   // from the school gate across the square, and along past the shop
    cats: [['r3', 88, .5], ['r5', 9, -.4]],
    finds: [['A tawny feather', 's0', 30, 1.2], ['A lost library card', 'p0', 48, .2], ['A tiny football boot', 'r2', 44, -1], ['A shiny whistle', 'W', 70, 1.2], ['A model owl', 'r3', 96, -1.1], ['Somebody’s reading glasses', 'r4', 30, .9]],
    neighbours: [
      { id: 'jean', n: 'Jean', them: 'her', find: 5, home: [-14.3, 4.4], at: [-13.66, 6.59], gift: 'wreath', spots: [], tag: 'The case says Jean.', has: 'Jean’s glasses', story: '“I’ve been reading the same page all week. Turns out it was the gas bill.”', ok: 'Happy reading', gave: 'Jean’s hung a wreath on her door. It’s here to stay.', did: 'Got her glasses back. Hung a wreath on her door.', says: 'I can see you now!', look: { skin: '#f8d0b0', blush: '#ee9a86', head: 'bun', hat: '#4f86a8', hair: '#b5643a', coat: '#a04a5a', scarf: '#f0d9a8', leg: '#5a4a50', boot: '#7a4a34', behind: '#f4d9d4' } },
      { id: 'amir', n: 'Amir', them: 'him', find: 3, home: [32.1, 27.6], at: [31.19, 29.71], gift: 'lanterns', spots: [], tag: 'That’s the one Amir wears to football.', has: 'Amir’s whistle', story: '“I coach the under-nines. I’ve been shouting PEEP since Saturday, and they won’t stop laughing.”', ok: 'Peep peep!', gave: 'Amir’s put lanterns by his door. They’ll be lit every evening.', did: 'Got his whistle back. Put lanterns by his door.', says: 'Good game!', look: { skin: '#b97a52', blush: '#c96f50', head: 'short', hair: '#2e211c', beard: '#3a2a24', coat: '#4f8a4a', scarf: '#f4ead2', leg: '#33404f', boot: '#d8d2c4', behind: '#dcead0' } },
      { id: 'oscar', n: 'Oscar', them: 'him', find: 2, home: [-24, 1.7], at: [-22.48, 4.24], gift: 'lights', spots: [], tag: 'It says Oscar inside, in felt tip.', has: 'Oscar’s boot', story: '“I scored two goals in my wellies! Mum says I still need both boots, though.”', ok: 'Up the under-nines!', gave: 'Oscar’s family have put their lights up. They’re here to stay.', did: 'Got his boot back. Helped put the lights up.', says: 'Goal!', look: { small: 1, skin: '#f6cdb2', blush: '#f09a86', head: 'short', hair: '#e0b45a', coat: '#3f7fc0', scarf: '#f2f0ea', leg: '#3a3f4a', boot: '#e0582f', behind: '#d3e4f2' } },
    ],
    map: { x: [-82, 92], z: [-64, 60], turn: 3 },
    outro: { x: 2, z: -2, across: 150, up: 225, yaw: -Math.PI / 2 },
    rounds: ['The square', 'The lanes'], next: 'The square’s looking good. Next, the lanes: Falcon Way, Blackcap Lane and Flycatcher Keep.',
    turnBack: 'This is as far as your patch goes, so turn round here.',
    done: 'The square and the lanes are swept, and the van’s nicely full.', fact: 'Every street round here is named after a bird. A tawny owl’s “twit twoo” is usually two owls: one calls and the other answers.', legend: 'Leaves still to sweep. Dashed paths aren’t tarmac, so they stay leafy.', sticker: 'Sweep the square and lanes',
  },
  // a village in the Peak District, three rounds long. Its lanes, walls, hedges, ponds and stream come from data/parwich/ by way of tools/make-village.py. Metres here are British National Grid, from 418750, 354434
  parwich: {
    oneFence: true, id: 'parwich', name: 'Parwich', town: 'Derbyshire Dales', key: 'parwich-demo', centre: [0, 0], world: [-200, -192, 464, 384], village: true, mapped: true, loads: 8.25,
    wear: 1.9,                                                 // old lanes, much patched (Nathan's choice); the estates get the lighter .8
    words: 'cottage steeple chapel smithy creamery limestone trough stile orchard shepherd fleece tractor barley hayloft dovecote milepost quarry dale beck cowslip tearoom bunting skittle heather',
    sides: [], ends: ['W', 'r11'], calm: true, tracks: '', stream: '', outer: [], woods: [], canopies: '', singleTrees: [],
    power: [[-81.3, -50.9, 'hut', 1.22]],
    shelters: [1],                                             // which bus stops have a shelter, counted in the order of `spots` in village.js (see busstops.js)
    playArea: '-13,116.5 -19,121 -17,128 -8,129 -5,121',
    // mud on the lanes from one field to the next: which road, then for each end how far along it, which side (1 is the left) and how far the way in leans along the road, in degrees
    trails: [[6, 74, -1, 0, 126, 1, 0], [10, 12, -1, -20, 56, -1, 10], [5, 87, -1, 20, 127, 1, 10]], tractor: [[1, 0], [2]],   // tractor: the lanes it comes in by and leaves by, either end of the main road, counted in outer
    spots: [[70, 47, 6], [-78, -80, 7], [40, -198, 7], [300, 150, 6], [-190, 5, 6], [200, 204, 5], [186, -95, 6], [-60, 5, 5]],
    view: -.18,                                                // from the south, looking up the hill
    vanAt: [33.5, 111], waits: [4, 2, 1], parkedFrom: [140, 184], bridgeAt: null,
    drives: true, anyDrive: false, narrow: 2.6, tallest: 11.5, drawn: [330, 200],
    // homes that get a drive although OpenStreetMap shows none: the newer houses around Croft Avenue, Smithy Close and The Green (Nathan). The old cottages go without. In metres, the middle of each home
    driveAt: [[168.8, -45.6], [225.8, -53.3], [102.0, -32.9], [134.5, -9.0], [135.3, -36.9], [165.1, -13.7], [187.3, -43.5], [196.5, -11.9], [238.9, -35.9], [241.0, -23.2], [252.5, -11.3], [144.1, 31.6], [149.8, 29.6], [164.7, 26.0], [159.5, 26.8], [175.7, 25.0], [182.0, 23.8], [-8.8, 161.6], [14.2, 163.4], [25.2, 164.5], [41.3, 171.2], [49.5, 174.6], [110.1, 152.0], [115.6, 154.7], [131.3, 164.2], [137.5, 167.6], [150.8, 176.0], [156.9, 179.5], [64.0, 181.4], [71.2, 185.1], [84.4, 189.4], [92.4, 193.2], [171.5, 188.5], [179.2, 190.2], [-19.7, 158.8]],
    // faint wheel lines over the grass from garages that stand nowhere near a road to the nearest track (from Nathan, see garagetracks.js): the garage door, the way it goes, and where it meets the track or another of these
    garageTracks: [[[203.7, 127.9], [204.3, 123.3]], [[211, 138.7], [210.4, 136.4], [211.2, 135], [213.3, 133.4]], [[252.9, 138.9], [251.6, 134.3], [248, 132.1], [243.4, 132.1], [240.7, 132.3], [238.7, 131.3], [237.4, 129.4], [236.6, 127], [235.4, 123.9], [231.9, 121], [226.4, 120.1], [220.9, 122.1], [215.7, 126.4], [211.1, 130.6]], [[238.6, 137], [240.9, 136.1], [242.7, 134.7], [243.7, 133.1], [244.1, 132]], [[232.4, 126.6], [232, 121]], [[226.7, 127], [226.3, 120.1]], [[-113.4, 101.6], [-118.7, 99.4]], [[-71.3, 45.4], [-72, 42.1], [-73.3, 40.9], [-74.9, 40.5], [-76.4, 41.3], [-77.3, 42.7], [-77.6, 44.6], [-77.4, 51.4], [-77.9, 58.6], [-78, 67.1]], [[-72.1, 57], [-72.4, 66.6]], [[-11.9, 81], [-10.6, 84.3]]],
    // cars left along the road near the newer houses: which road, how far along it in the game's own units, which side (1 is the left). Each leaves room to drive past
    kerbside: [[7, 8, 1], [7, 31, -1], [4, 8, -1], [4, 25, 1], [0, 100, 1], [0, 114, 1], [2, 85.5, 1]],
    signAt: [[294, 197], -1], box: [-13.8, 18.5],
    route: [[400, 253], [373, 235.2], [346, 216]],
    folk: [['E', 60, 1, 3.4], ['p4', 20, 1, .3], ['W', 30, 1, 3.4], ['r5', 60, 1, -.7], ['r9', 40, 1, .6], ['t1', 12, 1, .2], ['r11', 40, -1, -.7], ['r6', 90, 1, .6], ['r7', 30, 1, 3], ['r2', 90, -1, -2.6]],
    ducks: [['r0', 241, .1, 0], ['r3', 101, .2, 1]],           // ducks sitting in the road instead of cats: which road, how far along, how far off the middle, which pond they make for
    finds: [['A curly ram’s horn', 'r6', 70, .6], ['A bowls player’s hat', 'r3', 48, -.8], ['A lost walking boot', 'E', 120, 1.1], ['A tiny brass bell', 'r2', 60, .8], ['A stripy school scarf', 'r9', 34, -.5], ['Somebody’s raffle prize', 'r4', 36, .9]],
    neighbours: [
      { id: 'walter', n: 'Walter', them: 'him', find: 1, home: [77.2, 109.1], at: [76.96, 111.11], gift: 'rose', spots: [], tag: 'Walter’s name is in the band.', has: 'Walter’s hat', story: '“I’ve worn that hat to every match since 1983. We’ve lost most of them, but never for want of a hat.”', ok: 'Good luck on Saturday', gave: 'Walter’s roses are out round his door, and they’re here to stay.', did: 'Got his hat back. Grew roses round his door.', says: 'Lovely length, that!', look: { skin: '#f3c4a8', blush: '#e5806e', head: 'cap', hat: '#f1ead8', hair: '#f2eee6', beard: '#f2eee6', coat: '#5f7f5a', scarf: '#c9574a', leg: '#7a7060', boot: '#5a3c28', behind: '#e2e6cf' } },
      { id: 'elsie', n: 'Elsie', them: 'her', find: 5, home: [92.3, 117.9], at: [90.53, 119.22], gift: 'stall', spots: [[92.06, 119.74]], tag: 'The ticket says Elsie.', has: 'Elsie’s raffle prize', story: '“I won that at the Memorial Hall. It’s my own jam! I only bought a ticket to be polite.”', ok: 'Well, well done', gave: 'Elsie’s set up a jam stall out front. Help yourself.', did: 'Got her prize back. Set up a jam stall.', says: 'Strawberry or plum?', look: { skin: '#f6cdb2', blush: '#ee8f86', head: 'curls', hair: '#d9d2cc', coat: '#d0605a', scarf: '#fff0da', leg: '#6a4a50', boot: '#5d3b28', behind: '#f7ddd6' } },
      { id: 'finn', n: 'Finn', them: 'him', find: 4, home: [225.4, 130], at: [222.71, 130.39], gift: 'churn', spots: [[223.3, 129.86], [224.04, 129.19]], tag: 'There’s a label in it. Finn, Class 2.', has: 'Finn’s scarf', story: '“Mum said if I lost one more scarf she’d staple it on. You’ve saved me from the stapler.”', ok: 'Hold on to it', gave: 'Finn’s planted up the old milk churns. They’re here to stay.', did: 'Got his scarf back. Planted up the milk churns.', says: 'Still got it on!', look: { small: 1, skin: '#f8d0b0', blush: '#f09a86', head: 'bobble', hat: '#3f7a86', hair: '#8a5430', coat: '#e0a02e', scarf: '#4f86a8', leg: '#5a5f4a', boot: '#3f8f5a', behind: '#d5e6df' } },
    ],
    map: { x: [-168, 232], z: [-152, 156], turn: 0 },
    outro: { x: 30, z: 0, across: 215, up: 290, yaw: 0 },
    rounds: ['The green', 'The lanes', 'School and Memorial Hall'], next: ['The green’s looking lovely. Next, the lanes: Creamery Lane, Croft Avenue and Kiln Lane.', 'That’s the lanes done. Last round: the school, the Memorial Hall and Dam Lane.'],
    // ways that look open but aren't: what stands across each, where it meets the road (in the game's own units), which way it goes from there and how wide it is, then 0 for a gate on a footpath, then 1 where the angle is set by the walls it joins. 'drive' is a normal short drive, which needs nothing (see closed.js). The roads at the ends of the patch are added there
    mend: [[199.38, 142.32, 198.4, 141.45]],   // wall ends moved so that the walls each side of a gate line up
    shut: [['stile', 42.4, -140.24, -2.94, 3.1, 0, 1], ['gate', -60.04, -93.08, 2.8, 1.5, 0], ['gate', -54.5, -102.4, -0.78, 1.5, 0], ['tree', -115.43, -77.37, -1.87, 2.4], ['stile', -123.9, -40.68, -2.28, 3.1, 0, 1], ['tree', -69.08, 116.25, -0.2, 0.9], ['gate', 165.82, 1.27, 1.8, 1.5, 0], ['wicket', 51.6, 49.02, 0.46, 0.9], ['wicket', 35.65, 45.27, 0.26, 0.9], ['gate', 199.36, 141.38, 0.07, 1.75, 0, 1], ['gate', 125.41, 145.3, -0.56, 1.5, 0], ['chain', 54.28, -137.93, 2.91, 1.9], ['gate', -104.55, -99.75, -0.55, 1.9], ['gate', -11.38, 1.7, 2.58, 1.9], ['gate', -19.83, 0.07, -0.5, 1.9], ['gate', 53.25, 30.58, 2.81, 1.9], ['gate', -126.26, 43.87, -1.36, 1.9], ['drive', -18.91, 76.62, -0.32, 1.7], ['posts', -0.7, 98.8, 2.77, 12.5], ['gate', 65.09, 111.85, 2.91, 1.9], ['gate', 169.83, 7.87, 1.88, 1.9], ['gate', 207.51, 129.57, -2.14, 1.9], ['chain', 156.83, 140.06, -3.03, 1.9], ['gate', 141.41, 147.36, 0.4, 1.9], ['gate', 109, -47.3, -1.15, 1.9], ['road', 142, -47.93, 2.8, 2.6], ['road', 107.45, -146.39, 2.79, 2.6], ['road', 132.06, -67.31, 2.13, 2.3]],
    open: [[10, 98], [19, 86], [22, 86], [27.5, 98], [22, 105], [17, 103.2]],   // the corner of the green opposite the pub: a plot line crosses it, but there is no wall there, only posts (from Nathan)
    // from Nathan's photographs (see touches.js): posts by the green, footpath signposts (which entry of `shut`, and where beside it), road signs, bunting, and a wall beside the phone box
    touches: { posts: [[0, 1, 210, 223.4]], fingers: [[8, 1.25, .45], [0, 2.2, .5], [4, -2.2, .5]], signs: [[-32.6, -20.6, 'Alsop|en-le-Dale']], bunting: [[1, 60, .8], [1, 66.5, 1.5], [1, 78, -1]], walls: [[-31.8, -19.8, .67, .74]] },
    oldLamps: [[26.565, 39.116, 27.131, 38.705], [55.2, 30.99, 55.042, 31.766], [83.79, 41.33, 83.953, 40.526], [113.697, 35.569, 113.77, 36.184], [143.492, 31.893, 143.33, 31.294], [172.49, 32.79, 172.208, 33.622], [177.69, 26.12, 176.903, 26.455], [159.937, 1.951, 159.572, 1.45], [150.52, -30.28, 149.8, -29.939], [132.955, -57.317, 133.507, -57.599], [138.19, -24.82, 138.238, -24.163], [113.05, -19.52, 112.919, -20.16], [87.08, -17.12, 87.354, -16.28], [21.47, 104.35, 21.846, 104.988], [-2.11, 103.34, -1.798, 102.525], [215.38, 133.9, 215.28, 134.925], [177.85, 142.93, 177.762, 142.155], [139.7, 142.22, 139.67, 142.962], [102.56, 136.66, 102.941, 135.904], [70.98, 114.79, 70.623, 115.498], [34.12, 103.33, 34.65, 102.366], [22.35, 67.7, 21.545, 67.823]],   // where the made-up lamp posts stood (foot, then lantern) before the council's real ones. Nothing stands there now, but the made-up planting is still laid out round them, so the village keeps its trees
    turnBack: 'This is as far as your patch goes, so turn round here.',
    done: 'The green, the lanes and the school are swept, and the van’s nicely full.', fact: 'Nearly everything in Parwich is built of limestone from the hills around it. Parwich Hall stands out, because its front is red brick.', legend: 'Leaves still to sweep. Dashed paths aren’t tarmac, so they stay leafy.', sticker: 'Sweep all three rounds',
  },
  northcott: {
    greener: { greens: .5, verges: .5, borders: .45 },   // made-up planting on top of what the survey finds (see greenery.js)
    power: [[897, 365, 'box', -.33], [1067.2, 270.7, 'box', 0], [1016.5, 135.3, 'box', 2.45], [817.2, 193.2, 'box', 0]],   // SSEN's, the last two moved up to 4 m on to the box or plot that the survey and the Land Registry show there
    stops: [[985.5, 337.1], [1005, 350.4]],                    // bus stops on the main road, from the national list, which says both have a sign
    id: 'northcott', name: 'Northcott', town: 'Bracknell', key: 'northcott-demo', oneFence: true, centre: [935, 385],
    words: 'bracken teasel juniper larch spruce toadstool pinecone dormouse ferret stoat weasel bilberry gorse lichen satchel lunchbox gumboot raincoat flask woodpile campfire hillfort cagoule wigwam',
    sides: [1, 2, 2, 1, 1, 1],
    tracks: 'M777 399.5L810 411L867 433L883 442L908 450L921 455L945 467L979 477L1020 490L1037 489.5L1035.5 479L1030.8 467.5L1024.4 455.3', stream: '',   // the public footpath behind the homes (Footpath 22), and the way on to it from the south court
    bark: true, shut: [['bollards', -50.05, -28.7, -2.356, 2.3, 0]],   // where the path goes on through the arch, on foot
    outer: [['M610.9 241.4L653.1 258.2L696.4 269.3L756 276.7L786.1 281.2L827.8 292.3L846.1 297.5L929.1 325L987 341L1011.1 346.7L1033.5 350.6L1073.8 356.8L1150.7 363.3L1205.6 365L1265.3 361.1', 3.2], ['M437.8 455.8L703.1 408.2L722.8 405.1L750.9 407.9L797.4 422.5L976.6 488.3L1131.8 545.9L1182.9 549.7', 3], ['M1033.5 350.6L1035.8 325.5L1036.8 298.8L1044.9 268.8L1047.3 253.3L1039.9 222.9', 2.6], ['M929.1 325L931.9 316.2L940.2 287.8L947.6 270.7L968.9 248.7L999.8 190.3L1001.7 172.7L996.4 118.5', 2.6]],
    woods: ['763.5,387 788.3,333 795,313.9 804,308 778,372 772,396 791.7,392.1 850,414 920,440 1035.7,486.6 1074.3,387.2 1076.4,363.8 1217.3,373 1307,513 1184,760 735,760 700,420', '822.5,259.9 816.7,278.3 841.3,290.6 849.6,277.4 940.3,79.5 911.8,83.4 883,156.5 870.3,185.4 838.7,244.4'],
    playArea: '1144,201 1154,201 1156,207 1150,212 1143,209',
    canopies: '', singleTrees: [],
    spots: [],                                                 // none by hand: the trees and the wind decide (see life.js)
    view: 2.95,                                                // from the north, where Northcott leaves Ringmead, looking up towards the woods
    vanAt: [992, 381], waits: [4, -2, 1], parkedFrom: [1012.5, 421.5], bridgeAt: null,
    drives: true, anyDrive: true, narrow: 2.6, tallest: 13, drawn: [134, 150],
    estate: '786,380 806,330 850,302 935,334 990,352 1085,362 1085,410 1040,495 790,405',   // the homes that look like Northcott's (see NOR in town.js), as opposed to those across Ringmead
    emptyBays: [[964, 358.9]],                                 // a car here would shut the brushes out of the corner of the next space
    blocks: '#a48f7d',                                         // the parking bays are paved with blocks, not tarred
    towers: [[842, 339], [862, 333], [896, 344]],              // where the three tall blocks with a way through stand in their terraces
    route: [[1205.6, 365], [1150.7, 363.3], [1073.8, 356.8], [1033.5, 350.6], [1005, 345.5]],
    folk: [['E', 40, 1, 2.9], ['W', 40, 1, 2.9], ['W', 120, -1, 2.9], ['r2', 25, 1, 2.9], ['p0', 20, 1, .3], ['r3', 25, -1, 1.2], ['r4', 20, 1, 1.2], ['E', 60, -1, 2.9]],
    cats: [['r2', 20, .5], ['r4', 24, -.4]],
    finds: [['A Roman coin', 'r2', 30, -1], ['A lost compass', 'W', 110, 1.1], ['A muddy frisbee', 'r4', 14, .8], ['A knitted hedgehog', 'E', 74, 1.1], ['A pair of tiny binoculars', 'p0', 26, .2], ['Somebody’s front door key', 'W', 46, -1.1]],
    neighbours: [
      { id: 'priya', n: 'Priya', them: 'her', find: 5, home: [0.6, -12.1], at: [-1.02, -12.27], gift: 'books', spots: [[-1.47, -12.96]], tag: 'The tag says Priya.', has: 'Priya’s key', story: '“Three days I’ve been ringing my own doorbell and hoping I was in.”', ok: 'Glad you’re in', gave: 'Priya’s put up a book swap. Take one, leave one.', did: 'Got her key back. Put up a book swap.', says: 'Take a book!', look: { skin: '#b97a52', blush: '#c96f50', head: 'bun', hat: '#e0586f', hair: '#2b1f1c', coat: '#c2447a', scarf: '#f2b84a', leg: '#4a3f5a', boot: '#7a4a34', behind: '#f5dbe2' } },
      { id: 'george', n: 'George', them: 'him', find: 4, home: [49.1, 52.1], at: [49.77, 50.48], gift: 'lanterns', spots: [], tag: 'The strap says George.', has: 'George’s binoculars', story: '“I thought I’d found a very rare bird. It was next door’s washing.”', ok: 'Happy spotting', gave: 'George’s put lanterns by his door. They’ll be lit every evening.', did: 'Got his binoculars back. Put lanterns by his door.', says: 'Was that a nuthatch?', look: { skin: '#96603f', blush: '#a85f42', head: 'short', hair: '#f0ebe2', glasses: '#3a3430', coat: '#6a7f4a', scarf: '#d98a3c', leg: '#5a5040', boot: '#4a3428', behind: '#e3e4c8' } },
      { id: 'ivy', n: 'Ivy', them: 'her', find: 3, home: [-31.8, 25.8], at: [-30.02, 24.55], gift: 'pots', spots: [[-32.37, 23.9], [-33.28, 23.48], [-31.39, 23.69]], tag: 'Ivy’s been looking everywhere.', has: 'Ivy’s hedgehog', story: '“That’s Kevin! He was only meant to be hibernating till teatime.”', ok: 'Night night, Kevin', gave: 'Ivy’s put flowers out for Kevin. They’re here to stay.', did: 'Got Kevin back. Put flowers out for him.', says: 'Kevin says hello!', look: { small: 1, skin: '#c98d67', blush: '#d0795c', head: 'bobble', hat: '#ff5f8f', hair: '#3a2620', coat: '#7f62b0', scarf: '#9fd0a0', leg: '#5a4a6a', boot: '#e0a02e', behind: '#e4dcf2' } },
    ],
    map: { x: [-114, 98], z: [-56, 78], turn: 2 },
    outro: { x: 0, z: 0, across: 205, up: 190, yaw: Math.PI },
    rounds: ['The courts', 'The crescent'], next: 'The courts are looking good. Next, the crescent: round to the left as you come in.',
    done: 'The courts and the crescent are swept, and the van’s nicely full.', fact: 'The woods behind Northcott hide Caesar’s Camp, a hill fort from the Iron Age. It is older than Caesar, and he never stayed there.', legend: 'Leaves still to sweep. Dashed paths aren’t tarmac, so they stay leafy.', sticker: 'Sweep both parts of Northcott',
  },
};
// The council depot, where the game is taught (see lessons.js). It isn't one of the streets: nothing swept here is saved or counted, and it has its own row above them in the picker.
// The fence, the shed and the road outside are the real depot's, off Old Bracknell Lane West, at half size (see tools/make-depot.py). Positions here are the game's own units over .7
const U = (x, y) => [x / .7, y / .7];
export const depot = {
  depot: true, id: 'depot', name: 'Council depot', town: 'Bracknell', key: 'depot-demo', centre: [0, 0], world: [-64, -64, 128, 128], words: '', greener: {}, power: [], wear: 1.2,
  sides: [], ends: ['E'], calm: true, tracks: '', stream: '', outer: [], woods: [], canopies: '', singleTrees: [], drives: true, tallest: 7.6,
  playArea: '900,900 910,900 910,910 900,910 895,905',         // there isn't one, so it is out of sight
  // where the deep pile lies, and the cones, where nothing does
  spots: [[...U(-30.6, -11), 9], [...U(8, 3), -5], [...U(0, 3), -5], [...U(-8, 3), -4]], banks: 1, hopper: 640, gateWide: 2.4,
  view: -1.7, vanAt: U(1.4, 13.9), waits: [4, 2, 1], parkedFrom: U(-14, 7.5), bridgeAt: null, box: U(-41.5, 7.2),
  startAt: [15.4, 2.6, -Math.PI / 2], 
  cones: [[10.5, 5.6], [7.75, 6.5], [5, 7.4], [2.25, 6.2], [-.5, 5], [-3.25, 6.2], [-6, 7.4], [-8.75, 7.4], [10.5, .2], [7.75, 1.05], [5, 1.9], [2.25, .65], [-.5, -.6], [-3.25, .65], [-6, 1.9], [-8.75, 1.9]], past: [-9.5, 4.6],
  wayOut: [[13, 31.2], [24, 38], [60, 62]],                    // where the van goes once it is through the gate
  mate: [-30.93, 2.32, 3.4],                                  // the workmate with the tea: x, z and which way they face
  route: [U(-43, 10), U(-20, 14.7)], folk: [], cats: [['W', 63, 1.2]], finds: [],
  map: { x: [-44, 46], z: [-34, 34], turn: 0 }, outro: { x: 0, z: 0, across: 74, up: 84, yaw: 0 },
  wash: [-4, -9, 0],                                           // the car wash: x, z and its turn. It runs along z (see depot/wash.js)
  keep: [-28.8, 5.9, 3.6],                                     // the cabin, which doesn't fade for standing in front of tarmac (see gfx.js)
  dips: [[-13.5, -11.5, .5], [6.4, -3.6, .35], [-17.5, 3.5, .3]],   // where puddles stand: x, z and how big
  rounds: ['The yard'], next: '', done: '', fact: 'The real depot is on Old Bracknell Lane West.', legend: 'Leaves. This is only practice, so sweep as many as you like.', sticker: '', turnBack: 'The gates are for the van.',
};
// the order of the streets, quickest first, by how long each takes to sweep and how far you drive (docs/game-guide.md has the times).
// It is the order of the street picker and of "On to ..." after a shift, and a new player starts on the first. A street that isn't named here comes last
const ORDER = ['northcott', 'tawnyowl', 'holbeck', 'quintilis', 'parwich'];
for (const id of [...ORDER, ...Object.keys(places).filter(k => !ORDER.includes(k))]) { const p = places[id]; if (p) { delete places[id]; places[id] = p; } }
// which street is being played. The page remembers the choice and loads again to change it; the tools read STREET, for example STREET=holbeck
// Quintilis under snow (Nathan's idea and choice, January 2027): a level of its own in the street picker, on the same map, with its own progress. It isn't in `places`, because it is no new street:
// its `id` is Quintilis's, so the map, houses and trees are too, and `pick` is what the page remembers it by. Friends, upgrades, stickers and leaves drifting back are for autumn. See season.js and snow.js
export const winter = { ...places.quintilis, pick: 'snow', season: 'snow', label: 'Quintilis in the snow', key: 'quintilis-snow-demo', done: 'Both sides are clear, and everyone can get about.', legend: 'Snow still to clear. Dashed paths aren’t tarmac, so they stay snowy.' };
const CHOICE = 'cozy-street-demo';
// the street last picked. Someone who never picked one stays on Quintilis if they have swept there, since it used to be the first
const chosen = () => localStorage.getItem(CHOICE) || (localStorage.getItem(places.quintilis.key) ? 'quintilis' : Object.keys(places)[0]);
// where what the player has earned for their sweeper is kept (see kit.js)
export const KIT = 'cozy-kit-demo';
// and where the running totals are kept (see stats.js)
export const STATS = 'cozy-stats-demo';
// how dirty the sweeper is (see grime.js)
export const DIRT = 'cozy-dirt-demo';
// whether the depot has been done or skipped, and for as long as the page's tab is open: whether it's being played now, and whether to set off for the street straight after it
export const TAUGHT = 'cozy-depot-demo', YARD = 'cozy-yard-demo', SETOFF = 'cozy-setoff-demo';
// words are what codes for sweeping with a friend are made from (maple27). Each street has its own, so a code always says which street it is for: never use one twice, and keep to 4 to 9 letters
// which street a code to sweep with a friend belongs to, if it is a code at all
export const codeFor = c => { const m = /^([a-z]+)\d\d(\d\d)?$/.exec(c); return m ? Object.values(places).find(p => p.words.split(' ').includes(m[1])) : undefined; };
// an invitation (#maple27) opens the street its code is for
const wanted = () => { const p = typeof location !== 'undefined' && codeFor((location.hash || '').slice(1).toLowerCase()); if (p) return p.id; try { if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(YARD)) return 'depot'; } catch {} try { if (typeof localStorage !== 'undefined') return chosen(); } catch {} return globalThis.process?.env?.STREET; };
export const place = (w => w === 'depot' ? depot : w === winter.pick ? winter : places[w] || places.quintilis)(wanted());
// the street last picked, which is where the van goes after the depot
export const picked = () => { try { return chosen(); } catch {} };
export const remember = id => { try { localStorage.setItem(CHOICE, id); } catch {} };
export const choose = id => { try { localStorage.setItem(CHOICE, id); } catch { return; } try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch {} location.reload(); };
