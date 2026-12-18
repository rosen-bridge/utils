import JsonBigInt from '@rosen-bridge/json-bigint';
import { TokenMap } from '@rosen-bridge/tokens';

import { DecredRosenExtractor } from '../../../lib';
import { DecredTx } from '../../../lib/getRosenData/decred/types';
import { dcrAmountToAtoms } from '../../../lib/getRosenData/decred/utils';
import TestUtils from '../testUtils';
import * as testData from './testData';

describe('DecredRosenExtractor', () => {
  const tokenMap = new TokenMap();
  const wrappedTokenMap = new TokenMap();

  beforeAll(async () => {
    await tokenMap.updateConfigByJson(TestUtils.tokens);
    await wrappedTokenMap.updateConfigByJson(testData.wrappedDecimalsTokens);
  });

  describe('get', () => {
    /**
     * @target `DecredRosenExtractor.get` should extract RosenData from a valid DecredTx
     * @dependencies
     * @scenario
     * - serialize a valid version-0 Decred lock transaction
     * - invoke extractor.get
     * @expected
     * - returns the expected RosenData object
     */
    it('should extract RosenData from a valid Decred locking transaction', () => {
      const extractor = new DecredRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const result = extractor.get(JsonBigInt.stringify(testData.decredTxBase));
      expect(result).toStrictEqual(testData.expectedErgoRosenData);
    });

    /**
     * @target `DecredRosenExtractor.get` should handle swapped output ordering and multiple OP_RETURN outputs
     * @dependencies
     * @scenario
     * - place lock output before three OP_RETURN outputs where only the last OP_RETURN carries Rosen data
     * @expected
     * - extracts the expected RosenData
     */
    it('should support swapped output order and multiple OP_RETURN outputs', () => {
      const tx: DecredTx = {
        ...testData.decredTxBase,
        outputs: [
          {
            scriptPubKey: testData.lockScriptPubKey,
            scriptVersion: 0,
            value: 10000000n,
          },
          {
            scriptPubKey: testData.nonRosenOpReturnScript,
            scriptVersion: 0,
            value: 0n,
          },
          {
            scriptPubKey: testData.nonRosenOpReturnScript,
            scriptVersion: 0,
            value: 0n,
          },
          {
            scriptPubKey: testData.ergoOpReturnScript,
            scriptVersion: 0,
            value: 0n,
          },
        ],
      };
      const extractor = new DecredRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      expect(extractor.get(JsonBigInt.stringify(tx))).toStrictEqual(
        testData.expectedErgoRosenData,
      );
    });

    /**
     * @target `DecredRosenExtractor.get` should reject non-zero scriptVersion on lock output
     * @dependencies
     * @scenario
     * - set scriptVersion to 1 on the lock-script output
     * @expected
     * - returns undefined
     */
    it('should return undefined when lock output has non-zero scriptVersion', () => {
      const tx: DecredTx = {
        ...testData.decredTxBase,
        outputs: [
          testData.decredTxBase.outputs[0],
          { ...testData.decredTxBase.outputs[1], scriptVersion: 1 },
        ],
      };
      const extractor = new DecredRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      expect(extractor.get(JsonBigInt.stringify(tx))).toBeUndefined();
    });

    /**
     * @target `DecredRosenExtractor.get` should reject non-zero scriptVersion on OP_RETURN output
     * @dependencies
     * @scenario
     * - set scriptVersion to 1 on the OP_RETURN output
     * @expected
     * - returns undefined
     */
    it('should return undefined when OP_RETURN output has non-zero scriptVersion', () => {
      const tx: DecredTx = {
        ...testData.decredTxBase,
        outputs: [
          { ...testData.decredTxBase.outputs[0], scriptVersion: 1 },
          testData.decredTxBase.outputs[1],
        ],
      };
      const extractor = new DecredRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      expect(extractor.get(JsonBigInt.stringify(tx))).toBeUndefined();
    });

    it('should fail closed when scriptVersion or input index is null or non-numeric', () => {
      const extractor = new DecredRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const nullLockVersion = JSON.stringify({
        ...testData.decredTxBase,
        outputs: [
          {
            ...testData.decredTxBase.outputs[0],
            value: Number(testData.decredTxBase.outputs[0].value),
          },
          {
            ...testData.decredTxBase.outputs[1],
            value: Number(testData.decredTxBase.outputs[1].value),
            scriptVersion: null,
          },
        ],
      });
      const nullInputIndex = JSON.stringify({
        ...testData.decredTxBase,
        inputs: [{ txId: testData.decredTxBase.inputs[0].txId, index: null }],
        outputs: testData.decredTxBase.outputs.map((o) => ({
          ...o,
          value: Number(o.value),
        })),
      });
      expect(extractor.get(nullLockVersion)).toBeUndefined();
      expect(extractor.get(nullInputIndex)).toBeUndefined();
    });

    it('should normalize trailing fractional zeros and bound scientific exponents in dcrAmountToAtoms', () => {
      expect(dcrAmountToAtoms('1.0e-8')).toBe('1');
      expect(dcrAmountToAtoms('0.100000000')).toBe('10000000');
      expect(() => dcrAmountToAtoms('1e-9')).toThrow();
      expect(() => dcrAmountToAtoms('1e500000000')).toThrow(
        'Invalid DCR amount exponent',
      );
    });

    /**
     * @target `DecredRosenExtractor.get` should reject stake transactions and missing inputs
     * @dependencies
     * @scenario
     * - test transaction containing an OP_SSTX stake output and a transaction with empty inputs
     * @expected
     * - returns undefined for both
     */
    it('should return undefined for stake transactions or missing inputs', () => {
      const stakeTx: DecredTx = {
        ...testData.decredTxBase,
        outputs: [
          ...testData.decredTxBase.outputs,
          {
            scriptPubKey: testData.stakeSubmissionScript,
            scriptVersion: 0,
            value: 100000000n,
          },
        ],
      };
      const noInputTx: DecredTx = {
        ...testData.decredTxBase,
        inputs: [],
      };
      const extractor = new DecredRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      expect(extractor.get(JsonBigInt.stringify(stakeTx))).toBeUndefined();
      expect(extractor.get(JsonBigInt.stringify(noInputTx))).toBeUndefined();
    });

    /**
     * @target `DecredRosenExtractor.get` should respect storeRawData=false and wrap amount once
     * @dependencies
     * @scenario
     * - run extractor with storeRawData=false and a 6-decimal wrapped token map
     * @expected
     * - rawData is replaced with 'raw-data extraction is off' and 100000000 atoms wraps once to '1000000'
     */
    it('should honor storeRawData=false and apply wrapAmount exactly once', () => {
      const tx: DecredTx = {
        ...testData.decredTxBase,
        outputs: [
          testData.decredTxBase.outputs[0],
          { ...testData.decredTxBase.outputs[1], value: 100000000n },
        ],
      };
      const extractor = new DecredRosenExtractor(
        testData.lockAddress,
        wrappedTokenMap,
        undefined,
        false,
      );
      const res = extractor.get(JsonBigInt.stringify(tx));
      expect(res?.amount).toEqual('1000000');
      expect(res?.rawData).toEqual('raw-data extraction is off');
    });

    /**
     * @target `DecredRosenExtractor.get` should throw on invalid JSON input
     * @dependencies
     * @scenario
     * - pass malformed JSON string
     * @expected
     * - throws an Error
     */
    it('should throw on malformed JSON string', () => {
      const extractor = new DecredRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      expect(() => extractor.get('{not-json')).toThrow(Error);
    });
  });
});
