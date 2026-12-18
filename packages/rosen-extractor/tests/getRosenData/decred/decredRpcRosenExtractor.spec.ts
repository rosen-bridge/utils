import { TokenMap } from '@rosen-bridge/tokens';

import { DecredRpcRosenExtractor } from '../../../lib';
import { DecredRpcTransaction } from '../../../lib/getRosenData/decred/types';
import TestUtils from '../testUtils';
import * as testData from './testData';

describe('DecredRpcRosenExtractor', () => {
  const tokenMap = new TokenMap();
  const wrappedTokenMap = new TokenMap();

  beforeAll(async () => {
    await tokenMap.updateConfigByJson(TestUtils.tokens);
    await wrappedTokenMap.updateConfigByJson(testData.wrappedDecimalsTokens);
  });

  describe('get', () => {
    /**
     * @target `DecredRpcRosenExtractor.get` should extract RosenData from a valid RPC transaction
     * @dependencies
     * @scenario
     * - pass a valid dcrd TxRawResult lock transaction
     * @expected
     * - returns the expected RosenData object
     */
    it('should extract RosenData from a valid dcrd RPC lock transaction', () => {
      const extractor = new DecredRpcRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      expect(extractor.get(testData.rpcTxBase)).toStrictEqual(
        testData.expectedErgoRosenData,
      );
    });

    /**
     * @target `DecredRpcRosenExtractor.get` should handle scientific-notation DCR float amounts
     * @dependencies
     * @scenario
     * - set lock output value to 1e-7 DCR (10 atoms)
     * @expected
     * - returns amount='10'
     */
    it('should convert scientific-notation float values (1e-7) accurately', () => {
      const tx: DecredRpcTransaction = {
        ...testData.rpcTxBase,
        vout: [
          testData.rpcTxBase.vout[0],
          { ...testData.rpcTxBase.vout[1], value: 1e-7 },
        ],
      };
      const extractor = new DecredRpcRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      expect(extractor.get(tx)?.amount).toEqual('10');
    });

    /**
     * @target `DecredRpcRosenExtractor.get` should reject non-zero script version on lock or OP_RETURN outputs
     * @dependencies
     * @scenario
     * - test vout.version=1 on lock output and on OP_RETURN output
     * @expected
     * - returns undefined for both
     */
    it('should reject non-zero script version on lock or OP_RETURN output', () => {
      const extractor = new DecredRpcRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const badLockVersion: DecredRpcTransaction = {
        ...testData.rpcTxBase,
        vout: [
          testData.rpcTxBase.vout[0],
          { ...testData.rpcTxBase.vout[1], version: 1 },
        ],
      };
      const badOpReturnVersion: DecredRpcTransaction = {
        ...testData.rpcTxBase,
        vout: [
          { ...testData.rpcTxBase.vout[0], version: 1 },
          testData.rpcTxBase.vout[1],
        ],
      };
      expect(extractor.get(badLockVersion)).toBeUndefined();
      expect(extractor.get(badOpReturnVersion)).toBeUndefined();
    });

    /**
     * @target `DecredRpcRosenExtractor.get` should reject coinbase, stakebase, treasurybase, and stake-output txs
     * @dependencies
     * @scenario
     * - construct coinbase, stakebase, treasurybase, and OP_SSTX ticket transactions
     * @expected
     * - returns undefined for all of them
     */
    it('should reject coinbase, stakebase, treasurybase, and stake transactions', () => {
      const extractor = new DecredRpcRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const coinbaseTx: DecredRpcTransaction = {
        ...testData.rpcTxBase,
        vin: [{ coinbase: '04000000', sequence: 0xffffffff }],
      };
      const stakebaseTx: DecredRpcTransaction = {
        ...testData.rpcTxBase,
        vin: [{ stakebase: '0000', sequence: 0xffffffff }],
      };
      const treasurybaseTx: DecredRpcTransaction = {
        ...testData.rpcTxBase,
        vin: [{ treasurybase: true, sequence: 0xffffffff }],
      };
      const stakeTx: DecredRpcTransaction = {
        ...testData.rpcTxBase,
        vout: [
          ...testData.rpcTxBase.vout,
          {
            value: 1,
            n: 3,
            version: 0,
            scriptPubKey: {
              hex: testData.stakeSubmissionScript,
              type: 'stakesubmission',
            },
          },
        ],
      };
      expect(extractor.get(coinbaseTx)).toBeUndefined();
      expect(extractor.get(stakebaseTx)).toBeUndefined();
      expect(extractor.get(treasurybaseTx)).toBeUndefined();
      expect(extractor.get(stakeTx)).toBeUndefined();
      expect(
        extractor.get({
          ...testData.rpcTxBase,
          vin: [
            testData.rpcTxBase.vin[0],
            { stakebase: '0000', sequence: 0xffffffff },
          ],
        }),
      ).toBeUndefined();
    });

    it('should support swapped output order and skip preceding non-Rosen OP_RETURN outputs', () => {
      const extractor = new DecredRpcRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const tx: DecredRpcTransaction = {
        ...testData.rpcTxBase,
        vout: [
          testData.rpcTxBase.vout[1],
          {
            value: 0,
            n: 1,
            version: 0,
            scriptPubKey: {
              hex: testData.nonRosenOpReturnScript,
              type: 'nulldata',
            },
          },
          testData.rpcTxBase.vout[0],
        ],
      };
      expect(extractor.get(tx)).toStrictEqual(testData.expectedErgoRosenData);
    });

    /**
     * @target `DecredRpcRosenExtractor.get` should apply wrapAmount once and honor storeRawData=false
     * @dependencies
     * @scenario
     * - extract a 1 DCR lock using a 6-decimal wrapped token map and storeRawData=false
     * @expected
     * - wraps 100000000 atoms once to '1000000' and omits rawData
     */
    it('should wrap amount once and respect storeRawData=false', () => {
      const tx: DecredRpcTransaction = {
        ...testData.rpcTxBase,
        vout: [
          testData.rpcTxBase.vout[0],
          { ...testData.rpcTxBase.vout[1], value: 1 },
        ],
      };
      const extractor = new DecredRpcRosenExtractor(
        testData.lockAddress,
        wrappedTokenMap,
        undefined,
        false,
      );
      const res = extractor.get(tx);
      expect(res?.amount).toEqual('1000000');
      expect(res?.rawData).toEqual('raw-data extraction is off');
    });
  });
});
