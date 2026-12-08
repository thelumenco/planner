// Round 324 (Mel: "Can I have more cloth/fabric/velvet options for the ribbon. Like a haberdasher in the country somewhere
// that I can buy fabric from and cut ribbons. I want a big range"): the bolts at Bobbins & Bolts, the haberdashery in
// the old mill house by the river at the Old Bridge (Lavender Hills). Each key is one lowercase word (it goes into the
// wrapped parcel's icon name). col: the fabric; col2: its pattern or sheen; pat: how it's drawn; price: coins a metre.
export const FAMS = {velvet: "Velvet", satin: "Satin", gingham: "Gingham", print: "Prints", natural: "Linen and lace", festive: "Festive"};
export const FABRICS = {
  // velvet: rich, soft, the dearest after the lamé
  vburgundy: {n: "Burgundy velvet", fam: "velvet", col: "#7A1F3D", col2: "#9A3A58", pat: "velvet", price: 8},
  vforest: {n: "Forest green velvet", fam: "velvet", col: "#2F5A3A", col2: "#47785A", pat: "velvet", price: 8},
  vmidnight: {n: "Midnight blue velvet", fam: "velvet", col: "#22305A", col2: "#3A4C80", pat: "velvet", price: 8},
  vblush: {n: "Blush velvet", fam: "velvet", col: "#E8A8B4", col2: "#F4C7CF", pat: "velvet", price: 8},
  vmustard: {n: "Mustard velvet", fam: "velvet", col: "#D9A03A", col2: "#E8BC5E", pat: "velvet", price: 8},
  vplum: {n: "Plum velvet", fam: "velvet", col: "#5E2A5A", col2: "#7E4A7A", pat: "velvet", price: 8},
  vblack: {n: "Black velvet", fam: "velvet", col: "#2A2624", col2: "#4A4440", pat: "velvet", price: 8},
  vivory: {n: "Ivory velvet", fam: "velvet", col: "#F4ECD8", col2: "#FFFDF6", pat: "velvet", price: 8},
  // satin: a soft sheen
  sivory: {n: "Ivory satin", fam: "satin", col: "#F6EEDC", col2: "#FFFFFF", pat: "satin", price: 6},
  schampagne: {n: "Champagne satin", fam: "satin", col: "#E8D3A8", col2: "#F6E8C8", pat: "satin", price: 6},
  sduckegg: {n: "Duck-egg satin", fam: "satin", col: "#A8CFC8", col2: "#CFE8E2", pat: "satin", price: 6},
  srose: {n: "Rose satin", fam: "satin", col: "#E88A9E", col2: "#F4B4C2", pat: "satin", price: 6},
  slilac: {n: "Lilac satin", fam: "satin", col: "#B9A6DC", col2: "#D6CBEE", pat: "satin", price: 6},
  sscarlet: {n: "Scarlet satin", fam: "satin", col: "#C8323A", col2: "#E8606A", pat: "satin", price: 6},
  // gingham: cheerful checks
  gred: {n: "Red gingham", fam: "gingham", col: "#C8432F", col2: "#FFFDF6", pat: "gingham", price: 4},
  gblue: {n: "Blue gingham", fam: "gingham", col: "#3E6B8C", col2: "#FFFDF6", pat: "gingham", price: 4},
  gsage: {n: "Sage gingham", fam: "gingham", col: "#7FA36E", col2: "#FFFDF6", pat: "gingham", price: 4},
  gpink: {n: "Pink gingham", fam: "gingham", col: "#E8899A", col2: "#FFFDF6", pat: "gingham", price: 4},
  // prints
  dotsnavy: {n: "Navy polka dot", fam: "print", col: "#2E3A70", col2: "#FFFDF6", pat: "dots", price: 5},
  dotsred: {n: "Cherry polka dot", fam: "print", col: "#C8323A", col2: "#FFFDF6", pat: "dots", price: 5},
  floral: {n: "Meadow floral", fam: "print", col: "#F6EEDC", col2: "#E8566C", pat: "floral", price: 6},
  floralblue: {n: "Cornflower floral", fam: "print", col: "#DCE8F2", col2: "#3E6B8C", pat: "floral", price: 6},
  candy: {n: "Candy stripe", fam: "print", col: "#FFFDF6", col2: "#E8566C", pat: "stripe", price: 5},
  breton: {n: "Breton stripe", fam: "print", col: "#FFFDF6", col2: "#2E3A70", pat: "stripe", price: 5},
  // linen and lace
  linen: {n: "Oatmeal linen", fam: "natural", col: "#D9C9A8", col2: "#C9B48E", pat: "linen", price: 4},
  hessian: {n: "Hessian", fam: "natural", col: "#B9925E", col2: "#9A7A4A", pat: "linen", price: 3},
  lace: {n: "White lace", fam: "natural", col: "#FFFDF6", col2: "#D9D2C4", pat: "lace", price: 7},
  // festive
  tartan: {n: "Christmas tartan", fam: "festive", col: "#B8323A", col2: "#2F5A3A", pat: "tartan", price: 6},
  lamegold: {n: "Gold lamé", fam: "festive", col: "#E3B04B", col2: "#FFF3C4", pat: "lame", price: 10},
  lamesilver: {n: "Silver lamé", fam: "festive", col: "#C9CDD2", col2: "#FFFFFF", pat: "lame", price: 9}
};
// what a bow of it adds to a wrapped gift's price (over twine's 1): the luxurious ones a little more
export const ribbonBonus = key => { const f = FABRICS[key]; return f && ["velvet", "satin", "lace", "lame", "tartan"].includes(f.pat) ? 2 : 1; };
// a fabric's name inside a sentence: lower case, except the proper nouns (Christmas, Breton)
export const fabricLc = key => { const n = (FABRICS[key] || {n: key}).n; return /^(Christmas|Breton)/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1); };
