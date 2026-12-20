# QuietPay

Get paid without publishing your salary.

QuietPay is a story-led, interactive guide to onchain privacy for freelancers who get paid in stablecoins. It follows Ada, a fictional Lagos designer paid 1,200 USDT monthly on BNB Smart Chain, and shows what anyone with her public wallet address can learn about her income. It then walks through receiving privately with an AnomaPay Pay Address and proving income selectively, only when she chooses to.

Built by Emmanuel Eni for the AnomaPay track ("Onchain Privacy Made Easy") of the BNB Chain Privacy Hackathon. Deadline 15 January 2027, 23:59 UTC.

## What is in the app

1. **The exposure story.** A 12 month timeline scrubber with a public wallet view and a shielded view, plus a stranger's notebook that updates as the months pass.
2. **Create a Pay Address.** In-browser keyring and Pay Address creation. The app tries the real AnomaPay SDK (`@anomaorg/anoma-app-sdk`) from a CDN first and labels the result. If the SDK cannot load, it generates a clearly labelled simulated address so the tour still works.
3. **Guided private payment.** A step-by-step mint, shielded transfer and burn walkthrough for one invoice, showing who can see what at each step.
4. **Selective disclosure receipt.** Choose which income fields to reveal, generate a receipt with a SHA-256 verification code, and verify the code in the page.
5. **Plain-language glossary.** Eight privacy terms in English and Nigerian Pidgin, with sources linked.

## Honest scope

| Part | Status | Notes |
| --- | --- | --- |
| Exposure timeline and story | Real, in browser | Fictional person, real visibility rules, sources linked in the app. |
| Pay Address creation | Real SDK if it loads, labelled either way | Uses `createUserKeyring` and `getPayAddressFromKeyring` from `@anomaorg/anoma-app-sdk` when the CDN module loads, and validates with `isValidPayAddress`. Demo keys are ephemeral, never stored and never sent anywhere. If the SDK fails to load, the address is simulated and says so on screen. |
| Guided private payment | Simulated settlement | No funds move. No transaction hashes are invented. Real settlement needs Anoma Pay backend and indexer access from Heliax, plus real funds on BSC mainnet. |
| Income receipt | Real, in browser | SHA-256 fingerprint over the fields the user chooses to reveal. |
| Production path | Documented below | Passkey keyring, indexer key registration, Permit2 mint on BSC, shielded transfer, burn. |

Never send real funds to a demo address created by this page. The keyring is not stored, so funds sent to it would be unrecoverable.

## Production path with AnomaPay

Following the official guide at https://docs.anoma.net/build-simple-app:

1. Create or restore a private keyring from a WebAuthn passkey (`createUserKeyringFromPasskey`), persisted securely by the user.
2. Display the Pay Address (`getPayAddressFromKeyring`) for invoices.
3. Register discovery keys with the Anoma Pay indexer so incoming resources can be routed.
4. Mint: connect a BSC wallet with wagmi, sign a Permit2 authorisation, deposit ERC-20 tokens into the shielded pool.
5. Transfer: send shielded value to a receiver Pay Address, validated with `isValidPayAddress`.
6. Burn: withdraw to an EVM wallet in the amount and at the time the user chooses.
7. Poll the backend for transaction confirmation.

Prerequisites from the Anoma docs: Node 22+, a React app with wagmi configured, and access to Anoma Pay backend, indexer and Envio endpoints (contact Heliax for credentials). BSC is a supported chain in the SDK.

## Run it locally

No build step and no dependencies. Any static file server works:

```bash
cd app
python3 -m http.server 8000
# open http://localhost:8000
```

Or open `index.html` directly in a browser. The SDK attempt needs network access to the CDN; without it, the app falls back to the labelled simulation and everything else still works.

## Files

- `index.html` page structure and copy
- `styles.css` styling, mobile first, no external fonts or images
- `app.js` timeline, Pay Address creation, guided payment, receipt, glossary
- `LICENSE` MIT

## Sources

- BNB Chain Privacy Hackathon announcement: https://www.bnbchain.org/en/blog/introducing-the-bnb-chain-privacy-hackathon-with-65-000-in-base-prizes
- Anoma docs, Build a Simple App: https://docs.anoma.net/build-simple-app
- Anoma docs, Transfers: https://docs.anoma.net/transfers
- HackQuest, BNB Privacy Hackathon: https://www.hackquest.io/hackathons/BNB-Privacy-Hackathon

QuietPay is an educational demo, not a wallet and not financial advice.
