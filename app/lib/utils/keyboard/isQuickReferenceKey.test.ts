import { afterEach, describe, expect, it } from "vitest";

import isEditable from "./isEditable";
import isQuickReferenceKey from "./isQuickReferenceKey";

function press(
  target: EventTarget,
  init: KeyboardEventInit = {}
): KeyboardEvent {
  let seen: KeyboardEvent | undefined;
  const listener = (event: Event) => {
    seen = event as KeyboardEvent;
  };
  document.addEventListener("keydown", listener);
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key: "p", bubbles: true, ...init })
  );
  document.removeEventListener("keydown", listener);
  if (!seen) throw new Error("the key press did not reach the document");
  return seen;
}

function mount<K extends keyof HTMLElementTagNameMap>(
  tag: K
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  document.body.appendChild(element);
  return element;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("isQuickReferenceKey (SPEC-040 §5.3)", () => {
  it("is a plain p pressed on the page", () => {
    expect(isQuickReferenceKey(press(mount("button")))).toBe(true);
    expect(isQuickReferenceKey(press(document.body))).toBe(true);
  });

  it("is not another key", () => {
    expect(isQuickReferenceKey(press(document.body, { key: "o" }))).toBe(false);
    expect(isQuickReferenceKey(press(document.body, { key: "/" }))).toBe(false);
  });

  it.each([
    ["Shift", { key: "P", shiftKey: true }],
    ["Ctrl", { ctrlKey: true }],
    ["Alt", { altKey: true }],
    ["⌘", { metaKey: true }],
  ])("leaves p with %s to the browser", (_, init) => {
    expect(isQuickReferenceKey(press(document.body, init))).toBe(false);
  });

  it("ignores a held key's repeats", () => {
    expect(isQuickReferenceKey(press(document.body, { repeat: true }))).toBe(
      false
    );
  });

  it.each(["input", "textarea", "select"] as const)(
    "types the letter in a %s instead",
    (tag) => {
      expect(isQuickReferenceKey(press(mount(tag)))).toBe(false);
    }
  );

  it("types the letter in the rich-text editor instead", () => {
    const editor = mount("div");
    editor.contentEditable = "true";
    // jsdom does not derive isContentEditable from the attribute.
    Object.defineProperty(editor, "isContentEditable", { value: true });
    expect(isEditable(editor)).toBe(true);
    expect(isQuickReferenceKey(press(editor))).toBe(false);
  });
});
