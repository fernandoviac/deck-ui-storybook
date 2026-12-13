// The stories of an element (tools/stories.js), from the contracts of
// tests/fixtures/: deck-button, deck-timestamp and deck-frame-comparison
// as the library set 86311546c1c150c0 publishes them.
import {
  deriveWebComponentSamples,
  validateWebComponentInstance,
} from "https://urania.blue/urania/libs/sandom-component-properties/mod.js";
import { componentStories } from "../tools/stories.js";

const fixture = async (name) => JSON.parse(await Deno.readTextFile(new URL(`./fixtures/${name}.component.schema.json`, import.meta.url)));
const button = await fixture("button");
const timestamp = await fixture("timestamp");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);

Deno.test("the default story of a button shows its first label and its default attributes", () => {
  const [first] = componentStories(button).stories;
  assert(first.exportName === "Default", `the first story is ${first.exportName}`);
  assert(first.instance.slots.default === "Save", `the default slot is ${JSON.stringify(first.instance.slots.default)}`);
  assert(first.instance.attributes.variant === "default" && first.instance.slots.start.length === 0, `the baseline is ${JSON.stringify(first.instance)}`);
});

Deno.test("the stories hold each sample of each field, each a valid instance, with unique export names", () => {
  for (const schema of [button, timestamp]) {
    const { stories } = componentStories(schema);
    for (const story of stories) validateWebComponentInstance(schema, story.instance);
    for (const field of deriveWebComponentSamples(schema)) {
      for (const sample of field.samples) {
        assert(stories.some((story) => equal(story.instance[field.section]?.[field.field], sample)), `no story of <${schema.tagName}> holds ${field.section}/${field.field} ${JSON.stringify(sample)}`);
      }
    }
    const names = stories.map((story) => story.exportName);
    assert(new Set(names).size === names.length, `repeated export names: ${names.join(", ")}`);
    assert(names.every((name) => /^[A-Z][A-Za-z0-9]*$/.test(name)), `export names that are not identifiers: ${names.join(", ")}`);
  }
});

Deno.test("a story of an interaction state makes the calls that its contract declares", () => {
  const focused = componentStories(button).stories.find((story) => story.name === "focus: keyboard");
  assert(focused !== undefined, "no story focus: keyboard");
  assert(equal(focused.calls, [{ method: "focus", arguments: [{ focusVisible: true }] }]), `the calls are ${JSON.stringify(focused.calls)}`);
  assert(componentStories(button).stories[0].calls.length === 0, "the default story makes calls");
});

Deno.test("a baseline choice sets the field, and a choice that is not a sample fails", () => {
  const [first] = componentStories(timestamp).stories;
  assert(first.instance.attributes.datetime === "2026-10-22T12:00:00Z", `the datetime is ${first.instance.attributes.datetime}`);
  let failure = null;
  try {
    componentStories(timestamp, new Map([["timestamp", [["attributes", "datetime", "1999-01-01T00:00:00Z"]]]]));
  } catch (error) {
    failure = error.message;
  }
  assert(failure?.includes("is not one of its samples"), `the failure is ${failure}`);
});

Deno.test("the source of a story is its usage code", () => {
  const ghost = componentStories(button).stories.find((story) => story.name === "variant: ghost");
  assert(ghost.source === `<deck-button variant="ghost">Save</deck-button>`, `the source is ${ghost.source}`);
});

Deno.test("an unsampled field stays at its default, and a listed field that is absent or has samples fails", async () => {
  const frameComparison = await fixture("frame-comparison");
  const { stories } = componentStories(frameComparison);
  assert(stories.length > 1 && stories.every((story) => story.instance.properties?.state === undefined), `the stories set state: ${stories.length}`);
  const failure = (unsampled) => {
    try {
      componentStories(button, new Map(), new Map([["button", [unsampled]]]));
      return null;
    } catch (error) {
      return error.message;
    }
  };
  assert(failure(["attributes", "variant", "test"])?.includes("which has samples"), "a field with samples is accepted as unsampled");
  assert(failure(["properties", "absent", "test"])?.includes("does not have"), "an absent field is accepted as unsampled");
});
