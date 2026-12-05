import { Buffer } from 'node:buffer';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const web = new URL('../../../../wattprint-nextjs/', import.meta.url);
const packages = new URL('node_modules/.pnpm/', web);
const installed = readdirSync(packages);
const require = createRequire(import.meta.url);

function installedPackage(name) {
  const prefix = `${name.replace('/', '+')}@`;
  const directory = installed.find((entry) => entry.startsWith(prefix));
  assert(directory, `Install ${name} in wattprint-nextjs before rendering Wappi`);
  return new URL(`${directory}/node_modules/${name}/`, packages);
}

const core = await import(new URL('dist/index.js', installedPackage('@bible-strong/avatar-core')));
const sharp = require(fileURLToPath(installedPackage('sharp')));
const character = core.characterOf(
  JSON.parse(readFileSync(new URL('packages/ui-patterns/src/wappi.avatar.json', web), 'utf8')),
);

const path = (d, fill) => (d ? `<path d="${d}" fill="${fill}"/>` : '');

function draw(scene) {
  const { geometry, colors, bodyColors, transform, opacity } = scene;
  assert(!scene.spinner, 'Expected a character frame');
  const back = geometry.backPaths
    .map((d, i) => path(d, bodyColors.back[i] || colors.body))
    .join('');
  const face = [
    geometry.leftVisible && geometry.leftPath,
    geometry.rightVisible && geometry.rightPath,
    geometry.nosePath,
    geometry.mouthPath,
  ]
    .map((d) => path(d, colors.eyes))
    .join('');
  const front = geometry.frontPaths
    .map((d, i) => {
      const layer = path(d, bodyColors.front[i] || colors.body);
      const clip = geometry.frontClipPaths[i];
      return clip
        ? `<clipPath id="front${i}">${path(clip, 'black')}</clipPath><g clip-path="url(#front${i})">${layer}</g>`
        : layer;
    })
    .join('');
  return `<clipPath id="head">${path(geometry.headPath, 'black')}</clipPath>
    <g transform="matrix(${transform.join(' ')})" opacity="${opacity}">
      ${back}${path(geometry.headPath, colors.body)}
      <g clip-path="url(#head)">${face}</g>${front}
    </g>`;
}

for (const [state, size] of [['idle', 72], ['playful', 288], ['happy', 72]]) {
  const engine = core.createAvatarEngine({ seed: core.seedOfName('Wappi') });
  core.setEngineState(engine, state);
  for (let frame = 0; frame < 30; frame++) core.advanceEngine(engine, 1 / 60);
  const scene = core.renderCharacterFrame(character, core.engineFrame(engine));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-150 -150 300 300">${draw(scene)}</svg>`;
  const output = new URL(`../../../assets/images/wappi-${state}.png`, import.meta.url);
  const info = await sharp(Buffer.from(svg)).png().toFile(fileURLToPath(output));
  assert(info.width === size && info.height === size && info.channels === 4);
  console.log(`wappi-${state}.png ${info.width}×${info.height}`);
}
