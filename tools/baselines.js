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
