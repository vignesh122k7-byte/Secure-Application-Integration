const configuredApiBaseUrl =
  document.querySelector('meta[name="api-base-url"]')?.content || "http://localhost:3000";
const isLiveServer = ["5500", "5501"].includes(window.location.port);
const isLocalApiOrigin =
  ["localhost", "127.0.0.1"].includes(window.location.hostname) &&
  window.location.port &&
  !isLiveServer;
const API_BASE_URL = (
  isLocalApiOrigin ? window.location.origin : configuredApiBaseUrl
).replace(/\/+$/, "");
const PAGE_SIZE = 6;

const listElement = document.querySelector("#internship-list");
const searchInput = document.querySelector("#search-input");
const typeFilter = document.querySelector("#type-filter");
const locationFilter = document.querySelector("#location-filter");
const resultsCount = document.querySelector("#results-count");
const pagination = document.querySelector("#pagination");
const previousPage = document.querySelector("#previous-page");
const nextPage = document.querySelector("#next-page");
const pageIndicator = document.querySelector("#page-indicator");
const dialog = document.querySelector("#application-dialog");
const applicationForm = document.querySelector("#application-form");
const formMessage = document.querySelector("#form-message");
const submitButton = document.querySelector("#submit-application");
const graduationYearInput = applicationForm.elements.graduationYear;
const currentYear = new Date().getFullYear();
let currentPage = 1;
let totalPages = 1;
let searchTimer;

graduationYearInput.min = String(currentYear - 10);
graduationYearInput.max = String(currentYear + 8);

function makeElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function showLoading() {
  listElement.replaceChildren();
  listElement.setAttribute("aria-busy", "true");
  const state = makeElement("div", "loading-state");
  const loader = makeElement("span", "loader");
  loader.setAttribute("aria-hidden", "true");
  state.append(loader, makeElement("p", "", "Finding opportunities for you..."));
  listElement.append(state);
}

function showError() {
  listElement.replaceChildren();
  listElement.setAttribute("aria-busy", "false");
  const state = makeElement("div", "error-state");
  state.append(
    makeElement("strong", "", "We couldn't load the opportunities."),
    makeElement("p", "", "Check your connection and try again.")
  );
  const retry = makeElement("button", "retry-button", "Try again");
  retry.type = "button";
  retry.addEventListener("click", loadInternships);
  state.append(retry);
  listElement.append(state);
  resultsCount.textContent = "";
  pagination.hidden = true;
}

function showEmpty() {
  const state = makeElement("div", "empty-state");
  state.append(
    makeElement("span", "empty-symbol", "✳"),
    makeElement("strong", "", "No opportunities found"),
    makeElement("p", "", "Try changing your search or filters.")
  );
  listElement.replaceChildren(state);
  listElement.setAttribute("aria-busy", "false");
  pagination.hidden = true;
}

function fillFilterOptions(select, values, placeholder) {
  const selected = select.value;
  const optionElements = [new Option(placeholder, "")];
  [...new Set(values.filter(Boolean))]
    .sort((a, b) => a.localeCompare(b))
    .forEach((value) => optionElements.push(new Option(value, value)));
  select.replaceChildren(...optionElements);
  if (values.includes(selected)) select.value = selected;
}

function createInternshipCard(internship) {
  const card = makeElement("article", "internship-card");
  const top = makeElement("div", "card-top");
  const mark = makeElement("span", "company-mark", (internship.company || "?").trim().charAt(0).toUpperCase());
  mark.setAttribute("aria-hidden", "true");
  top.append(mark, makeElement("span", "type-tag", internship.type));
  const title = makeElement("h3", "", internship.title);
  const company = makeElement("p", "company-name", internship.company);
  const location = makeElement("div", "card-meta");
  location.append(makeElement("span", "location-pin", "⌖"), document.createTextNode(internship.location));
  const description = makeElement("p", "card-description", internship.description);
  const skills = makeElement("ul", "skill-list");
  (Array.isArray(internship.skills) ? internship.skills : []).forEach((skill) => {
    skills.append(makeElement("li", "", skill));
  });
  const apply = makeElement("button", "apply-button");
  apply.type = "button";
  apply.append(document.createTextNode("Apply now"), makeElement("span", "", "↗"));
  apply.setAttribute("aria-label", `Apply for ${internship.title} at ${internship.company}`);
  apply.addEventListener("click", () => openApplication(internship));
  card.append(top, title, company, location, description, skills, apply);
  return card;
}

function updatePagination(meta) {
  currentPage = meta.page;
  totalPages = Math.max(1, meta.totalPages);
  pagination.hidden = meta.totalPages <= 1;
  pageIndicator.textContent = `Page ${meta.page} of ${Math.max(1, meta.totalPages)}`;
  previousPage.disabled = meta.page <= 1;
  nextPage.disabled = meta.page >= meta.totalPages;
}

async function loadInternships() {
  showLoading();
  const params = new URLSearchParams({ page: String(currentPage), limit: String(PAGE_SIZE) });
  if (searchInput.value.trim()) params.set("search", searchInput.value.trim());
  if (typeFilter.value) params.set("type", typeFilter.value);
  if (locationFilter.value) params.set("location", locationFilter.value);

  try {
    const response = await fetch(`${API_BASE_URL}/api/internships?${params.toString()}`);
    if (!response.ok) throw new Error("Internships request failed.");
    const result = await response.json();
    const internships = result.data;
    if (!Array.isArray(internships) || !result.meta) throw new Error("Unexpected API response.");

    fillFilterOptions(typeFilter, result.meta.filters?.types || internships.map((item) => item.type), "All types");
    fillFilterOptions(locationFilter, result.meta.filters?.locations || internships.map((item) => item.location), "All locations");
    listElement.setAttribute("aria-busy", "false");
    if (internships.length === 0) {
      showEmpty();
      resultsCount.textContent = `0 opportunities`;
      return;
    }
    listElement.replaceChildren(...internships.map(createInternshipCard));
    resultsCount.textContent = `${result.meta.total} ${result.meta.total === 1 ? "opportunity" : "opportunities"}`;
    updatePagination(result.meta);
  } catch {
    showError();
  }
}

function openApplication(internship) {
  applicationForm.reset();
  applicationForm.dataset.internshipId = String(internship.id);
  document.querySelector("#selected-role").textContent = `${internship.title} · ${internship.company}`;
  formMessage.textContent = "";
  formMessage.className = "form-message";
  submitButton.disabled = false;
  submitButton.innerHTML = 'Send application <span aria-hidden="true">↗</span>';
  dialog.showModal();
  applicationForm.elements.fullName.focus();
}

function validateForm(data) {
  const errors = [];
  const phoneDigits = data.phone.replace(/\D/g, "");
  if (data.fullName.length < 2 || data.fullName.length > 100) errors.push("Enter your name (2 to 100 characters).");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email) || data.email.length > 254) errors.push("Enter a valid email address.");
  if (data.phone.length > 25 || !/^\+?[0-9][0-9\s().-]*$/.test(data.phone) || phoneDigits.length < 7 || phoneDigits.length > 15) errors.push("Enter a valid phone number with 7 to 15 digits.");
  if (!data.collegeName || data.collegeName.length > 150) errors.push("Enter your college name (up to 150 characters).");
  if (!data.department || data.department.length > 100) errors.push("Enter your department (up to 100 characters).");
  if (!Number.isInteger(Number(data.graduationYear)) || Number(data.graduationYear) < currentYear - 10 || Number(data.graduationYear) > currentYear + 8) errors.push(`Enter a graduation year between ${currentYear - 10} and ${currentYear + 8}.`);
  if (!data.coverLetter || data.coverLetter.length > 2000) errors.push("Add a cover letter (up to 2,000 characters).");
  return errors;
}

applicationForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;
  const formData = new FormData(applicationForm);
  const data = Object.fromEntries([...formData.entries()].map(([key, value]) => [key, String(value).trim()]));
  const errors = validateForm(data);
  if (errors.length) {
    formMessage.textContent = errors[0];
    formMessage.className = "form-message";
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Sending...";
  formMessage.textContent = "";
  try {
    const response = await fetch(`${API_BASE_URL}/api/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, internshipId: Number(applicationForm.dataset.internshipId) })
    });
    const result = await response.json();
    if (!response.ok) {
      const firstFieldError = result.fields && Object.values(result.fields)[0];
      throw new Error(firstFieldError || result.error || "Your application could not be sent.");
    }
    formMessage.textContent = `Application sent! Your reference number is ${result.data.id}.`;
    formMessage.className = "form-message success";
    submitButton.textContent = "Application received ✓";
  } catch (error) {
    formMessage.textContent = error instanceof TypeError
      ? "We couldn't reach the application service. Please try again."
      : error.message;
    formMessage.className = "form-message";
    submitButton.disabled = false;
    submitButton.innerHTML = 'Try again <span aria-hidden="true">↗</span>';
  }
});

document.querySelector("#close-dialog").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
document.querySelector("#filter-form").addEventListener("submit", (event) => event.preventDefault());
document.querySelector("#reset-filters").addEventListener("click", () => {
  searchInput.value = "";
  typeFilter.value = "";
  locationFilter.value = "";
  currentPage = 1;
  loadInternships();
});
searchInput.addEventListener("input", () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => {
    currentPage = 1;
    loadInternships();
  }, 250);
});
typeFilter.addEventListener("change", () => {
  currentPage = 1;
  loadInternships();
});
locationFilter.addEventListener("change", () => {
  currentPage = 1;
  loadInternships();
});
previousPage.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage -= 1;
    loadInternships();
  }
});
nextPage.addEventListener("click", () => {
  if (currentPage < totalPages) {
    currentPage += 1;
    loadInternships();
  }
});

loadInternships();
