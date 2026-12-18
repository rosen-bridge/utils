import {
  dcrAmountToAtoms,
  isNonRegularInput,
  isStakeOrTreasuryScript,
  parseOpReturn,
  parseOpReturnData,
} from '../../../lib/getRosenData/decred/utils';
import * as testData from './testData';

describe('Decred rosen-extractor utils', () => {
  describe('parseOpReturnData', () => {
    /**
     * @target `parseOpReturnData` should parse direct pushes up to 75 bytes (OP_DATA_75)
     * @dependencies
     * @scenario
     * - construct a canonical 75-byte payload pushed with 0x4b
     * - call parseOpReturnData
     * @expected
     * - returns the exact 75-byte hex payload
     */
    it('should parse direct push at the 75-byte boundary', () => {
      const payload = 'ab'.repeat(75);
      const script = `6a4b${payload}`;
      expect(parseOpReturnData(script)).toEqual(payload);
    });

    /**
     * @target `parseOpReturnData` should parse OP_PUSHDATA1 payloads from 76 to 255 bytes
     * @dependencies
     * @scenario
     * - construct canonical 76-byte and 255-byte OP_PUSHDATA1 scripts
     * - call parseOpReturnData
     * @expected
     * - returns the exact hex payloads
     */
    it('should parse OP_PUSHDATA1 payloads (76 and 255 bytes)', () => {
      const payload76 = 'cd'.repeat(76);
      expect(parseOpReturnData(`6a4c4c${payload76}`)).toEqual(payload76);

      const payload255 = 'ef'.repeat(255);
      expect(parseOpReturnData(`6a4cff${payload255}`)).toEqual(payload255);
    });

    /**
     * @target `parseOpReturnData` should parse OP_PUSHDATA2 payload at the 256-byte limit
     * @dependencies
     * @scenario
     * - construct a canonical 256-byte OP_PUSHDATA2 script (0x6a 0x4d 0x00 0x01 ...)
     * - call parseOpReturnData
     * @expected
     * - returns the exact 256-byte hex payload
     */
    it('should parse OP_PUSHDATA2 payload at the 256-byte boundary', () => {
      const payload256 = '12'.repeat(256);
      expect(parseOpReturnData(`6a4d0001${payload256}`)).toEqual(payload256);
    });

    /**
     * @target `parseOpReturnData` should reject payloads exceeding 256 bytes and non-canonical pushes
     * @dependencies
     * @scenario
     * - pass 257-byte OP_PUSHDATA2, non-canonical OP_PUSHDATA1 for 4 bytes, non-canonical OP_PUSHDATA2 for 80 bytes, and trailing opcode bytes
     * @expected
     * - throws an error for every case
     */
    it('should reject >256-byte payloads, non-canonical pushes, and trailing bytes', () => {
      const payload257 = '12'.repeat(257);
      expect(() => parseOpReturnData(`6a4d0101${payload257}`)).toThrow();
      // Non-canonical OP_PUSHDATA1 for 4-byte payload
      expect(() => parseOpReturnData('6a4c04deadbeef')).toThrow();
      // Non-canonical OP_PUSHDATA2 for 80-byte payload
      expect(() => parseOpReturnData(`6a4d5000${'aa'.repeat(80)}`)).toThrow();
      // Trailing bytes after valid push
      expect(() => parseOpReturnData('6a04deadbeef00')).toThrow();
      // Non-OP_RETURN script
      expect(() => parseOpReturnData(testData.lockScriptPubKey)).toThrow();
      // Odd-length / invalid hex
      expect(() => parseOpReturnData('6a0')).toThrow();
      expect(() => parseOpReturnData('6azz')).toThrow();
    });
  });

  describe('parseOpReturn', () => {
    /**
     * @target `parseOpReturn` should decode Decred Ds... and Dc... destination addresses
     * @dependencies
     * @scenario
     * - parse OP_RETURN scripts targeting chain index 10 (decred) with Ds... and Dc... scripts
     * @expected
     * - returns toChain='decred' and the exact decoded mainnet Decred addresses
     */
    it('should decode Decred as destination chain for Ds and Dc addresses', () => {
      expect(parseOpReturn(testData.decredP2pkhOpReturnScript)).toStrictEqual({
        toChain: 'decred',
        toAddress: testData.decredP2pkhDestAddress,
        bridgeFee: '10000000',
        networkFee: '10000',
      });

      expect(parseOpReturn(testData.decredP2shOpReturnScript)).toStrictEqual({
        toChain: 'decred',
        toAddress: testData.decredP2shDestAddress,
        bridgeFee: '10000000',
        networkFee: '10000',
      });
    });
  });

  describe('dcrAmountToAtoms', () => {
    /**
     * @target `dcrAmountToAtoms` should handle floats, scientific notation, and decimal strings
     * @dependencies
     * @scenario
     * - convert 1e-7, 1e-8, 0, 12.3456789, '1e-7', and '21000000.00000000'
     * @expected
     * - returns exact atom strings without scientific notation errors
     */
    it('should convert numbers, scientific notation, and decimal strings accurately', () => {
      expect(dcrAmountToAtoms(1e-7)).toEqual('10');
      expect(dcrAmountToAtoms(1e-8)).toEqual('1');
      expect(dcrAmountToAtoms(0)).toEqual('0');
      expect(dcrAmountToAtoms(12.3456789)).toEqual('1234567890');
      expect(dcrAmountToAtoms('1e-7')).toEqual('10');
      expect(dcrAmountToAtoms('1.5e-5')).toEqual('1500');
      expect(dcrAmountToAtoms('21000000.00000000')).toEqual('2100000000000000');
    });

    /**
     * @target `dcrAmountToAtoms` should reject negative and non-finite amounts
     * @dependencies
     * @scenario
     * - pass negative numbers, NaN, Infinity, and negative strings
     * @expected
     * - throws an error
     */
    it('should reject negative, non-finite, sub-atom, and oversized values', () => {
      expect(() => dcrAmountToAtoms(-1)).toThrow();
      expect(() => dcrAmountToAtoms(Number.NaN)).toThrow();
      expect(() => dcrAmountToAtoms(Number.POSITIVE_INFINITY)).toThrow();
      expect(() => dcrAmountToAtoms(1.4e-8)).toThrow();
      expect(() => dcrAmountToAtoms(21_000_001)).toThrow();
      expect(() => dcrAmountToAtoms('0.000000014')).toThrow();
      expect(() => dcrAmountToAtoms('1e20')).toThrow();
      expect(() => dcrAmountToAtoms('-0.1')).toThrow();
      expect(() => dcrAmountToAtoms('')).toThrow();
    });
  });

  describe('isStakeOrTreasuryScript and isNonRegularInput', () => {
    it('should classify stake (0xba..0xbd) and treasury (0xc1..0xc3) opcodes without rejecting OP_SHA256 (0xc0)', () => {
      for (const prefix of ['ba', 'bb', 'bc', 'bd', 'c1', 'c2', 'c3']) {
        expect(isStakeOrTreasuryScript(`${prefix}76a914`)).toBe(true);
      }
      expect(isStakeOrTreasuryScript('c076a914')).toBe(false);
      expect(isStakeOrTreasuryScript('76a914')).toBe(false);
    });

    it('should reject NaN, fractional, negative, and non-numeric vin.vout values', () => {
      expect(
        isNonRegularInput({ txid: '11'.repeat(32), vout: 0, sequence: 0 }),
      ).toBe(false);
      expect(
        isNonRegularInput({
          txid: '11'.repeat(32),
          vout: 'abc' as unknown as number,
          sequence: 0,
        }),
      ).toBe(true);
      expect(
        isNonRegularInput({ txid: '11'.repeat(32), vout: 1.5, sequence: 0 }),
      ).toBe(true);
      expect(
        isNonRegularInput({
          txid: '11'.repeat(32),
          vout: Number.NaN,
          sequence: 0,
        }),
      ).toBe(true);
    });
  });
});
