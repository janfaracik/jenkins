import debounce from "lodash/debounce";

import pluginManagerAvailable from "./templates/plugin-manager/available.hbs";
import pluginManager from "./api/pluginManager";
import { setClass } from "@/util/dom";

const CATEGORY_ITEM_CLASS = "jenkins-search__filter-item";
const CATEGORY_ITEM_ID_PREFIX = "category-filter-";
const CATEGORY_RESET_ID = "category-filter-reset";

var latestRequestId = 0;
var selectedCategory =
  new URLSearchParams(window.location.search).get("category") || "";

function applyFilter(searchQuery, category = "") {
  // debounce reduces number of server side calls while typing
  var requestId = ++latestRequestId;
  pluginManager.availablePluginsSearch(
    searchQuery.toLowerCase().trim(),
    category,
    50,
    function (plugins) {
      // Discard stale responses so they don't overwrite results for a newer query
      if (requestId !== latestRequestId) {
        return;
      }
      var pluginsTable = document.getElementById("plugins");
      var tbody = pluginsTable.querySelector("tbody");
      var admin = pluginsTable.dataset.hasadmin === "true";
      var includeHealthScores = pluginsTable.dataset.health === "true";
      var selectedPlugins = [];

      var filterInput = document.getElementById("filter-box");
      filterInput.parentElement.classList.remove("jenkins-search--loading");

      function clearOldResults() {
        if (!admin) {
          tbody.innerHTML = "";
        } else {
          var rows = tbody.querySelectorAll("tr");
          if (rows) {
            selectedPlugins = [];
            rows.forEach(function (row) {
              var input = row.querySelector("input");
              if (input.checked === true) {
                var pluginName = input.name.split(".")[1];
                selectedPlugins.push(pluginName);
              } else {
                row.remove();
              }
            });
          }
        }
      }

      clearOldResults();
      var rows = pluginManagerAvailable({
        plugins: plugins.filter(
          (plugin) => selectedPlugins.indexOf(plugin.name) === -1,
        ),
        admin,
        includeHealthScores,
      });

      tbody.insertAdjacentHTML("beforeend", rows);

      if (tbody.querySelector("tr")) {
        pluginsTable.classList.remove("jenkins-hidden");
      } else {
        pluginsTable.classList.add("jenkins-hidden");
      }

      const noResults = document.getElementById("plugins-no-results");
      if (plugins.length > 0) {
        noResults.classList.add("jenkins-hidden");
      } else {
        noResults.classList.remove("jenkins-hidden");
      }

      updateInstallButtonState();
    },
  );
}

function updateUrl(filter, category) {
  const url = new URL(window.location.href);
  Object.entries({ filter, category }).forEach(([name, value]) => {
    if (value) {
      url.searchParams.set(name, value);
    } else {
      url.searchParams.delete(name);
    }
  });
  window.history.replaceState(window.history.state, "", url);
}

var handleFilter = function () {
  const filter = document.getElementById("filter-box").value;
  updateUrl(filter.trim(), selectedCategory);
  applyFilter(filter, selectedCategory);
};

var debouncedFilter = debounce(handleFilter, 150);

function categoryOf(item) {
  return item.id.slice(CATEGORY_ITEM_ID_PREFIX.length);
}

function renderCategorySelection(button) {
  const dropdown = button.parentElement;
  const hasSelection = selectedCategory !== "";

  dropdown.querySelectorAll(`.${CATEGORY_ITEM_CLASS}`).forEach((item) => {
    const isSelected = categoryOf(item) === selectedCategory;
    setClass(
      item,
      `${CATEGORY_ITEM_CLASS}--muted`,
      hasSelection && !isSelected,
    );
    item.setAttribute("aria-pressed", String(isSelected));
  });

  const resetButton = dropdown.querySelector(`#${CATEGORY_RESET_ID}`);
  if (resetButton) {
    setClass(resetButton, "jenkins-hidden", !hasSelection);
  }

  setClass(button, "jenkins-button--tertiary", !hasSelection);
  setClass(button, "jenkins-!-accent-color", hasSelection);
}

function initCategoryFilter(filterInput) {
  const button = document.getElementById("category-filter-button");
  renderCategorySelection(button);

  function selectCategory(category) {
    selectedCategory = category;
    renderCategorySelection(button);
    filterInput
      .closest(".jenkins-search")
      .classList.add("jenkins-search--loading");
    handleFilter();
  }

  button.parentElement.addEventListener("click", (event) => {
    const item = event.target.closest(
      `.${CATEGORY_ITEM_CLASS}, #${CATEGORY_RESET_ID}`,
    );
    if (!item) {
      return;
    }

    const isReset =
      item.id === CATEGORY_RESET_ID || categoryOf(item) === selectedCategory;
    selectCategory(isReset ? "" : categoryOf(item));
  });

  new MutationObserver(() => renderCategorySelection(button)).observe(
    button.parentElement,
    { childList: true },
  );

  document.getElementById("plugins").addEventListener("click", (event) => {
    const tag = event.target.closest(".app-plugin-manager__categories a");
    if (!tag || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }

    event.preventDefault();
    selectCategory(tag.dataset.category);
    window.scrollTo({ top: 0 });
  });
}

function init() {
  var filterInput = document.getElementById("filter-box");
  if (!filterInput) {
    return;
  }

  filterInput.addEventListener("input", function () {
    debouncedFilter();
    filterInput.parentElement.classList.add("jenkins-search--loading");
  });

  initCategoryFilter(filterInput);

  const pluginsTable = document.getElementById("plugins");
  pluginsTable?.addEventListener("change", (event) => {
    if (event.target.matches?.("input[type='checkbox']")) {
      updateInstallButtonState();
    }
  });

  handleFilter();

  setTimeout(function () {
    layoutUpdateCallback.call();
  }, 350);

  // Show update center error if element exists
  const updateCenterError = document.querySelector("#update-center-error");
  if (updateCenterError) {
    notificationBar.show(
      updateCenterError.content.textContent,
      notificationBar.ERROR,
    );
  }
}

document.addEventListener("DOMContentLoaded", init);

function updateInstallButtonState() {
  // Enable/disable the 'Install' button depending on if any plugins are checked
  const installButton = document.querySelector("#button-install");
  const installAfterRestartButton = document.querySelector(
    "#button-install-after-restart",
  );
  if (!installButton && !installAfterRestartButton) {
    return;
  }

  const disabled =
    document.querySelectorAll("#plugins input[type='checkbox']:checked")
      .length === 0;
  if (installButton) {
    installButton.disabled = disabled;
  }
  if (installAfterRestartButton) {
    installAfterRestartButton.disabled = disabled;
  }
}

export { applyFilter, init, updateInstallButtonState };
