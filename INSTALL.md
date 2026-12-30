# Installing & Building Sea Glass

> Back to [**README.md**](README.md)

Sea Glass targets **Linux**, **Windows**, **macOS (Universal)**, **Android**, and **Web / PWA** from one shared **Rust + React + Tauri 2 + SQLite3** codebase.

---

## Option 1: Prebuilt Downloads (Recommended)

Grab the latest installers for your platform from the [GitHub Releases](https://github.com/ChipCreates/SeaGlass/releases) page:

| Platform | Package | Notes |
| --- | --- | --- |
| **Linux** | `.AppImage` / `.deb` | Includes freedesktop `.desktop` launcher entry & app icon |
| **Windows** | `.msi` / `-setup.exe` | NSIS or MSI installer |
| **macOS** | `.dmg` *(Universal)* | Runs natively on both Apple Silicon (`arm64`) and Intel (`x86_64`) |
| **Android** | `.apk` / `.aab` | Side-load `.apk` directly (portrait-locked) |
| **Web / PWA** | GitHub Pages | Installable directly from Chrome, Edge, Safari, or Firefox |

### Linux `.deb` Install
```bash
sudo dpkg -i "Sea Glass_*.deb"
```
Your app menu will automatically pick up the **Sea Glass** `.desktop` entry and icon.

### Linux `.AppImage` Run
```bash
chmod +x "Sea Glass_*.AppImage"
./"Sea Glass_*.AppImage"
```

---

## Option 2: Build from Source

### Prerequisites

#### Common
- **Node.js** 22+ & `npm`
- **Rust** stable toolchain (`rustup` — `rustc` & `cargo`)
- **wasm-pack** (for Web/WASM builds):
  ```bash
  curl https://rustwasm.github.io/wasm-pack/installer/init.sh -sSf | sh
  rustup target add wasm32-unknown-unknown
  ```
- **Tauri CLI v2** (for desktop & mobile builds):
  ```bash
  cargo install tauri-cli --version "^2.0" --locked
  ```

#### Linux System Libraries (Debian / Ubuntu)
```bash
sudo apt-get update
sudo apt-get install -y \
  libwebkit2gtk-4.1-dev \
  libappindicator3-dev \
  librsvg2-dev \
  patchelf \
  libssl-dev
```

#### macOS (Universal)
```bash
rustup target add aarch64-apple-darwin x86_64-apple-darwin
```

#### Android
- **Java 17** (Temurin / OpenJDK)
- **Android SDK** (`platform-tools`, `platforms;android-34`, `build-tools;34.0.0`)
- **Android NDK** (`ndk;26.3.11579264`)
- Export `ANDROID_HOME`, `NDK_HOME`, and `ANDROID_NDK_HOME`
- Rust targets:
  ```bash
  rustup target add aarch64-linux-android armv7-linux-androideabi x86_64-linux-android
  ```

---

### Quick Start (Web / PWA)

```bash
git clone https://github.com/ChipCreates/SeaGlass.git
cd SeaGlass

npm install
npm run build:wasm   # Compile crates/seaglass-core -> src/wasm/pkg
npm run dev          # Start Vite dev server at http://localhost:3000
```

Production Web/PWA build:
```bash
npm run lint
npm run build
```

For GitHub Pages subpath hosting, set `VITE_BASE`:
```bash
VITE_BASE=/SeaGlass/ npm run build
```

---

### Run Rust Tests

```bash
cargo test -p seaglass-core -p seaglass-db
```

---

### Desktop App (Tauri 2)

Development mode with live reload:
```bash
cargo tauri dev
```

Release binary (no installer bundle):
```bash
cargo tauri build --no-bundle
```

Full platform installer bundles (`.deb` + `.AppImage` on Linux, `.msi` + `.exe` on Windows, `.dmg` on macOS):
```bash
cargo tauri build
```

macOS Universal bundle:
```bash
cargo tauri build --target universal-apple-darwin
```

---

### Android App (Tauri 2 Mobile)

Initialize the Android project once (if `src-tauri/gen/android` does not exist):
```bash
cargo tauri android init
```

Build APK / AAB:
```bash
cargo tauri android build --apk --aab
```

Release APKs/AABs are output under `src-tauri/gen/android/app/build/outputs/`.

---

## SQLite3 Save Location

Native builds store player progress, scores, stars, boosters, cove tasks, and settings in WAL-mode **SQLite3** at Tauri's `app_local_data_dir`:

| Platform | Typical Path |
| --- | --- |
| **Linux** | `~/.local/share/com.chipcreates.seaglass/seaglass.sqlite3` |
| **Windows** | `%LOCALAPPDATA%\com.chipcreates.seaglass\seaglass.sqlite3` |
| **macOS** | `~/Library/Application Support/com.chipcreates.seaglass/seaglass.sqlite3` |
| **Android** | App internal data directory (`seaglass.sqlite3`) |

---

## CI/CD Workflows

Automated GitHub Actions live under `.github/workflows/`:
- **`ci.yml`** — Runs on every push/PR to `main` (`cargo fmt`, `cargo test`, `wasm-pack`, `tsc --noEmit`, `vite build`).
- **`release.yml`** — Runs on version tags (`v*`) or manual dispatch to build **Linux**, **Windows**, **macOS Universal**, **Android**, and deploy **Web / PWA** to GitHub Pages.
