# Assignment 1 (Part B) – Video Walkthrough Plan (10–20 minutes)

The brief asks you to record a walkthrough of **your tests and your application code** using Canvas Studio:
start by opening the project in Visual Studio Code, explain the most important tests, then switch to the
application code that implements those tests and explain how it works. The recording should be 10–20 minutes at
normal speed.

This plan maps every rubric criterion to a segment. Times are targets — aim for **14–16 minutes**.

## Before you record

1. Open the project folder in VS Code: `code .` (folder `Assignment1-ShoppingCart`).
2. Open a terminal in VS Code and run:
   ```bash
   npm install
   npm test        # 72 passing tests
   npm run lint    # zero errors / warnings
   ```
3. Open the files you will show, in this tab order:
   `test/shop.test.js`, `test/session.test.js`, `src/shop.js`, `src/session.js`, `src/index.js`, `src/products.js`.
4. Do a 10-second test recording in Canvas Studio and listen back to check microphone level and that the
   editor text is readable (increase VS Code font size if needed: `Ctrl` + `=`).
5. Do **not** show this script or any AI chat in the recording.

## Segment plan

### 1. Introduction and demo (0:00 – 1:30)

- Introduce yourself, the course (BTH012) and the assignment: "Command Line Shopping Cart".
- One sentence on the structure: pure cart rules in `shop.js`, formatting in `format.js`, CLI loop in `session.js`,
  terminal adapter in `index.js`.
- Show the finished app in the terminal with a short scripted run:
  ```bash
  npm start
  ```
  Type: `1 2` → `2 3` → `cart` → `3 5` (rejected) → `checkout`.
  Point out: running total after every add, rejected over-stock line, receipt and "Total paid".

### 2. Test walkthrough (1:30 – 7:00)

Open `test/shop.test.js`.

- **`addToCart`** (the most important block):
  - new product gets the exact cart shape `{ productId, quantity, totalPrice }`;
  - adding the same product twice merges into one entry (documented assumption 1);
  - unknown product id, out-of-stock product (id 5, quantity 0), quantity > stock, and combined stock
    (already 3 in cart + 3 more > 5) are all rejected and leave the cart unchanged;
  - boundary values: adding exactly the remaining stock succeeds; `it.each` rejects `0`, `-2`, `1.5`, `NaN`, `Infinity`.
  - Say explicitly: "before writing the function I wrote these tests first (TDD): they define the contract
    `{ success, item?, message }` and that a failed call must not mutate the cart."
- **`calculateCartTotal`**: empty cart is 0; sums entries; adds cents without floating point drift.
- **`checkout`**:
  - empty cart → rejected, nothing changes;
  - success → stock decreases, cart is emptied, receipt matches the catalogue;
  - failure paths: stock dropped below cart quantity, product removed from catalogue → stock and cart untouched;
  - defensive case: a corrupted `totalPrice` in the cart is ignored and catalogue prices are charged.
- Open `test/format.test.js` briefly: product list, empty cart message, receipt lines.
- Open `test/session.test.js`:
  - `parseCommand`: casing, whitespace, signed integers, malformed inputs (`"2 3 4"`, `"2.5 1"`, `"abc"`).
  - `runShoppingSession`: show the `createFakeTerminal` helper (injects `ask`/`say`), then the big happy-path test
    (add → add → cart → checkout, total 253.48), the empty-checkout-then-retry test, the quit test, the EOF test and
    the "stock is visible to the next session" test.
- Switch back to the terminal and run `npm test` so the viewer sees 72 passing tests.

### 3. Code walkthrough — tests mapped to implementation (7:00 – 14:00)

Open `src/shop.js` and walk through the functions in the same order as the tests:

- `roundMoney` / `formatPrice`: why cents matter (89.99 × 3).
- `findProduct` / `getCartItem`: simple lookups.
- `addToCart`:
  - validation order: product exists → integer quantity > 0 → not out of stock → `inCart + quantity <= quantityAvailable`;
  - what "merged cart entry" does (update quantity and recompute `totalPrice` with `roundMoney`);
  - every failure returns `{ success: false, message }` before touching the cart.
- `calculateCartTotal`: sums integer cents, divides by 100.
- `checkout`:
  - first pass validates every line (missing product / stock) so a failure never half-applies;
  - builds the receipt from the **catalogue price** (not from the cart's stored total);
  - second pass decreases `quantityAvailable`, then `cart.length = 0` empties the cart;
  - returns `{ success, total, receipt, message }`.

Open `src/session.js`:

- `parseCommand`: trim → keyword switch → two-integer regex `^-?\d+$` → `{ type: 'add', productId, quantity }`
  or `{ type: 'invalid', input }`.
- `runShoppingSession`: show the `while (true)` loop, the injected `ask`/`say`, and each branch
  (`add`, `cart`, `help`, `checkout`, `quit`, `null` = EOF). Point out that the loop only exits on
  checkout, quit, or end of input, which is requirement 6.

Open `src/index.js`:

- `createConsolePrompt`: readline wrapped in promises; consumed through its **async iterator** so both an
  interactive terminal and piped input work; `done` → `null` → session exits cleanly.
- `main()` closes readline in `finally`.

Open `src/products.js`: the factory returns a fresh catalogue every call so checkout mutations never leak
between sessions (there is a test for that).

### 4. Error handling, assumptions and tooling (14:00 – 15:30)

- List the documented assumptions in the `shop.js` header comment and where each is tested.
- Mention `eslint.config.js`: flat config with Standard-style rules (no semicolons, single quotes, 2-space
  indentation, space before function parens). `npm run lint` runs with `--max-warnings=0`.
- Show the `Dockerfile` (`node:22-alpine`, `npm ci`, `CMD ["npm", "start"]`) and say the app has no file-system
  or network dependencies, so it runs identically in the container.

### 5. Summary (15:30 – 16:00)

- "The main lesson was separation of concerns: pure rules, injected I/O, a thin entry point. That made all
  72 tests fast and deterministic, and made edge cases like over-stock, empty checkout and EOF easy to cover."

## Rubric coverage checklist

| Rubric criterion | Where it is covered |
| --- | --- |
| Code implementation – correctness (20) | Demo in segment 1 + `addToCart`/`checkout` walkthrough in segment 3 |
| Code implementation – readability and structure (10) | Module split explained in segment 1 and 3 |
| Code implementation – simplicity (10) | `addToCart`, `checkout`, `parseCommand` explained line by line |
| Code explanation & walkthrough – understanding (10) | Segments 2 and 3 |
| Code explanation & walkthrough – problem solving (10) | Segment 4: assumptions, rounding, EOF, injected I/O |
| Design document – clarity and completeness (10) | Mention that the Part A document lists these test specs and functions |
| Testing and error handling – test coverage (15) | Segment 2: every error path and edge case named |
| Testing and error handling – error handling (15) | Segment 2 (rejections) and segment 3 (validation order) |

## Likely examiner questions (be ready)

- *Why does `addToCart` not decrease stock?* — Stock is only committed at checkout, so an abandoned or failed
  checkout cannot leak inventory (assumption 4).
- *What happens if the user adds 3, then adds 3 more of the same product with stock 5?* — Rejected, because
  `inCart + quantity = 6 > 5`; the existing entry stays at 3.
- *Why is `checkout` written in two passes?* — The first pass validates every line so a failure cannot leave
  stock half-decreased; the second pass applies the changes.
- *How is the CLI tested without a real terminal?* — `runShoppingSession` takes `{ ask, say }`; the tests pass a
  fake terminal that returns a scripted array of answers and records every printed line.
- *How does the app handle Ctrl+D / end of piped input?* — The readline async iterator returns `done: true`,
  `ask` resolves to `null`, and the session returns `{ outcome: 'eof' }` without charging the cart.