// Mainnet vectors verified against dcrd stdaddr / stdscript
export const p2pkhAddress = 'DsXq4M3jwnjrRtpnaCrVjqcxyGZKgdmv4Yf';
export const encodedP2pkhAddress =
  '76a9144b4cf1e999b585d811a77846f8fda6d3f643b0a288ac';

export const p2shAddress = 'DcaMoNSJCwS2TXzHkHMHzYB21vjLdhajMpt';
export const encodedP2shAddress =
  'a9141fd0287869bc74cd6edbe7f18a3334855c1b900d87';

export const unsupportedAddresses = {
  ed25519P2pkh: 'Def1kqaCj4y2PixKoRRqYKcFo8R5VxuWhJY',
  schnorrP2pkh: 'DSasfJKG5mZ87Bx9Cgqqymr6CFHMCdvUVKx',
  pubkey: 'DkM4RLnCW1BQrUT1pkcL1vq9sdYDw49w7Vn5VmakrxbQLfuqA6fFo',
  testnetP2pkh: 'TsXtHLBFLanxYFW9PbUetQeEZNXFFHdR2hK',
  testnetP2sh: 'TcaR2MZobjV8ZtfeZfyT97CHc2hGCRTGyAG',
  badChecksum: 'DsXq4M3jwnjrRtpnaCrVjqcxyGZKgdmv4Yg',
  bitcoinLegacy: '1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa',
  bitcoinBech32: 'bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4',
  firoAddress: 'a3io3zMLfg9nchA3KSoSEvPz1tztnKDuaT',
  empty: '',
};

export const unsupportedScripts = {
  ed25519P2pkh: '76a9144b4cf1e999b585d811a77846f8fda6d3f643b0a28851be',
  schnorrP2pkh: '76a9144b4cf1e999b585d811a77846f8fda6d3f643b0a28852be',
  pubkey:
    '21025ceeba2ab4a635df2c0301a3d773da06ac5a18a7c3e0d09a795d7e57d233edf1ac',
  stakeSubmission: 'ba76a9144b4cf1e999b585d811a77846f8fda6d3f643b0a288ac',
  stakeGen: 'bb76a9144b4cf1e999b585d811a77846f8fda6d3f643b0a288ac',
  stakeRevoke: 'bc76a9144b4cf1e999b585d811a77846f8fda6d3f643b0a288ac',
  stakeChange: 'bd76a9144b4cf1e999b585d811a77846f8fda6d3f643b0a288ac',
  treasuryAdd: 'c076a9144b4cf1e999b585d811a77846f8fda6d3f643b0a288ac',
  treasuryGen: 'c176a9144b4cf1e999b585d811a77846f8fda6d3f643b0a288ac',
  opReturn: '6a04deadbeef',
  over60Bytes: '00'.repeat(61),
  oddLength: '76a91',
  nonHex: '76a9zz',
  empty: '',
};
