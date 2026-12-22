import { describe, expect, it } from 'vitest'
import { createInitialProducts } from '../src/products.js'
import { addToCart, checkout } from '../src/shop.js'
import { formatCart, formatProductList, formatReceipt } from '../src/format.js'

describe('formatProductList', () => {
  it('lists every product with its id, name, price, stock and description', () => {
    const text = formatProductList(createInitialProducts())

    expect(text).toContain('[1] Mechanical Keyboard — $89.99 (5 in stock)')
    expect(text).toContain('Tactile 75% keyboard with hot-swap switches')
    expect(text).toContain('[5] HD Webcam — $59.99 (out of stock)')
  })

  it('starts with a header line', () => {
    const lines = formatProductList(createInitialProducts()).split('\n')
    expect(lines[0]).toBe('Products:')
  })
})

describe('formatCart', () => {
  it('explains that the cart is empty', () => {
    expect(formatCart([], createInitialProducts())).toBe('Your cart is empty.')
  })

  it('prints one line per cart entry with quantity, name and line total', () => {
    const products = createInitialProducts()
    const cart = []
    addToCart(products, cart, 2, 3)

    const text = formatCart(cart, products)

    expect(text).toContain('Your cart:')
    expect(text).toContain('3 x Wireless Mouse = $73.50')
  })

  it('falls back to the product id when the product is missing from the catalogue', () => {
    const text = formatCart([{ productId: 42, quantity: 1, totalPrice: 5 }], [])
    expect(text).toContain('1 x Product 42 = $5.00')
  })
})

describe('formatReceipt', () => {
  it('prints a bordered receipt with each line and its total', () => {
    const products = createInitialProducts()
    const cart = []
    addToCart(products, cart, 1, 1)
    addToCart(products, cart, 3, 2)
    const result = checkout(products, cart)

    const text = formatReceipt(result.receipt)

    expect(text.split('\n')[0]).toBe('Receipt:')
    expect(text).toContain('1 x Mechanical Keyboard = $89.99')
    expect(text).toContain('2 x USB-C Hub = $70.00')
  })
})
