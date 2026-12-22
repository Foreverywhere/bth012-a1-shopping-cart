import { beforeEach, describe, expect, it } from 'vitest'
import { createInitialProducts } from '../src/products.js'
import {
  addToCart,
  calculateCartTotal,
  checkout,
  findProduct,
  formatPrice,
  getCartItem,
  roundMoney
} from '../src/shop.js'

describe('createInitialProducts', () => {
  it('returns five products with the required properties', () => {
    const products = createInitialProducts()
    expect(products).toHaveLength(5)
    for (const product of products) {
      expect(product).toEqual({
        id: expect.any(Number),
        name: expect.any(String),
        description: expect.any(String),
        price: expect.any(Number),
        quantityAvailable: expect.any(Number)
      })
    }
  })

  it('returns a fresh array and fresh objects on every call', () => {
    const first = createInitialProducts()
    const second = createInitialProducts()
    expect(first).not.toBe(second)
    expect(first[0]).not.toBe(second[0])

    first[0].quantityAvailable = 0
    expect(second[0].quantityAvailable).toBe(5)
  })

  it('includes an out-of-stock product for testing', () => {
    const products = createInitialProducts()
    expect(products.some((product) => product.quantityAvailable === 0)).toBe(true)
  })
})

describe('roundMoney', () => {
  it('removes floating point noise after multiplication', () => {
    expect(roundMoney(89.99 * 3)).toBe(269.97)
    expect(roundMoney(24.5 * 3)).toBe(73.5)
  })

  it('handles classic floating point addition noise', () => {
    expect(roundMoney(0.1 + 0.2)).toBe(0.3)
  })

  it('leaves whole numbers unchanged', () => {
    expect(roundMoney(70)).toBe(70)
  })
})

describe('formatPrice', () => {
  it('adds the currency symbol and always shows two decimals', () => {
    expect(formatPrice(24.5)).toBe('$24.50')
    expect(formatPrice(89.99)).toBe('$89.99')
    expect(formatPrice(0)).toBe('$0.00')
  })
})

describe('findProduct', () => {
  it('finds a product by id', () => {
    const products = createInitialProducts()
    expect(findProduct(products, 3).name).toBe('USB-C Hub')
  })

  it('returns undefined for an unknown id', () => {
    const products = createInitialProducts()
    expect(findProduct(products, 99)).toBeUndefined()
  })
})

describe('getCartItem', () => {
  it('finds the cart entry for a product id', () => {
    const cart = [{ productId: 2, quantity: 1, totalPrice: 24.5 }]
    expect(getCartItem(cart, 2)).toBe(cart[0])
  })

  it('returns undefined when the product is not in the cart', () => {
    expect(getCartItem([], 2)).toBeUndefined()
  })
})

describe('addToCart', () => {
  let products
  let cart

  beforeEach(() => {
    products = createInitialProducts()
    cart = []
  })

  it('adds a new product with the cart entry shape { productId, quantity, totalPrice }', () => {
    const result = addToCart(products, cart, 2, 3)

    expect(result.success).toBe(true)
    expect(cart).toEqual([{ productId: 2, quantity: 3, totalPrice: 73.5 }])
    expect(result.item).toBe(cart[0])
    expect(result.message).toContain('Added 3 x "Wireless Mouse"')
    expect(result.message).toContain('$73.50')
  })

  it('adds several different products as separate cart entries', () => {
    addToCart(products, cart, 1, 1)
    addToCart(products, cart, 2, 2)

    expect(cart).toHaveLength(2)
    expect(cart[0]).toEqual({ productId: 1, quantity: 1, totalPrice: 89.99 })
    expect(cart[1]).toEqual({ productId: 2, quantity: 2, totalPrice: 49 })
  })

  it('merges repeat additions of the same product into one cart entry', () => {
    addToCart(products, cart, 1, 2)
    const result = addToCart(products, cart, 1, 1)

    expect(result.success).toBe(true)
    expect(cart).toHaveLength(1)
    expect(cart[0]).toEqual({ productId: 1, quantity: 3, totalPrice: 269.97 })
    expect(result.message).toContain('Added 1 x "Mechanical Keyboard"')
  })

  it('does not change stock while products are only added to the cart', () => {
    addToCart(products, cart, 3, 2)
    expect(findProduct(products, 3).quantityAvailable).toBe(3)
  })

  it('rejects a product id that does not exist', () => {
    const result = addToCart(products, cart, 99, 1)

    expect(result.success).toBe(false)
    expect(result.message).toBe('Product 99 does not exist.')
    expect(cart).toEqual([])
  })

  it('rejects a product that is out of stock', () => {
    const result = addToCart(products, cart, 5, 1)

    expect(result.success).toBe(false)
    expect(result.message).toContain('"HD Webcam" is out of stock.')
    expect(cart).toEqual([])
  })

  it('rejects a quantity larger than the available stock', () => {
    const result = addToCart(products, cart, 3, 4)

    expect(result.success).toBe(false)
    expect(result.message).toContain('only 3 available')
    expect(cart).toEqual([])
  })

  it('rejects an addition that would exceed the stock when combined with the existing cart quantity', () => {
    addToCart(products, cart, 1, 3)
    const result = addToCart(products, cart, 1, 3)

    expect(result.success).toBe(false)
    expect(result.message).toContain('only 5 available and 3 already in your cart')
    expect(cart[0]).toEqual({ productId: 1, quantity: 3, totalPrice: 269.97 })
  })

  it('allows adding exactly the remaining stock', () => {
    const result = addToCart(products, cart, 3, 3)

    expect(result.success).toBe(true)
    expect(cart[0]).toEqual({ productId: 3, quantity: 3, totalPrice: 105 })
  })

  it('allows filling the cart up to the stock limit across two additions', () => {
    addToCart(products, cart, 3, 2)
    const result = addToCart(products, cart, 3, 1)

    expect(result.success).toBe(true)
    expect(cart[0]).toEqual({ productId: 3, quantity: 3, totalPrice: 105 })
  })

  it.each([
    ['zero', 0],
    ['a negative number', -2],
    ['a decimal number', 1.5],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY]
  ])('rejects %s as a quantity', (_label, quantity) => {
    const result = addToCart(products, cart, 1, quantity)

    expect(result.success).toBe(false)
    expect(result.message).toBe('Quantity must be a whole number greater than 0.')
    expect(cart).toEqual([])
  })
})

describe('calculateCartTotal', () => {
  it('returns 0 for an empty cart', () => {
    expect(calculateCartTotal([])).toBe(0)
  })

  it('sums the totalPrice of every entry', () => {
    const products = createInitialProducts()
    const cart = []
    addToCart(products, cart, 1, 3)
    addToCart(products, cart, 4, 2)

    expect(calculateCartTotal(cart)).toBe(360.47)
  })

  it('adds cents without floating point drift', () => {
    const cart = [{ productId: 1, quantity: 1, totalPrice: 0.1 }, { productId: 2, quantity: 1, totalPrice: 0.2 }]
    expect(calculateCartTotal(cart)).toBe(0.3)
  })
})

describe('checkout', () => {
  let products
  let cart

  beforeEach(() => {
    products = createInitialProducts()
    cart = []
  })

  it('rejects checkout with an empty cart and leaves everything untouched', () => {
    const result = checkout(products, cart)

    expect(result.success).toBe(false)
    expect(result.total).toBe(0)
    expect(result.receipt).toEqual([])
    expect(result.message).toBe('Your cart is empty. Add a product before checking out.')
    expect(cart).toEqual([])
    expect(products.map((product) => product.quantityAvailable)).toEqual([5, 10, 3, 2, 0])
  })

  it('decreases quantityAvailable and clears the cart on a successful checkout', () => {
    addToCart(products, cart, 3, 2)

    const result = checkout(products, cart)

    expect(result.success).toBe(true)
    expect(result.total).toBe(70)
    expect(result.message).toBe('Checkout complete. Payment received!')
    expect(result.receipt).toEqual([
      { productId: 3, name: 'USB-C Hub', quantity: 2, totalPrice: 70 }
    ])
    expect(findProduct(products, 3).quantityAvailable).toBe(1)
    expect(cart).toEqual([])
  })

  it('handles several cart entries and updates every product', () => {
    addToCart(products, cart, 1, 2)
    addToCart(products, cart, 4, 2)

    const result = checkout(products, cart)

    expect(result.success).toBe(true)
    expect(result.total).toBe(270.48)
    expect(result.receipt).toHaveLength(2)
    expect(findProduct(products, 1).quantityAvailable).toBe(3)
    expect(findProduct(products, 4).quantityAvailable).toBe(0)
    expect(findProduct(products, 2).quantityAvailable).toBe(10)
  })

  it('allows buying all remaining stock and then rejects further additions', () => {
    addToCart(products, cart, 4, 2)
    checkout(products, cart)

    expect(findProduct(products, 4).quantityAvailable).toBe(0)
    const retry = addToCart(products, cart, 4, 1)
    expect(retry.success).toBe(false)
    expect(retry.message).toContain('out of stock')
  })

  it('fails without changing stock or cart when the cart exceeds current stock', () => {
    addToCart(products, cart, 3, 3)
    findProduct(products, 3).quantityAvailable = 1

    const result = checkout(products, cart)

    expect(result.success).toBe(false)
    expect(result.total).toBe(0)
    expect(result.message).toContain('only 1 x "USB-C Hub" left in stock')
    expect(findProduct(products, 3).quantityAvailable).toBe(1)
    expect(cart).toHaveLength(1)
  })

  it('fails without changing anything when a cart product no longer exists', () => {
    addToCart(products, cart, 2, 1)
    cart.push({ productId: 99, quantity: 1, totalPrice: 5 })

    const result = checkout(products, cart)

    expect(result.success).toBe(false)
    expect(result.message).toBe('Checkout failed: product 99 no longer exists.')
    expect(findProduct(products, 2).quantityAvailable).toBe(10)
    expect(cart).toHaveLength(2)
  })

  it('charges catalogue prices even if a cart entry has a corrupted totalPrice', () => {
    cart.push({ productId: 2, quantity: 2, totalPrice: 0.01 })

    const result = checkout(products, cart)

    expect(result.success).toBe(true)
    expect(result.total).toBe(49)
    expect(result.receipt[0].totalPrice).toBe(49)
  })
})
