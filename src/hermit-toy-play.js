import { HERMIT_RIGS, getRigToys } from "./hermit-rig-catalog.js";

export const RIG_PLAY_STYLES = Object.freeze({
  snake: Object.freeze({ action: "slither and nudge", result: "Hermit winds along the trail, then gently nudges the toy into place." }),
  dog: Object.freeze({ action: "chase, catch, and return", result: "Hermit bounds after it, catches it, and brings it back for another round." }),
  bird: Object.freeze({ action: "flutter, perch, and peck", result: "Hermit flutters over, lands carefully, and gives the toy a curious tap." }),
  humanoid: Object.freeze({ action: "handle and build", result: "Hermit uses dexterous hands to arrange, assemble, or perform with the toy." }),
  horse: Object.freeze({ action: "nudge and course", result: "Hermit nudges the toy forward and follows it through a measured course." }),
  cat: Object.freeze({ action: "stalk and pounce", result: "Hermit watches the movement, crouches low, then makes a quick playful pounce." }),
  fox: Object.freeze({ action: "investigate and hide", result: "Hermit circles the toy, investigates its clues, and tucks it into a hiding place." }),
  wolf: Object.freeze({ action: "track and cooperate", result: "Hermit follows the trail and invites a companion into a coordinated game." }),
  rabbit: Object.freeze({ action: "hop, nose, and burrow", result: "Hermit hops over, explores with a gentle nose nudge, and investigates the nearby tunnel." }),
  deer: Object.freeze({ action: "forage and step carefully", result: "Hermit searches the toy for a reward, then steps lightly through the course." }),
  dragon: Object.freeze({ action: "hover, grasp, and arrange", result: "Hermit beats those great wings to hover, carefully gathers the treasure, and arranges it in a gleaming little hoard." })
});

export function createToyPlaySession({ onPlay = () => {} } = {}) {
  let activeRig = null;
  let activeToy = null;
  let sequence = 0;

  function selectRig(rigId) {
    if (!Object.hasOwn(HERMIT_RIGS, rigId)) return Object.freeze({ status: "rejected", reason: "unknown-rig" });
    activeRig = rigId;
    activeToy = null;
    return Object.freeze({ status: "selected", rigId });
  }

  function selectToy(toyId) {
    if (!activeRig) return Object.freeze({ status: "rejected", reason: "no-active-rig" });
    if (!getRigToys(activeRig).some(toy => toy.id === toyId)) {
      return Object.freeze({ status: "rejected", reason: "toy-not-available-for-rig", rigId: activeRig });
    }
    activeToy = toyId;
    return Object.freeze({ status: "selected", rigId: activeRig, toyId });
  }

  function play() {
    if (!activeRig || !activeToy) return Object.freeze({ status: "rejected", reason: "select-rig-and-toy-first" });
    const toy = getRigToys(activeRig).find(item => item.id === activeToy);
    const style = RIG_PLAY_STYLES[activeRig];
    const event = Object.freeze({
      schema: "hermit.toy-play.v1",
      sequence: ++sequence,
      rigId: activeRig,
      toyId: activeToy,
      toyName: toy.name,
      action: style.action,
      result: style.result
    });
    onPlay(event);
    return Object.freeze({ status: "played", event });
  }

  return Object.freeze({
    selectRig,
    selectToy,
    play,
    get snapshot() {
      return Object.freeze({ activeRig, activeToy, sequence });
    }
  });
}
