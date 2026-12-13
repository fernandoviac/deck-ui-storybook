// The baseline choices of the elements whose default instance shows nothing
// (tools/stories.js): each element → the fields that its baseline sets, as
// [section, field, value]. Each value must be a sample of its field
// (Sandom Component Properties, deriveWebComponentSamples); a value that is
// not fails the generation.
//
// A popup element opens in its baseline, with its trigger: its closed state
// shows no content and is a story of its own. A timestamp shows a date.

const open = (state, withTrigger) => [
  ["interactionStates", state, "open"],
  ...(withTrigger ? [["slots", "trigger", "first sample"]] : []),
];

export const BASELINES = new Map([
  ["alert-dialog", open("dialog", false)],
  ["command-bar", open("dialog", false)],
  ["command-palette", open("dialog", false)],
  ["dialog", open("dialog", false)],
  ["hover-card", open("card", true)],
  ["menu", open("menu", true)],
  ["popover", open("popover", true)],
  ["sheet", open("dialog", false)],
  ["tooltip", open("tooltip", true)],
  ["timestamp", [
    ["attributes", "datetime", "2026-10-22T12:00:00Z"],
    ["attributes", "reference-time", "2026-10-25T12:00:00Z"],
  ]],
]);

// The value "first sample" stands for the first sample of the field.
export const FIRST_SAMPLE = "first sample";

// The fields of an element that have no samples, which the stories leave at
// their default: each element → [section, field, reason]. The stories hold
// each sample of the element's other fields. A listed field that the
// contract does not have, or that has samples, fails the generation.
export const UNSAMPLED_FIELDS = new Map([
  ["frame-comparison", [
    ["properties", "state", "the live comparison state (comparison-state.js), which the element's controller makes; Deck UI's gallery supplies it through a catalog wrapper"],
  ]],
]);
