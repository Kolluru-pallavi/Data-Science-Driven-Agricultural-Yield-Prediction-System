const form = document.getElementById("predict-form");
const predictedYield = document.getElementById("predicted-yield");
const insightText = document.getElementById("insight-text");
const historyList = document.getElementById("history-list");
const trainBtn = document.getElementById("train-btn");
const trainResult = document.getElementById("train-result");

const insightForYield = (value) => {
  if (value >= 4.5) {
    return "Excellent yield expected. Maintain irrigation and nutrient balance.";
  }
  if (value >= 3.0) {
    return "Good yield predicted. Consider foliar nutrition to boost output.";
  }
  return "Yield may be below optimal. Adjust irrigation and nutrient inputs.";
};

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());

  const response = await fetch("/api/predict", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    predictedYield.textContent = "Error";
    insightText.textContent = "Please check the input values and try again.";
    return;
  }

  const data = await response.json();
  predictedYield.textContent = data.predicted_yield;
  insightText.textContent = insightForYield(data.predicted_yield);
  loadHistory();
});

trainBtn.addEventListener("click", async () => {
  trainResult.textContent = "Running evaluation...";
  const response = await fetch("/api/train");
  const data = await response.json();
  trainResult.textContent = `Best model: ${data.best_model}`;
});

const loadHistory = async () => {
  const response = await fetch("/api/history");
  const data = await response.json();
  historyList.innerHTML = data
    .map(
      (item) => `
      <div class="history-item">
        <span>${item.crop_type}</span>
        <strong>${item.predicted_yield} tons/ha</strong>
      </div>
    `
    )
    .join("");
};

loadHistory();
