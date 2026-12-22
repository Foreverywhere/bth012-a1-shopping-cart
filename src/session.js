import { addToCart, calculateCartTotal, checkout, formatPrice } from './shop.js'
import { formatCart, formatProductList, formatReceipt } from './format.js'

export const PROMPT = 'Enter product id and quantity (or "cart", "checkout", "quit"): '

export const HELP_TEXT = [
  'Commands:',
  '  <product id> <quantity>   add a product to your cart (e.g. "2 3")',
  '  cart                      show the cart and its current total',
  '  checkout                  pay for the items and exit',
  '  help                      show this help text',
  '  quit                      leave the shop without buying'
].join('\n')

/**
 * Translate one line of user input into a command object.
 *
 * Supported commands (case-insensitive):
 *   "quit" / "exit"     -> { type: 'quit' }
 *   "checkout"          -> { type: 'checkout' }
 *   "cart" / "total"    -> { type: 'cart' }
 *   "help" / "?"        -> { type: 'help' }
 *   "<id> <quantity>"   -> { type: 'add', productId, quantity }
 *   anything else       -> { type: 'invalid', input }
 *
 * @param {string} input raw line typed by the user
 * @returns {object} parsed command
 */
export function parseCommand (input) {
  const line = String(input ?? '').trim()
  if (line === '') {
    return { type: 'empty' }
  }

  const keyword = line.toLowerCase()
  if (keyword === 'quit' || keyword === 'exit') {
    return { type: 'quit' }
  }
  if (keyword === 'checkout') {
    return { type: 'checkout' }
  }
  if (keyword === 'cart' || keyword === 'total') {
    return { type: 'cart' }
  }
  if (keyword === 'help' || keyword === '?') {
    return { type: 'help' }
  }

  const parts = line.split(/\s+/)
  if (parts.length === 2 && /^-?\d+$/.test(parts[0]) && /^-?\d+$/.test(parts[1])) {
    return {
      type: 'add',
      productId: Number(parts[0]),
      quantity: Number(parts[1])
    }
  }

  return { type: 'invalid', input: line }
}

/**
 * Run the interactive shopping loop until the user quits, checks out, or the
 * input stream ends.
 *
 * I/O is injected through `io.ask(question)` and `io.say(line)` so the whole
 * session can be tested deterministically without a real terminal.
 *
 * @param {Array<object>} products product catalogue (mutated on checkout)
 * @param {{ ask: (question: string) => Promise<string|null>, say: (line: string) => void }} io
 * @param {Array<object>} [cart] cart to start with (empty by default)
 * @returns {Promise<{ outcome: 'checkout'|'quit'|'eof', total: number }>}
 */
export async function runShoppingSession (products, io, cart = []) {
  const { ask, say } = io

  say('=== Ember Hardware Store — Command Line Shopping Cart ===')
  say(formatProductList(products))
  say(HELP_TEXT)

  while (true) {
    const input = await ask(`\n${PROMPT}`)

    if (input === null || input === undefined) {
      say('\nNo more input — leaving the store. Goodbye!')
      return { outcome: 'eof', total: calculateCartTotal(cart) }
    }

    const command = parseCommand(input)

    if (command.type === 'empty') {
      continue
    }

    if (command.type === 'quit') {
      say('Goodbye! Your cart was not checked out.')
      return { outcome: 'quit', total: calculateCartTotal(cart) }
    }

    if (command.type === 'help') {
      say(HELP_TEXT)
      continue
    }

    if (command.type === 'cart') {
      say(formatCart(cart, products))
      say(`Cart total: ${formatPrice(calculateCartTotal(cart))}`)
      continue
    }

    if (command.type === 'add') {
      const result = addToCart(products, cart, command.productId, command.quantity)
      say(result.message)
      if (result.success) {
        say(`Cart total: ${formatPrice(calculateCartTotal(cart))}`)
      }
      continue
    }

    if (command.type === 'checkout') {
      const result = checkout(products, cart)
      say(result.message)
      if (!result.success) {
        continue
      }
      say(formatReceipt(result.receipt))
      say(`Total paid: ${formatPrice(result.total)}`)
      say('Thank you for shopping!')
      return { outcome: 'checkout', total: result.total }
    }

    say(`Sorry, I did not understand "${command.input}". Enter "<product id> <quantity>", "cart", "checkout", "help" or "quit".`)
  }
}
