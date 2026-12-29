// Vérifier le contenu hors ligne sur la page effectivement destinée à la WebView.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const directory = path.join(__dirname, "../assets");
const html = fs.readFileSync(process.argv[2], "utf8");
const types = { ".png": "image/png", ".woff2": "font/woff2", ".mp3": "audio/mpeg" };
let total = 0;
for (const file of fs.readdirSync(directory)) {
  const mime = types[path.extname(file)];
  if (!mime) continue;
  const data = fs.readFileSync(path.join(directory, file), "base64");
  const token = "data:" + mime + ";base64," + data;
  const first = html.indexOf(token);
  assert.ok(first >= 0, file + " absent ou altéré");
  assert.equal(html.indexOf(token, first + token.length), -1, file + " en double");
  total++;
}
assert.ok(total > 0);
assert.ok(!html.includes("FILE("), "Ressource non intégrée");
console.log(total, "ressources embarquées une seule fois");
