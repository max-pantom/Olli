const PHRASES = [
  "Consulting the rubber ducks…",
  "Bribing the tokenizer with snacks…",
  "Teaching neurons to juggle…",
  "Asking the cloud very nicely…",
  "Herding bits into sentences…",
  "Spinning up extra brain cells…",
  "Polishing your answer until it shines…",
  "Negotiating with the gradient…",
  "Almost there — tightening the bolts…",
  "Summoning the answer fairy…",
];

export function randomThinkingPhrase(): string {
  return PHRASES[Math.floor(Math.random() * PHRASES.length)]!;
}
