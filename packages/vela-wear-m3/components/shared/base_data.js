// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 heDuke. Upstream material retains its own terms; see NOTICE.
    exiting: false,
    pressId: '',
    relId: '',
    tt0: '1',
    tt1: '0',
    tt2: ':',
    tt3: '0',
    tt4: '8',
    h24: true,
    siSt: siStyle(SI, 0),
    // #if round
    siEnds: siEndStyles(SI, 0),
    // #endif
    dbg: '',

    siVisible: false,
    siSrc: SI.round ? SI.images[0] : '',
    demoMode: '',
    cfIconOn: false,

    pageTitle: '',
    feedback: {},
    topGlyphs:timeGlyphs('10:08'),clockGlyphs:timeGlyphs('10:08',false,$[W]),statusGlyphs:timeGlyphs('10:08',true,$[W]),
    cfBlobOn:false,cfTextOn:false,
