// Writes stories/components/<name>.stories.js for each Deck UI element of
// the library set that library-set.json pins (tools/stories.js). It reads
// the set's manifest and each component schema from the set's origin, and
// checks each schema against the SHA-256 that the manifest names.
//
//   deno task generate          writes the stories files, and removes the
//                               files of elements that the set lacks
//   deno task check-stories     changes nothing; fails when a stories file
//                               differs from what the set gives
//
// A part element (PARTS) has no stories of its own: its contract gives its
// content no samples, because it shows inside its parent element, whose
// stories hold it. Each part's parent must be an element of the set whose
// stories hold the part.
import { BASELINES, UNSAMPLED_FIELDS } from "./baselines.js";
import { storiesModule } from "./stories.js";

// Each part element → its parent element.
const PARTS = new Map([
  ["breadcrumb-item", "breadcrumb"],
  ["menu-checkbox-item", "menu"],
  ["menu-item", "menu"],
  ["menu-label", "menu"],
  ["menu-radio-group", "menu"],
  ["menu-radio-item", "menu"],
  ["navigation-item", "navigation-menu"],
  ["tab-panel", "tabs"],
  ["tab", "tabs"],
]);

const check = Deno.args.includes("--check");
const unknown = Deno.args.filter((argument) => argument !== "--check");
if (unknown.length > 0) throw new Error(`generate-stories.js takes only --check; it received ${unknown.join(" ")}`);

const root = new URL("../", import.meta.url);
const directory = new URL("stories/components/", root);
const { set, origin } = JSON.parse(await Deno.readTextFile(new URL("library-set.json", root)));

async function fetchBytes(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url} answered ${response.status} ${response.statusText}`);
  return new Uint8Array(await response.arrayBuffer());
}
const hex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

const manifest = JSON.parse(new TextDecoder().decode(await fetchBytes(`${origin}/sets/${set}.json`)));
const schemaFiles = manifest.files
  .filter(({ key }) => /^deck-ui\/components\/[a-z0-9-]+\.component\.schema\.json$/.test(key))
  .sort((left, right) => left.key.localeCompare(right.key));
if (schemaFiles.length === 0) throw new Error(`The library set ${set} holds no deck-ui/components/*.component.schema.json`);

const wanted = new Map();
for (const { key, digest } of schemaFiles) {
  const bytes = await fetchBytes(`${origin}/set/${set}/${key}`);
  const found = hex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
  if (found !== digest) throw new Error(`${key} of the library set ${set} has the SHA-256 ${found}; the manifest names ${digest}`);
  const name = key.slice("deck-ui/components/".length, -".component.schema.json".length);
  if (PARTS.has(name)) continue;
  try {
    wanted.set(`${name}.stories.js`, storiesModule(JSON.parse(new TextDecoder().decode(bytes)), { schemaKey: key, set }));
  } catch (error) {
    throw new Error(`The stories of ${key} of the library set ${set}: ${error.message}`, { cause: error });
  }
}

for (const [part, parent] of PARTS) {
  const parentStories = wanted.get(`${parent}.stories.js`);
  if (parentStories === undefined) throw new Error(`The part element ${part} shows in ${parent}, which the library set ${set} does not hold as an element with stories`);
  if (!new RegExp(`"tag": ?"deck-${part}"`).test(parentStories)) throw new Error(`The part element ${part} shows in ${parent}, whose stories hold no <deck-${part}>`);
}

for (const name of [...BASELINES.keys(), ...UNSAMPLED_FIELDS.keys()]) {
  if (!wanted.has(`${name}.stories.js`)) throw new Error(`tools/baselines.js names ${name}, which the library set ${set} does not hold as an element with stories`);
}

const present = new Set();
try {
  for await (const entry of Deno.readDir(directory)) if (entry.isFile) present.add(entry.name);
} catch (error) {
  if (!(error instanceof Deno.errors.NotFound)) throw error;
}

if (check) {
  const differing = [];
  for (const [file, text] of wanted) {
    const current = present.has(file) ? await Deno.readTextFile(new URL(file, directory)) : null;
    if (current !== text) differing.push(current === null ? `${file} (missing)` : file);
  }
  for (const file of present) if (!wanted.has(file)) differing.push(`${file} (no element of the set)`);
  if (differing.length > 0) throw new Error(`${differing.length} stories files differ from what the library set ${set} gives: ${differing.join(", ")}. Run deno task generate`);
  console.log(`${wanted.size} stories files match the library set ${set}`);
} else {
  await Deno.mkdir(directory, { recursive: true });
  for (const [file, text] of wanted) await Deno.writeTextFile(new URL(file, directory), text);
  for (const file of present) if (!wanted.has(file)) await Deno.remove(new URL(file, directory));
  const stories = [...wanted.values()].reduce((count, text) => count + (text.match(/^export const /gm)?.length ?? 0), 0);
  console.log(`${wanted.size} stories files, ${stories} stories, from the library set ${set}`);
}
