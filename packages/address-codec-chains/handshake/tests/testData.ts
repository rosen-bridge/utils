export const handshakeAddress = 'hs1qvq4029zf8zvms3pw6t9znju5wqte3hpykr8q3s';
export const invalidHandshakeAddress =
  'bc1qkgp89fjerymm5ltg0hygnumr0m2qa7n22gyw6h';
export const encodedHandshakeAddress =
  '0014602af514493899b8442ed2ca29cb94701798dc24';
export const longEncodedAddress =
  '001122334455667788990011223344556677889900112233445566778899001122334455667788990011223344556677889900112233445566778899aabb';
export const wshHandshakeAddress =
  'hs1qpyysjzgfpyysjzgfpyysjzgfpyysjzgfpyysjzgfpyysjzgfpyysawxk6u';
export const encodedWshHandshakeAddress =
  '00200909090909090909090909090909090909090909090909090909090909090909';
export const v2HandshakeAddress = 'hs1zqurswpc8qurswpc8qurswpc8qurswpc8qs5248';
export const v2EncodedHandshakeAddress = Buffer.concat([
  Buffer.from([0x52, 20]),
  Buffer.alloc(20, 7),
]).toString('hex');
export const nonHexSuffixEncodedAddress =
  encodedHandshakeAddress + 'z'.repeat(78);
export const oddLengthEncodedAddress = encodedHandshakeAddress + '0';
