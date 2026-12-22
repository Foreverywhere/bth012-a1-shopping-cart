/**
 * Core shopping-cart rules.
 *
 * Every function receives the state it works on (`products`, `cart`) as
 * parameters instead of reading module-level state. This keeps the rules pure
 * and easy to unit test without any CLI or I/O.
 *
 * Documented assumptions (the specification leaves these open):
 *  1. Adding a product that is already in the cart increases the quantity of
 *     the existing cart entry instead of creating a duplicate entry.
 *  2. The quantity requested plus the quantity already in the cart may never
 *     exceed `quantityAvailable`.
 *  3. Checkout with an empty cart is rejected with an error message and the
 *     session keeps running; the user can still add products or quit.
 *  4. Stock (`quantityAvailable`) is only decreased when checkout succeeds.
 *  5. A successful checkout empties the cart and ends the session.
 */

export const CURRENCY_SYMBOL = '$'

/**
 * Round a money amount to two decimals so floating point noise
 * (for example 89.99 * 3 = 269.97000000000003) never leaks into totals.
 *
 * @param {number} amount
 * @returns {number} amount rounded to the nearest cent
 */
export function roundMoney (amount) {
  return Math.round((amount + Number.EPSILON) * 100) / 100
}

/**
 * @param {number} amount
 * @returns {string} e.g. "$89.99"
 */
export function formatPrice (amount) {
  return `${CURRENCY_SYMBOL}${roundMoney(amount).toFixed(2)}`
}

/**
 * @param {Array<object>} products
 * @param {number} productId
 * @returns {object|undefined} the matching product
 */
export function findProduct (products, productId) {
  return products.find((product) => product.id === productId)
}

/**
 * @param {Array<object>} cart
 * @param {number} productId
 * @returns {object|undefined} the cart entry for the product
 */
export function getCartItem (cart, productId) {
  return cart.find((item) => item.productId === productId)
}

/**
 * Add `quantity` units of `productId` to the cart.
 *
 * A successful call mutates `cart`; a failed call leaves it untouched.
 *
 * @param {Array<object>} products product catalogue
 * @param {Array<object>} cart array of { productId, quantity, totalPrice }
 * @param {number} productId id entered by the user
 * @param {number} quantity quantity entered by the user
 * @returns {{ success: boolean, item?: object, message: string }}
 */
export function addToCart (products, cart, productId, quantity) {
  const product = findProduct(products, productId)
  if (!product) {
    return { success: false, message: `Product ${productId} does not exist.` }
  }
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return { success: false, message: 'Quantity must be a whole number greater than 0.' }
  }
  if (product.quantityAvailable === 0) {
    return { success: false, message: `"${product.name}" is out of stock.` }
  }

  const existing = getCartItem(cart, productId)
  const inCart = existing ? existing.quantity : 0
  const requestedQuantity = inCart + quantity

  if (requestedQuantity > product.quantityAvailable) {
    const cartNote = inCart > 0 ? ` and ${inCart} already in your cart` : ''
    return {
      success: false,
      message: `Cannot add ${quantity} x "${product.name}": only ${product.quantityAvailable} available${cartNote}.`
    }
  }

  const addedTotalPrice = roundMoney(product.price * quantity)
  let item
  if (existing) {
    existing.quantity = requestedQuantity
    existing.totalPrice = roundMoney(product.price * requestedQuantity)
    item = existing
  } else {
    item = { productId: product.id, quantity, totalPrice: addedTotalPrice }
    cart.push(item)
  }

  return {
    success: true,
    item,
    message: `Added ${quantity} x "${product.name}" to your cart (${formatPrice(addedTotalPrice)}).`
  }
}

/**
 * Sum the `totalPrice` of every cart entry.
 *
 * @param {Array<{ totalPrice: number }>} cart
 * @returns {number} total cost rounded to two decimals
 */
export function calculateCartTotal (cart) {
  const totalCents = cart.reduce((sum, item) => sum + Math.round(item.totalPrice * 100), 0)
  return totalCents / 100
}

/**
 * Pay for every item in the cart.
 *
 * On success the receipt is built from the product catalogue, stock is
 * decreased for each product, and the cart is emptied. On failure nothing is
 * changed, so the user can correct the cart and try again.
 *
 * @param {Array<object>} products product catalogue
 * @param {Array<object>} cart array of { productId, quantity, totalPrice }
 * @returns {{ success: boolean, total: number, receipt: Array<object>, message: string }}
 */
export function checkout (products, cart) {
  if (cart.length === 0) {
    return {
      success: false,
      total: 0,
      receipt: [],
      message: 'Your cart is empty. Add a product before checking out.'
    }
  }

  const receipt = []
  for (const item of cart) {
    const product = findProduct(products, item.productId)
    if (!product) {
      return {
        success: false,
        total: 0,
        receipt: [],
        message: `Checkout failed: product ${item.productId} no longer exists.`
      }
    }
    if (item.quantity > product.quantityAvailable) {
      return {
        success: false,
        total: 0,
        receipt: [],
        message: `Checkout failed: only ${product.quantityAvailable} x "${product.name}" left in stock.`
      }
    }
    receipt.push({
      productId: product.id,
      name: product.name,
      quantity: item.quantity,
      totalPrice: roundMoney(product.price * item.quantity)
    })
  }

  for (const item of cart) {
    const product = findProduct(products, item.productId)
    product.quantityAvailable -= item.quantity
  }

  const total = roundMoney(receipt.reduce((sum, line) => sum + line.totalPrice, 0))
  cart.length = 0

  return {
    success: true,
    total,
    receipt,
    message: 'Checkout complete. Payment received!'
  }
}
