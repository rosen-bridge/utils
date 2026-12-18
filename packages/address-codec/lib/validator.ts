import {
  BITCOIN_CHAIN,
  validateBitcoinAddress,
} from '@rosen-bridge/address-codec-bitcoin';
import {
  BITCOIN_RUNES_CHAIN,
  validateBitcoinRunesAddress,
} from '@rosen-bridge/address-codec-bitcoin-runes';
import {
  CARDANO_CHAIN,
  validateCardanoAddress,
} from '@rosen-bridge/address-codec-cardano';
import {
  DECRED_CHAIN,
  validateDecredAddress,
} from '@rosen-bridge/address-codec-decred';
import {
  DOGE_CHAIN,
  validateDogeAddress,
} from '@rosen-bridge/address-codec-doge';
import {
  ERGO_CHAIN,
  validateErgoAddress,
} from '@rosen-bridge/address-codec-ergo';
import { generateEvmAddressValidator } from '@rosen-bridge/address-codec-evm';
import {
  FIRO_CHAIN,
  validateFiroAddress,
} from '@rosen-bridge/address-codec-firo';
import {
  HANDSHAKE_CHAIN,
  validateHandshakeAddress,
} from '@rosen-bridge/address-codec-handshake';

import { BINANCE_CHAIN, BASE_CHAIN, ETHEREUM_CHAIN } from './const';
import { UnsupportedChainError } from './types';

export const chainValidators: Record<string, (address: string) => void> = {
  [ERGO_CHAIN]: validateErgoAddress,
  [CARDANO_CHAIN]: validateCardanoAddress,
  [BITCOIN_CHAIN]: validateBitcoinAddress,
  [ETHEREUM_CHAIN]: generateEvmAddressValidator(ETHEREUM_CHAIN),
  [BINANCE_CHAIN]: generateEvmAddressValidator(BINANCE_CHAIN),
  [BASE_CHAIN]: generateEvmAddressValidator(BASE_CHAIN),
  [DOGE_CHAIN]: validateDogeAddress,
  [BITCOIN_RUNES_CHAIN]: validateBitcoinRunesAddress,
  [FIRO_CHAIN]: validateFiroAddress,
  [HANDSHAKE_CHAIN]: validateHandshakeAddress,
  [DECRED_CHAIN]: validateDecredAddress,
};

/**
 * validates address of a chain
 * @param chain
 * @param address
 */
export const validateAddress = (chain: string, address: string): void => {
  const validator = Object.prototype.hasOwnProperty.call(chainValidators, chain)
    ? chainValidators[chain]
    : undefined;
  if (validator) validator(address);
  else throw new UnsupportedChainError(chain);
};
