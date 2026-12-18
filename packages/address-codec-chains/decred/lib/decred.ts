import {
  classifyScript,
  decodeAddress,
  mainnet,
  payToPubKeyHashScript,
  payToScriptHashScript,
  pubKeyHashAddress,
  scriptHashAddress,
} from 'dcr-ts';

import { DECRED_CHAIN } from './const';
import { UnsupportedAddressError } from './types';

const MAX_ENCODED_ADDRESS_BYTES = 60;
const HEX_REGEX = /^[0-9a-f]+$/i;

/**
 * converts a byte array into lowercase hex without a 0x prefix
 * @param bytes byte buffer to encode
 */
const bytesToHex = (bytes: Uint8Array): string =>
  Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('hex');

/**
 * converts an even-length hex string into bytes, rejecting invalid or oversized inputs
 * @param hex hex string without 0x prefix
 */
const hexToBytes = (hex: string): Uint8Array => {
  if (
    typeof hex !== 'string' ||
    hex.length === 0 ||
    hex.length % 2 !== 0 ||
    !HEX_REGEX.test(hex) ||
    hex.length / 2 > MAX_ENCODED_ADDRESS_BYTES
  ) {
    throw new UnsupportedAddressError(DECRED_CHAIN, String(hex));
  }
  return Buffer.from(hex, 'hex');
};

/**
 * decodes and validates a supported mainnet Decred P2PKH (Ds...) or P2SH (Dc...) address once
 * @param address mainnet Decred Base58Check address
 */
const decodeSupportedMainnetAddress = (
  address: string,
): { kind: 'pubkeyhash-ecdsa' | 'scripthash'; hash: Uint8Array } => {
  try {
    const decoded = decodeAddress(address, mainnet);
    if (decoded.kind !== 'pubkeyhash-ecdsa' && decoded.kind !== 'scripthash') {
      throw new UnsupportedAddressError(
        DECRED_CHAIN,
        address,
        `unsupported address kind [${decoded.kind}]`,
      );
    }
    return { kind: decoded.kind, hash: decoded.hash };
  } catch (e) {
    if (e instanceof UnsupportedAddressError) {
      throw e;
    }
    throw new UnsupportedAddressError(
      DECRED_CHAIN,
      address,
      e instanceof Error ? e.message : String(e),
    );
  }
};

/**
 * encodes a mainnet Decred P2PKH (Ds...) or P2SH (Dc...) address to its version-0 output script hex
 * @param address mainnet Decred Base58Check address
 */
export const encodeDecredAddress = (address: string): string => {
  const decoded = decodeSupportedMainnetAddress(address);
  const script =
    decoded.kind === 'pubkeyhash-ecdsa'
      ? payToPubKeyHashScript(decoded.hash)
      : payToScriptHashScript(decoded.hash);
  return bytesToHex(script);
};

/**
 * decodes a version-0 Decred P2PKH or P2SH output script hex to its mainnet Base58Check address
 * @param encodedAddress lowercase or uppercase hex string of the output script
 */
export const decodeDecredAddress = (encodedAddress: string): string => {
  const script = hexToBytes(encodedAddress);
  const classified = classifyScript(script);
  if (
    !classified ||
    (classified.kind !== 'pubkeyhash-ecdsa' && classified.kind !== 'scripthash')
  ) {
    throw new UnsupportedAddressError(
      DECRED_CHAIN,
      encodedAddress,
      `unsupported script kind [${classified?.kind ?? 'unknown'}]`,
    );
  }
  return classified.kind === 'pubkeyhash-ecdsa'
    ? pubKeyHashAddress(classified.hash, mainnet)
    : scriptHashAddress(classified.hash, mainnet);
};

/**
 * validates that a string is a supported mainnet Decred P2PKH (Ds...) or P2SH (Dc...) address
 * @param address mainnet Decred Base58Check address
 */
export const validateDecredAddress = (address: string): void => {
  decodeSupportedMainnetAddress(address);
};
