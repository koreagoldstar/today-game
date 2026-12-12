/* 화난 공룡 달래주기 — 녹음할 대사 목록 만들기
 *   node scripts/angry-dino-voice.js            → scratch 용 목록(JSON)을 표준 출력으로
 *   node scripts/angry-dino-voice.js --manifest → games/angry-dino/voice/manifest.js 다시 쓰기 (있는 mp3 기준)
 * 파일 이름 = 대사 글자의 해시 (game.js 의 voiceKey 와 같은 규칙). 대사를 고치면 새 해시가 되어
 * 녹음 파일이 없으면 게임이 기기 목소리로 읽는다.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const DIR = path.join(ROOT, "games/angry-dino");
global.window = {};
require(path.join(DIR, "situations.js"));
const D = window.DINO_DATA;

// game.js 의 voiceKey 와 똑같아야 함 (FNV-1a 32비트)
function voiceKey(text) {
  let h = 2166136261 >>> 0;
  const s = String(text).trim();
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h.toString(16).padStart(8, "0");
}

// game.js 에 직접 적힌 대사
const FIXED = ["용용이 스티커북이야!", "아직 못 모은 스티커야. 용용이를 달래 주면 생겨!", "고마워! 덕분에 친구들이랑 파티를 해!"];

const lines = new Set(FIXED);
for (const c of [...D.common, ...D.silly]) c.reacts.forEach((r) => lines.add(r));
D.again.forEach((r) => lines.add(r));
for (const s of D.situations) {
  lines.add(s.start);
  lines.add(s.lesson);
  for (const c of s.choices) c.reacts.forEach((r) => lines.add(r));
}
const list = [...lines].map((text) => ({ key: voiceKey(text), text }));

if (process.argv.includes("--manifest")) {
  const vdir = path.join(DIR, "voice");
  const have = fs.existsSync(vdir) ? new Set(fs.readdirSync(vdir).filter((f) => f.endsWith(".mp3")).map((f) => f.slice(0, -4))) : new Set();
  const keys = list.filter((l) => have.has(l.key)).map((l) => l.key).sort();
  fs.writeFileSync(path.join(vdir, "manifest.js"), `/* 녹음된 대사 목록 (scripts/angry-dino-voice.js --manifest 가 만듦) */\nwindow.DINO_VOICE = ${JSON.stringify(keys)};\n`);
  console.log(`manifest: ${keys.length}/${list.length} 대사에 녹음 파일`);
} else process.stdout.write(JSON.stringify(list));

module.exports = { voiceKey };
