export const LIMIT = 1n << 63n
export const DEFAULT_KEY = { p: '43', q: '59', e: '13' }
export const DEFAULT_CIPHER = '0981 0461'
export const TOY = {
  n: 1000036000099n,
  e: 65537n,
  ciphertext: '0614157364221 0502078796304 0031583460315',
}

export function modPow(base, exponent, modulus) {
  let result = 1n % modulus
  let power = base % modulus
  for (let remaining = exponent; remaining > 0n; remaining >>= 1n) {
    if (remaining & 1n) result = (result * power) % modulus
    power = (power * power) % modulus
  }
  return result
}

function gcd(a, b) {
  while (b !== 0n) [a, b] = [b, a % b]
  return a
}

function inverse(e, phi) {
  let [a, b] = [e, phi]
  let [s, t] = [1n, 0n]
  while (b !== 0n) {
    const quotient = a / b
    const remainder = a % b
    const coefficient = s - quotient * t
    a = b
    b = remainder
    s = t
    t = coefficient
  }
  return (s % phi + phi) % phi
}

export function isPrime(n) {
  if (n < 2n) return false
  for (const small of [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n]) {
    if (n % small === 0n) return n === small
  }

  let oddPart = n - 1n
  let shifts = 0
  while (!(oddPart & 1n)) {
    oddPart >>= 1n
    shifts++
  }

  // These Miller–Rabin bases are deterministic for unsigned 64-bit integers.
  for (const witness of [2n, 325n, 9375n, 28178n, 450775n, 9780504n, 1795265022n]) {
    const base = witness % n
    if (base === 0n) continue
    let power = modPow(base, oddPart, n)
    if (power === 1n || power === n - 1n) continue
    for (let i = 1; i < shifts && power !== n - 1n; i++) power = (power * power) % n
    if (power !== n - 1n) return false
  }
  return true
}

function readInteger(input, label) {
  const digits = input.trim()
  if (!/^\d+$/.test(digits)) throw new Error(label + ' must be a whole number written with digits.')
  const significant = digits.replace(/^0+(?=\d)/, '')
  if (significant.length > 19) throw new Error(label + ' must be less than 2⁶³.')
  const value = BigInt(significant)
  if (value >= LIMIT) throw new Error(label + ' must be less than 2⁶³.')
  return value
}

export function blockSize(n) {
  let k = 0
  for (let largest = 25n; k < 9 && largest < n; largest = largest * 100n + 25n) k++
  return k
}

export function generateKey(inputs) {
  const p = readInteger(inputs.p, 'p')
  const q = readInteger(inputs.q, 'q')
  const e = readInteger(inputs.e, 'e')
  const n = p * q
  if (n >= LIMIT) throw new Error('The modulus n = p × q must be less than 2⁶³.')
  if (!isPrime(p)) throw new Error('p must be prime.')
  if (!isPrime(q)) throw new Error('q must be prime.')
  if (p === q) throw new Error('p and q must be distinct primes.')
  const phi = (p - 1n) * (q - 1n)
  if (e <= 1n || e >= phi) throw new Error('Choose an exponent with 1 < e < φ(n).')
  if (gcd(e, phi) !== 1n) throw new Error('e and φ(n) must be coprime. Choose a different exponent.')
  return { p, q, e, n, phi, d: inverse(e, phi), k: blockSize(n) }
}

export function encryptText(message, { n, e, k }) {
  if (k === 0) throw new Error('The modulus must be greater than 25 to encode letters.')
  const clean = message.replace(/[^A-Za-z]/g, '').toUpperCase()
  if (!clean) throw new Error('Enter a message with at least one letter from A to Z.')
  const padding = 'X'.repeat((k - clean.length % k) % k)
  const padded = clean + padding
  const width = n.toString().length
  const blocks = []
  for (let offset = 0; offset < padded.length; offset += k) {
    const letters = padded.slice(offset, offset + k)
    const pairs = Array.from(letters, letter => String(letter.charCodeAt(0) - 65).padStart(2, '0'))
    const numeric = BigInt(pairs.join(''))
    const cipher = modPow(numeric, e, n).toString().padStart(width, '0')
    blocks.push({ letters, pairs, numeric, cipher })
  }
  return { clean, padding, blocks, ciphertext: blocks.map(block => block.cipher).join(' ') }
}

export function readPrivateKey(nText, dText) {
  const n = readInteger(nText, 'n')
  const d = readInteger(dText, 'd')
  if (n <= 25n) throw new Error('The modulus n must be greater than 25.')
  if (d === 0n) throw new Error('The private exponent d must be positive.')
  return { n, d }
}

export function decryptText(ciphertext, { n, d }) {
  const k = blockSize(n)
  const trimmed = ciphertext.replace(/^ +| +$/g, '')
  if (!/^\d+(?: +\d+)*$/.test(trimmed)) throw new Error('Enter decimal ciphertext blocks separated by spaces.')
  const blocks = trimmed.split(/ +/).map((cipher, index) => {
    const numericCipher = BigInt(cipher)
    if (numericCipher >= n) throw new Error('Ciphertext block ' + (index + 1) + ' must be smaller than n.')
    const numeric = modPow(numericCipher, d, n)
    let remaining = numeric
    const pairs = Array(k)
    const letters = Array(k)
    for (let position = k - 1; position >= 0; position--) {
      const value = remaining % 100n
      if (value > 25n) throw new Error('Block ' + (index + 1) + ' decoded to ' + value + ' (> 25). Check the key and ciphertext.')
      pairs[position] = value.toString().padStart(2, '0')
      letters[position] = String.fromCharCode(65 + Number(value))
      remaining /= 100n
    }
    if (remaining !== 0n) throw new Error('Block ' + (index + 1) + ' exceeds the decoded block width. Check the key and ciphertext.')
    return { cipher, numeric, pairs, letters: letters.join('') }
  })
  return { k, blocks, plaintext: blocks.map(block => block.letters).join('') }
}
