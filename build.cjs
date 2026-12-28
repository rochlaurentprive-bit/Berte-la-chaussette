const fs = require("fs"),
  read = (x) => fs.readFileSync(x, "utf8"),
  bundle = require("esbuild").buildSync({
    entryPoints: ["game.js"],
    bundle: true,
    write: false,
    minify: true,
    legalComments: "inline",
  }).outputFiles[0].text;
let files = Object.fromEntries(
  fs
    .readdirSync("assets")
    .map((f) => [
      f,
      "data:" +
        { png: "image/png", woff2: "font/woff2", mp3: "audio/mpeg" }[
          f.split(".")[1]
        ] +
        ";base64," +
        fs.readFileSync("assets/" + f).toString("base64"),
    ]),
);
fs.writeFileSync(
  "Berte.html",
  read("template.html")
    .replace(/FILE\((.*?)\)/g, (_, f) => files[f])
    .replace(
      "/*JS*/",
      () =>
        "const sounds=" +
        JSON.stringify(
          Object.fromEntries(
            Object.entries(files)
              .filter(([f]) => f.endsWith("mp3"))
              .map(([f, d]) => [f.split(".")[0], d]),
          ),
        ) +
        ";" +
        bundle,
    ),
);
fs.appendFileSync(
  "Berte.html",
  "\n<!--\n" + read("credits.txt").replaceAll("--", "—") + "\n-->",
);
