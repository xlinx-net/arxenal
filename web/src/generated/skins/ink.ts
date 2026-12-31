// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.
import type { Skin } from "../../core/theme.ts";

export const ink: Skin = {
  "id": "ink",
  "name": "Ink",
  "colors": {
    "background": {
      "color": "#000000",
      "on": "#FFFFFF"
    },
    "surface": {
      "color": "#000000",
      "on": "#FFFFFF"
    },
    "raised": {
      "color": "#000000",
      "on": "#FFFFFF"
    },
    "primary": {
      "color": "#FFFFFF",
      "on": "#000000"
    },
    "success": {
      "color": "#FFFFFF",
      "on": "#000000"
    },
    "warning": {
      "color": "#FFFFFF",
      "on": "#000000"
    },
    "danger": {
      "color": "#FFFFFF",
      "on": "#000000"
    },
    "muted": "#FFFFFF",
    "outline": "#FFFFFF",
    "focus": "#FFFFFF"
  },
  "surface": "ink",
  "track": "hatched",
  "thumb": "square",
  "states": {
    "focus": "corners",
    "held_fills": false,
    "pressed_mix": 100,
    "disabled_opa": 0
  },
  "control_round": 0,
  "card_radius": 0,
  "stroke": 3,
  "track_width": 16,
  "density": 96,
  "capitals": false,
  "motion": {
    "quick": 0,
    "normal": 0,
    "slow": 0,
    "springy": false
  },
  "one_bit": true,
  "derived": {
    "background": {
      "ground": "#000000",
      "text": "#FFFFFF",
      "muted": "#FFFFFF",
      "tone_text": {
        "primary": "#FFFFFF",
        "neutral": "#FFFFFF",
        "success": "#FFFFFF",
        "warning": "#FFFFFF",
        "danger": "#FFFFFF"
      },
      "tone_mark": {
        "primary": "#FFFFFF",
        "neutral": "#FFFFFF",
        "success": "#FFFFFF",
        "warning": "#FFFFFF",
        "danger": "#FFFFFF"
      },
      "outline": "#FFFFFF",
      "outline_faint": "#FFFFFF",
      "outline_faintest": "#FFFFFF",
      "dividing_line": "#FFFFFF",
      "picker_line": "#B2B2B2",
      "focus": "#FFFFFF",
      "held_fill": null,
      "row_pressed": "#898989",
      "lightly_pressed": "#141414",
      "card": {
        "fill": "#000000",
        "ink": "#FFFFFF",
        "line": "#FFFFFF"
      },
      "card_pressed": "#FFFFFF",
      "list": {
        "window": {
          "fill": "#FFFFFF",
          "text": "#000000",
          "danger": "#000000",
          "detail": "#000000",
          "chosen": "#000000",
          "icon": {
            "primary": "#000000",
            "neutral": "#000000",
            "success": "#000000",
            "warning": "#000000",
            "danger": "#000000"
          }
        },
        "beside": {
          "text": "#FFFFFF",
          "danger": "#FFFFFF",
          "detail": "#FFFFFF",
          "chosen": "#FFFFFF",
          "icon": {
            "primary": "#FFFFFF",
            "neutral": "#FFFFFF",
            "success": "#FFFFFF",
            "warning": "#FFFFFF",
            "danger": "#FFFFFF"
          },
          "farthest": {
            "text": "#FFFFFF",
            "danger": "#FFFFFF",
            "detail": "#FFFFFF",
            "chosen": "#FFFFFF",
            "icon": {
              "primary": "#FFFFFF",
              "neutral": "#FFFFFF",
              "success": "#FFFFFF",
              "warning": "#FFFFFF",
              "danger": "#FFFFFF"
            }
          }
        }
      },
      "wheel": {
        "ink": "#FFFFFF",
        "line": "#FFFFFF",
        "next": "#FFFFFF",
        "farthest": "#FFFFFF",
        "fading": [
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF"
        ]
      },
      "alert": {
        "primary": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        },
        "neutral": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        },
        "success": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        },
        "warning": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        },
        "danger": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        }
      },
      "avatar": {
        "primary": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        },
        "neutral": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        },
        "success": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        },
        "warning": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        },
        "danger": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        }
      },
      "art": {
        "ink": "#FFFFFF",
        "line": "#FFFFFF"
      },
      "past_bar": {
        "primary": "#727272",
        "neutral": "#727272",
        "success": "#727272",
        "warning": "#727272",
        "danger": "#727272"
      },
      "area": {
        "primary": "#3D3D3D",
        "neutral": "#3D3D3D",
        "success": "#3D3D3D",
        "warning": "#3D3D3D",
        "danger": "#3D3D3D"
      },
      "level_fill": {
        "primary": "#000000",
        "success": "#000000"
      },
      "horizon": {
        "sky": "#000000",
        "ground": "#FFFFFF",
        "on_sky": "#FFFFFF",
        "on_ground": "#000000",
        "wings": "#FFFFFF"
      },
      "near_area": null,
      "presence_icon": "#000000",
      "shares": [
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF"
      ],
      "knob": {
        "fill": "#000000",
        "notch": "#FFFFFF",
        "line": "#FFFFFF"
      },
      "cell": {
        "off": {
          "fill": "#000000",
          "line": "#FFFFFF",
          "bar": "#FFFFFF",
          "rest": "#000000",
          "ink": "#FFFFFF",
          "ring": "#FFFFFF"
        },
        "on": {
          "primary": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          },
          "neutral": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          },
          "success": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          },
          "warning": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          },
          "danger": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          }
        }
      },
      "keys": {
        "white": "#FFFFFF",
        "black": "#000000",
        "line": "#000000",
        "down": "#FFFFFF",
        "mark_white": "#000000",
        "mark_black": "#FFFFFF",
        "ink_white": "#000000",
        "ink_down": "#000000",
        "gone_white": "#000000",
        "gone_black": "#000000"
      },
      "cards": {
        "face": "#FFFFFF",
        "line": "#000000",
        "black": "#000000",
        "red": "#000000",
        "back": "#000000",
        "back_mark": "#FFFFFF",
        "place": "#FFFFFF"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        },
        "neutral": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        },
        "success": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        },
        "warning": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        },
        "danger": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        }
      },
      "learning": "#FFFFFF",
      "no_further": "#000000",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          },
          "success": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          },
          "warning": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          },
          "danger": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          }
        }
      }
    },
    "surface": {
      "ground": "#000000",
      "text": "#FFFFFF",
      "muted": "#FFFFFF",
      "tone_text": {
        "primary": "#FFFFFF",
        "neutral": "#FFFFFF",
        "success": "#FFFFFF",
        "warning": "#FFFFFF",
        "danger": "#FFFFFF"
      },
      "tone_mark": {
        "primary": "#FFFFFF",
        "neutral": "#FFFFFF",
        "success": "#FFFFFF",
        "warning": "#FFFFFF",
        "danger": "#FFFFFF"
      },
      "outline": "#FFFFFF",
      "outline_faint": "#FFFFFF",
      "outline_faintest": "#FFFFFF",
      "dividing_line": "#FFFFFF",
      "picker_line": "#B2B2B2",
      "focus": "#FFFFFF",
      "held_fill": null,
      "row_pressed": "#898989",
      "lightly_pressed": "#141414",
      "card": {
        "fill": "#000000",
        "ink": "#FFFFFF",
        "line": "#FFFFFF"
      },
      "card_pressed": "#FFFFFF",
      "list": {
        "window": {
          "fill": "#FFFFFF",
          "text": "#000000",
          "danger": "#000000",
          "detail": "#000000",
          "chosen": "#000000",
          "icon": {
            "primary": "#000000",
            "neutral": "#000000",
            "success": "#000000",
            "warning": "#000000",
            "danger": "#000000"
          }
        },
        "beside": {
          "text": "#FFFFFF",
          "danger": "#FFFFFF",
          "detail": "#FFFFFF",
          "chosen": "#FFFFFF",
          "icon": {
            "primary": "#FFFFFF",
            "neutral": "#FFFFFF",
            "success": "#FFFFFF",
            "warning": "#FFFFFF",
            "danger": "#FFFFFF"
          },
          "farthest": {
            "text": "#FFFFFF",
            "danger": "#FFFFFF",
            "detail": "#FFFFFF",
            "chosen": "#FFFFFF",
            "icon": {
              "primary": "#FFFFFF",
              "neutral": "#FFFFFF",
              "success": "#FFFFFF",
              "warning": "#FFFFFF",
              "danger": "#FFFFFF"
            }
          }
        }
      },
      "wheel": {
        "ink": "#FFFFFF",
        "line": "#FFFFFF",
        "next": "#FFFFFF",
        "farthest": "#FFFFFF",
        "fading": [
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF"
        ]
      },
      "alert": {
        "primary": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        },
        "neutral": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        },
        "success": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        },
        "warning": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        },
        "danger": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        }
      },
      "avatar": {
        "primary": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        },
        "neutral": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        },
        "success": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        },
        "warning": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        },
        "danger": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        }
      },
      "art": {
        "ink": "#FFFFFF",
        "line": "#FFFFFF"
      },
      "past_bar": {
        "primary": "#727272",
        "neutral": "#727272",
        "success": "#727272",
        "warning": "#727272",
        "danger": "#727272"
      },
      "area": {
        "primary": "#3D3D3D",
        "neutral": "#3D3D3D",
        "success": "#3D3D3D",
        "warning": "#3D3D3D",
        "danger": "#3D3D3D"
      },
      "level_fill": {
        "primary": "#000000",
        "success": "#000000"
      },
      "horizon": {
        "sky": "#000000",
        "ground": "#FFFFFF",
        "on_sky": "#FFFFFF",
        "on_ground": "#000000",
        "wings": "#FFFFFF"
      },
      "near_area": null,
      "presence_icon": "#000000",
      "shares": [
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF"
      ],
      "knob": {
        "fill": "#000000",
        "notch": "#FFFFFF",
        "line": "#FFFFFF"
      },
      "cell": {
        "off": {
          "fill": "#000000",
          "line": "#FFFFFF",
          "bar": "#FFFFFF",
          "rest": "#000000",
          "ink": "#FFFFFF",
          "ring": "#FFFFFF"
        },
        "on": {
          "primary": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          },
          "neutral": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          },
          "success": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          },
          "warning": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          },
          "danger": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          }
        }
      },
      "keys": {
        "white": "#FFFFFF",
        "black": "#000000",
        "line": "#000000",
        "down": "#FFFFFF",
        "mark_white": "#000000",
        "mark_black": "#FFFFFF",
        "ink_white": "#000000",
        "ink_down": "#000000",
        "gone_white": "#000000",
        "gone_black": "#000000"
      },
      "cards": {
        "face": "#FFFFFF",
        "line": "#000000",
        "black": "#000000",
        "red": "#000000",
        "back": "#000000",
        "back_mark": "#FFFFFF",
        "place": "#FFFFFF"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        },
        "neutral": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        },
        "success": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        },
        "warning": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        },
        "danger": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        }
      },
      "learning": "#FFFFFF",
      "no_further": "#000000",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          },
          "success": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          },
          "warning": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          },
          "danger": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          }
        }
      }
    },
    "raised": {
      "ground": "#000000",
      "text": "#FFFFFF",
      "muted": "#FFFFFF",
      "tone_text": {
        "primary": "#FFFFFF",
        "neutral": "#FFFFFF",
        "success": "#FFFFFF",
        "warning": "#FFFFFF",
        "danger": "#FFFFFF"
      },
      "tone_mark": {
        "primary": "#FFFFFF",
        "neutral": "#FFFFFF",
        "success": "#FFFFFF",
        "warning": "#FFFFFF",
        "danger": "#FFFFFF"
      },
      "outline": "#FFFFFF",
      "outline_faint": "#FFFFFF",
      "outline_faintest": "#FFFFFF",
      "dividing_line": "#FFFFFF",
      "picker_line": "#B2B2B2",
      "focus": "#FFFFFF",
      "held_fill": null,
      "row_pressed": "#898989",
      "lightly_pressed": "#141414",
      "card": {
        "fill": "#000000",
        "ink": "#FFFFFF",
        "line": "#FFFFFF"
      },
      "card_pressed": "#FFFFFF",
      "list": {
        "window": {
          "fill": "#FFFFFF",
          "text": "#000000",
          "danger": "#000000",
          "detail": "#000000",
          "chosen": "#000000",
          "icon": {
            "primary": "#000000",
            "neutral": "#000000",
            "success": "#000000",
            "warning": "#000000",
            "danger": "#000000"
          }
        },
        "beside": {
          "text": "#FFFFFF",
          "danger": "#FFFFFF",
          "detail": "#FFFFFF",
          "chosen": "#FFFFFF",
          "icon": {
            "primary": "#FFFFFF",
            "neutral": "#FFFFFF",
            "success": "#FFFFFF",
            "warning": "#FFFFFF",
            "danger": "#FFFFFF"
          },
          "farthest": {
            "text": "#FFFFFF",
            "danger": "#FFFFFF",
            "detail": "#FFFFFF",
            "chosen": "#FFFFFF",
            "icon": {
              "primary": "#FFFFFF",
              "neutral": "#FFFFFF",
              "success": "#FFFFFF",
              "warning": "#FFFFFF",
              "danger": "#FFFFFF"
            }
          }
        }
      },
      "wheel": {
        "ink": "#FFFFFF",
        "line": "#FFFFFF",
        "next": "#FFFFFF",
        "farthest": "#FFFFFF",
        "fading": [
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF",
          "#FFFFFF"
        ]
      },
      "alert": {
        "primary": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        },
        "neutral": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        },
        "success": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        },
        "warning": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        },
        "danger": {
          "icon": "#FFFFFF",
          "line": "#FFFFFF",
          "title": "#FFFFFF",
          "text": "#FFFFFF",
          "close": "#FFFFFF"
        }
      },
      "avatar": {
        "primary": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        },
        "neutral": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        },
        "success": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        },
        "warning": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        },
        "danger": {
          "ink": "#FFFFFF",
          "line": "#FFFFFF"
        }
      },
      "art": {
        "ink": "#FFFFFF",
        "line": "#FFFFFF"
      },
      "past_bar": {
        "primary": "#727272",
        "neutral": "#727272",
        "success": "#727272",
        "warning": "#727272",
        "danger": "#727272"
      },
      "area": {
        "primary": "#3D3D3D",
        "neutral": "#3D3D3D",
        "success": "#3D3D3D",
        "warning": "#3D3D3D",
        "danger": "#3D3D3D"
      },
      "level_fill": {
        "primary": "#000000",
        "success": "#000000"
      },
      "horizon": {
        "sky": "#000000",
        "ground": "#FFFFFF",
        "on_sky": "#FFFFFF",
        "on_ground": "#000000",
        "wings": "#FFFFFF"
      },
      "near_area": null,
      "presence_icon": "#000000",
      "shares": [
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF",
        "#FFFFFF"
      ],
      "knob": {
        "fill": "#000000",
        "notch": "#FFFFFF",
        "line": "#FFFFFF"
      },
      "cell": {
        "off": {
          "fill": "#000000",
          "line": "#FFFFFF",
          "bar": "#FFFFFF",
          "rest": "#000000",
          "ink": "#FFFFFF",
          "ring": "#FFFFFF"
        },
        "on": {
          "primary": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          },
          "neutral": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          },
          "success": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          },
          "warning": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          },
          "danger": {
            "line": "#FFFFFF",
            "fill": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ],
            "rest": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF"
            ],
            "ring": [
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000",
              "#000000"
            ]
          }
        }
      },
      "keys": {
        "white": "#FFFFFF",
        "black": "#000000",
        "line": "#000000",
        "down": "#FFFFFF",
        "mark_white": "#000000",
        "mark_black": "#FFFFFF",
        "ink_white": "#000000",
        "ink_down": "#000000",
        "gone_white": "#000000",
        "gone_black": "#000000"
      },
      "cards": {
        "face": "#FFFFFF",
        "line": "#000000",
        "black": "#000000",
        "red": "#000000",
        "back": "#000000",
        "back_mark": "#FFFFFF",
        "place": "#FFFFFF"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        },
        "neutral": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        },
        "success": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        },
        "warning": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        },
        "danger": {
          "fill": "#FFFFFF",
          "edge": "#000000",
          "line": "#000000"
        }
      },
      "learning": "#FFFFFF",
      "no_further": "#000000",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          },
          "success": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          },
          "warning": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          },
          "danger": {
            "normal": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "pressed": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "disabled": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#FFFFFF"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#FFFFFF",
              "ink": "#000000"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          }
        }
      }
    }
  },
  "track_empty": "#000000",
  "anywhere": {
    "scrim": {
      "color": "#000000",
      "percent": 100
    },
    "toast": {
      "fill": "#000000",
      "ink": "#FFFFFF",
      "line": "#FFFFFF",
      "action": "#FFFFFF",
      "icon": {
        "primary": "#FFFFFF",
        "neutral": "#FFFFFF",
        "success": "#FFFFFF",
        "warning": "#FFFFFF",
        "danger": "#FFFFFF"
      }
    },
    "hint": {
      "fill": "#FFFFFF",
      "ink": "#000000"
    },
    "switch": {
      "on": {
        "fill": "#FFFFFF",
        "knob": "#000000"
      },
      "off": {
        "knob": "#FFFFFF",
        "line": "#FFFFFF"
      }
    },
    "position_handle": "#FFFFFF",
    "skeleton": {
      "from": "#000000",
      "to": "#5B5B5B"
    },
    "shade": null,
    "focus_glow": null,
    "thumb_shade": null,
    "tab_shine": null
  }
};
