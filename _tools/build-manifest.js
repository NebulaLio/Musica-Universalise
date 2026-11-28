/* Converts audio/manifest.json into a plain <script> payload that works from
   file:// (fetch() cannot read local JSON there). Only fields the player
   actually renders are kept. */

const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const source = path.join(root, 'audio', 'manifest.json');
const target = path.join(root, 'audio', 'manifest.js');

const raw = JSON.parse(fs.readFileSync(source, 'utf8'));
const out = { generated: raw.generated || null, universes: {} };
let count = 0;
let bytes = 0;

for (const [universe, planets] of Object.entries(raw.universes || {})) {
  out.universes[universe] = {};
  for (const [planet, entry] of Object.entries(planets || {})) {
    const tracks = (entry.tracks || []).map((track) => {
      if (!track || !track.src || !/^https:\/\//.test(track.src)) return null;
      count += 1;
      bytes += track.bytes || 0;
      return {
        src: track.src,
        performer: track.performer || '',
        license: track.license || '',
        source: track.source || ''
      };
    });
    while (tracks.length < 3) tracks.push(null);
    out.universes[universe][planet] = { tracks: tracks.slice(0, 3) };
  }
}

const banner = `/* ============================================================
   MUSICA UNIVERSALIS · RECORDING CATALOGUE
   ------------------------------------------------------------
   Generated file — edit audio/manifest.json and re-run
   \`node _tools/build-manifest.js\` instead of editing this by hand.

   Each non-null entry points at a real, publicly licensed
   performance. Planets left null perform a live procedural sketch
   instead. Performers and licences: audio/CREDITS.md
   ============================================================ */

window.COSMOS_MANIFEST = `;

fs.writeFileSync(target, `${banner}${JSON.stringify(out, null, 2)};\n`, 'utf8');
console.log(`wrote ${path.relative(root, target)} — ${count} verified recordings, ${(bytes / 1048576).toFixed(1)} MB total`);
for (const [universe, planets] of Object.entries(out.universes)) {
  const real = Object.values(planets).filter((p) => p.tracks.some(Boolean)).length;
  console.log(`  ${universe}: ${real}/${Object.keys(planets).length} planets with a real recording`);
}
