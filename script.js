"use strict";

// Диагностика подключения и количества подготовленных компонентов.
const preparedComponents = document.querySelectorAll("[data-js], [data-menu-toggle], [data-tabs], [data-accordion], [data-slider], [data-form], [data-cookie-notice]");
const status = document.querySelector("[data-js-status]");
console.log(`Подготовлено интерактивных элементов: ${preparedComponents.length}`);
if (status) {
  status.textContent = `JavaScript подключен, найдено элементов: ${preparedComponents.length}`;
  status.classList.add("status--ready");
}

// 1. Мобильное меню.
function initMenu() {
  const button = document.querySelector("[data-menu-toggle]");
  const menu = document.querySelector("[data-menu]");
  if (!button || !menu) return;

  const closeMenu = () => {
    menu.classList.remove("is-open");
    document.body.classList.remove("menu-open");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Открыть меню");
  };

  button.addEventListener("click", () => {
    const isOpen = button.getAttribute("aria-expanded") !== "true";
    menu.classList.toggle("is-open", isOpen);
    document.body.classList.toggle("menu-open", isOpen);
    button.setAttribute("aria-expanded", String(isOpen));
    button.setAttribute("aria-label", isOpen ? "Закрыть меню" : "Открыть меню");
  });
  menu.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  window.addEventListener("resize", () => { if (window.innerWidth > 760) closeMenu(); });
}

// 2. Табы-фильтры каталога: все книги, классика, книги по настроению.
function initTabs() {
  const tabs = document.querySelectorAll("[data-tab]");
  const cards = document.querySelectorAll("[data-category]");
  if (!tabs.length || !cards.length) return;

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const category = tab.dataset.tab;
      tabs.forEach((item) => {
        const active = item === tab;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      cards.forEach((card) => {
        card.hidden = category !== "all" && card.dataset.category !== category;
      });
      document.dispatchEvent(new CustomEvent("catalog:filtered"));
    });
  });
}

// 3. Аккордеон FAQ: одновременно открыт максимум один ответ.
function initAccordion() {
  document.querySelectorAll("[data-js='accordion']").forEach((accordion) => {
    const buttons = accordion.querySelectorAll(".faq-question");
    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const answer = document.getElementById(button.getAttribute("aria-controls"));
        const item = button.closest(".faq-item");
        const willOpen = button.getAttribute("aria-expanded") !== "true";
        buttons.forEach((other) => {
          const otherAnswer = document.getElementById(other.getAttribute("aria-controls"));
          other.setAttribute("aria-expanded", "false");
          if (otherAnswer) otherAnswer.hidden = true;
          other.closest(".faq-item")?.classList.remove("is-open");
        });
        if (willOpen && answer) {
          button.setAttribute("aria-expanded", "true");
          answer.hidden = false;
          item?.classList.add("is-open");
        }
      });
    });
  });
}

// 4. Слайдер каталога. На широком экране видно четыре карточки, на планшете две, на телефоне одну.
function initSlider() {
  document.querySelectorAll("[data-slider]").forEach((slider) => {
    const track = slider.querySelector(".book-slider__track");
    const slides = Array.from(slider.querySelectorAll("[data-slide]"));
    const prev = slider.querySelector("[data-slider-prev]");
    const next = slider.querySelector("[data-slider-next]");
    const counter = slider.querySelector("[data-slider-counter]");
    if (!track || !slides.length || !prev || !next || !counter) return;
    let index = 0;

    const visibleSlides = () => window.innerWidth <= 760 ? 1 : window.innerWidth <= 900 ? 2 : 4;
    const activeSlides = () => slides.filter((slide) => !slide.hidden);
    const update = () => {
      const visible = activeSlides();
      const count = visible.length;
      const perView = Math.min(visibleSlides(), Math.max(count, 1));
      index = Math.max(0, Math.min(index, Math.max(0, count - perView)));
      const first = visible[0];
      if (first) {
        const step = first.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap || 0);
        track.style.transform = `translateX(${-index * step}px)`;
      }
      counter.textContent = count ? `${index + 1}–${Math.min(index + perView, count)} / ${count}` : "0 / 0";
      prev.disabled = index === 0;
      next.disabled = index >= count - perView;
      prev.style.opacity = prev.disabled ? ".4" : "1";
      next.style.opacity = next.disabled ? ".4" : "1";
    };
    prev.addEventListener("click", () => { index = Math.max(0, index - 1); update(); });
    next.addEventListener("click", () => { index += 1; update(); });
    window.addEventListener("resize", update);
    document.addEventListener("catalog:filtered", () => { index = 0; update(); });
    update();
  });
}

// 5. Модальное окно с подробностями выбранной книги.
function initModal() {
  const modal = document.querySelector("[role='dialog'][aria-modal='true']");
  if (!modal) return;
  const title = modal.querySelector("#book-modal-title");
  const description = modal.querySelector("#book-modal-description");
  const closeButtons = modal.querySelectorAll("[data-modal-close]");
  const bookDetails = {
    "fathers-sons": ["Отцы и дети", "Роман Ивана Тургенева о конфликте поколений, поиске собственных убеждений и столкновении старого и нового мировоззрения."],
    "pride-prejudice": ["Гордость и предубеждение", "Роман Джейн Остин о первых впечатлениях, социальных ожиданиях, самоиронии и непростом пути к взаимопониманию."],
    "little-prince": ["Маленький принц", "Философская сказка Антуана де Сент-Экзюпери о дружбе, ответственности, внимании к близким и способности видеть главное."],
    "white-nights": ["Белые ночи", "Повесть Фёдора Достоевского о мечтателе, случайной встрече, надежде и коротком, но важном чувстве." ]
  };
  let lastFocused = null;
  const close = () => {
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    lastFocused?.focus();
  };
  document.querySelectorAll("[data-book-open]").forEach((button) => {
    button.addEventListener("click", () => {
      const details = bookDetails[button.dataset.bookOpen];
      if (!details) return;
      lastFocused = button;
      title.textContent = details[0];
      description.textContent = details[1];
      modal.hidden = false;
      document.body.classList.add("modal-open");
      modal.querySelector("[data-modal-close]")?.focus();
    });
  });
  closeButtons.forEach((button) => button.addEventListener("click", close));
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !modal.hidden) close(); });
}

// 6. Валидация формы обратной связи. Серверной отправки в учебной работе нет.
function initForm() {
  const form = document.querySelector("[data-form]");
  const message = document.querySelector("[data-form-message]");
  if (!form || !message) return;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const agreement = form.elements.agreement.checked;
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    message.classList.remove("is-error", "is-success");
    if (!name || !email || !agreement) {
      message.textContent = "Заполните имя и email, затем подтвердите согласие.";
      message.classList.add("is-error");
      return;
    }
    if (!validEmail) {
      message.textContent = "Проверьте адрес электронной почты.";
      message.classList.add("is-error");
      return;
    }
    message.textContent = `${name}, форма заполнена корректно. В учебной версии данные не отправляются.`;
    message.classList.add("is-success");
    form.reset();
  });
}

// 7. Cookie-уведомление. Скрывается после нажатия «Понятно».
function initCookieNotice() {
  const notice = document.querySelector("[data-cookie-notice]");
  const accept = document.querySelector("[data-cookie-accept]");
  if (!notice || !accept) return;
  // В рамках учебной работы состояние хранится только до перезагрузки страницы.
  notice.hidden = false;
  accept.addEventListener("click", () => { notice.hidden = true; });
}

initMenu();
initTabs();
initAccordion();
initSlider();
initModal();
initForm();
initCookieNotice();
