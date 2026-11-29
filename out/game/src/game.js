import { AIR, BLOCKS, HOTBAR, JEWELS, PLAYER, VIEW, WORLD } from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createRandom } from './random.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

const BOT_TYPES = {
  kingdom: ['villager', 'guard', 'sheep', 'chicken'],
  demon: ['imp', 'brute', 'winged', 'lord'],
};

export function createGame(random) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const run = {
    mode: MODE_TITLE, time: 0, jewels: 0, slot: 0,
    carried: {}, dug: 0, placed: 0, purified: 0,
    blightHeld: 0, message: '', stats: null,
  };
  // carried init
  for (const id of HOTBAR) run.carried[id] = (id === 1 || id === 2) ? 12 : (id === 6 ? 6 : 0);
  const camera = { x: 0, y: 0, z: 0, zoom: 1, aimed: null };
  let bots = [];

  function makeBots() {
    bots = [];
    // kingdom
    const kinds = [
      ['villager', 4], ['guard', 4], ['sheep', 6], ['chicken', 6],
    ];
    for (const [type, n] of kinds) {
      for (let i = 0; i < n; i++) {
        const x = 2 + Math.floor(random() * 9);
        const z = 2 + Math.floor(random() * (WORLD.d - 4));
        const h = world.topAt(x, z);
        bots.push({ type, realm: 'kingdom', x: x + 0.5, y: (h >= 0 ? h + 1 : 1), z: z + 0.5, vx: 0, vz: 0, timer: random() * 2, dur: 1 + random() * 2, phase: random() * 6 });
      }
    }
    // demon
    const dkinds = [
      ['imp', 7], ['brute', 3], ['winged', 4], ['lord', 1],
    ];
    for (const [type, n] of dkinds) {
      for (let i = 0; i < n; i++) {
        const x = Math.floor(WORLD.w / 2 + 2 + random() * (WORLD.w / 2 - 4));
        const z = 2 + Math.floor(random() * (WORLD.d - 4));
        const h = world.topAt(x, z);
        bots.push({ type, realm: 'demon', x: x + 0.5, y: (h >= 0 ? h + 1 : 1), z: z + 0.5, vx: 0, vz: 0, timer: random() * 2, dur: 1 + random() * 2, phase: random() * 6 });
      }
    }
  }

  function reset() {
    world.generate();
    player.spawn(Math.floor(WORLD.w * 0.25), Math.floor(WORLD.d / 2));
    Object.assign(run, { mode: MODE_TITLE, time: 0, jewels: 0, slot: 0, dug: 0, placed: 0, purified: 0, blightHeld: 0, message: '', stats: null });
    for (const id of HOTBAR) run.carried[id] = (id === 1 || id === 2) ? 12 : (id === 6 ? 6 : 0);
    makeBots();
    follow(1);
  }

  function follow(rate) {
    const b = player.body;
    const px = (b.x + PLAYER.w/2 - b.z - PLAYER.d/2) * (16); // not used
    // camera in world pixel coords (iso base)
    const baseX = (b.x + PLAYER.w/2) - (b.z + PLAYER.d/2);
    const baseY = (b.x + PLAYER.w/2) + (b.z + PLAYER.d/2);
    const targetX = baseX * 16;
    const targetY = baseY * 8 - (b.y + PLAYER.h/2) * 16;
    camera.x += (targetX - camera.x) * rate;
    camera.y += (targetY - camera.y) * rate;
    camera.zoom = 1;
  }

  function cellAt(px, py) {
    // not used in 3D; keep for compat
    return { x: 0, y: 0, z: 0 };
  }

  function pick(mouse) {
    // iterate blocks, find topmost under mouse
    let best = null; let bestKey = -Infinity;
    const Ww = WORLD.w, Dd = WORLD.d, Hh = WORLD.h;
    for (let y = 0; y < Hh; y++) for (let z = 0; z < Dd; z++) for (let x = 0; x < Ww; x++) {
      const id = world.get(x, y, z);
      if (id === AIR) continue;
      const b = BLOCKS[id];
      if (!b) continue;
      const px = (x - z) * 16;
      const py = (x + z) * 8 - y * 16;
      const X = (px - camera.x) * camera.zoom + VIEW.width / 2;
      const Y = (py - camera.y) * camera.zoom + VIEW.height / 2;
      const zoom = camera.zoom;
      const hw = 16 * zoom, hh = 8 * zoom, hv = 16 * zoom;
      // hexagon vertices
      const verts = [
        [X, Y - hh], [X + hw, Y], [X + hw, Y + hv],
        [X, Y + hh + hv], [X - hw, Y + hv], [X - hw, Y],
      ];
      if (pointInPoly(mouse.x, mouse.y, verts)) {
        const key = (x + z) * 100000 + z * 1000 + y;
        if (key > bestKey) { bestKey = key; best = { x, y, z, id }; }
      }
    }
    camera.aimed = best;
    return best;
  }

  function pointInPoly(px, py, verts) {
    let inside = false;
    for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
      const xi = verts[i][0], yi = verts[i][1];
      const xj = verts[j][0], yj = verts[j][1];
      const intersect = ((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function digAt(cx, cy, cz) {
    const block = world.get(cx, cy, cz);
    if (block === AIR) return false;
    // reach check
    if (!player.reaches(cx, cy, cz)) return false;
    if (BLOCKS[block] && BLOCKS[block].solid === false && block !== WATER) {} 
    const before = block;
    const minedId = world.dig(cx, cy, cz);
    if (minedId === AIR && before !== AIR) {} // jewel/demon handled
    // handle jewel
    if (before === 22) { // JEWEL
      run.jewels += 1;
      run.message = run.jewels === JEWELS ? 'All crown jewels recovered!' : `Jewel ${run.jewels} of ${JEWELS}`;
      if (run.jewels === JEWELS) { run.mode = MODE_WON; finalizeStats(); }
    } else if (BLOCKS[before] && BLOCKS[before].demon) {
      run.purified = world.state.purified;
    }
    // carried for placeable non-demon blocks
    if (before !== 22 && !(BLOCKS[before] && BLOCKS[before].demon) && before !== WATER && before !== LAVA) {
      if (before in run.carried) run.carried[before] += 1;
      else run.carried[before] = 1;
    }
    run.dug += 1;
    return true;
  }

  function placeAt(cx, cy, cz) {
    const id = HOTBAR[run.slot];
    if (run.carried[id] <= 0) return false;
    if (!player.reaches(cx, cy, cz)) return false;
    if (player.overlaps(cx, cy, cz)) return false;
    if (!world.place(cx, cy, cz, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    return true;
  }

  function finalizeStats() {
    run.stats = {
      time: run.time,
      jewels: run.jewels,
      mined: world.state.mined,
      placed: world.state.placed,
      purified: world.state.purified,
      blight: world.state.blight,
    };
  }

  function updateBots(dt) {
    for (const b of bots) {
      b.timer -= dt;
      if (b.timer <= 0) {
        const a = (random() - 0.5) * Math.PI * 2;
        const sp = b.type === 'lord' ? 0.6 : (b.type === 'brute' ? 1.2 : 1.8);
        b.vx = Math.cos(a) * sp;
        b.vz = Math.sin(a) * sp;
        b.timer = b.dur;
        b.dur = 1 + random() * 2.5;
      }
      // move
      const nx = b.x + b.vx * dt;
      const nz = b.z + b.vz * dt;
      const inBounds = nx > 1 && nx < WORLD.w - 1 && nz > 1 && nz < WORLD.d - 1;
      // realm constraint: kingdom bots stay west, demon bots stay east
      let ok = inBounds;
      if (b.realm === 'kingdom' && nx >= WORLD.w / 2 - 1) ok = false;
      if (b.realm === 'demon' && nx < WORLD.w / 2 + 1) ok = false;
      if (ok) { b.x = nx; b.z = nz; } else { b.vx = -b.vx; b.vz = -b.vz; }
      const h = world.topAt(Math.floor(b.x), Math.floor(b.z));
      const baseY = h >= 0 ? h + 1 : 1;
      if (b.type === 'winged') b.y += (baseY + 2 - b.y) * dt * 2;
      else b.y += (baseY - b.y) * dt * 6;
      b.phase += dt;
    }
  }

  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    world.spreadBlight(dt);
    if (world.state.lost) {
      run.mode = MODE_LOST;
      run.message = 'The Blight reached the castle gate. The kingdom falls.';
      finalizeStats();
      return;
    }
    const mv = controls.move || { x: 0, z: 0 };
    const lava = player.update(dt, mv.x, mv.z, controls.jump);
    if (lava) {
      run.mode = MODE_LOST;
      run.message = 'Burned in lava';
      finalizeStats();
      return;
    }
    // fall out of world
    if (player.body.y < -5) {
      run.mode = MODE_LOST; run.message = 'Fell into the void'; finalizeStats(); return;
    }
    if (controls.slot >= 0 && controls.slot < HOTBAR.length) run.slot = controls.slot;
    const aimed = pick(controls.mouse);
    if (controls.dig) {
      if (aimed) digAt(aimed.x, aimed.y, aimed.z);
    }
    if (controls.place) {
      if (aimed) placeAt(aimed.x, aimed.y + 1, aimed.z); // place on top of aimed? simpler: place at aimed if air
      // Actually try place at aimed cell if air, else above
    }
    // place logic fallback: if aimed block solid, place above
    // handled in placeAt? We'll adjust: if place requested and aimed solid, try y+1
    updateBots(dt);
    world.state.blightHeld = world.state.blight;
    run.blightHeld = world.state.blight;
    run.purified = world.state.purified;
    run.dug = world.state.mined;
    run.placed = world.state.placed;
    follow(0.12);
  }

  // adjust placeAt usage: place on top of aimed block
  const origPlaceAt = placeAt;
  // override step's place handling by redefining placeAt to handle y
  function placeAt2(cx, cy, cz) {
    // if cell occupied, try one up
    let y = cy;
    if (world.get(cx, y, cz) !== AIR) y = cy + 1;
    return origPlaceAt(cx, y, cz);
  }
  // monkeypatch game.placeAt
  // We'll just call placeAt2 in step by replacing controls? Instead modify step: already called placeAt(aimed.x, aimed.y+1, aimed.z) above? We called placeAt(aimed.x, aimed.y+1,...) yes. Good. Remove fallback confusion.

  reset();
  // expose
  const game = { world, player, run, camera, bots, reset, step, follow, pick, digAt, placeAt, cellAt, blockName: (id) => (BLOCKS[id] ? BLOCKS[id].name : '?') };
  // override placeAt to game's
  game.placeAt = placeAt;
  return game;
}
