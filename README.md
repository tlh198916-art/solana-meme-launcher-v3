# MemeForge V3
This version adds server-side metadata publishing and Metaplex Token Metadata instruction creation.

## Setup
1. Install Node.js 20+.
2. `npm install`
3. Copy `.env.example` to `.env`.
4. Create a Pinata JWT with upload permissions and put it in `.env`.
5. `npm start`
6. Open `http://localhost:3000`.
7. Keep `NETWORK=devnet` until fully tested.

The treasury is preconfigured to `G5LGodJM2QYhd9YthPvxTgRtkypXS7r722wdF5CQTXJ2` and the platform fee to 0.05 SOL.

Keep the Pinata JWT server-side; never put it in browser JavaScript. Pinata documents public file and JSON upload APIs. Solana documents Metaplex Token Metadata as the metadata account/URI layer for standard SPL tokens.

For mainnet, change `NETWORK=mainnet-beta` only after devnet testing and verify all fee disclosures. Network/protocol fees can be additional to your platform fee.
