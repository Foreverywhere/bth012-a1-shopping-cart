/**
 * Product catalogue for the Command Line Shopping Cart.
 *
 * Every session receives a fresh copy from this factory, because checkout
 * mutates `quantityAvailable` on the product objects it is given.
 *
 * Assumption: product ids are positive integers and are unique.
 */
export function createInitialProducts () {
  return [
    {
      id: 1,
      name: 'Mechanical Keyboard',
      description: 'Tactile 75% keyboard with hot-swap switches',
      price: 89.99,
      quantityAvailable: 5
    },
    {
      id: 2,
      name: 'Wireless Mouse',
      description: 'Ergonomic mouse with a 2.4 GHz receiver',
      price: 24.5,
      quantityAvailable: 10
    },
    {
      id: 3,
      name: 'USB-C Hub',
      description: 'Seven-port hub with HDMI and a card reader',
      price: 35,
      quantityAvailable: 3
    },
    {
      id: 4,
      name: 'Monitor Stand',
      description: 'Adjustable aluminium stand with a cable tray',
      price: 45.25,
      quantityAvailable: 2
    },
    {
      id: 5,
      name: 'HD Webcam',
      description: '1080p webcam with dual microphones',
      price: 59.99,
      quantityAvailable: 0
    }
  ]
}
