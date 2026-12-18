import { AbstractLogger } from '@rosen-bridge/abstract-logger';
import JsonBigInt from '@rosen-bridge/json-bigint';
import { TokenMap } from '@rosen-bridge/tokens';

import { MinimalOnChainRosenData } from '../../types';
import AbstractRosenDataExtractor from '../abstract/abstractRosenDataExtractor';
import { RosenData, TokenTransformation } from '../abstract/types';
import { DECRED_CHAIN, DECRED_NATIVE_TOKEN } from '../const';
import { DecredTx, DecredTxOutput } from './types';
import {
  addressToOutputScript,
  isScriptVersionZero,
  isStakeOrTreasuryScript,
  parseOpReturn,
} from './utils';

export class DecredRosenExtractor extends AbstractRosenDataExtractor<string> {
  readonly chain = DECRED_CHAIN;
  protected lockScriptPubKey: string;

  constructor(
    lockAddress: string,
    tokens: TokenMap,
    logger?: AbstractLogger,
    storeRawData = true,
  ) {
    super(lockAddress, tokens, logger, storeRawData);
    this.lockScriptPubKey = addressToOutputScript(lockAddress);
  }

  /**
   * extracts RosenData from a serialized lock transaction in DecredTx JSON format
   * @param serializedTransaction stringified transaction in DecredTx format
   */
  extractData = (serializedTransaction: string): RosenData | undefined => {
    let transaction: DecredTx;
    try {
      const parsed = JsonBigInt.parse(serializedTransaction);
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Parsed DecredTx is not an object');
      }
      transaction = parsed as DecredTx;
    } catch (e) {
      throw new Error(
        `Failed to parse transaction json to DecredTx format while extracting rosen data: ${e}`,
      );
    }
    return this.extractFromNormalizedTx(transaction);
  };

  /**
   * extracts RosenData directly from a normalized DecredTx object without JSON re-serialization
   * @param transaction lock transaction in DecredTx format
   */
  extractFromNormalizedTx = (transaction: DecredTx): RosenData | undefined => {
    const baseError = `No rosen data found for tx [${transaction.id}]`;
    try {
      if (
        !transaction.inputs ||
        transaction.inputs.length === 0 ||
        transaction.inputs.some((inp) => {
          const idx = inp?.index as unknown;
          return (
            !inp ||
            typeof inp.txId !== 'string' ||
            inp.txId.length === 0 ||
            (typeof idx !== 'number' && typeof idx !== 'bigint') ||
            (typeof idx === 'number' && !Number.isSafeInteger(idx)) ||
            BigInt(idx) < 0n
          );
        })
      ) {
        this.logger.debug(baseError + `: Missing regular transaction input`);
        return undefined;
      }

      const outputs = transaction.outputs;
      if (!outputs || outputs.length < 2) {
        this.logger.debug(baseError + `: Insufficient number of boxes`);
        return undefined;
      }

      if (outputs.some((o) => isStakeOrTreasuryScript(o.scriptPubKey))) {
        this.logger.debug(
          baseError + `: Stake or treasury transaction ignored`,
        );
        return undefined;
      }

      let validData = false;
      let validLock = false;

      // Parse Rosen data from the first valid version-0 OP_RETURN output
      let opReturnData: MinimalOnChainRosenData | undefined;
      let rawData = '';
      for (let i = 0; i < outputs.length; i++) {
        const output = outputs[i];
        if (!isScriptVersionZero(output.scriptVersion)) continue;
        if (output.scriptPubKey.slice(0, 2).toLowerCase() !== '6a') continue;

        try {
          opReturnData = parseOpReturn(output.scriptPubKey);
          rawData = output.scriptPubKey;
          validData = true;
          break;
        } catch (e) {
          this.logger.debug(
            `Failed to extract data from OP_RETURN box [${transaction.id}.${i}]: ${e}`,
          );
        }
      }
      if (!validData || !opReturnData) {
        this.logger.debug(
          baseError + `: No version-0 OP_RETURN box with valid data is found`,
        );
        return undefined;
      }

      // Find the first version-0 output matching the bridge lock script
      let assetTransformation: TokenTransformation | undefined;
      for (let i = 0; i < outputs.length; i++) {
        const output = outputs[i];
        if (!isScriptVersionZero(output.scriptVersion)) continue;
        if (output.scriptPubKey.toLowerCase() !== this.lockScriptPubKey)
          continue;
        assetTransformation = this.getAssetTransformation(
          output,
          opReturnData.toChain,
        );
        if (assetTransformation) {
          validLock = true;
          break;
        }
      }
      if (!validLock || !assetTransformation) {
        this.logger.debug(
          baseError + `: Failed to find rosen asset transformation`,
        );
        return undefined;
      }

      const fromAddress = `box:${transaction.inputs[0].txId}.${transaction.inputs[0].index}`;
      return {
        toChain: opReturnData.toChain,
        toAddress: opReturnData.toAddress,
        bridgeFee: opReturnData.bridgeFee,
        networkFee: opReturnData.networkFee,
        fromAddress,
        sourceChainTokenId: assetTransformation.from,
        amount: assetTransformation.amount,
        targetChainTokenId: assetTransformation.to,
        sourceTxId: transaction.id,
        rawData,
      };
    } catch (e) {
      this.logger.debug(
        `An error occurred while getting Decred rosen data: ${e}`,
      );
      if (e instanceof Error && e.stack) {
        this.logger.debug(e.stack);
      }
    }
    return undefined;
  };

  /**
   * extracts and builds token transformation from a Decred output and tokenMap
   * @param box transaction output
   * @param toChain event target chain
   */
  getAssetTransformation = (
    box: DecredTxOutput,
    toChain: string,
  ): TokenTransformation | undefined => {
    if (BigInt(box.value) <= 0n) {
      return undefined;
    }
    const wrappedDcr = this.tokens.search(DECRED_CHAIN, {
      tokenId: DECRED_NATIVE_TOKEN,
    });
    if (wrappedDcr.length > 0 && Object.hasOwn(wrappedDcr[0], toChain)) {
      return {
        from: DECRED_NATIVE_TOKEN,
        to: this.tokens.getID(wrappedDcr[0], toChain),
        amount: box.value.toString(),
      };
    }
    return undefined;
  };
}
