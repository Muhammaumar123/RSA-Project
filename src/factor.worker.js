import { TOY, decryptText, generateKey } from './rsa.js'

self.onmessage = () => {
  let divisor = 2n
  function checkBatch() {
    try {
      const stop = divisor + 12500n
      for (; divisor < stop && divisor * divisor <= TOY.n; divisor++) {
        if (TOY.n % divisor === 0n) {
          const q = TOY.n / divisor
          const key = generateKey({ p: String(divisor), q: String(q), e: String(TOY.e) })
          const result = decryptText(TOY.ciphertext, key)
          self.postMessage({ key, plaintext: result.plaintext, divisor })
          return
        }
      }
      if (divisor * divisor > TOY.n) {
        self.postMessage({ error: 'No factors found.' })
        return
      }
      self.postMessage({ divisor: divisor - 1n })
      setTimeout(checkBatch, 22)
    } catch (error) {
      self.postMessage({ error: error.message })
    }
  }
  checkBatch()
}
