import { UnsupportedChainError, decodeAddress } from '../lib';

describe('decodeAddress', () => {
  /**
   * @target `decodeAddress` should throw error when chain is not supported
   * @dependencies
   * @scenario
   * - run test & check thrown exception
   * @expected
   * - it should throw UnsupportedChain error
   */
  it('should throw error when chain is not supported', () => {
    expect(() => {
      decodeAddress('unsupported-chain', '0011223344');
    }).toThrow(UnsupportedChainError);
  });

  /**
   * @target `decodeAddress` should dispatch decred address decoding
   * @dependencies
   * @scenario
   * - decode a mainnet Decred P2PKH output script hex via decodeAddress
   * @expected
   * - returns the expected Ds... address
   */
  it('should decode decred address successfully', () => {
    expect(
      decodeAddress(
        'decred',
        '76a9144b4cf1e999b585d811a77846f8fda6d3f643b0a288ac',
      ),
    ).toEqual('DsXq4M3jwnjrRtpnaCrVjqcxyGZKgdmv4Yf');
  });
});
