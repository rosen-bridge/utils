import JsonBigInt from '@rosen-bridge/json-bigint';
import { TokenMap } from '@rosen-bridge/tokens';

import { HandshakeRosenExtractor } from '../../../lib';
import { ERGO_CHAIN, CARDANO_CHAIN } from '../../../lib/getRosenData/const';
import TestUtils from '../testUtils';
import * as testData from './testData';

describe('HandshakeRosenExtractor', () => {
  const tokenMap = new TokenMap();

  beforeAll(async () => {
    await tokenMap.updateConfigByJson(TestUtils.tokens);
  });

  describe('get', () => {
    /**
     * @target `HandshakeRosenExtractor.get` should extract rosenData from
     * Handshake locking tx successfully
     * @dependencies
     * @scenario
     * - mock valid rosen data tx
     * - run test
     * - check returned value
     * @expected
     * - it should return expected rosenData object
     */
    it('should extract rosenData from Handshake locking tx successfully', () => {
      const validLockTx = JsonBigInt.stringify(testData.txs.lockTx);

      const extractor = new HandshakeRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const result = extractor.get(validLockTx);

      expect(result).toStrictEqual(testData.rosenData);
    });

    /**
     * @target `HandshakeRosenExtractor.get` should extract rosenData from
     * Handshake locking tx successfully when the outputs are unorganized
     * @dependencies
     * @scenario
     * - mock tx with outputs in non-sequential order
     * - run test
     * - check returned value
     * @expected
     * - it should return expected rosenData object
     */
    it('should extract rosenData from Handshake locking tx successfully when the outputs are unorganized', () => {
      const unorderedTx = JsonBigInt.stringify(testData.txs.unorderedTx);

      const extractor = new HandshakeRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const result = extractor.get(unorderedTx);

      expect(result).toStrictEqual(testData.rosenDataUnordered);
    });

    /**
     * @target `HandshakeRosenExtractor.get` should return undefined when
     * there is only one output
     * @dependencies
     * @scenario
     * - mock tx with only one output
     * - run test
     * - check returned value
     * @expected
     * - it should return undefined
     */
    it('should return undefined when there is only one output', () => {
      const invalidTx = JsonBigInt.stringify(testData.txs.lessBoxes);

      const extractor = new HandshakeRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const result = extractor.get(invalidTx);

      expect(result).toBeUndefined();
    });

    /**
     * @target `HandshakeRosenExtractor.get` should return undefined when
     * no data outputs are found
     * @dependencies
     * @scenario
     * - mock tx without data outputs
     * - run test
     * - check returned value
     * @expected
     * - it should return undefined
     */
    it('should return undefined when no data outputs are found', () => {
      const invalidTx = JsonBigInt.stringify(testData.txs.noDataOutputs);

      const extractor = new HandshakeRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const result = extractor.get(invalidTx);

      expect(result).toBeUndefined();
    });

    /**
     * @target `HandshakeRosenExtractor.get` should return undefined when
     * no output with the lock address is found
     * @dependencies
     * @scenario
     * - mock tx with no output box to lock address
     * - run test
     * - check returned value
     * @expected
     * - it should return undefined
     */
    it('should return undefined when no output with the lock address is found', () => {
      const invalidTx = JsonBigInt.stringify(testData.txs.noLock);

      const extractor = new HandshakeRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const result = extractor.get(invalidTx);

      expect(result).toBeUndefined();
    });

    /**
     * @target `HandshakeRosenExtractor.get` should return undefined when
     * data cannot be parsed
     * @dependencies
     * @scenario
     * - mock tx with invalid rosen data (invalid toChain code)
     * - run test
     * - check returned value
     * @expected
     * - it should return undefined
     */
    it('should return undefined when data cannot be parsed', () => {
      const invalidTx = JsonBigInt.stringify(testData.txs.invalidData);

      const extractor = new HandshakeRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const result = extractor.get(invalidTx);

      expect(result).toBeUndefined();
    });

    /**
     * @target `HandshakeRosenExtractor.get` should return undefined when
     * lock output covenant type is not zero
     * @dependencies
     * @scenario
     * - mock tx with lock output covenant type set to non-zero
     * - run test
     * - check returned value
     * @expected
     * - it should return undefined
     */
    it('should return undefined when lock output covenant type is not zero', () => {
      const invalidTx = JsonBigInt.stringify(testData.txs.invalidLockCovenant);

      const extractor = new HandshakeRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const result = extractor.get(invalidTx);

      expect(result).toBeUndefined();
    });

    /**
     * @target `HandshakeRosenExtractor.get` should return undefined when
     * lock output address version is 31 (nulldata)
     * @dependencies
     * @scenario
     * - mock tx with lock output address version set to 31
     * - run test
     * - check returned value
     * @expected
     * - it should return undefined
     */
    it('should return undefined when lock output address version is 31 (nulldata)', () => {
      const invalidTx = JsonBigInt.stringify(testData.txs.nulldataLockVersion);

      const extractor = new HandshakeRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const result = extractor.get(invalidTx);

      expect(result).toBeUndefined();
    });

    /**
     * @target `HandshakeRosenExtractor.get` should return undefined when
     * lock output address version is an unknown witness version
     * @dependencies
     * @scenario
     * - mock tx with lock output address version set to an unknown witness version (1)
     * - run test
     * - check returned value
     * @expected
     * - it should return undefined
     */
    it('should return undefined when lock output address version is an unknown witness version', () => {
      const invalidTx = JsonBigInt.stringify(testData.txs.unknownLockVersion);

      const extractor = new HandshakeRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const result = extractor.get(invalidTx);

      expect(result).toBeUndefined();
    });

    /**
     * @target `HandshakeRosenExtractor.get` should return undefined when
     * token transformation is not possible
     * @dependencies
     * @scenario
     * - mock valid lock tx
     * - generate extractor with a tokenMap that does not support HNS
     * - run test
     * - check returned value
     * @expected
     * - it should return undefined
     */
    it('should return undefined when token transformation is not possible', async () => {
      const invalidTx = JsonBigInt.stringify(testData.txs.lockTx);

      const noNativeTokenMap = new TokenMap();
      await noNativeTokenMap.updateConfigByJson(TestUtils.noNativeTokens);
      const extractor = new HandshakeRosenExtractor(
        testData.lockAddress,
        noNativeTokenMap,
      );
      const result = extractor.get(invalidTx);

      expect(result).toBeUndefined();
    });
  });

  describe('getAssetTransformation', () => {
    /**
     * @target `HandshakeRosenExtractor.getAssetTransformation` should return transformation
     * successfully when HNS is supported on target chain
     * @dependencies
     * @scenario
     * - mock utxo
     * - run test
     * - check returned value
     * @expected
     * - it should return expected asset transformation
     */
    it('should return transformation successfully when HNS is supported on target chain', () => {
      const lockUtxo = testData.lockUtxo;

      const extractor = new HandshakeRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const result = extractor.getAssetTransformation(lockUtxo, ERGO_CHAIN);

      expect(result).toStrictEqual(testData.hnsTransformation);
    });

    /**
     * @target `HandshakeRosenExtractor.getAssetTransformation` should return undefined
     * when HNS is NOT supported on target chain
     * @dependencies
     * @scenario
     * - mock utxo
     * - run test with unsupported target chain
     * - check returned value
     * @expected
     * - it should return undefined
     */
    it('should return undefined when HNS is NOT supported on target chain', () => {
      const lockUtxo = testData.lockUtxo;

      const extractor = new HandshakeRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const result = extractor.getAssetTransformation(lockUtxo, CARDANO_CHAIN);

      expect(result).toBeUndefined();
    });
  });
});
