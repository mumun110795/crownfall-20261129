import { AIR, BLIGHT, BLIGHT_INTERVAL, BANNER, BLOCKS, COBBLE, CRYSTAL, DEADWOOD, DEMONSTONE, DIRT, EMBER, FLOWER, GOLD, GOLDROOF, GRASS, JEWEL, JEWELS, LAVA, LEAVES, OBSIDIAN, PLANKS, ROYALGRASS, SAND, SNOW, STONE, STONEBRICK, WATER, WOOD, WORLD } from './config.js';

export function createWorld(random) {
  const W = WORLD.w, D = WORLD.d, H = WORLD.h;
  const cells = new Uint8Array(W * D * H);
  const state = {
    cells, height: new Int8Array(W * D), blight: 0, jewelsTotal: JEWELS,
    purified: 0, mined: 0, placed: 0,
    particles: [], castleGate: { x: 6, z: 12, y: 2 }, // approximate
    blightTimer: 0, lost: false,
  };

  const idx = (x, y, z) => (y * D + z) * W + x;
  const inside = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < W && y < H && z < D;
  const get = (x, y, z) => inside(x, y, z) ? cells[idx(x, y, z)] : 0; // outside = air
  const set = (x, y, z, id) => { if (inside(x, y, z)) cells[idx(x, y, z)] = id; };
  const solid = (x, y, z) => { const b = BLOCKS[get(x, y, z)]; return !!b && b.solid; };

  function topAt(x, z) {
    for (let y = H - 1; y >= 0; y--) if (solid(x, y, z)) return y;
    return -1;
  }

  function isDemon(x, z) { return x >= Math.floor(W / 2); }

  function generate() {
    cells.fill(AIR);
    state.particles.length = 0;
    state.blight = 0;
    state.blightTimer = 0;
    state.lost = false;
    state.purified = 0; state.mined = 0; state.placed = 0;

    // Heightmap
    const height = state.height;
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const cx = W / 2, cz = D / 2;
      const dist = Math.hypot(x - cx, z - cz);
      if (dist > 11.2) { height[x + z * W] = -1; continue; }
      let h;
      if (isDemon(x, z)) {
        h = 3 + (11.2 - dist) * 0.35 + Math.sin(x * 0.7 + z * 0.4) * 1.4;
        h = Math.round(h + (random() - 0.5) * 1.5);
      } else {
        h = 4 + (11.2 - dist) * 0.4 + Math.sin(x * 0.5) * 0.8 + Math.cos(z * 0.6) * 0.6;
        h = Math.round(h + (random() - 0.5) * 1.2);
      }
      h = Math.max(1, Math.min(H - 3, h));
      height[x + z * W] = h;
    }

    // Fill terrain
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const h = height[x + z * W];
      if (h < 0) {
        // water
        for (let y = 0; y <= 1; y++) set(x, y, z, WATER);
        continue;
      }
      const demon = isDemon(x, z);
      for (let y = 0; y <= h; y++) {
        const depth = h - y;
        let id;
        if (depth === 0) {
          if (demon) id = BLIGHT;
          else id = (h >= 7 ? SNOW : GRASS);
        } else if (depth < 3) {
          id = demon ? DEMONSTONE : DIRT;
        } else {
          id = STONE;
        }
        set(x, y, z, id);
      }
      // sand beaches near water: if adjacent to water cell, top becomes sand
      // (simple: low height near edge)
    }

    // Sand beaches: convert grass top to sand where height <= 2 and not demon
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const h = height[x + z * W];
      if (h >= 0 && h <= 2 && !isDemon(x, z)) {
        const top = get(x, h, z); if (top === GRASS) set(x, h, z, SAND);
      }
    }

    // Lake in west: carve a pond
    const lakeCx = 7, lakeCz = 13;
    for (let z = lakeCz - 2; z <= lakeCz + 2; z++) for (let x = lakeCx - 2; x <= lakeCx + 2; x++) {
      const h = height[x + z * W];
      if (h >= 0) {
        for (let y = 0; y <= h; y++) set(x, y, z, AIR);
        height[x + z * W] = -1;
        for (let y = 0; y <= 1; y++) set(x, y, z, WATER);
      }
    }

    // Flowers in kingdom
    for (let i = 0; i < 18; i++) {
      const x = Math.floor(random() * (W / 2 - 2)) + 1;
      const z = Math.floor(random() * D);
      const h = height[x + z * W];
      if (h >= 0 && !isDemon(x, z) && get(x, h, z) === GRASS) set(x, h + 1, z, FLOWER);
    }

    // Crystal deposits (kingdom underground)
    for (let i = 0; i < 5; i++) {
      const x = Math.floor(random() * (W / 2 - 2)) + 1;
      const z = Math.floor(random() * D);
      const h = height[x + z * W];
      if (h >= 0) {
        const y = Math.max(0, h - 2 - Math.floor(random() * 3));
        if (get(x, y, z) === STONE) set(x, y, z, CRYSTAL);
      }
    }

    // Gold deposits
    for (let i = 0; i < 4; i++) {
      const x = Math.floor(random() * (W / 2 - 2)) + 1;
      const z = Math.floor(random() * D);
      const h = height[x + z * W];
      if (h >= 0) {
        const y = Math.max(0, h - 3 - Math.floor(random() * 3));
        if (get(x, y, z) === STONE) set(x, y, z, GOLD);
      }
    }

    // Snow on high peaks already via height>=7

    // Dead trees in demon realm
    for (let i = 0; i < 8; i++) {
      const x = Math.floor(W / 2 + random() * (W / 2 - 2)) + 1;
      const z = Math.floor(random() * D);
      const h = height[x + z * W];
      if (h >= 0) {
        // trunk
        for (let t = 1; t <= 3; t++) set(x, h + t, z, DEADWOOD);
        // branches
        set(x + 1, h + 2, z, DEADWOOD);
        set(x - 1, h + 2, z, DEADWOOD);
        set(x, h + 3, z + 1, DEADWOOD);
      }
    }

    // Obsidian spikes in demon realm
    for (let i = 0; i < 6; i++) {
      const x = Math.floor(W / 2 + random() * (W / 2 - 2)) + 1;
      const z = Math.floor(random() * D);
      const h = height[x + z * W];
      if (h >= 0) {
        set(x, h + 1, z, OBSIDIAN);
        set(x, h + 2, z, OBSIDIAN);
        if (random() > 0.5) set(x, h + 3, z, OBSIDIAN);
      }
    }

    // Ember blocks scattered
    for (let i = 0; i < 5; i++) {
      const x = Math.floor(W / 2 + random() * (W / 2 - 2)) + 1;
      const z = Math.floor(random() * D);
      const h = height[x + z * W];
      if (h >= 0) set(x, h, z, EMBER);
    }

    // Castle in west
    buildCastle();

    // Demon gate in east
    buildDemonGate();

    // Jewel placement: 3 buried in kingdom hills
    placeJewelsKingdom();
    // 3 guarded in demon realm
    placeJewelsDemon();

    // Blight border: convert some blocks near middle? initial blight already demon terrain.
  }

  function buildCastle() {
    // Castle centered at (6, 11..13?) 
    const cx = 6, cz = 12;
    const wallH = 4;
    // walls: rectangle x 3..9, z 9..15
    for (let x = 3; x <= 9; x++) for (let z = 9; z <= 15; z++) {
      const isWall = (x === 3 || x === 9 || z === 9 || z === 15);
      const h = state.height[x + z * W];
      const base = h >= 0 ? h : 0;
      if (isWall) {
        for (let y = base + 1; y <= base + wallH; y++) set(x, y, z, STONEBRICK);
      } else {
        // floor inside
        // ensure ground
      }
      // towers at corners
    }
    // towers
    const corners = [[3,9],[9,9],[3,15],[9,15]];
    for (const [tx, tz] of corners) {
      const h = state.height[tx + tz * W];
      const base = h >= 0 ? h : 0;
      for (let y = base + 1; y <= base + wallH + 2; y++) {
        // tower 2x2
        for (let dx = 0; dx <= 1; dx++) for (let dz = 0; dz <= 1; dz++) {
          set(tx + dx, y, tz + dz, STONEBRICK);
        }
      }
      // gold roof (pyramid-ish)
      const roofBase = base + wallH + 3;
      for (let i = 0; i < 3; i++) {
        for (let dx = -i; dx <= 1 + i; dx++) for (let dz = -i; dz <= 1 + i; dz++) {
          set(tx + dx, roofBase + (2 - i), tz + dz, GOLDROOF);
        }
      }
    }
    // Gate opening in south wall (z=15) center
    const gateX = 6;
    const h = state.height[gateX + 15 * W];
    const base = h >= 0 ? h : 0;
    for (let y = base + 1; y <= base + 3; y++) {
      set(gateX, y, 15, AIR);
      set(gateX + 1, y, 15, AIR);
    }
    state.castleGate = { x: gateX, z: 15, y: base };
    // throne inside: a gold block
    const thrX = 6, thrZ = 12;
    const th = state.height[thrX + thrZ * W];
    const tbase = th >= 0 ? th : 0;
    set(thrX, tbase + 1, thrZ, GOLD);
    // banners on walls
    set(4, base + wallH, 9, BANNER);
    set(8, base + wallH, 9, BANNER);
  }

  function buildDemonGate() {
    const gx = 20, gz = 12;
    const h = state.height[gx + gz * W];
    const base = h >= 0 ? h : 0;
    // arch of obsidian
    for (let y = base + 1; y <= base + 6; y++) {
      set(gx, y, gz - 2, OBSIDIAN);
      set(gx, y, gz + 2, OBSIDIAN);
    }
    for (let x = gx - 2; x <= gx + 2; x++) set(x, base + 6, gz, OBSIDIAN);
    set(gx, base + 7, gz, EMBER);
    // platform
    for (let x = gx - 1; x <= gx + 1; x++) for (let z = gz - 1; z <= gz + 1; z++) {
      const hh = state.height[x + z * W];
      const b = hh >= 0 ? hh : 0;
      set(x, b, z, DEMONSTONE);
    }
  }

  function placeJewelsKingdom() {
    // bury 3 jewels in kingdom hills
    const spots = [[3, 6], [9, 18], [5, 4]];
    for (const [x, z] of spots) {
      const h = state.height[x + z * W];
      if (h >= 0) {
        const y = Math.max(1, h - 4);
        set(x, y, z, JEWEL);
      }
    }
  }

  function placeJewelsDemon() {
    const spots = [[18, 6], [21, 18], [19, 12]];
    for (const [x, z] of spots) {
      const h = state.height[x + z * W];
      if (h >= 0) {
        const y = h; // on surface guarded
        // place jewel on a pedestal
        const base = h;
        set(x, base + 1, z, STONEBRICK);
        set(x, base + 2, z, JEWEL);
      }
    }
  }

  // Blight spread: convert border (west side near middle) blocks to blight
  function spreadBlight(dt) {
    state.blightTimer += dt;
    if (state.blightTimer < BLIGHT_INTERVAL) return;
    state.blightTimer -= BLIGHT_INTERVAL;
    // find candidate blocks: non-demon, non-castle, adjacent to demon realm / blighted area near border
    const candidates = [];
    for (let z = 0; z < D; z++) for (let x = Math.floor(W/2) - 4; x < Math.floor(W/2) + 1; x++) {
      for (let y = 0; y < H; y++) {
        const id = get(x, y, z);
        if (id === AIR || id === WATER || id === LAVA) continue;
        if (id === BLIGHT || id === DEMONSTONE || id === OBSIDIAN) continue;
        if (id === STONEBRICK || id === GOLDROOF || id === BANNER || id === GOLD) continue;
        // adjacent to blighted/demon
        const nbrs = [[x+1,y,z],[x-1,y,z],[x,y+1,z],[x,y-1,z],[x,y,z+1],[x,y,z-1]];
        let adjDemon = false;
        for (const [nx,ny,nz] of nbrs) {
          const nid = get(nx,ny,nz);
          if (nid === BLIGHT || nid === DEMONSTONE || nid === OBSIDIAN || (nx >= W/2 && nid !== AIR)) { adjDemon = true; break; }
        }
        if (adjDemon) candidates.push([x,y,z]);
      }
    }
    // convert up to PER_PULSE
    let converted = 0;
    // shuffle
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    for (const [x,y,z] of candidates) {
      if (converted >= BLIGHT_PER_PULSE) break;
      set(x, y, z, BLIGHT);
      converted++;
    }
    state.blight = Math.min(BLIGHT_LOSS, state.blight + converted * 4 + 1);
    // check castle gate
    checkLoss();
  }

  function checkLoss() {
    const g = state.castleGate;
    // if any blight adjacent to gate or gate block converted
    if (get(g.x, g.y + 1, g.z) === BLIGHT || get(g.x+1, g.y+1, g.z) === BLIGHT) {
      state.lost = true;
    }
    // also if blight meter full
    if (state.blight >= BLIGHT_LOSS) state.lost = true;
  }

  function dig(x, y, z) {
    if (!inside(x, y, z)) return AIR;
    const id = get(x, y, z);
    if (id === AIR || id === WATER || id === LAVA) return AIR;
    // demon block purification
    const b = BLOCKS[id];
    const demon = b && b.demon;
    if (demon) {
      set(x, y, z, GRASS);
      state.purified += 1;
      state.blight = Math.max(0, state.blight - 6);
      state.mined += 1;
      return id; // mined
    }
    // jewel
    if (id === JEWEL) {
      set(x, y, z, AIR);
      state.mined += 1;
      return id;
    }
    // normal
    set(x, y, z, AIR);
    state.mined += 1;
    return id;
  }

  function place(x, y, z, id) {
    if (!inside(x, y, z) || get(x, y, z) !== AIR) return false;
    set(x, y, z, id);
    state.placed += 1;
    return true;
  }

  generate();
  return { state, get, set, solid, dig, place, topAt, spreadBlight, generate, W, D, H, inside, isDemon };
}
