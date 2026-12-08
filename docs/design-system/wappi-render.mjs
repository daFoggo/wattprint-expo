// Dựng Wappi thật cho index.html: đọc nhân vật của web và vẽ bằng @bible-strong/avatar-core (MIT) cài sẵn trong wattprint-nextjs.
// Chạy lại từ gốc wattprint-expo: node docs/design-system/wappi-render.mjs  (ghi đè đoạn giữa <!--WAPPI:start--> và <!--WAPPI:end--> trong index.html)
import { readFileSync, writeFileSync } from "node:fs";

const NEXT = "D:/Dev_Projects/project-wattprint/wattprint-nextjs";
const core = await import(`file:///${NEXT}/apps/dashboard/node_modules/@bible-strong/avatar-core/dist/index.js`);
const character = core.characterOf(JSON.parse(readFileSync(`${NEXT}/packages/ui-patterns/src/wappi.avatar.json`, "utf8")));
const round = s => s.replace(/-?\d+\.\d+/g, n => String(Math.round(+n)));

// Toạ độ làm tròn tới đơn vị: hộp 300 vẽ ở 120 px thì sai số dưới 0,5 px.
// Một khung: thứ tự vẽ theo README của avatar-core ("The scene").
function frame(scene, id) {
  const g = scene.geometry, p = (d, f) => (d ? `<path d="${round(d)}" fill="${f}"/>` : "");
  const body = (i, side) => scene.bodyColors[side][i] || scene.colors.body;
  if (scene.spinner) throw new Error("trạng thái biến thành spinner, chọn trạng thái khác");
  return `<clipPath id="${id}h"><path d="${round(g.headPath)}"/></clipPath>` +
    `<g transform="matrix(${scene.transform.map(n => +n.toFixed(3)).join(" ")})" opacity="${scene.opacity}">` +
    g.backPaths.map((d, i) => p(d, body(i, "back"))).join("") + p(g.headPath, scene.colors.body) +
    `<g clip-path="url(#${id}h)">${g.leftVisible ? p(g.leftPath, scene.colors.eyes) : ""}${g.rightVisible ? p(g.rightPath, scene.colors.eyes) : ""}${p(g.nosePath, scene.colors.eyes)}${p(g.mouthPath, scene.colors.eyes)}</g>` +
    g.frontPaths.map((d, i) => !d ? "" : g.frontClipPaths[i]
      ? `<clipPath id="${id}f${i}"><path d="${round(g.frontClipPaths[i])}"/></clipPath><g clip-path="url(#${id}f${i})">${p(d, body(i, "front"))}</g>`
      : p(d, body(i, "front"))).join("") + `</g>`;
}

function play(state, seconds, fps, id) {
  const e = core.createAvatarEngine({ seed: core.seedOfName("Wappi") });
  core.setEngineState(e, state);
  const out = [];
  for (let i = 0; i < seconds * fps; i++) { core.advanceEngine(e, 1 / fps); out.push(frame(core.renderCharacterFrame(character, core.engineFrame(e)), `${id}${i}`)); }
  return out;
}

const idle = play("idle", 0.5, 10, "wi").at(-1);
const happy = play("happy", 0.8, 10, "wh").at(-1);
const playful = play("playful", 4, 12, "wp"); // moods.ts: greeting = playful, màn mở đầu của Wappi
const block = `<!--WAPPI:start-->
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <symbol id="wappi" viewBox="-150 -150 300 300" overflow="visible">${idle}</symbol>
  <symbol id="wappi-happy" viewBox="-150 -150 300 300" overflow="visible">${happy}</symbol>
</svg>
<script>const WAPPI_PLAYFUL = ${JSON.stringify(playful)};</script>
<!--WAPPI:end-->`;
const file = new URL("./index.html", import.meta.url);
const html = readFileSync(file, "utf8");
const next = html.replace(/<!--WAPPI:start-->[\s\S]*?<!--WAPPI:end-->/, () => block);
if (next === html && !html.includes(block)) throw new Error("không thấy <!--WAPPI:start--> trong index.html");
writeFileSync(file, next);
console.log(`idle ${idle.length} B, happy ${happy.length} B, playful ${playful.length} khung, ${Math.round(JSON.stringify(playful).length / 1024)} KB`);
