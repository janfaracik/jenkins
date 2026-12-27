import behaviorShim from "@/util/behavior-shim";
import { createElementFromHtml } from "@/util/dom";
import { SIDEPANEL } from "@/util/symbols";
import { injectResizer } from "./resize";

const EXPANDED_CLASS = "app-page-body__sidebar--expanded";
const COLLAPSIBLE_CLASS = "app-page-body__sidebar--collapsible";
const COLLAPSED_CLASS = "app-page-body__sidebar--collapsed";
const COLLAPSED_STORAGE_KEY = "jenkins-side-panel-collapsed";

let mobileViewport;

function isExpanded(sidebar) {
  if (
    !mobileViewport.matches &&
    sidebar.classList.contains(COLLAPSIBLE_CLASS)
  ) {
    return !sidebar.classList.contains(COLLAPSED_CLASS);
  }

  return sidebar.classList.contains(EXPANDED_CLASS);
}

function updateToggles() {
  const expanded = isExpanded(document.querySelector("#side-panel"));
  document.querySelectorAll(".app-side-panel-toggle").forEach((toggle) => {
    toggle.setAttribute("aria-expanded", expanded);
  });
}

function setExpanded(expanded) {
  document
    .querySelector("#side-panel")
    .classList.toggle(EXPANDED_CLASS, expanded);
  updateToggles();
}

function setCollapsed(collapsed) {
  document
    .querySelector("#side-panel")
    .classList.toggle(COLLAPSED_CLASS, collapsed);
  updateToggles();

  try {
    window.localStorage.setItem(COLLAPSED_STORAGE_KEY, collapsed);
  } catch (e) {
    console.warn("Unable to save the side panel state", e);
  }
}

function createToggle() {
  return createElementFromHtml(`
    <button type="button"
            class="jenkins-button jenkins-button--tertiary app-side-panel-toggle"
            aria-controls="side-panel"
            aria-expanded="false"
            aria-label="Toggle sidebar"
            tooltip="Toggle sidebar">
      ${SIDEPANEL}
    </button>
  `);
}

function injectToggle(container, position) {
  if (
    !container ||
    container.querySelector(":scope > .app-side-panel-toggle")
  ) {
    return;
  }

  const toggle = createToggle();
  container.insertAdjacentElement(position, toggle);
  behaviorShim.applySubtree(toggle, true);
}

function init() {
  mobileViewport = window.matchMedia("(width < 740px)");

  behaviorShim.specify(
    ".app-side-panel-toggle",
    "side-panel-toggle",
    0,
    (button) => {
      button.onclick = (event) => {
        const sidebar = document.querySelector("#side-panel");
        const expanded = isExpanded(sidebar);
        if (mobileViewport.matches) {
          setExpanded(!expanded);
        } else {
          setCollapsed(expanded);
          const activatedByKeyboard = event.detail === 0;
          if (activatedByKeyboard) {
            document
              .querySelector(
                `${expanded ? "#main-panel" : "#side-panel"} .app-side-panel-toggle`,
              )
              ?.focus();
          }
        }
      };
    },
  );

  behaviorShim.specify(
    "#side-panel",
    "side-panel-toggle-inject",
    0,
    (sidebar) => {
      const mainAppBar = document.querySelector(
        "#main-panel .jenkins-app-bar__content",
      );
      injectToggle(mainAppBar, "afterbegin");
      if (!mainAppBar || mainAppBar.closest(".jenkins-mobile-show")) {
        injectToggle(document.querySelector("#main-panel"), "afterbegin");
      }
      injectToggle(
        document.querySelector("#side-panel .jenkins-app-bar__content"),
        "beforeend",
      );

      if (!document.querySelector("#main-panel .app-side-panel-toggle")) {
        sidebar.classList.remove(COLLAPSIBLE_CLASS, COLLAPSED_CLASS);
      }
      updateToggles();

      if (sidebar.classList.contains(COLLAPSIBLE_CLASS)) {
        injectResizer(sidebar);
      }
    },
  );

  mobileViewport.addEventListener("change", () => {
    if (document.querySelector("#side-panel")) {
      setExpanded(false);
    }
  });

  document.addEventListener(
    "click",
    (event) => {
      const sidebar = document.querySelector("#side-panel");
      if (
        !mobileViewport.matches ||
        !sidebar?.classList.contains(EXPANDED_CLASS) ||
        sidebar.contains(event.target) ||
        event.target.closest(".app-side-panel-toggle")
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      setExpanded(false);
    },
    true,
  );
}

export default { init };
