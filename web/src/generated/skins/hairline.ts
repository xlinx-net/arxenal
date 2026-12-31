// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.
import type { Skin } from "../../core/theme.ts";

export const hairline: Skin = {
  "id": "hairline",
  "name": "Hairline",
  "colors": {
    "background": {
      "color": "#101010",
      "on": "#F7F7F7"
    },
    "surface": {
      "color": "#101010",
      "on": "#F7F7F7"
    },
    "raised": {
      "color": "#282828",
      "on": "#F7F7F7"
    },
    "primary": {
      "color": "#F7F7F7",
      "on": "#101010"
    },
    "success": {
      "color": "#5BD18B",
      "on": "#04170D"
    },
    "warning": {
      "color": "#E9B949",
      "on": "#211700"
    },
    "danger": {
      "color": "#F87171",
      "on": "#2A0405"
    },
    "muted": "#A5A5A5",
    "outline": "#4A4A4A",
    "focus": "#FFFFFF"
  },
  "surface": "hairline",
  "track": "thin",
  "thumb": "bar",
  "states": {
    "focus": "corners",
    "held_fills": false,
    "pressed_mix": 16,
    "disabled_opa": 40
  },
  "control_round": 14,
  "card_radius": 6,
  "stroke": 2,
  "track_width": 4,
  "density": 90,
  "capitals": false,
  "motion": {
    "quick": 80,
    "normal": 110,
    "slow": 140,
    "springy": false
  },
  "one_bit": false,
  "derived": {
    "background": {
      "ground": "#101010",
      "text": "#F7F7F7",
      "muted": "#A5A5A5",
      "tone_text": {
        "primary": "#F7F7F7",
        "neutral": "#A5A5A5",
        "success": "#5BD18B",
        "warning": "#E9B949",
        "danger": "#F87171"
      },
      "tone_mark": {
        "primary": "#F7F7F7",
        "neutral": "#A5A5A5",
        "success": "#5BD18B",
        "warning": "#E9B949",
        "danger": "#F87171"
      },
      "outline": "#6E6E6E",
      "outline_faint": "#4A4A4A",
      "outline_faintest": "#4A4A4A",
      "dividing_line": "#323232",
      "picker_line": "#383838",
      "focus": "#FFFFFF",
      "held_fill": null,
      "row_pressed": "#2B2B2B",
      "lightly_pressed": "#222222",
      "card": {
        "fill": "#101010",
        "ink": "#F7F7F7",
        "line": "#4A4A4A"
      },
      "card_pressed": "#343434",
      "list": {
        "window": {
          "line": "#F7F7F7",
          "text": "#F7F7F7",
          "danger": "#F87171",
          "detail": "#A5A5A5",
          "chosen": "#F7F7F7",
          "icon": {
            "primary": "#F7F7F7",
            "neutral": "#F7F7F7",
            "success": "#5BD18B",
            "warning": "#E9B949",
            "danger": "#F87171"
          }
        },
        "beside": {
          "text": "#F7F7F7",
          "danger": "#F87171",
          "detail": "#A5A5A5",
          "chosen": "#F7F7F7",
          "icon": {
            "primary": "#F7F7F7",
            "neutral": "#A5A5A5",
            "success": "#5BD18B",
            "warning": "#E9B949",
            "danger": "#F87171"
          },
          "farthest": {
            "text": "#9F9F9F",
            "danger": "#9F4C4C",
            "detail": "#6C6C6C",
            "chosen": "#9F9F9F",
            "icon": {
              "primary": "#9F9F9F",
              "neutral": "#6C6C6C",
              "success": "#3E875C",
              "warning": "#967833",
              "danger": "#9F4C4C"
            }
          }
        }
      },
      "wheel": {
        "ink": "#F7F7F7",
        "line": "#4A4A4A",
        "next": "#737373",
        "farthest": "#5A5A5A",
        "fading": [
          "#A5A5A5",
          "#9D9D9D",
          "#969696",
          "#8E8E8E",
          "#878787",
          "#7F7F7F",
          "#787878",
          "#707070",
          "#696969",
          "#616161",
          "#5A5A5A"
        ]
      },
      "alert": {
        "primary": {
          "icon": "#F7F7F7",
          "line": "#F7F7F7",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        },
        "neutral": {
          "icon": "#A5A5A5",
          "line": "#A5A5A5",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        },
        "success": {
          "icon": "#5BD18B",
          "line": "#5BD18B",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        },
        "warning": {
          "icon": "#E9B949",
          "line": "#E9B949",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        },
        "danger": {
          "icon": "#F87171",
          "line": "#F87171",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        }
      },
      "avatar": {
        "primary": {
          "ink": "#F7F7F7",
          "line": "#4A4A4A"
        },
        "neutral": {
          "ink": "#F7F7F7",
          "line": "#4A4A4A"
        },
        "success": {
          "ink": "#5BD18B",
          "line": "#4A4A4A"
        },
        "warning": {
          "ink": "#E9B949",
          "line": "#4A4A4A"
        },
        "danger": {
          "ink": "#F87171",
          "line": "#4A4A4A"
        }
      },
      "art": {
        "ink": "#F7F7F7",
        "line": "#4A4A4A"
      },
      "past_bar": {
        "primary": "#777777",
        "neutral": "#535353",
        "success": "#316647",
        "warning": "#715C29",
        "danger": "#783B3B"
      },
      "area": {
        "primary": "#474747",
        "neutral": "#333333",
        "success": "#223E2D",
        "warning": "#44381D",
        "danger": "#472727"
      },
      "level_fill": {
        "primary": "#393939",
        "success": "#1D3226"
      },
      "horizon": {
        "sky": "#777777",
        "ground": "#424242",
        "on_sky": "#F7F7F7",
        "on_ground": "#F7F7F7",
        "wings": "#E9B949"
      },
      "near_area": "#4C3F1F",
      "presence_icon": "#101010",
      "shares": [
        "#F7F7F7",
        "#5BD18B",
        "#E9B949",
        "#F87171",
        "#A5A5A5",
        "#909090",
        "#3A7B54",
        "#886D30",
        "#904646",
        "#626262"
      ],
      "knob": {
        "fill": "#101010",
        "notch": "#F7F7F7",
        "line": "#4A4A4A"
      },
      "cell": {
        "off": {
          "fill": "#101010",
          "line": "#4A4A4A",
          "bar": "#A5A5A5",
          "rest": "#353535",
          "ink": "#A5A5A5",
          "ring": "#FFFFFF"
        },
        "on": {
          "primary": {
            "line": "#F7F7F7",
            "fill": [
              "#6C6C6C",
              "#7A7A7A",
              "#888888",
              "#959595",
              "#A3A3A3",
              "#B1B1B1",
              "#BFBFBF",
              "#CDCDCD",
              "#DBDBDB",
              "#E9E9E9",
              "#F7F7F7"
            ],
            "ink": [
              "#F7F7F7",
              "#000000",
              "#191919",
              "#191919",
              "#323232",
              "#323232",
              "#4B4B4B",
              "#4B4B4B",
              "#4B4B4B",
              "#636363",
              "#636363"
            ],
            "rest": [
              "#959595",
              "#565656",
              "#676767",
              "#707070",
              "#828282",
              "#8B8B8B",
              "#9D9D9D",
              "#A6A6A6",
              "#B0B0B0",
              "#C1C1C1",
              "#CBCBCB"
            ],
            "ring": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#333333",
              "#4D4D4D",
              "#4D4D4D",
              "#666666",
              "#666666",
              "#666666",
              "#808080",
              "#808080"
            ]
          },
          "neutral": {
            "line": "#A5A5A5",
            "fill": [
              "#4B4B4B",
              "#545454",
              "#5D5D5D",
              "#666666",
              "#6F6F6F",
              "#787878",
              "#818181",
              "#8A8A8A",
              "#939393",
              "#9C9C9C",
              "#A5A5A5"
            ],
            "ink": [
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#000000",
              "#191919",
              "#191919",
              "#191919",
              "#323232",
              "#323232"
            ],
            "rest": [
              "#7E7E7E",
              "#848484",
              "#8B8B8B",
              "#919191",
              "#979797",
              "#545454",
              "#626262",
              "#696969",
              "#6F6F6F",
              "#7D7D7D",
              "#838383"
            ],
            "ring": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#4D4D4D",
              "#4D4D4D"
            ]
          },
          "success": {
            "line": "#5BD18B",
            "fill": [
              "#2E5D41",
              "#326848",
              "#37744F",
              "#3B7F57",
              "#408B5E",
              "#449766",
              "#49A26D",
              "#4DAE74",
              "#52B97C",
              "#56C583",
              "#5BD18B"
            ],
            "ink": [
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F8F8F8",
              "#000000",
              "#191919",
              "#191919",
              "#323232",
              "#323232",
              "#323232",
              "#4B4B4B"
            ],
            "rest": [
              "#6A8B77",
              "#6D927C",
              "#709B81",
              "#73A387",
              "#2D6242",
              "#38724F",
              "#3B7954",
              "#458961",
              "#499166",
              "#4C996B",
              "#57A978"
            ],
            "ring": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D"
            ]
          },
          "warning": {
            "line": "#E9B949",
            "fill": [
              "#665326",
              "#735D2A",
              "#80672D",
              "#8D7231",
              "#9A7C34",
              "#A78637",
              "#B4903B",
              "#C19A3E",
              "#CEA442",
              "#DBAE45",
              "#E9B949"
            ],
            "ink": [
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#000000",
              "#191919",
              "#191919",
              "#191919",
              "#323232",
              "#323232",
              "#323232",
              "#4B4B4B"
            ],
            "rest": [
              "#918464",
              "#9A8B67",
              "#A39269",
              "#635023",
              "#745F2C",
              "#7D662E",
              "#866D31",
              "#977B3B",
              "#A0823E",
              "#A98940",
              "#BA9849"
            ],
            "ring": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#333333",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D",
              "#666666"
            ]
          },
          "danger": {
            "line": "#F87171",
            "fill": [
              "#6C3636",
              "#7A3C3C",
              "#884242",
              "#964848",
              "#A44E4E",
              "#B25353",
              "#C05959",
              "#CE5F5F",
              "#DC6565",
              "#EA6B6B",
              "#F87171"
            ],
            "ink": [
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#000000",
              "#191919",
              "#191919",
              "#191919",
              "#323232"
            ],
            "rest": [
              "#956F6F",
              "#9F7474",
              "#A97878",
              "#B37C7C",
              "#BC8080",
              "#C68484",
              "#873F3F",
              "#984A4A",
              "#A24F4F",
              "#AC5353",
              "#BD5F5F"
            ],
            "ring": [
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
              "#4D4D4D"
            ]
          }
        }
      },
      "keys": {
        "white": "#EAEAEA",
        "black": "#303030",
        "line": "#525252",
        "down": "#959595",
        "mark_white": "#7C7C7C",
        "mark_black": "#F7F7F7",
        "ink_white": "#636363",
        "ink_down": "#101010",
        "gone_white": "#5D5D5D",
        "gone_black": "#1C1C1C"
      },
      "cards": {
        "face": "#F5F5F5",
        "line": "#BABABA",
        "black": "#303030",
        "red": "#AE5050",
        "back": "#7C7C7C",
        "back_mark": "#A9A9A9",
        "place": "#4A4A4A"
      },
      "fader_cap": {
        "primary": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        },
        "neutral": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        },
        "success": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        },
        "warning": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        },
        "danger": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        }
      },
      "learning": "#E9B949",
      "no_further": "#616161",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#F7F7F7",
              "ink": "#101010"
            },
            "pressed": {
              "fill": "#D3D3D3",
              "ink": "#101010"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            },
            "pressed": {
              "fill": "#494949",
              "ink": "#F7F7F7"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          },
          "success": {
            "normal": {
              "fill": "#5BD18B",
              "ink": "#04170D"
            },
            "pressed": {
              "fill": "#4EB477",
              "ink": "#04170D"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          },
          "warning": {
            "normal": {
              "fill": "#E9B949",
              "ink": "#211700"
            },
            "pressed": {
              "fill": "#C9A03E",
              "ink": "#211700"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          },
          "danger": {
            "normal": {
              "fill": "#F87171",
              "ink": "#2A0405"
            },
            "pressed": {
              "fill": "#D86060",
              "ink": "#2A0405"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#343434",
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#343434",
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            }
          },
          "success": {
            "normal": {
              "ink": "#5BD18B",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#1C2E23",
              "ink": "#5BD18B",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#5BD18B",
              "line": "#4A4A4A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#E9B949",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#322B19",
              "ink": "#E9B949",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#E9B949",
              "line": "#4A4A4A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F87171",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#351F1F",
              "ink": "#F87171",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#F87171",
              "line": "#4A4A4A"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#F7F7F7",
              "line": "#F7F7F7"
            },
            "pressed": {
              "fill": "#343434",
              "ink": "#F7F7F7",
              "line": "#F7F7F7"
            },
            "disabled": {
              "ink": "#F7F7F7",
              "line": "#F7F7F7"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#343434",
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            }
          },
          "success": {
            "normal": {
              "ink": "#5BD18B",
              "line": "#5BD18B"
            },
            "pressed": {
              "fill": "#1C2E23",
              "ink": "#5BD18B",
              "line": "#5BD18B"
            },
            "disabled": {
              "ink": "#5BD18B",
              "line": "#5BD18B"
            }
          },
          "warning": {
            "normal": {
              "ink": "#E9B949",
              "line": "#E9B949"
            },
            "pressed": {
              "fill": "#322B19",
              "ink": "#E9B949",
              "line": "#E9B949"
            },
            "disabled": {
              "ink": "#E9B949",
              "line": "#E9B949"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F87171",
              "line": "#F87171"
            },
            "pressed": {
              "fill": "#351F1F",
              "ink": "#F87171",
              "line": "#F87171"
            },
            "disabled": {
              "ink": "#F87171",
              "line": "#F87171"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#F7F7F7"
            },
            "pressed": {
              "fill": "#343434",
              "ink": "#F7F7F7"
            },
            "disabled": {
              "ink": "#F7F7F7"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#F7F7F7"
            },
            "pressed": {
              "fill": "#343434",
              "ink": "#F7F7F7"
            },
            "disabled": {
              "ink": "#F7F7F7"
            }
          },
          "success": {
            "normal": {
              "ink": "#5BD18B"
            },
            "pressed": {
              "fill": "#1C2E23",
              "ink": "#5BD18B"
            },
            "disabled": {
              "ink": "#5BD18B"
            }
          },
          "warning": {
            "normal": {
              "ink": "#E9B949"
            },
            "pressed": {
              "fill": "#322B19",
              "ink": "#E9B949"
            },
            "disabled": {
              "ink": "#E9B949"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F87171"
            },
            "pressed": {
              "fill": "#351F1F",
              "ink": "#F87171"
            },
            "disabled": {
              "ink": "#F87171"
            }
          }
        }
      }
    },
    "surface": {
      "ground": "#101010",
      "text": "#F7F7F7",
      "muted": "#A5A5A5",
      "tone_text": {
        "primary": "#F7F7F7",
        "neutral": "#A5A5A5",
        "success": "#5BD18B",
        "warning": "#E9B949",
        "danger": "#F87171"
      },
      "tone_mark": {
        "primary": "#F7F7F7",
        "neutral": "#A5A5A5",
        "success": "#5BD18B",
        "warning": "#E9B949",
        "danger": "#F87171"
      },
      "outline": "#6E6E6E",
      "outline_faint": "#4A4A4A",
      "outline_faintest": "#4A4A4A",
      "dividing_line": "#323232",
      "picker_line": "#383838",
      "focus": "#FFFFFF",
      "held_fill": null,
      "row_pressed": "#2B2B2B",
      "lightly_pressed": "#222222",
      "card": {
        "fill": "#101010",
        "ink": "#F7F7F7",
        "line": "#4A4A4A"
      },
      "card_pressed": "#343434",
      "list": {
        "window": {
          "line": "#F7F7F7",
          "text": "#F7F7F7",
          "danger": "#F87171",
          "detail": "#A5A5A5",
          "chosen": "#F7F7F7",
          "icon": {
            "primary": "#F7F7F7",
            "neutral": "#F7F7F7",
            "success": "#5BD18B",
            "warning": "#E9B949",
            "danger": "#F87171"
          }
        },
        "beside": {
          "text": "#F7F7F7",
          "danger": "#F87171",
          "detail": "#A5A5A5",
          "chosen": "#F7F7F7",
          "icon": {
            "primary": "#F7F7F7",
            "neutral": "#A5A5A5",
            "success": "#5BD18B",
            "warning": "#E9B949",
            "danger": "#F87171"
          },
          "farthest": {
            "text": "#9F9F9F",
            "danger": "#9F4C4C",
            "detail": "#6C6C6C",
            "chosen": "#9F9F9F",
            "icon": {
              "primary": "#9F9F9F",
              "neutral": "#6C6C6C",
              "success": "#3E875C",
              "warning": "#967833",
              "danger": "#9F4C4C"
            }
          }
        }
      },
      "wheel": {
        "ink": "#F7F7F7",
        "line": "#4A4A4A",
        "next": "#737373",
        "farthest": "#5A5A5A",
        "fading": [
          "#A5A5A5",
          "#9D9D9D",
          "#969696",
          "#8E8E8E",
          "#878787",
          "#7F7F7F",
          "#787878",
          "#707070",
          "#696969",
          "#616161",
          "#5A5A5A"
        ]
      },
      "alert": {
        "primary": {
          "icon": "#F7F7F7",
          "line": "#F7F7F7",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        },
        "neutral": {
          "icon": "#A5A5A5",
          "line": "#A5A5A5",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        },
        "success": {
          "icon": "#5BD18B",
          "line": "#5BD18B",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        },
        "warning": {
          "icon": "#E9B949",
          "line": "#E9B949",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        },
        "danger": {
          "icon": "#F87171",
          "line": "#F87171",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        }
      },
      "avatar": {
        "primary": {
          "ink": "#F7F7F7",
          "line": "#4A4A4A"
        },
        "neutral": {
          "ink": "#F7F7F7",
          "line": "#4A4A4A"
        },
        "success": {
          "ink": "#5BD18B",
          "line": "#4A4A4A"
        },
        "warning": {
          "ink": "#E9B949",
          "line": "#4A4A4A"
        },
        "danger": {
          "ink": "#F87171",
          "line": "#4A4A4A"
        }
      },
      "art": {
        "ink": "#F7F7F7",
        "line": "#4A4A4A"
      },
      "past_bar": {
        "primary": "#777777",
        "neutral": "#535353",
        "success": "#316647",
        "warning": "#715C29",
        "danger": "#783B3B"
      },
      "area": {
        "primary": "#474747",
        "neutral": "#333333",
        "success": "#223E2D",
        "warning": "#44381D",
        "danger": "#472727"
      },
      "level_fill": {
        "primary": "#393939",
        "success": "#1D3226"
      },
      "horizon": {
        "sky": "#777777",
        "ground": "#424242",
        "on_sky": "#F7F7F7",
        "on_ground": "#F7F7F7",
        "wings": "#E9B949"
      },
      "near_area": "#4C3F1F",
      "presence_icon": "#101010",
      "shares": [
        "#F7F7F7",
        "#5BD18B",
        "#E9B949",
        "#F87171",
        "#A5A5A5",
        "#909090",
        "#3A7B54",
        "#886D30",
        "#904646",
        "#626262"
      ],
      "knob": {
        "fill": "#101010",
        "notch": "#F7F7F7",
        "line": "#4A4A4A"
      },
      "cell": {
        "off": {
          "fill": "#101010",
          "line": "#4A4A4A",
          "bar": "#A5A5A5",
          "rest": "#353535",
          "ink": "#A5A5A5",
          "ring": "#FFFFFF"
        },
        "on": {
          "primary": {
            "line": "#F7F7F7",
            "fill": [
              "#6C6C6C",
              "#7A7A7A",
              "#888888",
              "#959595",
              "#A3A3A3",
              "#B1B1B1",
              "#BFBFBF",
              "#CDCDCD",
              "#DBDBDB",
              "#E9E9E9",
              "#F7F7F7"
            ],
            "ink": [
              "#F7F7F7",
              "#000000",
              "#191919",
              "#191919",
              "#323232",
              "#323232",
              "#4B4B4B",
              "#4B4B4B",
              "#4B4B4B",
              "#636363",
              "#636363"
            ],
            "rest": [
              "#959595",
              "#565656",
              "#676767",
              "#707070",
              "#828282",
              "#8B8B8B",
              "#9D9D9D",
              "#A6A6A6",
              "#B0B0B0",
              "#C1C1C1",
              "#CBCBCB"
            ],
            "ring": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#333333",
              "#4D4D4D",
              "#4D4D4D",
              "#666666",
              "#666666",
              "#666666",
              "#808080",
              "#808080"
            ]
          },
          "neutral": {
            "line": "#A5A5A5",
            "fill": [
              "#4B4B4B",
              "#545454",
              "#5D5D5D",
              "#666666",
              "#6F6F6F",
              "#787878",
              "#818181",
              "#8A8A8A",
              "#939393",
              "#9C9C9C",
              "#A5A5A5"
            ],
            "ink": [
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#000000",
              "#191919",
              "#191919",
              "#191919",
              "#323232",
              "#323232"
            ],
            "rest": [
              "#7E7E7E",
              "#848484",
              "#8B8B8B",
              "#919191",
              "#979797",
              "#545454",
              "#626262",
              "#696969",
              "#6F6F6F",
              "#7D7D7D",
              "#838383"
            ],
            "ring": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#4D4D4D",
              "#4D4D4D"
            ]
          },
          "success": {
            "line": "#5BD18B",
            "fill": [
              "#2E5D41",
              "#326848",
              "#37744F",
              "#3B7F57",
              "#408B5E",
              "#449766",
              "#49A26D",
              "#4DAE74",
              "#52B97C",
              "#56C583",
              "#5BD18B"
            ],
            "ink": [
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F8F8F8",
              "#000000",
              "#191919",
              "#191919",
              "#323232",
              "#323232",
              "#323232",
              "#4B4B4B"
            ],
            "rest": [
              "#6A8B77",
              "#6D927C",
              "#709B81",
              "#73A387",
              "#2D6242",
              "#38724F",
              "#3B7954",
              "#458961",
              "#499166",
              "#4C996B",
              "#57A978"
            ],
            "ring": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D"
            ]
          },
          "warning": {
            "line": "#E9B949",
            "fill": [
              "#665326",
              "#735D2A",
              "#80672D",
              "#8D7231",
              "#9A7C34",
              "#A78637",
              "#B4903B",
              "#C19A3E",
              "#CEA442",
              "#DBAE45",
              "#E9B949"
            ],
            "ink": [
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#000000",
              "#191919",
              "#191919",
              "#191919",
              "#323232",
              "#323232",
              "#323232",
              "#4B4B4B"
            ],
            "rest": [
              "#918464",
              "#9A8B67",
              "#A39269",
              "#635023",
              "#745F2C",
              "#7D662E",
              "#866D31",
              "#977B3B",
              "#A0823E",
              "#A98940",
              "#BA9849"
            ],
            "ring": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#333333",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D",
              "#666666"
            ]
          },
          "danger": {
            "line": "#F87171",
            "fill": [
              "#6C3636",
              "#7A3C3C",
              "#884242",
              "#964848",
              "#A44E4E",
              "#B25353",
              "#C05959",
              "#CE5F5F",
              "#DC6565",
              "#EA6B6B",
              "#F87171"
            ],
            "ink": [
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#000000",
              "#191919",
              "#191919",
              "#191919",
              "#323232"
            ],
            "rest": [
              "#956F6F",
              "#9F7474",
              "#A97878",
              "#B37C7C",
              "#BC8080",
              "#C68484",
              "#873F3F",
              "#984A4A",
              "#A24F4F",
              "#AC5353",
              "#BD5F5F"
            ],
            "ring": [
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
              "#4D4D4D"
            ]
          }
        }
      },
      "keys": {
        "white": "#EAEAEA",
        "black": "#303030",
        "line": "#525252",
        "down": "#959595",
        "mark_white": "#7C7C7C",
        "mark_black": "#F7F7F7",
        "ink_white": "#636363",
        "ink_down": "#101010",
        "gone_white": "#5D5D5D",
        "gone_black": "#1C1C1C"
      },
      "cards": {
        "face": "#F5F5F5",
        "line": "#BABABA",
        "black": "#303030",
        "red": "#AE5050",
        "back": "#7C7C7C",
        "back_mark": "#A9A9A9",
        "place": "#4A4A4A"
      },
      "fader_cap": {
        "primary": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        },
        "neutral": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        },
        "success": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        },
        "warning": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        },
        "danger": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        }
      },
      "learning": "#E9B949",
      "no_further": "#616161",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#F7F7F7",
              "ink": "#101010"
            },
            "pressed": {
              "fill": "#D3D3D3",
              "ink": "#101010"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            },
            "pressed": {
              "fill": "#494949",
              "ink": "#F7F7F7"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          },
          "success": {
            "normal": {
              "fill": "#5BD18B",
              "ink": "#04170D"
            },
            "pressed": {
              "fill": "#4EB477",
              "ink": "#04170D"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          },
          "warning": {
            "normal": {
              "fill": "#E9B949",
              "ink": "#211700"
            },
            "pressed": {
              "fill": "#C9A03E",
              "ink": "#211700"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          },
          "danger": {
            "normal": {
              "fill": "#F87171",
              "ink": "#2A0405"
            },
            "pressed": {
              "fill": "#D86060",
              "ink": "#2A0405"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#343434",
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#343434",
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            }
          },
          "success": {
            "normal": {
              "ink": "#5BD18B",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#1C2E23",
              "ink": "#5BD18B",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#5BD18B",
              "line": "#4A4A4A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#E9B949",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#322B19",
              "ink": "#E9B949",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#E9B949",
              "line": "#4A4A4A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F87171",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#351F1F",
              "ink": "#F87171",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#F87171",
              "line": "#4A4A4A"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#F7F7F7",
              "line": "#F7F7F7"
            },
            "pressed": {
              "fill": "#343434",
              "ink": "#F7F7F7",
              "line": "#F7F7F7"
            },
            "disabled": {
              "ink": "#F7F7F7",
              "line": "#F7F7F7"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#343434",
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            }
          },
          "success": {
            "normal": {
              "ink": "#5BD18B",
              "line": "#5BD18B"
            },
            "pressed": {
              "fill": "#1C2E23",
              "ink": "#5BD18B",
              "line": "#5BD18B"
            },
            "disabled": {
              "ink": "#5BD18B",
              "line": "#5BD18B"
            }
          },
          "warning": {
            "normal": {
              "ink": "#E9B949",
              "line": "#E9B949"
            },
            "pressed": {
              "fill": "#322B19",
              "ink": "#E9B949",
              "line": "#E9B949"
            },
            "disabled": {
              "ink": "#E9B949",
              "line": "#E9B949"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F87171",
              "line": "#F87171"
            },
            "pressed": {
              "fill": "#351F1F",
              "ink": "#F87171",
              "line": "#F87171"
            },
            "disabled": {
              "ink": "#F87171",
              "line": "#F87171"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#F7F7F7"
            },
            "pressed": {
              "fill": "#343434",
              "ink": "#F7F7F7"
            },
            "disabled": {
              "ink": "#F7F7F7"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#F7F7F7"
            },
            "pressed": {
              "fill": "#343434",
              "ink": "#F7F7F7"
            },
            "disabled": {
              "ink": "#F7F7F7"
            }
          },
          "success": {
            "normal": {
              "ink": "#5BD18B"
            },
            "pressed": {
              "fill": "#1C2E23",
              "ink": "#5BD18B"
            },
            "disabled": {
              "ink": "#5BD18B"
            }
          },
          "warning": {
            "normal": {
              "ink": "#E9B949"
            },
            "pressed": {
              "fill": "#322B19",
              "ink": "#E9B949"
            },
            "disabled": {
              "ink": "#E9B949"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F87171"
            },
            "pressed": {
              "fill": "#351F1F",
              "ink": "#F87171"
            },
            "disabled": {
              "ink": "#F87171"
            }
          }
        }
      }
    },
    "raised": {
      "ground": "#282828",
      "text": "#F7F7F7",
      "muted": "#A5A5A5",
      "tone_text": {
        "primary": "#F7F7F7",
        "neutral": "#A5A5A5",
        "success": "#5BD18B",
        "warning": "#E9B949",
        "danger": "#F87171"
      },
      "tone_mark": {
        "primary": "#F7F7F7",
        "neutral": "#A5A5A5",
        "success": "#5BD18B",
        "warning": "#E9B949",
        "danger": "#F87171"
      },
      "outline": "#808080",
      "outline_faint": "#5C5C5C",
      "outline_faintest": "#4A4A4A",
      "dividing_line": "#3C3C3C",
      "picker_line": "#3F3F3F",
      "focus": "#FFFFFF",
      "held_fill": null,
      "row_pressed": "#404040",
      "lightly_pressed": "#383838",
      "card": {
        "fill": "#101010",
        "ink": "#F7F7F7",
        "line": "#4A4A4A"
      },
      "card_pressed": "#343434",
      "list": {
        "window": {
          "line": "#F7F7F7",
          "text": "#F7F7F7",
          "danger": "#F87171",
          "detail": "#A5A5A5",
          "chosen": "#F7F7F7",
          "icon": {
            "primary": "#F7F7F7",
            "neutral": "#F7F7F7",
            "success": "#5BD18B",
            "warning": "#E9B949",
            "danger": "#F87171"
          }
        },
        "beside": {
          "text": "#F7F7F7",
          "danger": "#F87171",
          "detail": "#A5A5A5",
          "chosen": "#F7F7F7",
          "icon": {
            "primary": "#F7F7F7",
            "neutral": "#A5A5A5",
            "success": "#5BD18B",
            "warning": "#E9B949",
            "danger": "#F87171"
          },
          "farthest": {
            "text": "#A8A8A8",
            "danger": "#A85555",
            "detail": "#757575",
            "chosen": "#A8A8A8",
            "icon": {
              "primary": "#A8A8A8",
              "neutral": "#757575",
              "success": "#479065",
              "warning": "#9F813C",
              "danger": "#A85555"
            }
          }
        }
      },
      "wheel": {
        "ink": "#F7F7F7",
        "line": "#4A4A4A",
        "next": "#7B7B7B",
        "farthest": "#666666",
        "fading": [
          "#A5A5A5",
          "#9E9E9E",
          "#989898",
          "#929292",
          "#8C8C8C",
          "#858585",
          "#7F7F7F",
          "#797979",
          "#737373",
          "#6C6C6C",
          "#666666"
        ]
      },
      "alert": {
        "primary": {
          "icon": "#F7F7F7",
          "line": "#F7F7F7",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        },
        "neutral": {
          "icon": "#A5A5A5",
          "line": "#A5A5A5",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        },
        "success": {
          "icon": "#5BD18B",
          "line": "#5BD18B",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        },
        "warning": {
          "icon": "#E9B949",
          "line": "#E9B949",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        },
        "danger": {
          "icon": "#F87171",
          "line": "#F87171",
          "title": "#F7F7F7",
          "text": "#A5A5A5",
          "close": "#A5A5A5"
        }
      },
      "avatar": {
        "primary": {
          "ink": "#F7F7F7",
          "line": "#4A4A4A"
        },
        "neutral": {
          "ink": "#F7F7F7",
          "line": "#4A4A4A"
        },
        "success": {
          "ink": "#5BD18B",
          "line": "#4A4A4A"
        },
        "warning": {
          "ink": "#E9B949",
          "line": "#4A4A4A"
        },
        "danger": {
          "ink": "#F87171",
          "line": "#4A4A4A"
        }
      },
      "art": {
        "ink": "#F7F7F7",
        "line": "#4A4A4A"
      },
      "past_bar": {
        "primary": "#858585",
        "neutral": "#606060",
        "success": "#3E7454",
        "warning": "#7E6936",
        "danger": "#854848"
      },
      "area": {
        "primary": "#595959",
        "neutral": "#464646",
        "success": "#34503F",
        "warning": "#564A2F",
        "danger": "#593939"
      },
      "level_fill": {
        "primary": "#4D4D4D",
        "success": "#314639"
      },
      "horizon": {
        "sky": "#858585",
        "ground": "#555555",
        "on_sky": "#F7F7F7",
        "on_ground": "#F7F7F7",
        "wings": "#E9B949"
      },
      "near_area": "#5E5031",
      "presence_icon": "#101010",
      "shares": [
        "#F7F7F7",
        "#5BD18B",
        "#E9B949",
        "#F87171",
        "#A5A5A5",
        "#9A9A9A",
        "#45855F",
        "#93783B",
        "#9B5151",
        "#6D6D6D"
      ],
      "knob": {
        "fill": "#282828",
        "notch": "#F7F7F7",
        "line": "#5C5C5C"
      },
      "cell": {
        "off": {
          "fill": "#282828",
          "line": "#4A4A4A",
          "bar": "#A5A5A5",
          "rest": "#474747",
          "ink": "#A5A5A5",
          "ring": "#FFFFFF"
        },
        "on": {
          "primary": {
            "line": "#F7F7F7",
            "fill": [
              "#7A7A7A",
              "#878787",
              "#939393",
              "#A0A0A0",
              "#ACACAC",
              "#B8B8B8",
              "#C5C5C5",
              "#D1D1D1",
              "#DEDEDE",
              "#EAEAEA",
              "#F7F7F7"
            ],
            "ink": [
              "#000000",
              "#191919",
              "#191919",
              "#323232",
              "#323232",
              "#323232",
              "#4B4B4B",
              "#4B4B4B",
              "#4B4B4B",
              "#636363",
              "#636363"
            ],
            "rest": [
              "#565656",
              "#666666",
              "#6F6F6F",
              "#7F7F7F",
              "#888888",
              "#909090",
              "#A1A1A1",
              "#A9A9A9",
              "#B2B2B2",
              "#C2C2C2",
              "#CBCBCB"
            ],
            "ring": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D",
              "#666666",
              "#666666",
              "#666666",
              "#808080",
              "#808080"
            ]
          },
          "neutral": {
            "line": "#A5A5A5",
            "fill": [
              "#5A5A5A",
              "#616161",
              "#696969",
              "#707070",
              "#787878",
              "#7F7F7F",
              "#878787",
              "#8E8E8E",
              "#969696",
              "#9D9D9D",
              "#A5A5A5"
            ],
            "ink": [
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#000000",
              "#191919",
              "#191919",
              "#191919",
              "#191919",
              "#323232",
              "#323232"
            ],
            "rest": [
              "#898989",
              "#8E8E8E",
              "#939393",
              "#989898",
              "#545454",
              "#616161",
              "#666666",
              "#6B6B6B",
              "#717171",
              "#7D7D7D",
              "#838383"
            ],
            "ring": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#333333",
              "#4D4D4D",
              "#4D4D4D"
            ]
          },
          "success": {
            "line": "#5BD18B",
            "fill": [
              "#3C6B4F",
              "#3F7555",
              "#427F5B",
              "#458A61",
              "#489467",
              "#4B9E6D",
              "#4EA873",
              "#51B279",
              "#54BC7F",
              "#57C685",
              "#5BD18B"
            ],
            "ink": [
              "#F7F7F7",
              "#F7F7F7",
              "#FAFAFA",
              "#000000",
              "#191919",
              "#191919",
              "#191919",
              "#323232",
              "#323232",
              "#323232",
              "#4B4B4B"
            ],
            "rest": [
              "#749581",
              "#769C85",
              "#79A38A",
              "#316144",
              "#3A7050",
              "#3C7754",
              "#3F7E58",
              "#488C64",
              "#4A9368",
              "#4C9A6D",
              "#57A978"
            ],
            "ring": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#333333",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D"
            ]
          },
          "warning": {
            "line": "#E9B949",
            "fill": [
              "#756235",
              "#806A37",
              "#8C7339",
              "#977C3B",
              "#A3843D",
              "#AF8D3F",
              "#BA9641",
              "#C69E43",
              "#D1A745",
              "#DDB047",
              "#E9B949"
            ],
            "ink": [
              "#F7F7F7",
              "#F7F7F7",
              "#000000",
              "#191919",
              "#191919",
              "#191919",
              "#323232",
              "#323232",
              "#323232",
              "#323232",
              "#4B4B4B"
            ],
            "rest": [
              "#9C8E6F",
              "#A39470",
              "#625128",
              "#725F31",
              "#7A6433",
              "#826B34",
              "#92783D",
              "#9A7E3E",
              "#A28440",
              "#AA8B41",
              "#BA9849"
            ],
            "ring": [
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D",
              "#666666"
            ]
          },
          "danger": {
            "line": "#F87171",
            "fill": [
              "#7B4545",
              "#874949",
              "#944D4D",
              "#A05252",
              "#AD5656",
              "#B95B5B",
              "#C65F5F",
              "#D26363",
              "#DF6868",
              "#EB6C6C",
              "#F87171"
            ],
            "ink": [
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#F7F7F7",
              "#000000",
              "#000000",
              "#191919",
              "#191919",
              "#191919",
              "#323232"
            ],
            "rest": [
              "#A07A7A",
              "#A87D7D",
              "#B18080",
              "#BA8383",
              "#C38686",
              "#824040",
              "#8B4343",
              "#9B4D4D",
              "#A45151",
              "#AC5454",
              "#BD5F5F"
            ],
            "ring": [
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
              "#4D4D4D"
            ]
          }
        }
      },
      "keys": {
        "white": "#EAEAEA",
        "black": "#303030",
        "line": "#525252",
        "down": "#959595",
        "mark_white": "#7C7C7C",
        "mark_black": "#F7F7F7",
        "ink_white": "#636363",
        "ink_down": "#101010",
        "gone_white": "#6C6C6C",
        "gone_black": "#2B2B2B"
      },
      "cards": {
        "face": "#F5F5F5",
        "line": "#BABABA",
        "black": "#303030",
        "red": "#AE5050",
        "back": "#7C7C7C",
        "back_mark": "#A9A9A9",
        "place": "#5C5C5C"
      },
      "fader_cap": {
        "primary": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        },
        "neutral": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        },
        "success": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        },
        "warning": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        },
        "danger": {
          "fill": "#F7F7F7",
          "edge": "#F7F7F7",
          "line": "#101010"
        }
      },
      "learning": "#E9B949",
      "no_further": "#717171",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#F7F7F7",
              "ink": "#101010"
            },
            "pressed": {
              "fill": "#D3D3D3",
              "ink": "#101010"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            },
            "pressed": {
              "fill": "#494949",
              "ink": "#F7F7F7"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          },
          "success": {
            "normal": {
              "fill": "#5BD18B",
              "ink": "#04170D"
            },
            "pressed": {
              "fill": "#4EB477",
              "ink": "#04170D"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          },
          "warning": {
            "normal": {
              "fill": "#E9B949",
              "ink": "#211700"
            },
            "pressed": {
              "fill": "#C9A03E",
              "ink": "#211700"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          },
          "danger": {
            "normal": {
              "fill": "#F87171",
              "ink": "#2A0405"
            },
            "pressed": {
              "fill": "#D86060",
              "ink": "#2A0405"
            },
            "disabled": {
              "fill": "#282828",
              "ink": "#F7F7F7"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#494949",
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#494949",
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            }
          },
          "success": {
            "normal": {
              "ink": "#5BD18B",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#304337",
              "ink": "#5BD18B",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#5BD18B",
              "line": "#4A4A4A"
            }
          },
          "warning": {
            "normal": {
              "ink": "#E9B949",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#463F2D",
              "ink": "#E9B949",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#E9B949",
              "line": "#4A4A4A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F87171",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#493333",
              "ink": "#F87171",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#F87171",
              "line": "#4A4A4A"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#F7F7F7",
              "line": "#F7F7F7"
            },
            "pressed": {
              "fill": "#494949",
              "ink": "#F7F7F7",
              "line": "#F7F7F7"
            },
            "disabled": {
              "ink": "#F7F7F7",
              "line": "#F7F7F7"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "pressed": {
              "fill": "#494949",
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            },
            "disabled": {
              "ink": "#F7F7F7",
              "line": "#4A4A4A"
            }
          },
          "success": {
            "normal": {
              "ink": "#5BD18B",
              "line": "#5BD18B"
            },
            "pressed": {
              "fill": "#304337",
              "ink": "#5BD18B",
              "line": "#5BD18B"
            },
            "disabled": {
              "ink": "#5BD18B",
              "line": "#5BD18B"
            }
          },
          "warning": {
            "normal": {
              "ink": "#E9B949",
              "line": "#E9B949"
            },
            "pressed": {
              "fill": "#463F2D",
              "ink": "#E9B949",
              "line": "#E9B949"
            },
            "disabled": {
              "ink": "#E9B949",
              "line": "#E9B949"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F87171",
              "line": "#F87171"
            },
            "pressed": {
              "fill": "#493333",
              "ink": "#F87171",
              "line": "#F87171"
            },
            "disabled": {
              "ink": "#F87171",
              "line": "#F87171"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#F7F7F7"
            },
            "pressed": {
              "fill": "#494949",
              "ink": "#F7F7F7"
            },
            "disabled": {
              "ink": "#F7F7F7"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#F7F7F7"
            },
            "pressed": {
              "fill": "#494949",
              "ink": "#F7F7F7"
            },
            "disabled": {
              "ink": "#F7F7F7"
            }
          },
          "success": {
            "normal": {
              "ink": "#5BD18B"
            },
            "pressed": {
              "fill": "#304337",
              "ink": "#5BD18B"
            },
            "disabled": {
              "ink": "#5BD18B"
            }
          },
          "warning": {
            "normal": {
              "ink": "#E9B949"
            },
            "pressed": {
              "fill": "#463F2D",
              "ink": "#E9B949"
            },
            "disabled": {
              "ink": "#E9B949"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F87171"
            },
            "pressed": {
              "fill": "#493333",
              "ink": "#F87171"
            },
            "disabled": {
              "ink": "#F87171"
            }
          }
        }
      }
    }
  },
  "track_empty": "#4A4A4A",
  "anywhere": {
    "scrim": {
      "color": "#000000",
      "percent": 65
    },
    "toast": {
      "fill": "#101010",
      "ink": "#F7F7F7",
      "line": "#4A4A4A",
      "action": "#F7F7F7",
      "icon": {
        "primary": "#F7F7F7",
        "neutral": "#A5A5A5",
        "success": "#5BD18B",
        "warning": "#E9B949",
        "danger": "#F87171"
      }
    },
    "hint": {
      "fill": "#F7F7F7",
      "ink": "#101010"
    },
    "switch": {
      "on": {
        "fill": "#F7F7F7",
        "knob": "#101010"
      },
      "off": {
        "knob": "#A5A5A5",
        "line": "#A5A5A5"
      }
    },
    "position_handle": "#C6C6C6",
    "skeleton": {
      "from": "#282828",
      "to": "#555555"
    },
    "shade": null,
    "focus_glow": null,
    "thumb_shade": null,
    "tab_shine": null
  }
};
