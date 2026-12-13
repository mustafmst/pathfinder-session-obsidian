const { requestUrl } = require("obsidian");

const ORIGIN = "https://2e.aonprd.com";
const LINK_ERROR = "Wklej link do karty stworzenia lub BN-a z Archives of Nethys (Pathfinder 2e).";

function creatureUrl(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl.trim());
  } catch {
    throw new Error(LINK_ERROR);
  }
  const path = /^\/(Monsters|NPCs)\.aspx$/i.exec(url.pathname);
  if (url.origin !== ORIGIN || url.username || url.password || !path) {
    throw new Error(LINK_ERROR);
  }

  const params = new URLSearchParams();
  for (const [key, value] of url.searchParams) {
    params.append(key.toLowerCase(), value);
  }
  const ids = params.getAll("id");
  if (ids.length !== 1 || !/^[1-9]\d*$/.test(ids[0])) throw new Error(LINK_ERROR);
  const page = path[1].toLowerCase() === "npcs" ? "NPCs" : "Monsters";
  const result = new URL(`/${page}.aspx`, ORIGIN);
  result.searchParams.set("ID", ids[0]);
  // These options change the stat block or select a specific edition.
  for (const key of ["Elite", "Weak", "PWL", "NoRedirect"]) {
    const value = params.get(key.toLowerCase());
    if (value !== null && /^(?:true|false|1|0)$/i.test(value)) {
      result.searchParams.set(key, value);
    }
  }
  return result.href;
}

function parseEnemy(html, url) {
  // A template keeps the downloaded markup inert, including images and scripts.
  const template = document.createElement("template");
  template.innerHTML = html;
  const root = template.content.querySelector('[id$="DetailedOutput"]') || template.content;
  const headings = [...root.querySelectorAll("h1, h2, h3")];
  const level = /(?:Creature|NPC)\s*[+−–-]?\s*\d+\s*$/i;
  const heading = headings.find((node) => level.test(node.textContent));
  const name = heading?.textContent.replace(level, "").replace(/\s+/g, " ").trim();
  if (!name) throw new Error("Strona nie zawiera rozpoznawalnej karty przeciwnika.");

  // Isolate this stat block from the introductory description and family entries.
  const range = document.createRange();
  range.selectNodeContents(root);
  range.setStartAfter(heading);
  const nextHeading = headings.slice(headings.indexOf(heading) + 1)
    .find((node) => node.tagName === "H1" || level.test(node.textContent));
  if (nextHeading) range.setEndBefore(nextHeading);
  const block = range.cloneContents();

  // AoN separates stat lines with <br>; adjusted numbers may be inside spans.
  // Preserve those line breaks while collapsing whitespace from the HTML source.
  const parts = [];
  function collect(node) {
    if (node.nodeType === 3) {
      parts.push(node.textContent.replace(/\s+/g, " "));
      return;
    }
    if (["SCRIPT", "STYLE", "TEMPLATE"].includes(node.nodeName)) return;
    const boundary = ["BR", "HR", "DIV", "P", "TR", "LI"].includes(node.nodeName);
    if (boundary) parts.push("\n");
    for (const child of node.childNodes) collect(child);
    if (boundary) parts.push("\n");
  }
  collect(block);
  const lines = parts.join("").replace(/[−–]/g, "-")
    .split("\n").map((line) => line.trim());
  function field(key) {
    const pattern = new RegExp(`^${key}\\s*:?\\s*([+-]?\\d+)\\b`, "i");
    for (const line of lines) {
      const match = pattern.exec(line);
      if (match && Number.isSafeInteger(Number(match[1]))) return Number(match[1]);
    }
    return null;
  }
  const ac = field("AC");
  const maxHp = field("HP");
  if (ac === null || ac < 0 || maxHp === null || maxHp < 0) {
    throw new Error("Nie udało się odczytać AC lub HP z karty. Sprawdź link i układ statystyk na stronie.");
  }
  return { name, ac, maxHp, perception: field("Perception"), url };
}

async function importEnemy(rawUrl) {
  const url = creatureUrl(rawUrl);
  let timer;
  let response;
  try {
    response = await Promise.race([
      requestUrl({ url, throw: false }),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), 20000);
      }),
    ]);
  } catch {
    throw new Error("Nie udało się połączyć z Archives of Nethys. Sprawdź połączenie i spróbuj ponownie.");
  } finally {
    clearTimeout(timer);
  }
  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Archives of Nethys zwróciło błąd HTTP ${response.status}. Sprawdź link lub spróbuj ponownie później.`);
  }
  return parseEnemy(response.text, url);
}

module.exports = { importEnemy };
