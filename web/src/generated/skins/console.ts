// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.
import type { Skin } from "../../core/theme.ts";

export const console: Skin = {
  "id": "console",
  "name": "Console",
  "colors": {
    "background": {
      "color": "#080500",
      "on": "#FFC860"
    },
    "surface": {
      "color": "#140E02",
      "on": "#FFC860"
    },
    "raised": {
      "color": "#2B1F06",
      "on": "#FFC860"
    },
    "primary": {
      "color": "#FFB000",
      "on": "#1A1000"
    },
    "success": {
      "color": "#A6E05A",
      "on": "#101C02"
    },
    "warning": {
      "color": "#FFE08A",
      "on": "#1F1600"
    },
    "danger": {
      "color": "#FF7A55",
      "on": "#2B0A00"
    },
    "muted": "#C9933A",
    "outline": "#6B4E12",
    "focus": "#FFF0C4"
  },
  "surface": "glow",
  "track": "segments",
  "thumb": "bar",
  "states": {
    "focus": "glow",
    "held_fills": true,
    "pressed_mix": 18,
    "disabled_opa": 38
  },
  "control_round": 10,
  "card_radius": 4,
  "stroke": 2,
  "track_width": 16,
  "density": 94,
  "capitals": true,
  "motion": {
    "quick": 60,
    "normal": 120,
    "slow": 120,
    "springy": false
  },
  "one_bit": false,
  "derived": {
    "background": {
      "ground": "#080500",
      "text": "#FFC860",
      "muted": "#C9933A",
      "tone_text": {
        "primary": "#FFB000",
        "neutral": "#C9933A",
        "success": "#A6E05A",
        "warning": "#FFE08A",
        "danger": "#FF7A55"
      },
      "tone_mark": {
        "primary": "#FFB000",
        "neutral": "#C9933A",
        "success": "#A6E05A",
        "warning": "#FFE08A",
        "danger": "#FF7A55"
      },
      "outline": "#795F29",
      "outline_faint": "#6B4E12",
      "outline_faintest": "#6B4E12",
      "dividing_line": "#43300A",
      "picker_line": "#4D380C",
      "focus": "#FFF0C4",
      "held_fill": "#2F2A1F",
      "row_pressed": "#281E0C",
      "lightly_pressed": "#1B1407",
      "card": {
        "fill": "#140E02",
        "ink": "#FFC860",
        "line": "#6B4E12"
      },
      "card_pressed": "#3E2F12",
      "list": {
        "window": {
          "fill": "#392700",
          "line": "#835A00",
          "text": "#FFC860",
          "danger": "#FF7A55",
          "detail": "#C9933A",
          "chosen": "#FFB000",
          "icon": {
            "primary": "#FFB000",
            "neutral": "#FFB000",
            "success": "#A6E05A",
            "warning": "#FFE08A",
            "danger": "#FF7A55"
          }
        },
        "beside": {
          "text": "#FFC860",
          "danger": "#FF7A55",
          "detail": "#C9933A",
          "chosen": "#FFB000",
          "icon": {
            "primary": "#FFB000",
            "neutral": "#C9933A",
            "success": "#A6E05A",
            "warning": "#FFE08A",
            "danger": "#FF7A55"
          },
          "farthest": {
            "text": "#A17D3B",
            "danger": "#A14D34",
            "detail": "#7F5D23",
            "chosen": "#A16F00",
            "icon": {
              "primary": "#A16F00",
              "neutral": "#7F5D23",
              "success": "#698C37",
              "warning": "#A18C55",
              "danger": "#A14D34"
            }
          }
        }
      },
      "wheel": {
        "fill": "#2B1F06",
        "ink": "#FFC860",
        "next": "#896426",
        "farthest": "#684C1D",
        "fading": [
          "#C9933A",
          "#BF8B37",
          "#B58434",
          "#AC7D31",
          "#A2762E",
          "#986F2B",
          "#8F6828",
          "#856125",
          "#7B5A22",
          "#72531F",
          "#684C1D"
        ]
      },
      "alert": {
        "primary": {
          "icon": "#FFB000",
          "line": "#FFB000",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        },
        "neutral": {
          "icon": "#C9933A",
          "line": "#C9933A",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        },
        "success": {
          "icon": "#A6E05A",
          "line": "#A6E05A",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        },
        "warning": {
          "icon": "#FFE08A",
          "line": "#FFE08A",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        },
        "danger": {
          "icon": "#FF7A55",
          "line": "#FF7A55",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#432E00",
          "ink": "#FFB000"
        },
        "neutral": {
          "fill": "#2B1F06",
          "ink": "#FFC860"
        },
        "success": {
          "fill": "#2D3915",
          "ink": "#A6E05A"
        },
        "warning": {
          "fill": "#433921",
          "ink": "#FFE08A"
        },
        "danger": {
          "fill": "#432114",
          "ink": "#FF7A55"
        }
      },
      "art": {
        "fill": "#432E00",
        "ink": "#FFB000"
      },
      "past_bar": {
        "primary": "#775100",
        "neutral": "#5E441A",
        "success": "#4F6728",
        "warning": "#77673E",
        "danger": "#773926"
      },
      "area": {
        "primary": "#432E00",
        "neutral": "#36270D",
        "success": "#2D3915",
        "warning": "#433921",
        "danger": "#432114"
      },
      "level_fill": {
        "primary": "#342300",
        "success": "#242C10"
      },
      "horizon": {
        "sky": "#775100",
        "ground": "#3E2F15",
        "on_sky": "#FFC860",
        "on_ground": "#FFC860",
        "wings": "#FFE08A"
      },
      "near_area": "#4D4226",
      "presence_icon": "#080500",
      "shares": [
        "#FFB000",
        "#A6E05A",
        "#FFE08A",
        "#FF7A55",
        "#C9933A",
        "#906400",
        "#5F7E32",
        "#907E4C",
        "#90462F",
        "#735420"
      ],
      "knob": {
        "fill": "#2B1F06",
        "notch": "#FFC860",
        "line": "#483612"
      },
      "cell": {
        "off": {
          "fill": "#2B1F06",
          "line": "#6B4E12",
          "bar": "#C9933A",
          "rest": "#523C13",
          "ink": "#C9933A",
          "ring": "#FFF0C4"
        },
        "on": {
          "primary": {
            "line": "#FFB000",
            "fill": [
              "#7F5904",
              "#8C6104",
              "#996A03",
              "#A57303",
              "#B27B03",
              "#BF8402",
              "#CC8D02",
              "#D89502",
              "#E59E01",
              "#F2A701",
              "#FFB000"
            ],
            "ink": [
              "#FFD88F",
              "#FFE9BF",
              "#FFF9EF",
              "#1A140A",
              "#1A140A",
              "#332814",
              "#332814",
              "#332814",
              "#4D3C1D",
              "#4D3C1D",
              "#4D3C1D"
            ],
            "rest": [
              "#A57F2D",
              "#AE893C",
              "#B79449",
              "#7C5705",
              "#855D05",
              "#956907",
              "#9F6F07",
              "#A77507",
              "#B88109",
              "#C18709",
              "#CA8E08"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B",
              "#4D483B",
              "#66604F",
              "#66604F"
            ]
          },
          "neutral": {
            "line": "#C9933A",
            "fill": [
              "#6A4D1A",
              "#73541D",
              "#7D5B21",
              "#866224",
              "#906927",
              "#99702A",
              "#A3772D",
              "#AC7E30",
              "#B68533",
              "#BF8C36",
              "#C9933A"
            ],
            "ink": [
              "#FFC860",
              "#FFC860",
              "#FFD88F",
              "#FFE9BF",
              "#FFF4DF",
              "#000000",
              "#1A140A",
              "#1A140A",
              "#1A140A",
              "#332814",
              "#332814"
            ],
            "rest": [
              "#96712F",
              "#9D7631",
              "#A48042",
              "#AA8A52",
              "#B1925E",
              "#6C4F1E",
              "#7A5A23",
              "#815F25",
              "#886427",
              "#956E2C",
              "#9C732F"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B"
            ]
          },
          "success": {
            "line": "#A6E05A",
            "fill": [
              "#5C6C27",
              "#63772C",
              "#6A8331",
              "#728E36",
              "#799A3B",
              "#81A640",
              "#88B145",
              "#8FBD4A",
              "#97C84F",
              "#9ED454",
              "#A6E05A"
            ],
            "ink": [
              "#FFE3AF",
              "#FFF4DF",
              "#000000",
              "#1A140A",
              "#332814",
              "#332814",
              "#332814",
              "#4D3C1D",
              "#4D3C1D",
              "#4D3C1D",
              "#665027"
            ],
            "rest": [
              "#8C8F4F",
              "#919C61",
              "#4B5C23",
              "#586A29",
              "#647830",
              "#6A8133",
              "#6F8837",
              "#7C973D",
              "#819E40",
              "#86A744",
              "#93B54B"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B",
              "#4D483B",
              "#66604F",
              "#66604F",
              "#66604F"
            ]
          },
          "warning": {
            "line": "#FFE08A",
            "fill": [
              "#7F6C3A",
              "#8C7742",
              "#99834A",
              "#A58E52",
              "#B29A5A",
              "#BFA662",
              "#CCB16A",
              "#D8BD72",
              "#E5C87A",
              "#F2D482",
              "#FFE08A"
            ],
            "ink": [
              "#FFF4DF",
              "#000000",
              "#1A140A",
              "#332814",
              "#332814",
              "#332814",
              "#4D3C1D",
              "#4D3C1D",
              "#665027",
              "#665027",
              "#665027"
            ],
            "rest": [
              "#A5946B",
              "#62542F",
              "#736237",
              "#837040",
              "#8C7845",
              "#95814B",
              "#A68E53",
              "#AF9759",
              "#BFA462",
              "#C8AD67",
              "#D2B56D"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B",
              "#4D483B",
              "#66604F",
              "#66604F",
              "#807862",
              "#807862"
            ]
          },
          "danger": {
            "line": "#FF7A55",
            "fill": [
              "#7F4325",
              "#8C482A",
              "#994E2F",
              "#A55333",
              "#B25938",
              "#BF5E3D",
              "#CC6442",
              "#D86946",
              "#E56F4B",
              "#F27450",
              "#FF7A55"
            ],
            "ink": [
              "#FFC860",
              "#FFCD6F",
              "#FFDE9F",
              "#FFE9BF",
              "#FFF9EF",
              "#000000",
              "#1A140A",
              "#1A140A",
              "#332814",
              "#332814",
              "#332814"
            ],
            "rest": [
              "#A56A36",
              "#AE6F3E",
              "#B77950",
              "#C0805D",
              "#C9896E",
              "#86422B",
              "#974C32",
              "#9F5034",
              "#B05A3B",
              "#B95E3E",
              "#C26242"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B"
            ]
          }
        }
      },
      "keys": {
        "white": "#F1BD5B",
        "black": "#2A200D",
        "line": "#4E3D1C",
        "down": "#B37C00",
        "mark_white": "#805800",
        "mark_black": "#FFB000",
        "ink_white": "#654A1D",
        "ink_down": "#1A1000",
        "gone_white": "#5A4620",
        "gone_black": "#140F05"
      },
      "cards": {
        "face": "#F8E1B5",
        "line": "#BBA883",
        "black": "#2A200D",
        "red": "#994A33",
        "back": "#996A00",
        "back_mark": "#BD9744",
        "place": "#6B4E12"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        },
        "neutral": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        },
        "success": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        },
        "warning": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        },
        "danger": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        }
      },
      "learning": "#FFE08A",
      "no_further": "#765B26",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#FFB000",
              "ink": "#1A1000"
            },
            "pressed": {
              "fill": "#D69400",
              "ink": "#1A1000"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            },
            "pressed": {
              "fill": "#513D16",
              "ink": "#FFC860"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          },
          "success": {
            "normal": {
              "fill": "#A6E05A",
              "ink": "#101C02"
            },
            "pressed": {
              "fill": "#8BBD4B",
              "ink": "#101C02"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          },
          "warning": {
            "normal": {
              "fill": "#FFE08A",
              "ink": "#1F1600"
            },
            "pressed": {
              "fill": "#D7BC72",
              "ink": "#1F1600"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          },
          "danger": {
            "normal": {
              "fill": "#FF7A55",
              "ink": "#2B0A00"
            },
            "pressed": {
              "fill": "#D96646",
              "ink": "#2B0A00"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#392700",
              "ink": "#FFB000",
              "line": "#835A00"
            },
            "pressed": {
              "fill": "#5C3F00",
              "ink": "#FFB000",
              "line": "#835A00"
            },
            "disabled": {
              "fill": "#392700",
              "ink": "#FFB000",
              "line": "#835A00"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#2B1F06",
              "ink": "#FFC860",
              "line": "#6B4E12"
            },
            "pressed": {
              "fill": "#513D16",
              "ink": "#FFC860",
              "line": "#6B4E12"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860",
              "line": "#6B4E12"
            }
          },
          "success": {
            "normal": {
              "fill": "#273012",
              "ink": "#A6E05A",
              "line": "#57722D"
            },
            "pressed": {
              "fill": "#3D4F1E",
              "ink": "#A6E05A",
              "line": "#57722D"
            },
            "disabled": {
              "fill": "#273012",
              "ink": "#A6E05A",
              "line": "#57722D"
            }
          },
          "warning": {
            "normal": {
              "fill": "#39301B",
              "ink": "#FFE08A",
              "line": "#837245"
            },
            "pressed": {
              "fill": "#5C4F2E",
              "ink": "#FFE08A",
              "line": "#837245"
            },
            "disabled": {
              "fill": "#39301B",
              "ink": "#FFE08A",
              "line": "#837245"
            }
          },
          "danger": {
            "normal": {
              "fill": "#391C11",
              "ink": "#FF7A55",
              "line": "#833F2A"
            },
            "pressed": {
              "fill": "#5C2C1D",
              "ink": "#FF7A55",
              "line": "#833F2A"
            },
            "disabled": {
              "fill": "#391C11",
              "ink": "#FF7A55",
              "line": "#833F2A"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#FFB000",
              "line": "#FFB000"
            },
            "pressed": {
              "fill": "#342300",
              "ink": "#FFB000",
              "line": "#FFB000"
            },
            "disabled": {
              "ink": "#FFB000",
              "line": "#FFB000"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFC860",
              "line": "#6B4E12"
            },
            "pressed": {
              "fill": "#342811",
              "ink": "#FFC860",
              "line": "#6B4E12"
            },
            "disabled": {
              "ink": "#FFC860",
              "line": "#6B4E12"
            }
          },
          "success": {
            "normal": {
              "ink": "#A6E05A",
              "line": "#A6E05A"
            },
            "pressed": {
              "fill": "#242C10",
              "ink": "#A6E05A",
              "line": "#A6E05A"
            },
            "disabled": {
              "ink": "#A6E05A",
              "line": "#A6E05A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFE08A",
              "line": "#FFE08A"
            },
            "pressed": {
              "fill": "#342C18",
              "ink": "#FFE08A",
              "line": "#FFE08A"
            },
            "disabled": {
              "ink": "#FFE08A",
              "line": "#FFE08A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF7A55",
              "line": "#FF7A55"
            },
            "pressed": {
              "fill": "#341A0F",
              "ink": "#FF7A55",
              "line": "#FF7A55"
            },
            "disabled": {
              "ink": "#FF7A55",
              "line": "#FF7A55"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#FFB000"
            },
            "pressed": {
              "fill": "#342300",
              "ink": "#FFB000"
            },
            "disabled": {
              "ink": "#FFB000"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFC860"
            },
            "pressed": {
              "fill": "#342811",
              "ink": "#FFC860"
            },
            "disabled": {
              "ink": "#FFC860"
            }
          },
          "success": {
            "normal": {
              "ink": "#A6E05A"
            },
            "pressed": {
              "fill": "#242C10",
              "ink": "#A6E05A"
            },
            "disabled": {
              "ink": "#A6E05A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFE08A"
            },
            "pressed": {
              "fill": "#342C18",
              "ink": "#FFE08A"
            },
            "disabled": {
              "ink": "#FFE08A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF7A55"
            },
            "pressed": {
              "fill": "#341A0F",
              "ink": "#FF7A55"
            },
            "disabled": {
              "ink": "#FF7A55"
            }
          }
        }
      }
    },
    "surface": {
      "ground": "#140E02",
      "text": "#FFC860",
      "muted": "#C9933A",
      "tone_text": {
        "primary": "#FFB000",
        "neutral": "#C9933A",
        "success": "#A6E05A",
        "warning": "#FFE08A",
        "danger": "#FF7A55"
      },
      "tone_mark": {
        "primary": "#FFB000",
        "neutral": "#C9933A",
        "success": "#A6E05A",
        "warning": "#FFE08A",
        "danger": "#FF7A55"
      },
      "outline": "#795F29",
      "outline_faint": "#6B4E12",
      "outline_faintest": "#6B4E12",
      "dividing_line": "#48340B",
      "picker_line": "#503A0D",
      "focus": "#FFF0C4",
      "held_fill": "#393221",
      "row_pressed": "#32260E",
      "lightly_pressed": "#261C09",
      "card": {
        "fill": "#140E02",
        "ink": "#FFC860",
        "line": "#6B4E12"
      },
      "card_pressed": "#3E2F12",
      "list": {
        "window": {
          "fill": "#432E02",
          "line": "#895F01",
          "text": "#FFC860",
          "danger": "#FF7A55",
          "detail": "#C9933A",
          "chosen": "#FFB000",
          "icon": {
            "primary": "#FFB000",
            "neutral": "#FFB000",
            "success": "#A6E05A",
            "warning": "#FFE08A",
            "danger": "#FF7A55"
          }
        },
        "beside": {
          "text": "#FFC860",
          "danger": "#FF7A55",
          "detail": "#C9933A",
          "chosen": "#FFB000",
          "icon": {
            "primary": "#FFB000",
            "neutral": "#C9933A",
            "success": "#A6E05A",
            "warning": "#FFE08A",
            "danger": "#FF7A55"
          },
          "farthest": {
            "text": "#A5813C",
            "danger": "#A55035",
            "detail": "#846024",
            "chosen": "#A57201",
            "icon": {
              "primary": "#A57201",
              "neutral": "#846024",
              "success": "#6E9038",
              "warning": "#A59056",
              "danger": "#A55035"
            }
          }
        }
      },
      "wheel": {
        "fill": "#2B1F06",
        "ink": "#FFC860",
        "next": "#8D6727",
        "farthest": "#6E501E",
        "fading": [
          "#C9933A",
          "#BF8C37",
          "#B68534",
          "#AD7F31",
          "#A4782E",
          "#9B712C",
          "#926B29",
          "#896426",
          "#805D23",
          "#775720",
          "#6E501E"
        ]
      },
      "alert": {
        "primary": {
          "icon": "#FFB000",
          "line": "#FFB000",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        },
        "neutral": {
          "icon": "#C9933A",
          "line": "#C9933A",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        },
        "success": {
          "icon": "#A6E05A",
          "line": "#A6E05A",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        },
        "warning": {
          "icon": "#FFE08A",
          "line": "#FFE08A",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        },
        "danger": {
          "icon": "#FF7A55",
          "line": "#FF7A55",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#4C3402",
          "ink": "#FFB000"
        },
        "neutral": {
          "fill": "#2B1F06",
          "ink": "#FFC860"
        },
        "success": {
          "fill": "#374017",
          "ink": "#A6E05A"
        },
        "warning": {
          "fill": "#4C4022",
          "ink": "#FFE08A"
        },
        "danger": {
          "fill": "#4C2715",
          "ink": "#FF7A55"
        }
      },
      "art": {
        "fill": "#4C3402",
        "ink": "#FFB000"
      },
      "past_bar": {
        "primary": "#7D5602",
        "neutral": "#65491B",
        "success": "#556C29",
        "warning": "#7D6C3F",
        "danger": "#7D3E27"
      },
      "area": {
        "primary": "#4C3402",
        "neutral": "#3F2D0F",
        "success": "#374017",
        "warning": "#4C4022",
        "danger": "#4C2715"
      },
      "level_fill": {
        "primary": "#3E2B02",
        "success": "#2E3311"
      },
      "horizon": {
        "sky": "#7D5602",
        "ground": "#473616",
        "on_sky": "#FFC860",
        "on_ground": "#FFC860",
        "wings": "#FFE08A"
      },
      "near_area": "#554828",
      "presence_icon": "#080500",
      "shares": [
        "#FFB000",
        "#A6E05A",
        "#FFE08A",
        "#FF7A55",
        "#C9933A",
        "#966800",
        "#658233",
        "#96824D",
        "#964A30",
        "#785821"
      ],
      "knob": {
        "fill": "#2B1F06",
        "notch": "#FFC860",
        "line": "#483612"
      },
      "cell": {
        "off": {
          "fill": "#2B1F06",
          "line": "#6B4E12",
          "bar": "#C9933A",
          "rest": "#523C13",
          "ink": "#C9933A",
          "ring": "#FFF0C4"
        },
        "on": {
          "primary": {
            "line": "#FFB000",
            "fill": [
              "#7F5904",
              "#8C6104",
              "#996A03",
              "#A57303",
              "#B27B03",
              "#BF8402",
              "#CC8D02",
              "#D89502",
              "#E59E01",
              "#F2A701",
              "#FFB000"
            ],
            "ink": [
              "#FFD88F",
              "#FFE9BF",
              "#FFF9EF",
              "#1A140A",
              "#1A140A",
              "#332814",
              "#332814",
              "#332814",
              "#4D3C1D",
              "#4D3C1D",
              "#4D3C1D"
            ],
            "rest": [
              "#A57F2D",
              "#AE893C",
              "#B79449",
              "#7C5705",
              "#855D05",
              "#956907",
              "#9F6F07",
              "#A77507",
              "#B88109",
              "#C18709",
              "#CA8E08"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B",
              "#4D483B",
              "#66604F",
              "#66604F"
            ]
          },
          "neutral": {
            "line": "#C9933A",
            "fill": [
              "#6A4D1A",
              "#73541D",
              "#7D5B21",
              "#866224",
              "#906927",
              "#99702A",
              "#A3772D",
              "#AC7E30",
              "#B68533",
              "#BF8C36",
              "#C9933A"
            ],
            "ink": [
              "#FFC860",
              "#FFC860",
              "#FFD88F",
              "#FFE9BF",
              "#FFF4DF",
              "#000000",
              "#1A140A",
              "#1A140A",
              "#1A140A",
              "#332814",
              "#332814"
            ],
            "rest": [
              "#96712F",
              "#9D7631",
              "#A48042",
              "#AA8A52",
              "#B1925E",
              "#6C4F1E",
              "#7A5A23",
              "#815F25",
              "#886427",
              "#956E2C",
              "#9C732F"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B"
            ]
          },
          "success": {
            "line": "#A6E05A",
            "fill": [
              "#5C6C27",
              "#63772C",
              "#6A8331",
              "#728E36",
              "#799A3B",
              "#81A640",
              "#88B145",
              "#8FBD4A",
              "#97C84F",
              "#9ED454",
              "#A6E05A"
            ],
            "ink": [
              "#FFE3AF",
              "#FFF4DF",
              "#000000",
              "#1A140A",
              "#332814",
              "#332814",
              "#332814",
              "#4D3C1D",
              "#4D3C1D",
              "#4D3C1D",
              "#665027"
            ],
            "rest": [
              "#8C8F4F",
              "#919C61",
              "#4B5C23",
              "#586A29",
              "#647830",
              "#6A8133",
              "#6F8837",
              "#7C973D",
              "#819E40",
              "#86A744",
              "#93B54B"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B",
              "#4D483B",
              "#66604F",
              "#66604F",
              "#66604F"
            ]
          },
          "warning": {
            "line": "#FFE08A",
            "fill": [
              "#7F6C3A",
              "#8C7742",
              "#99834A",
              "#A58E52",
              "#B29A5A",
              "#BFA662",
              "#CCB16A",
              "#D8BD72",
              "#E5C87A",
              "#F2D482",
              "#FFE08A"
            ],
            "ink": [
              "#FFF4DF",
              "#000000",
              "#1A140A",
              "#332814",
              "#332814",
              "#332814",
              "#4D3C1D",
              "#4D3C1D",
              "#665027",
              "#665027",
              "#665027"
            ],
            "rest": [
              "#A5946B",
              "#62542F",
              "#736237",
              "#837040",
              "#8C7845",
              "#95814B",
              "#A68E53",
              "#AF9759",
              "#BFA462",
              "#C8AD67",
              "#D2B56D"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B",
              "#4D483B",
              "#66604F",
              "#66604F",
              "#807862",
              "#807862"
            ]
          },
          "danger": {
            "line": "#FF7A55",
            "fill": [
              "#7F4325",
              "#8C482A",
              "#994E2F",
              "#A55333",
              "#B25938",
              "#BF5E3D",
              "#CC6442",
              "#D86946",
              "#E56F4B",
              "#F27450",
              "#FF7A55"
            ],
            "ink": [
              "#FFC860",
              "#FFCD6F",
              "#FFDE9F",
              "#FFE9BF",
              "#FFF9EF",
              "#000000",
              "#1A140A",
              "#1A140A",
              "#332814",
              "#332814",
              "#332814"
            ],
            "rest": [
              "#A56A36",
              "#AE6F3E",
              "#B77950",
              "#C0805D",
              "#C9896E",
              "#86422B",
              "#974C32",
              "#9F5034",
              "#B05A3B",
              "#B95E3E",
              "#C26242"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B"
            ]
          }
        }
      },
      "keys": {
        "white": "#F1BD5B",
        "black": "#2A200D",
        "line": "#4E3D1C",
        "down": "#B37C00",
        "mark_white": "#805800",
        "mark_black": "#FFB000",
        "ink_white": "#654A1D",
        "ink_down": "#1A1000",
        "gone_white": "#624C22",
        "gone_black": "#1C1506"
      },
      "cards": {
        "face": "#F8E1B5",
        "line": "#BBA883",
        "black": "#2A200D",
        "red": "#994A33",
        "back": "#996A00",
        "back_mark": "#BD9744",
        "place": "#6B4E12"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        },
        "neutral": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        },
        "success": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        },
        "warning": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        },
        "danger": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        }
      },
      "learning": "#FFE08A",
      "no_further": "#765B26",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#FFB000",
              "ink": "#1A1000"
            },
            "pressed": {
              "fill": "#D69400",
              "ink": "#1A1000"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            },
            "pressed": {
              "fill": "#513D16",
              "ink": "#FFC860"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          },
          "success": {
            "normal": {
              "fill": "#A6E05A",
              "ink": "#101C02"
            },
            "pressed": {
              "fill": "#8BBD4B",
              "ink": "#101C02"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          },
          "warning": {
            "normal": {
              "fill": "#FFE08A",
              "ink": "#1F1600"
            },
            "pressed": {
              "fill": "#D7BC72",
              "ink": "#1F1600"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          },
          "danger": {
            "normal": {
              "fill": "#FF7A55",
              "ink": "#2B0A00"
            },
            "pressed": {
              "fill": "#D96646",
              "ink": "#2B0A00"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#432E02",
              "ink": "#FFB000",
              "line": "#895F01"
            },
            "pressed": {
              "fill": "#644502",
              "ink": "#FFB000",
              "line": "#895F01"
            },
            "disabled": {
              "fill": "#432E02",
              "ink": "#FFB000",
              "line": "#895F01"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#2B1F06",
              "ink": "#FFC860",
              "line": "#6B4E12"
            },
            "pressed": {
              "fill": "#513D16",
              "ink": "#FFC860",
              "line": "#6B4E12"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860",
              "line": "#6B4E12"
            }
          },
          "success": {
            "normal": {
              "fill": "#313813",
              "ink": "#A6E05A",
              "line": "#5D772E"
            },
            "pressed": {
              "fill": "#46561F",
              "ink": "#A6E05A",
              "line": "#5D772E"
            },
            "disabled": {
              "fill": "#313813",
              "ink": "#A6E05A",
              "line": "#5D772E"
            }
          },
          "warning": {
            "normal": {
              "fill": "#43381D",
              "ink": "#FFE08A",
              "line": "#897746"
            },
            "pressed": {
              "fill": "#645630",
              "ink": "#FFE08A",
              "line": "#897746"
            },
            "disabled": {
              "fill": "#43381D",
              "ink": "#FFE08A",
              "line": "#897746"
            }
          },
          "danger": {
            "normal": {
              "fill": "#432312",
              "ink": "#FF7A55",
              "line": "#89442B"
            },
            "pressed": {
              "fill": "#64321E",
              "ink": "#FF7A55",
              "line": "#89442B"
            },
            "disabled": {
              "fill": "#432312",
              "ink": "#FF7A55",
              "line": "#89442B"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#FFB000",
              "line": "#FFB000"
            },
            "pressed": {
              "fill": "#3E2B02",
              "ink": "#FFB000",
              "line": "#FFB000"
            },
            "disabled": {
              "ink": "#FFB000",
              "line": "#FFB000"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFC860",
              "line": "#6B4E12"
            },
            "pressed": {
              "fill": "#3E2F12",
              "ink": "#FFC860",
              "line": "#6B4E12"
            },
            "disabled": {
              "ink": "#FFC860",
              "line": "#6B4E12"
            }
          },
          "success": {
            "normal": {
              "ink": "#A6E05A",
              "line": "#A6E05A"
            },
            "pressed": {
              "fill": "#2E3311",
              "ink": "#A6E05A",
              "line": "#A6E05A"
            },
            "disabled": {
              "ink": "#A6E05A",
              "line": "#A6E05A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFE08A",
              "line": "#FFE08A"
            },
            "pressed": {
              "fill": "#3E331A",
              "ink": "#FFE08A",
              "line": "#FFE08A"
            },
            "disabled": {
              "ink": "#FFE08A",
              "line": "#FFE08A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF7A55",
              "line": "#FF7A55"
            },
            "pressed": {
              "fill": "#3E2110",
              "ink": "#FF7A55",
              "line": "#FF7A55"
            },
            "disabled": {
              "ink": "#FF7A55",
              "line": "#FF7A55"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#FFB000"
            },
            "pressed": {
              "fill": "#3E2B02",
              "ink": "#FFB000"
            },
            "disabled": {
              "ink": "#FFB000"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFC860"
            },
            "pressed": {
              "fill": "#3E2F12",
              "ink": "#FFC860"
            },
            "disabled": {
              "ink": "#FFC860"
            }
          },
          "success": {
            "normal": {
              "ink": "#A6E05A"
            },
            "pressed": {
              "fill": "#2E3311",
              "ink": "#A6E05A"
            },
            "disabled": {
              "ink": "#A6E05A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFE08A"
            },
            "pressed": {
              "fill": "#3E331A",
              "ink": "#FFE08A"
            },
            "disabled": {
              "ink": "#FFE08A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF7A55"
            },
            "pressed": {
              "fill": "#3E2110",
              "ink": "#FF7A55"
            },
            "disabled": {
              "ink": "#FF7A55"
            }
          }
        }
      }
    },
    "raised": {
      "ground": "#2B1F06",
      "text": "#FFC860",
      "muted": "#C9933A",
      "tone_text": {
        "primary": "#FFB000",
        "neutral": "#C9933A",
        "success": "#A6E05A",
        "warning": "#FFE08A",
        "danger": "#FF7A55"
      },
      "tone_mark": {
        "primary": "#FFB000",
        "neutral": "#C9933A",
        "success": "#A6E05A",
        "warning": "#FFE08A",
        "danger": "#FF7A55"
      },
      "outline": "#887141",
      "outline_faint": "#6B4E12",
      "outline_faintest": "#6B4E12",
      "dividing_line": "#513B0D",
      "picker_line": "#573F0E",
      "focus": "#FFF0C4",
      "held_fill": "#4C4024",
      "row_pressed": "#463411",
      "lightly_pressed": "#3B2C0D",
      "card": {
        "fill": "#140E02",
        "ink": "#FFC860",
        "line": "#6B4E12"
      },
      "card_pressed": "#3E2F12",
      "list": {
        "window": {
          "fill": "#553C05",
          "line": "#956703",
          "text": "#FFC860",
          "danger": "#FF9477",
          "detail": "#D3A861",
          "chosen": "#FFB000",
          "icon": {
            "primary": "#FFB000",
            "neutral": "#FFB000",
            "success": "#A6E05A",
            "warning": "#FFE08A",
            "danger": "#FF7A55"
          }
        },
        "beside": {
          "text": "#FFC860",
          "danger": "#FF7A55",
          "detail": "#C9933A",
          "chosen": "#FFB000",
          "icon": {
            "primary": "#FFB000",
            "neutral": "#C9933A",
            "success": "#A6E05A",
            "warning": "#FFE08A",
            "danger": "#FF7A55"
          },
          "farthest": {
            "text": "#AE873D",
            "danger": "#AE5736",
            "detail": "#8C6626",
            "chosen": "#AE7803",
            "icon": {
              "primary": "#AE7803",
              "neutral": "#8C6626",
              "success": "#77963A",
              "warning": "#AE9657",
              "danger": "#AE5736"
            }
          }
        }
      },
      "wheel": {
        "fill": "#140E02",
        "ink": "#FFC860",
        "next": "#946C28",
        "farthest": "#7A5920",
        "fading": [
          "#C9933A",
          "#C18D37",
          "#B98734",
          "#B18132",
          "#A97B2F",
          "#A1762D",
          "#99702A",
          "#916A27",
          "#896425",
          "#815E22",
          "#7A5920"
        ]
      },
      "alert": {
        "primary": {
          "icon": "#FFB000",
          "line": "#FFB000",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        },
        "neutral": {
          "icon": "#C9933A",
          "line": "#C9933A",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        },
        "success": {
          "icon": "#A6E05A",
          "line": "#A6E05A",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        },
        "warning": {
          "icon": "#FFE08A",
          "line": "#FFE08A",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        },
        "danger": {
          "icon": "#FF7A55",
          "line": "#FF7A55",
          "title": "#FFC860",
          "text": "#C9933A",
          "close": "#C9933A"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#5D4105",
          "ink": "#FFB000"
        },
        "neutral": {
          "fill": "#2B1F06",
          "ink": "#FFC860"
        },
        "success": {
          "fill": "#484D1A",
          "ink": "#A6E05A"
        },
        "warning": {
          "fill": "#5D4D25",
          "ink": "#FFE08A"
        },
        "danger": {
          "fill": "#5D3418",
          "ink": "#FF8766"
        }
      },
      "art": {
        "fill": "#5D4105",
        "ink": "#FFB000"
      },
      "past_bar": {
        "primary": "#8A6004",
        "neutral": "#72531D",
        "success": "#62752B",
        "warning": "#8A7541",
        "danger": "#8A4729"
      },
      "area": {
        "primary": "#5D4105",
        "neutral": "#503A12",
        "success": "#484D1A",
        "warning": "#5D4D25",
        "danger": "#5D3418"
      },
      "level_fill": {
        "primary": "#513905",
        "success": "#414115"
      },
      "horizon": {
        "sky": "#8A6004",
        "ground": "#594419",
        "on_sky": "#FFC860",
        "on_ground": "#FFC860",
        "wings": "#FFE08A"
      },
      "near_area": "#66552A",
      "presence_icon": "#080500",
      "shares": [
        "#FFB000",
        "#A6E05A",
        "#FFE08A",
        "#FF7A55",
        "#C9933A",
        "#A06F02",
        "#6F8A35",
        "#A08A4F",
        "#A05232",
        "#825F23"
      ],
      "knob": {
        "fill": "#402F0F",
        "notch": "#FFC860",
        "line": "#5A441A"
      },
      "cell": {
        "off": {
          "fill": "#402F0F",
          "line": "#6B4E12",
          "bar": "#C9933A",
          "rest": "#624819",
          "ink": "#C9933A",
          "ring": "#FFF0C4"
        },
        "on": {
          "primary": {
            "line": "#FFB000",
            "fill": [
              "#8C6209",
              "#976A09",
              "#A37208",
              "#AE7907",
              "#BA8106",
              "#C58905",
              "#D19104",
              "#DC9803",
              "#E8A002",
              "#F3A801",
              "#FFB000"
            ],
            "ink": [
              "#FFE9BF",
              "#FFF9EF",
              "#000000",
              "#1A140A",
              "#1A140A",
              "#332814",
              "#332814",
              "#332814",
              "#4D3C1D",
              "#4D3C1D",
              "#4D3C1D"
            ],
            "rest": [
              "#AE8A3F",
              "#B6944E",
              "#735006",
              "#825B07",
              "#8A6107",
              "#9A6C09",
              "#A27208",
              "#AA7708",
              "#BA820A",
              "#C28809",
              "#CA8E08"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B",
              "#4D483B",
              "#4D483B",
              "#66604F",
              "#66604F"
            ]
          },
          "neutral": {
            "line": "#C9933A",
            "fill": [
              "#765720",
              "#7F5D22",
              "#876325",
              "#8F6927",
              "#976F2A",
              "#9F752D",
              "#A87B2F",
              "#B08132",
              "#B88734",
              "#C08D37",
              "#C9933A"
            ],
            "ink": [
              "#FFD37F",
              "#FFDE9F",
              "#FFE9BF",
              "#FFF4DF",
              "#000000",
              "#1A140A",
              "#1A140A",
              "#1A140A",
              "#332814",
              "#332814",
              "#332814"
            ],
            "rest": [
              "#9F7C3C",
              "#A58347",
              "#AB8B53",
              "#B0925E",
              "#6A4E1E",
              "#785823",
              "#7E5D24",
              "#836126",
              "#916B2B",
              "#966F2D",
              "#9C732F"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B"
            ]
          },
          "success": {
            "line": "#A6E05A",
            "fill": [
              "#68752D",
              "#6E8031",
              "#758B36",
              "#7B953A",
              "#81A03F",
              "#87AA43",
              "#8DB548",
              "#93C04C",
              "#99CA51",
              "#9FD555",
              "#A6E05A"
            ],
            "ink": [
              "#FFF4DF",
              "#000000",
              "#1A140A",
              "#1A140A",
              "#332814",
              "#332814",
              "#332814",
              "#4D3C1D",
              "#4D3C1D",
              "#4D3C1D",
              "#665027"
            ],
            "rest": [
              "#959B62",
              "#4D5A23",
              "#5A6829",
              "#5E6F2C",
              "#6A7C33",
              "#6E8335",
              "#728B39",
              "#7E993E",
              "#83A042",
              "#87A845",
              "#93B54B"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B",
              "#4D483B",
              "#4D483B",
              "#66604F",
              "#66604F",
              "#66604F"
            ]
          },
          "warning": {
            "line": "#FFE08A",
            "fill": [
              "#8C7540",
              "#978047",
              "#A38B4E",
              "#AE9556",
              "#BAA05D",
              "#C5AA65",
              "#D1B56C",
              "#DCC073",
              "#E8CA7B",
              "#F3D582",
              "#FFE08A"
            ],
            "ink": [
              "#000000",
              "#1A140A",
              "#1A140A",
              "#332814",
              "#332814",
              "#4D3C1D",
              "#4D3C1D",
              "#4D3C1D",
              "#665027",
              "#665027",
              "#665027"
            ],
            "rest": [
              "#62522D",
              "#726035",
              "#7A683A",
              "#8A7543",
              "#927C48",
              "#A18950",
              "#AA9155",
              "#B2995A",
              "#C1A662",
              "#C9AE67",
              "#D2B56D"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#4D483B",
              "#4D483B",
              "#4D483B",
              "#66604F",
              "#66604F",
              "#66604F",
              "#807862",
              "#807862"
            ]
          },
          "danger": {
            "line": "#FF7A55",
            "fill": [
              "#8C4D2B",
              "#97512F",
              "#A35633",
              "#AE5A37",
              "#BA5F3B",
              "#C56340",
              "#D16844",
              "#DC6C48",
              "#E8714C",
              "#F37550",
              "#FF7A55"
            ],
            "ink": [
              "#FFD37F",
              "#FFDE9F",
              "#FFEECF",
              "#FFF9EF",
              "#000000",
              "#1A140A",
              "#1A140A",
              "#1A140A",
              "#332814",
              "#332814",
              "#332814"
            ],
            "rest": [
              "#AE7544",
              "#B67B50",
              "#BE8361",
              "#C6896E",
              "#83432A",
              "#924C30",
              "#9B4F33",
              "#A25236",
              "#B25C3C",
              "#BA5E3E",
              "#C26242"
            ],
            "ring": [
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#FFF0C4",
              "#333028",
              "#333028",
              "#4D483B",
              "#4D483B"
            ]
          }
        }
      },
      "keys": {
        "white": "#F1BD5B",
        "black": "#2A200D",
        "line": "#4E3D1C",
        "down": "#B37C00",
        "mark_white": "#805800",
        "mark_black": "#FFB000",
        "ink_white": "#654A1D",
        "ink_down": "#1A1000",
        "gone_white": "#715724",
        "gone_black": "#2A2009"
      },
      "cards": {
        "face": "#F8E1B5",
        "line": "#BBA883",
        "black": "#2A200D",
        "red": "#994A33",
        "back": "#996A00",
        "back_mark": "#BD9744",
        "place": "#6B4E12"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        },
        "neutral": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        },
        "success": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        },
        "warning": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        },
        "danger": {
          "fill": "#FFF0C4",
          "edge": "#FFF0C4",
          "line": "#080500"
        }
      },
      "learning": "#FFE08A",
      "no_further": "#765B26",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#FFB000",
              "ink": "#1A1000"
            },
            "pressed": {
              "fill": "#D69400",
              "ink": "#1A1000"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            },
            "pressed": {
              "fill": "#513D16",
              "ink": "#FFC860"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          },
          "success": {
            "normal": {
              "fill": "#A6E05A",
              "ink": "#101C02"
            },
            "pressed": {
              "fill": "#8BBD4B",
              "ink": "#101C02"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          },
          "warning": {
            "normal": {
              "fill": "#FFE08A",
              "ink": "#1F1600"
            },
            "pressed": {
              "fill": "#D7BC72",
              "ink": "#1F1600"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          },
          "danger": {
            "normal": {
              "fill": "#FF7A55",
              "ink": "#2B0A00"
            },
            "pressed": {
              "fill": "#D96646",
              "ink": "#2B0A00"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#553C05",
              "ink": "#FFB000",
              "line": "#956703"
            },
            "pressed": {
              "fill": "#735005",
              "ink": "#FFB000",
              "line": "#956703"
            },
            "disabled": {
              "fill": "#553C05",
              "ink": "#FFB000",
              "line": "#956703"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#2B1F06",
              "ink": "#FFC860",
              "line": "#6B4E12"
            },
            "pressed": {
              "fill": "#513D16",
              "ink": "#FFC860",
              "line": "#6B4E12"
            },
            "disabled": {
              "fill": "#2B1F06",
              "ink": "#FFC860",
              "line": "#6B4E12"
            }
          },
          "success": {
            "normal": {
              "fill": "#434516",
              "ink": "#A6E05A",
              "line": "#687F30"
            },
            "pressed": {
              "fill": "#546022",
              "ink": "#A6E05A",
              "line": "#687F30"
            },
            "disabled": {
              "fill": "#434516",
              "ink": "#A6E05A",
              "line": "#687F30"
            }
          },
          "warning": {
            "normal": {
              "fill": "#554520",
              "ink": "#FFE08A",
              "line": "#957F48"
            },
            "pressed": {
              "fill": "#736033",
              "ink": "#FFE08A",
              "line": "#957F48"
            },
            "disabled": {
              "fill": "#554520",
              "ink": "#FFE08A",
              "line": "#957F48"
            }
          },
          "danger": {
            "normal": {
              "fill": "#553115",
              "ink": "#FF8766",
              "line": "#954C2D"
            },
            "pressed": {
              "fill": "#734023",
              "ink": "#FF8766",
              "line": "#954C2D"
            },
            "disabled": {
              "fill": "#553115",
              "ink": "#FF8766",
              "line": "#954C2D"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#FFB000",
              "line": "#FFB000"
            },
            "pressed": {
              "fill": "#513905",
              "ink": "#FFB000",
              "line": "#FFB000"
            },
            "disabled": {
              "ink": "#FFB000",
              "line": "#FFB000"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFC860",
              "line": "#6B4E12"
            },
            "pressed": {
              "fill": "#513D16",
              "ink": "#FFC860",
              "line": "#6B4E12"
            },
            "disabled": {
              "ink": "#FFC860",
              "line": "#6B4E12"
            }
          },
          "success": {
            "normal": {
              "ink": "#A6E05A",
              "line": "#A6E05A"
            },
            "pressed": {
              "fill": "#414115",
              "ink": "#A6E05A",
              "line": "#A6E05A"
            },
            "disabled": {
              "ink": "#A6E05A",
              "line": "#A6E05A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFE08A",
              "line": "#FFE08A"
            },
            "pressed": {
              "fill": "#51411D",
              "ink": "#FFE08A",
              "line": "#FFE08A"
            },
            "disabled": {
              "ink": "#FFE08A",
              "line": "#FFE08A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF7A55",
              "line": "#FF7A55"
            },
            "pressed": {
              "fill": "#512F14",
              "ink": "#FF7A55",
              "line": "#FF7A55"
            },
            "disabled": {
              "ink": "#FF7A55",
              "line": "#FF7A55"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#FFB000"
            },
            "pressed": {
              "fill": "#513905",
              "ink": "#FFB000"
            },
            "disabled": {
              "ink": "#FFB000"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFC860"
            },
            "pressed": {
              "fill": "#513D16",
              "ink": "#FFC860"
            },
            "disabled": {
              "ink": "#FFC860"
            }
          },
          "success": {
            "normal": {
              "ink": "#A6E05A"
            },
            "pressed": {
              "fill": "#414115",
              "ink": "#A6E05A"
            },
            "disabled": {
              "ink": "#A6E05A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFE08A"
            },
            "pressed": {
              "fill": "#51411D",
              "ink": "#FFE08A"
            },
            "disabled": {
              "ink": "#FFE08A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF7A55"
            },
            "pressed": {
              "fill": "#512F14",
              "ink": "#FF7A55"
            },
            "disabled": {
              "ink": "#FF7A55"
            }
          }
        }
      }
    }
  },
  "track_empty": "#2B1F06",
  "anywhere": {
    "scrim": {
      "color": "#000000",
      "percent": 65
    },
    "toast": {
      "fill": "#140E02",
      "ink": "#FFC860",
      "line": "#6B4E12",
      "action": "#FFB000",
      "icon": {
        "primary": "#FFB000",
        "neutral": "#C9933A",
        "success": "#A6E05A",
        "warning": "#FFE08A",
        "danger": "#FF7A55"
      }
    },
    "hint": {
      "fill": "#FFC860",
      "ink": "#080500"
    },
    "switch": {
      "on": {
        "fill": "#FFB000",
        "knob": "#1A1000"
      },
      "off": {
        "knob": "#C9933A",
        "line": "#C9933A"
      }
    },
    "position_handle": "#B38C44",
    "skeleton": {
      "from": "#2B1F06",
      "to": "#634818"
    },
    "shade": {
      "color": "fill",
      "percent": 50,
      "width": 14,
      "down": 0
    },
    "focus_glow": {
      "color": "#FFB000",
      "percent": 40,
      "width": 8,
      "line": 2,
      "percent_held": 70,
      "width_held": 14,
      "line_held": 6
    },
    "thumb_shade": null,
    "tab_shine": {
      "percent": 25,
      "height": 5
    }
  }
};
