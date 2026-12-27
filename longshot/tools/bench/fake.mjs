// A small stand-in for the parts of Longshot that Seven Sages uses, so its tests run without the game or Longshot.
// It follows the types' wording (longshot.d.ts, longshot-testing.d.ts). `Longshot.exe mod test` runs the same test
// files on Longshot's own fake game and has the last word.

class Event {
  #subs = new Set();
  on(fn, filter = {}) {
    const sub = { fn, filter };
    this.#subs.add(sub);
    const off = () => this.#subs.delete(sub);
    return { off, [Symbol.dispose]: off };
  }
  fire(data, game) {
    for (const sub of [...this.#subs]) {
      if (!this.#subs.has(sub)) continue;
      if (Object.entries(sub.filter).some(([k, v]) => data[k] !== undefined && data[k] !== v)) continue;
      try {
        sub.fn(data);
      } catch (e) {
        game.faults.push(e);
      }
    }
  }
}

class Store {
  constructor(data = {}) {
    this.data = data;
  }
  get(key) {
    return this.data[key] === undefined ? null : structuredClone(this.data[key]);
  }
  has(key) {
    return key in this.data;
  }
  set(key, value) {
    this.data[key] = structuredClone(value);
  }
  remove(key) {
    delete this.data[key];
  }
  keys() {
    return Object.keys(this.data);
  }
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const DESTINATIONS = [
  "Kokiri Forest", "Sacred Forest Meadow", "Hyrule Field",  "Kakariko Village", "Graveyard",
  "Death Mountain Trail", "Goron City", "Zora's River", "Zora's Domain", "Zora's Fountain", "Lake Hylia",
  "Gerudo Valley", "Gerudo Fortress", "Desert Colossus", "Market", "Hyrule Castle",
];

/** The style properties Longshot 4.3.1 takes. Its types list more than it does (radialGradient), and one it doesn't know
 *  loses the whole screen. */
const STYLES = new Set(("display boxSizing position direction overflow inset margin padding border size minSize maxSize aspectRatio "
  + "alignItems alignSelf justifyItems justifySelf alignContent justifyContent gap flexDirection flexWrap flexBasis flexGrow "
  + "flexShrink gridTemplateRows gridTemplateColumns gridAutoFlow gridRow gridColumn color fontSize fontWeight fontStyle "
  + "lineHeight letterSpacing wordSpacing font fontVariantNumeric textAlign textWrapMode background borderColor borderRadius "
  + "boxShadow opacity accent translate scale rotate transition enter exit drift hover focus press selected disabled keys").split(" "));

/** Checks a tree's styles and draws its canvases. */
function render(node) {
  if (Array.isArray(node)) return node.forEach(render);
  if (!node?.props) return;
  for (const k of Object.keys(node.props.style ?? {}))
    if (!STYLES.has(k)) throw new TypeError(`<${node.type?.name ?? node.type}>'s style has no property "${k}"`);
  node.props.onDraw?.(new Proxy({}, { get: () => () => {} }), {});
  render(node.props.children);
}

export class FakeGame {
  isReal = false;
  faults = [];
  logs = [];
  writes = [];
  actorWrites = [];
  grants = [];
  notices = [];
  spawns = [];
  travels = [];
  /** Buttons mods pressed for the player. The game here does nothing with them. */
  presses = [];
  /** What the player does with a window a mod shows, given its mount. */
  onMount = null;
  rules = [];
  shapes = [];
  lights = [];
  settings = {};
  speedRate = 1;
  frame = 0;
  time = 0;
  #state = { mode: "title", map: null, age: "child", timeOfDay: 12, savedPlace: null, loading: false };
  #player = null;
  #flags = new Map();
  #actors = new Map();
  #held = new Map();
  #worldStates = new Map();
  #missing = new Set(["game.textShown"]);
  #queue = [];
  #later = [];
  #timers = new Set();
  #stores = { global: new Store(), profile: new Store(), save: new Store() };
  #slot = null;
  #equipment = new Map();
  #selected = null;
  #target = null;
  #pad = new Map();
  /** What mod.toml asks for (run.mjs reads it). Null: not checked. */
  permissions = null;
  /** Whether the mod holds the game still (game.pause). */
  held = false;
  /** Link's bones, as actors.pose gives them. */
  pose = null;
  /** What a mod poses on Link now, by bone. */
  posed = {};
  /** The left stick, as the player tilts it. */
  stick = { x: 0, y: 0 };
  /** Which controller button each keybind setting has by default: run.mjs reads them from mod.toml. */
  pads = {};
  #keys = [];
  #actions = [];
  #events = {};
  #ages = [];

  constructor() {
    for (const n of ["frame", "update", "mapLoading", "mapLoaded", "saveWriting", "flagChanged", "flagsChanged", "paused",
      "songPlayed", "saveLoaded", "checked", "granted", "equipmentChanged", "checksReset", "removed", "spawned", "died",
      "damaged", "guarded", "lifted", "thrown", "dropped", "animated", "stopping"])
      this.#events[n] = new Event();
    this.gfx = { world: { shapes: this.shapes } };
    this.snapshot = {};
    this.siteNames ??= [];
    this.sites = { reach: (name, { flags }) => ({ answer: this.siteNames.includes(name) && Number(flags) < (this.snapshot.on ?? 0) }) };
    this.input = { tapKey: (key) => (this.#keys.push(key), this) };
    this.modules = this.#modules();
  }

  // ---- what a test does ----
  enterMap(map, { age, timeOfDay } = {}) {
    const from = this.#state.map;
    this.#state = { ...this.#state, mode: "play", loading: false, map, age: age ?? this.#state.age, timeOfDay: timeOfDay ?? 12 };
    this.#player ??= { life: 12, maxLife: 12, rupees: 0, position: { x: 0, y: 0, z: 0 }, velocity: { x: 0, y: 0, z: 0 },
      heartPieces: null, gait: null };
    if (this.#slot === null) this.loadSlot(0);
    this.#send("mapLoading", { from });
    this.#send("mapLoaded", { map, from });
    return this;
  }
  loadSlot(slot) {
    this.#slot = slot;
    this.#send("saveLoaded", { slot, playthroughId: `p${slot}` });
    return this;
  }
  setState(partial) {
    const loading = partial.mode === "loading" && this.#state.mode !== "loading";
    Object.assign(this.#state, partial);
    if (loading) this.#send("mapLoading", { from: this.#state.map });
    return this;
  }
  toTitle() {
    this.#player = null;
    return this.setState({ mode: "title", map: null });
  }
  setPlayer(partial) {
    this.#player = partial && { ...this.#player, ...partial };
    return this;
  }
  player() {
    return this.#player && { ...this.#player, frame: this.frame };
  }
  state() {
    return { ...this.#state, frame: this.frame };
  }
  setFlag(name, value) {
    this.#flags.set(name, value);
    return this;
  }
  flag(name) {
    return this.#flags.get(name) ?? 0;
  }
  worldState(name) {
    return this.#worldStates.get(name) ?? null;
  }
  setHeld(item, count) {
    this.#held.set(item, count);
    return this;
  }
  setEquipment(slot, item, { worn = true } = {}) {
    this.#equipment.set(slot, { item, worn: worn && item !== null });
    const flag = { tunic: "EquipArmor", shield: "EquipShield", boots: "EquipBoot", accessory: "EquipHeadArmor" }[slot];
    if (flag) this.setFlag(`PlayerStatus.${flag}`, item ?? "");
    if (slot === "accessory") this.setFlag("PlayerStatus.IsActiveHeadArmor", worn && item ? 1 : 0);
    this.#send("equipmentChanged", { slot, item: worn ? item : null });
    return this;
  }
  /** The item in the game's own item slot (only this bench has this). */
  setSelected(item) {
    this.#selected = item;
    return this;
  }
  setTarget(key) {
    this.#target = key;
    return this;
  }
  hold(button, frames = 6) {
    this.#pad.set(button, { left: frames, fresh: true });
    return this;
  }
  actors(query) {
    return this.#list(query);
  }
  playSong(song, { source = "ocarina" } = {}) {
    this.#send("songPlayed", { song, source });
    return this;
  }
  /** An actor as it is now. */
  actor(key) {
    return this.#info(key);
  }
  setActor(key, spec = {}) {
    const old = this.#actors.get(key);
    const file = spec.file ?? old?.file ?? "Obj_Test";
    this.#actors.set(key, { life: null, maxLife: null, position: { x: 0, y: 0, z: 0 }, frozen: false, ...old, ...spec, file,
      type: spec.type ?? old?.type ?? file });
    if (!old) this.#send("spawned", this.#who(key));
    if (spec.lift && spec.lift !== old?.lift) {
      const told = { lifting: "lifted", carried: "lifted", thrown: "thrown", fell: "dropped", putDown: "dropped" }[spec.lift];
      const velocity = spec.lift === "thrown" ? (spec.thrownVelocity ?? null) : null;
      if (told) this.#send(told, { ...this.#who(key), position: this.#actors.get(key).position, lift: spec.lift, velocity, lifter: spec.lifter ?? null });
    }
    return this;
  }
  removeActor(key) {
    const who = this.#who(key);
    this.#actors.delete(key);
    this.#send("removed", who);
    return this;
  }
  isFrozen(key) {
    return this.#actors.get(key)?.frozen ?? false;
  }
  animate(key, name) {
    this.#send("animated", { ...this.#who(key), slot: 0, label: null, name, blend: null, rate: 1, flags: 0, result: "played" });
    return this;
  }
  /** A hit as the game would deal it, through the mod's damage rules. */
  damage({ target = "Player", hit, sourceKind = "other", source = null, damageType = null }) {
    const link = target === "Player";
    const victim = link ? this.#player : this.#actors.get(target);
    const type = link ? "Player" : victim.type;
    const side = link ? "taken" : "dealt";
    const match = ({ where: w = {} }) =>
      (w.target === undefined || w.target === type) && (w.sourceKind === undefined || w.sourceKind === sourceKind) &&
      (w.damageType === undefined || w.damageType === damageType) &&
      (w.damage?.min === undefined || hit >= w.damage.min) && (w.damage?.max === undefined || hit <= w.damage.max);
    const stage = (amount, last) => {
      const on = this.rules.filter((r) => r.side === side && !!r.rule.last === last && match(r.rule)).map((r) => r.rule);
      let n = Math.round(on.reduce((v, r) => v * (r.scale ?? 1), amount));
      n = on.reduce((v, r) => v + (r.add ?? 0), n);
      n = on.reduce((v, r) => Math.max(v, r.min ?? 0), n);
      return Math.max(0, on.reduce((v, r) => Math.min(v, r.max ?? Infinity), n));
    };
    const amount = stage(stage(hit, false), true);
    victim.life = Math.max(0, victim.life - amount);
    this.#send("damaged", { ...this.#who(target), amount, life: victim.life, sourceKind, sourceKey: source, sourceType: null,
      ownerKey: null, ownerType: null, damageType });
    if (victim.life === 0) this.#send("died", this.#who(target));
    return { life: victim.life, hit: amount };
  }
  give(item, count = 1) {
    return this.modules["longshot/items"].grant(item, { count });
  }
  setAgeAnswer(answer) {
    this.#ages.push(answer);
    return this;
  }
  removeFeature(...features) {
    for (const f of features) this.#missing.add(f);
    return this;
  }
  async frames(count = 1, { dt = 1 / 60 } = {}) {
    for (let i = 0; i < count; i++) {
      this.frame++;
      this.time += dt;
      const queue = this.#queue;
      this.#queue = [];
      for (const { name, data } of queue) this.#events[name].fire({ ...data, frame: this.frame }, this);
      for (const key of this.#keys.splice(0))
        for (const a of this.#actions) if (a.keys.includes(key)) a.pressed.fire({ frame: this.frame }, this);
      for (const [button, b] of [...this.#pad]) {
        if (b.fresh) for (const a of this.#actions) if (a.pad === button) a.pressed.fire({ frame: this.frame }, this);
        b.fresh = false;
      }
      const tick = { frame: this.frame, dt, time: this.time };
      this.#events.frame.fire(tick, this);
      if (this.#state.mode === "play") {
        for (const t of [...this.#timers]) {
          t.left -= dt;
          if (t.left > 1e-9 || !this.#timers.delete(t)) continue;
          try {
            t.fn();
          } catch (e) {
            this.faults.push(e);
          }
        }
        this.#events.update.fire(tick, this);
      }
      for (const [button, b] of [...this.#pad]) if (--b.left <= 0) this.#pad.delete(button);
      for (let k = 0; k < 8; k++) await null;
      // (as the game does: what a mod wrote is taken once the frame is over)
      for (const write of this.#later.splice(0)) write();
      if (this.faults.length) throw this.faults.shift();
    }
    return this;
  }

  // ---- inside ----
  #need(permission) {
    if (this.permissions && !this.permissions.includes(permission))
      throw Object.assign(new Error(`needs the permission ${permission}`), { name: "PermissionError" });
  }
  #send(name, data) {
    this.#queue.push({ name, data });
  }
  #who(key) {
    const link = key === "Player";
    const a = link ? { type: "Player", file: "Player" } : this.#actors.get(key);
    return { actor: this.#handle(key), key, type: a?.type ?? "", file: a?.file ?? "" };
  }
  #handle(key) {
    const game = this;
    const live = () => (key === "Player" ? game.#player : game.#actors.get(key));
    const write = (fields) => {
      game.#need("actors.write");
      const a = live();
      if (!a || game.#state.mode !== "play") return false;
      game.actorWrites.push({ key, ...fields });
      return a;
    };
    return {
      alive: () => !!live(),
      info: () => (live() ? game.#info(key) : null),
      freeze: (on) => {
        game.#need("actors.write");
        const a = key !== "Player" && game.#state.mode === "play" && live();
        if (a) a.frozen = on;
        return !!a;
      },
      damage: (amount) => {
        const a = write({ damage: amount });
        if (!a || !a.life) return false;
        game.damage({ target: key, hit: amount, sourceKind: "player" });
        return true;
      },
      setLife: (life) => !!Object.assign(write({ life }) || {}, { life }).life,
      setPosition: (position) => !!Object.assign(write({ position }) || {}, { position }) && !!live(),
      setVelocity: (velocity) => !!Object.assign(write({ velocity }) || {}, { velocity }) && !!live(),
      setVisible: (visible) => !!Object.assign(write({ visible }) || {}, { visible }) && !!live() && game.#state.mode === "play",
      light: () => !!(live()?.shootable && write({ light: true }) && game.lights.push(key)),
      despawn: () => (game.#need("actors.remove"), live() ? (game.removeActor(key), true) : false),
    };
  }
  #info(key) {
    const a = key === "Player" ? { type: "Player", file: "Player", rotation: { pitch: 0, yaw: 0, roll: 0 }, ...this.#player } : this.#actors.get(key);
    return { rotation: null, scale: null, velocity: null, speed: null, onGround: null, visible: true, lift: null, target: null,
      behaviour: null, ...a, actor: this.#handle(key), key, frame: this.frame };
  }
  #list({ type, typePrefix, file, key, near, nearest, limit } = {}) {
    let all = [...this.#actors.keys()].map((k) => this.#info(k));
    all = all.filter((a) => (type === undefined || a.type === type) && (typePrefix === undefined || a.type.startsWith(typePrefix)) &&
      (file === undefined || a.file === file) && (key === undefined || a.key === key) &&
      (!near || (a.position && dist(a.position, near.position) <= near.within)));
    if (nearest) all.sort((a, b) => dist(a.position, near.position) - dist(b.position, near.position));
    return limit ? all.slice(0, limit) : all;
  }

  #modules() {
    const game = this;
    const ev = this.#events;
    const playing = () => game.#state.mode === "play" && !!game.#player;
    const ruleSide = (side) => ({
      add(rule) {
        const entry = { side, rule };
        game.rules.push(entry);
        const remove = () => {
          const i = game.rules.indexOf(entry);
          if (i >= 0) game.rules.splice(i, 1);
          return i >= 0;
        };
        return { remove, [Symbol.dispose]: remove };
      },
    });
    const flags = {
      get: (n) => game.flag(n),
      has: (n) => game.#flags.has(n),
      exists: (n) => game.#flags.has(n),
      kind: (n) => (game.#flags.has(n) ? "int" : null),
      getFloat: (n) => (game.#flags.has(n) ? game.flag(n) : null),
      text: (n) => (typeof game.#flags.get(n) === "number" ? null : (game.#flags.get(n) ?? "")),
      getMany: (ns) => ns.map((n) => game.#flags.get(n) ?? null),
      set(flag, value) {
        const before = game.#flags.get(flag) ?? null;
        game.writes.push({ frame: game.frame, call: "game.flags.set", flag, before, value, result: playing() ? "ok" : "later" });
        if (!playing()) return false;
        game.#later.push(() => game.#flags.set(flag, value));
        return true;
      },
    };
    const level = (name) => (...parts) => game.logs.push({ level: name, text: parts.join(" "), frame: game.frame });
    const shape = (kind, at, radius, style) => {
      const s = { kind, a: at, b: null, radius, ...style, visible: true };
      game.shapes.push(s);
      const remove = () => void (game.shapes.includes(s) && game.shapes.splice(game.shapes.indexOf(s), 1));
      return { release: remove, setVisible: (v) => (s.visible = v), moveTo: (at2) => (s.a = at2), follow() {}, setStyle: (st) => Object.assign(s, st),
        setPoints: (a, b) => Object.assign(s, { a, b }), [Symbol.dispose]: remove };
    };
    const actors = {
      list: (q) => game.#list(q),
      info: (a) => a.info(),
      pose: () => (game.#need("actors.read"), game.pose),
      setPose: (_a, bones) => (game.#need("actors.pose"), playing() && !!(game.posed = Object.fromEntries(bones.map(({ bone, ...to }) => [bone, to])))),
      clearPose: () => (game.#need("actors.pose"), game.posed = {}, true),
      alive: (a) => a.alive(),
      freeze: (a, on) => a.freeze(on),
      damage: (a, n, src) => a.damage(n, src),
      setLife: (a, n) => a.setLife(n),
      setPosition: (a, p) => a.setPosition(p),
      setVelocity: (a, v) => a.setVelocity(v),
      setVisible: (a, v) => a.setVisible(v),
      light: (a) => a.light(),
      despawn: (a) => a.despawn(),
      async spawn(spec) {
        game.#need("actors.spawn");
        if (!playing()) return null;
        const key = `spawn${game.spawns.length}`;
        game.spawns.push({ key, ...spec });
        game.setActor(key, { file: spec.type, position: spec.position, shootable: /Bomb/.test(spec.type) });
        return key;
      },
    };
    for (const n of ["removed", "spawned", "died", "damaged", "guarded", "lifted", "thrown", "dropped", "animated"]) actors[n] = ev[n];
    const mods = {
      longshot: { has: (f) => !game.#missing.has(f), version: { major: 4, minor: 3, patch: 1 }, stopping: ev.stopping },
      "longshot/game": {
        state: () => game.state(),
        after(seconds, fn) {
          const t = { left: seconds, fn };
          game.#timers.add(t);
          const off = () => game.#timers.delete(t);
          return { off, [Symbol.dispose]: off };
        },
        pause() {
          game.#need("camera.write");
          game.held = true;
          const release = () => void (game.held = false);
          return { release, [Symbol.dispose]: release };
        },
        flags, frame: ev.frame, update: ev.update, mapLoading: ev.mapLoading, mapLoaded: ev.mapLoaded, saveWriting: ev.saveWriting,
        flagChanged: ev.flagChanged, flagsChanged: ev.flagsChanged, paused: ev.paused, songPlayed: ev.songPlayed,
      },
      "longshot/player": {
        state: () => game.player(),
        actor: () => (game.#player ? game.#info("Player") : null),
        target: () => (game.#target && game.#actors.has(game.#target) ? game.#info(game.#target) : null),
        magic: () => (game.#player && game.#flags.has("PlayerStatus.MP")
          ? { current: game.flag("PlayerStatus.MP"), capacity: game.flag("PlayerStatus.MPMax"), acquired: game.flag("PlayerStatus.MPMax") > 0 }
          : null),
        refillMagic: () => flags.set("PlayerStatus.MP", game.flag("PlayerStatus.MPMax")),
        set(changes) {
          for (const [flag, value] of Object.entries(changes))
            game.writes.push({ frame: game.frame, call: "player.set", flag, before: game.#player?.[flag] ?? null, value,
              result: playing() ? "ok" : "later" });
          if (!playing()) return false;
          game.#later.push(() => game.#player && Object.assign(game.#player, changes));
          return true;
        },
        setPosition(position) {
          if (!playing()) return false;
          game.#player.position = { ...position };
          return true;
        },
        setSpeedRate(rate) {
          if (!(rate >= 0.25 && rate <= 4)) throw new RangeError(`speed rate ${rate}`);
          if (!playing()) return false;
          game.speedRate = rate;
          return true;
        },
        clearSpeedRate() {
          if (!playing()) return false;
          game.speedRate = 1;
          return true;
        },
        async setAge(age) {
          const answer = game.#ages.shift();
          if (answer) return answer;
          if (!playing()) return { done: false, map: null, why: "not in play" };
          game.enterMap(game.#state.map, { age });
          return { done: true, map: game.#state.map, why: null };
        },
        resetAirPeak: () => true,
      },
      "longshot/actors": actors,
      "longshot/rules": { damageTaken: ruleSide("taken"), damageDealt: ruleSide("dealt"), heals: ruleSide("heals"),
        falls: ruleSide("falls"), prices: ruleSide("prices"), rupees: ruleSide("rupees"), rewards: ruleSide("rewards"),
        skips: ruleSide("skips"), actorLife: ruleSide("actorLife"), remove: (r) => r.remove() },
      "longshot/items": {
        async grant(item, { count = 1, key = null, show = false } = {}) {
          const once = (game.#stores.save.data.__grants ??= []);
          if (key && once.includes(key)) return "known";
          if (key) once.push(key);
          game.grants.push({ item, count, key, show, state: "given", slot: game.#slot });
          game.#held.set(item, (game.#held.get(item) ?? 0) + count);
          game.#send("granted", { item, count, key, currentSave: true });
          return "given";
        },
        pending: () => 0,
        held: (item) => (game.#player ? (game.#held.get(item) ?? 0) : null),
        remove(item, { count = 1 } = {}) {
          const have = game.#held.get(item) ?? 0;
          if (have < count) return false;
          game.#held.set(item, have - count);
          return true;
        },
        equipmentWorn: (slot) => (slot === "boots" || slot === "accessory" ? (game.#equipment.get(slot)?.worn ?? false) : null),
        equipmentEligible: (slot, item) =>
          (game.#held.get(item) ?? 0) > 0 && !item.includes(game.#state.age === "child" ? "_Adult_" : "_Child_"),
        nativeItemSelected: (item) => game.#selected === item,
        setEquipment: (slot, item) => (game.setEquipment(slot, item), true),
        checked: ev.checked, granted: ev.granted, equipmentChanged: ev.equipmentChanged, checksReset: ev.checksReset,
      },
      "longshot/navi": { lines: () => ["Attention_00"], say: () => true },
      "longshot/storage": { global: this.#stores.global, profile: this.#stores.profile,
        save: Object.assign(this.#stores.save, { slot: () => game.#slot, loaded: ev.saveLoaded }) },
      "longshot/log": { debug: level("debug"), info: level("info"), warn: level("warn"), error: level("error") },
      "longshot/world": {
        destinations: () => DESTINATIONS.map((name) => ({ name, child: name, adult: name })),
        async travel(name) {
          game.travels.push(name);
          if (!DESTINATIONS.includes(name)) return { done: false, map: null, why: "no such place" };
          game.enterMap(name);
          return { done: true, map: name, why: null };
        },
        states: () => [...game.#worldStates.keys()],
        state: (n) => game.#worldStates.get(n) ?? null,
        setState: (n, v) => playing() && !!game.#worldStates.set(n, v),
        ray: async () => null,
      },
      "longshot/gfx": { world: { circle: (at, r, style) => shape("circle", at, r, style), line: (a, b, s) => shape("line", a, null, s),
        box: (a, b, s) => shape("box", a, null, s), billboard: (a, s) => shape("billboard", a, null, s) } },
      "longshot/input": { action(id, { consume = false } = {}) {
        if (consume) game.#need("input.write");
        const entry = { keys: [id, game.keys?.[id]], pad: game.pads[id] ?? null, pressed: new Event(), consume };
        game.#actions.push(entry);
        const release = () => void (game.#actions = game.#actions.filter((a) => a !== entry));
        const held = () => game.#pad.has(entry.pad);
        return { pressed: entry.pressed, held, release, [Symbol.dispose]: release };
      }, pad: { state: () => {
        game.#need("input.read");
        // what the game's own read would be too, but for a button a mod's action takes
        const buttons = Object.fromEntries([...game.#pad.keys()].map((b) => [b, true]));
        return { buttons, left: game.stick, right: { x: 0, y: 0 } };
      } }, press: (button) => {
        game.#need("input.write");
        game.presses.push(button);
      }, actions: { add(o) {
        const pressed = new Event();
        game.#actions.push({ keys: [o.key ?? o.keys ?? []].flat(), pressed });
        return { pressed, remove() {} };
      } } },
      "longshot/ui": {
        notify: (text, options = {}) => game.notices.push({ text, ...options }),
        mount: (element, options = {}) => {
          // (as Longshot does: a tree it can't build is taken away after mount() has returned, and only the log says why)
          const build = () => {
            try {
              render(m.element);
            } catch (e) {
              m.isMounted = m.isOpen = false;
              game.logs.push({ level: "error", text: `fault in longshot/ui flush: ${e.message}`, frame: game.frame });
            }
          };
          // (a window is mounted closed unless it is asked to open; a closed one is never seen or pressed)
          const m = { element, surface: options.surface ?? null, isMounted: true, isOpen: options.open === true, update: (e) => (m.element = e, build()), unmount: () => (m.isMounted = m.isOpen = false),
            open: () => (m.isOpen = true), close: () => (m.isOpen = false) };
          queueMicrotask(build);
          (game.mounted ??= []).push(m);
          // (after mount() has returned, as a player's press would come)
          if (game.onMount) queueMicrotask(() => m.isOpen && game.onMount(m));
          return m;
        },
        h: (type, props, ...children) => ({ type, props: { ...props, children }, key: null }),
        Box: "Box", Row: "Row", Column: "Column", Text: "Text", Image: "Image", Icon: "Icon", Canvas: "Canvas", Fragment: "Fragment",
        Window: function Window() {}, Pressable: function Pressable() {},
      },
      // The mod's own hook sites. A site answers yes to a surface with no flags while the snapshot is on, as rules.toml says.
      "longshot/hooks": {
        sites: () => (game.#need("hooks.unsafe"), game.siteNames.map((name) => ({ name, built: true, why: "", hits: 0 }))),
        publish: (values) => (game.#need("hooks.unsafe"), void Object.assign(game.snapshot, values)),
        captures: () => ({ count: 0, dropped: 0, last: null, records: [] }),
      },
      "longshot/settings": { get: (id) => game.settings[id] ?? null, changed: new Event() },
    };
    // as Longshot's modules do, each is also its own default export
    for (const m of Object.values(mods)) m.default ??= m;
    return mods;
  }
}
