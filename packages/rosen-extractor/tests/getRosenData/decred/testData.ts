import { RosenTokens } from '@rosen-bridge/tokens';

import {
  DECRED_CHAIN,
  DECRED_NATIVE_TOKEN,
  ERGO_CHAIN,
} from '../../../lib/getRosenData/const';
import {
  DecredDcrdataTransaction,
  DecredRpcTransaction,
  DecredTx,
} from '../../../lib/getRosenData/decred/types';

export const lockAddress = 'DsXq4M3jwnjrRtpnaCrVjqcxyGZKgdmv4Yf';
export const lockScriptPubKey =
  '76a9144b4cf1e999b585d811a77846f8fda6d3f643b0a288ac';
export const otherScriptPubKey =
  '76a914000000000000000000000000000000000000000088ac';

// Valid Ergo destination Rosen payload (51 bytes: 0x33) -> direct push 0x6a33...
export const ergoPayloadHex =
  '00000000000098968000000000009896802103f999da8e6e42660e4464d17d29e63bc006734a6710a24eb489b466323d3a9339';
export const ergoOpReturnScript = `6a33${ergoPayloadHex}`;

// Valid Decred P2PKH (Ds...) destination Rosen payload (index 10 = 0x0a, 25-byte script = 0x19 -> 43 bytes = 0x2b)
export const decredP2pkhDestAddress = 'DsXq4M3jwnjrRtpnaCrVjqcxyGZKgdmv4Yf';
export const decredP2pkhPayloadHex =
  '0a000000000098968000000000000027101976a9144b4cf1e999b585d811a77846f8fda6d3f643b0a288ac';
export const decredP2pkhOpReturnScript = `6a2b${decredP2pkhPayloadHex}`;

// Valid Decred P2SH (Dc...) destination Rosen payload (index 10 = 0x0a, 23-byte script = 0x17 -> 41 bytes = 0x29)
export const decredP2shDestAddress = 'DcaMoNSJCwS2TXzHkHMHzYB21vjLdhajMpt';
export const decredP2shPayloadHex =
  '0a0000000000989680000000000000271017a9141fd0287869bc74cd6edbe7f18a3334855c1b900d87';
export const decredP2shOpReturnScript = `6a29${decredP2shPayloadHex}`;

// Non-Rosen arbitrary OP_RETURN script (valid null-data push, fails parseRosenData)
export const nonRosenOpReturnScript = '6a04deadbeef';

// Stake submission output script (OP_SSTX 0xba prefix)
export const stakeSubmissionScript = `ba${lockScriptPubKey}`;

export const txId =
  '835b8bfb12b7e9b9d3d946458e38c628a2df8ba8059ac9c664360836157b994e';
export const prevTxId =
  '7f1a2e3d4c5b6a9e8f7d6c5b4a3e2d1c9b8a7f6e5d4c3b2a1f0e9d8c7b6a5f40';

export const expectedErgoRosenData = {
  toChain: 'ergo',
  toAddress: '9iMjQx8PzwBKXRvsFUJFJAPoy31znfEeBUGz8DRkcnJX4rJYjVd',
  bridgeFee: '10000000',
  networkFee: '10000000',
  fromAddress: `box:${prevTxId}.0`,
  sourceChainTokenId: DECRED_NATIVE_TOKEN,
  amount: '10000000',
  targetChainTokenId:
    'aa11223344556677889900aabbccddeeff00112233445566778899aabbccddee',
  sourceTxId: txId,
  rawData: ergoOpReturnScript,
};

export const wrappedDecimalsTokens: RosenTokens = [
  {
    [DECRED_CHAIN]: {
      tokenId: DECRED_NATIVE_TOKEN,
      name: DECRED_NATIVE_TOKEN,
      decimals: 8,
      type: 'native',
      residency: 'native',
      extra: {},
    },
    [ERGO_CHAIN]: {
      tokenId:
        'aa11223344556677889900aabbccddeeff00112233445566778899aabbccddee',
      name: 'rsDCR',
      decimals: 6,
      type: 'EIP-004',
      residency: 'wrapped',
      extra: {},
    },
  },
];

export const decredTxBase: DecredTx = {
  id: txId,
  inputs: [
    {
      txId: prevTxId,
      index: 0,
      tree: 0,
    },
  ],
  outputs: [
    {
      scriptPubKey: ergoOpReturnScript,
      scriptVersion: 0,
      value: 0n,
    },
    {
      scriptPubKey: lockScriptPubKey,
      scriptVersion: 0,
      value: 10000000n,
    },
    {
      scriptPubKey: otherScriptPubKey,
      scriptVersion: 0,
      value: 50000000n,
    },
  ],
};

export const rpcTxBase: DecredRpcTransaction = {
  txid: txId,
  version: 1,
  locktime: 0,
  expiry: 0,
  vin: [
    {
      txid: prevTxId,
      vout: 0,
      tree: 0,
      sequence: 0xffffffff,
    },
  ],
  vout: [
    {
      value: 0,
      n: 0,
      version: 0,
      scriptPubKey: {
        hex: ergoOpReturnScript,
        type: 'nulldata',
      },
    },
    {
      value: 0.1,
      n: 1,
      version: 0,
      scriptPubKey: {
        hex: lockScriptPubKey,
        type: 'pubkeyhash',
      },
    },
    {
      value: 0.5,
      n: 2,
      version: 0,
      scriptPubKey: {
        hex: otherScriptPubKey,
        type: 'pubkeyhash',
      },
    },
  ],
};

export const dcrdataTxBase: DecredDcrdataTransaction = {
  ...rpcTxBase,
  tree: 0,
  type: 'regular',
};
