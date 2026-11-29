/**
 * Hermit's body forms and play affordances.
 * Toys are authored per rig; a shared identity does not imply identical play.
 */
export const HERMIT_RIGS = Object.freeze({
  snake: { label: "Snake", movement: "slither", toys: ["warm-rock", "scent-trail", "tunnel", "rolling-orb"] },
  dog: { label: "Dog", movement: "bound", toys: ["fetch-ball", "tug-rope", "scent-puzzle", "chew-toy"] },
  bird: { label: "Bird", movement: "flutter", toys: ["feather-wand", "hanging-bell", "perch-maze", "shiny-chime"] },
  humanoid: { label: "Humanoid", movement: "gesture", toys: ["building-blocks", "paint-kit", "marble-run", "puppet-theatre"] },
  horse: { label: "Horse", movement: "gallop", toys: ["rolling-barrel", "ground-poles", "grooming-brush", "treat-puzzle"] },
  cat: { label: "Cat", movement: "prowl", toys: ["feather-wand", "rolling-mouse", "scratching-post", "sunbeam-platform"] },
  fox: { label: "Fox", movement: "trot", toys: ["scent-puzzle", "burrow-box", "rattle-ball", "hide-and-seek"] },
  wolf: { label: "Wolf", movement: "stride", toys: ["pack-tug", "scent-trail", "tracking-puzzle", "howl-echo"] },
  rabbit: { label: "Rabbit", movement: "hop", toys: ["hay-maze", "dig-box", "willow-ball", "tunnel-run"] },
  deer: { label: "Deer", movement: "leap", toys: ["forage-board", "soft-bell", "branch-maze", "meadow-course"] },
  dragon: { label: "Golden Dragon", movement: "soar", toys: ["treasure-sort", "wind-ribbons", "crystal-puzzle", "mountain-perch", "glittering-hoard"] }
});

export const HERMIT_TOYS = Object.freeze({
  "warm-rock": ["Warm stone", "A sun-warmed smooth stone to curl around and investigate."],
  "scent-trail": ["Scent trail", "A trail of changing scents to follow through the room."],
  tunnel: ["Crawl tunnel", "A flexible tunnel with bends, shadows, and little discoveries."],
  "rolling-orb": ["Rolling orb", "A slow rolling sphere to follow and nudge."],
  "fetch-ball": ["Fetch ball", "A soft ball to chase, catch, and bring back."],
  "tug-rope": ["Tug rope", "A sturdy rope toy for a cooperative pull-and-release game."],
  "scent-puzzle": ["Scent puzzle", "A puzzle that hides a scent-marked reward."],
  "chew-toy": ["Chew toy", "A durable textured toy made for safe chewing."],
  "feather-wand": ["Feather wand", "A drifting feather lure for tracking and pouncing."],
  "hanging-bell": ["Hanging bell", "A suspended bell that responds to a gentle tap."],
  "perch-maze": ["Perch maze", "A tiered route of safe perches and short flights."],
  "shiny-chime": ["Shiny chime", "A light-catching chime that makes a soft sound."],
  "building-blocks": ["Building blocks", "A set of pieces to stack, sort, and invent with."],
  "paint-kit": ["Paint kit", "A washable color kit for making shared pictures."],
  "marble-run": ["Marble run", "A buildable track for watching small spheres travel."],
  "puppet-theatre": ["Puppet theatre", "Characters and a little stage for making stories."],
  "rolling-barrel": ["Rolling barrel", "A light barrel to nudge and follow around a course."],
  "ground-poles": ["Ground poles", "A low obstacle pattern for careful stepping and play."],
  "grooming-brush": ["Grooming brush", "A soft brush for a calm grooming routine."],
  "treat-puzzle": ["Treat puzzle", "A simple puzzle that rewards patient investigation."],
  "rolling-mouse": ["Rolling mouse", "A small rolling toy with unpredictable turns."],
  "scratching-post": ["Scratching post", "A stable textured post for stretching and scratching."],
  "sunbeam-platform": ["Sunbeam platform", "A raised soft platform for watching the room."],
  "burrow-box": ["Burrow box", "A box with hidden passages and safe hiding places."],
  "rattle-ball": ["Rattle ball", "A lightweight ball with a gentle sound inside."],
  "hide-and-seek": ["Hide and seek", "A game of finding objects tucked around the space."],
  "pack-tug": ["Pack tug", "A cooperative tug game built around shared timing."],
  "tracking-puzzle": ["Tracking puzzle", "A trail with turns and clues to work through."],
  "howl-echo": ["Howl echo", "A call-and-response sound game."],
  "hay-maze": ["Forage maze", "A maze with safe forage pockets to discover."],
  "dig-box": ["Dig box", "A contained soft substrate for digging and exploring."],
  "willow-ball": ["Willow ball", "A lightweight woven ball to nose and roll."],
  "tunnel-run": ["Tunnel run", "A short sequence of connected tunnels."],
  "forage-board": ["Forage board", "A board with safe pockets for searching and sorting."],
  "soft-bell": ["Soft bell", "A quiet bell to investigate without startling sounds."],
  "branch-maze": ["Branch maze", "A branching route of low obstacles and turns."],
  "meadow-course": ["Meadow course", "A gentle open course for careful movement."],
  "treasure-sort": ["Treasure sorting", "A collection of oversized, rounded treasures to sort by color and shape."],
  "wind-ribbons": ["Wind ribbons", "Long floating ribbons to follow with wing and tail movements."],
  "crystal-puzzle": ["Crystal puzzle", "A glowing geometric puzzle that rewards patient problem-solving."],
  "mountain-perch": ["Mountain perch", "A broad elevated platform for surveying the Workshop like a great dragon."],
  "glittering-hoard": ["Glittering hoard", "A beautiful pile of oversized golden tokens to arrange and admire."]
});

export function getRigToys(rigId) {
  const rig = HERMIT_RIGS[rigId];
  if (!rig) return Object.freeze([]);
  return Object.freeze(rig.toys.map(id => Object.freeze({ id, name: HERMIT_TOYS[id][0], description: HERMIT_TOYS[id][1] })));
}

export function validateRigCatalog() {
  const ids = Object.keys(HERMIT_RIGS);
  const errors = [];
  if (ids.length !== 11) errors.push("Expected eleven selectable body forms.");
  for (const [id, rig] of Object.entries(HERMIT_RIGS)) {
    if (!rig.label || !rig.movement || !Array.isArray(rig.toys) || rig.toys.length === 0) errors.push("Incomplete rig: " + id);
    for (const toy of rig.toys) if (!HERMIT_TOYS[toy]) errors.push("Unknown toy " + toy + " on " + id);
  }
  return Object.freeze({ valid: errors.length === 0, errors: Object.freeze(errors), rigCount: ids.length });
}
