// Round 324 (Mel: "a haberdasher in the country somewhere that I can buy fabric from and cut ribbons. I want a big range";
// then "do 1, 2 and 5": lavender sachets, fabric gift wraps and patchwork): Bobbins & Bolts, in the old mill house on
// the riverbank at the Old Bridge (Lavender Hills). Mireille keeps it, a tape measure round her neck.
//   the counter        thirty bolts (data/fabrics.js), a metre at a time; Mireille will cut it into bows for a coin
//   the cutting table  a metre makes four bows (five with pinking shears), and leaves an offcut
//   the sewing table   lavender sachets (an offcut and a bunch of lavender: two sachets), and patchwork from the
//                      offcuts: a cushion (six) or a quilt (sixteen)
// Fabric metres also wrap gifts, knotted like a furoshiki (game/wrap.js). State: F.haber = {scraps, shears, cut}
import { ITEMS } from "../data/items.js";
import { FABRICS, FAMS, fabricLc } from "../data/fabrics.js";
import { esc } from "../util.js";
import { icon } from "../art/icons.js";

export const BOWS = 4, SHEARS = 25, CUT_FEE = 1, CUSHION = 6, QUILT = 16;
export const LAVENDER = ["bq_lavender", "b_lavbunch"];
for (const [k, fb] of Object.entries(FABRICS)) ITEMS["fab_" + k] = {n: `A metre of ${fabricLc(k)}`, kind: "use", ico: "fab_" + k, wrapFabric: true, price: fb.price,
  what: "A metre of fabric from Bobbins & Bolts: cut it into ribbon bows at the cutting table, or wrap a gift in it."};
Object.assign(ITEMS, {
  lav_sachet: {n: "A lavender sachet", kind: "gift", to: ["mum", "mama", "angelina", "darren"], price: 6, sell: 4, ico: "lav_sachet", craft: true,
    say: "A lavender sachet! Into my drawer it goes. Everything's going to smell like Provence.", what: "Dried lavender sewn into a square of your fabric, tied with a bow."},
  pw_cushion: {n: "A patchwork cushion", kind: "gift", to: "family", price: 22, sell: 16, ico: "pw_cushion", craft: true,
    say: "A patchwork cushion! Every square's a different fabric. You made this? It's going on the good sofa.", what: "Six offcuts sewn into a cushion cover, stuffed plump."},
  pw_quilt: {n: "A patchwork quilt", kind: "gift", to: "family", price: 70, sell: 50, ico: "pw_quilt", craft: true,
    say: "A whole quilt?! Look at all the squares... I'll keep it on the bed forever.", what: "Sixteen offcuts pieced into a little quilt, every square from a different ribbon you cut."}
});
export function haberState(F){ const h = F.haber = F.haber || {}; h.scraps = h.scraps || 0; h.cut = h.cut || 0; return h; }
const inv = F => F.inv = F.inv || {};
const take = (F, id, n = 1) => { const i = inv(F); i[id] -= n; if (i[id] <= 0) delete i[id]; };
const add = (F, id, n = 1) => { const i = inv(F); i[id] = (i[id] || 0) + n; };
export const bowsPer = F => BOWS + (haberState(F).shears ? 1 : 0);
// a metre off the bolt -> true; cut: Mireille cuts it into bows there and then (a coin more)
export function buyMetre(F, k, cut){
  const fb = FABRICS[k]; if (!fb) return null; const cost = fb.price + (cut ? CUT_FEE : 0); if ((F.coins || 0) < cost) return null;
  F.coins -= cost; if (cut) { add(F, "rb_" + k, bowsPer(F)); haberState(F).scraps++; haberState(F).cut++; } else add(F, "fab_" + k); return true;
}
// a metre from the backpack into bows at the cutting table -> how many bows
export function cutMetre(F, k){ if (!FABRICS[k] || !(inv(F)["fab_" + k] > 0)) return 0; take(F, "fab_" + k); const n = bowsPer(F); add(F, "rb_" + k, n); const h = haberState(F); h.scraps++; h.cut++; return n; }
export function buyShears(F){ const h = haberState(F); if (h.shears || (F.coins || 0) < SHEARS) return false; F.coins -= SHEARS; h.shears = true; return true; }
const lavenderIn = F => LAVENDER.find(id => inv(F)[id] > 0);
// two sachets from an offcut and a bunch of lavender
export function sewSachets(F){ const h = haberState(F), lav = lavenderIn(F); if (h.scraps < 1 || !lav) return 0; h.scraps--; take(F, lav); add(F, "lav_sachet", 2); return 2; }
export function sewPatchwork(F, what){ const h = haberState(F), n = what === "quilt" ? QUILT : CUSHION; if (h.scraps < n) return null; h.scraps -= n; const id = what === "quilt" ? "pw_quilt" : "pw_cushion"; add(F, id); return id; }

/* ---------- the panels ---------- */
const coin = () => icon("coin", 13), shut = `<div class="actions"><button class="btn alt small" data-close="1">Close</button></div>`;
const btn = (a, label, on = true, cls = "primary") => `<button class="btn small ${cls}" data-hb="${a}" ${on ? "" : "disabled"}>${label}</button>`;
const metres = F => Object.keys(FABRICS).filter(k => inv(F)["fab_" + k] > 0);
const famTabs = (st) => `<div class="tabs" role="tablist">${Object.entries(FAMS).map(([k, n]) => `<button role="tab" data-hb="fam:${k}" aria-selected="${(st.fam || "velvet") === k}">${esc(n)}</button>`).join("")}</div>`;
export function haberPanel(F, room, st = {}){
  const h = haberState(F), head = (title, sub) => `<span class="tape gingham" aria-hidden="true"></span><h2>${title}</h2><p class="sub">${sub}</p>`;
  if (room === "bv_hhabercut") {
    const ms = metres(F);
    return head("The cutting table", `A long table worn smooth, a brass yardstick set into the edge, and the big scissors on a ribbon. A metre makes ${bowsPer(F)} bows${h.shears ? " with your pinking shears" : ""}, and leaves an offcut for the sewing table.`)
      + (ms.length ? `<ul class="hlist wlist">${ms.map(k => `<li><span class="wpic">${icon("fab_" + k, 30)}</span><span class="wtxt"><b>${esc(FABRICS[k].n)}</b><small>${inv(F)["fab_" + k]} metre${inv(F)["fab_" + k] === 1 ? "" : "s"} with you</small></span><span class="orbtns">${btn("cut:" + k, `Cut ${bowsPer(F)} bows`)}</span></li>`).join("")}</ul>` : `<p class="muted">No fabric with you yet: Mireille's bolts are on the wall behind the counter.</p>`)
      + (h.shears ? `<p class="muted">Your pinking shears: zigzag edges that never fray, and a bow more from every metre.</p>` : `<ul class="hlist wlist"><li><span class="wtxt"><b>Pinking shears</b><small>Zigzag edges that never fray, and five bows from a metre instead of four.</small></span><span class="orbtns">${btn("shears", `Buy them · ${SHEARS} ${coin()}`, (F.coins || 0) >= SHEARS)}</span></li></ul>`) + shut;
  }
  if (room === "bv_hhabersew") {
    const lav = lavenderIn(F);
    return head("The sewing table", `A sewing machine under a lamp, a tin of pins, and a basket for the offcuts. ${h.scraps} offcut${h.scraps === 1 ? "" : "s"} in your basket.`)
      + `<ul class="hlist wlist">
        <li><span class="wpic">${icon("lav_sachet", 30)}</span><span class="wtxt"><b>Lavender sachets</b><small>An offcut and a bunch of lavender (from your garden or Lavender Ridge): two sachets for drawers, gifts or your Christmas stall.${lav ? "" : " No lavender with you."}</small></span><span class="orbtns">${btn("sachet", "Sew two", h.scraps >= 1 && !!lav)}</span></li>
        <li><span class="wpic">${icon("pw_cushion", 30)}</span><span class="wtxt"><b>A patchwork cushion</b><small>${CUSHION} offcuts, pieced together and stuffed plump.</small></span><span class="orbtns">${btn("cushion", "Sew it", h.scraps >= CUSHION)}</span></li>
        <li><span class="wpic">${icon("pw_quilt", 30)}</span><span class="wtxt"><b>A patchwork quilt</b><small>${QUILT} offcuts, a square from every ribbon you've cut. A slow one, and worth it.</small></span><span class="orbtns">${btn("quilt", "Sew it", h.scraps >= QUILT)}</span></li></ul>`
      + `<p class="muted">Every metre you cut leaves an offcut here.</p>` + shut;
  }
  const fam = st.fam || "velvet", list = Object.entries(FABRICS).filter(([, fb]) => fb.fam === fam), cut = !!st.cut;
  return head("Bobbins & Bolts", `Bolts of fabric floor to ceiling, a bell on the door, and Mireille with a tape measure round her neck. "A metre? I'll cut it straight."`)
    + `<label class="hbcut" style="display:flex;gap:8px;align-items:center;margin:4px 0 8px"><input type="checkbox" data-hbcut="1" ${cut ? "checked" : ""}> <span>Have Mireille cut each metre into ${bowsPer(F)} bows for you (+${CUT_FEE} ${coin()})</span></label>`
    + famTabs(st) + `<ul class="hlist wlist">${list.map(([k, fb]) => { const have = inv(F)["fab_" + k] || 0, bows = inv(F)["rb_" + k] || 0, cost = fb.price + (cut ? CUT_FEE : 0);
      return `<li><span class="wpic">${icon("fab_" + k, 30)}</span><span class="wtxt"><b>${esc(fb.n)}</b><small>${fb.price} ${coin()} a metre${have ? ` · ${have} m with you` : ""}${bows ? ` · ${bows} bow${bows === 1 ? "" : "s"}` : ""}</small></span><span class="orbtns">${btn((cut ? "buycut:" : "buy:") + k, cut ? `Buy and cut · ${cost} ${coin()}` : "Buy a metre", (F.coins || 0) >= cost)}</span></li>`; }).join("")}</ul>`
    + `<p class="muted">A metre makes ${bowsPer(F)} ribbon bows at the cutting table. Fabric also wraps a gift beautifully, knotted on top.</p>` + shut;
}
// api: {say, flash, sfx, save, rerender}
export function wireHaber(root, F, st, api){
  root.querySelectorAll("[data-hbcut]").forEach(b => b.onchange = () => { st.cut = b.checked; api.sfx("tap"); api.rerender(); });
  root.querySelectorAll("[data-hb]").forEach(b => b.onclick = () => { const [a, k] = b.dataset.hb.split(":");
    if (a === "fam") { st.fam = k; api.sfx("tap"); return api.rerender(); }
    if (a === "buy" || a === "buycut") { if (!buyMetre(F, k, a === "buycut")) return; api.sfx("coin"); api.flash(a === "buycut" ? `${bowsPer(F)} ${fabricLc(k)} bows` : `A metre of ${fabricLc(k)}`);
      if (a === "buycut") api.say(`Snip, snip: Mireille cuts it into ${bowsPer(F)} bows and folds them in tissue. "Et voilà."`); }
    else if (a === "cut") { const n = cutMetre(F, k); if (!n) return; api.sfx("paper"); api.say(`You measure, mark, and cut: ${n} bows of ${fabricLc(k)}, and an offcut for the sewing basket.`); }
    else if (a === "shears") { if (!buyShears(F)) return; api.sfx("chaching"); api.say("Pinking shears with orange handles. Zigzag edges, and not a thread will fray."); }
    else if (a === "sachet") { if (!sewSachets(F)) return; api.sfx("paper"); api.say("Two little squares, lavender spooned in, stitched shut and tied. The whole table smells of it."); }
    else if (a === "cushion" || a === "quilt") { if (!sewPatchwork(F, a)) return; api.sfx("chime"); api.say(a === "quilt" ? "Sixteen squares, every one a ribbon you've cut, pieced and quilted. It's beautiful." : "Six squares pieced together, stuffed plump. A patchwork cushion."); }
    api.save(); api.rerender(); });
}
