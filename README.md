# 🧩 TS Monolith Splitter

**Split a 10,000+ line TypeScript controller+service monolith into modular files — automatically.**

It groups your functions into `controllers/` and `services/` folders using smart heuristics:

- Swagger / OpenAPI JSDoc tags (`@tag`, `@route`, `@swagger`, etc.)
- Function name suffixes (`Controller`, `Service`)
- Fallbacks into `misc` groups

---

## ✨ Features

✅ Automatically detects controllers & services  
✅ Groups by Swagger `@tags` (e.g., `Users`, `Orders`)  
✅ Keeps your original JSDoc and exports intact  
✅ Generates a `shared.ts` file for non-function helpers  
✅ Works for **huge files (10k+ lines)**  
✅ 100% TypeScript-safe (via `ts-morph`)

---

## ⚙️ Usage

```bash
npm install
npx ts-node split-monolith.ts <input.ts> <outDir>

Example:

npx ts-node split-monolith.ts src/app-monolith.ts ./modularized

Output:

modularized/
  controllers/<tag>.controller.ts
  services/<tag>.service.ts
  shared.ts


⸻

🧠 Why

If you’ve ever inherited a single massive TypeScript file with all controllers, services, and Swagger docs mixed together —
this tool gives you an instant modular structure.

Instead of refactoring 10k lines manually, just run one command.

⸻

⚡️ Performance & Scalability

TS Monolith Splitter can handle very large files (10,000–200,000+ lines) on normal hardware.

To make it scale cleanly:

🧩 Fastest (recommended)

npx ts-node --transpile-only split-monolith.ts <input.ts> <outDir>

🚀 Give Node more memory for very large files

NODE_OPTIONS="--max-old-space-size=4096" npx ts-node --transpile-only split-monolith.ts <input.ts> <outDir>

(Use 6144 or 8192 if you have 16GB+ RAM.)

🧱 Precompile (safe for 50k+ line monoliths)

npx tsc split-monolith.ts --outDir dist
node dist/split-monolith.js <input.ts> <outDir>

This avoids any runtime transpile overhead and is the most memory-efficient way to run it.

⸻

🪄 Post-processing Tip

After splitting, clean up unused imports:

npx eslint --fix .

You can also format everything:

npx prettier --write .


⸻

🧩 Example Output

Input: sample-monolith.ts (10k lines)

Output structure:

modularized/
├─ controllers/
│  ├─ users.controller.ts
│  ├─ orders.controller.ts
│  ├─ auth.controller.ts
│  ├─ analytics.controller.ts
├─ services/
│  ├─ users.service.ts
│  ├─ orders.service.ts
│  ├─ auth.service.ts
│  ├─ analytics.service.ts
│  ├─ misc.service.ts
├─ shared.ts


⸻

🧰 Future Enhancements (coming soon)
	•	--dry-run: show grouping plan before writing files
	•	--max-files-per-group: merge smaller groups automatically
	•	Progress bar & timing metrics for large projects

⸻

📦 Example Repo

git clone https://github.com/<yourusername>/ts-monolith-splitter
cd ts-monolith-splitter
npm install
npx ts-node --transpile-only split-monolith.ts sample-monolith.ts ./modularized


⸻

🏗️ Tech Stack
	•	TypeScript
	•	ts-morph for AST manipulation
	•	Node.js

⸻

🧑‍💻 Author

Built by a developer who got tired of scrolling through a 10,000-line controller file
and decided automation should do it instead.

⸻

🏁 License

MIT © 2025 Mubashir Ali

---
```
