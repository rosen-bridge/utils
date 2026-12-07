import * as bitcoinLib from 'bitcoinjs-lib';

import { HANDSHAKE_CHAIN } from './const';
import { UnsupportedAddressError } from './types';

export const HANDSHAKE_NETWORK = {
  // Handshake network parameters
  messagePrefix: '\x18Handshake Signed Message:\n',
  bech32: 'hs',
  bip32: {
    public: 0x0488b21e,
    private: 0x0488ade4,
  },
  pubKeyHash: -1,
  scriptHash: -1,
  wif: -1,
};

const isV0WitnessScript = (script: Buffer): boolean =>
  script[0] === 0x00 &&
  (script.length === 22 || script.length === 34) &&
  script[1] === script.length - 2;

/**
 * encodes address of Handshake chain to hex string
 *  throws error if address is not a version 0 witness program
 * @param address
 */
export const encodeHandshakeAddress = (address: string): string => {
  const script = bitcoinLib.address.toOutputScript(address, HANDSHAKE_NETWORK);
  if (!isV0WitnessScript(script))
    throw new UnsupportedAddressError(HANDSHAKE_CHAIN, address);
  return script.toString('hex');
};

/**
 * decodes address of Handshake chain
 *  throws error if encoded address is not a version 0 witness program
 * @param address
 */
export const decodeHandshakeAddress = (encodedAddress: string): string => {
  // Buffer.from stops at the first character that is not hex
  const script = Buffer.from(encodedAddress, 'hex');
  if (script.length * 2 !== encodedAddress.length || !isV0WitnessScript(script))
    throw new UnsupportedAddressError(HANDSHAKE_CHAIN, encodedAddress);
  return bitcoinLib.address.fromOutputScript(script, HANDSHAKE_NETWORK);
};

/**
 * validates address of Handshake chain
 * @param address
 */
export const validateHandshakeAddress = (address: string): void => {
  encodeHandshakeAddress(address);
};
