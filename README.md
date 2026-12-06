# AeroShield Antivirus

A modern Windows desktop antivirus and system security suite built with **Electron**, **React**, **TypeScript**, **Tailwind CSS**, and **SQLite**. AeroShield combines signature-based and heuristic file scanning, real-time monitoring, quarantine management, system optimization, live performance telemetry, and a floating desktop widget in one clean interface.

---

## 🔑 Free Unlimited License Key

Anyone can unlock **AeroShield Antivirus** for **free with unlimited validity** (never expires) using the master key below:

```text
ADMIN-MASTER-KEY
```

### How to Activate Free Unlimited Access
1. Launch **AeroShield Antivirus**.
2. Create an account (or sign in) with your email and password.
3. On the **License Key Activation** screen, enter:
   ```text
   ADMIN-MASTER-KEY
   ```
4. Click **Verify & Open Dashboard** — all antivirus and system utility features will be unlocked permanently with no expiry.

> **Alternative:** Logged-in users can also click **Claim 2-Day Free Trial Key** on the activation screen to generate a temporary `FREE-XXXX-XXXX` trial key.

---

## 📦 Download & Install (Windows `.exe`)

Pre-built Windows executables are included in the [`release/`](./release) folder:

- **Installer (Recommended):** [`release/AeroShield Antivirus Setup 0.0.0.exe`](./release/AeroShield%20Antivirus%20Setup%200.0.0.exe) — Installs AeroShield Antivirus on your Windows PC.
- **Portable Version:** [`release/AeroShield Antivirus 0.0.0.exe`](./release/AeroShield%20Antivirus%200.0.0.exe) — Run directly without installation.

> **Note for GitHub Hosting:** Each `.exe` file is ~108 MB, which exceeds GitHub's standard 100 MB per-file push limit. When uploading to GitHub:
> - **Option A (Recommended):** Push the source code to your repository and attach the `.exe` files from `release/` under **GitHub Releases**.
> - **Option B:** Use **Git LFS** (`git lfs install`) — a `.gitattributes` file tracking `*.exe` is already included in this folder.

---

## ✨ Features

### Core Security
- **Security Dashboard:** Central overview of protection status, active shields, CPU/RAM/Drive usage, and an hourly **Background Auto-Scan** toggle.
- **Quick Scan, Full Scan & Custom Scan:** Scan critical paths, entire drives, or user-selected folders with SHA-256 signature comparison and file-entropy heuristic inspection.
- **Real-Time Protection:** Live filesystem monitoring of your Downloads directory to catch suspicious files automatically.
- **Quarantine Vault:** Isolate, review, restore, or permanently delete detected files backed by a local SQLite database.

### Advanced Shields
- **AI Threat Analysis:** Inspects suspicious patterns and heuristic rules.
- **Privacy Protection:** Controls for safeguarding sensitive local data and activity traces.
- **Network Security:** Monitor network connections, ports, and shield status.

### System Utility & Telemetry
- **Performance Monitor:** Live tracking charts for **CPU Usage**, **RAM Memory**, **Disk Storage**, and **Network Traffic**.
- **System Optimization:** Clean Windows temporary files and empty the Recycle Bin to reclaim disk space.
- **System Tools, Logs, Updates & Reports:** Built-in utilities, scan history logs, update status, and security reports.
- **Floating Desktop Widget:** Quick-access desktop widget with Light/Dark theme support.

---

## 🛠️ Tech Stack

- **Desktop Shell:** Electron (`41.x`)
- **Frontend:** React 18, TypeScript, React Router, Tailwind CSS, Framer Motion, Lucide Icons
- **Local Storage / Engine:** Node.js (`crypto`, `fs`), SQLite3
- **Auth & License Registry:** Supabase (with local fallback registry)
- **Bundling & Packaging:** Vite, esbuild, electron-builder

---

## 🚀 Run or Build from Source

### Prerequisites
- **Node.js** (v18+ recommended)
- **npm**
- Windows OS (for Windows `.exe` packaging and Windows drive/cleanup utilities)

### Development Setup
```bash
# 1. Install dependencies
npm install

# 2. Start Vite dev server
npm run dev
```

In a separate terminal (after building Electron main/preload):
```bash
# Build frontend & Electron bundles
npm run build

# Launch Electron app
npm start
```

### Build Windows `.exe`
```bash
npm run build:exe
```
This builds the React + Electron bundles and outputs the NSIS installer and portable `.exe` into `release-v2/`.

---

## 📁 Project Structure

```text
├── build/                 # App icons & installer assets
├── electron/              # Electron main process, preload, scanner, SQLite DB
│   ├── main.ts
│   ├── preload.ts
│   ├── scanner.ts
│   └── database.ts
├── public/                # Static public assets
├── release/               # Pre-built Windows .exe installer & portable binary
├── src/                   # React + TypeScript UI
│   ├── components/        # Reusable UI components & Desktop Widget
│   ├── lib/               # Supabase client configuration
│   └── pages/             # Dashboard, Scans, Performance, About, Auth, etc.
├── index.html
├── package.json
└── vite.config.mts
```

---

## 👨‍💻 Developer

Designed & Developed by **Vishal**  
🔗 Portfolio: [https://vishaldeveloper224.github.io/portfolio/](https://vishaldeveloper224.github.io/portfolio/)
