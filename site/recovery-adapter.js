const _ = (e) => Object.freeze({ itemId: e, probability: 1 }), v = (e, r = 0, t = 1) => Object.freeze({ visualId: e, offsetWorldUnits: r, sizeMultiplier: t }), z = Object.freeze({
  hero: Object.freeze({
    id: "hero",
    kind: "character",
    name: "The Stranded",
    visualId: "hero",
    formationFootprint: Object.freeze({ lanes: 1, ranks: 1 }),
    attributes: Object.freeze({ maxHealth: 60, attack: 4 }),
    movementSpeedWorldUnitsPerSecond: 335,
    capabilities: Object.freeze(["combat"])
  }),
  miner: Object.freeze({
    id: "miner",
    kind: "character",
    name: "Mara",
    visualId: "miner",
    formationFootprint: Object.freeze({ lanes: 1, ranks: 1 }),
    movementSpeedWorldUnitsPerSecond: 310,
    capabilities: Object.freeze(["combat", "mining"]),
    partyContributions: Object.freeze({ attack: 3 })
  }),
  skeleton: Object.freeze({
    id: "skeleton",
    kind: "creature",
    name: "Skeleton",
    visualId: "skeleton",
    health: 36,
    attack: 8,
    formationFootprint: Object.freeze({ lanes: 1, ranks: 1 }),
    rewards: Object.freeze({ gold: 3, souls: 1 }),
    dropTable: Object.freeze([_("sword"), _("shield"), _("potion")]),
    worldPresentation: Object.freeze([v("skeleton", 0, 1.16)]),
    combatPresentation: Object.freeze([Object.freeze({ visualId: "skeleton", style: "skeleton" })]),
    healthShared: !1
  }),
  "gallery-guard": Object.freeze({
    id: "gallery-guard",
    kind: "creature",
    name: "Cave warden",
    visualId: "rat",
    health: 60,
    attack: 12,
    formationFootprint: Object.freeze({ lanes: 1, ranks: 1 }),
    rewards: Object.freeze({ gold: 6, souls: 2 }),
    dropTable: Object.freeze([_("relic")]),
    worldPresentation: Object.freeze([v("rat", -24.5, 2), v("rat", 24.5, 0.96)]),
    combatPresentation: Object.freeze([Object.freeze({ visualId: "rat", style: "rat-large" })]),
    healthShared: !0
  }),
  "lower-rats": Object.freeze({
    id: "lower-rats",
    kind: "creature",
    name: "Deep rats",
    visualId: "rat",
    health: 38,
    attack: 10,
    formationFootprint: Object.freeze({ lanes: 2, ranks: 1 }),
    rewards: Object.freeze({ gold: 4, souls: 1 }),
    dropTable: Object.freeze([_("pelt")]),
    worldPresentation: Object.freeze([v("rat", -49, 0.84), v("rat", 0, 0.96), v("rat", 49, 1.08)]),
    combatPresentation: Object.freeze([Object.freeze({ visualId: "rat", style: "rat-small" }), Object.freeze({ visualId: "rat", style: "rat-small" })]),
    healthShared: !0
  }),
  golem: Object.freeze({
    id: "golem",
    kind: "creature",
    name: "Seam guardian",
    visualId: "golem",
    health: 51,
    attack: 10,
    formationFootprint: Object.freeze({ lanes: 1, ranks: 1 }),
    rewards: Object.freeze({ gold: 5, souls: 2 }),
    dropTable: Object.freeze([]),
    worldPresentation: Object.freeze([v("golem", 0, 1.16)]),
    combatPresentation: Object.freeze([Object.freeze({ visualId: "golem", style: "golem" })]),
    healthShared: !1
  })
}), Q = Object.freeze(Object.fromEntries(Object.entries(z).filter(([, e]) => e.kind === "creature"))), je = Object.freeze(["hero", "miner", "rat", "golem", "skeleton"]), ke = Object.freeze(["combat", "mining"]), we = 2200, Ie = 1110, T = we, xe = Ie, Se = 170, M = (e) => Object.freeze({ itemId: e, probability: 1 }), w = (e) => Object.freeze(e.dropTable ? { ...e, dropTable: Object.freeze(e.dropTable.map((r) => Object.freeze({ ...r }))) } : e), ee = Object.freeze([
  { id: 1, name: "The upper gallery", tone: "#31423f", y: 190 },
  { id: 0, name: "Entry level", tone: "#414c48", y: 410 },
  { id: -1, name: "The iron seam", tone: "#37434b", y: 630 }
].map(Object.freeze)), te = Object.freeze([
  w({ id: "portal", type: "portal", floor: 0, x: 150, width: 150, name: "Broken portal", text: "The way home has gone dark. Its stone recess is a place to catch your breath and stash what you bring back." }),
  w({ id: "supplies", type: "chest", floor: 0, x: 310, width: 150, name: "Broken crate", text: "A club and two bandages lie among the split boards.", dropTable: [M("club"), M("bandage"), M("bandage")] }),
  w({ id: "skeleton", entityId: "skeleton", type: "enemy", floor: 0, x: 470, width: 150, name: "Skeleton", text: "A skeleton guards the passage to the staircase. Enter its ground to fight." }),
  w({ id: "alcove", type: "chest", floor: 0, x: 630, width: 150, name: "Collapsed alcove", text: "A small cache lies in the rubble. An extra bandage and a relic may be worth the detour.", dropTable: [M("bandage"), M("relic")] }),
  w({ id: "herbs", type: "chest", floor: 0, x: 790, width: 150, name: "Pale herbs", text: "Pale leaves can be bound into a field dressing.", dropTable: [M("bandage")] }),
  w({ id: "gallery-guard", entityId: "gallery-guard", type: "enemy", floor: 0, x: 950, width: 150, name: "Cave warden", text: "A larger cave beast wanders the gallery beyond the stair." }),
  w({ id: "gallery-cache", type: "chest", floor: 0, x: 1270, width: 150, name: "Forgotten shrine", text: "Someone left a bandage amid the candles.", dropTable: [M("bandage")] }),
  w({ id: "lower-rats", entityId: "lower-rats", type: "enemy", floor: 0, x: 1430, width: 150, name: "Deep rats", text: "The west passage leads through a rat nest." }),
  w({ id: "miner", entityId: "miner", type: "recruit", floor: 0, x: 1590, width: 150, name: "Mara’s shelter", text: "Mara, a miner, is stranded beside the seam. Her pick can work deposits you cannot extract alone." }),
  w({ id: "golem", entityId: "golem", type: "enemy", floor: 0, x: 1750, width: 150, name: "Seam guardian", text: "A stone guardian blocks the east passage to the deposit." }),
  w({ id: "ore", type: "ore", floor: 0, x: 1910, width: 200, name: "Iron deposit", text: "An exposed iron seam. Mara can extract ore here." })
]), de = Object.freeze(ee.map(({ id: e }) => Object.freeze({
  id: "stair-" + e,
  type: "stair",
  floor: e,
  x: xe,
  width: 132,
  name: "Central staircase",
  text: "The spiral stair connects the adjacent galleries. Each landing opens to both wings."
}))), ue = Object.freeze([...te, ...de]), b = Object.freeze(Object.fromEntries(ue.map((e) => [e.id, e])));
Object.freeze([
  ["Inspect the broken portal", "Interact with the portal where you arrived."],
  ["Search the broken crate", "Take the club and bandages from the crate east of the portal."],
  ["Equip the club", "Open Inventory, select the club, and equip it before entering the next site."],
  ["Defeat the skeleton", "Enter the passage east of the crate. Your character attacks automatically."],
  ["Search the fallen skeleton", "Take its sword, shield, and healing potion. Equip the sword and shield in Inventory."],
  ["Explore the central staircase", "Use the landing to ascend to the upper gallery or descend toward the iron seam."],
  ["Recruit Mara", "Look east of the lower landing for the miner’s shelter."],
  ["Explore the iron seam", "Reach the lower gallery and take an iron ore into your backpack."],
  ["Expedition complete", "The upper gallery and east wing are open to explore."]
].map(Object.freeze));
function G(e, r, t = "party") {
  return typeof e != "string" || !e || !Object.hasOwn(z, r) || !["party", "enemy"].includes(t) ? null : Object.freeze({ id: e, entityId: r, side: t });
}
function U(e, r = null) {
  return !!(e && typeof e == "object" && typeof e.id == "string" && /^[a-z][A-Za-z0-9-]{0,63}$/.test(e.id) && Object.hasOwn(z, e.entityId) && ["party", "enemy"].includes(e.side) && (!r || e.side === r));
}
const me = 4, pe = 5, Ae = Object.freeze(["party", "enemy"]), be = {
  hero: { side: "party", lane: 1, rank: 3 },
  miner: { side: "party", lane: 2, rank: 2 },
  skeleton: { side: "enemy", lane: 1, rank: 1 },
  "gallery-guard": { side: "enemy", lane: 2, rank: 2 },
  "lower-rats": { side: "enemy", lane: 0, rank: 0 },
  golem: { side: "enemy", lane: 3, rank: 3 }
}, Y = Object.freeze(Object.fromEntries(Object.keys(be).map((e) => [
  e,
  G(e, e, e === "hero" || e === "miner" ? "party" : "enemy")
]))), ye = (e) => z[e]?.formationFootprint ?? null;
function ze({ levelSites: e = te } = {}) {
  const r = Object.fromEntries(Object.entries(Y).map(([i, s]) => [i, { ...s }])), t = Object.fromEntries(Object.entries(be).map(([i, s]) => [i, { ...s }])), n = { participants: r, assigned: t, current: {} };
  for (const i of e.filter((s) => s.type === "enemy")) {
    if (n.participants[i.id]) continue;
    const s = G(i.id, i.entityId, "enemy"), f = Me(n, s);
    f && ve(n, s, f);
  }
  return n;
}
function Te(e, r) {
  const t = ye(e), n = [];
  for (let i = r.lane; i < r.lane + t.lanes; i += 1)
    for (let s = r.rank; s < r.rank + t.ranks; s += 1) n.push(`${r.side}:${i}:${s}`);
  return n;
}
function Ee(e, r, t = Y) {
  const n = t[e] ?? (z[e] ? { entityId: e, side: z[e].kind === "creature" ? "enemy" : "party" } : null), i = n && ye(n.entityId);
  return !!(i && r && typeof r == "object" && Ae.includes(r.side) && r.side === n.side && Number.isInteger(r.lane) && r.lane >= 0 && r.lane + i.lanes <= me && Number.isInteger(r.rank) && r.rank >= 0 && r.rank + i.ranks <= pe);
}
function P(e, { complete: r = !1, participants: t = Y } = {}) {
  if (!e || typeof e != "object" || Array.isArray(e) || !t || typeof t != "object" || Array.isArray(t) || Object.keys(e).some((s) => !U(t[s]) || !Ee(s, e[s], t)) || r && Object.keys(Y).some((s) => !Object.hasOwn(e, s))) return !1;
  const i = /* @__PURE__ */ new Set();
  for (const [s, f] of Object.entries(e))
    for (const y of Te(t[s].entityId, f)) {
      if (i.has(y)) return !1;
      i.add(y);
    }
  return !0;
}
function ve(e, r, t) {
  if (!U(r) || Object.hasOwn(e.participants, r.id)) return !1;
  const n = { ...e.participants, [r.id]: { ...r } }, i = { ...e.assigned, [r.id]: { ...t } };
  return P(i, { participants: n }) ? (e.participants = n, e.assigned = i, !0) : !1;
}
function Me(e, r) {
  if (!U(r)) return null;
  for (let t = 0; t < me; t += 1)
    for (let n = 0; n < pe; n += 1) {
      const i = { side: r.side, lane: t, rank: n }, s = { ...e.assigned, [r.id]: i }, f = { ...e.participants, [r.id]: r };
      if (!Object.hasOwn(e.participants, r.id) && P(s, { participants: f })) return i;
    }
  return null;
}
function Fe(e, r, t = ["hero"]) {
  const n = Array.isArray(t) ? t.map((f) => typeof f == "string" ? f : f.id) : t ? ["hero", "miner"] : ["hero"], i = [.../* @__PURE__ */ new Set([...n, r])], s = Object.fromEntries(i.map((f) => [f, { ...e.assigned[f] }]));
  return Object.values(s).some((f) => !f) || !P(s, { participants: e.participants }) ? !1 : (e.current = s, !0);
}
const N = Object.freeze([
  "weapon",
  "offhand",
  "belt",
  "amulet",
  "ring1",
  "ring2",
  "chest",
  "legs",
  "shoulders",
  "head",
  "boots"
]), W = Object.freeze({
  ore: Object.freeze({ id: "ore", name: "Iron ore", category: "resource" }),
  pelt: Object.freeze({ id: "pelt", name: "Rat pelt", category: "resource" }),
  relic: Object.freeze({ id: "relic", name: "Stone relic", category: "resource" }),
  club: Object.freeze({ id: "club", name: "Club", category: "equipment", slot: "weapon", attackDamage: 10 }),
  sword: Object.freeze({ id: "sword", name: "Sword", category: "equipment", slot: "weapon", attackDamage: 12 }),
  honedSword: Object.freeze({ id: "honedSword", name: "Honed sword", category: "equipment", slot: "weapon", attackDamage: 15 }),
  shield: Object.freeze({ id: "shield", name: "Shield", category: "equipment", slot: "offhand", defense: 2 }),
  bandage: Object.freeze({ id: "bandage", name: "Bandage", category: "consumable", healing: 23 }),
  potion: Object.freeze({ id: "potion", name: "Healing potion", category: "consumable", healing: 38 })
}), H = Object.freeze(Object.fromEntries(Object.entries(W).filter(([, e]) => e.category === "resource").map(([e, r]) => [e, r.name])));
function Pe(e, r) {
  return e === r || e === "ring" && ["ring1", "ring2"].includes(r);
}
function Ne(e, r) {
  const t = W[e];
  return !!(t?.slot && N.includes(r) && Pe(t.slot, r));
}
const K = (e) => typeof e == "string" && /^[a-z][A-Za-z0-9-]*$/.test(e), L = (e) => typeof e == "number" && Number.isFinite(e), k = (e, r = 0) => Number.isSafeInteger(e) && e >= r;
function ie(e, r) {
  return Array.isArray(e) && e.every((t) => t && typeof t == "object" && Object.hasOwn(r, t.itemId) && L(t.probability) && t.probability >= 0 && t.probability <= 1);
}
function $e({ width: e, floors: r, sites: t, stairs: n = [], items: i, entities: s, visuals: f = je, capabilities: y = ke }) {
  const l = [];
  k(e, 1) || l.push("level width must be a positive integer");
  const O = /* @__PURE__ */ new Set();
  (!Array.isArray(r) || !r.length) && l.push("level needs at least one floor");
  for (const o of r ?? [])
    !o || !k(o.id, -Number.MAX_SAFE_INTEGER) || O.has(o.id) ? l.push("floor IDs must be unique safe integers") : O.add(o.id), (!o || typeof o.name != "string" || !o.name.trim() || o.name.length > 64 || !L(o.y) || o.y < 0 || !/^#[0-9a-f]{6}$/i.test(o.tone ?? "")) && l.push("floor definitions require names, finite world Y and a valid color");
  const x = /* @__PURE__ */ new Set();
  for (const [o, c] of Object.entries(i ?? {}))
    (!K(o) || c?.id !== o || x.has(o)) && l.push(`invalid or duplicate item identifier: ${o}`), x.add(o), (!c || typeof c.name != "string" || !c.name.trim() || c.name.length > 80 || !["resource", "equipment", "consumable"].includes(c.category)) && l.push(`invalid item definition: ${o}`), c?.attackDamage !== void 0 && (!k(c.attackDamage, 1) || c.attackDamage > 9999) && l.push(`invalid item attack damage: ${o}`), c?.defense !== void 0 && (!k(c.defense, 1) || c.defense > 9999) && l.push(`invalid item defense: ${o}`), c?.healing !== void 0 && (!k(c.healing, 1) || c.healing > 9999) && l.push(`invalid item healing: ${o}`), c?.slot !== void 0 && c.slot !== "ring" && !N.includes(c.slot) && l.push(`invalid equipment slot: ${o}`), c?.category === "equipment" && !c.slot && l.push(`equipment needs a compatible slot: ${o}`);
  const R = /* @__PURE__ */ new Set();
  for (const [o, c] of Object.entries(s ?? {}))
    (!K(o) || c?.id !== o || R.has(o)) && l.push(`invalid or duplicate entity identifier: ${o}`), R.add(o), (!c || !["character", "creature"].includes(c.kind) || typeof c.name != "string" || !c.name.trim()) && l.push(`invalid entity definition: ${o}`), c?.visualId && !f.includes(c.visualId) && l.push(`unknown visual reference on entity: ${o}`), c?.capabilities !== void 0 && (!Array.isArray(c.capabilities) || c.capabilities.some((d) => !y.includes(d))) && l.push(`unknown capability reference on entity: ${o}`), c?.attributes && Object.entries(c.attributes).some(([, d]) => !k(d, 1) || d > 9999) && l.push(`invalid base attribute on entity: ${o}`), c?.health !== void 0 && (!k(c.health, 1) || c.health > 9999) && l.push(`invalid entity health: ${o}`), c?.attack !== void 0 && (!k(c.attack, 1) || c.attack > 9999) && l.push(`invalid entity attack: ${o}`), c?.movementSpeedWorldUnitsPerSecond !== void 0 && (!L(c.movementSpeedWorldUnitsPerSecond) || c.movementSpeedWorldUnitsPerSecond <= 0) && l.push(`invalid movement speed in world units per second: ${o}`), c?.rewards && Object.entries(c.rewards).some(([, d]) => !k(d) || d > Number.MAX_SAFE_INTEGER) && l.push(`invalid entity reward: ${o}`), c?.partyContributions && Object.entries(c.partyContributions).some(([, d]) => !k(d)) && l.push(`invalid party contribution: ${o}`), c?.dropTable !== void 0 && !ie(c.dropTable, i ?? {}) && l.push(`invalid loot table on entity: ${o}`), c?.worldPresentation !== void 0 && (!Array.isArray(c.worldPresentation) || c.worldPresentation.some((d) => !d || !f.includes(d.visualId) || !L(d.offsetWorldUnits) || !L(d.sizeMultiplier) || d.sizeMultiplier <= 0)) && l.push(`invalid world presentation on entity: ${o}`), c?.combatPresentation !== void 0 && (!Array.isArray(c.combatPresentation) || c.combatPresentation.some((d) => !d || !f.includes(d.visualId) || typeof d.style != "string" || !d.style)) && l.push(`invalid combat presentation on entity: ${o}`), (!c?.formationFootprint || !c.formationFootprint || !k(c.formationFootprint.lanes, 1) || c.formationFootprint.lanes > 4 || !k(c.formationFootprint.ranks, 1) || c.formationFootprint.ranks > 5) && l.push(`invalid formation footprint on entity: ${o}`);
  const $ = /* @__PURE__ */ new Set();
  for (const o of [...t ?? [], ...n ?? []])
    !o || !K(o.id) || $.has(o.id) ? l.push(`invalid or duplicate site identifier: ${o?.id}`) : $.add(o.id), (!o || !O.has(o.floor)) && l.push(`unknown floor reference on site: ${o?.id}`), (!o || !["portal", "chest", "enemy", "recruit", "ore", "stair"].includes(o.type) || !Number.isSafeInteger(o.x) || !Number.isSafeInteger(o.width) || o.width <= 0 || o.x - o.width / 2 < 0 || o.x + o.width / 2 > e) && l.push(`invalid site footprint: ${o?.id}`), o && !ie(o.dropTable ?? [], i ?? {}) && l.push(`invalid site loot table: ${o.id}`), o?.entityId && !Object.hasOwn(s ?? {}, o.entityId) && l.push(`unknown entity reference on site: ${o.id}`), o?.type === "enemy" && s?.[o.entityId]?.kind !== "creature" && l.push(`enemy site must reference a creature: ${o.id}`), o?.type === "recruit" && s?.[o.entityId]?.kind !== "character" && l.push(`recruit site must reference a character: ${o.id}`), o && (typeof o.name != "string" || !o.name.trim() || o.name.length > 80 || typeof o.text != "string" || o.text.length > 500) && l.push(`site needs display text: ${o.id}`);
  return l;
}
function De(e) {
  const r = $e(e);
  if (r.length) throw new TypeError(`Invalid game content: ${r.join("; ")}`);
  return e;
}
const Re = Object.freeze({ width: T, floors: ee, sites: te, stairs: de, places: ue, items: W, entities: z });
De(Re);
const he = 12, Z = z.hero.attributes.maxHealth, qe = z.hero.attributes.attack, re = 6e4, se = 1831565813;
function B(e = se) {
  return {
    floor: 0,
    x: Se,
    hp: Z,
    maxHp: Z,
    playerAttack: qe,
    gold: 0,
    souls: 0,
    inventory: [],
    equipment: Object.fromEntries(N.map((r) => [r, null])),
    claimed: {},
    cleared: {},
    defeated: {},
    respawnAtSimulationMs: {},
    loot: {},
    descended: !1,
    roster: [G("hero", "hero")],
    simulationTimeMs: 0,
    randomState: e >>> 0 || se,
    mode: "assist",
    defeats: 0,
    combat: null,
    move: null,
    transition: null,
    formation: ze(),
    survey: { 0: [0, 575] }
  };
}
const A = "dungeon-expedition", ge = 8, C = A + "-v" + ge, _e = 3e3, Ce = { skeleton: 0, "gallery-guard": 1, "lower-rats": -1, golem: -1 }, Le = 4, X = (e) => ee.some((r) => r.id === e), Ue = (e) => (e.type === "enemy" ? Q[e.entityId]?.dropTable : e.dropTable)?.filter((r) => r.probability > 0).map((r) => r.itemId) ?? [], ce = (e) => {
  const r = b[e];
  return (Q[r?.entityId]?.dropTable ?? []).filter((t) => t.probability === 1).map((t) => t.itemId);
}, g = (e, r) => Object.hasOwn(e, r), p = (e) => e !== null && typeof e == "object" && !Array.isArray(e), F = (e) => Number.isSafeInteger(e) && e >= 0, h = (e, r, t) => Number.isFinite(e) && e >= r && e <= t;
function D(e, r = !1, t = !1, n = !1) {
  const i = Number.isSafeInteger(e?.simulationTimeMs), s = Array.isArray(e?.roster), f = t ? _e : T, y = e?.maxHp ?? Z, l = e?.playerAttack ?? 4;
  if (!p(e) || !X(e.floor) || !h(e.x, 55, f - 50) || !h(y, 1, 5e3) || !h(l, 1, 999) || !h(e.hp, 0, y) || !["assist", "auto"].includes(e.mode)) return null;
  const O = r ? ["gold", "souls", "delivered", "mined", "defeats", ...i ? [] : ["notes"]] : ["gold", "souls", "defeats", ...i ? [] : ["notes"]], x = [...s ? [] : ["miner"], "descended"];
  if (!O.every((a) => F(e[a])) || !x.every((a) => typeof e[a] == "boolean") || r && (!Array.isArray(e.cargo) || e.cargo.length > Le || !e.cargo.every((a) => g(H, a)) || !p(e.storage) || !Object.keys(H).every((a) => F(e.storage[a]))) || !i && (!Array.isArray(e.events) || e.events.length > 32 || !e.events.every((a) => p(a) && F(a.id) && a.id <= e.notes && typeof a.message == "string" && a.message.length <= 300)) || i && (!F(e.simulationTimeMs) || !Number.isSafeInteger(e.randomState) || e.randomState <= 0 || e.randomState > 4294967295) || s && (!e.roster.length || !e.roster.every((a) => U(a, "party")) || new Set(e.roster.map((a) => a.id)).size !== e.roster.length || !e.roster.some((a) => a.id === "hero")) || !p(e.survey) || !g(e.survey, e.floor) || !Object.entries(e.survey).every(([a, u]) => X(Number(a)) && Array.isArray(u) && u.length === 2 && h(u[0], -190, f) && h(u[1], u[0], f + 265)) || !["claimed", "cleared"].every((a) => p(e[a]) && Object.entries(e[a]).every(([u, S]) => g(b, u) && typeof S == "boolean"))) return null;
  const R = Object.values(b).filter((a) => a.type === "enemy");
  if (!p(e.defeated) || !Object.entries(e.defeated).every(([a, u]) => b[a]?.type === "enemy" && u === !0) || R.some((a) => e.cleared[a.id] && !e.defeated[a.id])) return null;
  const $ = i ? e.respawnAtSimulationMs : e.respawnAt;
  if (!p($) || !Object.entries($).every(([a, u]) => b[a]?.type === "enemy" && e.cleared[a] && e.defeated[a] && Number.isSafeInteger(u) && u >= 0) || R.some((a) => e.cleared[a.id] && !g($, a.id)) || !p(e.loot) || !Object.entries(e.loot).every(([a, u]) => {
    if (!Array.isArray(u) || !g(b, a)) return !1;
    const S = b[a];
    if (a === "portal" && !r) return u.every((E) => g(H, E));
    if (S.type !== "chest" && (S.type !== "enemy" || !e.cleared[a])) return !1;
    const Oe = Ue(S), V = /* @__PURE__ */ new Map();
    for (const E of Oe) V.set(E, (V.get(E) ?? 0) + 1);
    for (const E of u) {
      const ae = V.get(E) ?? 0;
      if (ae < 1) return !1;
      V.set(E, ae - 1);
    }
    return !0;
  }) || !p(e.equipment) || Object.keys(e.equipment).length !== N.length || !N.every((a) => g(e.equipment, a) && (e.equipment[a] === null || Ne(e.equipment[a], a))) || !Array.isArray(e.inventory) || e.inventory.length > he) return null;
  const o = /* @__PURE__ */ new Set();
  for (const a of e.inventory) {
    if (!p(a) || !g(W, a.id) || !F(a.count) || a.count === 0) return null;
    if (W[a.id].healing) {
      if (o.has(a.id)) return null;
      o.add(a.id);
    } else if (a.count !== 1) return null;
  }
  const c = e.transition;
  if (c !== null && (!p(c) || !X(c.floor) || typeof c.recovery != "boolean" || !h(c.x, 55, f - 50) || (i ? !h(c.durationMs, 10, 1e3) || !h(c.timeMs, 0, c.durationMs) : !h(c.duration, 0.01, 1) || !h(c.time, 0, c.duration)))) return null;
  const d = e.combat;
  if (d !== null && (!p(d) || !g(b, d.id) || b[d.id].type !== "enemy" || (t ? Ce[d.id] !== e.floor : b[d.id].floor !== e.floor) || !h(d.hp, 1, Q[b[d.id].entityId].health) || (i ? !h(d.playerTimeMs, 0, 720) || !h(d.enemyTimeMs, 0, 780) : !h(d.playerTime, 0, 1) || !h(d.enemyTime, 0, 1)) || typeof d.guard != "boolean" || !F(d.rounds) || !i && (typeof d.message != "string" || d.message.length > 300) || c) || e.hp === 0 && !c?.recovery) return null;
  const j = n ? e.formation : null, oe = B().formation, I = s ? j?.participants : oe.participants, q = s ? j?.assigned : { ...oe.assigned, ...j?.assigned ?? {} };
  if (n && (!p(j) || (s ? Object.keys(j).length !== 3 : Object.keys(j).length !== 2) || !p(j.assigned) || !p(j.current) || s && (!p(I) || !Object.entries(I).every(([a, u]) => u.id === a && U(u)) || Object.keys(I).some((a) => !g(q, a)) || Object.keys(q).some((a) => !g(I, a)) || !P(q, { complete: !0, participants: I }) || !P(j.current, { participants: I })) || !s && (!P(q, { complete: !0, participants: I }) || !P(j.current, { participants: I }))) || s && We(e.roster, I)) return null;
  const m = B();
  for (const a of Object.keys(m)) a !== "move" && a !== "formation" && e[a] !== void 0 && (m[a] = e[a]);
  if (!s && e.miner && m.roster.push(G("miner", "miner")), m.combat) {
    const a = b[m.combat.id].entityId;
    if (m.combat.entityId !== void 0 && m.combat.entityId !== a) return null;
    m.combat.entityId = a;
  }
  if (j && (m.formation = {
    participants: Object.fromEntries(Object.entries(I).map(([a, u]) => [a, { ...u }])),
    assigned: Object.fromEntries(Object.entries(q).map(([a, u]) => [a, { ...u }])),
    current: Object.fromEntries(Object.entries(j.current).map(([a, u]) => [a, { ...u }]))
  }), m.combat) {
    const a = [...m.roster.map((S) => S.id), m.combat.id], u = m.formation.participants[m.combat.id];
    if (!u || u.side !== "enemy" || u.entityId !== b[m.combat.id]?.entityId || j && (Object.keys(m.formation.current).length !== a.length || a.some((S) => !g(m.formation.current, S)))) return null;
    j || Fe(m.formation, m.combat.id, m.roster);
  } else if (Object.keys(m.formation.current).length) return null;
  return i || Ve(m), m;
}
function We(e, r) {
  return e.some((t) => !r?.[t.id] || r[t.id].entityId !== t.entityId || r[t.id].side !== "party");
}
function Ve(e) {
  e.simulationTimeMs = 0, e.respawnAtSimulationMs = {};
  for (const r of Object.keys(e.defeated))
    e.cleared[r] && (e.respawnAtSimulationMs[r] = re);
  e.combat && (e.combat.playerTimeMs = Math.round((e.combat.playerTime ?? 0) * 1e3), e.combat.enemyTimeMs = Math.round((e.combat.enemyTime ?? 0) * 1e3), delete e.combat.playerTime, delete e.combat.enemyTime, delete e.combat.message), e.transition && (e.transition.timeMs = Math.round(e.transition.time * 1e3), e.transition.durationMs = Math.round(e.transition.duration * 1e3), delete e.transition.time, delete e.transition.duration), delete e.respawnAt, delete e.events, delete e.notes;
}
function ne(e) {
  const r = D(e, !0, !0);
  if (!r) return null;
  const t = B();
  for (const s of Object.keys(t)) s !== "move" && r[s] !== void 0 && (t[s] = r[s]);
  const n = [...e.cargo];
  for (const s of Object.keys(H)) {
    if (e.storage[s] > 1e4) return null;
    for (let f = 0; f < e.storage[s]; f += 1) n.push(s);
  }
  t.loot = { ...r.loot };
  const i = [];
  for (const s of n)
    t.inventory.length < he ? t.inventory.push({ id: s, count: 1 }) : i.push(s);
  if (i.length && (t.loot.portal = [...t.loot.portal ?? [], ...i]), t.x = Math.max(55, Math.min(T - 50, t.x)), t.survey = Object.fromEntries(Object.entries(t.survey).map(([s, f]) => {
    const y = Math.max(-190, Math.min(T, f[0]));
    return [s, [y, Math.max(y, Math.min(T + 265, f[1]))]];
  })), t.combat) {
    t.floor = 0, t.x = b[t.combat.id].x;
    const s = t.survey[0] ?? [t.x, t.x];
    t.survey[0] = [Math.min(s[0], t.x), Math.max(s[1], t.x)];
  }
  return t.transition && (t.transition = { ...t.transition, x: t.x }), t;
}
function He(e) {
  const r = D(e, !1, !0);
  if (!r) return null;
  const t = B();
  for (const n of Object.keys(t)) n !== "move" && r[n] !== void 0 && (t[n] = r[n]);
  if (t.x = Math.max(55, Math.min(T - 50, r.x)), t.survey = Object.fromEntries(Object.entries(r.survey).map(([n, i]) => {
    const s = Math.max(-190, Math.min(T, i[0])), f = Math.max(s, Math.min(T + 265, i[1]));
    return [n, [s, f]];
  })), r.combat) {
    t.floor = 0, t.x = b[r.combat.id].x;
    const n = t.survey[0] ?? [t.x, t.x];
    t.survey[0] = [Math.min(n[0], t.x), Math.max(n[1], t.x)];
  } else if (r.floor === 0) {
    const n = t.survey[0] ?? [t.x, t.x];
    t.survey[0] = [Math.min(n[0], t.x), Math.max(n[1], t.x)];
  }
  return t.transition && (t.transition = { ...t.transition, x: t.x }), t;
}
function le(e, r) {
  if (!p(e) || !["unarmed", "rusted", "honed"].includes(e.weapon) || !F(e.bandages) || !["claimed", "cleared", "loot"].every((l) => p(e[l]) && Object.entries(e[l]).every(([O, x]) => (O === "rat" || g(b, O)) && typeof x == "boolean"))) return null;
  const t = { ...e.cleared };
  g(t, "rat") && (t.skeleton = t.rat, delete t.rat);
  const n = {};
  for (const [l, O] of Object.entries(e.loot))
    b[l]?.type === "enemy" && t[l] && (n[l] = O ? ce(l) : []);
  t.skeleton && (n.skeleton = ce("skeleton"));
  const i = e.combat?.id === "rat" ? { ...e.combat, id: "skeleton" } : e.combat, s = Object.fromEntries(Object.entries(t).filter(([l, O]) => O && b[l]?.type === "enemy")), f = Object.fromEntries(Object.keys(s).map((l) => [l, r + re])), y = {
    ...e,
    combat: i,
    cleared: t,
    defeated: s,
    respawnAt: f,
    loot: n,
    delivered: e.delivered ?? 0,
    mined: e.mined ?? 0,
    cargo: e.cargo ?? [],
    storage: e.storage ?? { ore: 0, pelt: 0, relic: 0 },
    inventory: e.bandages ? [{ id: "bandage", count: e.bandages }] : [],
    equipment: Object.fromEntries(N.map((l) => [
      l,
      l === "weapon" ? { unarmed: null, rusted: "sword", honed: "honedSword" }[e.weapon] : null
    ]))
  };
  return ne(y);
}
function Ye(e, r) {
  if (!p(e) || !p(e.cleared)) return null;
  const t = Object.fromEntries(Object.entries(e.cleared).filter(([f, y]) => y && b[f]?.type === "enemy")), n = Object.fromEntries(Object.keys(t).map((f) => [f, r + re])), i = { ...e.claimed };
  for (const f of Object.keys(t))
    e.loot?.[f]?.length || (i[f] = !0);
  if (!p(e.equipment) || Object.keys(e.equipment).length !== 2 || !["weapon", "shield"].every((f) => g(e.equipment, f))) return null;
  const s = Object.fromEntries(N.map((f) => [f, null]));
  return s.weapon = e.equipment.weapon, s.offhand = e.equipment.shield, ne({ ...e, claimed: i, equipment: s, defeated: t, respawnAt: n });
}
function fe(e, { allowLegacy: r = !1, now: t = Date.now() } = {}) {
  try {
    const n = JSON.parse(e);
    return p(n) ? n.format === A && n.version === ge || n.format === A && n.version === 7 || n.format === A && n.version === 6 ? D(n.state, !1, !1, !0) : n.format === A && n.version === 5 ? D(n.state) : n.format === A && n.version === 4 ? He(n.state) : n.format === A && n.version === 3 ? ne(n.state) : n.format === A && n.version === 2 ? Ye(n.state, t) : n.format === A && n.version === 1 ? le(n.state, t) : r && !g(n, "format") ? le(n, t) : null : null;
  } catch {
    return null;
  }
}
const Be = Object.freeze([
  "dungeon-expedition-save-v3",
  "dungeon-expedition-save-backup",
  "dungeon-expedition-save-v2",
  "dungeon-expedition-0.1"
]);
function Ge(e) {
  try {
    const r = JSON.parse(e);
    if (r?.format === "dungeon-expedition" && Number.isSafeInteger(r.version))
      return "dungeon-expedition-v" + r.version;
  } catch {
  }
  return "legacy-unversioned";
}
function Ke(e, r) {
  try {
    if (!Array.isArray(r) || !r.includes(C))
      return { safe: !1, saveFormat: C, reason: "package-save-format" };
    let t = !1;
    for (const n of Be) {
      const i = e.getItem(n);
      if (i === null) continue;
      t = !0;
      const s = fe(i) || fe(i, { allowLegacy: !0 }), f = Ge(i);
      if (!s || !r.includes(f))
        return { safe: !1, saveFormat: C, reason: "unsupported-save", key: n };
    }
    return { safe: !0, saveFormat: C, found: t };
  } catch {
    return { safe: !1, saveFormat: C, reason: "storage-unavailable" };
  }
}
const Xe = "4b9296c14cbd60aed0f4b6c65c39bb1a00c4b40c", Je = "57a854588f32c51bd815ebfdc91e87e24a92cbae370cffe59b1b62397d5ddb7d", J = (e) => typeof e == "string" && /^[a-f0-9]{64}$/.test(e);
function Ze(e, r, t, n) {
  if (!e || e.state !== "activated" || !t || !n || n.ready !== !0 || n.id !== t || e.scriptURL !== new URL("worker.js", r).href || !J(n.sha256)) return !1;
  const i = n.provenance;
  return !i || typeof i != "object" ? !1 : t === "dungeon-0.1.21" ? n.version === "0.1.21" && i.kind === "launcher-native release" && i.sourceVersion === "0.1.21" : t === "dungeon-0.1.19-launcher-r04" ? n.version === "0.1.19+launcher.r04" && i.kind === "adapted deployed release" && i.sourceVersion === "0.1.19" && i.sourceDeploymentCommit === Xe && i.sourceWorkerKey === Je && J(i.adaptationSha256) && J(i.adaptationFilesSha256) : !1;
}
const Qe = "dungeon-0.1.19-launcher-r04", et = "assets/index-DTSfoVsy.js";
function tt(e, r) {
  return new Promise((t, n) => {
    const i = new MessageChannel(), s = setTimeout(() => {
      i.port1.close(), n(new Error("The verified Dungeon launcher did not answer the recovery check."));
    }, 8e3);
    i.port1.onmessage = (f) => {
      clearTimeout(s), i.port1.close(), t(f.data);
    }, e.postMessage({ type: "status", id: r }, [i.port2]);
  });
}
async function rt(e = {}) {
  const r = e.href ?? window.location.href, t = e.navigatorRef ?? navigator, n = e.storage ?? localStorage, i = new URL(r), s = new URL("../../", i), f = i.searchParams.get("package");
  if (f !== Qe || i.searchParams.get("launcher") !== s.href || [...i.searchParams.keys()].sort().join(",") !== "launcher,package")
    throw new Error("The historical game opened outside its verified launcher context.");
  const y = t.serviceWorker?.controller;
  if (!y) throw new Error("The verified Dungeon launcher worker is not controlling this recovery package.");
  const l = await (e.requestStatus || tt)(y, f);
  if (!Ze(y, s.href, f, l))
    throw new Error("The 0.1.19 recovery identity does not match the active Dungeon launcher.");
  const O = Ke(n, l.compatibleSaveFormats);
  if (l.saveFormat !== O.saveFormat || !O.safe)
    throw new Error("This 0.1.19 recovery cannot safely open every saved expedition. Saved bytes were left unchanged.");
  try {
    Object.defineProperty(t, "serviceWorker", { configurable: !0, value: void 0 });
  } catch {
    throw new Error("The historical package worker could not be disabled safely.");
  }
  if (t.serviceWorker !== void 0) throw new Error("The historical package worker is still available.");
  const x = new URL(et, i).href;
  return e.loadLegacy ? e.loadLegacy(x) : import(
    /* @vite-ignore */
    x
  );
}
export {
  rt as launchLegacyRecovery
};
