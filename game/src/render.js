import { AIR, BLOCKS, HOTBAR, JEWELS, PLAYER, VIEW, WORLD } from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function tintColor(hex, amt) {
  // amt positive lighten
  const m = hex.match(/^#([0-9a-f]{6})$/i);
  if (!m) return hex;
  let v = parseInt(m[1], 16);
  let r = (v >> 16) & 255, g = (v >> 8) & 255, b = v & 255;
  r = Math.max(0, Math.min(255, r + amt));
  g = Math.max(0, Math.min(255, g + amt));
  b = Math.max(0, Math.min(255, b + amt));
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');

  function proj(x, y, z, cam) {
    const px = (x - z) * 16;
    const py = (x + z) * 8 - y * 16;
    const zoom = cam.zoom || 1;
    return {
      X: (px - cam.x) * zoom + VIEW.width / 2,
      Y: (py - cam.y) * zoom + VIEW.height / 2,
      zoom,
    };
  }

  function drawCube(x, y, z, id, cam, aimed) {
    const block = BLOCKS[id];
    if (!block || block.color === null) return;
    const { X, Y, zoom } = proj(x, y, z, cam);
    const hw = 16 * zoom, hh = 8 * zoom, hv = 16 * zoom;
    const demon = x >= 12;
    const castle = !demon && x >= 3 && x <= 10 && z >= 9 && z <= 15;
    let topC = block.top || block.color;
    let sideC = block.side || block.color;
    const botC = block.bottom || block.color;
    if (castle) { topC = tintColor(topC, 28); sideC = tintColor(sideC, 14); }
    if (demon) { topC = tintColor(topC, -8); sideC = tintColor(sideC, -16); }
    if (block.emissive) { topC = tintColor(topC, demon ? 34 : 12); }

    // top face
    g.fillStyle = topC;
    g.beginPath();
    g.moveTo(X, Y - hh);
    g.lineTo(X + hw, Y);
    g.lineTo(X, Y + hh);
    g.lineTo(X - hw, Y);
    g.closePath();
    g.fill();
    // left face
    g.fillStyle = tintColor(sideC, -18);
    g.beginPath();
    g.moveTo(X - hw, Y);
    g.lineTo(X, Y + hh);
    g.lineTo(X, Y + hh + hv);
    g.lineTo(X - hw, Y + hv);
    g.closePath();
    g.fill();
    // right face
    g.fillStyle = tintColor(sideC, -30);
    g.beginPath();
    g.moveTo(X + hw, Y);
    g.lineTo(X, Y + hh);
    g.lineTo(X, Y + hh + hv);
    g.lineTo(X + hw, Y + hv);
    g.closePath();
    g.fill();

    // outline
    g.strokeStyle = 'rgba(0,0,0,0.25)';
    g.lineWidth = 1;
    g.stroke();

    if (aimed && aimed.x === x && aimed.y === y && aimed.z === z) {
      g.strokeStyle = '#ffffff';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(X, Y - hh);
      g.lineTo(X + hw, Y);
      g.lineTo(X + hw, Y + hv);
      g.lineTo(X, Y + hh + hv);
      g.lineTo(X - hw, Y + hv);
      g.lineTo(X - hw, Y);
      g.closePath();
      g.stroke();
    }
  }

  function drawVoxelFigure(x, y, z, type, cam, t) {
    // small humanoid/creature as stacked blocks
    const colors = figureColors(type);
    // base position (feet)
    const { X, Y, zoom } = proj(x, y - 1, z, cam); // y is feet top? we pass topAt+1; draw at y
    // Actually proj expects block grid coords; figure occupies blocks. We'll draw cubes manually scaled small.
    const s = zoom;
    // body block
    const cx = X, cy = Y;
    // head
    g.fillStyle = colors.head;
    g.fillRect(cx - 4*s, cy - 14*s, 8*s, 6*s);
    // body
    g.fillStyle = colors.body;
    g.fillRect(cx - 5*s, cy - 8*s, 10*s, 8*s);
    // legs
    g.fillStyle = colors.legs;
    const legOffset = Math.sin(t * 6 + (type.charCodeAt(0))) * 2 * s;
    g.fillRect(cx - 5*s, cy, 4*s, 6*s + (legOffset>0? legOffset:0));
    g.fillRect(cx + 1*s, cy, 4*s, 6*s + (legOffset<0? -legOffset:0));
  }

  function figureColors(type) {
    switch (type) {
      case 'villager': return { head: '#d9b38c', body: '#7a9a5a', legs: '#5a6a3a' };
      case 'guard': return { head: '#c9a37c', body: '#3a5a9a', legs: '#2a3a6a' };
      case 'sheep': return { head: '#eeeeee', body: '#ffffff', legs: '#cccccc' };
      case 'chicken': return { head: '#ffcc33', body: '#ffffff', legs: '#ffaa00' };
      case 'imp': return { head: '#9a3a9a', body: '#6a1a6a', legs: '#4a0a4a' };
      case 'brute': return { head: '#5a2a2a', body: '#3a1a1a', legs: '#2a0a0a' };
      case 'winged': return { head: '#2a4a6a', body: '#1a3a5a', legs: '#0a2a4a' };
      case 'lord': return { head: '#ff3333', body: '#8a0000', legs: '#4a0000' };
      case 'king': return { head: '#f0c040', body: '#ffffff', legs: '#3a5a9a' };
      case 'queen': return { head: '#ff6ad5', body: '#ffffff', legs: '#9a3a9a' };
      default: return { head: '#888', body: '#666', legs: '#444' };
    }
  }

  function drawPlayer(game, cam) {
    const b = game.player.body;
    const x = b.x + PLAYER.w/2, y = b.y + PLAYER.h, z = b.z + PLAYER.d/2;
    const { X, Y, zoom } = proj(x, y, z, cam);
    // body
    g.fillStyle = '#f2d14b';
    g.fillRect(X - 6*zoom, Y - 16*zoom, 12*zoom, 16*zoom);
    g.fillStyle = '#1d1d1d';
    const eyeX = b.facing > 0 ? X + 2*zoom : X - 6*zoom;
    g.fillRect(eyeX, Y - 14*zoom, 3*zoom, 3*zoom);
    // shadow
    g.fillStyle = 'rgba(0,0,0,0.3)';
    const { X: sx, Y: sy } = proj(x, 0, z, cam);
    g.beginPath(); g.ellipse(sx, sy + 2, 8*zoom, 4*zoom, 0, 0, Math.PI*2); g.fill();
  }

  function drawBots(game, cam) {
    for (const b of game.bots) {
      drawVoxelFigure(b.x, b.y, b.z, b.type, cam, game.run.time + b.phase);
      // wings for winged
      if (b.type === 'winged') {
        const { X, Y, zoom } = proj(b.x, b.y, b.z, cam);
        g.fillStyle = 'rgba(180,220,255,0.6)';
        g.fillRect(X - 12*zoom, Y - 10*zoom, 6*zoom, 10*zoom);
        g.fillRect(X + 6*zoom, Y - 10*zoom, 6*zoom, 10*zoom);
      }
      if (b.type === 'lord') {
        const { X, Y, zoom } = proj(b.x, b.y, b.z, cam);
        g.fillStyle = '#ff3333';
        g.beginPath(); g.arc(X, Y - 18*zoom, 4*zoom, 0, Math.PI*2); g.fill();
      }
    }
    // king & queen near castle throne (static bots)
    // find throne pos ~ (6, ?, 12)
    const kx = 6.5, kz = 11.5;
    const kh = game.world.topAt ? game.world.topAt(Math.floor(kx), Math.floor(kz)) : 4;
    drawVoxelFigure(kx, kh + 1, kz, 'king', cam, game.run.time);
    drawVoxelFigure(kx + 1.2, kh + 1, kz, 'queen', cam, game.run.time + 1);
  }

  function drawHud(game) {
    const { run } = game;
    // jewel counter icons
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fillRect(12, 12, 260, 70);
    g.fillStyle = '#ffffff';
    g.font = `bold 20px ${FONT}`;
    g.textAlign = 'left';
    g.fillText(`Crown Jewels ${run.jewels} / ${JEWELS}`, 22, 38);
    // jewel icons
    for (let i = 0; i < JEWELS; i++) {
      const x = 22 + i * 26;
      const y = 48;
      g.fillStyle = i < run.jewels ? '#ff6ad5' : '#444';
      g.beginPath(); g.arc(x + 8, y + 8, 7, 0, Math.PI * 2); g.fill();
      if (i < run.jewels) {
        g.fillStyle = '#ffffff';
        g.beginPath(); g.arc(x + 5, y + 5, 2, 0, Math.PI * 2); g.fill();
      }
    }
    // blight meter
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fillRect(12, 90, 260, 44);
    g.fillStyle = '#ffffff';
    g.font = `bold 16px ${FONT}`;
    g.fillText('Blight', 22, 110);
    const bw = 180, bh = 14;
    const bx = 80, by = 98;
    g.fillStyle = '#333';
    g.fillRect(bx, by, bw, bh);
    const pct = Math.min(1, (run.blightHeld || 0) / 100);
    g.fillStyle = pct > 0.7 ? '#ff3333' : (pct > 0.4 ? '#aa44aa' : '#6a2a8a');
    g.fillRect(bx, by, bw * pct, bh);
    g.strokeStyle = '#fff';
    g.strokeRect(bx, by, bw, bh);
    g.fillStyle = '#ffffff';
    g.font = `12px ${FONT}`;
    g.textAlign = 'right';
    g.fillText(`${Math.floor(pct*100)}%`, bx + bw - 4, by + 11);
    g.textAlign = 'left';

    // timer
    g.fillStyle = 'rgba(0,0,0,0.5)';
    g.fillRect(VIEW.width - 170, 12, 158, 40);
    g.fillStyle = '#ffffff';
    g.font = `bold 20px ${FONT}`;
    g.fillText(`Time ${formatTime(run.time)}`, VIEW.width - 160, 38);

    // hotbar
    const hb = HOTBAR.slice(0, 10);
    hb.forEach((id, i) => {
      const x = VIEW.width / 2 - (hb.length * 62) / 2 + i * 62;
      const y = VIEW.height - 78;
      g.fillStyle = 'rgba(0,0,0,0.55)';
      g.fillRect(x, y, 56, 56);
      const block = BLOCKS[id];
      if (block) {
        g.fillStyle = block.color || '#888';
        g.fillRect(x + 14, y + 10, 28, 28);
        g.fillStyle = block.top || block.color;
        g.fillRect(x + 14, y + 10, 28, 8);
      }
      g.strokeStyle = i === run.slot ? '#ffd050' : '#555';
      g.lineWidth = i === run.slot ? 3 : 1;
      g.strokeRect(x, y, 56, 56);
      g.fillStyle = '#ffffff';
      g.font = `12px ${FONT}`;
      g.textAlign = 'center';
      g.fillText(String(run.carried[id] ?? 0), x + 28, y + 52);
      g.font = `10px ${FONT}`;
      g.fillText(String(i + 1), x + 8, y + 12);
    });
    g.textAlign = 'left';

    // controls hint
    g.fillStyle = 'rgba(0,0,0,0.4)';
    g.fillRect(12, VIEW.height - 30, 520, 22);
    g.fillStyle = '#ddd';
    g.font = `12px ${FONT}`;
    g.fillText('WASD/Arrows move  Space jump  Click mine  Right-click place  1-0 hotbar  P pause', 18, VIEW.height - 15);

    if (run.message) {
      g.fillStyle = 'rgba(0,0,0,0.5)';
      g.fillRect(VIEW.width/2 - 200, 70, 400, 34);
      g.fillStyle = '#ffd050';
      g.font = `bold 18px ${FONT}`;
      g.textAlign = 'center';
      g.fillText(run.message, VIEW.width/2, 92);
      g.textAlign = 'left';
    }
  }

  function card(lines) {
    g.fillStyle = 'rgba(0,0,0,0.62)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    g.textAlign = 'center';
    for (const [text, size, y, color] of lines) {
      g.fillStyle = color || '#ffffff';
      g.font = `${size >= 36 ? 'bold ' : ''}${size}px ${FONT}`;
      g.fillText(text, VIEW.width / 2, y);
    }
    g.textAlign = 'left';
  }

  function draw(game, mouse, best) {
    // background sky
    const grad = g.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, '#87bce8');
    grad.addColorStop(1, '#dfe9f3');
    g.fillStyle = grad;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    const cam = game.camera;
    pickAimed(game, mouse, cam);

    // build block list
    const Ww = WORLD.w, Dd = WORLD.d, Hh = WORLD.h;
    const blocks = [];
    for (let y = 0; y < Hh; y++)
      for (let z = 0; z < Dd; z++)
        for (let x = 0; x < Ww; x++) {
          const id = game.world.get(x, y, z);
          if (id === AIR) continue;
          blocks.push({ x, y, z, id, key: (x + z) * 100000 + z * 1000 + y });
        }
    blocks.sort((a, b) => a.key - b.key);

    for (const bk of blocks) drawCube(bk.x, bk.y, bk.z, bk.id, cam, cam.aimed);

    // particles (ember) in demon realm
    drawParticles(game, cam);

    drawBots(game, cam);
    drawPlayer(game, cam);

    const { run } = game;
    if (run.mode === MODE_PLAY) {
      drawHud(game);
    } else if (run.mode === MODE_TITLE) {
      // dawn overlay
      g.fillStyle = 'rgba(255,200,120,0.15)';
      g.fillRect(0, 0, VIEW.width, VIEW.height);
      card([
        ['CROWNFALL', 84, 230, '#ffd050'],
        ['The Radiant Kingdom vs. The Blight', 26, 285, '#ffffff'],
        ['A voxel sandbox twisted by corruption that spreads', 20, 320, '#ddd'],
        ['Recover the 6 Crown Jewels. Stop the Blight.', 20, 345, '#ddd'],
        ['Arrow keys / WASD move   Space jump   Click mine   Right-click place', 16, 400, '#bbb'],
        ['Press Space or click to begin', 24, 460, '#ffd050'],
      ]);
    } else if (run.mode === MODE_PAUSED) {
      drawHud(game);
      card([['Paused', 48, 330], ['Press P or Space to continue', 22, 380]]);
    } else if (run.mode === MODE_WON) {
      card([
        ['CORONATION', 64, 180, '#ffd050'],
        ['The Crown is restored!', 32, 230, '#ffffff'],
        [`Time ${formatTime(run.time)}`, 26, 290],
        [`Jewels ${run.jewels} / ${JEWELS}`, 22, 325],
        [`Blocks mined ${run.dug ?? worldMined(game)}`, 20, 360],
        [`Blocks placed ${run.placed ?? 0}`, 20, 385],
        [`Blight blocks purified ${run.purified ?? 0}`, 20, 410],
        [`Blight held at the border ${Math.floor((run.blightHeld||0))}%`, 20, 435],
        ['Press Space to play again', 22, 490, '#ffd050'],
      ]);
    } else if (run.mode === MODE_LOST) {
      card([
        ['THE KINGDOM FALLS', 52, 240, '#ff4444'],
        [run.message || 'The Blight consumed the castle', 22, 290, '#ddd'],
        [`Jewels ${run.jewels} / ${JEWELS}   Time ${formatTime(run.time)}`, 20, 330],
        ['Press Space to try again', 22, 400, '#ffd050'],
      ]);
    }
  }

  function worldMined(game) { return game.world.state.mined; }

  function pickAimed(game, mouse, cam) {
    // reuse game.pick to set aimed
    game.pick(mouse);
  }

  function drawParticles(game, cam) {
    // ember particles in demon realm (right side)
    const t = game.run.time;
    g.fillStyle = 'rgba(255,120,40,0.8)';
    for (let i = 0; i < 40; i++) {
      const seed = i * 137.5;
      const x = (WORLD.w / 2 + 1) + (i % 7);
      const z = (i * 3.7) % WORLD.d;
      const h = game.world.topAt ? game.world.topAt(Math.floor(x), Math.floor(z)) : 4;
      const y = h + 1 + ((t * 1.5 + seed) % 3);
      const { X, Y } = proj(x, y, z, cam);
      const sz = 2 * (cam.zoom || 1);
      g.fillRect(X, Y, sz, sz);
    }
  }

  return { draw };
}
