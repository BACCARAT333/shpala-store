import { cpSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";

const output = "dist";
const publicUrl = process.env.SITE_URL;
const domain = "https://shpalastore.ru/";
if (publicUrl && new URL(publicUrl).href !== domain) {
  throw new Error(`SITE_URL должен быть ${domain}`);
}
const isProduction = Boolean(publicUrl) &&
  (!process.env.CF_PAGES_BRANCH || process.env.CF_PAGES_BRANCH === "main") &&
  (!process.env.CONTEXT || process.env.CONTEXT === "production");

mkdirSync(output, { recursive: true });
for (const file of [
  "styles.css", "site.js", "products.js",
  "editor.html", "editor.css", "editor.js",
  "telegram-app.html", "telegram-app.css", "telegram-app.js",
  "telegram-admin.html", "telegram-admin.css", "telegram-admin.js",
]) {
  cpSync(file, `${output}/${file}`);
}
cpSync("assets", `${output}/assets`, {
  recursive: true,
  filter: (path) => !basename(path).startsWith("."),
});

const robots = '<meta name="robots" content="noindex">';
let page = readFileSync("index.html", "utf8").replace(`  ${robots}\n`, "");
if (isProduction) {
  page = page
    .replace("</head>", `  <link rel="canonical" href="${domain}">\n</head>`)
    .replace(/(<meta property="og:image" content=")[^"]+/, `$1${domain}assets/share.jpg`);
} else {
  page = page.replace("</head>", `  ${robots}\n</head>`);
}
writeFileSync(`${output}/index.html`, page);
