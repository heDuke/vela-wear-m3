// SPDX-License-Identifier: Apache-2.0
// Copyright (C) 2026 heDuke.
  onDialogVisibilityChanged(visible) {
    const epoch = ++dialogEpoch
    this.dlgEntering = !!visible
    if (!visible) return
    this.later(() => {
      if (epoch === dialogEpoch) this.dlgEntering = false
    }, $[OV_IN])
  },
  pageHide() {
    ++dialogEpoch
    this.dlgEntering = false
  },
