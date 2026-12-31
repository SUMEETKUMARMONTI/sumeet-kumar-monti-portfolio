const key = "offline-cards-v1",
  saved = JSON.parse(localStorage.getItem(key) || "[]");
const cards = [
  ...saved,
  ["What does COUNT(column) skip?", "NULL values. COUNT(*) counts all rows."],
  [
    "Which structure returns the oldest waiting request first?",
    "A FIFO queue. Enqueue at the back and dequeue at the front.",
  ],
  [
    "A ₹500 item is discounted by 20%. What do you pay?",
    "₹400. Subtract 0.20 × 500 = ₹100.",
  ],
];
const find = (s) => document.querySelector(s);
let i = 0;
function render() {
  find("strong").textContent =
    (i < saved.length ? "Saved" : "Starter") +
    " · " +
    (i + 1) +
    " / " +
    cards.length;
  find("h2").textContent = cards[i][0];
  find("p").textContent = cards[i][1];
  find("p").hidden = true;
  find("#flip").disabled = false;
}
find("#flip").onclick = () => {
  find("p").hidden = false;
  find("#flip").disabled = true;
};
find("#next").onclick = () => {
  i = (i + 1) % cards.length;
  render();
};
find("#clear").hidden = !saved.length;
find("#clear").onclick = () => {
  localStorage.removeItem(key);
  location.reload();
};
render();
