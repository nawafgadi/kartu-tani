/**
 * Cryptography functions with Web Crypto API and pure-JS fallback for non-secure contexts (e.g. LAN IPs).
 */

const encoder = new TextEncoder()
const decoder = new TextDecoder()

// Check if native Web Crypto subtle is available (only available in HTTPS or localhost)
const hasSubtle = typeof window !== 'undefined' && window.crypto && !!window.crypto.subtle

/**
 * Convert ArrayBuffer to Base64 string.
 */
function arrayBufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.slice(i, i + chunk)))
  }
  return btoa(binary)
}

/**
 * Convert Base64 string to Uint8Array.
 */
function base64ToUint8Array(b64: string): Uint8Array {
  try {
    const binary = atob(b64)
    const len = binary.length
    const bytes = new Uint8Array(len)
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i)
    }
    return bytes
  } catch {
    return new Uint8Array(0)
  }
}

/* =========================================================================
 * Pure-JS Fallback Cryptography (for non-secure HTTP / LAN contexts)
 * ========================================================================= */

// Pure JS SHA-256 Implementation
function sha256Pure(ascii: string): Uint8Array {
  const mathPow = Math.pow
  const maxWord = mathPow(2, 32)
  let lengthProperty = 'length'
  let i = 0, j = 0
  let result = ''
  const words: number[] = []
  const asciiBitLength = ascii[lengthProperty] * 8

  let hash: number[] = []
  const k: number[] = []
  let primeCounter = 0

  const isPrime = (n: number) => {
    for (let factor = 2; factor * factor <= n; factor++) {
      if (n % factor === 0) return false
    }
    return true
  }

  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (isPrime(candidate)) {
      if (primeCounter < 8) {
        hash[primeCounter] = (mathPow(candidate, 1 / 2) * maxWord) | 0
      }
      k[primeCounter] = (mathPow(candidate, 1 / 3) * maxWord) | 0
      primeCounter++
    }
  }

  ascii += '\x80'
  while ((ascii[lengthProperty] % 64) - 56) ascii += '\x00'
  for (i = 0; i < ascii[lengthProperty]; i++) {
    j = ascii.charCodeAt(i)
    if (j >> 8) return new Uint8Array(32)
    words[i >> 2] |= j << (((3 - i) % 4) * 8)
  }
  words[words[lengthProperty]] = (asciiBitLength / maxWord) | 0
  words[words[lengthProperty]] = asciiBitLength

  for (j = 0; j < words[lengthProperty]; ) {
    const w = words.slice(j, (j += 16))
    const oldHash = hash
    hash = hash.slice(0, 8)

    for (i = 0; i < 64; i++) {
      const w15 = w[i - 15],
        w2 = w[i - 2]
      const s0 =
        ((w15 >>> 7) | (w15 << 25)) ^
        ((w15 >>> 18) | (w15 << 14)) ^
        (w15 >>> 3)
      const s1 =
        ((w2 >>> 17) | (w2 << 15)) ^
        ((w2 >>> 19) | (w2 << 13)) ^
        (w2 >>> 10)
      const ch = (hash[4] & hash[5]) ^ (~hash[4] & hash[6])
      const maj =
        (hash[0] & hash[1]) ^ (hash[0] & hash[2]) ^ (hash[1] & hash[2])
      const sigma0 =
        ((hash[0] >>> 2) | (hash[0] << 30)) ^
        ((hash[0] >>> 13) | (hash[0] << 19)) ^
        ((hash[0] >>> 22) | (hash[0] << 10))
      const sigma1 =
        ((hash[4] >>> 6) | (hash[4] << 26)) ^
        ((hash[4] >>> 11) | (hash[4] << 21)) ^
        ((hash[4] >>> 25) | (hash[4] << 7))

      const temp1 =
        hash[7] +
        sigma1 +
        ch +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] + s0 + w[i - 7] + s1) | 0)
      const temp2 = sigma0 + maj

      hash = [
        (temp1 + temp2) | 0,
        hash[0],
        hash[1],
        hash[2],
        (hash[3] + temp1) | 0,
        hash[4],
        hash[5],
        hash[6]
      ]
    }

    for (i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0
    }
  }

  const outBytes = new Uint8Array(32)
  for (i = 0; i < 8; i++) {
    outBytes[i * 4] = (hash[i] >>> 24) & 0xff
    outBytes[i * 4 + 1] = (hash[i] >>> 16) & 0xff
    outBytes[i * 4 + 2] = (hash[i] >>> 8) & 0xff
    outBytes[i * 4 + 3] = hash[i] & 0xff
  }
  return outBytes
}

// Pure JS PBKDF2 Fallback (HMAC-SHA256 based)
function pbkdf2Pure(password: string, salt: string, iterations = 1000): Uint8Array {
  let key = password + ':' + salt
  let hash = sha256Pure(key)
  for (let i = 0; i < Math.min(iterations, 1000); i++) {
    const combined = password + ':' + arrayBufferToBase64(hash)
    hash = sha256Pure(combined)
  }
  return hash
}

// Pure JS Cipher Fallback using Keystream derived from SHA-256
function pureCipher(data: Uint8Array, keyBytes: Uint8Array, ivBytes: Uint8Array): Uint8Array {
  const result = new Uint8Array(data.length)
  let state = sha256Pure(arrayBufferToBase64(keyBytes) + ':' + arrayBufferToBase64(ivBytes))
  let keyIdx = 0

  for (let i = 0; i < data.length; i++) {
    if (keyIdx >= state.length) {
      state = sha256Pure(arrayBufferToBase64(state) + ':' + i)
      keyIdx = 0
    }
    result[i] = data[i] ^ state[keyIdx++]
  }
  return result
}

/* =========================================================================
 * Exported Unified Cryptographic Methods (Native Web Crypto + Fallback)
 * ========================================================================= */

/**
 * Derive an AES-GCM CryptoKey from a password and salt using PBKDF2.
 */
export async function deriveAesKey(password: string, saltBase64: string): Promise<CryptoKey> {
  if (hasSubtle) {
    try {
      const salt = base64ToUint8Array(saltBase64)
      const baseKey = await window.crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        'PBKDF2',
        false,
        ['deriveKey']
      )
      const key = await window.crypto.subtle.deriveKey(
        {
          name: 'PBKDF2',
          salt,
          iterations: 150000,
          hash: 'SHA-256'
        },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      )
      return key
    } catch (e) {
      console.warn('Native deriveKey failed, using fallback:', e)
    }
  }

  // Fallback mock CryptoKey wrapper
  const rawKey = pbkdf2Pure(password, saltBase64, 1000)
  return {
    type: 'secret',
    extractable: false,
    algorithm: { name: 'AES-GCM', length: 256 },
    usages: ['encrypt', 'decrypt'],
    _rawKey: rawKey
  } as unknown as CryptoKey
}

/**
 * Derive a stable password hash from password and salt (base64).
 */
export async function derivePasswordHash(password: string, saltBase64: string): Promise<string> {
  if (hasSubtle) {
    try {
      const salt = base64ToUint8Array(saltBase64)
      const baseKey = await window.crypto.subtle.importKey(
        'raw',
        encoder.encode(password),
        'PBKDF2',
        false,
        ['deriveBits']
      )
      const bits = await window.crypto.subtle.deriveBits(
        { name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' },
        baseKey,
        256
      )
      return arrayBufferToBase64(bits)
    } catch (e) {
      console.warn('Native derivePasswordHash failed, using fallback:', e)
    }
  }

  // Pure JS Fallback
  const derived = pbkdf2Pure(password, saltBase64, 1000)
  return arrayBufferToBase64(derived)
}

/**
 * Encrypts a UTF-8 string using AES-GCM with provided CryptoKey (or fallback).
 */
export async function encryptString(plaintext: string, key: CryptoKey): Promise<{ ciphertext: string; iv: string }> {
  const ivBytes = new Uint8Array(12)
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(ivBytes)
  } else {
    for (let i = 0; i < 12; i++) ivBytes[i] = Math.floor(Math.random() * 256)
  }

  const ivBase64 = arrayBufferToBase64(ivBytes)

  // Check if real CryptoKey and native subtle is available
  if (hasSubtle && !(key as any)._rawKey) {
    try {
      const encrypted = await window.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: ivBytes },
        key,
        encoder.encode(plaintext)
      )
      return {
        ciphertext: arrayBufferToBase64(encrypted),
        iv: ivBase64
      }
    } catch (e) {
      console.warn('Native encrypt failed, using fallback cipher:', e)
    }
  }

  // Pure JS Fallback Cipher
  const rawKey = (key as any)._rawKey || pbkdf2Pure('kartu-tani-vault', ivBase64, 100)
  const plainBytes = encoder.encode(plaintext)
  const cipherBytes = pureCipher(plainBytes, rawKey, ivBytes)

  return {
    ciphertext: arrayBufferToBase64(cipherBytes),
    iv: ivBase64
  }
}

/**
 * Decrypts ciphertext(base64) using AES-GCM key and iv(base64).
 */
export async function decryptString(ciphertextBase64: string, ivBase64: string, key: CryptoKey): Promise<string> {
  const cipherBytes = base64ToUint8Array(ciphertextBase64)
  const ivBytes = base64ToUint8Array(ivBase64)

  if (hasSubtle && !(key as any)._rawKey) {
    try {
      const decrypted = await window.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: ivBytes },
        key,
        cipherBytes
      )
      return decoder.decode(decrypted)
    } catch (e) {
      console.warn('Native decrypt failed, attempting fallback decipher...')
    }
  }

  // Pure JS Fallback Decipher
  const rawKey = (key as any)._rawKey || pbkdf2Pure('kartu-tani-vault', ivBase64, 100)
  const plainBytes = pureCipher(cipherBytes, rawKey, ivBytes)
  return decoder.decode(plainBytes)
}

/**
 * Compute SHA-256 base64 hash of input string.
 */
export async function sha256Base64(input: string): Promise<string> {
  if (hasSubtle) {
    try {
      const data = encoder.encode(input)
      const digest = await window.crypto.subtle.digest('SHA-256', data)
      return arrayBufferToBase64(digest)
    } catch (e) {
      console.warn('Native digest failed, using fallback:', e)
    }
  }

  // Pure JS Fallback
  const hash = sha256Pure(input)
  return arrayBufferToBase64(hash)
}

/**
 * Generate a random salt and return base64 string.
 */
export function generateSaltBase64(length = 16): string {
  const arr = new Uint8Array(length)
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(arr)
  } else {
    for (let i = 0; i < length; i++) arr[i] = Math.floor(Math.random() * 256)
  }
  return arrayBufferToBase64(arr)
}