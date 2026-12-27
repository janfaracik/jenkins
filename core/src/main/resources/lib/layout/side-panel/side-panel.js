(function () {
  const sidebar = document.querySelector("#side-panel");
  if (sidebar.querySelector(".pane, .pane-frame, .jenkins-card")) {
    return;
  }

  sidebar.classList.add("app-page-body__sidebar--collapsible");

  try {
    sidebar.classList.toggle(
      "app-page-body__sidebar--collapsed",
      window.localStorage.getItem("jenkins-side-panel-collapsed") === "true",
    );

    const width = parseInt(
      window.localStorage.getItem("jenkins-side-panel-width"),
      10,
    );
    if (width > 0) {
      sidebar.style.setProperty("--app-side-panel-width", `${width}px`);
    }
  } catch (e) {
    console.warn("Unable to restore the side panel state", e);
  }
})();
