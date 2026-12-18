import { UnsupportedChainError, encodeAddress } from '../lib';

describe('encodeAddress', () => {
  /**
   * @target `encodeAddress` should throw error when chain is not supported
   * @dependencies
   * @scenario
   * - run test & check thrown exception
   * @expected
   * - it should throw UnsupportedChain error
   */
  it('should throw error when chain is not supported', () => {
    expect(() => {
      encodeAddress('unsupported-chain', 'address');
    }).toThrow(UnsupportedChainError);
  });

  /**
   * @target `encodeAddress` should dispatch decred address encoding
   * @dependencies
   * @scenario
   * - encode a mainnet Decred Ds... address via encodeAddress
   * @expected
   * - returns the expected 25-byte P2PKH output script hex
   */
  it('should encode decred address successfully', () => {
    expect(
      encodeAddress('decred', 'DsXq4M3jwnjrRtpnaCrVjqcxyGZKgdmv4Yf'),
    ).toEqual('76a9144b4cf1e999b585d811a77846f8fda6d3f643b0a288ac');
  });
});
