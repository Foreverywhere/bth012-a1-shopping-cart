import readline from 'node:readline'
import { stdin as input, stdout as output } from 'node:process'
import { createInitialProducts } from './products.js'
import { runShoppingSession } from './session.js'

/**
 * Promise-based wrapper around Node's built-in readline module.
 *
 * The readline interface is consumed through its async iterator, so the session
 * works both in an interactive terminal and when answers are piped into the
 * process. `ask()` resolves with `null` once the input stream is exhausted.
 */
function createConsolePrompt () {
  const rl = readline.createInterface({
    input,
    output,
    terminal: Boolean(input.isTTY && output.isTTY)
  })
  const iterator = rl[Symbol.asyncIterator]()
  let exhausted = false

  return {
    async ask (question) {
      if (exhausted) {
        return null
      }
      output.write(question)
      const { value, done } = await iterator.next()
      if (done) {
        exhausted = true
        output.write('\n')
        return null
      }
      return value
    },
    close () {
      rl.close()
    }
  }
}

async function main () {
  const prompt = createConsolePrompt()
  try {
    await runShoppingSession(createInitialProducts(), {
      ask: prompt.ask,
      say: (line) => console.log(line)
    })
  } finally {
    prompt.close()
  }
}

main()
