(function () {
  "use strict";
  const SELECTORS = ["#team-slot-1", "#team-slot-2", "#team-slot-3", "#synergy-anchor", "#synergy-required-first", "#synergy-required-second"];
  const controls = new Map();

  function normalize(value) {
    return String(value || "").normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLocaleLowerCase("pt-BR").trim();
  }

  function selectedIds(except) {
    return SELECTORS.filter((selector) => selector.startsWith("#team-slot-") && selector !== except)
      .map((selector) => document.querySelector(selector)?.value).filter(Boolean);
  }

  function close(control) {
    control.list.hidden = true;
    control.input.setAttribute("aria-expanded", "false");
  }

  function sync(control) {
    const selected = control.select.selectedOptions[0];
    control.input.value = selected && selected.value ? selected.textContent : "";
    control.input.placeholder = control.select.disabled ? "Marque personagens como obtidos" : control.placeholder;
    control.input.disabled = control.select.disabled;
    close(control);
  }

  function renderOptions(control) {
    const term = normalize(control.input.value);
    const excluded = control.select.matches(".team-select") ? selectedIds(control.selector) : [];
    const rank = (label) => {
      const name = normalize(label);
      if (!term) return 0;
      if (name === term) return 0;
      if (name.startsWith(term)) return 1;
      const tokens = name.split(/[^a-z0-9]+/).filter(Boolean);
      if (tokens.some((token) => token.startsWith(term))) return 2;
      return 99;
    };
    const options = [...control.select.options]
      .filter((option) => option.value && !excluded.includes(option.value) && rank(option.textContent) < 99)
      .sort((a, b) => rank(a.textContent) - rank(b.textContent) ||
        normalize(a.textContent).localeCompare(normalize(b.textContent), "pt-BR"));
    control.list.innerHTML = options.length
      ? options.slice(0, 30).map((option) =>
        '<button class="character-search-option" type="button" role="option" data-character-id="' +
        option.value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;") + '">' +
        option.textContent.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") + '</button>'
      ).join("")
      : '<div class="character-search-empty">Nenhum personagem encontrado na sua coleção.</div>';
    control.list.hidden = false;
    control.input.setAttribute("aria-expanded", "true");
  }

  function attach(selector) {
    const select = document.querySelector(selector);
    if (!select || controls.has(selector)) return;
    const wrapper = document.createElement("div");
    wrapper.className = "character-search-control";
    const input = document.createElement("input");
    input.className = "field";
    input.type = "search";
    input.autocomplete = "off";
    input.spellcheck = false;
    input.required = select.required;
    select.required = false;
    input.placeholder = "Digite para buscar um personagem…";
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("aria-label", select.labels?.[0]?.textContent || "Buscar personagem");
    const list = document.createElement("div");
    list.className = "character-search-options";
    list.setAttribute("role", "listbox");
    list.hidden = true;
    select.parentNode.insertBefore(wrapper, select);
    wrapper.append(input, list, select);
    select.classList.add("team-select-native");
    const control = { selector, select, input, list, placeholder: input.placeholder };
    controls.set(selector, control);

    input.addEventListener("focus", () => renderOptions(control));
    input.addEventListener("input", () => renderOptions(control));
    input.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { close(control); input.blur(); }
      if (event.key === "Enter") {
        const first = list.querySelector("[data-character-id]");
        if (first) { event.preventDefault(); choose(control, first.dataset.characterId); }
      }
      if (event.key === "ArrowDown" && !list.hidden) {
        event.preventDefault();
        list.querySelector("[data-character-id]")?.focus();
      }
    });
    list.addEventListener("click", (event) => {
      const option = event.target.closest("[data-character-id]");
      if (option) choose(control, option.dataset.characterId);
    });
    list.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { close(control); input.focus(); }
      if (event.key === "ArrowDown") { event.preventDefault(); event.target.nextElementSibling?.focus(); }
      if (event.key === "ArrowUp") { event.preventDefault(); const previous = event.target.previousElementSibling; if (previous) previous.focus(); else input.focus(); }
    });
    select.addEventListener("change", () => sync(control));
    document.addEventListener("pointerdown", (event) => {
      if (!wrapper.contains(event.target)) close(control);
    });
    new MutationObserver(() => {
      const current = select.selectedOptions[0];
      if (current?.value && ![...select.options].some((option) => option.value === current.value)) select.value = "";
      sync(control);
    }).observe(select, { childList: true });
    sync(control);
  }

  function choose(control, id) {
    if (![...control.select.options].some((option) => option.value === id)) return;
    if (control.select.matches(".team-select") && selectedIds(control.selector).includes(id)) return;
    control.select.value = id;
    control.select.dispatchEvent(new Event("change", { bubbles: true }));
    sync(control);
    if (control.select.matches(".team-select")) {
      controls.forEach((item) => { if (item.select.matches(".team-select") && item !== control) {
        if (item.input === document.activeElement) renderOptions(item);
      }});
    }
  }

  function initialize() { SELECTORS.forEach(attach); }
  window.addEventListener("arenaHub:data-ready", initialize);
  document.addEventListener("DOMContentLoaded", initialize);
  initialize();
})();