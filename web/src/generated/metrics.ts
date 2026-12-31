// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.

/** In units: pixels on a screen whose shorter side has as many as it is designed for. Those in `tiny` are pixels. */
export const sizes = {
  "designedFor": 466,
  "control": {
    "small": 48,
    "medium": 64,
    "large": 84
  },
  "icon": {
    "small": 26,
    "medium": 34,
    "large": 46
  },
  "iconWide": 4,
  "gap": 12,
  "pad": 22,
  "thumb": 36,
  "text": {
    "small": 20,
    "text": 26,
    "title": 34,
    "display": 64
  },
  "wordsGap": 14,
  "focus": {
    "gap": 3,
    "width": 3,
    "width_held": 6
  },
  "roundColumn": 0.76,
  "signs": ":./-,;",
  "tiny": {
    "below": 128,
    "row": {
      "share": 0.25,
      "least": 12,
      "most": 20
    },
    "icon": {
      "small": 9,
      "medium": 11,
      "large": 16
    },
    "besideColumn": 4,
    "parts": {
      "switch": {
        "width": 17,
        "height": 9
      },
      "mark": {
        "side": 9
      },
      "slider": {},
      "fader": {
        "length": 40,
        "cap_width": 11,
        "cap_height": 5
      },
      "cell": {
        "side": 17,
        "in_a_grid": 9,
        "gap": 1
      },
      "rating": {
        "star": 13
      },
      "field": {
        "box_is_rows_and": 0,
        "pad": 0,
        "beside_a_part": 0
      },
      "form": {
        "dot": 3
      },
      "tracks": {
        "row": 11,
        "height": 7,
        "side": 4,
        "handle_radius": 2
      },
      "swatches": {
        "side": 12,
        "gap": 2
      },
      "keyboard": {
        "key_height": 10,
        "key_height_round": 10,
        "gap": 1,
        "width_at_most": 0,
        "width_round": 0,
        "typed_line": 13,
        "typed_head": 0
      },
      "keypad": {
        "key": 11,
        "gap": 2,
        "head": 9
      },
      "calendar": {
        "day_width": 17,
        "day_height": 9,
        "head": 9,
        "weekdays": 0
      },
      "chart": {
        "picture": 26
      },
      "level_meter": {
        "height": 5
      },
      "range_bar": {
        "height": 3,
        "value": 7
      },
      "step_progress": {
        "height": 4,
        "gap": 2
      },
      "lines": {
        "pad": 2
      },
      "sensors": {
        "face": 46,
        "vial_width": 60,
        "vial_height": 13,
        "zones": 9,
        "zones_line": 3,
        "zones_value": 7,
        "axis_row": 11,
        "battery": 11,
        "vessel": 40,
        "distance": 11
      },
      "shares": {
        "ring": 46,
        "bar": 9
      },
      "status_dot": {
        "dot": 5
      },
      "pad": {
        "side": 44
      },
      "reorder_list": {},
      "bottom_bar": {
        "height": 13
      },
      "drawer": {
        "row": 14
      },
      "keys": {
        "height": 34
      },
      "step_sequencer": {
        "step_high": 7
      },
      "piano_roll": {
        "height": 40,
        "lane": 11,
        "tools": 11
      },
      "note_lanes": {
        "height": 40
      },
      "mpe_keys": {
        "height": 38
      },
      "xy_field": {
        "field": 44
      },
      "xyz_surface": {
        "height": 50
      },
      "card": {
        "width": 21
      },
      "clip_grid": {
        "height": 11
      },
      "scale_chooser": {
        "keys": 10
      },
      "mixer_strip": {
        "width": 24,
        "switch": 9,
        "pan": 21
      },
      "stereo_meter": {
        "bar": 4
      },
      "transport": {},
      "gradient": {
        "height": 5,
        "handle_radius": 4
      }
    }
  },
  "parts": {
    "switch": {
      "width": 76,
      "height": 42
    },
    "mark": {
      "side": 30
    },
    "slider": {
      "head": 42
    },
    "fader": {
      "length": 240,
      "cap_width": 56,
      "cap_height": 28
    },
    "cell": {
      "side": 84,
      "in_a_grid": 64,
      "gap": 8
    },
    "rating": {
      "star": 56
    },
    "field": {
      "head": 38,
      "row": 42,
      "box_is_rows_and": 14,
      "pad": 8,
      "beside_a_part": 4
    },
    "form": {
      "dot": 10,
      "now_line": 30
    },
    "tracks": {
      "head": 42,
      "row": 52,
      "height": 26,
      "side": 12,
      "handle_radius": 13
    },
    "swatches": {
      "head": 42,
      "side": 48,
      "gap": 12
    },
    "keyboard": {
      "key_height": 54,
      "key_height_round": 46,
      "gap": 5,
      "width_at_most": 640,
      "width_round": 392,
      "typed_line": 50,
      "typed_head": 28
    },
    "keypad": {
      "key": 68,
      "gap": 10,
      "head": 66
    },
    "calendar": {
      "day_width": 47,
      "day_height": 41,
      "head": 46,
      "weekdays": 28
    },
    "chart": {
      "picture": 150
    },
    "level_meter": {
      "height": 18
    },
    "range_bar": {
      "height": 10,
      "value": 24
    },
    "step_progress": {
      "height": 12,
      "gap": 6
    },
    "lines": {
      "pad": 16
    },
    "sensors": {
      "face": 240,
      "vial_width": 300,
      "vial_height": 60,
      "zones": 38,
      "zones_line": 12,
      "zones_value": 26,
      "axis_row": 40,
      "battery": 56,
      "vessel": 170,
      "distance": 46
    },
    "shares": {
      "ring": 200,
      "bar": 30
    },
    "status_dot": {
      "dot": 14
    },
    "pad": {
      "side": 240
    },
    "reorder_list": {
      "row": 54
    },
    "bottom_bar": {
      "height": 76
    },
    "drawer": {
      "row": 62
    },
    "keys": {
      "height": 170
    },
    "step_sequencer": {
      "step_high": 30
    },
    "piano_roll": {
      "height": 230,
      "lane": 60,
      "tools": 48
    },
    "note_lanes": {
      "height": 230
    },
    "mpe_keys": {
      "height": 200
    },
    "xy_field": {
      "field": 240
    },
    "xyz_surface": {
      "height": 300
    },
    "card": {
      "width": 110
    },
    "clip_grid": {
      "height": 52
    },
    "scale_chooser": {
      "keys": 44
    },
    "mixer_strip": {
      "width": 96,
      "switch": 30,
      "pan": 84
    },
    "stereo_meter": {
      "bar": 14
    },
    "transport": {
      "line": 54
    },
    "gradient": {
      "height": 26,
      "handle_radius": 17
    }
  }
} as const;

/** Whether a dial of this kind only turns, and can't be pressed. */
export const dialKinds = {
  "knob": false,
  "knob_without_a_switch": true,
  "crown": true,
  "bezel": true,
  "crown_or_bezel": true,
  "wheel_of_a_mouse": false,
  "arrow_keys": false,
  "none": false
} as const;
/** The same if nobody says of which kind it is. */
export const dialTurnsOnly: boolean = false;
