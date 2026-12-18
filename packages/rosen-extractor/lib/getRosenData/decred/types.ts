export interface DecredTxInput {
  txId: string;
  index: number;
  tree?: number;
}

export interface DecredTxOutput {
  scriptPubKey: string;
  scriptVersion: number;
  value: bigint;
}

export interface DecredTx {
  id: string;
  inputs: Array<DecredTxInput>;
  outputs: Array<DecredTxOutput>;
}

export interface DecredRpcScriptPubKey {
  asm?: string;
  hex: string;
  reqSigs?: number;
  type?: string;
  addresses?: Array<string>;
  version?: number;
}

export interface DecredRpcTxInput {
  coinbase?: string;
  stakebase?: string;
  treasurybase?: boolean;
  treasuryspend?: string;
  txid?: string;
  vout?: number;
  tree?: number;
  sequence: number;
  amountin?: number;
  blockheight?: number;
  blockindex?: number;
  scriptSig?: {
    asm: string;
    hex: string;
  };
}

export interface DecredRpcTxOutput {
  value: number;
  n: number;
  version: number;
  scriptPubKey: DecredRpcScriptPubKey;
}

export interface DecredRpcTransaction {
  hex?: string;
  txid: string;
  version: number;
  locktime: number;
  expiry: number;
  vin: Array<DecredRpcTxInput>;
  vout: Array<DecredRpcTxOutput>;
  blockhash?: string;
  blockheight?: number;
  blockindex?: number;
  confirmations?: number;
  time?: number;
  blocktime?: number;
}

export interface DecredDcrdataBlockId {
  blockhash: string;
  blockheight: number;
  blockindex: number;
  time: number;
  blocktime: number;
}

export interface DecredDcrdataTransaction {
  txid: string;
  size?: number;
  version: number;
  locktime: number;
  expiry: number;
  vin: Array<DecredRpcTxInput>;
  vout: Array<DecredRpcTxOutput>;
  tree: number;
  type?: string;
  confirmations?: number;
  block?: DecredDcrdataBlockId;
}
