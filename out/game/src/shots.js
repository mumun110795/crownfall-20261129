import { JEWELS, STEP, VIEW, WORLD } from './config.js';
import { MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

function play(game, seconds, controls) {
  for (let t = 0; t < seconds; t += STEP) game.step(STEP, { move: { x: 0, z: 0 }, jump: false, slot: -1, dig: false, place: false, mouse: { x: VIEW.width / 2, y: VIEW.height / 2 }, ...controls });
}

export function stageShot(name, game) {
  game.reset();
  if (name === 'start') {
    game.run.mode = MODE_TITLE;
    // camera wide dawn
    game.camera.zoom = 0.75;
    game.camera.x = 0;
    game.camera.y = 0;
    // center on island
    const cx = WORLD.w / 2, cz = WORLD.d / 2;
    game.camera.x = (cx - cz) * 16 - 0; // hmm
    game.camera.y = (cx + cz) * 8 - 6 * 16;
    return 0;
  }
  if (name === 'island') {
    game.run.mode = MODE_PLAY;
    game.run.time = 120;
    game.camera.zoom = 0.55;
    const cx = WORLD.w / 2, cz = WORLD.d / 2;
    game.camera.x = (cx - cz) * 16;
    game.camera.y = (cx + cz) * 8 - 5 * 16;
    return 0;
  }
  if (name === 'demon') {
    game.run.mode = MODE_PLAY;
    // place player in demon realm near a jewel pedestal
    const px = 19, pz = 12;
    game.player.spawn(px, pz);
    play(game, 0.5, {});
    // aim at jewel block (pedestal top)
    const jx = 19, jz = 12;
    const jy = game.world.topAt(jx, jz);
    game.camera.zoom = 1;
    game.follow(1);
    // simulate mining: set message
    game.run.jewels = 3;
    game.run.message = 'Mining jewel block';
    game.run.time = 245;
    // blight border
    game.world.state.blight = 38;
    game.run.blightHeld = 38;
    return 0;
  }
  if (name === 'end') {
    game.run.mode = MODE_WON;
    game.run.jewels = JEWELS;
    game.run.time = 312;
    game.run.dug = 148;
    game.run.placed = 37;
    game.run.purified = 22;
    game.run.blightHeld = 41;
    game.run.stats = { time: 312, jewels: 6, mined: 148, placed: 37, purified: 22, blight: 41 };
    game.world.state.mined = 148;
    game.world.state.placed = 37;
    game.world.state.purified = 22;
    game.world.state.blight = 41;
    return 0;
  }
  game.run.mode = MODE_TITLE;
  return 0;
}
