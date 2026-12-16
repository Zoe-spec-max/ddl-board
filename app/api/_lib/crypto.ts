const digits = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // 32 symbols

export function randomId(size = 10) {
  const bytes = crypto.getRandomValues(new Uint8Array(size));
  return Array.from(bytes, (byte) => digits[byte & 31]).join("");
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function digest(salt: Uint8Array, code: string) {
  const input = new Uint8Array([...salt, ...new TextEncoder().encode(code)]);
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", input)));
}

export async function createCode() {
  const editCode = randomId(26);
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await digest(salt, editCode);
  return { editCode, stored: `sha256$${hex(salt)}$${hash}` };
}

export async function matches(stored: string, code: string) {
  const parts = /^sha256\$([\da-f]{32})\$([\da-f]{64})$/.exec(stored);
  if (!parts) return false;
  const [, salt, expected] = parts;
  const bytes = Uint8Array.from(salt.match(/../g)!, (pair) => parseInt(pair, 16));
  const actual = await digest(bytes, code);
  // 固定比较全部 64 位，不在第一个差异处退出。
  let diff = 0;
  for (let i = 0; i < 64; i++) {
    diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  }
  return diff === 0;
}
