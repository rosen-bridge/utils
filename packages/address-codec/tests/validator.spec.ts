import {
  decodeAddress,
  encodeAddress,
  UnsupportedChainError,
  validateAddress,
} from '../lib';

describe('validateAddress', () => {
  /**
   * @target `validateAddress` should throw error when chain is not supported
   * @dependencies
   * @scenario
   * - run test with unsupported chain names including Object.prototype keys
   * @expected
   * - it should throw UnsupportedChain error
   */
  it('should throw error when chain is not supported', () => {
    for (const badChain of [
      'unsupported-chain',
      'constructor',
      'toString',
      '__proto__',
    ]) {
      expect(() => {
        validateAddress(badChain, '0011223344');
      }).toThrow(UnsupportedChainError);
      expect(() => {
        encodeAddress(badChain, '0011223344');
      }).toThrow(UnsupportedChainError);
      expect(() => {
        decodeAddress(badChain, '0011223344');
      }).toThrow(UnsupportedChainError);
    }
  });

  /**
   * @target `validateAddress` should dispatch decred address validation
   * @dependencies
   * @scenario
   * - validate a mainnet Decred Ds... address via validateAddress
   * @expected
   * - does not throw
   */
  it('should validate decred address successfully', () => {
    expect(() => {
      validateAddress('decred', 'DsXq4M3jwnjrRtpnaCrVjqcxyGZKgdmv4Yf');
    }).not.toThrow();
  });
});
