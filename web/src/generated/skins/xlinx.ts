// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.
import type { Skin } from "../../core/theme.ts";

export const xlinx: Skin = {
  "id": "xlinx",
  "name": "xlinx",
  "colors": {
    "background": {
      "color": "#151A20",
      "on": "#E6EBF1"
    },
    "surface": {
      "color": "#1A2027",
      "on": "#E6EBF1"
    },
    "raised": {
      "color": "#222932",
      "on": "#E6EBF1"
    },
    "primary": {
      "color": "#3D9EFF",
      "on": "#0C0F13"
    },
    "success": {
      "color": "#3FBF7F",
      "on": "#000000"
    },
    "warning": {
      "color": "#F0B54A",
      "on": "#000000"
    },
    "danger": {
      "color": "#F2556B",
      "on": "#000000"
    },
    "muted": "#8A95A5",
    "outline": "#36404C",
    "focus": "#3D9EFF"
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
  "control_round": 41,
  "card_radius": 17,
  "stroke": 2,
  "track_width": 8,
  "density": 100,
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
      "ground": "#151A20",
      "text": "#E6EBF1",
      "muted": "#8A95A5",
      "tone_text": {
        "primary": "#3D9EFF",
        "neutral": "#8A95A5",
        "success": "#3FBF7F",
        "warning": "#F0B54A",
        "danger": "#F2556B"
      },
      "tone_mark": {
        "primary": "#3D9EFF",
        "neutral": "#8A95A5",
        "success": "#3FBF7F",
        "warning": "#F0B54A",
        "danger": "#F2556B"
      },
      "outline": "#5E666F",
      "outline_faint": "#4A535D",
      "outline_faintest": "#36404C",
      "dividing_line": "#28303A",
      "picker_line": "#2C343E",
      "focus": "#3D9EFF",
      "held_fill": "#1B2F43",
      "row_pressed": "#272C32",
      "lightly_pressed": "#252A30",
      "card": {
        "fill": "#1A2027",
        "ink": "#E6EBF1",
        "line": "#36404C"
      },
      "card_pressed": "#2E343B",
      "list": {
        "window": {
          "fill": "#1D344C",
          "text": "#E6EBF1",
          "danger": "#F47788",
          "detail": "#959FAE",
          "chosen": "#3D9EFF",
          "icon": {
            "primary": "#3D9EFF",
            "neutral": "#3D9EFF",
            "success": "#3FBF7F",
            "warning": "#F0B54A",
            "danger": "#F2556B"
          }
        },
        "beside": {
          "text": "#E6EBF1",
          "danger": "#F2556B",
          "detail": "#8A95A5",
          "chosen": "#3D9EFF",
          "icon": {
            "primary": "#3D9EFF",
            "neutral": "#8A95A5",
            "success": "#3FBF7F",
            "warning": "#F0B54A",
            "danger": "#F2556B"
          },
          "farthest": {
            "text": "#969BA1",
            "danger": "#9E3E4E",
            "detail": "#5D6672",
            "chosen": "#2D6BAA",
            "icon": {
              "primary": "#2D6BAA",
              "neutral": "#5D6672",
              "success": "#2F805A",
              "warning": "#9C7A3A",
              "danger": "#9E3E4E"
            }
          }
        }
      },
      "wheel": {
        "ink": "#E6EBF1",
        "line": "#36404C",
        "next": "#636C79",
        "farthest": "#4F5762",
        "fading": [
          "#8A95A5",
          "#848E9E",
          "#7E8897",
          "#788291",
          "#727C8A",
          "#6C7683",
          "#66707D",
          "#616976",
          "#5B636F",
          "#555D69",
          "#4F5762"
        ]
      },
      "alert": {
        "primary": {
          "fill": "#1A2C3F",
          "icon": "#3D9EFF",
          "title": "#E6EBF1",
          "text": "#C8CFD7",
          "close": "#8A95A5"
        },
        "neutral": {
          "fill": "#252B32",
          "icon": "#8A95A5",
          "title": "#E6EBF1",
          "text": "#CACFD5",
          "close": "#8A95A5"
        },
        "success": {
          "fill": "#1A312D",
          "icon": "#3FBF7F",
          "title": "#E6EBF1",
          "text": "#C8D0D4",
          "close": "#8A95A5"
        },
        "warning": {
          "fill": "#332F25",
          "icon": "#F0B54A",
          "title": "#E6EBF1",
          "text": "#CCCFD3",
          "close": "#959FAE"
        },
        "danger": {
          "fill": "#33222A",
          "icon": "#F2556B",
          "title": "#E6EBF1",
          "text": "#CCCDD4",
          "close": "#8A95A5"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#1E3955",
          "ink": "#50A7FF"
        },
        "neutral": {
          "fill": "#222932",
          "ink": "#E6EBF1"
        },
        "success": {
          "fill": "#1F4136",
          "ink": "#3FBF7F"
        },
        "warning": {
          "fill": "#493F2A",
          "ink": "#F0B54A"
        },
        "danger": {
          "fill": "#4A2832",
          "ink": "#F47788"
        }
      },
      "art": {
        "fill": "#1E3955",
        "ink": "#3D9EFF"
      },
      "past_bar": {
        "primary": "#275584",
        "neutral": "#49515B",
        "success": "#27644A",
        "warning": "#775F32",
        "danger": "#783441"
      },
      "area": {
        "primary": "#1E3955",
        "neutral": "#31373F",
        "success": "#1F4136",
        "warning": "#493F2A",
        "danger": "#4A2832"
      },
      "level_fill": {
        "primary": "#1C3148",
        "success": "#1C3731"
      },
      "horizon": {
        "sky": "#275584",
        "ground": "#42474D",
        "on_sky": "#E6EBF1",
        "on_ground": "#E6EBF1",
        "wings": "#F0B54A"
      },
      "near_area": "#52452B",
      "presence_icon": "#151A20",
      "shares": [
        "#3D9EFF",
        "#3FBF7F",
        "#F0B54A",
        "#F2556B",
        "#8A95A5",
        "#2B639B",
        "#2D7555",
        "#8E7038",
        "#8F3B4A",
        "#565E6A"
      ],
      "knob": {
        "fill": "#222932",
        "notch": "#E6EBF1",
        "line": "#3D444C"
      },
      "cell": {
        "off": {
          "fill": "#222932",
          "line": "#36404C",
          "bar": "#8A95A5",
          "rest": "#3C444E",
          "ink": "#8A95A5",
          "ring": "#3D9EFF"
        },
        "on": {
          "primary": {
            "line": "#3D9EFF",
            "fill": [
              "#2C5784",
              "#2E5E90",
              "#30659C",
              "#316CA8",
              "#3373B5",
              "#347AC1",
              "#3681CD",
              "#3888DA",
              "#398FE6",
              "#3B96F2",
              "#3D9EFF"
            ],
            "ink": [
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#F5F7F9",
              "#000000",
              "#171819",
              "#171819",
              "#171819",
              "#171819",
              "#2E2F31"
            ],
            "rest": [
              "#6383A4",
              "#6588AD",
              "#668DB5",
              "#6792BD",
              "#6D9AC9",
              "#255688",
              "#2D6297",
              "#2F67A1",
              "#2F6CA9",
              "#3171B1",
              "#397DC2"
            ],
            "ring": [
              "#63B1FF",
              "#77BBFF",
              "#8AC4FF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#13304D",
              "#13304D",
              "#194066",
              "#194066",
              "#1F4F80"
            ]
          },
          "neutral": {
            "line": "#8A95A5",
            "fill": [
              "#4B5460",
              "#515A66",
              "#58616D",
              "#5E6774",
              "#646E7B",
              "#6A7482",
              "#717B89",
              "#778190",
              "#7D8897",
              "#838E9E",
              "#8A95A5"
            ],
            "ink": [
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#EDF1F5",
              "#FAFBFC",
              "#000000",
              "#171819",
              "#171819",
              "#171819",
              "#171819"
            ],
            "rest": [
              "#79818B",
              "#7D858F",
              "#828A94",
              "#868E99",
              "#8D959F",
              "#959CA6",
              "#505760",
              "#5B626D",
              "#5F6772",
              "#636B77",
              "#68707B"
            ],
            "ring": [
              "#50A7FF",
              "#63B1FF",
              "#77BBFF",
              "#8AC4FF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#13304D",
              "#13304D",
              "#194066",
              "#194066"
            ]
          },
          "success": {
            "line": "#3FBF7F",
            "fill": [
              "#2D6550",
              "#2F6E55",
              "#31775A",
              "#32805E",
              "#348963",
              "#369267",
              "#389B6C",
              "#39A471",
              "#3BAD75",
              "#3DB67A",
              "#3FBF7F"
            ],
            "ink": [
              "#E6EBF1",
              "#E6EBF1",
              "#E8EDF2",
              "#F7F9FA",
              "#000000",
              "#171819",
              "#171819",
              "#171819",
              "#2E2F31",
              "#2E2F31",
              "#2E2F31"
            ],
            "rest": [
              "#648D80",
              "#659383",
              "#679A87",
              "#6DA48C",
              "#256046",
              "#2D6E50",
              "#2F7454",
              "#2F7A57",
              "#388861",
              "#398E65",
              "#3A9468"
            ],
            "ring": [
              "#77BBFF",
              "#8AC4FF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#13304D",
              "#194066",
              "#194066",
              "#194066",
              "#1F4F80",
              "#1F4F80"
            ]
          },
          "warning": {
            "line": "#F0B54A",
            "fill": [
              "#74613B",
              "#80693D",
              "#8D713E",
              "#997A3F",
              "#A58241",
              "#B28B42",
              "#BE9344",
              "#CA9B45",
              "#D7A447",
              "#E3AC48",
              "#F0B54A"
            ],
            "ink": [
              "#E6EBF1",
              "#EBEFF3",
              "#FFFFFF",
              "#171819",
              "#171819",
              "#171819",
              "#2E2F31",
              "#2E2F31",
              "#2E2F31",
              "#454749",
              "#454749"
            ],
            "rest": [
              "#968A71",
              "#A09173",
              "#AF9B77",
              "#725D34",
              "#7B6335",
              "#846936",
              "#93753F",
              "#9C7B3F",
              "#A58141",
              "#B48E48",
              "#BD944A"
            ],
            "ring": [
              "#8AC4FF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#194066",
              "#194066",
              "#194066",
              "#1F4F80",
              "#1F4F80",
              "#255F99",
              "#255F99"
            ]
          },
          "danger": {
            "line": "#F2556B",
            "fill": [
              "#753A48",
              "#813D4C",
              "#8E3F4F",
              "#9A4253",
              "#A74556",
              "#B34759",
              "#C04A5D",
              "#CC4D60",
              "#D94F64",
              "#E55267",
              "#F2556B"
            ],
            "ink": [
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#EBEFF3",
              "#F7F9FA",
              "#000000",
              "#171819",
              "#171819",
              "#171819"
            ],
            "rest": [
              "#966F7A",
              "#9F717D",
              "#A8727F",
              "#B07482",
              "#B97684",
              "#C37987",
              "#D07E8C",
              "#8F3644",
              "#9F3F4E",
              "#A84150",
              "#B14353"
            ],
            "ring": [
              "#3D9EFF",
              "#50A7FF",
              "#63B1FF",
              "#77BBFF",
              "#8AC4FF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#13304D",
              "#13304D",
              "#194066"
            ]
          }
        }
      },
      "keys": {
        "white": "#DADFE5",
        "black": "#32373D",
        "line": "#51565C",
        "down": "#3D9EFF",
        "mark_white": "#317FCC",
        "mark_black": "#3D9EFF",
        "ink_white": "#535A63",
        "ink_down": "#0C0F13",
        "gone_white": "#5A5F65",
        "gone_black": "#20252B"
      },
      "cards": {
        "face": "#EEF0F3",
        "line": "#B6B9BD",
        "black": "#32373D",
        "red": "#AA3C4B",
        "back": "#317FCC",
        "back_mark": "#78A9DA",
        "place": "#4A535D"
      },
      "fader_cap": {
        "primary": {
          "fill": "#1A2027",
          "edge": "#3D9EFF",
          "line": "#3D9EFF"
        },
        "neutral": {
          "fill": "#1A2027",
          "edge": "#64696F",
          "line": "#222932"
        },
        "success": {
          "fill": "#1A2027",
          "edge": "#3FBF7F",
          "line": "#3FBF7F"
        },
        "warning": {
          "fill": "#1A2027",
          "edge": "#F0B54A",
          "line": "#F0B54A"
        },
        "danger": {
          "fill": "#1A2027",
          "edge": "#F2556B",
          "line": "#F2556B"
        }
      },
      "learning": "#F0B54A",
      "no_further": "#676D75",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#3D9EFF",
              "ink": "#0C0F13"
            },
            "pressed": {
              "fill": "#3990E8",
              "ink": "#0C0F13"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            },
            "pressed": {
              "fill": "#353C45",
              "ink": "#E6EBF1"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "success": {
            "normal": {
              "fill": "#3FBF7F",
              "ink": "#000000"
            },
            "pressed": {
              "fill": "#39AC73",
              "ink": "#000000"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "warning": {
            "normal": {
              "fill": "#F0B54A",
              "ink": "#000000"
            },
            "pressed": {
              "fill": "#D8A343",
              "ink": "#000000"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "danger": {
            "normal": {
              "fill": "#F2556B",
              "ink": "#000000"
            },
            "pressed": {
              "fill": "#DA4D61",
              "ink": "#000000"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#1D344C",
              "ink": "#3D9EFF"
            },
            "pressed": {
              "fill": "#203E5D",
              "ink": "#3D9EFF"
            },
            "disabled": {
              "fill": "#1D344C",
              "ink": "#3D9EFF"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            },
            "pressed": {
              "fill": "#353C45",
              "ink": "#E6EBF1"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "success": {
            "normal": {
              "fill": "#1D3B33",
              "ink": "#3FBF7F"
            },
            "pressed": {
              "fill": "#20483A",
              "ink": "#3FBF7F"
            },
            "disabled": {
              "fill": "#1D3B33",
              "ink": "#3FBF7F"
            }
          },
          "warning": {
            "normal": {
              "fill": "#403928",
              "ink": "#F0B54A"
            },
            "pressed": {
              "fill": "#51452B",
              "ink": "#F0B54A"
            },
            "disabled": {
              "fill": "#403928",
              "ink": "#F0B54A"
            }
          },
          "danger": {
            "normal": {
              "fill": "#41252F",
              "ink": "#F36679"
            },
            "pressed": {
              "fill": "#522B36",
              "ink": "#F36679"
            },
            "disabled": {
              "fill": "#41252F",
              "ink": "#F36679"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#3D9EFF",
              "line": "#3D9EFF"
            },
            "pressed": {
              "fill": "#192736",
              "ink": "#3D9EFF",
              "line": "#3D9EFF"
            },
            "disabled": {
              "ink": "#3D9EFF",
              "line": "#3D9EFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#E6EBF1",
              "line": "#36404C"
            },
            "pressed": {
              "fill": "#292E34",
              "ink": "#E6EBF1",
              "line": "#36404C"
            },
            "disabled": {
              "ink": "#E6EBF1",
              "line": "#36404C"
            }
          },
          "success": {
            "normal": {
              "ink": "#3FBF7F",
              "line": "#3FBF7F"
            },
            "pressed": {
              "fill": "#192A29",
              "ink": "#3FBF7F",
              "line": "#3FBF7F"
            },
            "disabled": {
              "ink": "#3FBF7F",
              "line": "#3FBF7F"
            }
          },
          "warning": {
            "normal": {
              "ink": "#F0B54A",
              "line": "#F0B54A"
            },
            "pressed": {
              "fill": "#2A2924",
              "ink": "#F0B54A",
              "line": "#F0B54A"
            },
            "disabled": {
              "ink": "#F0B54A",
              "line": "#F0B54A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F2556B",
              "line": "#F2556B"
            },
            "pressed": {
              "fill": "#2B1F27",
              "ink": "#F2556B",
              "line": "#F2556B"
            },
            "disabled": {
              "ink": "#F2556B",
              "line": "#F2556B"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#3D9EFF"
            },
            "pressed": {
              "fill": "#192736",
              "ink": "#3D9EFF"
            },
            "disabled": {
              "ink": "#3D9EFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#E6EBF1"
            },
            "pressed": {
              "fill": "#292E34",
              "ink": "#E6EBF1"
            },
            "disabled": {
              "ink": "#E6EBF1"
            }
          },
          "success": {
            "normal": {
              "ink": "#3FBF7F"
            },
            "pressed": {
              "fill": "#192A29",
              "ink": "#3FBF7F"
            },
            "disabled": {
              "ink": "#3FBF7F"
            }
          },
          "warning": {
            "normal": {
              "ink": "#F0B54A"
            },
            "pressed": {
              "fill": "#2A2924",
              "ink": "#F0B54A"
            },
            "disabled": {
              "ink": "#F0B54A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F2556B"
            },
            "pressed": {
              "fill": "#2B1F27",
              "ink": "#F2556B"
            },
            "disabled": {
              "ink": "#F2556B"
            }
          }
        }
      }
    },
    "surface": {
      "ground": "#1A2027",
      "text": "#E6EBF1",
      "muted": "#8A95A5",
      "tone_text": {
        "primary": "#3D9EFF",
        "neutral": "#8A95A5",
        "success": "#3FBF7F",
        "warning": "#F0B54A",
        "danger": "#F2556B"
      },
      "tone_mark": {
        "primary": "#3D9EFF",
        "neutral": "#8A95A5",
        "success": "#3FBF7F",
        "warning": "#F0B54A",
        "danger": "#F2556B"
      },
      "outline": "#727981",
      "outline_faint": "#4A535D",
      "outline_faintest": "#36404C",
      "dividing_line": "#2A333D",
      "picker_line": "#2D3640",
      "focus": "#3D9EFF",
      "held_fill": "#1F3449",
      "row_pressed": "#2C3239",
      "lightly_pressed": "#2A3037",
      "card": {
        "fill": "#1A2027",
        "ink": "#E6EBF1",
        "line": "#36404C"
      },
      "card_pressed": "#2E343B",
      "list": {
        "window": {
          "fill": "#213952",
          "text": "#E6EBF1",
          "danger": "#F58897",
          "detail": "#A1AAB7",
          "chosen": "#3D9EFF",
          "icon": {
            "primary": "#3D9EFF",
            "neutral": "#3D9EFF",
            "success": "#3FBF7F",
            "warning": "#F0B54A",
            "danger": "#F2556B"
          }
        },
        "beside": {
          "text": "#E6EBF1",
          "danger": "#F2556B",
          "detail": "#8A95A5",
          "chosen": "#3D9EFF",
          "icon": {
            "primary": "#3D9EFF",
            "neutral": "#8A95A5",
            "success": "#3FBF7F",
            "warning": "#F0B54A",
            "danger": "#F2556B"
          },
          "farthest": {
            "text": "#989DA4",
            "danger": "#9F4051",
            "detail": "#5F6875",
            "chosen": "#2F6EAC",
            "icon": {
              "primary": "#2F6EAC",
              "neutral": "#5F6875",
              "success": "#30825D",
              "warning": "#9E7C3C",
              "danger": "#9F4051"
            }
          }
        }
      },
      "wheel": {
        "ink": "#E6EBF1",
        "line": "#36404C",
        "next": "#656E7B",
        "farthest": "#525A66",
        "fading": [
          "#8A95A5",
          "#848F9E",
          "#7E8998",
          "#798392",
          "#737D8B",
          "#6E7785",
          "#68717F",
          "#626C78",
          "#5D6672",
          "#57606C",
          "#525A66"
        ]
      },
      "alert": {
        "primary": {
          "fill": "#1E3145",
          "icon": "#3D9EFF",
          "title": "#E6EBF1",
          "text": "#C8D0D8",
          "close": "#959FAE"
        },
        "neutral": {
          "fill": "#293038",
          "icon": "#8A95A5",
          "title": "#E6EBF1",
          "text": "#CACFD6",
          "close": "#959FAE"
        },
        "success": {
          "fill": "#1F3633",
          "icon": "#3FBF7F",
          "title": "#E6EBF1",
          "text": "#C9D0D5",
          "close": "#959FAE"
        },
        "warning": {
          "fill": "#37342B",
          "icon": "#F0B54A",
          "title": "#E6EBF1",
          "text": "#CCD0D4",
          "close": "#959FAE"
        },
        "danger": {
          "fill": "#382730",
          "icon": "#F2556B",
          "title": "#E6EBF1",
          "text": "#CCCED5",
          "close": "#8A95A5"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#223E5A",
          "ink": "#63B1FF"
        },
        "neutral": {
          "fill": "#222932",
          "ink": "#E6EBF1"
        },
        "success": {
          "fill": "#22463C",
          "ink": "#52C58B"
        },
        "warning": {
          "fill": "#4D432F",
          "ink": "#F0B54A"
        },
        "danger": {
          "fill": "#4D2C37",
          "ink": "#F47788"
        }
      },
      "art": {
        "fill": "#223E5A",
        "ink": "#3D9EFF"
      },
      "past_bar": {
        "primary": "#295888",
        "neutral": "#4C545F",
        "success": "#2A674E",
        "warning": "#7A6336",
        "danger": "#7B3745"
      },
      "area": {
        "primary": "#223E5A",
        "neutral": "#343C45",
        "success": "#22463C",
        "warning": "#4D432F",
        "danger": "#4D2C37"
      },
      "level_fill": {
        "primary": "#20364D",
        "success": "#203C36"
      },
      "horizon": {
        "sky": "#295888",
        "ground": "#464C53",
        "on_sky": "#E6EBF1",
        "on_ground": "#E6EBF1",
        "wings": "#F0B54A"
      },
      "near_area": "#554930",
      "presence_icon": "#151A20",
      "shares": [
        "#3D9EFF",
        "#3FBF7F",
        "#F0B54A",
        "#F2556B",
        "#8A95A5",
        "#2E669E",
        "#2F7858",
        "#90723B",
        "#913E4D",
        "#58616D"
      ],
      "knob": {
        "fill": "#222932",
        "notch": "#E6EBF1",
        "line": "#3D444C"
      },
      "cell": {
        "off": {
          "fill": "#222932",
          "line": "#36404C",
          "bar": "#8A95A5",
          "rest": "#3C444E",
          "ink": "#8A95A5",
          "ring": "#3D9EFF"
        },
        "on": {
          "primary": {
            "line": "#3D9EFF",
            "fill": [
              "#2C5784",
              "#2E5E90",
              "#30659C",
              "#316CA8",
              "#3373B5",
              "#347AC1",
              "#3681CD",
              "#3888DA",
              "#398FE6",
              "#3B96F2",
              "#3D9EFF"
            ],
            "ink": [
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#F5F7F9",
              "#000000",
              "#171819",
              "#171819",
              "#171819",
              "#171819",
              "#2E2F31"
            ],
            "rest": [
              "#6383A4",
              "#6588AD",
              "#668DB5",
              "#6792BD",
              "#6D9AC9",
              "#255688",
              "#2D6297",
              "#2F67A1",
              "#2F6CA9",
              "#3171B1",
              "#397DC2"
            ],
            "ring": [
              "#63B1FF",
              "#77BBFF",
              "#8AC4FF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#13304D",
              "#13304D",
              "#194066",
              "#194066",
              "#1F4F80"
            ]
          },
          "neutral": {
            "line": "#8A95A5",
            "fill": [
              "#4B5460",
              "#515A66",
              "#58616D",
              "#5E6774",
              "#646E7B",
              "#6A7482",
              "#717B89",
              "#778190",
              "#7D8897",
              "#838E9E",
              "#8A95A5"
            ],
            "ink": [
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#EDF1F5",
              "#FAFBFC",
              "#000000",
              "#171819",
              "#171819",
              "#171819",
              "#171819"
            ],
            "rest": [
              "#79818B",
              "#7D858F",
              "#828A94",
              "#868E99",
              "#8D959F",
              "#959CA6",
              "#505760",
              "#5B626D",
              "#5F6772",
              "#636B77",
              "#68707B"
            ],
            "ring": [
              "#50A7FF",
              "#63B1FF",
              "#77BBFF",
              "#8AC4FF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#13304D",
              "#13304D",
              "#194066",
              "#194066"
            ]
          },
          "success": {
            "line": "#3FBF7F",
            "fill": [
              "#2D6550",
              "#2F6E55",
              "#31775A",
              "#32805E",
              "#348963",
              "#369267",
              "#389B6C",
              "#39A471",
              "#3BAD75",
              "#3DB67A",
              "#3FBF7F"
            ],
            "ink": [
              "#E6EBF1",
              "#E6EBF1",
              "#E8EDF2",
              "#F7F9FA",
              "#000000",
              "#171819",
              "#171819",
              "#171819",
              "#2E2F31",
              "#2E2F31",
              "#2E2F31"
            ],
            "rest": [
              "#648D80",
              "#659383",
              "#679A87",
              "#6DA48C",
              "#256046",
              "#2D6E50",
              "#2F7454",
              "#2F7A57",
              "#388861",
              "#398E65",
              "#3A9468"
            ],
            "ring": [
              "#77BBFF",
              "#8AC4FF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#13304D",
              "#194066",
              "#194066",
              "#194066",
              "#1F4F80",
              "#1F4F80"
            ]
          },
          "warning": {
            "line": "#F0B54A",
            "fill": [
              "#74613B",
              "#80693D",
              "#8D713E",
              "#997A3F",
              "#A58241",
              "#B28B42",
              "#BE9344",
              "#CA9B45",
              "#D7A447",
              "#E3AC48",
              "#F0B54A"
            ],
            "ink": [
              "#E6EBF1",
              "#EBEFF3",
              "#FFFFFF",
              "#171819",
              "#171819",
              "#171819",
              "#2E2F31",
              "#2E2F31",
              "#2E2F31",
              "#454749",
              "#454749"
            ],
            "rest": [
              "#968A71",
              "#A09173",
              "#AF9B77",
              "#725D34",
              "#7B6335",
              "#846936",
              "#93753F",
              "#9C7B3F",
              "#A58141",
              "#B48E48",
              "#BD944A"
            ],
            "ring": [
              "#8AC4FF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#194066",
              "#194066",
              "#194066",
              "#1F4F80",
              "#1F4F80",
              "#255F99",
              "#255F99"
            ]
          },
          "danger": {
            "line": "#F2556B",
            "fill": [
              "#753A48",
              "#813D4C",
              "#8E3F4F",
              "#9A4253",
              "#A74556",
              "#B34759",
              "#C04A5D",
              "#CC4D60",
              "#D94F64",
              "#E55267",
              "#F2556B"
            ],
            "ink": [
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#EBEFF3",
              "#F7F9FA",
              "#000000",
              "#171819",
              "#171819",
              "#171819"
            ],
            "rest": [
              "#966F7A",
              "#9F717D",
              "#A8727F",
              "#B07482",
              "#B97684",
              "#C37987",
              "#D07E8C",
              "#8F3644",
              "#9F3F4E",
              "#A84150",
              "#B14353"
            ],
            "ring": [
              "#3D9EFF",
              "#50A7FF",
              "#63B1FF",
              "#77BBFF",
              "#8AC4FF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#13304D",
              "#13304D",
              "#194066"
            ]
          }
        }
      },
      "keys": {
        "white": "#DADFE5",
        "black": "#32373D",
        "line": "#51565C",
        "down": "#3D9EFF",
        "mark_white": "#317FCC",
        "mark_black": "#3D9EFF",
        "ink_white": "#535A63",
        "ink_down": "#0C0F13",
        "gone_white": "#5E636A",
        "gone_black": "#23292F"
      },
      "cards": {
        "face": "#EEF0F3",
        "line": "#B6B9BD",
        "black": "#32373D",
        "red": "#AA3C4B",
        "back": "#317FCC",
        "back_mark": "#78A9DA",
        "place": "#4A535D"
      },
      "fader_cap": {
        "primary": {
          "fill": "#1A2027",
          "edge": "#3D9EFF",
          "line": "#3D9EFF"
        },
        "neutral": {
          "fill": "#1A2027",
          "edge": "#64696F",
          "line": "#222932"
        },
        "success": {
          "fill": "#1A2027",
          "edge": "#3FBF7F",
          "line": "#3FBF7F"
        },
        "warning": {
          "fill": "#1A2027",
          "edge": "#F0B54A",
          "line": "#F0B54A"
        },
        "danger": {
          "fill": "#1A2027",
          "edge": "#F2556B",
          "line": "#F2556B"
        }
      },
      "learning": "#F0B54A",
      "no_further": "#676D75",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#3D9EFF",
              "ink": "#0C0F13"
            },
            "pressed": {
              "fill": "#3990E8",
              "ink": "#0C0F13"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            },
            "pressed": {
              "fill": "#353C45",
              "ink": "#E6EBF1"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "success": {
            "normal": {
              "fill": "#3FBF7F",
              "ink": "#000000"
            },
            "pressed": {
              "fill": "#39AC73",
              "ink": "#000000"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "warning": {
            "normal": {
              "fill": "#F0B54A",
              "ink": "#000000"
            },
            "pressed": {
              "fill": "#D8A343",
              "ink": "#000000"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "danger": {
            "normal": {
              "fill": "#F2556B",
              "ink": "#000000"
            },
            "pressed": {
              "fill": "#DA4D61",
              "ink": "#000000"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#213952",
              "ink": "#50A7FF"
            },
            "pressed": {
              "fill": "#254463",
              "ink": "#50A7FF"
            },
            "disabled": {
              "fill": "#213952",
              "ink": "#50A7FF"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            },
            "pressed": {
              "fill": "#353C45",
              "ink": "#E6EBF1"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "success": {
            "normal": {
              "fill": "#213F38",
              "ink": "#3FBF7F"
            },
            "pressed": {
              "fill": "#244B3F",
              "ink": "#3FBF7F"
            },
            "disabled": {
              "fill": "#213F38",
              "ink": "#3FBF7F"
            }
          },
          "warning": {
            "normal": {
              "fill": "#443D2E",
              "ink": "#F0B54A"
            },
            "pressed": {
              "fill": "#554930",
              "ink": "#F0B54A"
            },
            "disabled": {
              "fill": "#443D2E",
              "ink": "#F0B54A"
            }
          },
          "danger": {
            "normal": {
              "fill": "#452A34",
              "ink": "#F47788"
            },
            "pressed": {
              "fill": "#56313C",
              "ink": "#F47788"
            },
            "disabled": {
              "fill": "#452A34",
              "ink": "#F47788"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#3D9EFF",
              "line": "#3D9EFF"
            },
            "pressed": {
              "fill": "#1D2C3C",
              "ink": "#3D9EFF",
              "line": "#3D9EFF"
            },
            "disabled": {
              "ink": "#3D9EFF",
              "line": "#3D9EFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#E6EBF1",
              "line": "#36404C"
            },
            "pressed": {
              "fill": "#2E343B",
              "ink": "#E6EBF1",
              "line": "#36404C"
            },
            "disabled": {
              "ink": "#E6EBF1",
              "line": "#36404C"
            }
          },
          "success": {
            "normal": {
              "ink": "#3FBF7F",
              "line": "#3FBF7F"
            },
            "pressed": {
              "fill": "#1D2F2F",
              "ink": "#3FBF7F",
              "line": "#3FBF7F"
            },
            "disabled": {
              "ink": "#3FBF7F",
              "line": "#3FBF7F"
            }
          },
          "warning": {
            "normal": {
              "ink": "#F0B54A",
              "line": "#F0B54A"
            },
            "pressed": {
              "fill": "#2F2E2A",
              "ink": "#F0B54A",
              "line": "#F0B54A"
            },
            "disabled": {
              "ink": "#F0B54A",
              "line": "#F0B54A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F2556B",
              "line": "#F2556B"
            },
            "pressed": {
              "fill": "#2F252D",
              "ink": "#F2556B",
              "line": "#F2556B"
            },
            "disabled": {
              "ink": "#F2556B",
              "line": "#F2556B"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#3D9EFF"
            },
            "pressed": {
              "fill": "#1D2C3C",
              "ink": "#3D9EFF"
            },
            "disabled": {
              "ink": "#3D9EFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#E6EBF1"
            },
            "pressed": {
              "fill": "#2E343B",
              "ink": "#E6EBF1"
            },
            "disabled": {
              "ink": "#E6EBF1"
            }
          },
          "success": {
            "normal": {
              "ink": "#3FBF7F"
            },
            "pressed": {
              "fill": "#1D2F2F",
              "ink": "#3FBF7F"
            },
            "disabled": {
              "ink": "#3FBF7F"
            }
          },
          "warning": {
            "normal": {
              "ink": "#F0B54A"
            },
            "pressed": {
              "fill": "#2F2E2A",
              "ink": "#F0B54A"
            },
            "disabled": {
              "ink": "#F0B54A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F2556B"
            },
            "pressed": {
              "fill": "#2F252D",
              "ink": "#F2556B"
            },
            "disabled": {
              "ink": "#F2556B"
            }
          }
        }
      }
    },
    "raised": {
      "ground": "#222932",
      "text": "#E6EBF1",
      "muted": "#8A95A5",
      "tone_text": {
        "primary": "#3D9EFF",
        "neutral": "#8A95A5",
        "success": "#3FBF7F",
        "warning": "#F0B54A",
        "danger": "#F36679"
      },
      "tone_mark": {
        "primary": "#3D9EFF",
        "neutral": "#8A95A5",
        "success": "#3FBF7F",
        "warning": "#F0B54A",
        "danger": "#F2556B"
      },
      "outline": "#727981",
      "outline_faint": "#5E666F",
      "outline_faintest": "#4A535D",
      "dividing_line": "#2E3641",
      "picker_line": "#303944",
      "focus": "#3D9EFF",
      "held_fill": "#263B52",
      "row_pressed": "#333A43",
      "lightly_pressed": "#313841",
      "card": {
        "fill": "#1A2027",
        "ink": "#E6EBF1",
        "line": "#36404C"
      },
      "card_pressed": "#2E343B",
      "list": {
        "window": {
          "fill": "#27405B",
          "text": "#E6EBF1",
          "danger": "#F58897",
          "detail": "#A1AAB7",
          "chosen": "#3D9EFF",
          "icon": {
            "primary": "#3D9EFF",
            "neutral": "#3D9EFF",
            "success": "#3FBF7F",
            "warning": "#F0B54A",
            "danger": "#F2556B"
          }
        },
        "beside": {
          "text": "#E6EBF1",
          "danger": "#F36679",
          "detail": "#8A95A5",
          "chosen": "#3D9EFF",
          "icon": {
            "primary": "#3D9EFF",
            "neutral": "#8A95A5",
            "success": "#3FBF7F",
            "warning": "#F0B54A",
            "danger": "#F2556B"
          },
          "farthest": {
            "text": "#9BA1A8",
            "danger": "#A34E5E",
            "detail": "#626B79",
            "chosen": "#3271B1",
            "icon": {
              "primary": "#3271B1",
              "neutral": "#626B79",
              "success": "#338661",
              "warning": "#A17F40",
              "danger": "#A24455"
            }
          }
        }
      },
      "wheel": {
        "ink": "#E6EBF1",
        "line": "#36404C",
        "next": "#67717F",
        "farthest": "#565F6B",
        "fading": [
          "#8A95A5",
          "#848F9F",
          "#7F8A99",
          "#7A8493",
          "#757F8E",
          "#707A88",
          "#6A7482",
          "#656F7C",
          "#606977",
          "#5B6471",
          "#565F6B"
        ]
      },
      "alert": {
        "primary": {
          "fill": "#25394E",
          "icon": "#3D9EFF",
          "title": "#E6EBF1",
          "text": "#CAD1D9",
          "close": "#A1AAB7"
        },
        "neutral": {
          "fill": "#303842",
          "icon": "#8A95A5",
          "title": "#E6EBF1",
          "text": "#CBD1D7",
          "close": "#A1AAB7"
        },
        "success": {
          "fill": "#263E3C",
          "icon": "#3FBF7F",
          "title": "#E6EBF1",
          "text": "#CAD2D6",
          "close": "#A1AAB7"
        },
        "warning": {
          "fill": "#3E3C35",
          "icon": "#F0B54A",
          "title": "#E6EBF1",
          "text": "#CDD1D5",
          "close": "#A1AAB7"
        },
        "danger": {
          "fill": "#3F2F39",
          "icon": "#F2556B",
          "title": "#E6EBF1",
          "text": "#CDCFD6",
          "close": "#959FAE"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#284563",
          "ink": "#77BBFF"
        },
        "neutral": {
          "fill": "#222932",
          "ink": "#E6EBF1"
        },
        "success": {
          "fill": "#284D44",
          "ink": "#65CB98"
        },
        "warning": {
          "fill": "#534A37",
          "ink": "#F0B54A"
        },
        "danger": {
          "fill": "#53333F",
          "ink": "#F58897"
        }
      },
      "art": {
        "fill": "#284563",
        "ink": "#3D9EFF"
      },
      "past_bar": {
        "primary": "#2E5D8E",
        "neutral": "#505965",
        "success": "#2F6C54",
        "warning": "#7E683C",
        "danger": "#7F3C4B"
      },
      "area": {
        "primary": "#284563",
        "neutral": "#3A424D",
        "success": "#284D44",
        "warning": "#534A37",
        "danger": "#53333F"
      },
      "level_fill": {
        "primary": "#263E56",
        "success": "#27443F"
      },
      "horizon": {
        "sky": "#2E5D8E",
        "ground": "#4D535C",
        "on_sky": "#E6EBF1",
        "on_ground": "#E6EBF1",
        "wings": "#F0B54A"
      },
      "near_area": "#5B5038",
      "presence_icon": "#151A20",
      "shares": [
        "#3D9EFF",
        "#3FBF7F",
        "#F0B54A",
        "#F2556B",
        "#8A95A5",
        "#316AA3",
        "#327C5D",
        "#947640",
        "#954252",
        "#5C6572"
      ],
      "knob": {
        "fill": "#353C45",
        "notch": "#E6EBF1",
        "line": "#4D545D"
      },
      "cell": {
        "off": {
          "fill": "#353C45",
          "line": "#4A535D",
          "bar": "#8A95A5",
          "rest": "#4A525D",
          "ink": "#A1AAB7",
          "ring": "#3D9EFF"
        },
        "on": {
          "primary": {
            "line": "#3D9EFF",
            "fill": [
              "#38638F",
              "#38699A",
              "#396EA5",
              "#3974B0",
              "#3A7ABC",
              "#3A80C7",
              "#3B86D2",
              "#3B8CDD",
              "#3C92E8",
              "#3C98F3",
              "#3D9EFF"
            ],
            "ink": [
              "#E6EBF1",
              "#E6EBF1",
              "#EBEFF3",
              "#F5F7F9",
              "#000000",
              "#000000",
              "#171819",
              "#171819",
              "#171819",
              "#2E2F31",
              "#2E2F31"
            ],
            "rest": [
              "#6C8BAC",
              "#6C90B4",
              "#6E94BC",
              "#719BC5",
              "#295684",
              "#295A8C",
              "#31659B",
              "#316AA3",
              "#316EAA",
              "#3879B9",
              "#397DC2"
            ],
            "ring": [
              "#77BBFF",
              "#8AC4FF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#13304D",
              "#13304D",
              "#194066",
              "#194066",
              "#194066",
              "#1F4F80"
            ]
          },
          "neutral": {
            "line": "#8A95A5",
            "fill": [
              "#575F6B",
              "#5C6471",
              "#616A76",
              "#666F7C",
              "#6B7482",
              "#707A88",
              "#757F8D",
              "#7A8493",
              "#7F8A99",
              "#848F9F",
              "#8A95A5"
            ],
            "ink": [
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#F0F3F6",
              "#FAFBFC",
              "#000000",
              "#171819",
              "#171819",
              "#171819",
              "#171819",
              "#171819"
            ],
            "rest": [
              "#818993",
              "#858C97",
              "#88909A",
              "#8F96A0",
              "#959CA6",
              "#4F5660",
              "#59616B",
              "#5D646F",
              "#606873",
              "#646C77",
              "#68707B"
            ],
            "ring": [
              "#77BBFF",
              "#8AC4FF",
              "#9ECEFF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#13304D",
              "#13304D",
              "#194066",
              "#194066",
              "#194066"
            ]
          },
          "success": {
            "line": "#3FBF7F",
            "fill": [
              "#39705C",
              "#39785F",
              "#3A8063",
              "#3A8766",
              "#3B8F6A",
              "#3C976D",
              "#3C9F71",
              "#3DA774",
              "#3DAF78",
              "#3EB77B",
              "#3FBF7F"
            ],
            "ink": [
              "#E6EBF1",
              "#EDF1F5",
              "#FAFBFC",
              "#000000",
              "#171819",
              "#171819",
              "#171819",
              "#2E2F31",
              "#2E2F31",
              "#2E2F31",
              "#2E2F31"
            ],
            "rest": [
              "#6C9488",
              "#6F9C8C",
              "#73A490",
              "#295F48",
              "#316C52",
              "#317154",
              "#317757",
              "#398360",
              "#398963",
              "#3A8F65",
              "#3A9468"
            ],
            "ring": [
              "#8AC4FF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#13304D",
              "#13304D",
              "#194066",
              "#194066",
              "#1F4F80",
              "#1F4F80",
              "#1F4F80"
            ]
          },
          "warning": {
            "line": "#F0B54A",
            "fill": [
              "#7F6C47",
              "#8B7347",
              "#967A47",
              "#A18247",
              "#AC8948",
              "#B79048",
              "#C39748",
              "#CE9F49",
              "#D9A649",
              "#E4AD49",
              "#F0B54A"
            ],
            "ink": [
              "#F0F3F6",
              "#000000",
              "#171819",
              "#171819",
              "#171819",
              "#2E2F31",
              "#2E2F31",
              "#2E2F31",
              "#2E2F31",
              "#454749",
              "#454749"
            ],
            "rest": [
              "#A0947B",
              "#625132",
              "#705D3A",
              "#78633A",
              "#80683A",
              "#8E7342",
              "#977842",
              "#9E7E42",
              "#A68342",
              "#B58F49",
              "#BD944A"
            ],
            "ring": [
              "#9ECEFF",
              "#13304D",
              "#13304D",
              "#13304D",
              "#194066",
              "#194066",
              "#1F4F80",
              "#1F4F80",
              "#1F4F80",
              "#255F99",
              "#255F99"
            ]
          },
          "danger": {
            "line": "#F2556B",
            "fill": [
              "#804654",
              "#8B4756",
              "#974958",
              "#A24A5B",
              "#AD4C5D",
              "#B94D5F",
              "#C44F61",
              "#CF5064",
              "#DB5266",
              "#E65368",
              "#F2556B"
            ],
            "ink": [
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#E6EBF1",
              "#EBEFF3",
              "#F5F7F9",
              "#000000",
              "#000000",
              "#171819",
              "#171819",
              "#171819"
            ],
            "rest": [
              "#9E7783",
              "#A67884",
              "#AE7985",
              "#B67A88",
              "#BF7C8A",
              "#CB808D",
              "#8A3844",
              "#913846",
              "#A1414F",
              "#A84251",
              "#B14353"
            ],
            "ring": [
              "#63B1FF",
              "#77BBFF",
              "#77BBFF",
              "#8AC4FF",
              "#9ECEFF",
              "#B1D8FF",
              "#13304D",
              "#13304D",
              "#13304D",
              "#13304D",
              "#194066"
            ]
          }
        }
      },
      "keys": {
        "white": "#DADFE5",
        "black": "#32373D",
        "line": "#51565C",
        "down": "#3D9EFF",
        "mark_white": "#317FCC",
        "mark_black": "#3D9EFF",
        "ink_white": "#535A63",
        "ink_down": "#0C0F13",
        "gone_white": "#636971",
        "gone_black": "#282E36"
      },
      "cards": {
        "face": "#EEF0F3",
        "line": "#B6B9BD",
        "black": "#32373D",
        "red": "#AA3C4B",
        "back": "#317FCC",
        "back_mark": "#78A9DA",
        "place": "#5E666F"
      },
      "fader_cap": {
        "primary": {
          "fill": "#1A2027",
          "edge": "#3D9EFF",
          "line": "#3D9EFF"
        },
        "neutral": {
          "fill": "#1A2027",
          "edge": "#7A7E84",
          "line": "#222932"
        },
        "success": {
          "fill": "#1A2027",
          "edge": "#3FBF7F",
          "line": "#3FBF7F"
        },
        "warning": {
          "fill": "#1A2027",
          "edge": "#F0B54A",
          "line": "#F0B54A"
        },
        "danger": {
          "fill": "#1A2027",
          "edge": "#F2556B",
          "line": "#F2556B"
        }
      },
      "learning": "#F0B54A",
      "no_further": "#676D75",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#3D9EFF",
              "ink": "#0C0F13"
            },
            "pressed": {
              "fill": "#3990E8",
              "ink": "#0C0F13"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            },
            "pressed": {
              "fill": "#353C45",
              "ink": "#E6EBF1"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "success": {
            "normal": {
              "fill": "#3FBF7F",
              "ink": "#000000"
            },
            "pressed": {
              "fill": "#39AC73",
              "ink": "#000000"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "warning": {
            "normal": {
              "fill": "#F0B54A",
              "ink": "#000000"
            },
            "pressed": {
              "fill": "#D8A343",
              "ink": "#000000"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "danger": {
            "normal": {
              "fill": "#F2556B",
              "ink": "#000000"
            },
            "pressed": {
              "fill": "#DA4D61",
              "ink": "#000000"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#27405B",
              "ink": "#63B1FF"
            },
            "pressed": {
              "fill": "#2D4B6B",
              "ink": "#63B1FF"
            },
            "disabled": {
              "fill": "#27405B",
              "ink": "#63B1FF"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            },
            "pressed": {
              "fill": "#353C45",
              "ink": "#E6EBF1"
            },
            "disabled": {
              "fill": "#222932",
              "ink": "#E6EBF1"
            }
          },
          "success": {
            "normal": {
              "fill": "#274741",
              "ink": "#52C58B"
            },
            "pressed": {
              "fill": "#2B5348",
              "ink": "#52C58B"
            },
            "disabled": {
              "fill": "#274741",
              "ink": "#52C58B"
            }
          },
          "warning": {
            "normal": {
              "fill": "#4B4536",
              "ink": "#F0B54A"
            },
            "pressed": {
              "fill": "#5B5038",
              "ink": "#F0B54A"
            },
            "disabled": {
              "fill": "#4B4536",
              "ink": "#F0B54A"
            }
          },
          "danger": {
            "normal": {
              "fill": "#4B313D",
              "ink": "#F58897"
            },
            "pressed": {
              "fill": "#5C3946",
              "ink": "#F58897"
            },
            "disabled": {
              "fill": "#4B313D",
              "ink": "#F58897"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#3D9EFF",
              "line": "#3D9EFF"
            },
            "pressed": {
              "fill": "#243446",
              "ink": "#3D9EFF",
              "line": "#3D9EFF"
            },
            "disabled": {
              "ink": "#3D9EFF",
              "line": "#3D9EFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#E6EBF1",
              "line": "#36404C"
            },
            "pressed": {
              "fill": "#353C45",
              "ink": "#E6EBF1",
              "line": "#36404C"
            },
            "disabled": {
              "ink": "#E6EBF1",
              "line": "#36404C"
            }
          },
          "success": {
            "normal": {
              "ink": "#3FBF7F",
              "line": "#3FBF7F"
            },
            "pressed": {
              "fill": "#243839",
              "ink": "#3FBF7F",
              "line": "#3FBF7F"
            },
            "disabled": {
              "ink": "#3FBF7F",
              "line": "#3FBF7F"
            }
          },
          "warning": {
            "normal": {
              "ink": "#F0B54A",
              "line": "#F0B54A"
            },
            "pressed": {
              "fill": "#363734",
              "ink": "#F0B54A",
              "line": "#F0B54A"
            },
            "disabled": {
              "ink": "#F0B54A",
              "line": "#F0B54A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F36679",
              "line": "#F2556B"
            },
            "pressed": {
              "fill": "#362F39",
              "ink": "#F36679",
              "line": "#F2556B"
            },
            "disabled": {
              "ink": "#F36679",
              "line": "#F2556B"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#3D9EFF"
            },
            "pressed": {
              "fill": "#243446",
              "ink": "#3D9EFF"
            },
            "disabled": {
              "ink": "#3D9EFF"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#E6EBF1"
            },
            "pressed": {
              "fill": "#353C45",
              "ink": "#E6EBF1"
            },
            "disabled": {
              "ink": "#E6EBF1"
            }
          },
          "success": {
            "normal": {
              "ink": "#3FBF7F"
            },
            "pressed": {
              "fill": "#243839",
              "ink": "#3FBF7F"
            },
            "disabled": {
              "ink": "#3FBF7F"
            }
          },
          "warning": {
            "normal": {
              "ink": "#F0B54A"
            },
            "pressed": {
              "fill": "#363734",
              "ink": "#F0B54A"
            },
            "disabled": {
              "ink": "#F0B54A"
            }
          },
          "danger": {
            "normal": {
              "ink": "#F36679"
            },
            "pressed": {
              "fill": "#362F39",
              "ink": "#F36679"
            },
            "disabled": {
              "ink": "#F36679"
            }
          }
        }
      }
    }
  },
  "track_empty": "#222932",
  "anywhere": {
    "scrim": {
      "color": "#000000",
      "percent": 65
    },
    "toast": {
      "fill": "#1A2027",
      "ink": "#E6EBF1",
      "line": "#36404C",
      "action": "#3D9EFF",
      "icon": {
        "primary": "#3D9EFF",
        "neutral": "#8A95A5",
        "success": "#3FBF7F",
        "warning": "#F0B54A",
        "danger": "#F2556B"
      }
    },
    "hint": {
      "fill": "#E6EBF1",
      "ink": "#151A20"
    },
    "switch": {
      "on": {
        "fill": "#3D9EFF",
        "knob": "#0C0F13"
      },
      "off": {
        "fill": "#505965",
        "knob": "#1A2027"
      }
    },
    "position_handle": "#E6EBF1",
    "skeleton": {
      "from": "#222932",
      "to": "#474F5B"
    },
    "shade": {
      "color": "#000000",
      "percent": 35,
      "width": 10,
      "down": 3
    },
    "focus_glow": null,
    "thumb_shade": null,
    "tab_shine": null
  }
};
