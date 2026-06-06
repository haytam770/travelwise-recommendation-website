// Shared destination data used by search, recommendations, and planner.
const destinations = [
  {
    id: "marrakech",
    name: "Marrakech",
    country: "Morocco",
    category: "Culture",
    budget: "Low",
    rating: 4.6,
    season: "March to May",
    style: "Culture",
    image: "images/morocco-marrakech.jpg",
    description: "Historic markets, warm courtyards, gardens, and easy desert day trips."
  },
  {
    id: "paris",
    name: "Paris",
    country: "France",
    category: "City",
    budget: "High",
    rating: 4.8,
    season: "April to June",
    style: "City Break",
    image: "images/france-paris-night.jpg",
    description: "Landmarks, museums, river walks, cafes, and classic city views."
  },
  {
    id: "lisbon",
    name: "Lisbon",
    country: "Portugal",
    category: "City",
    budget: "Medium",
    rating: 4.7,
    season: "April to June",
    style: "City Break",
    image: "images/portugal-lisbon.jpg",
    description: "Colorful neighborhoods, ocean views, good food, and walkable streets."
  },
  {
    id: "kyoto",
    name: "Kyoto",
    country: "Japan",
    category: "Culture",
    budget: "Medium",
    rating: 4.9,
    season: "March to May",
    style: "Culture",
    image: "images/japan-kyoto.jpg",
    description: "Quiet temples, old streets, tea houses, and seasonal gardens."
  },
  {
    id: "bali",
    name: "Bali",
    country: "Indonesia",
    category: "Beach",
    budget: "Medium",
    rating: 4.8,
    season: "May to September",
    style: "Relaxation",
    image: "images/indonesia-bali.jpg",
    description: "Beaches, rice terraces, temples, and relaxed island stays."
  },
  {
    id: "rome",
    name: "Rome",
    country: "Italy",
    category: "Culture",
    budget: "Medium",
    rating: 4.8,
    season: "April to June",
    style: "Culture",
    image: "images/italy-rome.jpg",
    description: "Ancient ruins, piazzas, art, and food in a walkable historic city."
  },
  {
    id: "barcelona",
    name: "Barcelona",
    country: "Spain",
    category: "City",
    budget: "Medium",
    rating: 4.7,
    season: "May to June",
    style: "City Break",
    image: "images/spain-barcelona.jpg",
    description: "Architecture, beaches, markets, and lively neighborhoods by the sea."
  },
  {
    id: "istanbul",
    name: "Istanbul",
    country: "Turkey",
    category: "City",
    budget: "Low",
    rating: 4.7,
    season: "April to June",
    style: "City Break",
    image: "images/turkey-istanbul.jpg",
    description: "Historic landmarks, lively streets, ferries, and strong food culture."
  },
  {
    id: "giza",
    name: "Giza",
    country: "Egypt",
    category: "Culture",
    budget: "Medium",
    rating: 4.7,
    season: "October to April",
    style: "Culture",
    image: "images/egypt-giza.jpg",
    description: "Pyramids, ancient history, desert views, and easy access from Cairo."
  },
  {
    id: "santorini",
    name: "Santorini",
    country: "Greece",
    category: "Beach",
    budget: "High",
    rating: 4.8,
    season: "May to October",
    style: "Relaxation",
    image: "images/greece-santorini.jpg",
    description: "White villages, caldera views, sunsets, and relaxed coastal stays."
  },
  {
    id: "new-york",
    name: "New York",
    country: "USA",
    category: "City",
    budget: "High",
    rating: 4.8,
    season: "April to June",
    style: "City Break",
    image: "images/usa-new-york.jpg",
    description: "Skylines, museums, parks, theater, and food from every corner."
  },
  {
    id: "dubai",
    name: "Dubai",
    country: "UAE",
    category: "City",
    budget: "High",
    rating: 4.7,
    season: "November to March",
    style: "City Break",
    image: "images/uae-dubai.jpg",
    description: "Modern skyline, desert activities, shopping, beaches, and family attractions."
  }
];

const imageFallback = "images/france-paris-night.jpg";
const budgetLabels = {
  Low: "Low (< $800)",
  Medium: "Medium ($800-$1,800)",
  High: "High (> $1,800)"
};
let currentUser = null;
let currentSavedIds = [];

document.addEventListener("DOMContentLoaded", async () => {
  await loadSession();
  initNavigation();
  initAccountNav();
  initTheme();
  renderFeatured();
  initDestinationsPage();
  initRecommendationsPage();
  initPlannerPage();
  initAuthPage();
  initContactPage();
  initGlobalAccountPanel();
  addImageFallbacks();
});

function initNavigation() {
  const toggle = document.querySelector(".menu-toggle");
  const links = document.querySelector(".nav-links");
  if (!toggle || !links) return;

  toggle.addEventListener("click", () => {
    links.classList.toggle("open");
  });
}

function initTheme() {
  const button = document.querySelector(".theme-toggle");
  const savedTheme = localStorage.getItem("travelwiseTheme");
  if (savedTheme === "dark") document.body.classList.add("dark");
  updateThemeButton(button);

  if (!button) return;
  button.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    localStorage.setItem("travelwiseTheme", document.body.classList.contains("dark") ? "dark" : "light");
    updateThemeButton(button);
  });
}

function updateThemeButton(button) {
  if (button) button.textContent = document.body.classList.contains("dark") ? "Light Mode" : "Dark Mode";
}

function initAccountNav() {
  updateAccountNav();
}

function updateAccountNav() {
  const authLink = document.querySelector('.nav-links a[href="auth.html"]');
  const session = getSession();
  if (!authLink) return;

  if (!session) {
    authLink.textContent = "Sign In";
    return;
  }

  authLink.textContent = "Account";
}

async function apiRequest(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    credentials: "same-origin",
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Request failed.");
  return data;
}

async function loadSession() {
  try {
    const data = await apiRequest("/api/session");
    currentUser = data.user || null;
    currentSavedIds = currentUser ? currentUser.savedPlaces || [] : [];
  } catch (error) {
    currentUser = null;
    currentSavedIds = [];
  }
}

async function loadSavedPlaces() {
  if (!currentUser) {
    currentSavedIds = [];
    return currentSavedIds;
  }
  try {
    const data = await apiRequest("/api/saved-places");
    currentSavedIds = data.savedPlaces || [];
  } catch (error) {
    currentSavedIds = [];
  }
  return currentSavedIds;
}

function createDestinationCard(destination, includeSave = true) {
  return `
    <article class="destination-card">
      <div class="image-wrap"><img src="${destination.image}" alt="${destination.name}, ${destination.country}" loading="lazy"></div>
      <div class="card-body">
        <h3>${destination.name}</h3>
        <p class="meta">${destination.country} · ${destination.season}</p>
        <div class="tag-row">
          <span class="tag">${destination.category}</span>
          <span class="tag">${getBudgetLabel(destination.budget)}</span>
          <span class="tag">Rating ${destination.rating}</span>
        </div>
        <p>${destination.description}</p>
        ${includeSave ? `<button class="btn primary save-place" data-id="${destination.id}" type="button">Save Place</button>` : ""}
      </div>
    </article>
  `;
}

function getBudgetLabel(value) {
  return budgetLabels[value] || value;
}

function updateBudgetOptionLabels(select) {
  if (!select) return;
  select.querySelectorAll("option").forEach(option => {
    if (budgetLabels[option.value]) option.textContent = budgetLabels[option.value];
  });
}

function bindSaveButtons(afterSave) {
  document.querySelectorAll(".save-place").forEach(button => {
    button.addEventListener("click", async () => {
      const saved = await savePlace(button.dataset.id);
      if (!saved) return;
      if (afterSave) await afterSave();
      updateSaveButtonStates();
    });
  });
  updateSaveButtonStates();
}

function addImageFallbacks() {
  document.querySelectorAll("img").forEach(image => {
    const useFallback = () => {
      if (!image.src.includes(imageFallback)) {
        image.src = imageFallback;
      }
    };
    image.addEventListener("error", useFallback);
    if (image.complete && image.naturalWidth === 0) useFallback();
  });
}

function renderFeatured() {
  const grid = document.querySelector(".featured-destinations");
  if (!grid) return;

  grid.innerHTML = destinations.slice(0, 3).map(item => createDestinationCard(item)).join("");
  addImageFallbacks();
  bindSaveButtons();
}

function initDestinationsPage() {
  const results = document.querySelector("#destinationResults");
  if (!results) return;

  const search = document.querySelector("#searchInput");
  const category = document.querySelector("#categoryFilter");
  const budget = document.querySelector("#budgetFilter");
  const rating = document.querySelector("#ratingFilter");
  const noResults = document.querySelector("#noResults");
  updateBudgetOptionLabels(budget);

  function render() {
    const query = search.value.trim().toLowerCase();
    const filtered = destinations.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(query) || item.country.toLowerCase().includes(query);
      const matchesCategory = category.value === "all" || item.category === category.value;
      const matchesBudget = budget.value === "all" || item.budget === budget.value;
      const matchesRating = item.rating >= Number(rating.value);
      return matchesSearch && matchesCategory && matchesBudget && matchesRating;
    });

    results.innerHTML = filtered.map(item => createDestinationCard(item)).join("");
    noResults.classList.toggle("hidden", filtered.length > 0);
    addImageFallbacks();
    bindSaveButtons();
  }

  [search, category, budget, rating].forEach(input => input.addEventListener("input", render));
  render();
}

function initRecommendationsPage() {
  const form = document.querySelector("#quizForm");
  const results = document.querySelector("#recommendationResults");
  if (!form || !results) return;
  const categorySelect = form.querySelector('[name="category"]');
  const budgetSelect = form.querySelector('[name="budget"]');
  const styleSelect = form.querySelector('[name="style"]');

  function setOptions(select, values, formatter = value => value) {
    select.innerHTML = values.map(value => `<option value="${value}">${formatter(value)}</option>`).join("");
  }

  function updatePreferenceOptions() {
    const matches = destinations.filter(item => item.category === categorySelect.value);
    setOptions(budgetSelect, [...new Set(matches.map(item => item.budget))], getBudgetLabel);
    setOptions(styleSelect, [...new Set(matches.map(item => item.style))]);
  }

  categorySelect.addEventListener("change", updatePreferenceOptions);
  updatePreferenceOptions();

  form.addEventListener("submit", event => {
    event.preventDefault();
    const data = new FormData(form);
    const category = data.get("category");
    const budget = data.get("budget");
    const style = data.get("style");

    const exactMatches = destinations.filter(item =>
      item.category === category &&
      item.budget === budget &&
      item.style === style
    );

    if (exactMatches.length === 0) {
      results.innerHTML = `<p class="empty-state">No exact destination matches these preferences. Try changing your budget or travel style.</p>`;
      return;
    }

    results.innerHTML = exactMatches.map(item => createDestinationCard(item)).join("");
    addImageFallbacks();
    bindSaveButtons();
  });
}

function getSavedIds() {
  return currentUser ? currentSavedIds : [];
}

async function savePlace(id) {
  const session = getSession();
  if (!session) {
    showNotice("Please sign in to save destinations to your trip planner.", "error");
    return false;
  }
  if (!currentSavedIds.includes(id)) {
    try {
      const data = await apiRequest("/api/saved-places", {
        method: "POST",
        body: JSON.stringify({ id })
      });
      currentSavedIds = data.savedPlaces || [];
      showNotice("Destination saved to your trip planner.");
      refreshAccountPanels();
    } catch (error) {
      showNotice(error.message || "Could not save destination.", "error");
      return false;
    }
  }
  return true;
}

async function removePlace(id) {
  const session = getSession();
  if (!session) return;
  try {
    const data = await apiRequest(`/api/saved-places/${encodeURIComponent(id)}`, { method: "DELETE" });
    currentSavedIds = data.savedPlaces || [];
    refreshAccountPanels();
  } catch (error) {
    showNotice(error.message || "Could not remove destination.", "error");
  }
  updateSaveButtonStates();
}

function updateSaveButtonStates() {
  const saved = getSavedIds();
  document.querySelectorAll(".save-place").forEach(button => {
    const isSaved = saved.includes(button.dataset.id);
    button.textContent = isSaved ? "Saved" : "Save Place";
    button.classList.toggle("saved", isSaved);
    button.disabled = isSaved;
    button.setAttribute("aria-pressed", isSaved ? "true" : "false");
  });
}

function initPlannerPage() {
  const list = document.querySelector("#savedPlaces");
  const options = document.querySelector("#plannerOptions");
  const accountPanel = document.querySelector("#plannerAccountPanel");
  if (!list || !options) return;

  options.innerHTML = destinations.map(item => createDestinationCard(item)).join("");
  addImageFallbacks();
  renderAccountPanel(accountPanel);

  async function renderSaved() {
    const session = getSession();
    renderAccountPanel(accountPanel);
    if (!session) {
      list.innerHTML = `<p class="empty-state">Please sign in to view and save destinations for your trip planner.</p>`;
      updateSaveButtonStates();
      return;
    }

    const savedDestinations = getSavedIds()
      .map(id => destinations.find(item => item.id === id))
      .filter(Boolean);

    if (savedDestinations.length === 0) {
      list.innerHTML = `<p class="empty-state">No saved places yet. Add destinations from the list.</p>`;
      updateSaveButtonStates();
      return;
    }

    list.innerHTML = savedDestinations.map(item => `
      <article class="saved-place-card">
        <div class="saved-place-image"><img src="${item.image}" alt="${item.name}, ${item.country}" loading="lazy"></div>
        <div class="saved-place-body">
          <h3>${item.name}</h3>
          <p class="meta">${item.country} · ${item.season}</p>
          <p>${item.description}</p>
          <div class="tag-row">
            <span class="tag">${item.category}</span>
            <span class="tag">${getBudgetLabel(item.budget)}</span>
            <span class="tag">Rating ${item.rating}</span>
          </div>
          <button class="btn danger remove-place" data-id="${item.id}" type="button">Remove</button>
        </div>
      </article>
    `).join("");
    addImageFallbacks();
    updateSaveButtonStates();

    document.querySelectorAll(".remove-place").forEach(button => {
      button.addEventListener("click", async () => {
        const confirmed = await confirmAction("Are you sure you want to remove this trip?");
        if (!confirmed) return;
        await removePlace(button.dataset.id);
        await renderSaved();
      });
    });
  }

  bindSaveButtons(renderSaved);
  renderSaved();
}

function initAuthPage() {
  const signUp = document.querySelector("#signUpForm");
  const signIn = document.querySelector("#signInForm");
  renderAuthDashboard();

  if (signUp) {
    signUp.addEventListener("submit", async event => {
      event.preventDefault();
      const name = document.querySelector("#fullName").value.trim();
      const email = document.querySelector("#signUpEmail").value.trim().toLowerCase();
      const password = document.querySelector("#signUpPassword").value;
      const confirm = document.querySelector("#confirmPassword").value;
      const message = document.querySelector("#signUpMessage");

      if (name.length < 2) return showMessage(message, "Please enter your full name.", "error");
      if (!isValidSignupEmail(email)) return showMessage(message, "Use a Gmail address like haytam123@gmail.com. It must start with a letter, have at least 6 characters, and include at least one number before @gmail.com.", "error");
      if (!isValidPassword(password)) return showMessage(message, "Password must be 8+ characters and include @, a letter, and a number.", "error");
      if (password !== confirm) return showMessage(message, "Confirm password must match the password.", "error");

      try {
        const data = await apiRequest("/api/signup", {
          method: "POST",
          body: JSON.stringify({ fullName: name, email, password, confirmPassword: confirm })
        });
        signUp.reset();
        showMessage(message, data.message || "Account created successfully. You can now sign in and start saving destinations.", "success");
      } catch (error) {
        showMessage(message, error.message, "error");
      }
    });
  }

  if (signIn) {
    signIn.addEventListener("submit", async event => {
      event.preventDefault();
      const email = document.querySelector("#signInEmail").value.trim().toLowerCase();
      const password = document.querySelector("#signInPassword").value;
      const message = document.querySelector("#signInMessage");

      if (!isValidEmail(email)) return showMessage(message, "Please enter a valid email address.", "error");
      if (!password) return showMessage(message, "Please enter your password.", "error");

      try {
        const data = await apiRequest("/api/signin", {
          method: "POST",
          body: JSON.stringify({ email, password })
        });
        currentUser = data.user || null;
        currentSavedIds = currentUser ? currentUser.savedPlaces || [] : [];
        signIn.reset();
        updateAccountNav();
        renderAuthDashboard();
        showMessage(message, data.message || `Welcome back, ${currentUser.fullName}.`, "success");
      } catch (error) {
        showMessage(message, error.message, "error");
      }
    });
  }
}

function renderAuthDashboard() {
  const dashboard = document.querySelector("#accountDashboard");
  const forms = document.querySelector("#authForms");
  if (!dashboard || !forms) return;

  const session = getSession();
  if (!session) {
    dashboard.classList.add("hidden");
    forms.classList.remove("hidden");
    return;
  }

  forms.classList.add("hidden");
  dashboard.classList.remove("hidden");
  dashboard.innerHTML = `
    <article class="account-dashboard-card">
      <p class="eyebrow">Your account</p>
      <h2>Welcome back, ${session.fullName}</h2>
      <div class="account-stat-grid">
        <div>
          <span>Email address</span>
          <strong>${session.email}</strong>
        </div>
        <div>
          <span>Saved destinations</span>
          <strong>${getSavedIds().length}</strong>
        </div>
      </div>
      <div class="account-actions">
        <a class="btn primary" href="planner.html">Go to Trip Planner</a>
        <button class="btn secondary account-logout" type="button">Logout</button>
      </div>
    </article>
  `;
  dashboard.querySelector(".account-logout").addEventListener("click", handleLogout);
}

function renderAccountPanel(panel) {
  if (!panel) return;
  const session = getSession();
  if (!session) {
    panel.innerHTML = `
      <p class="eyebrow">Account</p>
      <h2>Sign in to save trips</h2>
      <p class="meta">Saved destinations are connected to your account.</p>
      <a class="btn primary" href="auth.html">Sign In</a>
    `;
    return;
  }

  panel.innerHTML = `
    <p class="eyebrow">Account</p>
    <h2>${session.fullName}</h2>
    <p class="meta">${session.email}</p>
    <div class="account-panel-count">
      <span>Saved places</span>
      <strong>${getSavedIds().length}</strong>
    </div>
    <button class="btn secondary account-logout" type="button">Logout</button>
  `;
  panel.querySelector(".account-logout").addEventListener("click", handleLogout);
}

function initGlobalAccountPanel() {
  if (!currentUser) return;
  if (document.querySelector("#plannerAccountPanel") || document.querySelector("#accountDashboard")) return;

  const main = document.querySelector("main");
  const anchor = document.querySelector(".page-title") || document.querySelector(".contact-hero") || document.querySelector(".hero");
  if (!main || !anchor) return;

  const wrapper = document.createElement("section");
  wrapper.className = "container global-account-panel-wrap";
  wrapper.innerHTML = `<aside class="account-panel global-account-panel"></aside>`;
  renderAccountPanel(wrapper.querySelector(".global-account-panel"));
  anchor.insertAdjacentElement("afterend", wrapper);
}

function refreshAccountPanels() {
  document.querySelectorAll(".global-account-panel").forEach(panel => renderAccountPanel(panel));
  const plannerPanel = document.querySelector("#plannerAccountPanel");
  if (plannerPanel) renderAccountPanel(plannerPanel);
  renderAuthDashboard();
}

async function handleLogout() {
  const confirmed = await confirmAction("Are you sure you want to log out?");
  if (!confirmed) return;
  try {
    await apiRequest("/api/logout", { method: "POST" });
  } catch (error) {
    showNotice(error.message || "Could not sign out.", "error");
  }
  currentUser = null;
  currentSavedIds = [];
  updateAccountNav();
  document.querySelectorAll(".global-account-panel-wrap").forEach(panel => panel.remove());
  renderAuthDashboard();
  const fullName = document.querySelector("#fullName");
const signUpEmail = document.querySelector("#signUpEmail");
const signUpPassword = document.querySelector("#signUpPassword");
const confirmPassword = document.querySelector("#confirmPassword");
const signUpMessage = document.querySelector("#signUpMessage");

if (fullName) fullName.value = "";
if (signUpEmail) signUpEmail.value = "";
if (signUpPassword) signUpPassword.value = "";
if (confirmPassword) confirmPassword.value = "";

if (signUpMessage) {
  signUpMessage.textContent = "";
  signUpMessage.className = "";
}
  const plannerPanel = document.querySelector("#plannerAccountPanel");
  if (plannerPanel) renderAccountPanel(plannerPanel);
  const savedPlaces = document.querySelector("#savedPlaces");
  if (savedPlaces) savedPlaces.innerHTML = `<p class="empty-state">Please sign in to view and save destinations for your trip planner.</p>`;
  updateSaveButtonStates();
  showNotice("You have signed out.");
}

function confirmAction(message) {
  return new Promise(resolve => {
    const overlay = document.createElement("div");
    overlay.className = "confirm-overlay";
    overlay.innerHTML = `
      <div class="confirm-dialog" role="dialog" aria-modal="true">
        <p>${message}</p>
        <div class="confirm-actions">
          <button class="btn secondary confirm-cancel" type="button">Cancel</button>
          <button class="btn danger confirm-ok" type="button">Confirm</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
    overlay.querySelector(".confirm-cancel").addEventListener("click", () => {
      overlay.remove();
      resolve(false);
    });
    overlay.querySelector(".confirm-ok").addEventListener("click", () => {
      overlay.remove();
      resolve(true);
    });
  });
}

function getSession() {
  return currentUser;
}

function getFirstName(name) {
  return name.trim().split(/\s+/)[0] || "Account";
}

function showNotice(text, type = "success") {
  let notice = document.querySelector(".site-notice");
  if (!notice) {
    notice = document.createElement("div");
    notice.className = "site-notice";
    document.body.appendChild(notice);
  }
  notice.textContent = text;
  notice.className = `site-notice ${type}`;
  clearTimeout(showNotice.timer);
  showNotice.timer = setTimeout(() => {
    notice.remove();
  }, 3200);
}

function initContactPage() {
  const form = document.querySelector("#contactForm");
  if (!form) return;

  form.addEventListener("submit", event => {
    event.preventDefault();
    const name = document.querySelector("#contactName").value.trim();
    const email = document.querySelector("#contactEmail").value.trim();
    const messageText = document.querySelector("#contactMessage").value.trim();
    const message = document.querySelector("#contactStatus");

    if (name.length < 2) return showMessage(message, "Please enter your name.", "error");
    if (!isValidEmail(email)) return showMessage(message, "Please enter a valid email.", "error");
    if (messageText.length < 10) return showMessage(message, "Message should be at least 10 characters.", "error");

    form.reset();
    showMessage(message, "Message sent successfully.", "success");
  });
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidSignupEmail(email) {
  const match = email.match(/^([a-z][a-z0-9]{5,})@gmail\.com$/i);
  if (!match) return false;

  const localPart = match[1].toLowerCase();

  return /[a-z]/.test(localPart) && /\d/.test(localPart);
}

function isValidPassword(password) {
  return password.length >= 8 && password.includes("@") && /[A-Za-z]/.test(password) && /\d/.test(password);
}

function showMessage(element, text, type) {
  element.textContent = text;
  element.className = `message ${type}`;
}
