# Third-party material in vela-wear-m3

Original project adaptations: Copyright (C) 2026 heDuke.

- AndroidX Wear Compose Material3 reference algorithms, geometry, tokens and check animation: The Android Open Source Project, Apache-2.0. Pinned reference: https://github.com/androidx/androidx/tree/2f557dc1f1ec71edae73e2c16b0e446523c644b7/wear/compose/compose-material3. Adapted for Vela templates, JavaScript and pre-rendered graphics; not an official AndroidX port.
- Horologist media UI (media/ui-material3) and audio UI (audio/ui-material3) layout constants, shape parameters, LottiePlaceholders static icon paths and the rounded_headphones_24 / rounded_media_output_off_24 drawables (tools/icons/media_headphones.svg, media_output_off.svg): Google, Apache-2.0. Pinned reference: https://github.com/google/horologist/tree/cdf245ceee02549a16d2da519a55e1e4d96777c3. Re-implemented as Vela templates and pre-rendered PNGs; golden screenshots are not included.
- Material Symbols / Material Icons (Rounded) SVGs in tools/icons and raster derivatives: Google, Apache-2.0, https://github.com/google/material-design-icons. No exclusive rights in these icons are granted.
- Noto Sans SC rendered glyph images: source font Copyright 2014-2021 Adobe; OFL-1.1. Full notice in licenses/NotoSansSC-OFL.txt. Download URL and SHA-256 in tools/font-source.json. The font binary is an optional local development input, not bundled in this package. Font software retains OFL; generated artwork is not relicensed font software.
- Historical v3 graphics, including the saved-text and M3 logo raster artwork, were generated from the documented v3 pipeline. Its optional Google Sans Flex font input is OFL-1.1; see licenses/GoogleSansFlex-OFL.txt. These raster works do not include font binaries.

All upstream rights and notices remain. Apache-2.0 text: licenses/Apache-2.0.txt. The project-owned implementation and adaptations in version 0.2.1 and later are licensed under Apache-2.0, subject to applicable upstream obligations. Upstream designs, code, icons, names and fonts retain their respective rights. Material, Material 3, Wear OS, Android and Google are trademarks of Google LLC; Xiaomi and Vela are trademarks of their respective owners. This project is not affiliated with, sponsored or endorsed by Google or Xiaomi. No trademark license is granted.

Vela SDK/system fonts, emulator binaries, and development dependencies are not distributed by this package. Runtime text uses the consuming device's system font.
