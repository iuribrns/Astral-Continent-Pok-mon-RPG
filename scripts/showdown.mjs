import { Dex } from "@pkmn/dex";
const legal = (x) =>
  [null, undefined, "Past", "Unobtainable", "LGPE", "Future"].includes(
    x.isNonstandard,
  ) &&
  x.num > 0 &&
  x.gen <= 9;
const mons = {},
  z = {},
  moves = {};
for (const x of Dex.species.all().filter(legal)) {
  mons[x.id] = {
    num: x.num,
    stone: x.requiredItem,
    move: x.requiredMove,
    gmax: x.canGigantamax,
    block: x.cannotDynamax || undefined,
    stats: Object.values(x.baseStats),
  };
}
for (const x of Dex.items.all().filter(legal))
  if (x.zMove)
    z[x.id] = {
      name: x.name,
      result: x.zMove,
      origin: x.zMoveFrom,
      users: x.itemUser,
      type: x.zMoveType,
      text: x.shortDesc,
    };
for (const x of Dex.moves.all().filter(legal))
  moves[x.num] = {
    z: x.zMove,
    max: x.maxMove,
    effect: x.shortDesc,
    contact: !!x.flags.contact,
  };
console.log(JSON.stringify({ mons, z, moves }));
