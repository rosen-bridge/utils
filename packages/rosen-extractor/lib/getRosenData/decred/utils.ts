import { dcrToAtoms, extractNullData } from 'dcr-ts';

import { encodeDecredAddress } from '@rosen-bridge/address-codec-decred';

import { MinimalOnChainRosenData } from '../../types';
import { parseRosenData } from '../../utils';
import { DecredRpcTxInput } from './types';

const HEX_REGEX = /^[0-9a-f]+$/i;
const STAKE_OR_TREASURY_PREFIX_REGEX = /^(ba|bb|bc|bd|c1|c2|c3)/i;
const MAX_SCIENTIFIC_EXPONENT = 20;
const MAX_DECRED_COINS = 21_000_000;
const MAX_DECRED_ATOMS = 2_100_000_000_000_000n;
const STAKE_OR_TREASURY_SCRIPT_TYPES = new Set([
  'stakesubmission',
  'stakegen',
  'stakerevoke',
  'sstxchange',
  'treasuryadd',
  'treasuryspend',
  'treasurygen',
]);

/**
 * checks whether a parsed scriptVersion value is strictly version 0 (number 0 or bigint 0n)
 * @param version script version field
 */
export const isScriptVersionZero = (version: unknown): boolean =>
  version === 0 || version === 0n;

/**
 * encodes a mainnet Decred lock address to its version-0 output script hex
 * @param addr mainnet Decred address
 */
export const addressToOutputScript = (addr: string): string =>
  encodeDecredAddress(addr);

/**
 * checks whether an output script begins with a Decred stake or treasury opcode
 * @param scriptPubKeyHex hex-encoded output script
 */
export const isStakeOrTreasuryScript = (scriptPubKeyHex: string): boolean =>
  STAKE_OR_TREASURY_PREFIX_REGEX.test(scriptPubKeyHex);

/**
 * checks whether an RPC scriptPubKey type identifies a stake or treasury output
 * @param scriptType optional scriptPubKey.type string from dcrd or dcrdata
 */
export const isStakeOrTreasuryScriptType = (scriptType?: string): boolean =>
  scriptType !== undefined &&
  STAKE_OR_TREASURY_SCRIPT_TYPES.has(scriptType.toLowerCase());

/**
 * checks whether an RPC input is a coinbase, stakebase, treasury, or missing-outpoint input
 * @param vin transaction input entry
 */
export const isNonRegularInput = (vin: DecredRpcTxInput): boolean =>
  Boolean(
    !vin ||
      vin.coinbase ||
      vin.stakebase ||
      vin.treasurybase ||
      vin.treasuryspend ||
      typeof vin.txid !== 'string' ||
      vin.txid.length === 0 ||
      typeof vin.vout !== 'number' ||
      !Number.isSafeInteger(vin.vout) ||
      vin.vout < 0,
  );

/**
 * extracts the raw payload hex from a canonical Decred version-0 OP_RETURN script
 * @param scriptPubKeyHex hex-encoded OP_RETURN output script
 */
export const parseOpReturnData = (scriptPubKeyHex: string): string => {
  if (
    scriptPubKeyHex.length === 0 ||
    scriptPubKeyHex.length % 2 !== 0 ||
    !HEX_REGEX.test(scriptPubKeyHex)
  ) {
    throw new Error('Invalid hex string for Decred OP_RETURN script');
  }
  const bytes = Buffer.from(scriptPubKeyHex, 'hex');
  const payload = extractNullData(bytes);
  if (payload === null) {
    throw new Error('Invalid or non-canonical Decred OP_RETURN script');
  }
  return Buffer.from(
    payload.buffer,
    payload.byteOffset,
    payload.byteLength,
  ).toString('hex');
};

/**
 * extracts RosenData payload fields from a Decred OP_RETURN output script
 * @param scriptPubKeyHex hex-encoded OP_RETURN output script
 */
export const parseOpReturn = (
  scriptPubKeyHex: string,
): MinimalOnChainRosenData => {
  const dataHex = parseOpReturnData(scriptPubKeyHex);
  return parseRosenData(dataHex);
};

/**
 * strips redundant trailing fractional zeros beyond 8 decimal places while preserving
 * non-zero sub-atom digits so dcrToAtoms still rejects sub-atom precision
 * @param decimal plain decimal string
 */
const normalizeDecimalTrailingZeros = (decimal: string): string => {
  const match = /^(\+?\d+)\.(\d+)$/.exec(decimal);
  if (!match) {
    return decimal;
  }
  const [, intPart, fracPart] = match;
  if (fracPart.length <= 8) {
    return decimal;
  }
  const trimmedFrac = fracPart.replace(/0+$/, '');
  return trimmedFrac.length === 0 ? intPart : `${intPart}.${trimmedFrac}`;
};

/**
 * expands a non-negative scientific-notation decimal string into plain decimal form
 * @param value trimmed numeric string
 */
const expandScientificNotation = (value: string): string => {
  const match = /^\+?(\d+)(?:\.(\d+))?[eE]([+-]?\d+)$/.exec(value);
  if (!match) {
    return value;
  }
  const [, intPart, fracPart = '', expStr] = match;
  const digits = intPart + fracPart;
  const exponent = Number(expStr);
  if (
    !Number.isSafeInteger(exponent) ||
    Math.abs(exponent) > MAX_SCIENTIFIC_EXPONENT
  ) {
    throw new Error(`Invalid DCR amount exponent: ${value}`);
  }
  const decimalPos = intPart.length + exponent;
  if (decimalPos <= 0) {
    return `0.${'0'.repeat(-decimalPos)}${digits}`;
  }
  if (decimalPos >= digits.length) {
    return `${digits}${'0'.repeat(decimalPos - digits.length)}`;
  }
  return `${digits.slice(0, decimalPos)}.${digits.slice(decimalPos)}`;
};

/**
 * converts a DCR amount (number or decimal/scientific string) to an exact atoms decimal string
 * @param value DCR amount in coins
 */
export const dcrAmountToAtoms = (value: number | string): string => {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || value < 0 || value > MAX_DECRED_COINS) {
      throw new Error(`Invalid DCR numeric amount: ${value}`);
    }
    const atoms = dcrToAtoms(value.toFixed(8));
    if (atoms > MAX_DECRED_ATOMS || Number(atoms) / 1e8 !== value) {
      throw new Error(`Invalid or sub-atom DCR numeric amount: ${value}`);
    }
    return atoms.toString();
  }
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.startsWith('-')) {
    throw new Error(`Invalid DCR string amount: ${value}`);
  }
  const expanded = /[eE]/.test(trimmed)
    ? expandScientificNotation(trimmed)
    : trimmed;
  const atoms = dcrToAtoms(normalizeDecimalTrailingZeros(expanded));
  if (atoms < 0n || atoms > MAX_DECRED_ATOMS) {
    throw new Error(`DCR string amount out of range: ${value}`);
  }
  return atoms.toString();
};
