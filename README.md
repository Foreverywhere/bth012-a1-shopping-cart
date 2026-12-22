# BTH012 – Assignment 1: Command Line Shopping Cart

A text-based shopping cart for a small hardware store, built with standard JavaScript, Node.js built-in modules and Vitest. The assignment brief is implemented in full: product listing, readline-based user interaction, cart entries, checkout with stock reduction, running totals and a loop that continues until the user quits or checks out.

## Quick start

Requires **Node.js 20 or newer**.

```bash
npm install        # install Vitest, ESLint and their dependencies
npm start          # run the shopping cart
npm test           # run the 72 Vitest unit tests
npm run lint       # ESLint (Standard-style rules, zero warnings allowed)
```

### Example session

```text
=== Ember Hardware Store — Command Line Shopping Cart ===
Products:
  [1] Mechanical Keyboard — $89.99 (5 in stock)
      Tactile 75% keyboard with hot-swap switches
  ...
Enter product id and quantity (or "cart", "checkout", "quit"): 1 2
Added 2 x "Mechanical Keyboard" to your cart ($179.98).
Cart total: $179.98

Enter product id and quantity (or "cart", "checkout", "quit"): 3 5
Cannot add 5 x "USB-C Hub": only 3 available.

Enter product id and quantity (or "cart", "checkout", "quit"): checkout
Checkout complete. Payment received!
Receipt:
----------------------------------------
  2 x Mechanical Keyboard = $179.98
----------------------------------------
Total paid: $179.98
Thank you for shopping!
```

Commands: `<product id> <quantity>` (e.g. `2 3`), `cart` / `total`, `checkout`, `help` / `?`, `quit` / `exit`.

## Project structure

```text
src/
  products.js   createInitialProducts() – fresh five-product catalogue per session
  shop.js       pure cart rules: addToCart, calculateCartTotal, checkout, money helpers
  format.js     text rendering: product list, cart, receipt
  session.js    parseCommand + runShoppingSession (loop with injected ask/say I/O)
  index.js      entry point: readline async-iterator prompt, starts the session
test/
  shop.test.js     36 tests – cart rules, validation, totals, checkout
  format.test.js    6 tests – text rendering
  session.test.js  30 tests – command parsing and the interactive loop
Dockerfile      Node 22 Alpine image that runs the app
eslint.config.js  flat ESLint config (Standard-style rules)
```

## Requirement mapping

| Assignment requirement | Where it is implemented / tested |
| --- | --- |
| 1. Product listing (id, name, description, price, quantityAvailable) | `src/products.js`; `test/shop.test.js` › `createInitialProducts` |
| 2. User interaction via Node's readline module | `src/index.js` (`node:readline`), `src/session.js`; `test/session.test.js` |
| 3. Shopping cart entries `{ productId, quantity, totalPrice }` | `src/shop.js` › `addToCart`; `test/shop.test.js` › `addToCart` |
| 4. Checkout: total price, decrease `quantityAvailable` | `src/shop.js` › `checkout`; `test/shop.test.js` › `checkout` |
| 5. Total calculation and display | `calculateCartTotal`, `formatCart`; printed after every successful add, on `cart`, and on the receipt |
| 6. Loop until quit or checkout | `runShoppingSession`; `test/session.test.js` › `runShoppingSession` |
| Unit tests for undefined products, over-stock, empty checkout, stock decrease, totals, errors and edge cases | `test/shop.test.js`, `test/session.test.js` (72 tests) |

## Documented assumptions

The assignment leaves a few behaviours open; they are documented in `src/shop.js` and verified by tests:

1. Adding a product that is already in the cart increases the existing cart entry instead of creating a duplicate entry.
2. The quantity requested plus the quantity already in the cart may never exceed `quantityAvailable`.
3. Checkout with an empty cart is rejected with a message and the session keeps running.
4. `quantityAvailable` only decreases when checkout succeeds; a failed checkout changes nothing.
5. A successful checkout empties the cart and ends the session; `quit` ends the session without charging the cart.
6. Money is summed in cents and rounded to two decimals before display.

## Design for testability

- `shop.js` and `format.js` contain no I/O and no module-level mutable state; every function receives the catalogue and cart as parameters.
- `runShoppingSession(products, io, cart)` receives its terminal through `{ ask, say }`, so the complete interactive loop (including error paths and EOF) is tested with a fake terminal, without spawning a real process.
- `src/index.js` is only a thin adapter around readline. It consumes readline through its async iterator, so the CLI works both in an interactive terminal and with piped input.

## Docker

```bash
docker build -t bth012-a1 .
docker run -it --rm bth012-a1            # start the shopping cart (interactive)
docker run --rm bth012-a1 npm test       # run the 72 unit tests inside the container
```

The container uses `node:22-alpine`, installs dependencies from `package-lock.json` with `npm ci`, and runs `npm start` by default. The code needs no access to local files, so it behaves the same inside the container as on the host.

## Submit to GitHub

```bash
git init
git add .
git commit -m "Assignment 1: command line shopping cart with Vitest tests"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

Then paste the repository URL and the walkthrough video link into the Canvas submission. The recording plan is in [`WALKTHROUGH-VIDEO-SCRIPT.md`](./WALKTHROUGH-VIDEO-SCRIPT.md).