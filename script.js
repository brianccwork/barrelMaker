const STORAGE_KEY = "barrelTrackerBarrels";

document.addEventListener("DOMContentLoaded", () => {
  const page = document.body.dataset.page;

  if (page === "dashboard") {
    loadDashboard();
  }

  if (page === "maker") {
    loadBarrelMaker();
  }
});

function getBarrels() {
  const savedBarrels = localStorage.getItem(STORAGE_KEY);

  if (!savedBarrels) {
    return [];
  }

  try {
    return JSON.parse(savedBarrels);
  } catch {
    return [];
  }
}

function saveBarrels(barrels) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(barrels));
}

function createBarrelId() {
  if (
    window.crypto &&
    typeof window.crypto.randomUUID === "function"
  ) {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function loadDashboard() {
  const barrelList = document.getElementById("barrelList");
  const emptyState = document.getElementById("emptyState");

  renderBarrels();

  barrelList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) {
      return;
    }

    const card = event.target.closest("[data-barrel-id]");

    if (!card) {
      return;
    }

    const barrelId = card.dataset.barrelId;
    const action = button.dataset.action;

    const barrels = getBarrels();
    const barrel = barrels.find((item) => item.id === barrelId);

    if (!barrel) {
      return;
    }

    if (action === "increase") {
      barrel.quantity += 1;
    }

    if (action === "decrease") {
      barrel.quantity = Math.max(0, barrel.quantity - 1);
    }

    saveBarrels(barrels);
    renderBarrels();
  });

  function renderBarrels() {
    const barrels = getBarrels();

    barrelList.innerHTML = "";

    if (barrels.length === 0) {
      emptyState.classList.remove("d-none");
      return;
    }

    emptyState.classList.add("d-none");

    barrels.forEach((barrel) => {
      const column = document.createElement("div");
      column.className = "col-12";

      column.innerHTML = `
        <div class="card barrel-card border-0 shadow-sm" data-barrel-id="${barrel.id}">
          <div class="card-body">
            <div class="d-flex justify-content-between align-items-start gap-3">
              <div>
                <h2 class="h5 mb-1">${escapeHTML(barrel.name)}</h2>
                <p class="barrel-description mb-3">
                  ${barrel.description ? escapeHTML(barrel.description) : "No notes added yet."}
                </p>
              </div>

              <a 
                href="barrelMaker.html?id=${encodeURIComponent(barrel.id)}" 
                class="three-dot-link"
                aria-label="Edit barrel"
              >
                ⋯
              </a>
            </div>

            <div class="d-flex align-items-center justify-content-between">
              <span class="text-muted">Quantity</span>

              <div class="d-flex align-items-center gap-2">
                <button class="btn btn-outline-secondary icon-button" data-action="decrease">
                  −
                </button>

                <span class="quantity-display">${barrel.quantity}</span>

                <button class="btn btn-outline-secondary icon-button" data-action="increase">
                  +
                </button>
              </div>
            </div>
          </div>
        </div>
      `;

      barrelList.appendChild(column);
    });
  }
}

function loadBarrelMaker() {
  const form = document.getElementById("barrelForm");
  const makerTitle = document.getElementById("makerTitle");
  const submitButton = document.getElementById("submitButton");
  const deleteButton = document.getElementById("deleteButton");

  const nameInput = document.getElementById("barrelName");
  const descriptionInput = document.getElementById("barrelDescription");
  const quantityInput = document.getElementById("barrelQuantity");

  const params = new URLSearchParams(window.location.search);
  const barrelId = params.get("id");

  const barrels = getBarrels();
  const existingBarrel = barrels.find((barrel) => barrel.id === barrelId);

  if (existingBarrel) {
    makerTitle.textContent = "Edit Barrel";
    submitButton.textContent = "Save Changes";
    deleteButton.classList.remove("d-none");

    nameInput.value = existingBarrel.name;
    descriptionInput.value = existingBarrel.description;
    quantityInput.value = existingBarrel.quantity;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const name = nameInput.value.trim();
    const description = descriptionInput.value.trim();
    const quantity = Math.max(0, Number(quantityInput.value) || 0);

    if (!name) {
      return;
    }

    const latestBarrels = getBarrels();

    if (existingBarrel) {
      const updatedBarrels = latestBarrels.map((barrel) => {
        if (barrel.id === existingBarrel.id) {
          return {
            ...barrel,
            name,
            description,
            quantity,
          };
        }

        return barrel;
      });

      saveBarrels(updatedBarrels);
    } else {
      const newBarrel = {
        id: createBarrelId(),
        name,
        description,
        quantity,
      };

      latestBarrels.push(newBarrel);
      saveBarrels(latestBarrels);
    }

    window.location.href = "index.html";
  });

  const deleteModal = document.getElementById("deleteModal");
  const confirmDeleteButton = document.getElementById("confirmDeleteButton");
  const cancelDeleteButton = document.getElementById("cancelDeleteButton");

  if (deleteModal && confirmDeleteButton && cancelDeleteButton) {
    deleteButton.addEventListener("click", () => {
      if (!existingBarrel) {
        return;
      }

      deleteModal.classList.remove("d-none");
    });

    cancelDeleteButton.addEventListener("click", () => {
      deleteModal.classList.add("d-none");
    });

    confirmDeleteButton.addEventListener("click", () => {
      if (!existingBarrel) {
        return;
      }

      const updatedBarrels = getBarrels().filter(
        (barrel) => barrel.id !== existingBarrel.id
      );

      saveBarrels(updatedBarrels);
      window.location.href = "index.html";
    });

    deleteModal.addEventListener("click", (event) => {
      const clickedBackdrop = event.target.classList.contains(
        "delete-modal-backdrop",
      );

      if (clickedBackdrop) {
        deleteModal.classList.add("d-none");
      }
    });
  }
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
