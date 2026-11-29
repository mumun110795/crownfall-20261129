import { PLAYER } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, onGround: false, facing: 1, facingZ: 0 };

  function spawn(x, z) {
    const h = world.topAt(x, z);
    body.x = x + 0.5 - PLAYER.w / 2;
    body.z = z + 0.5 - PLAYER.d / 2;
    body.y = (h >= 0 ? h + 1 : 1) - PLAYER.h;
    body.vx = 0; body.vy = 0; body.vz = 0;
  }

  function blocked(x, y, z) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.w - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.h - 1e-4);
    const z0 = Math.floor(z);
    const z1 = Math.floor(z + PLAYER.d - 1e-4);
    for (let cy = y0; cy <= y1; cy++)
      for (let cx = x0; cx <= x1; cx++)
        for (let cz = z0; cz <= z1; cz++)
          if (world.solid(cx, cy, cz)) return true;
    return false;
  }

  function update(dt, moveX, moveZ, jump) {
    body.vx = moveX * PLAYER.speed;
    body.vz = moveZ * PLAYER.speed;
    if (moveX !== 0) body.facing = moveX > 0 ? 1 : -1;
    if (moveZ !== 0) body.facingZ = moveZ > 0 ? 1 : -1;
    if (jump && body.onGround) body.vy = -PLAYER.jump;
    body.vy = Math.min(body.vy + PLAYER.gravity * dt, 30);

    // X
    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y, body.z)) body.x = nx; else body.vx = 0;
    // Z
    const nz = body.z + body.vz * dt;
    if (!blocked(body.x, body.y, nz)) body.z = nz; else body.vz = 0;
    // Y
    const ny = body.y + body.vy * dt;
    body.onGround = false;
    if (!blocked(body.x, ny, body.z)) body.y = ny;
    else {
      if (body.vy > 0) {
        body.y = Math.floor(ny + PLAYER.h) - PLAYER.h - 0.001;
        body.onGround = true;
      } else body.y = Math.ceil(ny);
      body.vy = 0;
    }
    // step up if stuck
    if (blocked(body.x, body.y, body.z)) body.y -= 1;
    // lava check
    const fx = Math.floor(body.x + PLAYER.w / 2);
    const fy = Math.floor(body.y);
    const fz = Math.floor(body.z + PLAYER.d / 2);
    const lava = world.get(fx, fy, fz) === 10 || world.get(fx, fy - 1, fz) === 10;
    return lava;
  }

  function reaches(cx, cy, cz) {
    const mx = body.x + PLAYER.w / 2;
    const my = body.y + PLAYER.h / 2;
    const mz = body.z + PLAYER.d / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my, cz + 0.5 - mz) <= PLAYER.reach;
  }

  function overlaps(cx, cy, cz) {
    return cx + 1 > body.x && cx < body.x + PLAYER.w &&
           cy + 1 > body.y && cy < body.y + PLAYER.h &&
           cz + 1 > body.z && cz < body.z + PLAYER.d;
  }

  return { body, spawn, update, reaches, overlaps };
}
