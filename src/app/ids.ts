const ALPHABET = 'abcdefghijklmnopqrstuvwxyz0123456789'
export function randomId(size = 12): string {
  return [...crypto.getRandomValues(new Uint8Array(size))].map((b) => ALPHABET[b % 36]).join('')
}
