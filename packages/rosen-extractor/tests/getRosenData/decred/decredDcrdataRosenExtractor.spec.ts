import { TokenMap } from '@rosen-bridge/tokens';

import { DecredDcrdataRosenExtractor } from '../../../lib';
import { DecredDcrdataTransaction } from '../../../lib/getRosenData/decred/types';
import TestUtils from '../testUtils';
import * as testData from './testData';

describe('DecredDcrdataRosenExtractor', () => {
  const tokenMap = new TokenMap();
  const wrappedTokenMap = new TokenMap();

  beforeAll(async () => {
    await tokenMap.updateConfigByJson(TestUtils.tokens);
    await wrappedTokenMap.updateConfigByJson(testData.wrappedDecimalsTokens);
  });

  describe('get', () => {
    /**
     * @target `DecredDcrdataRosenExtractor.get` should extract RosenData from a native dcrdata /api/tx response
     * @dependencies
     * @scenario
     * - pass a valid regular-tree dcrdata transaction
     * @expected
     * - returns the expected RosenData object
     */
    it('should extract RosenData from a valid dcrdata /api/tx response', () => {
      const extractor = new DecredDcrdataRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      expect(extractor.get(testData.dcrdataTxBase)).toStrictEqual(
        testData.expectedErgoRosenData,
      );
    });

    /**
     * @target `DecredDcrdataRosenExtractor.get` should reject non-regular tree or non-regular tx type
     * @dependencies
     * @scenario
     * - pass tree=1 and type='ticket' transactions
     * @expected
     * - returns undefined for both
     */
    it('should reject stake-tree transactions (tree !== 0 or type !== regular)', () => {
      const extractor = new DecredDcrdataRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const stakeTreeTx: DecredDcrdataTransaction = {
        ...testData.dcrdataTxBase,
        tree: 1,
      };
      const ticketTypeTx: DecredDcrdataTransaction = {
        ...testData.dcrdataTxBase,
        type: 'ticket',
      };
      expect(extractor.get(stakeTreeTx)).toBeUndefined();
      expect(extractor.get(ticketTypeTx)).toBeUndefined();
    });

    /**
     * @target `DecredDcrdataRosenExtractor.get` should reject non-zero output script versions
     * @dependencies
     * @scenario
     * - set version=1 on lock output and on OP_RETURN output
     * @expected
     * - returns undefined for both
     */
    it('should reject non-zero script version on lock or OP_RETURN output', () => {
      const extractor = new DecredDcrdataRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const badLock: DecredDcrdataTransaction = {
        ...testData.dcrdataTxBase,
        vout: [
          testData.dcrdataTxBase.vout[0],
          { ...testData.dcrdataTxBase.vout[1], version: 1 },
        ],
      };
      const badOpReturn: DecredDcrdataTransaction = {
        ...testData.dcrdataTxBase,
        vout: [
          { ...testData.dcrdataTxBase.vout[0], version: 1 },
          testData.dcrdataTxBase.vout[1],
        ],
      };
      expect(extractor.get(badLock)).toBeUndefined();
      expect(extractor.get(badOpReturn)).toBeUndefined();
    });

    /**
     * @target `DecredDcrdataRosenExtractor.get` should handle scientific-notation amounts and wrap amount only once
     * @dependencies
     * @scenario
     * - extract 1e-7 DCR with 8-decimal tokenMap and 1 DCR with 6-decimal wrapped tokenMap + storeRawData=false
     * @expected
     * - 1e-7 yields '10' atoms; 1 DCR wraps once to '1000000' (not double-wrapped) and omits rawData
     */
    it('should handle scientific-notation amounts and wrap amount exactly once', () => {
      const smallTx: DecredDcrdataTransaction = {
        ...testData.dcrdataTxBase,
        vout: [
          testData.dcrdataTxBase.vout[0],
          { ...testData.dcrdataTxBase.vout[1], value: 1e-7 },
        ],
      };
      const extractor = new DecredDcrdataRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      expect(extractor.get(smallTx)?.amount).toEqual('10');

      const oneDcrTx: DecredDcrdataTransaction = {
        ...testData.dcrdataTxBase,
        vout: [
          testData.dcrdataTxBase.vout[0],
          { ...testData.dcrdataTxBase.vout[1], value: 1 },
        ],
      };
      const wrappedExtractor = new DecredDcrdataRosenExtractor(
        testData.lockAddress,
        wrappedTokenMap,
        undefined,
        false,
      );
      const res = wrappedExtractor.get(oneDcrTx);
      expect(res?.amount).toEqual('1000000');
      expect(res?.rawData).toEqual('raw-data extraction is off');
    });

    it('should support swapped output order, skip non-Rosen OP_RETURN outputs, and reject non-regular secondary inputs', () => {
      const extractor = new DecredDcrdataRosenExtractor(
        testData.lockAddress,
        tokenMap,
      );
      const swapped: DecredDcrdataTransaction = {
        ...testData.dcrdataTxBase,
        vout: [
          testData.dcrdataTxBase.vout[1],
          {
            value: 0,
            n: 1,
            version: 0,
            scriptPubKey: {
              hex: testData.nonRosenOpReturnScript,
              type: 'nulldata',
            },
          },
          testData.dcrdataTxBase.vout[0],
        ],
      };
      expect(extractor.get(swapped)).toStrictEqual(
        testData.expectedErgoRosenData,
      );
      expect(
        extractor.get({
          ...testData.dcrdataTxBase,
          vin: [
            testData.dcrdataTxBase.vin[0],
            { stakebase: '0000', sequence: 0xffffffff },
          ],
        }),
      ).toBeUndefined();
    });
  });
});
