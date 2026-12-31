// SPDX-License-Identifier: Apache-2.0
// Copyright (C) 2026 heDuke. Upstream material retains its own terms; see NOTICE.
// Optional @system.volume binding for media-settings / media-volume-level (declare system.volume in manifest features).
import volume from '@system.volume'
let mdvBound=false,mdvSeen=false,mdvLast=-1
