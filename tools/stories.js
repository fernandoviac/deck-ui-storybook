// The stories of one Deck UI element, from its Web Component contract
// schema (profile version 5), through Sandom Component Properties.
//
// The baseline is the schema's default instance, with an empty default slot
// and each property without a value filled with the first sample of the
// field that has content: the content that the element shows. Named slots
// stay empty in the baseline. Each other sample of each field is one story that
// changes that field alone from the baseline. When the schema's
// conditionals forbid that change alone, the story also changes the first
// other field, in sample order, whose sample makes the instance valid, and
// its name says so. A sample that no such pair makes valid is an error. So
// the stories hold each sample of each field once, and each says what it
// changes. An element whose default shows nothing takes the baseline
// choices of tools/baselines.js.
import { BASELINES, FIRST_SAMPLE, UNSAMPLED_FIELDS } from "./baselines.js";
import {
  createDefaultWebComponentInstance,
  deriveWebComponentControls,
  deriveWebComponentSamples,
  validateWebComponentInstance,
  WebComponentContractError,
  writeWebComponentUsageCode,
} from "https://urania.blue/urania/libs/sandom-component-properties/mod.js";

// Whether a value holds no content: nothing, empty text, an empty list, or
// an object whose every value is empty (a layout { rows: [] }).
const isEmpty = (value) =>
  value === null || value === undefined || value === "" ||
  (Array.isArray(value) ? value.length === 0 : typeof value === "object" && Object.values(value).every(isEmpty));
const equal = (left, right) => JSON.stringify(left) === JSON.stringify(right);

// A short label of a sample: a scalar as it reads, a node record by its
// tag and label or text, else "example <n>".
function sampleLabel(value, index) {
  if (value === null) return "none";
  if (typeof value === "boolean" || typeof value === "number") return String(value);
  if (typeof value === "string") return value.length <= 24 ? value : `long text`;
  if (Array.isArray(value)) return value.length === 0 ? "empty" : value.length === 1 ? sampleLabel(value[0], index) : `${value.length} items`;
  if (typeof value === "object" && typeof value.tag === "string") {
    const name = value.attrs?.label ?? value.attrs?.name ?? value.text;
    return typeof name === "string" && name.length <= 24 ? `${value.tag.replace(/^deck-/, "")} ${name}` : value.tag.replace(/^deck-/, "");
  }
  return `example ${index + 1}`;
}

// The label of each sample of a field: sampleLabel, with the sample's number
// when two samples of the field read the same.
function fieldLabels(field) {
  const labels = field.samples.map((sample, index) => sampleLabel(sample, index));
  return labels.map((label, index) => labels.indexOf(label) !== labels.lastIndexOf(label) ? `${label} (example ${index + 1})` : label);
}

const words = (text) => String(text).normalize("NFKD").replace(/[^A-Za-z0-9]+/g, " ").trim().split(" ").filter((word) => word !== "");
const pascal = (text) => words(text).map((word) => word[0].toUpperCase() + word.slice(1)).join("");

const valueOf = (instance, { section, field }) => instance[section]?.[field];
const withValue = (instance, { section, field }, value) => ({ ...instance, [section]: { ...instance[section], [field]: value } });

function isValid(schema, instance) {
  try {
    validateWebComponentInstance(schema, instance);
    return true;
  } catch (error) {
    if (error instanceof WebComponentContractError) return false;
    throw error;
  }
}

// The method calls that reach the instance's interaction states: the calls
// that the schema declares for each state away from its resting value.
function stateCalls(schema, instance) {
  const declarations = schema.properties.interactionStates?.properties ?? {};
  return Object.keys(declarations).sort().flatMap((state) => {
    const value = instance.interactionStates?.[state];
    const declaration = declarations[state];
    if (value === undefined || value === declaration.values.default) return [];
    return declaration.calls[value];
  });
}

// The usage code of an instance as the story's source: its HTML, then its
// module script when it has one.
function usageSource(schema, instance) {
  return writeWebComponentUsageCode(schema, instance)
    .map(({ language, code }) => language === "javascript" ? `<script type="module">\n${code}\n</script>` : code)
    .join("\n");
}

// The Storybook control of each attribute.
function attributeArgTypes(schema) {
  const argTypes = {};
  for (const control of deriveWebComponentControls(schema)) {
    if (control.section !== "attributes") continue;
    const description = control.valueSchema.description;
    const base = description === undefined ? {} : { description };
    if (control.kind === "choice") argTypes[control.field] = { ...base, control: "select", options: control.options.map((option) => option.value) };
    else if (control.kind === "switch") argTypes[control.field] = { ...base, control: "boolean" };
    else if (control.kind === "number") argTypes[control.field] = { ...base, control: "number" };
    else argTypes[control.field] = { ...base, control: "text" };
  }
  return argTypes;
}

// The schema without the element's unsampled fields (UNSAMPLED_FIELDS).
function sampledSchema(schema, unsampledFields) {
  const unsampled = unsampledFields.get(schema.tagName.replace(/^deck-/, "")) ?? [];
  if (unsampled.length === 0) return schema;
  const copy = structuredClone(schema);
  for (const [section, field] of unsampled) {
    const holder = copy.properties[section];
    if (holder?.properties?.[field] === undefined) throw new Error(`<${schema.tagName}> lists ${section}/${field} as unsampled, which its contract does not have`);
    const declaration = holder.properties[field];
    if (Array.isArray(declaration.examples) || Array.isArray(declaration.enum)) {
      throw new Error(`<${schema.tagName}> lists ${section}/${field} as unsampled, which has samples: remove it from UNSAMPLED_FIELDS`);
    }
    delete holder.properties[field];
    if (Array.isArray(holder.required)) holder.required = holder.required.filter((name) => name !== field);
  }
  return copy;
}

export function componentStories(contract, baselines = BASELINES, unsampledFields = UNSAMPLED_FIELDS) {
  const schema = sampledSchema(contract, unsampledFields);
  const fields = deriveWebComponentSamples(schema);
  let baseline = createDefaultWebComponentInstance(schema);
  for (const [section, fieldName, choice] of baselines.get(schema.tagName.replace(/^deck-/, "")) ?? []) {
    const field = fields.find((candidate) => candidate.section === section && candidate.field === fieldName);
    if (field === undefined) throw new Error(`The baseline of <${schema.tagName}> sets ${section}/${fieldName}, which its contract does not have`);
    const value = choice === FIRST_SAMPLE ? field.samples[0] : choice;
    if (!field.samples.some((sample) => equal(sample, value))) {
      throw new Error(`The baseline of <${schema.tagName}> sets ${section}/${fieldName} to ${JSON.stringify(value)}, which is not one of its samples ${JSON.stringify(field.samples)}`);
    }
    baseline = withValue(baseline, field, value);
  }
  for (const field of fields) {
    if (field.section !== "properties" && !(field.section === "slots" && field.field === "default")) continue;
    if (!isEmpty(valueOf(baseline, field))) continue;
    const filled = field.samples.find((sample) => !isEmpty(sample));
    if (filled === undefined) continue;
    const candidate = withValue(baseline, field, filled);
    if (isValid(schema, candidate)) baseline = candidate;
  }
  if (!isValid(schema, baseline)) throw new Error(`The baseline of <${schema.tagName}> is not a valid instance: ${JSON.stringify(baseline)}`);
  const stories = [{ exportName: "Default", name: "Default", instance: baseline }];
  for (const field of fields) {
    const labels = fieldLabels(field);
    for (const [index, sample] of field.samples.entries()) {
      if (equal(sample, valueOf(baseline, field))) continue;
      const label = `${field.field}: ${labels[index]}`;
      let instance = withValue(baseline, field, sample);
      let name = label;
      if (!isValid(schema, instance)) {
        // The fewest other fields that make the sample valid: one, then two.
        const changes = fields
          .filter((other) => other !== field)
          .flatMap((other) => other.samples.map((otherSample, otherIndex) => ({ other, otherSample, otherIndex })));
        const apply = (base, chosen) => chosen.reduce((next, change) => withValue(next, change.other, change.otherSample), base);
        let chosen = changes.map((change) => [change]).find((one) => isValid(schema, apply(instance, one)));
        chosen ??= changes.flatMap((first, firstIndex) => changes.slice(firstIndex + 1)
          .filter((second) => second.other !== first.other)
          .map((second) => [first, second]))
          .find((two) => isValid(schema, apply(instance, two)));
        if (chosen === undefined) {
          throw new Error(`<${schema.tagName}> ${field.section}/${field.field} sample ${index + 1} (${JSON.stringify(sample)}) is valid with no change of two other fields from the baseline`);
        }
        instance = apply(instance, chosen);
        name = [label, ...chosen.map((change) => `${change.other.field}: ${fieldLabels(change.other)[change.otherIndex]}`)].join(", ");
      }
      stories.push({ exportName: pascal(name) || `Sample${stories.length}`, name, instance });
    }
  }
  // Export names are unique: a repeated one takes the next free number.
  const taken = new Set();
  for (const story of stories) {
    let exportName = /^[A-Za-z]/.test(story.exportName) ? story.exportName : `Story${story.exportName}`;
    for (let suffix = 2; taken.has(exportName); suffix++) exportName = `${story.exportName}${suffix}`;
    taken.add(exportName);
    story.exportName = exportName;
  }
  return {
    argTypes: attributeArgTypes(schema),
    stories: stories.map((story) => ({
      ...story,
      calls: stateCalls(schema, story.instance),
      source: usageSource(schema, story.instance),
    })),
  };
}

// The text of a component's stories file.
export function storiesModule(schema, { schemaKey, set }) {
  const { argTypes, stories } = componentStories(schema);
  const meta = {
    title: `Components/${schema.title}`,
    component: schema.tagName,
    argTypes,
    parameters: { docs: { description: { component: schema.description } } },
  };
  const lines = [
    `// Generated by tools/generate-stories.js from ${schemaKey} of the library`,
    `// set ${set}. Change the generator or the set, then run \`deno task generate\`.`,
    `import { playInstance, renderInstance } from "../instance.js";`,
    ``,
    `const meta = ${JSON.stringify(meta, null, 2)};`,
    ``,
    `export default { ...meta, render: renderInstance, play: playInstance };`,
  ];
  for (const story of stories) {
    const body = {
      name: story.name,
      args: story.instance.attributes ?? {},
      parameters: { deckInstance: { instance: story.instance, calls: story.calls }, docs: { source: { code: story.source, language: "html" } } },
    };
    lines.push(``, `export const ${story.exportName} = ${JSON.stringify(body, null, 2)};`);
  }
  return `${lines.join("\n")}\n`;
}
