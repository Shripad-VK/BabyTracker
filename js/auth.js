// js/auth.js
const XOR_KEY = 0x5A;

function xorDecode(base64Str) {
  const binary = atob(base64Str);
  let out = '';
  for (let i = 0; i < binary.length; i++) {
    out += String.fromCharCode(binary.charCodeAt(i) ^ XOR_KEY);
  }
  return out;
}

async function verifyLogin(role, inputPassword) {
  const res = await fetch('assets/config.dat');
  const text = await res.text();
  const lines = text.trim().split('\n');
  for (const line of lines) {
    const [r, encoded] = line.split(':');
    if (r === role && xorDecode(encoded) === inputPassword) {
      return true;
    }
  }
  return false;
}