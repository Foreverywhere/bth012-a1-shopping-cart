import { formatPrice } from './shop.js'

/**
 * Render the product catalogue as a printable text block.
 *
 * @param {Array<object>} products
 * @returns {string}
 */
export function formatProductList (products) {
  const lines = ['Products:']
  for (const product of products) {
    const stock = product.quantityAvailable > 0
      ? `${product.quantityAvailable} in stock`
      : 'out of stock'
    lines.push(`  [${product.id}] ${product.name} — ${formatPrice(product.price)} (${stock})`)
    lines.push(`      ${product.description}`)
  }
  return lines.join('\n')
}

/**
 * Render the current cart as a printable text block.
 *
 * @param {Array<object>} cart
 * @param {Array<object>} products
 * @returns {string}
 */
export function formatCart (cart, products) {
  if (cart.length === 0) {
    return 'Your cart is empty.'
  }
  const lines = ['Your cart:']
  for (const item of cart) {
    const product = products.find((candidate) => candidate.id === item.productId)
    const name = product ? product.name : `Product ${item.productId}`
    lines.push(`  ${item.quantity} x ${name} = ${formatPrice(item.totalPrice)}`)
  }
  return lines.join('\n')
}

/**
 * Render a receipt returned by `checkout`.
 *
 * @param {Array<{ name: string, quantity: number, totalPrice: number }>} receipt
 * @returns {string}
 */
export function formatReceipt (receipt) {
  const lines = ['Receipt:', '----------------------------------------']
  for (const line of receipt) {
    lines.push(`  ${line.quantity} x ${line.name} = ${formatPrice(line.totalPrice)}`)
  }
  lines.push('----------------------------------------')
  return lines.join('\n')
}
