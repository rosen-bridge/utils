import {
  decodeDecredAddress,
  encodeDecredAddress,
  UnsupportedAddressError,
  validateDecredAddress,
} from '../lib';
import * as testData from './testData';

describe('encodeDecredAddress', () => {
  /**
   * @target `encodeDecredAddress` should encode mainnet Decred P2PKH (Ds...) address successfully
   * @dependencies
   * @scenario
   * - encode a mainnet Ds... address
   * - check returned hex output script
   * @expected
   * - returns the exact 25-byte version-0 P2PKH script hex
   */
  it('should encode mainnet Decred P2PKH address successfully', () => {
    const res = encodeDecredAddress(testData.p2pkhAddress);
    expect(res).toEqual(testData.encodedP2pkhAddress);
  });

  /**
   * @target `encodeDecredAddress` should encode mainnet Decred P2SH (Dc...) address successfully
   * @dependencies
   * @scenario
   * - encode a mainnet Dc... address
   * - check returned hex output script
   * @expected
   * - returns the exact 23-byte version-0 P2SH script hex
   */
  it('should encode mainnet Decred P2SH address successfully', () => {
    const res = encodeDecredAddress(testData.p2shAddress);
    expect(res).toEqual(testData.encodedP2shAddress);
  });

  /**
   * @target `encodeDecredAddress` should reject unsupported, testnet, foreign, and malformed addresses
   * @dependencies
   * @scenario
   * - pass each unsupported address variant (De, DS, Dk, Ts, Tc, bad checksum, BTC, Firo, empty)
   * @expected
   * - throws UnsupportedAddressError for every entry
   */
  it.each(Object.entries(testData.unsupportedAddresses))(
    'should throw UnsupportedAddressError for %s address',
    (_label, address) => {
      expect(() => encodeDecredAddress(address)).toThrow(
        UnsupportedAddressError,
      );
    },
  );
});

describe('decodeDecredAddress', () => {
  /**
   * @target `decodeDecredAddress` should decode P2PKH script to Ds... address (never Dc...)
   * @dependencies
   * @scenario
   * - decode a 25-byte P2PKH script hex
   * - verify exact Ds... address and prefix
   * @expected
   * - returns the original Ds... address, not a Dc... P2SH address
   */
  it('should decode P2PKH script to Ds... address and never Dc...', () => {
    const res = decodeDecredAddress(testData.encodedP2pkhAddress);
    expect(res).toEqual(testData.p2pkhAddress);
    expect(res.startsWith('Ds')).toBe(true);
    expect(res.startsWith('Dc')).toBe(false);
  });

  /**
   * @target `decodeDecredAddress` should decode P2SH script to Dc... address successfully
   * @dependencies
   * @scenario
   * - decode a 23-byte P2SH script hex
   * @expected
   * - returns the original Dc... address
   */
  it('should decode P2SH script to Dc... address successfully', () => {
    const res = decodeDecredAddress(testData.encodedP2shAddress);
    expect(res).toEqual(testData.p2shAddress);
    expect(res.startsWith('Dc')).toBe(true);
  });

  /**
   * @target `decodeDecredAddress` should round-trip encode and decode for Ds... and Dc... addresses
   * @dependencies
   * @scenario
   * - encode then decode both mainnet Ds... and Dc... addresses
   * @expected
   * - decode(encode(address)) equals the original address
   */
  it('should round-trip mainnet Ds and Dc addresses', () => {
    expect(
      decodeDecredAddress(encodeDecredAddress(testData.p2pkhAddress)),
    ).toEqual(testData.p2pkhAddress);
    expect(
      decodeDecredAddress(encodeDecredAddress(testData.p2shAddress)),
    ).toEqual(testData.p2shAddress);
  });

  /**
   * @target `decodeDecredAddress` should reject unsupported, stake, oversized, and malformed scripts
   * @dependencies
   * @scenario
   * - pass each unsupported script variant
   * @expected
   * - throws UnsupportedAddressError for every entry
   */
  it.each(Object.entries(testData.unsupportedScripts))(
    'should throw UnsupportedAddressError for %s script',
    (_label, script) => {
      expect(() => decodeDecredAddress(script)).toThrow(
        UnsupportedAddressError,
      );
    },
  );

  it('should throw UnsupportedAddressError for non-string runtime inputs', () => {
    expect(() => decodeDecredAddress(null as unknown as string)).toThrow(
      UnsupportedAddressError,
    );
    expect(() => decodeDecredAddress(undefined as unknown as string)).toThrow(
      UnsupportedAddressError,
    );
  });
});

describe('validateDecredAddress', () => {
  /**
   * @target `validateDecredAddress` should validate mainnet Ds... and Dc... addresses
   * @dependencies
   * @scenario
   * - validate valid P2PKH and P2SH mainnet Decred addresses
   * @expected
   * - does not throw
   */
  it('should validate mainnet Ds and Dc addresses successfully', () => {
    expect(() => validateDecredAddress(testData.p2pkhAddress)).not.toThrow();
    expect(() => validateDecredAddress(testData.p2shAddress)).not.toThrow();
  });

  /**
   * @target `validateDecredAddress` should reject unsupported and invalid addresses
   * @dependencies
   * @scenario
   * - validate unsupported address variants
   * @expected
   * - throws UnsupportedAddressError
   */
  it.each(Object.entries(testData.unsupportedAddresses))(
    'should throw UnsupportedAddressError for %s address',
    (_label, address) => {
      expect(() => validateDecredAddress(address)).toThrow(
        UnsupportedAddressError,
      );
    },
  );
});
