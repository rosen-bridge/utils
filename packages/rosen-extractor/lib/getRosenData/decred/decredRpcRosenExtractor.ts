import { AbstractLogger } from '@rosen-bridge/abstract-logger';
import { TokenMap } from '@rosen-bridge/tokens';

import { MinimalOnChainRosenData } from '../../types';
import AbstractRosenDataExtractor from '../abstract/abstractRosenDataExtractor';
import { RosenData, TokenTransformation } from '../abstract/types';
import { DECRED_CHAIN, DECRED_NATIVE_TOKEN } from '../const';
import { DecredRpcTransaction, DecredRpcTxOutput } from './types';
import {
  addressToOutputScript,
  dcrAmountToAtoms,
  isNonRegularInput,
  isScriptVersionZero,
  isStakeOrTreasuryScript,
  isStakeOrTreasuryScriptType,
  parseOpReturn,
} from './utils';

export class DecredRpcRosenExtractor extends AbstractRosenDataExtractor<DecredRpcTransaction> {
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
   * extracts RosenData from a dcrd JSON-RPC transaction
   * @param transaction lock transaction in dcrd TxRawResult format
   */
  extractData = (transaction: DecredRpcTransaction): RosenData | undefined => {
    const baseError = `No rosen data found for tx [${transaction.txid}]`;
    try {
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

      const outputs = transaction.vout;
      if (!outputs || outputs.length < 2) {
        this.logger.debug(baseError + `: Insufficient number of boxes`);
        return undefined;
      }

      if (
        outputs.some(
          (o) =>
            isStakeOrTreasuryScript(o.scriptPubKey.hex) ||
            isStakeOrTreasuryScriptType(o.scriptPubKey.type),
        )
      ) {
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
        if (!isScriptVersionZero(output.version)) continue;
        if (output.scriptPubKey.hex.slice(0, 2).toLowerCase() !== '6a')
          continue;

        try {
          opReturnData = parseOpReturn(output.scriptPubKey.hex);
          rawData = output.scriptPubKey.hex;
          validData = true;
          break;
        } catch (e) {
          this.logger.debug(
            `Failed to extract data from OP_RETURN box [${transaction.txid}.${i}]: ${e}`,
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
        if (!isScriptVersionZero(output.version)) continue;
        if (output.scriptPubKey.hex.toLowerCase() !== this.lockScriptPubKey)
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

      const fromAddress = `box:${transaction.vin[0].txid}.${transaction.vin[0].vout}`;
      return {
        toChain: opReturnData.toChain,
        toAddress: opReturnData.toAddress,
        bridgeFee: opReturnData.bridgeFee,
        networkFee: opReturnData.networkFee,
        fromAddress,
        sourceChainTokenId: assetTransformation.from,
        amount: assetTransformation.amount,
        targetChainTokenId: assetTransformation.to,
        sourceTxId: transaction.txid,
        rawData,
      };
    } catch (e) {
      this.logger.debug(
        `An error occurred while getting Decred rosen data from Rpc: ${e}`,
      );
      if (e instanceof Error && e.stack) {
        this.logger.debug(e.stack);
      }
    }
    return undefined;
  };

  /**
   * extracts and builds token transformation from an RPC output and tokenMap
   * @param box transaction output
   * @param toChain event target chain
   */
  getAssetTransformation = (
    box: DecredRpcTxOutput,
    toChain: string,
  ): TokenTransformation | undefined => {
    const wrappedDcr = this.tokens.search(DECRED_CHAIN, {
      tokenId: DECRED_NATIVE_TOKEN,
    });
    if (wrappedDcr.length > 0 && Object.hasOwn(wrappedDcr[0], toChain)) {
      const atoms = dcrAmountToAtoms(box.value);
      if (BigInt(atoms) <= 0n) {
        return undefined;
      }
      return {
        from: DECRED_NATIVE_TOKEN,
        to: this.tokens.getID(wrappedDcr[0], toChain),
        amount: atoms,
      };
    }
    return undefined;
  };
}
