const joiningTabButtons = Array.from(document.querySelectorAll("[data-joining-language]"));
const joiningPanels = Array.from(document.querySelectorAll(".joining-language-panel"));
const joiningSubtitle = document.querySelector(".joining-subtitle");
const joiningHeadingTitle = document.querySelector(".joining-heading-title");
joiningTabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const language = button.dataset.joiningLanguage;
    document.documentElement.lang = language;
    joiningTabButtons.forEach((tab) => {
      const active = tab.dataset.joiningLanguage === language;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    joiningPanels.forEach((panel) => {
      const active = panel.id === `joining-${language}`;
      panel.classList.toggle("is-active", active);
      panel.hidden = !active;
    });
    const key = `text${language.charAt(0).toUpperCase() + language.slice(1)}`;
    if (joiningSubtitle) joiningSubtitle.textContent = joiningSubtitle.dataset[key];
    if (joiningHeadingTitle) joiningHeadingTitle.textContent = joiningHeadingTitle.dataset[key];
  });
});
