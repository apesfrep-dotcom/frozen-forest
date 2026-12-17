// All the words, fossils and facts for The Dig. Edit text here without touching the game code.

const WORDS = {
  observe: ['observe', 'To look at or study something closely.'],
  fossil: ['fossil', 'What is left of a plant or animal that lived a very, very long time ago.'],
  claim: ['claim', 'An idea you say or write.'],
  quarry: ['quarry', 'A big, deep pit where people dig out rock.'],
  model: ['model', 'A pretend version of something that is too big, too small, or too tricky to study for real.'],
  trait: ['trait', 'Something you can observe about a living thing, like sharp teeth or wide fins.'],
  habitat: ['habitat', 'The place where a plant or animal lives.'],
  evidence: ['evidence', 'Information that helps show if an idea is right or wrong.'],
  ocean: ['ocean', 'A habitat that is a huge area of salt water.'],
  grassland: ['grassland', 'A habitat with mostly grasses and very few trees.'],
  forest: ['forest', 'A habitat with lots of trees.'],
  desert: ['desert', 'A habitat that gets very little rain and is usually hot.'],
  polar: ['polar habitat', 'A habitat that is very cold.']
};

const HABITATS = {
  ocean: { name: 'Ocean', fx: 'bubbles' },
  forest: { name: 'Forest', fx: 'motes' },
  grassland: { name: 'Grassland', fx: 'seeds' },
  desert: { name: 'Desert', fx: 'dust' },
  polar: { name: 'Polar habitat', fx: 'snow' }
};

// look: what a kid can observe. live: the living thing it came from. kind: how it behaves in the wrong place.
const FOSSILS = {
  jaw: { name: 'Jaw with teeth', look: ['Cone-shaped, pointed teeth', 'A long, low jaw'], live: 'alligator', kind: 'gator' },
  shell: { name: 'Shell with plates', look: ['Curved like a bowl', 'Covered in flat plates'], live: 'turtle', kind: 'turtle' },
  leaf: { name: 'Leaf print', look: ['Wide and flat', 'Thin lines run through it'], live: 'leafy', kind: 'plant' },
  stump: { name: 'Stone tree stump', look: ['A thick trunk', 'Roots spread out at the bottom'], live: 'conifer', kind: 'tree' },
  fern: { name: 'Fern print', look: ['Many tiny leaflets', 'Shaped like a feather'], live: 'fern', kind: 'plant' },
  wood: { name: 'Stone log slice', look: ['Round, with rings', 'Bark around the edge'], live: 'conifer', kind: 'tree' },
  fish: { name: 'Fish skeleton', look: ['Fins and a wide tail', 'No legs'], live: 'fish', kind: 'swim' },
  shark: { name: 'Big pointed tooth', look: ['Shaped like a triangle', 'Sharp edges'], live: 'shark', kind: 'swim' },
  clam: { name: 'Ribbed shell', look: ['Hard shell, no bones inside', 'Ridges spread out like a fan'], live: 'clam', kind: 'clam' },
  hoof: { name: 'Leg bone with a hoof', look: ['Long and straight', 'One hard, round hoof'], live: 'horse', kind: 'graze' },
  horsejaw: { name: 'Jaw with flat teeth', look: ['Tall, flat teeth in a row', 'Good for grinding'], live: 'horse', kind: 'graze' },
  mammoth: { name: 'Huge flat tooth', look: ['Bigger than your hand', 'Long ridges across the top'], live: 'mammoth', kind: 'graze' },
  bark: { name: 'Bark print', look: ['A pattern of small diamonds', 'From the trunk of a tree'], live: 'scaletree', kind: 'tree' },
  kstump: { name: 'Stone tree stump', look: ['A thick trunk', 'Roots spread out at the bottom'], live: 'scaletree', kind: 'tree', pic: 'stump' },
  tusk: { name: 'Long curved tusk', look: ['Curved and very long', 'Smooth, with cracks'], live: 'mammoth', kind: 'graze' },
  legbone: { name: 'Huge leg bone', look: ['Thick and heavy', 'Longer than your arm'], live: 'mammoth', kind: 'graze' },
  ammonite: { name: 'Coiled shell', look: ['Winds around in a spiral', 'Ridges all the way around'], live: 'ammonite', kind: 'shell' },
  baculite: { name: 'Long straight shell', look: ['Shaped like a long cone', 'Wide at one end, thin at the other'], live: 'baculite', kind: 'shell' },
  palm: { name: 'Fan-shaped leaf print', look: ['Wider than a dinner plate', 'Folds spread out like a fan'], live: 'palmtree', kind: 'plant' },
  // mystery fossils
  seastar: { name: 'Star-shaped animal', look: ['Five arms', 'No bones or legs'] },
  coral: { name: 'Branching coral', look: ['Branches covered in tiny holes', 'Hard like stone'] },
  bison: { name: 'Skull with horns', look: ['Wide skull, curved horns', 'Flat grinding teeth'] },
  grass: { name: 'Thin blade prints', look: ['Long, skinny blades', 'Many growing close together'] },
  hopper: { name: 'Insect print', look: ['Long back legs for jumping', 'Thin wings'] },
  cone: { name: 'Stone cone', look: ['Woody scales in a spiral', 'Seeds fit between the scales'] },
  nuts: { name: 'Stone nuts', look: ['Hard, wrinkled shells', 'They fell from a tree'] },
  keys: { name: 'Winged seeds', look: ['Each seed has a flat wing', 'Spins as it falls from a branch'] }
};

// How wide each fossil is in a dig, so their sizes make sense next to each other (% of the screen).
const DIGW = { tusk: 12.6, legbone: 12.2, shark: 8, clam: 8.5, leaf: 8.5, fern: 9, hoof: 9.5, mammoth: 10.5, fish: 12, bark: 12, horsejaw: 12.4, wood: 12.4, kstump: 12.4 };

const GROUPS = {
  ocean: ['fish', 'shark', 'clam'],
  forest: ['fern', 'wood', 'leaf'],
  grassland: ['horsejaw', 'mammoth', 'hoof']
};
const MYSTERY = {
  ocean: ['seastar', 'coral'],
  grassland: ['bison', 'grass', 'hopper'],
  forest: ['cone', 'nuts', 'keys']
};
const MYSTERY_HINT = {
  seastar: 'No legs and no bones. Where could a soft animal like this stay wet?',
  coral: 'Coral is an animal that can only live underwater.',
  bison: 'Flat teeth grind up tough food. What grows low to the ground for miles?',
  grass: 'Look how many blades there are. Which habitat is mostly this plant?',
  hopper: 'This insect hops and chews on thin green blades. Where are there lots of those?',
  cone: 'What tall plant drops cones like this one?',
  nuts: 'These fell from something tall. Which habitat has lots of those?',
  keys: 'These seeds spin down from high branches. Where would you find lots of high branches?'
};

// What happens when a living thing is put in a habitat that does not fit.
const WRONG = {
  shell: {
    forest: 'They are stranded on the forest floor. Animals like these need deep, salty water.',
    grassland: 'They are stuck in the grass. They cannot swim or breathe out here.',
    desert: 'They are drying out on the hot sand. They cannot swim or breathe.',
    polar: 'They are lying on frozen ground, with no water to swim in.'
  },
  swim: {
    forest: 'There is no deep water here. With fins and no legs, they cannot get anywhere.',
    grassland: 'They are stuck in the grass. Fins do not work on dry land.',
    desert: 'They are stuck on hot sand. They cannot swim, and they cannot breathe.',
    polar: 'They are lying on frozen ground. Fins are no help up here.'
  },
  graze: {
    ocean: 'They cannot breathe underwater, and there is no grass to eat down here.',
    forest: 'The trees crowd out the grass. Flat teeth need something to grind.',
    desert: 'They are searching for food, but almost nothing grows here.',
    polar: 'Bare rock and snow. There is almost no grass to grind up.'
  },
  tree: {
    ocean: 'Salt water covers everything. Land plants cannot grow down here.',
    grassland: 'One or two trees might grow here. But this spot was full of shady plants.',
    desert: 'The plants are dry and dying. They need much more rain than this.',
    polar: 'The ground is frozen hard. Big roots cannot push down into it.'
  },
  gator: {
    ocean: 'The waves are salty and deep. And where would all those trees have grown?',
    grassland: 'There is no river to hide in. And this spot had more than one or two trees.',
    desert: 'There is no water to swim in, and it is much too dry.',
    polar: 'It is freezing. An alligator needs warm days to move and hunt.'
  }
};
const RIGHT = {
  ocean: 'Look at that! They can swim and find food. Everything here fits the fossils.',
  forest: 'It all fits. There is shade, water, and deep soil for roots.',
  grassland: 'Grass for miles! Flat teeth and hard hooves are perfect here.',
  ellesmere: 'It fits. Warm water to swim in, and tall trees with deep roots.'
};
const HINT = {
  ocean: ids => ids.includes('fish') ? 'Go back to the fossil with fins. What are fins for?' : 'Go back to the ribbed shell. Where do animals with shells like that live?',
  forest: () => 'Look at the shapes again. What grows leaves like those, and where do lots of them grow together?',
  grassland: () => 'Look at those flat teeth. What food would they grind up?',
  ellesmere: () => 'Look at the stone stump. What kind of place would leave behind stumps and leaves?'
};

// good: [fossil it comes from, the evidence]. Only used when that fossil was dug up. bad: true, but not strong evidence, with coaching.
const EVIDENCE = {
  ocean: {
    good: [['fish', 'One animal has fins and a wide tail'], ['clam', 'The ribbed shell is from an animal that lives in water']],
    bad: [['The fossils are very old', 'All fossils are old. Pick something that tells you where the animal lived.'],
      ['They are smaller than my desk', 'Small animals live in every habitat. Pick something that tells you where the animal lived.']]
  },
  forest: {
    good: [['wood', 'The log slice has tree rings and bark'], ['leaf', 'The wide leaf is like the leaves on trees']],
    bad: [['The fossils are very old', 'All fossils are old. Pick something that tells you what grew here.'],
      ['The fossils turned to stone', 'Fossils from any habitat can turn to stone. Pick something that tells you what grew here.']]
  },
  grassland: {
    good: [['horsejaw', 'The teeth are flat for grinding grass'], ['mammoth', 'The big tooth is flat for grinding grass']],
    bad: [['One of them is heavy', 'That tells you about its size, but not where it lived. Think about what it ate.'],
      ['They are brown', 'Bones can turn brown in any kind of rock. Think about what it ate.']]
  }
};

const SEE_OR_CLAIM = [
  ['The teeth are pointed.', 'see', 'Could you point to the teeth and show a friend?'],
  ['The leaf has thin lines in it.', 'see', 'Could you point to the lines and show a friend?'],
  ['The stump is made of stone.', 'see', 'Could you touch it and check right now?'],
  ['There is snow on the ground.', 'see', 'Could you see the snow with your own eyes?'],
  ['The shell piece is curved.', 'see', 'Could you trace the curve with your finger?'],
  ['A big animal lived here.', 'claim', 'Can you see that animal today, or is it an idea about the past?'],
  ['It used to be warm here.', 'claim', 'Can you feel that warm air today, or is it an idea about the past?'],
  ['Many trees once grew here.', 'claim', 'Can you see those trees growing, or is it an idea about the past?'],
  ['This animal could swim.', 'claim', 'Can you watch it swim, or is it an idea about the animal?'],
  ['Something changed this place.', 'claim', 'Can you watch the change happen, or is it an idea?']
];

// Bonus 2: somebody else's claim. Which fossil shows it cannot be right?
const CHECK_CLAIMS = [
  { claim: 'This place was a desert.', hab: 'desert', items: ['fern', 'clam', 'hoof'], pick: 'fern', why: 'Ferns need lots of water, and a desert gets very little rain.', hint: 'Which one needs water to keep dripping down on it, day after day?', skip: ['clam'] },
  { claim: 'This place was always dry land.', hab: 'grassland', items: ['fish', 'horsejaw', 'grass'], pick: 'fish', why: 'An animal with fins and no legs could not live on dry land.', hint: 'Which animal could not walk?' },
  { claim: 'No trees ever grew here.', hab: 'grassland', items: ['stump', 'bison', 'hopper'], pick: 'stump', why: 'A stump with roots means a tree grew right there.', hint: 'Which fossil is part of a tree?' },
  { claim: 'This place was an ocean.', hab: 'ocean', items: ['mammoth', 'clam', 'seastar'], pick: 'mammoth', why: 'A flat grinding tooth is for chewing grass, and grass does not grow in salt water.', hint: 'Which one came from an animal that chewed plants on land?' },
  { claim: 'It was always freezing here.', hab: 'polar', items: ['jaw', 'mammoth', 'grass'], pick: 'jaw', why: 'Alligators need warm weather, so it could not always be freezing.', hint: 'Which one came from an animal that needs warm weather?' }
];

const REAL = {
  true: [
    'Scientists really did find alligator and turtle fossils on Ellesmere Island in the Arctic.',
    'Stone tree stumps still stand there, right where the trees grew about 50 million years ago.',
    'Kansas really was a swampy forest, then an ocean. Much later, mammoths and horses lived there.',
    'Northern Colorado was really an ocean, then a warm forest. Mammoths were found near Milliken after a flood in 1932.',
    'Arizona has a real place full of stone logs. It is called Petrified Forest National Park.',
    'Scientists really follow broken bits uphill, map each fossil, and wrap big ones in plaster.',
    'They need permission to dig. If you find a fossil in a park, leave it there and tell a ranger.'
  ],
  made: [
    'Base Camp, Sam, and the long rock core are part of our story.',
    'The pictures and films were made on a computer. They show our best idea of how it looked.',
    'The mountains and river match in our "then" and "now" pictures. Real land changes much more in 50 million years.',
    'The model quarry was pretend, and so is our Kansas wall. The three real layers are in different parts of the state.'
  ],
  wonder: 'Even when the Arctic was warm, its winters were dark for months. How do you think the animals lived through that?'
};
