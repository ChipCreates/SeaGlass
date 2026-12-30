#!/usr/bin/env bash
set -euo pipefail

ANDROID_MAIN="src-tauri/gen/android/app/src/main"
RES_DIR="$ANDROID_MAIN/res"

if [ ! -d "$ANDROID_MAIN" ]; then
  echo "Error: $ANDROID_MAIN not found. Run 'cargo tauri android init --ci' first." >&2
  exit 1
fi

# 1. Apply Sea Glass Android launcher icons over Tauri's default init template icons
rm -f "$RES_DIR"/drawable*/ic_launcher_foreground.xml \
      "$RES_DIR"/drawable*/ic_launcher_background.xml
cp -rf src-tauri/icons/android/* "$RES_DIR/"
cp -f src-tauri/icons/android/mipmap-anydpi-v26/ic_launcher.xml \
      "$RES_DIR/mipmap-anydpi-v26/ic_launcher_round.xml"

# 2. Configure MainActivity.kt for true edge-to-edge immersive fullscreen
#    (draws behind display cutout, hides status & navigation bars with sticky swipe reveal)
MAIN_ACTIVITY=$(find "$ANDROID_MAIN/java" -name "MainActivity.kt" | head -n 1)
if [ -z "$MAIN_ACTIVITY" ]; then
  echo "Error: MainActivity.kt not found under $ANDROID_MAIN/java" >&2
  exit 1
fi

PKG_LINE=$(grep -m1 '^package ' "$MAIN_ACTIVITY")
cat > "$MAIN_ACTIVITY" <<EOF
$PKG_LINE

import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    enableImmersiveFullscreen()
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) {
      enableImmersiveFullscreen()
    }
  }

  private fun enableImmersiveFullscreen() {
    WindowCompat.setDecorFitsSystemWindows(window, false)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
      val params = window.attributes
      params.layoutInDisplayCutoutMode =
        WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
      window.attributes = params
    }
    val controller = WindowInsetsControllerCompat(window, window.decorView)
    controller.hide(WindowInsetsCompat.Type.systemBars())
    controller.systemBarsBehavior =
      WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
  }
}
EOF

# 3. Lock Android phone orientation to portrait in AndroidManifest.xml
MANIFEST="$ANDROID_MAIN/AndroidManifest.xml"
if [ -f "$MANIFEST" ] && ! grep -q 'android:screenOrientation=' "$MANIFEST"; then
  sed -i 's|<activity\b|<activity\n            android:screenOrientation="portrait"|' "$MANIFEST"
fi

echo "Patched Android project: icons, immersive fullscreen MainActivity.kt, portrait orientation."
