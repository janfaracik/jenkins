import { createElementFromHtml } from "@/util/dom";

const WIDTH_PROPERTY = "--app-side-panel-width";
const WIDTH_STORAGE_KEY = "jenkins-side-panel-width";
const MIN_WIDTH = 260;
const MAX_WIDTH = 480;
const KEYBOARD_STEP = 16;

function currentWidth(sidebar) {
  return Math.round(sidebar.getBoundingClientRect().width);
}

function saveWidth(sidebar) {
  try {
    window.localStorage.setItem(WIDTH_STORAGE_KEY, currentWidth(sidebar));
  } catch (e) {
    console.warn("Unable to save the side panel width", e);
  }
}

function clearWidth() {
  try {
    window.localStorage.removeItem(WIDTH_STORAGE_KEY);
  } catch (e) {
    console.warn("Unable to clear the side panel width", e);
  }
}

export function injectResizer(sidebar) {
  if (document.querySelector(".app-side-panel-resizer")) {
    return;
  }

  const resizer = createElementFromHtml(`
    <div class="app-side-panel-resizer"
         role="separator"
         tabindex="0"
         aria-orientation="vertical"
         aria-controls="side-panel"
         aria-label="Resize sidebar"
         aria-valuemin="${MIN_WIDTH}"
         aria-valuemax="${MAX_WIDTH}"></div>
  `);

  function updateValue() {
    resizer.setAttribute("aria-valuenow", currentWidth(sidebar));
  }

  function setWidth(width) {
    const clamped = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width));
    sidebar.style.setProperty(WIDTH_PROPERTY, `${clamped}px`);
    updateValue();
  }

  resizer.addEventListener("focus", updateValue);

  resizer.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) {
      return;
    }

    const startX = event.clientX;
    const startWidth = currentWidth(sidebar);
    let moved = false;

    function onMove(moveEvent) {
      moved = true;
      setWidth(startWidth + moveEvent.clientX - startX);
    }

    function onEnd() {
      resizer.removeEventListener("pointermove", onMove);
      resizer.classList.remove("app-side-panel-resizer--active");
      if (moved) {
        saveWidth(sidebar);
      }
    }

    resizer.setPointerCapture(event.pointerId);
    resizer.classList.add("app-side-panel-resizer--active");
    resizer.addEventListener("pointermove", onMove);
    resizer.addEventListener("lostpointercapture", onEnd, { once: true });
  });

  resizer.addEventListener("dblclick", () => {
    sidebar.style.removeProperty(WIDTH_PROPERTY);
    clearWidth();
    updateValue();
  });

  resizer.addEventListener("keydown", (event) => {
    const width = {
      ArrowLeft: currentWidth(sidebar) - KEYBOARD_STEP,
      ArrowRight: currentWidth(sidebar) + KEYBOARD_STEP,
      Home: MIN_WIDTH,
      End: MAX_WIDTH,
    }[event.key];
    if (width === undefined) {
      return;
    }

    event.preventDefault();
    setWidth(width);
    saveWidth(sidebar);
  });

  sidebar.insertAdjacentElement("afterend", resizer);
  updateValue();
}
