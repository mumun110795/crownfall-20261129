// Crownfall tuning: voxel island, two realms, the Blight.
export const STEP = 1 / 60;
export const VIEW = { width: 1280, height: 720 };
export const BLOCK = 16; // pixel size unit for iso projection
export const WORLD = { w: 24, d: 24, h: 14 };
export const JEWELS = 6;
export const BLIGHT_INTERVAL = 2.2; // seconds per spread pulse
export const BLIGHT_PER_PULSE = 3;
export const BLIGHT_LOSS = 100;

// Block ids
export const AIR = 0;
export const GRASS = 1;       // radiant grass
export const DIRT = 2;
export const STONE = 3;
export const COBBLE = 4;
export const SAND = 5;
export const WOOD = 6;       // log
export const PLANKS = 7;
export const LEAVES = 8;
export const WATER = 9;
export const LAVA = 10;
export const SNOW = 11;
export const FLOWER = 12;
export const CRYSTAL = 13;
export const GOLD = 14;
export const OBSIDIAN = 15;
export const BLIGHT = 16;     // corrupted block
export const DEADWOOD = 17;
export const STONEBRICK = 18; // castle
export const BANNER = 19;     // red banner
export const GOLDROOF = 20;
export const DEMONSTONE = 21;
export const JEWEL = 22;
export const EMBER = 23;      // glowing ember block
export const ROYALGRASS = 24; // purified grass (same as grass but marker)

export const BLOCKS = [
  { name: 'Air', color: null, solid: false, demon: false },
  { name: 'Grass', color: '#5cb85c', solid: true, demon: false, top: '#6fcf6f', side: '#4a9a4a', bottom: '#3d7a3d' },
  { name: 'Dirt', color: '#8a5a36', solid: true, demon: false, top: '#9a6a46', side: '#7a4a2a', bottom: '#6a3a1a' },
  { name: 'Stone', color: '#7b7f87', solid: true, demon: false, top: '#8b8f97', side: '#6b6f77', bottom: '#5b5f67' },
  { name: 'Cobblestone', color: '#6a6d74', solid: true, demon: false, top: '#7a7d84', side: '#5a5d64', bottom: '#4a4d54' },
  { name: 'Sand', color: '#d8c27a', solid: true, demon: false, top: '#e8d28a', side: '#c8b26a', bottom: '#b8a25a' },
  { name: 'Wood Log', color: '#6b4226', solid: true, demon: false, top: '#7b5236', side: '#5b3216', bottom: '#4b2206' },
  { name: 'Planks', color: '#b07a4a', solid: true, demon: false, top: '#c08a5a', side: '#a06a3a', bottom: '#905a2a' },
  { name: 'Leaves', color: '#3f8a3f', solid: true, demon: false, top: '#4f9a4f', side: '#2f7a2f', bottom: '#1f6a1f' },
  { name: 'Water', color: '#3a7bd5', solid: false, demon: false, top: '#4a8be5', side: '#2a6bc5', bottom: '#1a5bb5', translucent: true },
  { name: 'Lava', color: '#e2541c', solid: false, demon: true, top: '#f2642c', side: '#d2440c', bottom: '#c23400', emissive: true },
  { name: 'Snow', color: '#f0f4f8', solid: true, demon: false, top: '#ffffff', side: '#e0e4e8', bottom: '#d0d4d8' },
  { name: 'Flower', color: '#e85d8a', solid: true, demon: false, top: '#f86daa', side: '#d84d7a', bottom: '#c83d6a' },
  { name: 'Crystal', color: '#5dd8e8', solid: true, demon: false, top: '#6de8f8', side: '#4dc8d8', bottom: '#3db8c8', emissive: true },
  { name: 'Gold', color: '#f0c040', solid: true, demon: false, top: '#ffd050', side: '#e0b030', bottom: '#d0a020', emissive: true },
  { name: 'Obsidian', color: '#2a1a3a', solid: true, demon: true, top: '#3a2a4a', side: '#1a0a2a', bottom: '#0a001a' },
  { name: 'Blight', color: '#5a1a6a', solid: true, demon: true, top: '#6a2a7a', side: '#4a0a5a', bottom: '#3a004a', emissive: true },
  { name: 'Dead Wood', color: '#3a2a1a', solid: true, demon: true, top: '#4a3a2a', side: '#2a1a0a', bottom: '#1a0a00' },
  { name: 'Stone Brick', color: '#9a9aa0', solid: true, demon: false, top: '#aaaab0', side: '#8a8a90', bottom: '#7a7a80' },
  { name: 'Banner', color: '#c03030', solid: true, demon: false, top: '#d04040', side: '#b02020', bottom: '#a01010' },
  { name: 'Gold Roof', color: '#f0c040', solid: true, demon: false, top: '#ffd050', side: '#e0b030', bottom: '#d0a020', emissive: true },
  { name: 'Demon Stone', color: '#4a2a5a', solid: true, demon: true, top: '#5a3a6a', side: '#3a1a4a', bottom: '#2a0a3a' },
  { name: 'Jewel', color: '#ff6ad5', solid: true, demon: false, top: '#ff8ae5', side: '#ef5ac5', bottom: '#df4ab5', emissive: true },
  { name: 'Ember', color: '#ff7a2a', solid: true, demon: true, top: '#ff8a3a', side: '#ef6a1a', bottom: '#df5a0a', emissive: true },
  { name: 'Royal Grass', color: '#5cb85c', solid: true, demon: false, top: '#6fcf6f', side: '#4a9a4a', bottom: '#3d7a3d' },
];

export const HOTBAR = [GRASS, DIRT, WOOD, PLANKS, LEAVES, STONE, COBBLE, SAND, SNOW, FLOWER, CRYSTAL, GOLD, OBSIDIAN, STONEBRICK, WATER, LAVA, BLIGHT, DEADWOOD, JEWEL, EMBER];

export const PLAYER = { w: 0.6, h: 1.7, d: 0.6, speed: 5.5, jump: 9, gravity: 22, reach: 7 };

export const BEST_KEY = 'crownfall-best';
