// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.
import type { Skin } from "../../core/theme.ts";

export const paper: Skin = {
  "id": "paper",
  "name": "Paper",
  "colors": {
    "background": {
      "color": "#EFEBDE",
      "on": "#24211C"
    },
    "surface": {
      "color": "#FFFDF8",
      "on": "#24211C"
    },
    "raised": {
      "color": "#DED7C6",
      "on": "#24211C"
    },
    "primary": {
      "color": "#1F5D50",
      "on": "#FFFFFF"
    },
    "success": {
      "color": "#2B7548",
      "on": "#FFFFFF"
    },
    "warning": {
      "color": "#8F5300",
      "on": "#FFFFFF"
    },
    "danger": {
      "color": "#B0362B",
      "on": "#FFFFFF"
    },
    "muted": "#5A5548",
    "outline": "#C6BEAD",
    "focus": "#C8552D"
  },
  "surface": "paper",
  "track": "solid",
  "thumb": "ring",
  "states": {
    "focus": "ring",
    "held_fills": true,
    "pressed_mix": 10,
    "disabled_opa": 45
  },
  "control_round": 36,
  "card_radius": 18,
  "stroke": 2,
  "track_width": 8,
  "density": 96,
  "capitals": false,
  "motion": {
    "quick": 140,
    "normal": 220,
    "slow": 260,
    "springy": false
  },
  "one_bit": false,
  "derived": {
    "background": {
      "ground": "#EFEBDE",
      "text": "#24211C",
      "muted": "#5A5548",
      "tone_text": {
        "primary": "#1F5D50",
        "neutral": "#5A5548",
        "success": "#2B7548",
        "warning": "#8F5300",
        "danger": "#B0362B"
      },
      "tone_mark": {
        "primary": "#1F5D50",
        "neutral": "#5A5548",
        "success": "#2B7548",
        "warning": "#8F5300",
        "danger": "#B0362B"
      },
      "outline": "#8B857A",
      "outline_faint": "#9F988B",
      "outline_faintest": "#C6BEAD",
      "dividing_line": "#D7D0C1",
      "picker_line": "#D3CCBC",
      "focus": "#C8552D",
      "held_fill": "#E9D3C2",
      "row_pressed": "#DDD9CD",
      "lightly_pressed": "#DFDBCF",
      "card": {
        "fill": "#FFFDF8",
        "ink": "#24211C",
        "line": "#C6BEAD"
      },
      "card_pressed": "#EAE7E2",
      "list": {
        "window": {
          "fill": "#C6CFC2",
          "text": "#24211C",
          "danger": "#8D2C23",
          "detail": "#5A5548",
          "chosen": "#1F5D50",
          "icon": {
            "primary": "#1F5D50",
            "neutral": "#1F5D50",
            "success": "#2B7548",
            "warning": "#8F5300",
            "danger": "#B0362B"
          }
        },
        "beside": {
          "text": "#24211C",
          "danger": "#B0362B",
          "detail": "#5A5548",
          "chosen": "#1F5D50",
          "icon": {
            "primary": "#1F5D50",
            "neutral": "#5A5548",
            "success": "#2B7548",
            "warning": "#8F5300",
            "danger": "#B0362B"
          },
          "farthest": {
            "text": "#726E66",
            "danger": "#C87B70",
            "detail": "#938E81",
            "chosen": "#6F9386",
            "icon": {
              "primary": "#6F9386",
              "neutral": "#938E81",
              "success": "#76A281",
              "warning": "#B48D55",
              "danger": "#C87B70"
            }
          }
        }
      },
      "wheel": {
        "ink": "#24211C",
        "line": "#C6BEAD",
        "next": "#8C877A",
        "farthest": "#A5A093",
        "fading": [
          "#5A5548",
          "#625D50",
          "#696457",
          "#716C5F",
          "#787366",
          "#807B6E",
          "#878275",
          "#8F8A7D",
          "#969184",
          "#9E998C",
          "#A5A093"
        ]
      },
      "alert": {
        "primary": {
          "fill": "#D2D8CB",
          "icon": "#1F5D50",
          "title": "#24211C",
          "text": "#3E3C36",
          "close": "#5A5548"
        },
        "neutral": {
          "fill": "#DBD6C9",
          "icon": "#5A5548",
          "title": "#24211C",
          "text": "#3F3C35",
          "close": "#5A5548"
        },
        "success": {
          "fill": "#D4DBC9",
          "icon": "#2B7548",
          "title": "#24211C",
          "text": "#3E3C35",
          "close": "#5A5548"
        },
        "warning": {
          "fill": "#E2D6BF",
          "icon": "#8F5300",
          "title": "#24211C",
          "text": "#403C34",
          "close": "#5A5548"
        },
        "danger": {
          "fill": "#E7D2C5",
          "icon": "#B0362B",
          "title": "#24211C",
          "text": "#413B35",
          "close": "#5A5548"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#BEC9BC",
          "ink": "#1C5448"
        },
        "neutral": {
          "fill": "#DED7C6",
          "ink": "#24211C"
        },
        "success": {
          "fill": "#C0CFBA",
          "ink": "#235E3A"
        },
        "warning": {
          "fill": "#D8C7A9",
          "ink": "#734300"
        },
        "danger": {
          "fill": "#E0C0B4",
          "ink": "#8D2C23"
        }
      },
      "art": {
        "fill": "#BEC9BC",
        "ink": "#1F5D50"
      },
      "past_bar": {
        "primary": "#92AC9F",
        "neutral": "#ACA89B",
        "success": "#97B69B",
        "warning": "#C4A77B",
        "danger": "#D39A8E"
      },
      "area": {
        "primary": "#BEC9BC",
        "neutral": "#CCC7BA",
        "success": "#C0CFBA",
        "warning": "#D8C7A9",
        "danger": "#E0C0B4"
      },
      "level_fill": {
        "primary": "#CAD2C5",
        "success": "#CCD6C3"
      },
      "horizon": {
        "sky": "#92AC9F",
        "ground": "#C3BFB4",
        "on_sky": "#24211C",
        "on_ground": "#24211C",
        "wings": "#8F5300"
      },
      "near_area": "#D5C1A0",
      "presence_icon": "#EFEBDE",
      "shares": [
        "#1F5D50",
        "#2B7548",
        "#8F5300",
        "#B0362B",
        "#5A5548",
        "#7C9C8F",
        "#83AA8B",
        "#BA9763",
        "#CC877B",
        "#9D988B"
      ],
      "knob": {
        "fill": "#DED7C6",
        "notch": "#24211C",
        "line": "#C4BEAF"
      },
      "cell": {
        "off": {
          "fill": "#DED7C6",
          "line": "#C6BEAD",
          "bar": "#5A5548",
          "rest": "#BDB7A7",
          "ink": "#5A5548",
          "ring": "#C8552D"
        },
        "on": {
          "primary": {
            "line": "#1F5D50",
            "fill": [
              "#92A797",
              "#879F90",
              "#7B9889",
              "#709182",
              "#64897B",
              "#598274",
              "#4D7B6D",
              "#427366",
              "#366C5F",
              "#2B6558",
              "#1F5D50"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#1D1B17",
              "#12110E",
              "#FFFFFF",
              "#FFFFFF",
              "#E9E8E8",
              "#E9E8E8",
              "#D3D2D1"
            ],
            "rest": [
              "#717F73",
              "#6A7A6E",
              "#617569",
              "#5A7064",
              "#4F685D",
              "#446156",
              "#82A298",
              "#7A9D93",
              "#6B9188",
              "#648C83",
              "#558076"
            ],
            "ring": [
              "#78331B",
              "#78331B",
              "#642B17",
              "#642B17",
              "#502212",
              "#502212",
              "#EECCC0",
              "#E9BBAB",
              "#E3AA96",
              "#E3AA96",
              "#DE9981"
            ]
          },
          "neutral": {
            "line": "#5A5548",
            "fill": [
              "#AAA394",
              "#A29C8D",
              "#9A9485",
              "#928C7D",
              "#8A8476",
              "#827C6E",
              "#7A7567",
              "#726D5F",
              "#6A6558",
              "#625D50",
              "#5A5548"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#211E1A",
              "#161411",
              "#080706",
              "#FFFFFF",
              "#E9E8E8",
              "#E9E8E8",
              "#D3D2D1"
            ],
            "rest": [
              "#827C70",
              "#7D786C",
              "#777266",
              "#716C60",
              "#6B665B",
              "#625D53",
              "#58544A",
              "#9C988F",
              "#908C83",
              "#8A867D",
              "#7E7A71"
            ],
            "ring": [
              "#8C3C20",
              "#78331B",
              "#78331B",
              "#642B17",
              "#642B17",
              "#502212",
              "#3C1A0E",
              "#EECCC0",
              "#E9BBAB",
              "#E3AA96",
              "#DE9981"
            ]
          },
          "success": {
            "line": "#2B7548",
            "fill": [
              "#97B094",
              "#8CAA8D",
              "#81A585",
              "#779F7D",
              "#6C9976",
              "#61936E",
              "#568D67",
              "#4C875F",
              "#418158",
              "#367B50",
              "#2B7548"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#1D1B17",
              "#12110E",
              "#FFFFFF",
              "#FFFFFF",
              "#E9E8E8"
            ],
            "rest": [
              "#758670",
              "#6D816C",
              "#667E66",
              "#5F7A60",
              "#57755B",
              "#4F7156",
              "#456B4F",
              "#3B6447",
              "#7AA68A",
              "#72A284",
              "#649778"
            ],
            "ring": [
              "#8C3C20",
              "#78331B",
              "#78331B",
              "#78331B",
              "#642B17",
              "#642B17",
              "#502212",
              "#502212",
              "#EECCC0",
              "#EECCC0",
              "#E9BBAB"
            ]
          },
          "warning": {
            "line": "#8F5300",
            "fill": [
              "#BFA377",
              "#BA9B6B",
              "#B59360",
              "#B18B54",
              "#AC8348",
              "#A77B3C",
              "#A27330",
              "#9E6B24",
              "#996318",
              "#945B0C",
              "#8F5300"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#211E1A",
              "#161411",
              "#080706",
              "#FFFFFF",
              "#E9E8E8",
              "#E9E8E8"
            ],
            "rest": [
              "#917C5C",
              "#8D7754",
              "#8A714C",
              "#876C44",
              "#84663B",
              "#7F6032",
              "#785727",
              "#714D1B",
              "#B7915D",
              "#AD854E",
              "#AA7F45"
            ],
            "ring": [
              "#8C3C20",
              "#78331B",
              "#78331B",
              "#642B17",
              "#642B17",
              "#502212",
              "#502212",
              "#3C1A0E",
              "#EECCC0",
              "#E9BBAB",
              "#E3AA96"
            ]
          },
          "danger": {
            "line": "#B0362B",
            "fill": [
              "#CC9788",
              "#C98D7F",
              "#C78476",
              "#C47A6D",
              "#C17063",
              "#BE675A",
              "#BC5D51",
              "#B95347",
              "#B64A3E",
              "#B34035",
              "#B0362B"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#1A1814",
              "#0F0E0C",
              "#FFFFFF",
              "#FFFFFF",
              "#E9E8E8",
              "#E9E8E8"
            ],
            "rest": [
              "#9A7468",
              "#986D62",
              "#97675B",
              "#946055",
              "#92594E",
              "#8D5045",
              "#89463D",
              "#CE867E",
              "#CB8077",
              "#C3726A",
              "#C16B63"
            ],
            "ring": [
              "#8C3C20",
              "#78331B",
              "#78331B",
              "#642B17",
              "#642B17",
              "#502212",
              "#502212",
              "#EECCC0",
              "#E9BBAB",
              "#E9BBAB",
              "#E3AA96"
            ]
          }
        }
      },
      "keys": {
        "white": "#E3DFD3",
        "black": "#403D37",
        "line": "#5E5A53",
        "down": "#1F5D50",
        "mark_white": "#1F5D50",
        "mark_black": "#789D96",
        "ink_white": "#5A5548",
        "ink_down": "#FFFFFF",
        "gone_white": "#EAE6DA",
        "gone_black": "#B1AEA3"
      },
      "cards": {
        "face": "#F2F0EB",
        "line": "#9F988B",
        "black": "#403D37",
        "red": "#B0362B",
        "back": "#1F5D50",
        "back_mark": "#6F948A",
        "place": "#9F988B"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFFDF8",
          "edge": "#1F5D50",
          "line": "#1F5D50"
        },
        "neutral": {
          "fill": "#FFFDF8",
          "edge": "#868177",
          "line": "#DED7C6"
        },
        "success": {
          "fill": "#FFFDF8",
          "edge": "#2B7548",
          "line": "#2B7548"
        },
        "warning": {
          "fill": "#FFFDF8",
          "edge": "#8F5300",
          "line": "#8F5300"
        },
        "danger": {
          "fill": "#FFFDF8",
          "edge": "#B0362B",
          "line": "#B0362B"
        }
      },
      "learning": "#8F5300",
      "no_further": "#9C978A",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#1F5D50",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#356D61",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            },
            "pressed": {
              "fill": "#CCC5B5",
              "ink": "#24211C"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "success": {
            "normal": {
              "fill": "#2B7548",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#40825A",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "warning": {
            "normal": {
              "fill": "#8F5300",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#9A6419",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "danger": {
            "normal": {
              "fill": "#B0362B",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#B74A40",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#C6CFC2",
              "ink": "#1F5D50"
            },
            "pressed": {
              "fill": "#B6C4B7",
              "ink": "#1F5D50"
            },
            "disabled": {
              "fill": "#C6CFC2",
              "ink": "#1F5D50"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            },
            "pressed": {
              "fill": "#CCC5B5",
              "ink": "#24211C"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "success": {
            "normal": {
              "fill": "#C8D4C0",
              "ink": "#235E3A"
            },
            "pressed": {
              "fill": "#B8C9B3",
              "ink": "#235E3A"
            },
            "disabled": {
              "fill": "#C8D4C0",
              "ink": "#235E3A"
            }
          },
          "warning": {
            "normal": {
              "fill": "#DCCDB2",
              "ink": "#814B00"
            },
            "pressed": {
              "fill": "#D3C0A1",
              "ink": "#814B00"
            },
            "disabled": {
              "fill": "#DCCDB2",
              "ink": "#814B00"
            }
          },
          "danger": {
            "normal": {
              "fill": "#E3C7BB",
              "ink": "#8D2C23"
            },
            "pressed": {
              "fill": "#DBB8AC",
              "ink": "#8D2C23"
            },
            "disabled": {
              "fill": "#E3C7BB",
              "ink": "#8D2C23"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#1F5D50",
              "line": "#1F5D50"
            },
            "pressed": {
              "fill": "#DBDDD0",
              "ink": "#1F5D50",
              "line": "#1F5D50"
            },
            "disabled": {
              "ink": "#1F5D50",
              "line": "#1F5D50"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#24211C",
              "line": "#C6BEAD"
            },
            "pressed": {
              "fill": "#DBD7CB",
              "ink": "#24211C",
              "line": "#C6BEAD"
            },
            "disabled": {
              "ink": "#24211C",
              "line": "#C6BEAD"
            }
          },
          "success": {
            "normal": {
              "ink": "#2B7548",
              "line": "#2B7548"
            },
            "pressed": {
              "fill": "#DCE0CF",
              "ink": "#2B7548",
              "line": "#2B7548"
            },
            "disabled": {
              "ink": "#2B7548",
              "line": "#2B7548"
            }
          },
          "warning": {
            "normal": {
              "ink": "#8F5300",
              "line": "#8F5300"
            },
            "pressed": {
              "fill": "#E6DCC8",
              "ink": "#8F5300",
              "line": "#8F5300"
            },
            "disabled": {
              "ink": "#8F5300",
              "line": "#8F5300"
            }
          },
          "danger": {
            "normal": {
              "ink": "#B0362B",
              "line": "#B0362B"
            },
            "pressed": {
              "fill": "#E9D9CD",
              "ink": "#B0362B",
              "line": "#B0362B"
            },
            "disabled": {
              "ink": "#B0362B",
              "line": "#B0362B"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#1F5D50"
            },
            "pressed": {
              "fill": "#DBDDD0",
              "ink": "#1F5D50"
            },
            "disabled": {
              "ink": "#1F5D50"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#24211C"
            },
            "pressed": {
              "fill": "#DBD7CB",
              "ink": "#24211C"
            },
            "disabled": {
              "ink": "#24211C"
            }
          },
          "success": {
            "normal": {
              "ink": "#2B7548"
            },
            "pressed": {
              "fill": "#DCE0CF",
              "ink": "#2B7548"
            },
            "disabled": {
              "ink": "#2B7548"
            }
          },
          "warning": {
            "normal": {
              "ink": "#8F5300"
            },
            "pressed": {
              "fill": "#E6DCC8",
              "ink": "#8F5300"
            },
            "disabled": {
              "ink": "#8F5300"
            }
          },
          "danger": {
            "normal": {
              "ink": "#B0362B"
            },
            "pressed": {
              "fill": "#E9D9CD",
              "ink": "#B0362B"
            },
            "disabled": {
              "ink": "#B0362B"
            }
          }
        }
      }
    },
    "surface": {
      "ground": "#FFFDF8",
      "text": "#24211C",
      "muted": "#5A5548",
      "tone_text": {
        "primary": "#1F5D50",
        "neutral": "#5A5548",
        "success": "#2B7548",
        "warning": "#8F5300",
        "danger": "#B0362B"
      },
      "tone_mark": {
        "primary": "#1F5D50",
        "neutral": "#5A5548",
        "success": "#2B7548",
        "warning": "#8F5300",
        "danger": "#B0362B"
      },
      "outline": "#8B857A",
      "outline_faint": "#B3AB9C",
      "outline_faintest": "#C6BEAD",
      "dividing_line": "#DDD8CB",
      "picker_line": "#D8D1C4",
      "focus": "#C8552D",
      "held_fill": "#F7E3D8",
      "row_pressed": "#ECEAE5",
      "lightly_pressed": "#EEECE7",
      "card": {
        "fill": "#FFFDF8",
        "ink": "#24211C",
        "line": "#C6BEAD"
      },
      "card_pressed": "#EAE7E2",
      "list": {
        "window": {
          "fill": "#D3DDD7",
          "text": "#24211C",
          "danger": "#9F3127",
          "detail": "#5A5548",
          "chosen": "#1F5D50",
          "icon": {
            "primary": "#1F5D50",
            "neutral": "#1F5D50",
            "success": "#2B7548",
            "warning": "#8F5300",
            "danger": "#B0362B"
          }
        },
        "beside": {
          "text": "#24211C",
          "danger": "#B0362B",
          "detail": "#5A5548",
          "chosen": "#1F5D50",
          "icon": {
            "primary": "#1F5D50",
            "neutral": "#5A5548",
            "success": "#2B7548",
            "warning": "#8F5300",
            "danger": "#B0362B"
          },
          "farthest": {
            "text": "#787570",
            "danger": "#CF8279",
            "detail": "#99958B",
            "chosen": "#759A90",
            "icon": {
              "primary": "#759A90",
              "neutral": "#99958B",
              "success": "#7CA98B",
              "warning": "#BA945F",
              "danger": "#CF8279"
            }
          }
        }
      },
      "wheel": {
        "ink": "#24211C",
        "line": "#C6BEAD",
        "next": "#918D83",
        "farthest": "#ADA9A0",
        "fading": [
          "#5A5548",
          "#635E51",
          "#6B665A",
          "#736F63",
          "#7B776C",
          "#847F74",
          "#8C887D",
          "#949086",
          "#9C998F",
          "#A5A198",
          "#ADA9A0"
        ]
      },
      "alert": {
        "primary": {
          "fill": "#E0E7E1",
          "icon": "#1F5D50",
          "title": "#24211C",
          "text": "#403E39",
          "close": "#5A5548"
        },
        "neutral": {
          "fill": "#E8E6E0",
          "icon": "#5A5548",
          "title": "#24211C",
          "text": "#413E39",
          "close": "#5A5548"
        },
        "success": {
          "fill": "#E2EAE0",
          "icon": "#2B7548",
          "title": "#24211C",
          "text": "#403F39",
          "close": "#5A5548"
        },
        "warning": {
          "fill": "#F0E6D6",
          "icon": "#8F5300",
          "title": "#24211C",
          "text": "#423E37",
          "close": "#5A5548"
        },
        "danger": {
          "fill": "#F4E2DC",
          "icon": "#B0362B",
          "title": "#24211C",
          "text": "#433D38",
          "close": "#5A5548"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#CAD7D0",
          "ink": "#1F5D50"
        },
        "neutral": {
          "fill": "#DED7C6",
          "ink": "#24211C"
        },
        "success": {
          "fill": "#CDDDCE",
          "ink": "#276A41"
        },
        "warning": {
          "fill": "#E5D5BD",
          "ink": "#814B00"
        },
        "danger": {
          "fill": "#EDCEC7",
          "ink": "#9F3127"
        }
      },
      "art": {
        "fill": "#CAD7D0",
        "ink": "#1F5D50"
      },
      "past_bar": {
        "primary": "#9BB5AD",
        "neutral": "#B5B2A9",
        "success": "#A0C0A9",
        "warning": "#CDB189",
        "danger": "#DCA49C"
      },
      "area": {
        "primary": "#CAD7D0",
        "neutral": "#D8D5CE",
        "success": "#CDDDCE",
        "warning": "#E5D5BD",
        "danger": "#EDCEC7"
      },
      "level_fill": {
        "primary": "#D7E1DA",
        "success": "#D9E5D9"
      },
      "horizon": {
        "sky": "#9BB5AD",
        "ground": "#CFCDC8",
        "on_sky": "#24211C",
        "on_ground": "#24211C",
        "wings": "#8F5300"
      },
      "near_area": "#E0CEB3",
      "presence_icon": "#EFEBDE",
      "shares": [
        "#1F5D50",
        "#2B7548",
        "#8F5300",
        "#B0362B",
        "#5A5548",
        "#83A59B",
        "#8AB297",
        "#C19F6F",
        "#D38F87",
        "#A4A097"
      ],
      "knob": {
        "fill": "#DED7C6",
        "notch": "#24211C",
        "line": "#C4BEAF"
      },
      "cell": {
        "off": {
          "fill": "#DED7C6",
          "line": "#C6BEAD",
          "bar": "#5A5548",
          "rest": "#BDB7A7",
          "ink": "#5A5548",
          "ring": "#C8552D"
        },
        "on": {
          "primary": {
            "line": "#1F5D50",
            "fill": [
              "#92A797",
              "#879F90",
              "#7B9889",
              "#709182",
              "#64897B",
              "#598274",
              "#4D7B6D",
              "#427366",
              "#366C5F",
              "#2B6558",
              "#1F5D50"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#1D1B17",
              "#12110E",
              "#FFFFFF",
              "#FFFFFF",
              "#E9E8E8",
              "#E9E8E8",
              "#D3D2D1"
            ],
            "rest": [
              "#717F73",
              "#6A7A6E",
              "#617569",
              "#5A7064",
              "#4F685D",
              "#446156",
              "#82A298",
              "#7A9D93",
              "#6B9188",
              "#648C83",
              "#558076"
            ],
            "ring": [
              "#78331B",
              "#78331B",
              "#642B17",
              "#642B17",
              "#502212",
              "#502212",
              "#EECCC0",
              "#E9BBAB",
              "#E3AA96",
              "#E3AA96",
              "#DE9981"
            ]
          },
          "neutral": {
            "line": "#5A5548",
            "fill": [
              "#AAA394",
              "#A29C8D",
              "#9A9485",
              "#928C7D",
              "#8A8476",
              "#827C6E",
              "#7A7567",
              "#726D5F",
              "#6A6558",
              "#625D50",
              "#5A5548"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#211E1A",
              "#161411",
              "#080706",
              "#FFFFFF",
              "#E9E8E8",
              "#E9E8E8",
              "#D3D2D1"
            ],
            "rest": [
              "#827C70",
              "#7D786C",
              "#777266",
              "#716C60",
              "#6B665B",
              "#625D53",
              "#58544A",
              "#9C988F",
              "#908C83",
              "#8A867D",
              "#7E7A71"
            ],
            "ring": [
              "#8C3C20",
              "#78331B",
              "#78331B",
              "#642B17",
              "#642B17",
              "#502212",
              "#3C1A0E",
              "#EECCC0",
              "#E9BBAB",
              "#E3AA96",
              "#DE9981"
            ]
          },
          "success": {
            "line": "#2B7548",
            "fill": [
              "#97B094",
              "#8CAA8D",
              "#81A585",
              "#779F7D",
              "#6C9976",
              "#61936E",
              "#568D67",
              "#4C875F",
              "#418158",
              "#367B50",
              "#2B7548"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#1D1B17",
              "#12110E",
              "#FFFFFF",
              "#FFFFFF",
              "#E9E8E8"
            ],
            "rest": [
              "#758670",
              "#6D816C",
              "#667E66",
              "#5F7A60",
              "#57755B",
              "#4F7156",
              "#456B4F",
              "#3B6447",
              "#7AA68A",
              "#72A284",
              "#649778"
            ],
            "ring": [
              "#8C3C20",
              "#78331B",
              "#78331B",
              "#78331B",
              "#642B17",
              "#642B17",
              "#502212",
              "#502212",
              "#EECCC0",
              "#EECCC0",
              "#E9BBAB"
            ]
          },
          "warning": {
            "line": "#8F5300",
            "fill": [
              "#BFA377",
              "#BA9B6B",
              "#B59360",
              "#B18B54",
              "#AC8348",
              "#A77B3C",
              "#A27330",
              "#9E6B24",
              "#996318",
              "#945B0C",
              "#8F5300"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#211E1A",
              "#161411",
              "#080706",
              "#FFFFFF",
              "#E9E8E8",
              "#E9E8E8"
            ],
            "rest": [
              "#917C5C",
              "#8D7754",
              "#8A714C",
              "#876C44",
              "#84663B",
              "#7F6032",
              "#785727",
              "#714D1B",
              "#B7915D",
              "#AD854E",
              "#AA7F45"
            ],
            "ring": [
              "#8C3C20",
              "#78331B",
              "#78331B",
              "#642B17",
              "#642B17",
              "#502212",
              "#502212",
              "#3C1A0E",
              "#EECCC0",
              "#E9BBAB",
              "#E3AA96"
            ]
          },
          "danger": {
            "line": "#B0362B",
            "fill": [
              "#CC9788",
              "#C98D7F",
              "#C78476",
              "#C47A6D",
              "#C17063",
              "#BE675A",
              "#BC5D51",
              "#B95347",
              "#B64A3E",
              "#B34035",
              "#B0362B"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#1A1814",
              "#0F0E0C",
              "#FFFFFF",
              "#FFFFFF",
              "#E9E8E8",
              "#E9E8E8"
            ],
            "rest": [
              "#9A7468",
              "#986D62",
              "#97675B",
              "#946055",
              "#92594E",
              "#8D5045",
              "#89463D",
              "#CE867E",
              "#CB8077",
              "#C3726A",
              "#C16B63"
            ],
            "ring": [
              "#8C3C20",
              "#78331B",
              "#78331B",
              "#642B17",
              "#642B17",
              "#502212",
              "#502212",
              "#EECCC0",
              "#E9BBAB",
              "#E9BBAB",
              "#E3AA96"
            ]
          }
        }
      },
      "keys": {
        "white": "#E3DFD3",
        "black": "#403D37",
        "line": "#5E5A53",
        "down": "#1F5D50",
        "mark_white": "#1F5D50",
        "mark_black": "#789D96",
        "ink_white": "#5A5548",
        "ink_down": "#FFFFFF",
        "gone_white": "#F5F2EB",
        "gone_black": "#BCB9B4"
      },
      "cards": {
        "face": "#F2F0EB",
        "line": "#B3AB9C",
        "black": "#403D37",
        "red": "#B0362B",
        "back": "#1F5D50",
        "back_mark": "#6F948A",
        "place": "#B3AB9C"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFFDF8",
          "edge": "#1F5D50",
          "line": "#1F5D50"
        },
        "neutral": {
          "fill": "#FFFDF8",
          "edge": "#868177",
          "line": "#DED7C6"
        },
        "success": {
          "fill": "#FFFDF8",
          "edge": "#2B7548",
          "line": "#2B7548"
        },
        "warning": {
          "fill": "#FFFDF8",
          "edge": "#8F5300",
          "line": "#8F5300"
        },
        "danger": {
          "fill": "#FFFDF8",
          "edge": "#B0362B",
          "line": "#B0362B"
        }
      },
      "learning": "#8F5300",
      "no_further": "#9C978A",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#1F5D50",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#356D61",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            },
            "pressed": {
              "fill": "#CCC5B5",
              "ink": "#24211C"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "success": {
            "normal": {
              "fill": "#2B7548",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#40825A",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "warning": {
            "normal": {
              "fill": "#8F5300",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#9A6419",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "danger": {
            "normal": {
              "fill": "#B0362B",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#B74A40",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#D3DDD7",
              "ink": "#1F5D50"
            },
            "pressed": {
              "fill": "#C1D1CA",
              "ink": "#1F5D50"
            },
            "disabled": {
              "fill": "#D3DDD7",
              "ink": "#1F5D50"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            },
            "pressed": {
              "fill": "#CCC5B5",
              "ink": "#24211C"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "success": {
            "normal": {
              "fill": "#D5E2D5",
              "ink": "#276A41"
            },
            "pressed": {
              "fill": "#C4D6C7",
              "ink": "#276A41"
            },
            "disabled": {
              "fill": "#D5E2D5",
              "ink": "#276A41"
            }
          },
          "warning": {
            "normal": {
              "fill": "#E9DBC7",
              "ink": "#8F5300"
            },
            "pressed": {
              "fill": "#E0CEB4",
              "ink": "#8F5300"
            },
            "disabled": {
              "fill": "#E9DBC7",
              "ink": "#8F5300"
            }
          },
          "danger": {
            "normal": {
              "fill": "#F0D6CF",
              "ink": "#9F3127"
            },
            "pressed": {
              "fill": "#E8C6BF",
              "ink": "#9F3127"
            },
            "disabled": {
              "fill": "#F0D6CF",
              "ink": "#9F3127"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#1F5D50",
              "line": "#1F5D50"
            },
            "pressed": {
              "fill": "#E9EDE8",
              "ink": "#1F5D50",
              "line": "#1F5D50"
            },
            "disabled": {
              "ink": "#1F5D50",
              "line": "#1F5D50"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#24211C",
              "line": "#C6BEAD"
            },
            "pressed": {
              "fill": "#EAE7E2",
              "ink": "#24211C",
              "line": "#C6BEAD"
            },
            "disabled": {
              "ink": "#24211C",
              "line": "#C6BEAD"
            }
          },
          "success": {
            "normal": {
              "ink": "#2B7548",
              "line": "#2B7548"
            },
            "pressed": {
              "fill": "#EAF0E7",
              "ink": "#2B7548",
              "line": "#2B7548"
            },
            "disabled": {
              "ink": "#2B7548",
              "line": "#2B7548"
            }
          },
          "warning": {
            "normal": {
              "ink": "#8F5300",
              "line": "#8F5300"
            },
            "pressed": {
              "fill": "#F4ECE0",
              "ink": "#8F5300",
              "line": "#8F5300"
            },
            "disabled": {
              "ink": "#8F5300",
              "line": "#8F5300"
            }
          },
          "danger": {
            "normal": {
              "ink": "#B0362B",
              "line": "#B0362B"
            },
            "pressed": {
              "fill": "#F8EAE4",
              "ink": "#B0362B",
              "line": "#B0362B"
            },
            "disabled": {
              "ink": "#B0362B",
              "line": "#B0362B"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#1F5D50"
            },
            "pressed": {
              "fill": "#E9EDE8",
              "ink": "#1F5D50"
            },
            "disabled": {
              "ink": "#1F5D50"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#24211C"
            },
            "pressed": {
              "fill": "#EAE7E2",
              "ink": "#24211C"
            },
            "disabled": {
              "ink": "#24211C"
            }
          },
          "success": {
            "normal": {
              "ink": "#2B7548"
            },
            "pressed": {
              "fill": "#EAF0E7",
              "ink": "#2B7548"
            },
            "disabled": {
              "ink": "#2B7548"
            }
          },
          "warning": {
            "normal": {
              "ink": "#8F5300"
            },
            "pressed": {
              "fill": "#F4ECE0",
              "ink": "#8F5300"
            },
            "disabled": {
              "ink": "#8F5300"
            }
          },
          "danger": {
            "normal": {
              "ink": "#B0362B"
            },
            "pressed": {
              "fill": "#F8EAE4",
              "ink": "#B0362B"
            },
            "disabled": {
              "ink": "#B0362B"
            }
          }
        }
      }
    },
    "raised": {
      "ground": "#DED7C6",
      "text": "#24211C",
      "muted": "#5A5548",
      "tone_text": {
        "primary": "#1F5D50",
        "neutral": "#5A5548",
        "success": "#276A41",
        "warning": "#814B00",
        "danger": "#9F3127"
      },
      "tone_mark": {
        "primary": "#1F5D50",
        "neutral": "#5A5548",
        "success": "#2B7548",
        "warning": "#8F5300",
        "danger": "#B0362B"
      },
      "outline": "#777268",
      "outline_faint": "#8B857A",
      "outline_faintest": "#B3AB9C",
      "dividing_line": "#D0C8B7",
      "picker_line": "#CEC6B5",
      "focus": "#C8552D",
      "held_fill": "#DBC3AE",
      "row_pressed": "#CEC7B7",
      "lightly_pressed": "#D0C9B9",
      "card": {
        "fill": "#FFFDF8",
        "ink": "#24211C",
        "line": "#C6BEAD"
      },
      "card_pressed": "#EAE7E2",
      "list": {
        "window": {
          "fill": "#B8BFAF",
          "text": "#24211C",
          "danger": "#7C261F",
          "detail": "#48443A",
          "chosen": "#1F5D50",
          "icon": {
            "primary": "#1F5D50",
            "neutral": "#1F5D50",
            "success": "#276A41",
            "warning": "#8F5300",
            "danger": "#B0362B"
          }
        },
        "beside": {
          "text": "#24211C",
          "danger": "#9F3127",
          "detail": "#5A5548",
          "chosen": "#1F5D50",
          "icon": {
            "primary": "#1F5D50",
            "neutral": "#5A5548",
            "success": "#2B7548",
            "warning": "#8F5300",
            "danger": "#B0362B"
          },
          "farthest": {
            "text": "#6B675D",
            "danger": "#B77164",
            "detail": "#8D8778",
            "chosen": "#688C7D",
            "icon": {
              "primary": "#688C7D",
              "neutral": "#8D8778",
              "success": "#709B78",
              "warning": "#AE864C",
              "danger": "#C27466"
            }
          }
        }
      },
      "wheel": {
        "ink": "#24211C",
        "line": "#C6BEAD",
        "next": "#868072",
        "farthest": "#9C9687",
        "fading": [
          "#5A5548",
          "#615C4F",
          "#686255",
          "#6E695B",
          "#756F62",
          "#7B7668",
          "#827C6E",
          "#898375",
          "#8F897B",
          "#969081",
          "#9C9687"
        ]
      },
      "alert": {
        "primary": {
          "fill": "#C4C6B6",
          "icon": "#1F5D50",
          "title": "#24211C",
          "text": "#3C3933",
          "close": "#514D41"
        },
        "neutral": {
          "fill": "#CCC5B5",
          "icon": "#5A5548",
          "title": "#24211C",
          "text": "#3D3932",
          "close": "#514D41"
        },
        "success": {
          "fill": "#C5CAB5",
          "icon": "#2B7548",
          "title": "#24211C",
          "text": "#3C3A32",
          "close": "#514D41"
        },
        "warning": {
          "fill": "#D3C5AB",
          "icon": "#8F5300",
          "title": "#24211C",
          "text": "#3E3931",
          "close": "#514D41"
        },
        "danger": {
          "fill": "#D8C1B1",
          "icon": "#B0362B",
          "title": "#24211C",
          "text": "#3F3932",
          "close": "#514D41"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#B1BAAA",
          "ink": "#194B40"
        },
        "neutral": {
          "fill": "#DED7C6",
          "ink": "#24211C"
        },
        "success": {
          "fill": "#B4C0A8",
          "ink": "#1F5233"
        },
        "warning": {
          "fill": "#CCB897",
          "ink": "#653B00"
        },
        "danger": {
          "fill": "#D3B1A1",
          "ink": "#7C261F"
        }
      },
      "art": {
        "fill": "#B1BAAA",
        "ink": "#1F5D50"
      },
      "past_bar": {
        "primary": "#89A191",
        "neutral": "#A39D8E",
        "success": "#8EAB8E",
        "warning": "#BB9C6D",
        "danger": "#CA8F81"
      },
      "area": {
        "primary": "#B1BAAA",
        "neutral": "#BFB8A8",
        "success": "#B4C0A8",
        "warning": "#CCB897",
        "danger": "#D3B1A1"
      },
      "level_fill": {
        "primary": "#BCC2B1",
        "success": "#BEC6B0"
      },
      "horizon": {
        "sky": "#89A191",
        "ground": "#B6AFA1",
        "on_sky": "#24211C",
        "on_ground": "#24211C",
        "wings": "#8F5300"
      },
      "near_area": "#C8B38F",
      "presence_icon": "#EFEBDE",
      "shares": [
        "#1F5D50",
        "#2B7548",
        "#8F5300",
        "#B0362B",
        "#5A5548",
        "#749385",
        "#7BA180",
        "#B28E59",
        "#C47E70",
        "#958F80"
      ],
      "knob": {
        "fill": "#CCC5B5",
        "notch": "#24211C",
        "line": "#B5AFA0"
      },
      "cell": {
        "off": {
          "fill": "#CCC5B5",
          "line": "#B3AB9C",
          "bar": "#5A5548",
          "rest": "#B0A99A",
          "ink": "#514D41",
          "ring": "#B44D29"
        },
        "on": {
          "primary": {
            "line": "#1F5D50",
            "fill": [
              "#879C8D",
              "#7D9687",
              "#738F81",
              "#68897B",
              "#5E8375",
              "#537D6F",
              "#497669",
              "#3F7063",
              "#346A5D",
              "#2A6457",
              "#1F5D50"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#1D1B17",
              "#161411",
              "#FFFFFF",
              "#FFFFFF",
              "#E9E8E8",
              "#E9E8E8",
              "#D3D2D1",
              "#D3D2D1"
            ],
            "rest": [
              "#6A786C",
              "#637367",
              "#5C6E63",
              "#52685D",
              "#496257",
              "#86A49A",
              "#7F9F96",
              "#72948A",
              "#6A8F86",
              "#5C857B",
              "#558076"
            ],
            "ring": [
              "#78331B",
              "#642B17",
              "#642B17",
              "#502212",
              "#502212",
              "#EECCC0",
              "#EECCC0",
              "#E9BBAB",
              "#E3AA96",
              "#E3AA96",
              "#DE9981"
            ]
          },
          "neutral": {
            "line": "#5A5548",
            "fill": [
              "#9F998A",
              "#989283",
              "#918B7D",
              "#8A8576",
              "#847E70",
              "#7D7769",
              "#767063",
              "#6F6A5C",
              "#686356",
              "#615C4F",
              "#5A5548"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#211E1A",
              "#1A1814",
              "#0B0A09",
              "#FFFFFF",
              "#FFFFFF",
              "#E9E8E8",
              "#E9E8E8",
              "#D3D2D1"
            ],
            "rest": [
              "#7B7569",
              "#767165",
              "#716C60",
              "#6B675B",
              "#656055",
              "#5B574D",
              "#9F9A91",
              "#9A968C",
              "#8E8A81",
              "#89867C",
              "#7E7A71"
            ],
            "ring": [
              "#78331B",
              "#642B17",
              "#642B17",
              "#642B17",
              "#502212",
              "#502212",
              "#EECCC0",
              "#E9BBAB",
              "#E9BBAB",
              "#E3AA96",
              "#DE9981"
            ]
          },
          "success": {
            "line": "#2B7548",
            "fill": [
              "#8CA58A",
              "#82A183",
              "#799C7D",
              "#6F9776",
              "#659270",
              "#5C8D69",
              "#528963",
              "#48845C",
              "#3F7F56",
              "#357A4F",
              "#2B7548"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#1D1B17",
              "#161411",
              "#0B0A09",
              "#FFFFFF",
              "#FFFFFF",
              "#E9E8E8"
            ],
            "rest": [
              "#6D7E69",
              "#667B65",
              "#607860",
              "#59745B",
              "#527157",
              "#4A6B51",
              "#40664B",
              "#366044",
              "#78A588",
              "#71A183",
              "#649778"
            ],
            "ring": [
              "#78331B",
              "#78331B",
              "#78331B",
              "#642B17",
              "#642B17",
              "#502212",
              "#502212",
              "#502212",
              "#EECCC0",
              "#EECCC0",
              "#E9BBAB"
            ]
          },
          "warning": {
            "line": "#8F5300",
            "fill": [
              "#B4986D",
              "#B09162",
              "#AD8A57",
              "#A9834D",
              "#A57D42",
              "#A27637",
              "#9E6F2C",
              "#9A6821",
              "#976116",
              "#935A0B",
              "#8F5300"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#211E1A",
              "#1A1814",
              "#0F0E0C",
              "#FFFFFF",
              "#FFFFFF",
              "#E9E8E8",
              "#E9E8E8"
            ],
            "rest": [
              "#897555",
              "#86704D",
              "#846B46",
              "#82663F",
              "#7E6136",
              "#7A5A2D",
              "#745223",
              "#B89563",
              "#B6905B",
              "#AC844D",
              "#AA7F45"
            ],
            "ring": [
              "#78331B",
              "#78331B",
              "#642B17",
              "#642B17",
              "#502212",
              "#502212",
              "#502212",
              "#EECCC0",
              "#E9BBAB",
              "#E9BBAB",
              "#E3AA96"
            ]
          },
          "danger": {
            "line": "#B0362B",
            "fill": [
              "#C18C7E",
              "#C08476",
              "#BE7B6E",
              "#BC7365",
              "#BB6A5D",
              "#B96155",
              "#B7594D",
              "#B65044",
              "#B4483C",
              "#B23F34",
              "#B0362B"
            ],
            "ink": [
              "#24211C",
              "#24211C",
              "#24211C",
              "#24211C",
              "#1A1814",
              "#12110E",
              "#FFFFFF",
              "#FFFFFF",
              "#FFFFFF",
              "#E9E8E8",
              "#E9E8E8"
            ],
            "rest": [
              "#926C61",
              "#92675B",
              "#906056",
              "#8F5B50",
              "#8B5248",
              "#874940",
              "#CC8A82",
              "#CB847C",
              "#CA7E76",
              "#C2716A",
              "#C16B63"
            ],
            "ring": [
              "#78331B",
              "#642B17",
              "#642B17",
              "#642B17",
              "#502212",
              "#502212",
              "#EECCC0",
              "#EECCC0",
              "#E9BBAB",
              "#E9BBAB",
              "#E3AA96"
            ]
          }
        }
      },
      "keys": {
        "white": "#E3DFD3",
        "black": "#403D37",
        "line": "#5E5A53",
        "down": "#1F5D50",
        "mark_white": "#1F5D50",
        "mark_black": "#789D96",
        "ink_white": "#5A5548",
        "ink_down": "#FFFFFF",
        "gone_white": "#E0DACB",
        "gone_black": "#A6A193"
      },
      "cards": {
        "face": "#F2F0EB",
        "line": "#8B857A",
        "black": "#403D37",
        "red": "#B0362B",
        "back": "#1F5D50",
        "back_mark": "#6F948A",
        "place": "#8B857A"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFFDF8",
          "edge": "#1F5D50",
          "line": "#1F5D50"
        },
        "neutral": {
          "fill": "#FFFDF8",
          "edge": "#6F6C63",
          "line": "#DED7C6"
        },
        "success": {
          "fill": "#FFFDF8",
          "edge": "#2B7548",
          "line": "#2B7548"
        },
        "warning": {
          "fill": "#FFFDF8",
          "edge": "#8F5300",
          "line": "#8F5300"
        },
        "danger": {
          "fill": "#FFFDF8",
          "edge": "#B0362B",
          "line": "#B0362B"
        }
      },
      "learning": "#8F5300",
      "no_further": "#9C978A",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#1F5D50",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#356D61",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            },
            "pressed": {
              "fill": "#CCC5B5",
              "ink": "#24211C"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "success": {
            "normal": {
              "fill": "#2B7548",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#40825A",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "warning": {
            "normal": {
              "fill": "#8F5300",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#9A6419",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "danger": {
            "normal": {
              "fill": "#B0362B",
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#B74A40",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#B8BFAF",
              "ink": "#1C5448"
            },
            "pressed": {
              "fill": "#A9B5A5",
              "ink": "#1C5448"
            },
            "disabled": {
              "fill": "#B8BFAF",
              "ink": "#1C5448"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            },
            "pressed": {
              "fill": "#CCC5B5",
              "ink": "#24211C"
            },
            "disabled": {
              "fill": "#DED7C6",
              "ink": "#24211C"
            }
          },
          "success": {
            "normal": {
              "fill": "#BBC4AD",
              "ink": "#1F5233"
            },
            "pressed": {
              "fill": "#ACB9A1",
              "ink": "#1F5233"
            },
            "disabled": {
              "fill": "#BBC4AD",
              "ink": "#1F5233"
            }
          },
          "warning": {
            "normal": {
              "fill": "#CFBD9F",
              "ink": "#734300"
            },
            "pressed": {
              "fill": "#C6B190",
              "ink": "#734300"
            },
            "disabled": {
              "fill": "#CFBD9F",
              "ink": "#734300"
            }
          },
          "danger": {
            "normal": {
              "fill": "#D5B7A7",
              "ink": "#7C261F"
            },
            "pressed": {
              "fill": "#CDA99A",
              "ink": "#7C261F"
            },
            "disabled": {
              "fill": "#D5B7A7",
              "ink": "#7C261F"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#1F5D50",
              "line": "#1F5D50"
            },
            "pressed": {
              "fill": "#CBCBBB",
              "ink": "#1F5D50",
              "line": "#1F5D50"
            },
            "disabled": {
              "ink": "#1F5D50",
              "line": "#1F5D50"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#24211C",
              "line": "#C6BEAD"
            },
            "pressed": {
              "fill": "#CCC5B5",
              "ink": "#24211C",
              "line": "#C6BEAD"
            },
            "disabled": {
              "ink": "#24211C",
              "line": "#C6BEAD"
            }
          },
          "success": {
            "normal": {
              "ink": "#276A41",
              "line": "#2B7548"
            },
            "pressed": {
              "fill": "#CCCDB9",
              "ink": "#276A41",
              "line": "#2B7548"
            },
            "disabled": {
              "ink": "#276A41",
              "line": "#2B7548"
            }
          },
          "warning": {
            "normal": {
              "ink": "#814B00",
              "line": "#8F5300"
            },
            "pressed": {
              "fill": "#D5C9B3",
              "ink": "#814B00",
              "line": "#8F5300"
            },
            "disabled": {
              "ink": "#814B00",
              "line": "#8F5300"
            }
          },
          "danger": {
            "normal": {
              "ink": "#9F3127",
              "line": "#B0362B"
            },
            "pressed": {
              "fill": "#D8C7B7",
              "ink": "#9F3127",
              "line": "#B0362B"
            },
            "disabled": {
              "ink": "#9F3127",
              "line": "#B0362B"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#1F5D50"
            },
            "pressed": {
              "fill": "#CBCBBB",
              "ink": "#1F5D50"
            },
            "disabled": {
              "ink": "#1F5D50"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#24211C"
            },
            "pressed": {
              "fill": "#CCC5B5",
              "ink": "#24211C"
            },
            "disabled": {
              "ink": "#24211C"
            }
          },
          "success": {
            "normal": {
              "ink": "#276A41"
            },
            "pressed": {
              "fill": "#CCCDB9",
              "ink": "#276A41"
            },
            "disabled": {
              "ink": "#276A41"
            }
          },
          "warning": {
            "normal": {
              "ink": "#814B00"
            },
            "pressed": {
              "fill": "#D5C9B3",
              "ink": "#814B00"
            },
            "disabled": {
              "ink": "#814B00"
            }
          },
          "danger": {
            "normal": {
              "ink": "#9F3127"
            },
            "pressed": {
              "fill": "#D8C7B7",
              "ink": "#9F3127"
            },
            "disabled": {
              "ink": "#9F3127"
            }
          }
        }
      }
    }
  },
  "track_empty": "#DED7C6",
  "anywhere": {
    "scrim": {
      "color": "#000000",
      "percent": 45
    },
    "toast": {
      "fill": "#FFFDF8",
      "ink": "#24211C",
      "line": "#C6BEAD",
      "action": "#1F5D50",
      "icon": {
        "primary": "#1F5D50",
        "neutral": "#5A5548",
        "success": "#2B7548",
        "warning": "#8F5300",
        "danger": "#B0362B"
      }
    },
    "hint": {
      "fill": "#24211C",
      "ink": "#EFEBDE"
    },
    "switch": {
      "on": {
        "fill": "#1F5D50",
        "knob": "#FFFFFF"
      },
      "off": {
        "fill": "#A39D8E",
        "knob": "#FFFDF8"
      }
    },
    "position_handle": "#24211C",
    "skeleton": {
      "from": "#DED7C6",
      "to": "#AFA999"
    },
    "shade": {
      "color": "#3A2F1C",
      "percent": 20,
      "width": 10,
      "down": 3
    },
    "focus_glow": null,
    "thumb_shade": null,
    "tab_shine": null
  }
};
