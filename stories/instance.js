// The render and play functions of the generated stories
// (tools/generate-stories.js). A story's parameter `deckInstance` holds
// { instance, calls }: an instance document of the element's Web Component
// contract (Sandom Component Properties, profile version 5) and the method
// calls that reach its interaction states. The render applies the instance
// to a new element as Component Properties' applyWebComponentInstance does:
// attributes, properties, CSS custom properties, then the slot content, the
// default slot first and the named slots in locale order. The story's args
// are its attributes, so the controls change them. The play function makes
// the calls once the element is connected and defined.

function applyAttribute(element, name, value) {
  if (value === false || value === null || value === undefined) element.removeAttribute(name);
  else if (value === true) element.setAttribute(name, "");
  else element.setAttribute(name, String(value));
}

// The nodes of slot content: text, a node record { tag, attrs?, text?,
// children? }, or an array of them.
function slotNodes(value, path) {
  if (typeof value === "string") return [document.createTextNode(value)];
  if (Array.isArray(value)) return value.flatMap((entry, index) => slotNodes(entry, `${path}/${index}`));
  if (value === null || typeof value !== "object" || typeof value.tag !== "string") {
    throw new TypeError(`${path} must be text, a node record { tag, attrs, text, children }, or an array; it is ${JSON.stringify(value)}`);
  }
  const element = document.createElement(value.tag);
  for (const [name, attributeValue] of Object.entries(value.attrs ?? {})) applyAttribute(element, name, attributeValue);
  if (value.text !== undefined) element.append(value.text);
  if (value.children !== undefined) element.append(...slotNodes(value.children, `${path}/children`));
  return [element];
}

const slotOrder = (names) => names.sort((first, second) => first === "default" ? -1 : second === "default" ? 1 : first.localeCompare(second));

export function renderInstance(args, context) {
  const tagName = context.component;
  const { instance } = context.parameters.deckInstance;
  const element = document.createElement(tagName);
  for (const [name, value] of Object.entries({ ...instance.attributes, ...args })) applyAttribute(element, name, value);
  for (const [name, value] of Object.entries(instance.properties ?? {})) element[name] = structuredClone(value);
  for (const [name, value] of Object.entries(instance.cssProperties ?? {})) {
    if (value === null || value === "") element.style.removeProperty(name);
    else element.style.setProperty(name, String(value));
  }
  const slots = instance.slots ?? {};
  for (const name of slotOrder(Object.keys(slots))) {
    const nodes = slotNodes(slots[name], `/slots/${name}`);
    if (name !== "default") {
      for (const node of nodes) {
        if (node.nodeType !== Node.ELEMENT_NODE) throw new TypeError(`/slots/${name} of <${tagName}> must hold element node records`);
        node.setAttribute("slot", name);
      }
    }
    element.append(...nodes);
  }
  return element;
}

export async function playInstance({ canvasElement, component, parameters }) {
  const { calls } = parameters.deckInstance;
  if (calls.length === 0) return;
  await customElements.whenDefined(component);
  const element = canvasElement.querySelector(component);
  if (element === null) throw new Error(`The story rendered no <${component}> to call ${calls.map((call) => call.method).join(", ")} on`);
  for (const call of calls) {
    if (typeof element[call.method] !== "function") throw new TypeError(`<${component}> has no method ${call.method}, which its interaction state calls`);
    element[call.method](...structuredClone(call.arguments));
  }
}
