// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.
import type { Skin } from "../../core/theme.ts";

export const graphite: Skin = {
  "id": "graphite",
  "name": "Graphite",
  "colors": {
    "background": {
      "color": "#000000",
      "on": "#FFFFFF"
    },
    "surface": {
      "color": "#17181E",
      "on": "#FFFFFF"
    },
    "raised": {
      "color": "#2A2D38",
      "on": "#FFFFFF"
    },
    "primary": {
      "color": "#3D9BFF",
      "on": "#001428"
    },
    "success": {
      "color": "#4CC38A",
      "on": "#04170D"
    },
    "warning": {
      "color": "#F0B429",
      "on": "#211700"
    },
    "danger": {
      "color": "#FF6F73",
      "on": "#2A0405"
    },
    "muted": "#9DA1AE",
    "outline": "#3B3F4C",
    "focus": "#A9D3FF"
  },
  "surface": "flat",
  "track": "solid",
  "thumb": "round",
  "states": {
    "focus": "ring",
    "held_fills": true,
    "pressed_mix": 14,
    "disabled_opa": 40
  },
  "control_round": 100,
  "card_radius": 28,
  "stroke": 2,
  "track_width": 12,
  "density": 100,
  "capitals": false,
  "motion": {
    "quick": 120,
    "normal": 180,
    "slow": 220,
    "springy": false
  },
  "one_bit": false,
  "derived": {
    "background": {
      "ground": "#000000",
      "text": "#FFFFFF",
      "muted": "#9DA1AE",
      "tone_text": {
        "primary": "#3D9BFF",
        "neutral": "#9DA1AE",
        "success": "#4CC38A",
        "warning": "#F0B429",
        "danger": "#FF6F73"
      },
      "tone_mark": {
        "primary": "#3D9BFF",
        "neutral": "#9DA1AE",
        "success": "#4CC38A",
        "warning": "#F0B429",
        "danger": "#FF6F73"
      },
      "outline": "#62656F",
      "outline_faint": "#4E525D",
      "outline_faintest": "#3B3F4C",
      "dividing_line": "#23252D",
      "picker_line": "#292C35",
      "focus": "#A9D3FF",
      "held_fill": "#1B2128",
      "row_pressed": "#1C1C1C",
      "lightly_pressed": "#141414",
      "card": {
        "fill": "#17181E",
        "ink": "#FFFFFF"
      },
      "card_pressed": "#37383D",
      "list": {
        "window": {
          "fill": "#0C1F33",
          "text": "#FFFFFF",
          "danger": "#FF6F73",
          "detail": "#9DA1AE",
          "chosen": "#3D9BFF",
          "icon": {
            "primary": "#3D9BFF",
            "neutral": "#3D9BFF",
            "success": "#4CC38A",
            "warning": "#F0B429",
            "danger": "#FF6F73"
          }
        },
        "beside": {
          "text": "#FFFFFF",
          "danger": "#FF6F73",
          "detail": "#9DA1AE",
          "chosen": "#3D9BFF",
          "icon": {
            "primary": "#3D9BFF",
            "neutral": "#9DA1AE",
            "success": "#4CC38A",
            "warning": "#F0B429",
            "danger": "#FF6F73"
          },
          "farthest": {
            "text": "#9E9E9E",
            "danger": "#9E4447",
            "detail": "#61636B",
            "chosen": "#25609E",
            "icon": {
              "primary": "#25609E",
              "neutral": "#61636B",
              "success": "#2F7855",
              "warning": "#946F19",
              "danger": "#9E4447"
            }
          }
        }
      },
      "wheel": {
        "fill": "#2A2D38",
        "ink": "#FFFFFF",
        "next": "#696B74",
        "farthest": "#4E5057",
        "fading": [
          "#9DA1AE",
          "#9598A5",
          "#8D909C",
          "#858893",
          "#7D808B",
          "#757882",
          "#6D7079",
          "#666871",
          "#5E6068",
          "#56585F",
          "#4E5057"
        ]
      },
      "alert": {
        "primary": {
          "fill": "#0C1F33",
          "icon": "#3D9BFF",
          "title": "#FFFFFF",
          "text": "#DBDEE1",
          "close": "#9DA1AE"
        },
        "neutral": {
          "fill": "#1F2022",
          "icon": "#9DA1AE",
          "title": "#FFFFFF",
          "text": "#DEDEDE",
          "close": "#9DA1AE"
        },
        "success": {
          "fill": "#0F271B",
          "icon": "#4CC38A",
          "title": "#FFFFFF",
          "text": "#DBDFDD",
          "close": "#9DA1AE"
        },
        "warning": {
          "fill": "#302408",
          "icon": "#F0B429",
          "title": "#FFFFFF",
          "text": "#E0DFDA",
          "close": "#9DA1AE"
        },
        "danger": {
          "fill": "#331617",
          "icon": "#FF6F73",
          "title": "#FFFFFF",
          "text": "#E1DDDD",
          "close": "#9DA1AE"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#0E253D",
          "ink": "#3D9BFF"
        },
        "neutral": {
          "fill": "#2A2D38",
          "ink": "#FFFFFF"
        },
        "success": {
          "fill": "#122E21",
          "ink": "#4CC38A"
        },
        "warning": {
          "fill": "#392B09",
          "ink": "#F0B429"
        },
        "danger": {
          "fill": "#3D1A1B",
          "ink": "#FF6F73"
        }
      },
      "art": {
        "fill": "#0E253D",
        "ink": "#3D9BFF"
      },
      "past_bar": {
        "primary": "#1B4572",
        "neutral": "#46484E",
        "success": "#22573E",
        "warning": "#6C5112",
        "danger": "#723133"
      },
      "area": {
        "primary": "#0E253D",
        "neutral": "#252629",
        "success": "#122E21",
        "warning": "#392B09",
        "danger": "#3D1A1B"
      },
      "level_fill": {
        "primary": "#0A1B2D",
        "success": "#0D2318"
      },
      "horizon": {
        "sky": "#1B4572",
        "ground": "#383838",
        "on_sky": "#FFFFFF",
        "on_ground": "#FFFFFF",
        "wings": "#F0B429"
      },
      "near_area": "#43320B",
      "presence_icon": "#000000",
      "shares": [
        "#3D9BFF",
        "#4CC38A",
        "#F0B429",
        "#FF6F73",
        "#9DA1AE",
        "#22568D",
        "#2A6C4C",
        "#846317",
        "#8D3E40",
        "#575960"
      ],
      "knob": {
        "fill": "#2A2D38",
        "notch": "#FFFFFF",
        "line": "#474A53"
      },
      "cell": {
        "off": {
          "fill": "#2A2D38",
          "line": "#3B3F4C",
          "bar": "#9DA1AE",
          "rest": "#464A55",
          "ink": "#9DA1AE",
          "ring": "#A9D3FF"
        },
        "on": {
          "primary": {
            "line": "#3D9BFF",
            "fill": [
              "#315987",
              "#325F93",
              "#33669F",
              "#356CAB",
              "#3673B7",
              "#377AC3",
              "#3880CF",
              "#3987DB",
              "#3A8DE7",
              "#3B94F3",
              "#3D9BFF"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A"
            ],
            "rest": [
              "#6E8AAB",
              "#6F8FB3",
              "#7093BB",
              "#7198C4",
              "#729DCC",
              "#275689",
              "#285A91",
              "#3067A2",
              "#316BAA",
              "#3270B2",
              "#3375BB"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D"
            ]
          },
          "neutral": {
            "line": "#9DA1AE",
            "fill": [
              "#585B67",
              "#5E626E",
              "#656975",
              "#6C707C",
              "#737783",
              "#7A7E8A",
              "#818591",
              "#888C98",
              "#8F939F",
              "#969AA6",
              "#9DA1AE"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333"
            ],
            "rest": [
              "#8A8C94",
              "#8E9199",
              "#93969E",
              "#989AA3",
              "#51545C",
              "#565961",
              "#63656E",
              "#676A73",
              "#6C6F78",
              "#797C84",
              "#7E808A"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D",
              "#33404D"
            ]
          },
          "success": {
            "line": "#4CC38A",
            "fill": [
              "#376958",
              "#39725D",
              "#3B7B62",
              "#3D8467",
              "#3F8D6C",
              "#419671",
              "#439F76",
              "#45A87B",
              "#47B180",
              "#49BA85",
              "#4CC38A"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333"
            ],
            "rest": [
              "#73968A",
              "#749C8D",
              "#75A291",
              "#2B5D49",
              "#2D634C",
              "#367157",
              "#37785B",
              "#397E5E",
              "#418C69",
              "#43926D",
              "#459870"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D",
              "#445566",
              "#445566"
            ]
          },
          "warning": {
            "line": "#F0B429",
            "fill": [
              "#796332",
              "#856B32",
              "#907331",
              "#9C7B30",
              "#A8832F",
              "#B48B2E",
              "#C0932D",
              "#CC9B2C",
              "#D8A32B",
              "#E4AB2A",
              "#F0B429"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#4D4D4D"
            ],
            "rest": [
              "#A1916F",
              "#A9976F",
              "#655123",
              "#755E2A",
              "#7E6429",
              "#866A28",
              "#96772E",
              "#9F7C2E",
              "#A7822D",
              "#AF872C",
              "#C09633"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D",
              "#445566",
              "#445566",
              "#445566",
              "#445566"
            ]
          },
          "danger": {
            "line": "#FF6F73",
            "fill": [
              "#7F474F",
              "#8B4B53",
              "#984F56",
              "#A5535A",
              "#B2575D",
              "#BF5B61",
              "#CB5F64",
              "#D86368",
              "#E5676B",
              "#F26B6F",
              "#FF6F73"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333"
            ],
            "rest": [
              "#A57E83",
              "#AD8186",
              "#B68388",
              "#C0868B",
              "#C9898D",
              "#864044",
              "#964B4E",
              "#9F4E51",
              "#A95053",
              "#B25356",
              "#C25D60"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D"
            ]
          }
        }
      },
      "keys": {
        "white": "#F0F0F0",
        "black": "#232323",
        "line": "#484848",
        "down": "#3D9BFF",
        "mark_white": "#378CE6",
        "mark_black": "#3D9BFF",
        "ink_white": "#5F6169",
        "ink_down": "#001428",
        "gone_white": "#545454",
        "gone_black": "#0D0D0D"
      },
      "cards": {
        "face": "#F8F8F8",
        "line": "#B9B9B9",
        "black": "#232323",
        "red": "#B34E51",
        "back": "#378CE6",
        "back_mark": "#80B5EC",
        "place": "#4E525D"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#3D9BFF"
        },
        "neutral": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#2A2D38"
        },
        "success": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#4CC38A"
        },
        "warning": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#D8A225"
        },
        "danger": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#FF6F73"
        }
      },
      "learning": "#F0B429",
      "no_further": "#75777E",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#3D9BFF",
              "ink": "#001428"
            },
            "pressed": {
              "fill": "#3589E1",
              "ink": "#001428"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#474A53",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "fill": "#4CC38A",
              "ink": "#04170D"
            },
            "pressed": {
              "fill": "#42AB79",
              "ink": "#04170D"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "warning": {
            "normal": {
              "fill": "#F0B429",
              "ink": "#211700"
            },
            "pressed": {
              "fill": "#D49F24",
              "ink": "#211700"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "danger": {
            "normal": {
              "fill": "#FF6F73",
              "ink": "#2A0405"
            },
            "pressed": {
              "fill": "#E26164",
              "ink": "#2A0405"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#0C1F33",
              "ink": "#3D9BFF"
            },
            "pressed": {
              "fill": "#12304F",
              "ink": "#3D9BFF"
            },
            "disabled": {
              "fill": "#0C1F33",
              "ink": "#3D9BFF"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#474A53",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "fill": "#0F271B",
              "ink": "#4CC38A"
            },
            "pressed": {
              "fill": "#173C2A",
              "ink": "#4CC38A"
            },
            "disabled": {
              "fill": "#0F271B",
              "ink": "#4CC38A"
            }
          },
          "warning": {
            "normal": {
              "fill": "#302408",
              "ink": "#F0B429"
            },
            "pressed": {
              "fill": "#4A380C",
              "ink": "#F0B429"
            },
            "disabled": {
              "fill": "#302408",
              "ink": "#F0B429"
            }
          },
          "danger": {
            "normal": {
              "fill": "#331617",
              "ink": "#FF6F73"
            },
            "pressed": {
              "fill": "#4F2223",
              "ink": "#FF6F73"
            },
            "disabled": {
              "fill": "#331617",
              "ink": "#FF6F73"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#3D9BFF",
              "line": "#3D9BFF"
            },
            "pressed": {
              "fill": "#081523",
              "ink": "#3D9BFF",
              "line": "#3D9BFF"
            },
            "disabled": {
              "ink": "#3D9BFF",
              "line": "#3D9BFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#3B3F4C"
            },
            "pressed": {
              "fill": "#232323",
              "ink": "#FFFFFF",
              "line": "#3B3F4C"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#3B3F4C"
            }
          },
          "success": {
            "normal": {
              "ink": "#4CC38A",
              "line": "#4CC38A"
            },
            "pressed": {
              "fill": "#0A1B13",
              "ink": "#4CC38A",
              "line": "#4CC38A"
            },
            "disabled": {
              "ink": "#4CC38A",
              "line": "#4CC38A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#F0B429",
              "line": "#F0B429"
            },
            "pressed": {
              "fill": "#211905",
              "ink": "#F0B429",
              "line": "#F0B429"
            },
            "disabled": {
              "ink": "#F0B429",
              "line": "#F0B429"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF6F73",
              "line": "#FF6F73"
            },
            "pressed": {
              "fill": "#230F10",
              "ink": "#FF6F73",
              "line": "#FF6F73"
            },
            "disabled": {
              "ink": "#FF6F73",
              "line": "#FF6F73"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#3D9BFF"
            },
            "pressed": {
              "fill": "#081523",
              "ink": "#3D9BFF"
            },
            "disabled": {
              "ink": "#3D9BFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#232323",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#4CC38A"
            },
            "pressed": {
              "fill": "#0A1B13",
              "ink": "#4CC38A"
            },
            "disabled": {
              "ink": "#4CC38A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#F0B429"
            },
            "pressed": {
              "fill": "#211905",
              "ink": "#F0B429"
            },
            "disabled": {
              "ink": "#F0B429"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF6F73"
            },
            "pressed": {
              "fill": "#230F10",
              "ink": "#FF6F73"
            },
            "disabled": {
              "ink": "#FF6F73"
            }
          }
        }
      }
    },
    "surface": {
      "ground": "#17181E",
      "text": "#FFFFFF",
      "muted": "#9DA1AE",
      "tone_text": {
        "primary": "#3D9BFF",
        "neutral": "#9DA1AE",
        "success": "#4CC38A",
        "warning": "#F0B429",
        "danger": "#FF6F73"
      },
      "tone_mark": {
        "primary": "#3D9BFF",
        "neutral": "#9DA1AE",
        "success": "#4CC38A",
        "warning": "#F0B429",
        "danger": "#FF6F73"
      },
      "outline": "#62656F",
      "outline_faint": "#4E525D",
      "outline_faintest": "#3B3F4C",
      "dividing_line": "#2C2F39",
      "picker_line": "#30333E",
      "focus": "#A9D3FF",
      "held_fill": "#2E3542",
      "row_pressed": "#303136",
      "lightly_pressed": "#292A30",
      "card": {
        "fill": "#2A2D38",
        "ink": "#FFFFFF"
      },
      "card_pressed": "#474A53",
      "list": {
        "window": {
          "fill": "#1E324B",
          "text": "#FFFFFF",
          "danger": "#FF6F73",
          "detail": "#9DA1AE",
          "chosen": "#3D9BFF",
          "icon": {
            "primary": "#3D9BFF",
            "neutral": "#3D9BFF",
            "success": "#4CC38A",
            "warning": "#F0B429",
            "danger": "#FF6F73"
          }
        },
        "beside": {
          "text": "#FFFFFF",
          "danger": "#FF6F73",
          "detail": "#9DA1AE",
          "chosen": "#3D9BFF",
          "icon": {
            "primary": "#3D9BFF",
            "neutral": "#9DA1AE",
            "success": "#4CC38A",
            "warning": "#F0B429",
            "danger": "#FF6F73"
          },
          "farthest": {
            "text": "#A6A7A9",
            "danger": "#A64D52",
            "detail": "#6A6C77",
            "chosen": "#2E69A9",
            "icon": {
              "primary": "#2E69A9",
              "neutral": "#6A6C77",
              "success": "#378260",
              "warning": "#9D7824",
              "danger": "#A64D52"
            }
          }
        }
      },
      "wheel": {
        "fill": "#2A2D38",
        "ink": "#FFFFFF",
        "next": "#70737E",
        "farthest": "#5A5C66",
        "fading": [
          "#9DA1AE",
          "#969AA6",
          "#8F939F",
          "#888C98",
          "#828591",
          "#7B7E8A",
          "#747782",
          "#6E717B",
          "#676A74",
          "#60636D",
          "#5A5C66"
        ]
      },
      "alert": {
        "primary": {
          "fill": "#1E324B",
          "icon": "#3D9BFF",
          "title": "#FFFFFF",
          "text": "#DEE1E4",
          "close": "#9DA1AE"
        },
        "neutral": {
          "fill": "#31333A",
          "icon": "#9DA1AE",
          "title": "#FFFFFF",
          "text": "#E1E1E2",
          "close": "#9DA1AE"
        },
        "success": {
          "fill": "#213A33",
          "icon": "#4CC38A",
          "title": "#FFFFFF",
          "text": "#DEE2E1",
          "close": "#9DA1AE"
        },
        "warning": {
          "fill": "#423720",
          "icon": "#F0B429",
          "title": "#FFFFFF",
          "text": "#E3E1DE",
          "close": "#9DA1AE"
        },
        "danger": {
          "fill": "#45292F",
          "icon": "#FF6F73",
          "title": "#FFFFFF",
          "text": "#E4DFE0",
          "close": "#9DA1AE"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#203754",
          "ink": "#50A5FF"
        },
        "neutral": {
          "fill": "#2A2D38",
          "ink": "#FFFFFF"
        },
        "success": {
          "fill": "#234137",
          "ink": "#4CC38A"
        },
        "warning": {
          "fill": "#4B3D20",
          "ink": "#F0B429"
        },
        "danger": {
          "fill": "#4E2C32",
          "ink": "#FF6F73"
        }
      },
      "art": {
        "fill": "#203754",
        "ink": "#3D9BFF"
      },
      "past_bar": {
        "primary": "#285283",
        "neutral": "#53555E",
        "success": "#2E644E",
        "warning": "#785E22",
        "danger": "#7F3F44"
      },
      "area": {
        "primary": "#203754",
        "neutral": "#373840",
        "success": "#234137",
        "warning": "#4B3D20",
        "danger": "#4E2C32"
      },
      "level_fill": {
        "primary": "#1D2F46",
        "success": "#203631"
      },
      "horizon": {
        "sky": "#285283",
        "ground": "#4A4A4F",
        "on_sky": "#FFFFFF",
        "on_ground": "#FFFFFF",
        "wings": "#F0B429"
      },
      "near_area": "#534321",
      "presence_icon": "#000000",
      "shares": [
        "#3D9BFF",
        "#4CC38A",
        "#F0B429",
        "#FF6F73",
        "#9DA1AE",
        "#2C619A",
        "#35775A",
        "#8F6E25",
        "#97484D",
        "#61646E"
      ],
      "knob": {
        "fill": "#2A2D38",
        "notch": "#FFFFFF",
        "line": "#474A53"
      },
      "cell": {
        "off": {
          "fill": "#2A2D38",
          "line": "#3B3F4C",
          "bar": "#9DA1AE",
          "rest": "#464A55",
          "ink": "#9DA1AE",
          "ring": "#A9D3FF"
        },
        "on": {
          "primary": {
            "line": "#3D9BFF",
            "fill": [
              "#315987",
              "#325F93",
              "#33669F",
              "#356CAB",
              "#3673B7",
              "#377AC3",
              "#3880CF",
              "#3987DB",
              "#3A8DE7",
              "#3B94F3",
              "#3D9BFF"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A"
            ],
            "rest": [
              "#6E8AAB",
              "#6F8FB3",
              "#7093BB",
              "#7198C4",
              "#729DCC",
              "#275689",
              "#285A91",
              "#3067A2",
              "#316BAA",
              "#3270B2",
              "#3375BB"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D"
            ]
          },
          "neutral": {
            "line": "#9DA1AE",
            "fill": [
              "#585B67",
              "#5E626E",
              "#656975",
              "#6C707C",
              "#737783",
              "#7A7E8A",
              "#818591",
              "#888C98",
              "#8F939F",
              "#969AA6",
              "#9DA1AE"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333"
            ],
            "rest": [
              "#8A8C94",
              "#8E9199",
              "#93969E",
              "#989AA3",
              "#51545C",
              "#565961",
              "#63656E",
              "#676A73",
              "#6C6F78",
              "#797C84",
              "#7E808A"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D",
              "#33404D"
            ]
          },
          "success": {
            "line": "#4CC38A",
            "fill": [
              "#376958",
              "#39725D",
              "#3B7B62",
              "#3D8467",
              "#3F8D6C",
              "#419671",
              "#439F76",
              "#45A87B",
              "#47B180",
              "#49BA85",
              "#4CC38A"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333"
            ],
            "rest": [
              "#73968A",
              "#749C8D",
              "#75A291",
              "#2B5D49",
              "#2D634C",
              "#367157",
              "#37785B",
              "#397E5E",
              "#418C69",
              "#43926D",
              "#459870"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D",
              "#445566",
              "#445566"
            ]
          },
          "warning": {
            "line": "#F0B429",
            "fill": [
              "#796332",
              "#856B32",
              "#907331",
              "#9C7B30",
              "#A8832F",
              "#B48B2E",
              "#C0932D",
              "#CC9B2C",
              "#D8A32B",
              "#E4AB2A",
              "#F0B429"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#4D4D4D"
            ],
            "rest": [
              "#A1916F",
              "#A9976F",
              "#655123",
              "#755E2A",
              "#7E6429",
              "#866A28",
              "#96772E",
              "#9F7C2E",
              "#A7822D",
              "#AF872C",
              "#C09633"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D",
              "#445566",
              "#445566",
              "#445566",
              "#445566"
            ]
          },
          "danger": {
            "line": "#FF6F73",
            "fill": [
              "#7F474F",
              "#8B4B53",
              "#984F56",
              "#A5535A",
              "#B2575D",
              "#BF5B61",
              "#CB5F64",
              "#D86368",
              "#E5676B",
              "#F26B6F",
              "#FF6F73"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333"
            ],
            "rest": [
              "#A57E83",
              "#AD8186",
              "#B68388",
              "#C0868B",
              "#C9898D",
              "#864044",
              "#964B4E",
              "#9F4E51",
              "#A95053",
              "#B25356",
              "#C25D60"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D"
            ]
          }
        }
      },
      "keys": {
        "white": "#F0F0F0",
        "black": "#232323",
        "line": "#484848",
        "down": "#3D9BFF",
        "mark_white": "#378CE6",
        "mark_black": "#3D9BFF",
        "ink_white": "#5F6169",
        "ink_down": "#001428",
        "gone_white": "#636468",
        "gone_black": "#1C1C20"
      },
      "cards": {
        "face": "#F8F8F8",
        "line": "#B9B9B9",
        "black": "#232323",
        "red": "#B34E51",
        "back": "#378CE6",
        "back_mark": "#80B5EC",
        "place": "#4E525D"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#3D9BFF"
        },
        "neutral": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#2A2D38"
        },
        "success": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#4CC38A"
        },
        "warning": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#D8A225"
        },
        "danger": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#FF6F73"
        }
      },
      "learning": "#F0B429",
      "no_further": "#75777E",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#3D9BFF",
              "ink": "#001428"
            },
            "pressed": {
              "fill": "#3589E1",
              "ink": "#001428"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#474A53",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "fill": "#4CC38A",
              "ink": "#04170D"
            },
            "pressed": {
              "fill": "#42AB79",
              "ink": "#04170D"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "warning": {
            "normal": {
              "fill": "#F0B429",
              "ink": "#211700"
            },
            "pressed": {
              "fill": "#D49F24",
              "ink": "#211700"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "danger": {
            "normal": {
              "fill": "#FF6F73",
              "ink": "#2A0405"
            },
            "pressed": {
              "fill": "#E26164",
              "ink": "#2A0405"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#1E324B",
              "ink": "#3D9BFF"
            },
            "pressed": {
              "fill": "#224064",
              "ink": "#3D9BFF"
            },
            "disabled": {
              "fill": "#1E324B",
              "ink": "#3D9BFF"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#474A53",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "fill": "#213A33",
              "ink": "#4CC38A"
            },
            "pressed": {
              "fill": "#274D3F",
              "ink": "#4CC38A"
            },
            "disabled": {
              "fill": "#213A33",
              "ink": "#4CC38A"
            }
          },
          "warning": {
            "normal": {
              "fill": "#423720",
              "ink": "#F0B429"
            },
            "pressed": {
              "fill": "#5A4821",
              "ink": "#F0B429"
            },
            "disabled": {
              "fill": "#423720",
              "ink": "#F0B429"
            }
          },
          "danger": {
            "normal": {
              "fill": "#45292F",
              "ink": "#FF6F73"
            },
            "pressed": {
              "fill": "#5F3238",
              "ink": "#FF6F73"
            },
            "disabled": {
              "fill": "#45292F",
              "ink": "#FF6F73"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#3D9BFF",
              "line": "#3D9BFF"
            },
            "pressed": {
              "fill": "#1C2A3D",
              "ink": "#3D9BFF",
              "line": "#3D9BFF"
            },
            "disabled": {
              "ink": "#3D9BFF",
              "line": "#3D9BFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#3B3F4C"
            },
            "pressed": {
              "fill": "#37383D",
              "ink": "#FFFFFF",
              "line": "#3B3F4C"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#3B3F4C"
            }
          },
          "success": {
            "normal": {
              "ink": "#4CC38A",
              "line": "#4CC38A"
            },
            "pressed": {
              "fill": "#1E2F2D",
              "ink": "#4CC38A",
              "line": "#4CC38A"
            },
            "disabled": {
              "ink": "#4CC38A",
              "line": "#4CC38A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#F0B429",
              "line": "#F0B429"
            },
            "pressed": {
              "fill": "#352D1F",
              "ink": "#F0B429",
              "line": "#F0B429"
            },
            "disabled": {
              "ink": "#F0B429",
              "line": "#F0B429"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF6F73",
              "line": "#FF6F73"
            },
            "pressed": {
              "fill": "#372429",
              "ink": "#FF6F73",
              "line": "#FF6F73"
            },
            "disabled": {
              "ink": "#FF6F73",
              "line": "#FF6F73"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#3D9BFF"
            },
            "pressed": {
              "fill": "#1C2A3D",
              "ink": "#3D9BFF"
            },
            "disabled": {
              "ink": "#3D9BFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#37383D",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#4CC38A"
            },
            "pressed": {
              "fill": "#1E2F2D",
              "ink": "#4CC38A"
            },
            "disabled": {
              "ink": "#4CC38A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#F0B429"
            },
            "pressed": {
              "fill": "#352D1F",
              "ink": "#F0B429"
            },
            "disabled": {
              "ink": "#F0B429"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF6F73"
            },
            "pressed": {
              "fill": "#372429",
              "ink": "#FF6F73"
            },
            "disabled": {
              "ink": "#FF6F73"
            }
          }
        }
      }
    },
    "raised": {
      "ground": "#2A2D38",
      "text": "#FFFFFF",
      "muted": "#9DA1AE",
      "tone_text": {
        "primary": "#3D9BFF",
        "neutral": "#9DA1AE",
        "success": "#4CC38A",
        "warning": "#F0B429",
        "danger": "#FF6F73"
      },
      "tone_mark": {
        "primary": "#3D9BFF",
        "neutral": "#9DA1AE",
        "success": "#4CC38A",
        "warning": "#F0B429",
        "danger": "#FF6F73"
      },
      "outline": "#757881",
      "outline_faint": "#62656F",
      "outline_faintest": "#4E525D",
      "dividing_line": "#343744",
      "picker_line": "#353946",
      "focus": "#A9D3FF",
      "held_fill": "#3E4757",
      "row_pressed": "#41444D",
      "lightly_pressed": "#3B3D47",
      "card": {
        "fill": "#17181E",
        "ink": "#FFFFFF"
      },
      "card_pressed": "#37383D",
      "list": {
        "window": {
          "fill": "#2D435F",
          "text": "#FFFFFF",
          "danger": "#FF8B8F",
          "detail": "#B0B3BE",
          "chosen": "#3D9BFF",
          "icon": {
            "primary": "#3D9BFF",
            "neutral": "#3D9BFF",
            "success": "#4CC38A",
            "warning": "#F0B429",
            "danger": "#FF6F73"
          }
        },
        "beside": {
          "text": "#FFFFFF",
          "danger": "#FF6F73",
          "detail": "#9DA1AE",
          "chosen": "#3D9BFF",
          "icon": {
            "primary": "#3D9BFF",
            "neutral": "#9DA1AE",
            "success": "#4CC38A",
            "warning": "#F0B429",
            "danger": "#FF6F73"
          },
          "farthest": {
            "text": "#AEAFB3",
            "danger": "#AE555C",
            "detail": "#717481",
            "chosen": "#3571B3",
            "icon": {
              "primary": "#3571B3",
              "neutral": "#717481",
              "success": "#3F8A6A",
              "warning": "#A4802F",
              "danger": "#AE555C"
            }
          }
        }
      },
      "wheel": {
        "fill": "#17181E",
        "ink": "#FFFFFF",
        "next": "#777A87",
        "farthest": "#636773",
        "fading": [
          "#9DA1AE",
          "#979BA8",
          "#9195A2",
          "#8B8F9C",
          "#868996",
          "#808490",
          "#7A7E8A",
          "#747884",
          "#6F727E",
          "#696C78",
          "#636773"
        ]
      },
      "alert": {
        "primary": {
          "fill": "#2D435F",
          "icon": "#3D9BFF",
          "title": "#FFFFFF",
          "text": "#E0E3E7",
          "close": "#B0B3BE"
        },
        "neutral": {
          "fill": "#41444F",
          "icon": "#9DA1AE",
          "title": "#FFFFFF",
          "text": "#E3E3E5",
          "close": "#B0B3BE"
        },
        "success": {
          "fill": "#304B48",
          "icon": "#4CC38A",
          "title": "#FFFFFF",
          "text": "#E0E4E4",
          "close": "#B0B3BE"
        },
        "warning": {
          "fill": "#514835",
          "icon": "#F0B429",
          "title": "#FFFFFF",
          "text": "#E5E4E1",
          "close": "#BABDC6"
        },
        "danger": {
          "fill": "#543A43",
          "icon": "#FF6F73",
          "title": "#FFFFFF",
          "text": "#E6E2E3",
          "close": "#B0B3BE"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#2E4767",
          "ink": "#77B9FF"
        },
        "neutral": {
          "fill": "#2A2D38",
          "ink": "#FFFFFF"
        },
        "success": {
          "fill": "#32514B",
          "ink": "#6FCFA1"
        },
        "warning": {
          "fill": "#594D35",
          "ink": "#F1BB3E"
        },
        "danger": {
          "fill": "#5D3C46",
          "ink": "#FF9A9D"
        }
      },
      "art": {
        "fill": "#2E4767",
        "ink": "#3D9BFF"
      },
      "past_bar": {
        "primary": "#325E91",
        "neutral": "#5D616D",
        "success": "#39705C",
        "warning": "#836932",
        "danger": "#894A52"
      },
      "area": {
        "primary": "#2E4767",
        "neutral": "#454854",
        "success": "#32514B",
        "warning": "#594D35",
        "danger": "#5D3C46"
      },
      "level_fill": {
        "primary": "#2D405B",
        "success": "#304846"
      },
      "horizon": {
        "sky": "#325E91",
        "ground": "#585B63",
        "on_sky": "#FFFFFF",
        "on_ground": "#FFFFFF",
        "wings": "#F0B429"
      },
      "near_area": "#615234",
      "presence_icon": "#000000",
      "shares": [
        "#3D9BFF",
        "#4CC38A",
        "#F0B429",
        "#FF6F73",
        "#9DA1AE",
        "#356AA6",
        "#3D8066",
        "#97782F",
        "#A05259",
        "#6A6D79"
      ],
      "knob": {
        "fill": "#3F424B",
        "notch": "#FFFFFF",
        "line": "#595C64"
      },
      "cell": {
        "off": {
          "fill": "#3F424B",
          "line": "#4E525D",
          "bar": "#9DA1AE",
          "rest": "#565963",
          "ink": "#B0B3BE",
          "ring": "#A9D3FF"
        },
        "on": {
          "primary": {
            "line": "#3D9BFF",
            "fill": [
              "#3F6593",
              "#3F6A9D",
              "#3E70A8",
              "#3E75B3",
              "#3E7ABE",
              "#3E80C9",
              "#3E85D3",
              "#3E8ADE",
              "#3E90E9",
              "#3E95F4",
              "#3D9BFF"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A"
            ],
            "rest": [
              "#7893B3",
              "#7896BA",
              "#779AC2",
              "#779EC9",
              "#2C5685",
              "#2C5A8D",
              "#34659C",
              "#3469A4",
              "#346DAB",
              "#3471B3",
              "#3375BB"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D"
            ]
          },
          "neutral": {
            "line": "#9DA1AE",
            "fill": [
              "#646872",
              "#6A6D78",
              "#6F737E",
              "#757984",
              "#7B7E8A",
              "#808490",
              "#868A96",
              "#8C8F9C",
              "#9195A2",
              "#979BA8",
              "#9DA1AE"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333"
            ],
            "rest": [
              "#92959C",
              "#9698A0",
              "#9A9DA4",
              "#52555D",
              "#575961",
              "#62656D",
              "#666971",
              "#6A6C75",
              "#6E717A",
              "#797C85",
              "#7E808A"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D",
              "#33404D",
              "#33404D"
            ]
          },
          "success": {
            "line": "#4CC38A",
            "fill": [
              "#447564",
              "#447D67",
              "#45856B",
              "#468C6F",
              "#479473",
              "#489C77",
              "#48A47A",
              "#49AB7E",
              "#4AB382",
              "#4BBB86",
              "#4CC38A"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333"
            ],
            "rest": [
              "#7C9E92",
              "#7CA494",
              "#315E4B",
              "#31624E",
              "#3A7059",
              "#3B755C",
              "#3B7B5E",
              "#438768",
              "#448D6B",
              "#44936E",
              "#459870"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D",
              "#33404D",
              "#445566",
              "#445566"
            ]
          },
          "warning": {
            "line": "#F0B429",
            "fill": [
              "#856F3E",
              "#90763C",
              "#9B7D3A",
              "#A58438",
              "#B08A36",
              "#BA9134",
              "#C59832",
              "#D09F30",
              "#DAA62E",
              "#E5AD2C",
              "#F0B429"
            ],
            "ink": [
              "#FFFFFF",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#4D4D4D"
            ],
            "rest": [
              "#A99A77",
              "#65532A",
              "#756031",
              "#7C652F",
              "#83692E",
              "#8A6E2D",
              "#9A7A32",
              "#A17F30",
              "#A8842F",
              "#B0892E",
              "#C09633"
            ],
            "ring": [
              "#A9D3FF",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D",
              "#33404D",
              "#445566",
              "#445566",
              "#445566",
              "#445566"
            ]
          },
          "danger": {
            "line": "#FF6F73",
            "fill": [
              "#8B545B",
              "#97565D",
              "#A2595F",
              "#AE5C62",
              "#B95E64",
              "#C56167",
              "#D06469",
              "#DC666B",
              "#E7696E",
              "#F36C70",
              "#FF6F73"
            ],
            "ink": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333"
            ],
            "rest": [
              "#AD878C",
              "#B6888D",
              "#BD8A8F",
              "#C68C91",
              "#824246",
              "#924C50",
              "#9A4E52",
              "#A25053",
              "#AA5255",
              "#B25457",
              "#C25D60"
            ],
            "ring": [
              "#A9D3FF",
              "#A9D3FF",
              "#A9D3FF",
              "#B1D7FF",
              "#222B33",
              "#222B33",
              "#222B33",
              "#33404D",
              "#33404D",
              "#33404D",
              "#33404D"
            ]
          }
        }
      },
      "keys": {
        "white": "#F0F0F0",
        "black": "#232323",
        "line": "#484848",
        "down": "#3D9BFF",
        "mark_white": "#378CE6",
        "mark_black": "#3D9BFF",
        "ink_white": "#5F6169",
        "ink_down": "#001428",
        "gone_white": "#707279",
        "gone_black": "#272930"
      },
      "cards": {
        "face": "#F8F8F8",
        "line": "#B9B9B9",
        "black": "#232323",
        "red": "#B34E51",
        "back": "#378CE6",
        "back_mark": "#80B5EC",
        "place": "#62656F"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#3D9BFF"
        },
        "neutral": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#2A2D38"
        },
        "success": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#4CC38A"
        },
        "warning": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#D8A225"
        },
        "danger": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#FF6F73"
        }
      },
      "learning": "#F0B429",
      "no_further": "#75777E",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#3D9BFF",
              "ink": "#001428"
            },
            "pressed": {
              "fill": "#3589E1",
              "ink": "#001428"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#474A53",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "fill": "#4CC38A",
              "ink": "#04170D"
            },
            "pressed": {
              "fill": "#42AB79",
              "ink": "#04170D"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "warning": {
            "normal": {
              "fill": "#F0B429",
              "ink": "#211700"
            },
            "pressed": {
              "fill": "#D49F24",
              "ink": "#211700"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "danger": {
            "normal": {
              "fill": "#FF6F73",
              "ink": "#2A0405"
            },
            "pressed": {
              "fill": "#E26164",
              "ink": "#2A0405"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#2D435F",
              "ink": "#77B9FF"
            },
            "pressed": {
              "fill": "#375375",
              "ink": "#77B9FF"
            },
            "disabled": {
              "fill": "#2D435F",
              "ink": "#77B9FF"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#474A53",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#2A2D38",
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "fill": "#304B48",
              "ink": "#5DC995"
            },
            "pressed": {
              "fill": "#365C52",
              "ink": "#5DC995"
            },
            "disabled": {
              "fill": "#304B48",
              "ink": "#5DC995"
            }
          },
          "warning": {
            "normal": {
              "fill": "#514835",
              "ink": "#F0B429"
            },
            "pressed": {
              "fill": "#675734",
              "ink": "#F0B429"
            },
            "disabled": {
              "fill": "#514835",
              "ink": "#F0B429"
            }
          },
          "danger": {
            "normal": {
              "fill": "#543A43",
              "ink": "#FF8B8F"
            },
            "pressed": {
              "fill": "#6B454D",
              "ink": "#FF8B8F"
            },
            "disabled": {
              "fill": "#543A43",
              "ink": "#FF8B8F"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#3D9BFF",
              "line": "#3D9BFF"
            },
            "pressed": {
              "fill": "#2C3C53",
              "ink": "#3D9BFF",
              "line": "#3D9BFF"
            },
            "disabled": {
              "ink": "#3D9BFF",
              "line": "#3D9BFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#3B3F4C"
            },
            "pressed": {
              "fill": "#474A53",
              "ink": "#FFFFFF",
              "line": "#3B3F4C"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#3B3F4C"
            }
          },
          "success": {
            "normal": {
              "ink": "#4CC38A",
              "line": "#4CC38A"
            },
            "pressed": {
              "fill": "#2E4243",
              "ink": "#4CC38A",
              "line": "#4CC38A"
            },
            "disabled": {
              "ink": "#4CC38A",
              "line": "#4CC38A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#F0B429",
              "line": "#F0B429"
            },
            "pressed": {
              "fill": "#453F36",
              "ink": "#F0B429",
              "line": "#F0B429"
            },
            "disabled": {
              "ink": "#F0B429",
              "line": "#F0B429"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF6F73",
              "line": "#FF6F73"
            },
            "pressed": {
              "fill": "#473640",
              "ink": "#FF6F73",
              "line": "#FF6F73"
            },
            "disabled": {
              "ink": "#FF6F73",
              "line": "#FF6F73"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#3D9BFF"
            },
            "pressed": {
              "fill": "#2C3C53",
              "ink": "#3D9BFF"
            },
            "disabled": {
              "ink": "#3D9BFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#474A53",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#4CC38A"
            },
            "pressed": {
              "fill": "#2E4243",
              "ink": "#4CC38A"
            },
            "disabled": {
              "ink": "#4CC38A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#F0B429"
            },
            "pressed": {
              "fill": "#453F36",
              "ink": "#F0B429"
            },
            "disabled": {
              "ink": "#F0B429"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF6F73"
            },
            "pressed": {
              "fill": "#473640",
              "ink": "#FF6F73"
            },
            "disabled": {
              "ink": "#FF6F73"
            }
          }
        }
      }
    }
  },
  "track_empty": "#2A2D38",
  "anywhere": {
    "scrim": {
      "color": "#000000",
      "percent": 65
    },
    "toast": {
      "fill": "#2A2D38",
      "ink": "#FFFFFF",
      "action": "#3D9BFF",
      "icon": {
        "primary": "#3D9BFF",
        "neutral": "#9DA1AE",
        "success": "#4CC38A",
        "warning": "#F0B429",
        "danger": "#FF6F73"
      }
    },
    "hint": {
      "fill": "#FFFFFF",
      "ink": "#000000"
    },
    "switch": {
      "on": {
        "fill": "#3D9BFF",
        "knob": "#001428"
      },
      "off": {
        "fill": "#3E414D",
        "knob": "#FFFFFF"
      }
    },
    "position_handle": "#FFFFFF",
    "skeleton": {
      "from": "#2A2D38",
      "to": "#535662"
    },
    "shade": null,
    "focus_glow": null,
    "thumb_shade": {
      "color": "#000000",
      "percent": 35,
      "down": 1
    },
    "tab_shine": null
  }
};
