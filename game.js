const storyUrl = "story.json";
let storyData = null;

const state = {
  currentNode: "start",
  inventory: [],
  visitedNodes: new Set(),
  note: "",
};

const storyPanel = document.getElementById("story-panel");
const choicesPanel = document.getElementById("choices-panel");
const inventoryPanel = document.getElementById("inventory-panel");
const statusPanel = document.getElementById("status-panel");
const restartButton = document.getElementById("restart-button");

function setStatus(message, type = "normal") {
  statusPanel.innerHTML = `<p class="${type}">${message}</p>`;
}

function renderInventory() {
  const inventoryContent = state.inventory.length
    ? `
      <h3>Inventory</h3>
      <ul>${state.inventory.map((item) => `<li>${item}</li>`).join("")}</ul>
    `
    : `<h3>Inventory</h3><p>No inventory items yet.</p>`;

  inventoryPanel.innerHTML = inventoryContent;
}

function getVisibleChoices(node) {
  return node.choices.filter((choice) => {
    if (!choice.requires_item) {
      return true;
    }

    const requiredItems = Array.isArray(choice.requires_item)
      ? choice.requires_item
      : [choice.requires_item];

    return requiredItems.every((item) => state.inventory.includes(item));
  });
}

function applyNodeEffects(node) {
  const nodeKey = state.currentNode;
  if (state.visitedNodes.has(nodeKey)) {
    return;
  }

  state.visitedNodes.add(nodeKey);

  if (!node.add_item) {
    return;
  }

  const itemsToAdd = Array.isArray(node.add_item) ? node.add_item : [node.add_item];
  itemsToAdd.forEach((item) => {
    if (!state.inventory.includes(item)) {
      state.inventory.push(item);
      state.note = `You found ${item}!`;
    }
  });
}

function renderCurrentNode() {
  if (!storyData) {
    setStatus("Story data is not loaded yet.", "error");
    return;
  }

  const node = storyData[state.currentNode];
  if (!node) {
    setStatus(`Could not find the story node '${state.currentNode}'.`, "error");
    storyPanel.innerHTML = "";
    choicesPanel.innerHTML = "";
    return;
  }

  applyNodeEffects(node);

  storyPanel.innerHTML = `
    <h2>${node.title}</h2>
    <p>${node.description}</p>
  `;

  const visibleChoices = getVisibleChoices(node);
  const hiddenChoices = node.choices.length - visibleChoices.length;

  if (visibleChoices.length === 0) {
    choicesPanel.innerHTML = `<p class="end-message">There are no choices available from this point. Restart to try again.</p>`;
    setStatus(node.is_end ? "Adventure complete!" : "A hidden path may appear once you find the right item.");
    renderInventory();
    return;
  }

  const buttonsHtml = visibleChoices
    .map(
      (choice, index) => `
      <button type="button" data-next-node="${choice.next_node}">
        ${index + 1}. ${choice.text}
      </button>
    `
    )
    .join("");

  choicesPanel.innerHTML = buttonsHtml;

  const statusMessage = state.note || "Select a choice to continue your journey.";
  setStatus(statusMessage);
  state.note = "";

  if (hiddenChoices > 0) {
    statusPanel.innerHTML += `<p class="hint">A hidden choice waits for the right item.</p>`;
  }

  choicesPanel.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", (event) => {
      const nextNode = event.currentTarget.dataset.nextNode;
      if (nextNode && storyData[nextNode]) {
        state.currentNode = nextNode;
        renderCurrentNode();
        renderInventory();
      } else {
        setStatus("That path does not exist yet.", "error");
      }
    });
  });
}

function restartGame() {
  state.currentNode = "start";
  state.inventory = [];
  state.visitedNodes = new Set();
  state.note = "";
  renderCurrentNode();
  renderInventory();
}

async function loadStory() {
  try {
    const response = await fetch(storyUrl);
    if (!response.ok) {
      throw new Error(`Failed to load ${storyUrl}: ${response.status} ${response.statusText}`);
    }

    storyData = await response.json();
    renderCurrentNode();
    renderInventory();
  } catch (error) {
    storyPanel.innerHTML = "";
    choicesPanel.innerHTML = "";
    inventoryPanel.innerHTML = "";
    setStatus(error.message, "error");
  }
}

restartButton.addEventListener("click", restartGame);

loadStory();
