// Checking typed answers: ignore capitals, extra spaces, final punctuation and curly quotes.
export function normalize(text) {
  return (text ?? '')
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, ' ')
    .replace(/[.!?,]+$/g, '')
    .trim()
}

export function matches(given, accepted) {
  const g = normalize(given)
  return accepted.some((a) => normalize(a) === g)
}

export function percent(correct, total) {
  return total === 0 ? 0 : Math.round((correct / total) * 100)
}

// Shuffle answer options so the right answer is not always in the same place.
// Returns the option indexes in a new order.
export function shuffledOrder(length) {
  const order = [...Array(length).keys()]
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}
