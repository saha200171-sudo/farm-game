// Service worker: игра работает без интернета и быстро запускается.
// Стратегия:
//  • index.html (сама игра) — из сети, но не дольше 4 с; иначе — сохранённая копия.
//  • картинки и движок — сразу из сохранённой копии (без похода в сеть при каждом запуске).
//  • v293: «умное обновление». У каждого файла — отпечаток содержимого (ASSET_HASH, его пишет tools/update_hashes.py).
//    Файл хранится в кэше под адресом с отпечатком (…?h=abcd1234). Новая версия игры докачивает ТОЛЬКО файлы,
//    у которых отпечаток поменялся, а не все 8 МБ, как раньше при каждой версии.
const CACHE = 'farm-v559';   // номер версии игры (для истории); сам кэш файлов — FILES, он не сбрасывается между версиями
const FILES = 'farm-files';
const CORE = [
  './',
  './index.html',
  './manifest.webmanifest',
  './lib/phaser.min.js',
  './assets/ground/grass.jpg',
  './assets/paths/dirt.jpg',
  './assets/paths/path-mask.png',
  './assets/paths/path-rim.png',
  './assets/cows/cow-white.png',
  './assets/animals/hens.webp',
  './assets/barn/barn.webp',
  './assets/barn/barn-wall.webp',
  './assets/barn/barn-floor.webp',
  './assets/house/house.webp', './assets/menu/title-bg.webp',
  './assets/house/room.webp',
  ...['water', 'barley', 'cabbage', 'leek', 'herbs', 'eggs', 'stew'].map(k => `./assets/house/icons/${k}.webp`),
  ...[0, 1, 2, 3, 4, 5, 6].map(i => `./assets/house/steps/s${i}.webp`), './assets/house/recipe-wall.webp', './assets/house/shelf-plank.webp', './assets/house/shelf-empty.webp', './assets/coop-ladder.webp', ...['L00','L01','L02','L03','L04','L05','L06','L07','L08','L09','L10','L11','L12','L13','L14','L15','L16','L17','L18','L19','L20','L21','L26','L27'].map(k => `./assets/cowshed/${k}.webp`), ...['water', 'barley', 'cabbage', 'leek', 'herbs', 'eggs', 'stew'].map(k => `./assets/house/icons/${k}-ghost.webp`),
  './assets/cows/cow-pyatna.png',
  './assets/cows/cow-brown.png',
  './assets/cows/cow-ryzhaya.png',
  './assets/cows/cow-shokolad.png',
  './assets/cows/cow-seraya.png',
  './assets/cows/cow-palevaya.png',
  './assets/fence/fence.png',
  './assets/chars/zmey.webp',
  './assets/chars/torgel.webp',
  './assets/chars/sverkel.webp',
  './assets/chars/thorfinn.webp',
  './assets/chars/arnheid.webp', './assets/chars/hero.webp', './assets/chars/olmar.webp', './assets/chars/einar.webp', './assets/chars/ketil.webp', './assets/chars/thorkel.webp', './assets/chars/leif.webp', './assets/chars/reapers.webp', './assets/chars/drill.webp', './assets/chars/bear.webp',
  ...['shield', 'shield-iron', 'pot-r', 'pot-w', 'pot-b', 'pot-y', 'brush'].map(k => `./assets/shields/${k}.webp`),
  ...['table', 'mortar', 'bowl', 'pestle', 'honey', 'spoon', 'berry'].map(k => `./assets/skir/${k}.webp`),
  ...['strand', 'braid', 'ring', 'cornflowers', 'cornflower', 'rowan', 'rowan2', 'poppy', 'bud', 'bowR', 'bowB'].map(k => `./assets/wreath/${k}.webp`),   // v499: венки
  './assets/fest/table.webp',   // v500: праздничный стол
  './assets/river/boat-stern.webp',   // v502: лодка с кормы
  './assets/river/boat-diag.webp', './assets/river/boat-side.webp', './assets/river/boat-profile.webp', './assets/river/boat-profile-front.webp',   // v504: лодка наискосок
  './assets/chars/horse.webp',
  './assets/props/stone-boulder.webp', './assets/props/statue.webp',
  ...['a1','a2','a3','a4','a5','a6','b1','b2','b3','b4','b5','b6'].map(k => `./assets/rocks/crag-${k}.webp`),
  ...['pond', 'rock-moss-flowers', 'rock-leaning-a', 'rock-leaning-b', 'rock-poppies-a', 'rock-poppies-b', 'rock-flat-daisies', 'rock-long', 'rock-twin',
      'pebbles-a', 'pebbles-b', 'bush-poppy', 'tuft-clover', 'tuft-cornflower', 'tuft-poppy']
    .map(k => `./assets/garden/${k}.webp`),
  ...['dom-deda', 'domik', 'ambar', 'drovnik', 'kuryatnik', 'korovnik', 'ketil-dom'].map(k => `./assets/houses/${k}.webp`),
  './assets/fields/wheat-plot.webp',
  './assets/fields/wheat-stubble.webp',
  './assets/fields/sheaf.webp',
  './assets/fields/sickle.webp',
  './assets/fields/stook.webp',
  './assets/fields/mouse.webp',
  ...['L', 'R'].flatMap(k => [`./assets/river/river-paint-${k}.webp`, `./assets/river/river-water-${k}.webp`]),   // v343: рисованная река
  './assets/river/river-0.webp',
  './assets/river/jetty.webp',
  './assets/river/river-1.webp',
  './assets/props/well.webp',
  './assets/items/bucket.webp',
  './assets/items/bread.webp',
  './assets/items/berries.webp',
  './assets/items/toolbox.webp',
  './assets/items/decor-box.webp',
  './assets/items/key.webp',
  './assets/rocks/ledge.webp',
  './assets/items/egg.webp',
  './assets/items/horseshoe.webp',
  './assets/items/lamp-off.webp',
  './assets/campfire/base.webp',
  './assets/cart/bed.webp',
  './assets/winnow/bg.webp',
  './assets/winnow/basket.webp',
  './assets/winnow/sack-empty.webp',
  './assets/winnow/sack-full.webp',
  './assets/foxclues/feather.webp',
  './assets/foxclues/tracks.webp',
  './assets/foxclues/hole.webp',
  './assets/chars/goose.webp', './assets/chars/foxcat.webp',
  './assets/winnow/post.webp',
  './assets/winnow/grain.webp',
  './assets/winnow/chaff.webp',
  './assets/cart/wheel.webp',
  './assets/campfire/flameC.webp',
  './assets/campfire/flameL.webp',
  './assets/campfire/flameR.webp',
  './assets/campfire/flameS.webp',
  './assets/items/lamp-on.webp',
  './assets/items/shell.webp',
  './assets/herbs/mint.webp', './assets/herbs/chamomile.webp', './assets/herbs/thyme.webp',
  './assets/pond/pond.webp', './assets/pond/lily.webp',   // v452: гадание на пруду (Magnific)
  ...['zmey', 'torgel', 'thorfinn', 'nanamin', 'thorkel', 'iro'].map(k => `./assets/portraits/${k}.webp`),
  ...['stream', 'trap', 'basket', 'fish', 'leaf', 'twig'].map(k => `./assets/fishing/${k}.webp`),   // v388: рыбалка «Верша»
  './assets/chop/bg.webp',
  './assets/chop/log.webp',
  './assets/chop/log-knot.webp',
  './assets/chop/log-crack.webp',
  './assets/chop/halves.webp',
  './assets/chop/axe.webp',
  './assets/chop/chip1.webp',
  './assets/chop/chip2.webp',
  './assets/chop/chip3.webp',
  './assets/chop/chip4.webp',
  './assets/chop/chip5.webp',
  './assets/props/crossing.webp', './assets/props/beam-top.png', './assets/props/beam-bottom.png',   // v280: переезд через ручей
  ...['mid', 'top', 'bot'].flatMap(k => [`./assets/river/stream-paint-${k}.webp`, `./assets/river/stream-water-${k}.webp`]),   // v279: рисованный ручей
  './assets/props/field-sign.webp',
  './assets/props/field-sign-pop.webp',
  './assets/props/chop-block.webp',
  './assets/fields/beds.webp',
  ...['tree-1', 'tree-2', 'tree-3', 'tree-4', 'poplar-1', 'poplar-2', 'bush-1', 'bush-2', 'bush-3', 'bush-4',
      's2-oak-1', 's2-oak-2', 's2-grove-1', 's2-grove-2', 's2-branchy-2', 's2-branchy-3',
      's1-oak-1', 's1-oak-2', 's1-grove-1', 's1-grove-2'].map(k => `./assets/trees/${k}.webp`),
  ...['1a_el-2', '1b_el-1', '1b_el-2', '2a_young-3', '2a_young-5', '2b_young-2', '2b_young-4', '3a_pine-1', '3a_pine-2', '3b_pine-1', '3b_pine-2', '4a_larch-1', '4a_larch-2', '4b_larch-1', '4b_larch-2', '5a_stump-2', '5a_stump-4', '5b_stump-1', '5b_stump-3', '6a_boulder-1', '6a_boulder-2', '6a_boulder-3', '6b_boulder-1', '6b_boulder-3', '6b_boulder-4', '6b_boulder-5', '8a_bank-2', '8a_bank-3', '8a_bank-4', '8a_bank-6', '8b_bank-1', '8b_bank-3', '8b_bank-4', '8b_bank-6'].map(k => `./assets/forest/${k}.webp`),   // v260: опушка леса
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];

// ---- отпечатки файлов (tools/update_hashes.py) ----
const ASSET_HASH = {"assets/animals/hens.webp":"d1403020","assets/barn/barn-floor.webp":"6fd5b561","assets/barn/barn-wall.webp":"31c3a3fc","assets/barn/barn.webp":"20f6d492","assets/campfire/base.webp":"7f60a7f6","assets/campfire/flameC.webp":"853d605f","assets/campfire/flameL.webp":"4413f041","assets/campfire/flameR.webp":"095f5c33","assets/campfire/flameS.webp":"2621f97d","assets/cart/bed.webp":"b173e0df","assets/cart/wheel.webp":"a91b9705","assets/chars/arnheid.webp":"feb322cb","assets/chars/bear.webp":"cdbafa33","assets/chars/drill.webp":"62537692","assets/chars/einar.webp":"e0205748","assets/chars/foxcat.webp":"cf8a28b2","assets/chars/goose.webp":"c6cdc3bd","assets/chars/hero.webp":"55d40e9a","assets/chars/horse.webp":"91f01a2c","assets/chars/iro.png":"b1f0ce32","assets/chars/kale.png":"ef9a4ca0","assets/chars/ketil.webp":"80a5ab57","assets/chars/leif.webp":"d82df9e4","assets/chars/olmar.webp":"fb8c500b","assets/chars/reapers.webp":"04b665c1","assets/chars/sverkel.webp":"1b590b62","assets/chars/thorfinn.webp":"2fdb3673","assets/chars/thorkel.webp":"b7e88295","assets/chars/torgel.webp":"e174d70f","assets/chars/zmey.webp":"32cff47a","assets/chop/axe.webp":"6f5512fa","assets/chop/bg.webp":"aa5a252e","assets/chop/chip1.webp":"a980689b","assets/chop/chip2.webp":"aa5b0229","assets/chop/chip3.webp":"26128efd","assets/chop/chip4.webp":"b0f7a6d2","assets/chop/chip5.webp":"f70c90d4","assets/chop/halves.webp":"015c02e1","assets/chop/log-crack.webp":"d6d431e2","assets/chop/log-knot.webp":"85e5a219","assets/chop/log.webp":"4f8c3d72","assets/clouds/cloud.webp":"d6dc396b","assets/coop-ladder.webp":"2f29d75d","assets/cows/cow-brown.png":"f1eba949","assets/cows/cow-palevaya.png":"90d3e633","assets/cows/cow-pyatna.png":"8f1f7408","assets/cows/cow-ryzhaya.png":"9a8bd2f2","assets/cows/cow-seraya.png":"cbd6be76","assets/cows/cow-shokolad.png":"9052c7d1","assets/cows/cow-white.png":"4208e067","assets/cowshed/L00.webp":"55f43863","assets/cowshed/L01.webp":"3ca15287","assets/cowshed/L02.webp":"732e6024","assets/cowshed/L03.webp":"c7aba583","assets/cowshed/L04.webp":"462edff6","assets/cowshed/L05.webp":"1757df9f","assets/cowshed/L06.webp":"1757df9f","assets/cowshed/L07.webp":"18204b7b","assets/cowshed/L08.webp":"8e3696ae","assets/cowshed/L09.webp":"9113807b","assets/cowshed/L10.webp":"aaf94161","assets/cowshed/L11.webp":"cb26f7ff","assets/cowshed/L12.webp":"dc1ce424","assets/cowshed/L13.webp":"5484a595","assets/cowshed/L14.webp":"19d13975","assets/cowshed/L15.webp":"70c552d9","assets/cowshed/L16.webp":"117fad88","assets/cowshed/L17.webp":"5094a5c4","assets/cowshed/L18.webp":"5094a5c4","assets/cowshed/L19.webp":"5094a5c4","assets/cowshed/L20.webp":"8ad1f7f7","assets/cowshed/L21.webp":"008cc7d4","assets/cowshed/L26.webp":"643cbd05","assets/cowshed/L27.webp":"f463a894","assets/fence/fence.png":"482a4ab6","assets/fest/table.webp":"e072995a","assets/fields/beds.webp":"622810f6","assets/fields/mouse.webp":"e2f278f2","assets/fields/sheaf.webp":"d9eba813","assets/fields/sickle.webp":"dd51aaa7","assets/fields/stook.webp":"f4ea512e","assets/fields/wheat-plot.webp":"220f0382","assets/fields/wheat-stubble.webp":"155b9e7c","assets/fishing/basket.webp":"5a5be236","assets/fishing/fish.webp":"6cd51ef6","assets/fishing/leaf.webp":"40087e2c","assets/fishing/stream.webp":"0b29891d","assets/fishing/trap.webp":"f69ba675","assets/fishing/twig.webp":"0322aa1f","assets/forest/1a_el-2.webp":"d0ecdd15","assets/forest/1b_el-1.webp":"4e8bd44c","assets/forest/1b_el-2.webp":"47ecccb5","assets/forest/2a_young-3.webp":"af767986","assets/forest/2a_young-5.webp":"e64f7f10","assets/forest/2b_young-2.webp":"915665fd","assets/forest/2b_young-4.webp":"a5b2aeae","assets/forest/3a_pine-1.webp":"7aa783b1","assets/forest/3a_pine-2.webp":"66f8295b","assets/forest/3b_pine-1.webp":"28f66833","assets/forest/3b_pine-2.webp":"fc64cec4","assets/forest/4a_larch-1.webp":"99bbe8a8","assets/forest/4a_larch-2.webp":"c173e450","assets/forest/4b_larch-1.webp":"7ab49f46","assets/forest/4b_larch-2.webp":"0c2fa1ea","assets/forest/5a_stump-2.webp":"552998c5","assets/forest/5a_stump-4.webp":"0a228307","assets/forest/5b_stump-1.webp":"87e81281","assets/forest/5b_stump-3.webp":"52d17c8d","assets/forest/6a_boulder-1.webp":"383fdd62","assets/forest/6a_boulder-2.webp":"2138d7b3","assets/forest/6a_boulder-3.webp":"e9760c17","assets/forest/6b_boulder-1.webp":"3c617116","assets/forest/6b_boulder-3.webp":"a23ba857","assets/forest/6b_boulder-4.webp":"c05e9fd4","assets/forest/6b_boulder-5.webp":"389fcccb","assets/forest/8a_bank-2.webp":"3f9003b1","assets/forest/8a_bank-3.webp":"def287bc","assets/forest/8a_bank-4.webp":"2d568018","assets/forest/8a_bank-6.webp":"ffb7dacd","assets/forest/8b_bank-1.webp":"439ad00c","assets/forest/8b_bank-2.webp":"1c3097dd","assets/forest/8b_bank-3.webp":"a1a2db18","assets/forest/8b_bank-4.webp":"ca47d279","assets/forest/8b_bank-6.webp":"9e1c2535","assets/foxclues/feather.webp":"6eb39842","assets/foxclues/hole.webp":"917efa78","assets/foxclues/tracks.webp":"9bd8fe07","assets/garden/bush-poppy.webp":"0ef74e18","assets/garden/iro.webp":"e1261a96","assets/garden/pebbles-a.webp":"08ff8f1b","assets/garden/pebbles-b.webp":"9c7c14cf","assets/garden/pond.webp":"2a1389cb","assets/garden/rock-flat-daisies.webp":"5a6e43a1","assets/garden/rock-leaning-a.webp":"adacabd0","assets/garden/rock-leaning-b.webp":"c6f4c1b8","assets/garden/rock-long.webp":"9c92e329","assets/garden/rock-moss-flowers.webp":"77c3d3ad","assets/garden/rock-poppies-a.webp":"3475267f","assets/garden/rock-poppies-b.webp":"5e1bafcf","assets/garden/rock-twin.webp":"a77540e3","assets/garden/tuft-clover.webp":"921fdc04","assets/garden/tuft-cornflower.webp":"b972d6ed","assets/garden/tuft-poppy.webp":"4d04d819","assets/ground/grass.jpg":"88377ad5","assets/herbs/chamomile.webp":"7b36b158","assets/herbs/mint.webp":"dd561c3a","assets/herbs/thyme.webp":"f18632dd","assets/house/house.webp":"c7c71063","assets/house/icons/barley-ghost.webp":"ddebd556","assets/house/icons/barley.webp":"01377581","assets/house/icons/cabbage-ghost.webp":"05444949","assets/house/icons/cabbage.webp":"2c2b9225","assets/house/icons/eggs-ghost.webp":"efc9ccd4","assets/house/icons/eggs.webp":"e78fa32b","assets/house/icons/herbs-ghost.webp":"88379733","assets/house/icons/herbs.webp":"c2464622","assets/house/icons/leek-ghost.webp":"a25fb9e3","assets/house/icons/leek.webp":"d88385e9","assets/house/icons/stew-ghost.webp":"29d97203","assets/house/icons/stew.webp":"7339acd0","assets/house/icons/water-ghost.webp":"3f4611a4","assets/house/icons/water.webp":"5c39a0e4","assets/house/recipe-wall.webp":"a9b15ead","assets/house/room.webp":"0fede3c8","assets/house/shelf-empty.webp":"7dff13eb","assets/house/shelf-plank.webp":"11b6366e","assets/house/steps/s0.webp":"e770567f","assets/house/steps/s1.webp":"a88c77f0","assets/house/steps/s2.webp":"752361ce","assets/house/steps/s3.webp":"642e3028","assets/house/steps/s4.webp":"a079ebb0","assets/house/steps/s5.webp":"76bf9d3c","assets/house/steps/s6.webp":"cf53069c","assets/houses/ambar.webp":"bc4a99ac","assets/houses/dlinnyj-dom.webp":"1ba7ca59","assets/houses/dom-deda-lit.webp":"a5cd422b","assets/houses/dom-deda.webp":"7555c710","assets/houses/domik.webp":"e6aba167","assets/houses/drovnik.webp":"fc7e89c9","assets/houses/ketil-dom.webp":"f3974bdf","assets/houses/korovnik.webp":"38120a36","assets/houses/kuryatnik.webp":"5596437a","assets/items/berries.webp":"36a2de12","assets/items/bread.webp":"1ac88294","assets/items/bucket.webp":"6d4fcde3","assets/items/decor-box.webp":"486f660e","assets/items/egg.webp":"de93fecb","assets/items/horseshoe.webp":"72b71531","assets/items/key.webp":"507b9d4d","assets/items/lamp-off.webp":"53ff8ab6","assets/items/lamp-on.webp":"1f255b87","assets/items/shell.webp":"e7a3004a","assets/items/toolbox.webp":"1d585e76","assets/menu/title-bg.webp":"b7173c23","assets/music/chase2.mp3":"da7267dd","assets/music/day.mp3":"8686af77","assets/music/epilogue.mp3":"0e8dec3b","assets/music/evening.mp3":"8bdc2ab9","assets/music/menu.mp3":"3d702fda","assets/music/minigame.mp3":"dfd239c1","assets/paths/dirt.jpg":"fc18d3b2","assets/paths/path-mask.png":"04b3af03","assets/paths/path-rim.png":"5f045027","assets/pond/lily.webp":"3a130338","assets/pond/pond.webp":"fdc45fe3","assets/portraits/iro.webp":"7ded4f4e","assets/portraits/nanamin.webp":"8a155b87","assets/portraits/thorfinn.webp":"c13b7576","assets/portraits/thorkel.webp":"aa097fb5","assets/portraits/torgel.webp":"4163fdf9","assets/portraits/zmey.webp":"db00592d","assets/props/beam-bottom.png":"ceb1ce4c","assets/props/beam-top.png":"10aa1b55","assets/props/bridge-front.webp":"113e6c03","assets/props/bridge.webp":"a651c058","assets/props/chop-block.webp":"482be41e","assets/props/crossing.webp":"7e3e9aa1","assets/props/field-sign-pop.webp":"b400be33","assets/props/field-sign.webp":"cfa0cd37","assets/props/statue.webp":"a0c3abaf","assets/props/stone-boulder.webp":"359b9d5e","assets/props/well.webp":"f97f8974","assets/river/boat-diag.webp":"2e8dc3e9","assets/river/boat-profile-front.webp":"b5583a71","assets/river/boat-profile.webp":"454b8d87","assets/river/boat-side.webp":"6b284a43","assets/river/boat-stern.webp":"7830da73","assets/river/jetty.webp":"0ac3d76b","assets/river/river-0.webp":"872acc7f","assets/river/river-1.webp":"b8b268e1","assets/river/river-paint-L.webp":"6325b65b","assets/river/river-paint-R.webp":"fda3ebb5","assets/river/river-water-L.webp":"1e025299","assets/river/river-water-R.webp":"870c99a6","assets/river/stream-paint-bot.webp":"92fc5d78","assets/river/stream-paint-mid.webp":"3dc9e993","assets/river/stream-paint-top.webp":"391170eb","assets/river/stream-water-bot.webp":"20c53774","assets/river/stream-water-mid.webp":"5b4ecfa1","assets/river/stream-water-top.webp":"0b1755c8","assets/rocks/crag-a1.webp":"aa4c441e","assets/rocks/crag-a2.webp":"72fea653","assets/rocks/crag-a3.webp":"d83beba4","assets/rocks/crag-a4.webp":"3ad7ac41","assets/rocks/crag-a5.webp":"dbc01536","assets/rocks/crag-a6.webp":"764a2caf","assets/rocks/crag-b1.webp":"bafadf37","assets/rocks/crag-b2.webp":"9ed7058b","assets/rocks/crag-b3.webp":"c7a8a72d","assets/rocks/crag-b4.webp":"5383a83f","assets/rocks/crag-b5.webp":"d0f77727","assets/rocks/crag-b6.webp":"cc8fc9b3","assets/rocks/ledge.webp":"d462d212","assets/shields/brush.webp":"3518ce69","assets/shields/pot-b.webp":"7b63aaf5","assets/shields/pot-r.webp":"e5432236","assets/shields/pot-w.webp":"1b38c562","assets/shields/pot-y.webp":"32197861","assets/shields/shield-iron.webp":"faf5bc59","assets/shields/shield.webp":"7cc68b28","assets/skir/berry.webp":"ed8b830b","assets/skir/bowl.webp":"2c7abe79","assets/skir/honey.webp":"78634051","assets/skir/mortar.webp":"f0a1ffdf","assets/skir/pestle.webp":"8c5b4e92","assets/skir/spoon.webp":"fd7f2c21","assets/skir/table.webp":"e41f8acd","assets/trees/bush-1.webp":"dbbf4a0b","assets/trees/bush-2.webp":"3443ea88","assets/trees/bush-3.webp":"49dc7e10","assets/trees/bush-4.webp":"70682cd4","assets/trees/poplar-1.webp":"9f9daf91","assets/trees/poplar-2.webp":"f15ae701","assets/trees/s1-grove-1.webp":"41988a4a","assets/trees/s1-grove-2.webp":"ad1826e8","assets/trees/s1-oak-1.webp":"ceadc004","assets/trees/s1-oak-2.webp":"ac601b33","assets/trees/s2-branchy-2.webp":"3567035d","assets/trees/s2-branchy-3.webp":"bd30274d","assets/trees/s2-grove-1.webp":"0f287691","assets/trees/s2-grove-2.webp":"b7538bd3","assets/trees/s2-oak-1.webp":"88219ab3","assets/trees/s2-oak-2.webp":"45123d53","assets/trees/tree-1.webp":"761ba995","assets/trees/tree-2.webp":"2ef5ab2c","assets/trees/tree-3.webp":"f56c379c","assets/trees/tree-4.webp":"0f76ffd2","assets/winnow/basket.webp":"69d12c77","assets/winnow/bg.webp":"9fe6e228","assets/winnow/chaff.webp":"ad70cbda","assets/winnow/grain.webp":"15ec33f4","assets/winnow/post.webp":"6a47e3d8","assets/winnow/sack-empty.webp":"aefe9ec3","assets/winnow/sack-full.webp":"e5e4373b","assets/wreath/bowB.webp":"f5a2d3ee","assets/wreath/bowR.webp":"6497655f","assets/wreath/braid.webp":"b4a5dabf","assets/wreath/bud.webp":"56701bf2","assets/wreath/cornflower.webp":"74623897","assets/wreath/cornflowers.webp":"e597c76f","assets/wreath/poppy.webp":"8a94c6fd","assets/wreath/ring.webp":"feb00ffd","assets/wreath/rowan.webp":"abb09fd8","assets/wreath/rowan2.webp":"f3a6d498","assets/wreath/strand.webp":"dc856f4f","icons/apple-touch-icon.png":"656106e4","icons/icon-192.png":"717eb487","icons/icon-512.png":"87ee4575","lib/phaser.min.js":"73d8b3a7","manifest.webmanifest":"2d945479"}; // @@HASHES@@
const BASE = new URL('./', self.location).href;                       // …/farm-game/
const rel = u => new URL(u, BASE).href.slice(BASE.length).split('?')[0].split('#')[0];   // 'assets/…/x.webp'
const keyOf = path => ASSET_HASH[path] ? BASE + path + '?h=' + ASSET_HASH[path] : null;

self.addEventListener('install', e => {
  // скачиваем только файлы, которых ещё нет в кэше с ТЕМ ЖЕ отпечатком (неизменённые остаются от прошлых версий)
  e.waitUntil(caches.open(FILES).then(async c => {
    await Promise.all(CORE.map(async u => {
      const path = rel(u), key = keyOf(path);
      if (!key) {   // страница и прочее без отпечатка — как раньше
        const res = await fetch(BASE + path + '?v=' + CACHE, { cache: 'no-store' }); if (res.ok) await c.put(BASE + path, res); return;
      }
      if (await c.match(key)) return;
      const res = await fetch(key, { cache: 'no-store' });
      if (!res.ok) throw new Error(path + ' ' + res.status);
      await c.put(key, res);
    }));
    await self.skipWaiting();
  }));
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== FILES) await caches.delete(k);   // старые кэши «по версиям» (farm-vN)
    const c = await caches.open(FILES);
    for (const req of await c.keys()) {   // убираем устаревшие копии файлов (отпечаток уже другой)
      const u = new URL(req.url), h = u.searchParams.get('h');
      if (h && ASSET_HASH[rel(req.url)] !== h) await c.delete(req);
    }
    await self.clients.claim();
  })());
});

const isPage = req => req.mode === 'navigate' || /\/(index\.html)?$/.test(new URL(req.url).pathname);

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;            // чужие файлы (шрифты) — как обычно
  e.respondWith(caches.open(FILES).then(async cache => {
    if (isPage(req)) {
      // сама игра: свежая из сети, но если сеть медленная — через 4 с берём сохранённую
      const net = fetch(url.pathname, { cache: 'no-cache' }).then(res => {
        if (res.ok) cache.put(BASE + 'index.html', res.clone());
        return res;
      });
      const cached = await cache.match(BASE + 'index.html');
      if (!cached) return net;
      const slow = new Promise(r => setTimeout(() => r(cached), 4000));
      return Promise.race([net.catch(() => cached), slow]);
    }
    const path = rel(req.url);
    // нужный отпечаток: из адреса (игра просит …?h=) или из списка этого service worker (картинки из CSS, музыка)
    const h = url.searchParams.get('h') || ASSET_HASH[path];
    if (h) {
      const key = BASE + path + '?h=' + h;
      const hit = await cache.match(key); if (hit) return hit;
      try {
        const res = await fetch(key, { cache: 'no-store' });
        if (res.ok) { cache.put(key, res.clone()); return res; }
      } catch (err) {}
      // сеть подвела — любая сохранённая копия этого файла лучше зелёной сетки
      const old = await cache.match(BASE + path, { ignoreSearch: true }); if (old) return old;
      return fetch(req);
    }
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  }));
});
