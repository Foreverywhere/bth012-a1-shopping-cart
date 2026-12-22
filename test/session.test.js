import { describe, expect, it } from 'vitest'
import { createInitialProducts } from '../src/products.js'
import { findProduct } from '../src/shop.js'
import {
  HELP_TEXT,
  PROMPT,
  parseCommand,
  runShoppingSession
} from '../src/session.js'

/**
 * Build a fake terminal: `answers` are returned one by one by ask(),
 * and every say() line is collected in `output`.
 */
function createFakeTerminal (answers) {
  const output = []
  const queue = [...answers]
  return {
    output,
    askCount: () => answers.length - queue.length,
    io: {
      ask: async () => (queue.length > 0 ? queue.shift() : null),
      say: (line) => output.push(line)
    }
  }
}

describe('parseCommand', () => {
  it('recognises quit and exit in any casing', () => {
    expect(parseCommand('quit')).toEqual({ type: 'quit' })
    expect(parseCommand('EXIT')).toEqual({ type: 'quit' })
  })

  it('recognises checkout', () => {
    expect(parseCommand('Checkout')).toEqual({ type: 'checkout' })
  })

  it('recognises cart and total as the same command', () => {
    expect(parseCommand('cart')).toEqual({ type: 'cart' })
    expect(parseCommand('TOTAL')).toEqual({ type: 'cart' })
  })

  it('recognises help and the question mark shortcut', () => {
    expect(parseCommand('help')).toEqual({ type: 'help' })
    expect(parseCommand('?')).toEqual({ type: 'help' })
  })

  it('parses "<product id> <quantity>" with arbitrary whitespace', () => {
    expect(parseCommand('2 3')).toEqual({ type: 'add', productId: 2, quantity: 3 })
    expect(parseCommand('  1    10  ')).toEqual({ type: 'add', productId: 1, quantity: 10 })
  })

  it('parses signed integers so the domain layer can report them clearly', () => {
    expect(parseCommand('1 -2')).toEqual({ type: 'add', productId: 1, quantity: -2 })
    expect(parseCommand('-1 2')).toEqual({ type: 'add', productId: -1, quantity: 2 })
  })

  it('treats a blank line as empty', () => {
    expect(parseCommand('')).toEqual({ type: 'empty' })
    expect(parseCommand('   ')).toEqual({ type: 'empty' })
    expect(parseCommand(null)).toEqual({ type: 'empty' })
    expect(parseCommand(undefined)).toEqual({ type: 'empty' })
  })

  it.each([
    'abc',
    '1',
    '2 3 4',
    '2 x',
    '2.5 1',
    'add 1 2',
    'check out'
  ])('rejects malformed input %j', (input) => {
    expect(parseCommand(input)).toEqual({ type: 'invalid', input: input.trim() })
  })
})

describe('runShoppingSession', () => {
  it('lets the user add several products, then checks out successfully', async () => {
    const products = createInitialProducts()
    const terminal = createFakeTerminal(['1 2', '2 3', 'cart', 'checkout'])

    const result = await runShoppingSession(products, terminal.io)

    expect(result).toEqual({ outcome: 'checkout', total: 253.48 })
    expect(findProduct(products, 1).quantityAvailable).toBe(3)
    expect(findProduct(products, 2).quantityAvailable).toBe(7)

    const text = terminal.output.join('\n')
    expect(text).toContain('Added 2 x "Mechanical Keyboard" to your cart ($179.98).')
    expect(text).toContain('Cart total: $179.98')
    expect(text).toContain('3 x Wireless Mouse = $73.50')
    expect(text).toContain('Cart total: $253.48')
    expect(text).toContain('Receipt:')
    expect(text).toContain('Total paid: $253.48')
    expect(text).toContain('Thank you for shopping!')
  })

  it('prints the catalogue and help text before the first prompt', async () => {
    const products = createInitialProducts()
    const terminal = createFakeTerminal(['quit'])

    await runShoppingSession(products, terminal.io)

    expect(terminal.output[0]).toContain('Command Line Shopping Cart')
    expect(terminal.output[1]).toContain('[1] Mechanical Keyboard')
    expect(terminal.output[2]).toBe(HELP_TEXT)
  })

  it('asks again with the same prompt after every action until quit or checkout', async () => {
    const products = createInitialProducts()
    const questions = []
    const answers = ['1 1', '2 1', 'quit']
    let index = 0
    const io = {
      ask: async (question) => {
        questions.push(question)
        return answers[index++]
      },
      say: () => {}
    }

    await runShoppingSession(products, io)

    expect(questions).toHaveLength(3)
    expect(questions.every((question) => question.endsWith(PROMPT))).toBe(true)
  })

  it('rejects an unknown product but keeps the session running', async () => {
    const products = createInitialProducts()
    const terminal = createFakeTerminal(['99 1', '2 1', 'checkout'])

    const result = await runShoppingSession(products, terminal.io)

    expect(result.outcome).toBe('checkout')
    expect(result.total).toBe(24.5)
    expect(terminal.output.join('\n')).toContain('Product 99 does not exist.')
  })

  it('rejects more than the available quantity, then accepts a valid quantity', async () => {
    const products = createInitialProducts()
    const terminal = createFakeTerminal(['3 5', '3 2', 'checkout'])

    const result = await runShoppingSession(products, terminal.io)

    expect(result).toEqual({ outcome: 'checkout', total: 70 })
    expect(terminal.output.join('\n')).toContain('Cannot add 5 x "USB-C Hub": only 3 available.')
    expect(findProduct(products, 3).quantityAvailable).toBe(1)
  })

  it('rejects a second addition that exceeds stock combined with the cart', async () => {
    const products = createInitialProducts()
    const terminal = createFakeTerminal(['1 4', '1 2', 'checkout'])

    const result = await runShoppingSession(products, terminal.io)

    expect(result.total).toBe(4 * 89.99)
    expect(terminal.output.join('\n')).toContain('only 5 available and 4 already in your cart')
  })

  it('rejects invalid quantities with a clear error and does not stop the loop', async () => {
    const products = createInitialProducts()
    const terminal = createFakeTerminal(['2 0', '2 -1', '2 1', 'checkout'])

    const result = await runShoppingSession(products, terminal.io)

    expect(result.total).toBe(24.5)
    expect(terminal.output.join('\n')).toContain('Quantity must be a whole number greater than 0.')
  })

  it('refuses checkout of an empty cart and allows the user to continue shopping', async () => {
    const products = createInitialProducts()
    const terminal = createFakeTerminal(['checkout', '2 2', 'checkout'])

    const result = await runShoppingSession(products, terminal.io)

    expect(result).toEqual({ outcome: 'checkout', total: 49 })
    expect(terminal.output.join('\n')).toContain('Your cart is empty. Add a product before checking out.')
  })

  it('shows the cart and its total with the "cart" command', async () => {
    const products = createInitialProducts()
    const terminal = createFakeTerminal(['cart', '1 1', 'cart', 'quit'])

    await runShoppingSession(products, terminal.io)

    const text = terminal.output.join('\n')
    expect(text).toContain('Your cart is empty.')
    expect(text).toContain('1 x Mechanical Keyboard = $89.99')
    expect(text).toContain('Cart total: $89.99')
  })

  it('shows the help text again when the user asks for help', async () => {
    const products = createInitialProducts()
    const terminal = createFakeTerminal(['help', 'quit'])

    await runShoppingSession(products, terminal.io)

    expect(terminal.output.filter((line) => line === HELP_TEXT)).toHaveLength(2)
  })

  it('explains unrecognised input and continues', async () => {
    const products = createInitialProducts()
    const terminal = createFakeTerminal(['banana', '2 1', 'checkout'])

    const result = await runShoppingSession(products, terminal.io)

    expect(result.outcome).toBe('checkout')
    expect(terminal.output.join('\n')).toContain('Sorry, I did not understand "banana".')
  })

  it('ignores blank lines without changing state', async () => {
    const products = createInitialProducts()
    const terminal = createFakeTerminal(['', '   ', '2 1', 'checkout'])

    const result = await runShoppingSession(products, terminal.io)

    expect(result).toEqual({ outcome: 'checkout', total: 24.5 })
  })

  it('quits without charging the cart or changing stock', async () => {
    const products = createInitialProducts()
    const terminal = createFakeTerminal(['1 2', 'quit'])

    const result = await runShoppingSession(products, terminal.io)

    expect(result).toEqual({ outcome: 'quit', total: 179.98 })
    expect(findProduct(products, 1).quantityAvailable).toBe(5)
    expect(terminal.output.join('\n')).toContain('Your cart was not checked out.')
  })

  it('exits cleanly when the input stream ends (EOF)', async () => {
    const products = createInitialProducts()
    const terminal = createFakeTerminal(['2 1'])

    const result = await runShoppingSession(products, terminal.io)

    expect(result).toEqual({ outcome: 'eof', total: 24.5 })
    expect(findProduct(products, 2).quantityAvailable).toBe(10)
    expect(terminal.output.join('\n')).toContain('No more input')
  })

  it('supports starting with an existing cart', async () => {
    const products = createInitialProducts()
    const cart = [{ productId: 2, quantity: 2, totalPrice: 49 }]
    const terminal = createFakeTerminal(['cart', 'checkout'])

    const result = await runShoppingSession(products, terminal.io, cart)

    expect(result).toEqual({ outcome: 'checkout', total: 49 })
    expect(cart).toEqual([])
  })

  it('decreased stock is visible to the next session', async () => {
    const products = createInitialProducts()

    const first = await runShoppingSession(products, createFakeTerminal(['3 3', 'checkout']).io)
    expect(first.outcome).toBe('checkout')

    const terminal = createFakeTerminal(['3 1', 'quit'])
    await runShoppingSession(products, terminal.io)

    expect(terminal.output.join('\n')).toContain('"USB-C Hub" is out of stock.')
  })
})
