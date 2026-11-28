# Gas Tracker — ETH Gas & Bitcoin Fees (browser extension)

Ethereum gas price in **gwei on your toolbar badge**, Bitcoin mempool fees, Base / Arbitrum / BNB Chain / Polygon gas,
transaction cost in USD and a **low-gas desktop alert**. Manifest V3, works in Firefox (and Chromium-based browsers).

- Ethereum: next base fee + median priority tip (25/50/90 percentiles) over the last 10 blocks via `eth_feeHistory`
- Bitcoin: `mempool.space/api/v1/fees/recommended`
- L2 / sidechains: `eth_gasPrice` from public [publicnode](https://publicnode.com) RPC
- USD cost: 21,000 gas transfer, ~150,000 gas swap, 140 vB BTC transaction; prices from Binance public API

No account, no wallet connection, no tracking, no remote code. Settings stay in `storage.local`.

## Install
- Firefox: [addons.mozilla.org](https://addons.mozilla.org/en-US/firefox/addon/gas-tracker-eth-gas-bitcoin-fe/) (under review)
- Manual: load `src/` as a temporary add-on (`about:debugging`) or an unpacked extension (`chrome://extensions`).

## Build
`python3 build.py` → `dist/gas-tracker-<version>.zip` (icons are generated in pure Python).

## Related free tools
- [Crypto price alerts in Telegram](https://t.me/crypto_price_alerts_777_bot)
- [Crypto DCA calculator](https://crypto-dca-calculator.pages.dev/?ref=gas-gh)
- [Crypto Price Ticker extension](https://github.com/kraiwen23/crypto-price-ticker-extension) · [Crypto Portfolio extension](https://github.com/kraiwen23/crypto-portfolio-extension)

MIT License.
