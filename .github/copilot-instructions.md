# Ruben project rules
- Stack: React + Vite (JavaScript, JSX), Tailwind CSS, Framer Motion, React Router, Zustand, Firebase.
- Always read docs/design-spec.md before building UI. Follow its tokens, surface tiers, typography and motion rules exactly.
- Design: black and white only. White means live or active, red means muted or error. Maximum 3 blurred layers on screen. All numbers use Geist Mono with tabular-nums.
- Follow the folder structure in docs/architecture.md. Pages in src/pages, reusable UI in src/components, outside calls only in src/services.
- Never put secret keys in frontend code. Secrets live in Firebase Functions only.
- Do not add new libraries without asking first.
- Small functional components. Keep files under about 200 lines. Use clear names. Comment only where logic is not obvious.
- Accessibility: semantic HTML, keyboard support, aria labels, visible focus rings, respect prefers-reduced-motion.
- Use mock data from src/lib/mockData.js until a step says to connect real data.