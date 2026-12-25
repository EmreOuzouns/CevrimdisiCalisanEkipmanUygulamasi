[English](README.md) | [Türkçe](README.tr.md)

# Offline-First Lab Equipment Tracker

![CI](https://github.com/EmreOuzouns/CevrimdisiCalisanEkipmanUygulamasi/actions/workflows/ci.yml/badge.svg)

A system for tracking loaned university lab equipment (development boards, Raspberry Pis, VR headsets) and consumables (filament, microSD cards) even when internet connectivity drops.

When offline, tablets keep recording operations locally. Once connectivity returns, the server and devices sort all operations into the same global order and replay them so conflicting records resolve identically everywhere.

## Screenshots

| Home | Action & QR | Inventory | Sync & History | Demo & Settings |
|---|---|---|---|---|
| <img src="docs/ekran_goruntuleri/ana_sayfa.png" width="180" alt="Home" /> | <img src="docs/ekran_goruntuleri/islem_qr.png" width="180" alt="Action and QR" /> | <img src="docs/ekran_goruntuleri/envanter.png" width="180" alt="Inventory" /> | <img src="docs/ekran_goruntuleri/senkron_gecmis.png" width="180" alt="Sync and History" /> | <img src="docs/ekran_goruntuleri/ayarlar_demo.png" width="180" alt="Demo and Settings" /> |

## Project structure

```text
core/              UI-independent synchronization module (@ekipman/core)
cli/               Command-line scenario runner
server/            Node.js HTTP server (GET /baslangic, POST /senkron)
mobile/            React Native (Expo) mobile app and SQLite layer
demo_qr/           Offline demo QR code generator
ornekler/          Sample initial state and 24-command scenario
test_senaryolari/  Additional test scenarios and expected JSONL outputs
```

## Requirements

- Node.js 20 or newer
- Expo Go or an Android emulator (for running the mobile app)
- Python 3.8 or newer (for external verification scripts)

## Setup and running

Install dependencies and build from the repository root:

```bash
npm install
npm run build
```

Run tests:

```bash
npm test
```

Run a CLI scenario on Windows:

```bat
calistir.bat ornekler\baslangic.json ornekler\komutlar.jsonl > sonuclar.jsonl
```

On Linux or macOS:

```bash
./calistir.sh ornekler/baslangic.json ornekler/komutlar.jsonl > sonuclar.jsonl
```

Start the HTTP server:

```bash
node server/dist/main.js ornekler/baslangic.json 8080
```

In a separate terminal, start the mobile app:

```bash
cd mobile
npm install
npx expo start --android
```

The Android emulator reaches the local server at `http://10.0.2.2:8080`. On a physical phone over the same Wi-Fi network, enter your computer's local IP address. To test QR scanning, open [demo_qr/qr_kartlari.html](demo_qr/qr_kartlari.html) in a browser.

## How it works

Each device keeps a Lamport logical clock. Operations are ordered by clock value first, breaking ties by device ID. Current state is rebuilt by replaying all operations in that order from the initial snapshot; if an earlier-clock operation arrives later and lands in the middle, a previously accepted record can turn into `RED` (rejected).

On Wi-Fi, all pending operations are flushed at once; on mobile data, up to `mobil_paket` operations are sent per sync. Below `pil_esigi`, syncing is deferred without counting as a network failure. Network errors and dropped responses double the backoff timer up to a configured ceiling. The server deduplicates seen operation IDs so nothing is applied twice.

Equipment codes use the format `EKP-<id>-<checksum>`, where the checksum is the sum of ASCII values in `<id>` modulo 100.

On mobile, pending operations, known records, clock, and counter are written to `ekipman_takip.db` inside a single SQLite transaction. Retry count and next attempt time live in memory and reset on app restart. Battery threshold, batch limit, backoff limits, and user roles come from `baslangic.json`.

## Test scenarios

`test_senaryolari/` contains five scenarios with expected JSONL outputs:

| Scenario | Covered cases |
|---|---|
| `senaryo1` | Loan limit (`LIMIT_ASIMI`), mobile batch limit, rolled-back loan |
| `senaryo2` | Exponential backoff, `ZAMAN_GERI`, low battery, crash during write |
| `senaryo3_zincirleme_geri_alma` | One offline operation rolling back 5 operations across two other tablets |
| `senaryo4_oncelik_ve_stok` | Error precedence, `BULUNAMADI` for `EKP-E99-83`, response loss, stock race |
| `senaryo5_esit_saat_yarisi` | 4-device clock tie where a rejected op flips back to accepted on replay |

## Authors

- Emre Ouzoun
- Doğukan Ballıoğlu

## License

Licensed under the [MIT License](LICENSE).
