import env from "@next/env";
const { loadEnvConfig } = env;
import fs from "node:fs";
import sharp from "sharp";
loadEnvConfig(process.cwd());
const d = JSON.parse(fs.readFileSync("src/data/portfolio.json", "utf8"));
d.updated = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Kolkata",
}).format(new Date());
fs.writeFileSync("src/data/portfolio.json", JSON.stringify(d, null, 2) + "\n");
const url =
  (process.env.NEXT_PUBLIC_ORIGIN || "http://localhost:3000") +
  (process.env.NEXT_PUBLIC_BASE_PATH || "") +
  "/";
fs.writeFileSync(
  "public/robots.txt",
  "User-agent: *\nAllow: /\nSitemap: " + url + "sitemap.xml",
);
fs.writeFileSync(
  "public/sitemap.xml",
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
    url +
    "</loc><lastmod>" +
    d.updated +
    "</lastmod></url></urlset>",
);
const esc = (t) => t.replaceAll("&", "&amp;").replaceAll("<", "&lt;");
const portrait = await sharp("public" + d.profile)
  .resize(450)
  .png()
  .toBuffer();
await sharp(
  Buffer.from(
    `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><rect width="1200" height="630" fill="#10192a"/><g font-family="Arial" fill="#ffac83"><text x="58" y="175" font-size="23">${esc(d.focus)}</text><text x="55" y="278" font-weight="bold" font-size="59" fill="white">${esc(d.name)}</text><text x="58" y="350" font-size="27">${esc(d.headline)}</text><path stroke="#ffac83" stroke-width="4" d="M58 425h130"/><path stroke="#50d9bd" stroke-width="4" d="M188 425h130"/></g></svg>`,
  ),
)
  .composite([{ input: portrait, left: 705, top: 90 }])
  .png({ palette: true })
  .toFile("public/share.png");
