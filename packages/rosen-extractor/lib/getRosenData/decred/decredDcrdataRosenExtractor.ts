import { AbstractLogger } from '@rosen-bridge/abstract-logger';
import { TokenMap } from '@rosen-bridge/tokens';

import AbstractRosenDataExtractor from '../abstract/abstractRosenDataExtractor';
import { RosenData } from '../abstract/types';
import { DECRED_CHAIN } from '../const';
import { DecredRosenExtractor } from './decredRosenExtractor';
import { DecredDcrdataTransaction, DecredTx } from './types';
import {
  dcrAmountToAtoms,
  isNonRegularInput,
  isStakeOrTreasuryScriptType,
} from './utils';

export class DecredDcrdataRosenExtractor extends AbstractRosenDataExtractor<DecredDcrdataTransaction> {
  readonly chain = DECRED_CHAIN;
  protected readonly extractor: DecredRosenExtractor;

  constructor(
    lockAddress: string,
    tokens: TokenMap,
    logger?: AbstractLogger,
    storeRawData = true,
  ) {
    super(lockAddress, tokens, logger, storeRawData);
    this.extractor = new DecredRosenExtractor(
      lockAddress,
      tokens,
      logger,
      storeRawData,
    );
  }

  /**
   * extracts RosenData from a native dcrdata /api/tx response by normalizing to DecredTx
   * @param transaction lock transaction in native dcrdata /api/tx format
   */
  extractData = (
    transaction: DecredDcrdataTransaction,
  ): RosenData | undefined => {
    const baseError = `No rosen data found for tx [${transaction.txid}]`;
    try {
      if (transaction.tree !== 0) {
        this.logger.debug(
          baseError + `: Non-regular tree [${transaction.tree}] ignored`,
        );
        return undefined;
      }
      if (
        transaction.type !== undefined &&
        transaction.type.toLowerCase() !== 'regular'
      ) {
        this.logger.debug(
          baseError + `: Non-regular tx type [${transaction.type}] ignored`,
        );
        return undefined;
      }
      if (
        !transaction.vin ||
        transaction.vin.length === 0 ||
        transaction.vin.some(isNonRegularInput)
      ) {
        this.logger.debug(
          baseError + `: Coinbase, stake, treasury, or missing input ignored`,
        );
        return undefined;
      }
      if (!transaction.vout || transaction.vout.length < 2) {
        this.logger.debug(baseError + `: Insufficient number of boxes`);
        return undefined;
      }
      if (
        transaction.vout.some((o) =>
          isStakeOrTreasuryScriptType(o.scriptPubKey.type),
        )
      ) {
        this.logger.debug(
          baseError + `: Stake or treasury transaction ignored`,
        );
        return undefined;
      }

      const decredTx: DecredTx = {
        id: transaction.txid,
        inputs: transaction.vin.map((vin) => ({
          txId: vin.txid ?? '',
          index: vin.vout ?? 0,
          tree: vin.tree,
        })),
        outputs: transaction.vout.map((vout) => ({
          scriptPubKey: vout.scriptPubKey.hex,
          scriptVersion: vout.version,
          value: BigInt(dcrAmountToAtoms(vout.value)),
        })),
      };

      // Delegate to extractFromNormalizedTx (not get) so AbstractRosenDataExtractor.get wraps amount once
      return this.extractor.extractFromNormalizedTx(decredTx);
    } catch (e) {
      this.logger.debug(
        `An error occurred while getting Decred rosen data from dcrdata: ${e}`,
      );
      if (e instanceof Error && e.stack) {
        this.logger.debug(e.stack);
      }
    }
    return undefined;
  };
}
