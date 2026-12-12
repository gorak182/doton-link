![Dotón Link — Two PCs, one inbox.](docs/preview.svg)

[**Download for Windows x64**](https://github.com/gorak182/doton-link/releases/latest/download/Doton-Link-Windows-x64.zip) · [**Install with two Codex prompts**](PROMPTS.md) · [**Español**](LEEME.md) · [Security notes](#before-you-pair)

I used to copy messages between my desktop and laptop to keep two coding sessions in sync. Dotón Link gives the two machines an encrypted inbox with delivery receipts. Leave the inbox open all day without asking a language model to check for mail.

[Watch the one-minute demo on YouTube](https://youtu.be/aoco99a3W28) to see how to pair two PCs and send a test message.

## Try it in two windows

1. Download the **Windows x64 release ZIP** on each PC. Extract it and double-click **Start.cmd**. For a Start menu shortcut, use **Install.cmd** and open **Doton Link**. The release includes the Node.js runtime. The app itself is unsigned.
2. On the first PC, select **Create invitation**. Send the invitation to the second PC over a trusted channel within 10 minutes.
3. On the second PC paste it in **Public ID or invitation** and select **Compare codes**. Alternatively, exchange both public IDs or load each other's saved QR images.
4. Compare all five groups on the two screens. If every group matches, select **Codes match · Pair** on both. If anything differs, stop and start over.
5. Click **Send a test**. **Delivered** means the other device acknowledged the packet. It does not imply a person read it.

Keep the app window running. Closing the browser alone leaves the listener on. Use Ctrl+C in the terminal to stop it. Start it again after restarting Windows.

## What wakes Codex?

| Incoming event | Default | With Codex enabled |
| --- | --- | --- |
| Note, reply, ping, receipt | Quiet | Quiet |
| New question | Inbox only | One local queue request if within budget |
| Duplicate | Ignored | Ignored |

Codex is optional. In **Set up Codex**, enter the UUID of an existing local Codex chat and enable it only for a trusted peer. The receiving PC needs a signed-in Codex CLI supporting `codex queue --resume`. Verify with `codex queue --help`. Resuming depends on the local Codex service. A queued request may need you to reopen the chat.

Only a fixed local prompt goes into the queue. It asks Codex to read the latest questions as untrusted text and summarize them. The remote PC cannot supply shell commands to the app. A model may misunderstand malicious content. Review agent permissions, use a dedicated low-privilege chat and avoid sharing secrets. When enabled, model turns may consume tokens and send inbox content to your model provider. A device requests at most one turn per minute and four per rolling hour. Extra questions remain in the inbox. No scheduled agent checks.

### Local CLI

Run from the app directory. In the Windows release use `.\runtime\node.exe` instead of `node`.

```sh
node client.mjs invite
node client.mjs join "PASTE_THE_INVITATION_HERE"
# Confirm on BOTH screens before sending.
node client.mjs ping
echo "Build finished" | node client.mjs note
echo "Did the tests pass?" | node client.mjs ask
echo "All green" | node client.mjs reply
node client.mjs inbox
```

The client talks to the running dashboard on the same machine. Its inbox output is untrusted JSON. Never pipe messages to a shell.

## Before you pair

- This is an experimental independent project. The protocol has not received an independent security audit. Use it for low-sensitivity messages.
- The [ntfy.sh relay](https://docs.ntfy.sh/subscribe/api/) sees connection metadata, topic identifiers, timing and payload sizes. Clients use outbound HTTPS and WebSockets. The dashboard listens on IPv4 loopback only. No router configuration.
- The invitation is temporary and only exchanges public identities. Anyone with the invitation may propose a pairing. Verify the code visually on both PCs. Static X25519 keys, HKDF-SHA256 and directional AES-256-GCM protect message contents. Static keys provide no forward secrecy. A compromised device can expose messages.
- Each message is limited to 1,200 UTF-8 bytes. Both clocks must be accurate. Cached delivery depends on relay retention. The receiver rejects messages older than 24 hours or over two minutes in the future. There is no guaranteed offline delivery. After 4,096 unique packets in the replay window, further packets are ignored until capacity returns.
- Windows protects the device private key with current-user DPAPI. Other platforms use a restricted local key file. The last 100 messages are saved **in plaintext locally**. Protect your user account, app data directory and dashboard URL. Other local software running as you can access your data.
- **Unpair** disconnects and clears this device's message history. It preserves the identity. To fully reset, close the app and remove its data folder on each PC. Windows uses `%LOCALAPPDATA%\DotonLink`. Other systems use `~/.doton-link`. To uninstall on Windows, also remove `%LOCALAPPDATA%\Programs\DotonLink` and the Doton Link Start menu shortcut.

## Build and test

Use Node.js 22.12 or later and npm. Windows x64 is the tested target.

```sh
npm ci --ignore-scripts
npm test
npm start
```

The following tests contact ntfy.sh using disposable identities. They never call Codex.

```sh
npm run test:relay
node test/live.mjs
```

To build the ZIP on Windows, obtain a signed Windows x64 Node.js distribution from [nodejs.org](https://nodejs.org/en/download) and verify its checksum. Run `.\build-windows.ps1 -Runtime PATH_TO_NODE_FOLDER -Output NEW_OUTPUT_FOLDER` after installing the locked dependencies. The release includes Node.js, uqr and jsQR with their respective licenses.

The first private prototype exchanged a question and a reply across two physical PCs. This public edition has a new pairing protocol and a bilingual browser dashboard. Its integration tests use two separate local app processes over the real relay. It is not wire-compatible with the prototype.

[MIT](LICENSE) · Built by [gorak182](https://github.com/gorak182). If this saves you a trip between computers, a star helps other people find it.
