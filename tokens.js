/* tokens.js — the playable objects, shared by the game (ui.js) and the
   management backend (admin.js). slug drives the movement animation and the
   token-<slug>-move / token-<slug>-stop audio labels. */

/* [emoji, name, slug] */
export const TOKENS = [
  ['🛵', 'Okokari', 'okokari'], ['⛴️', 'Port ferry', 'ferry'], ['🚁', 'News chopper', 'chopper'], ['🐐', 'Market goat', 'goat'],
  ['🪙', 'Naira coin', 'coin'], ['🧊', 'Cooler box', 'cooler'], ['🚕', 'Danfo', 'danfo'], ['🛺', 'Keke Napep', 'keke'],
  ['🚌', 'Voyage bus', 'bus'], ['🐓', 'Rooster', 'rooster'], ['🥁', 'Talking drum', 'drum'], ['👑', 'Beaded crown', 'crown'],
  ['💼', 'Oga briefcase', 'briefcase'], ['🏺', 'Clay pot', 'pot'], ['🦜', 'Parrot', 'parrot'], ['⚖️', 'Chief’s scales', 'scales'],
  ['🪔', 'Kerosene lamp', 'lamp'], ['🎪', 'Tent show', 'tent'],
];

/* how each object travels: engines lean, birds flutter, the chopper hovers… */
export const TOKANIM = {
  okokari: 'anim-ride', danfo: 'anim-ride', keke: 'anim-ride', bus: 'anim-ride',
  chopper: 'anim-fly', ferry: 'anim-sail', parrot: 'anim-flutter',
  goat: 'anim-hop', rooster: 'anim-hop', tent: 'anim-hop',
  coin: 'anim-spin', drum: 'anim-beat', scales: 'anim-sway',
  crown: 'anim-glide', cooler: 'anim-carry', briefcase: 'anim-carry', pot: 'anim-carry', lamp: 'anim-carry',
};

export const slugOf = emoji => (TOKENS.find(t => t[0] === emoji) || [, , 'default'])[2];
