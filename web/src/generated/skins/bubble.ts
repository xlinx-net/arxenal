// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.
import type { Skin } from "../../core/theme.ts";

export const bubble: Skin = {
  "id": "bubble",
  "name": "Bubble",
  "colors": {
    "background": {
      "color": "#25164F",
      "on": "#FFFFFF"
    },
    "surface": {
      "color": "#3A2776",
      "on": "#FFFFFF"
    },
    "raised": {
      "color": "#55409F",
      "on": "#FFFFFF"
    },
    "primary": {
      "color": "#FFC93C",
      "on": "#3A2500"
    },
    "success": {
      "color": "#62E3A5",
      "on": "#06291A"
    },
    "warning": {
      "color": "#FFA552",
      "on": "#341800"
    },
    "danger": {
      "color": "#FF8494",
      "on": "#3A0009"
    },
    "muted": "#CFC4F5",
    "outline": "#6E5ABF",
    "focus": "#86F3FF"
  },
  "surface": "chunky",
  "track": "solid",
  "thumb": "round",
  "states": {
    "focus": "ring",
    "held_fills": true,
    "pressed_mix": 8,
    "disabled_opa": 40
  },
  "control_round": 100,
  "card_radius": 40,
  "stroke": 4,
  "track_width": 22,
  "density": 106,
  "capitals": false,
  "motion": {
    "quick": 160,
    "normal": 320,
    "slow": 340,
    "springy": true
  },
  "one_bit": false,
  "derived": {
    "background": {
      "ground": "#25164F",
      "text": "#FFFFFF",
      "muted": "#CFC4F5",
      "tone_text": {
        "primary": "#FFC93C",
        "neutral": "#CFC4F5",
        "success": "#62E3A5",
        "warning": "#FFA552",
        "danger": "#FF8494"
      },
      "tone_mark": {
        "primary": "#FFC93C",
        "neutral": "#CFC4F5",
        "success": "#62E3A5",
        "warning": "#FFA552",
        "danger": "#FF8494"
      },
      "outline": "#6E5ABF",
      "outline_faint": "#6E5ABF",
      "outline_faintest": "#6E5ABF",
      "dividing_line": "#503E92",
      "picker_line": "#58459D",
      "focus": "#86F3FF",
      "held_fill": "#34396B",
      "row_pressed": "#36285D",
      "lightly_pressed": "#36285D",
      "card": {
        "fill": "#3A2776",
        "ink": "#FFFFFF",
        "edge": "#24194A"
      },
      "card_pressed": "#493880",
      "list": {
        "window": {
          "fill": "#50394C",
          "text": "#FFFFFF",
          "danger": "#FF909E",
          "detail": "#CFC4F5",
          "chosen": "#FFC93C",
          "icon": {
            "primary": "#FFC93C",
            "neutral": "#FFC93C",
            "success": "#62E3A5",
            "warning": "#FFA552",
            "danger": "#FF8494"
          }
        },
        "beside": {
          "text": "#FFFFFF",
          "danger": "#FF8494",
          "detail": "#CFC4F5",
          "chosen": "#FFC93C",
          "icon": {
            "primary": "#FFC93C",
            "neutral": "#CFC4F5",
            "success": "#62E3A5",
            "warning": "#FFA552",
            "danger": "#FF8494"
          },
          "farthest": {
            "text": "#ACA6BC",
            "danger": "#AC5A79",
            "detail": "#8E81B5",
            "chosen": "#AC8444",
            "icon": {
              "primary": "#AC8444",
              "neutral": "#8E81B5",
              "success": "#4A9584",
              "warning": "#AC6E50",
              "danger": "#AC5A79"
            }
          }
        }
      },
      "wheel": {
        "fill": "#55409F",
        "ink": "#FFFFFF",
        "next": "#968ABE",
        "farthest": "#7A6DA2",
        "fading": [
          "#CFC4F5",
          "#C6BBEC",
          "#BEB2E4",
          "#B5A9DC",
          "#ADA1D3",
          "#A498CB",
          "#9C8FC3",
          "#9387BA",
          "#8B7EB2",
          "#8275AA",
          "#7A6DA2"
        ]
      },
      "alert": {
        "primary": {
          "fill": "#50394C",
          "icon": "#FFC93C",
          "title": "#FFFFFF",
          "text": "#E5E2E5",
          "close": "#CFC4F5"
        },
        "neutral": {
          "fill": "#473870",
          "icon": "#CFC4F5",
          "title": "#FFFFFF",
          "text": "#E4E2EA",
          "close": "#CFC4F5"
        },
        "success": {
          "fill": "#313F60",
          "icon": "#62E3A5",
          "title": "#FFFFFF",
          "text": "#E1E3E8",
          "close": "#CFC4F5"
        },
        "warning": {
          "fill": "#50324F",
          "icon": "#FFA552",
          "title": "#FFFFFF",
          "text": "#E5E1E5",
          "close": "#CFC4F5"
        },
        "danger": {
          "fill": "#502C5C",
          "icon": "#FF8494",
          "title": "#FFFFFF",
          "text": "#E5E0E7",
          "close": "#CFC4F5"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#59404B",
          "ink": "#FFC93C"
        },
        "neutral": {
          "fill": "#55409F",
          "ink": "#FFFFFF"
        },
        "success": {
          "fill": "#334763",
          "ink": "#62E3A5"
        },
        "warning": {
          "fill": "#59384F",
          "ink": "#FFA552"
        },
        "danger": {
          "fill": "#59305F",
          "ink": "#FF909E"
        }
      },
      "art": {
        "fill": "#59404B",
        "ink": "#FFC93C"
      },
      "past_bar": {
        "primary": "#876647",
        "neutral": "#716499",
        "success": "#407275",
        "warning": "#875650",
        "danger": "#87476E"
      },
      "area": {
        "primary": "#59404B",
        "neutral": "#4D3F76",
        "success": "#334763",
        "warning": "#59384F",
        "danger": "#59305F"
      },
      "level_fill": {
        "primary": "#4C364C",
        "success": "#2F3A5E"
      },
      "horizon": {
        "sky": "#876647",
        "ground": "#544975",
        "on_sky": "#FFFFFF",
        "on_ground": "#FFFFFF",
        "wings": "#FFA552"
      },
      "near_area": "#623E4F",
      "presence_icon": "#25164F",
      "shares": [
        "#FFC93C",
        "#62E3A5",
        "#FFA552",
        "#FF8494",
        "#CFC4F5",
        "#9D7944",
        "#47877F",
        "#9D6551",
        "#9D5375",
        "#8376AB"
      ],
      "knob": {
        "fill": "#55409F",
        "notch": "#FFFFFF",
        "line": "#6C5AAC"
      },
      "cell": {
        "off": {
          "fill": "#55409F",
          "line": "#6E5ABF",
          "bar": "#CFC4F5",
          "rest": "#7361B4",
          "ink": "#CFC4F5",
          "ring": "#86F3FF"
        },
        "on": {
          "primary": {
            "line": "#FFC93C",
            "fill": [
              "#997678",
              "#A37F72",
              "#AD876C",
              "#B78F66",
              "#C19760",
              "#CC9F5A",
              "#D6A854",
              "#E0B04E",
              "#EAB848",
              "#F4C042",
              "#FFC93C"
            ],
            "ink": [
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D"
            ],
            "rest": [
              "#6C5354",
              "#7A6158",
              "#816754",
              "#886C50",
              "#977953",
              "#9F7F4F",
              "#A6854B",
              "#AD8B46",
              "#BB9849",
              "#C29E45",
              "#CAA441"
            ],
            "ring": [
              "#86F3FF",
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#366266",
              "#366266",
              "#366266",
              "#366266",
              "#437A80"
            ]
          },
          "neutral": {
            "line": "#CFC4F5",
            "fill": [
              "#8574C1",
              "#8D7CC6",
              "#9484CB",
              "#9B8CD0",
              "#A394D6",
              "#AA9CDB",
              "#B1A4E0",
              "#B9ACE5",
              "#C0B4EA",
              "#C7BCEF",
              "#CFC4F5"
            ],
            "ink": [
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#4D4D4D",
              "#4D4D4D"
            ],
            "rest": [
              "#5E5288",
              "#6B5F93",
              "#706596",
              "#756A9A",
              "#8277A6",
              "#877DA9",
              "#8C83AD",
              "#9188B0",
              "#968EB4",
              "#A39BBF",
              "#A8A1C3"
            ],
            "ring": [
              "#86F3FF",
              "#1B3133",
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#366266",
              "#366266",
              "#366266",
              "#366266"
            ]
          },
          "success": {
            "line": "#62E3A5",
            "fill": [
              "#5A81A1",
              "#5A8AA1",
              "#5B94A2",
              "#5C9EA2",
              "#5DA8A2",
              "#5EB2A3",
              "#5EBBA3",
              "#5FC5A3",
              "#60CFA4",
              "#61D9A4",
              "#62E3A5"
            ],
            "ink": [
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#4D4D4D",
              "#4D4D4D"
            ],
            "rest": [
              "#3F5B71",
              "#476979",
              "#48707A",
              "#49777A",
              "#518581",
              "#528C82",
              "#529382",
              "#529A82",
              "#53A183",
              "#5BAF8A",
              "#5CB68B"
            ],
            "ring": [
              "#86F3FF",
              "#1B3133",
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#366266",
              "#366266",
              "#366266",
              "#366266"
            ]
          },
          "warning": {
            "line": "#FFA552",
            "fill": [
              "#996881",
              "#A36E7C",
              "#AD7477",
              "#B77A73",
              "#C1806E",
              "#CC866A",
              "#D68C65",
              "#E09260",
              "#EA985C",
              "#F49E57",
              "#FFA552"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#333333"
            ],
            "rest": [
              "#6C495B",
              "#734D57",
              "#81595C",
              "#885E59",
              "#8F6255",
              "#976652",
              "#A67256",
              "#AD7653",
              "#B47A50",
              "#BB7E4D",
              "#C28349"
            ],
            "ring": [
              "#86F3FF",
              "#86F3FF",
              "#1B3133",
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#366266",
              "#366266"
            ]
          },
          "danger": {
            "line": "#FF8494",
            "fill": [
              "#995B9B",
              "#A35F9A",
              "#AD639A",
              "#B76799",
              "#C16B98",
              "#CC6F98",
              "#D67397",
              "#E07796",
              "#EA7B96",
              "#F47F95",
              "#FF8494"
            ],
            "ink": [
              "#FFFFFF",
              "#000000",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333"
            ],
            "rest": [
              "#B78CB9",
              "#73436C",
              "#7A466C",
              "#885073",
              "#8F5373",
              "#975673",
              "#9E5972",
              "#A55C71",
              "#B46679",
              "#BB6978",
              "#C26C77"
            ],
            "ring": [
              "#86F3FF",
              "#86F3FF",
              "#86F3FF",
              "#1B3133",
              "#1B3133",
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D"
            ]
          }
        }
      },
      "keys": {
        "white": "#F2F2F5",
        "black": "#433667",
        "line": "#635881",
        "down": "#CCA130",
        "mark_white": "#997924",
        "mark_black": "#FFC93C",
        "ink_white": "#68627B",
        "ink_down": "#3A2500",
        "gone_white": "#6D638A",
        "gone_black": "#302258"
      },
      "cards": {
        "face": "#F9F9FA",
        "line": "#C3BFCE",
        "black": "#433667",
        "red": "#995059",
        "back": "#997924",
        "back_mark": "#BDA975",
        "place": "#6E5ABF"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#CCA130"
        },
        "neutral": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#55409F"
        },
        "success": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#4FB684"
        },
        "warning": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#E6954A"
        },
        "danger": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#FF8494"
        }
      },
      "learning": "#FFA552",
      "no_further": "#9183C1",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#FFC93C",
              "ink": "#3A2500",
              "edge": "#9F7D26"
            },
            "pressed": {
              "fill": "#F0BC38",
              "ink": "#3A2500",
              "edge": "#957523"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            },
            "pressed": {
              "fill": "#624FA6",
              "ink": "#FFFFFF",
              "edge": "#3D3167"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "success": {
            "normal": {
              "fill": "#62E3A5",
              "ink": "#06291A",
              "edge": "#3D8D67"
            },
            "pressed": {
              "fill": "#5BD59A",
              "ink": "#06291A",
              "edge": "#398560"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "warning": {
            "normal": {
              "fill": "#FFA552",
              "ink": "#341800",
              "edge": "#9F6733"
            },
            "pressed": {
              "fill": "#EF9A4C",
              "ink": "#341800",
              "edge": "#956030"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "danger": {
            "normal": {
              "fill": "#FF8494",
              "ink": "#3A0009",
              "edge": "#9F525C"
            },
            "pressed": {
              "fill": "#F07A89",
              "ink": "#3A0009",
              "edge": "#954C55"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#50394C",
              "ink": "#FFC93C",
              "edge": "#322430"
            },
            "pressed": {
              "fill": "#5E444B",
              "ink": "#FFC93C",
              "edge": "#3B2B2F"
            },
            "disabled": {
              "fill": "#50394C",
              "ink": "#FFC93C",
              "edge": "#322430"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            },
            "pressed": {
              "fill": "#624FA6",
              "ink": "#FFFFFF",
              "edge": "#3D3167"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "success": {
            "normal": {
              "fill": "#313F60",
              "ink": "#62E3A5",
              "edge": "#1F283C"
            },
            "pressed": {
              "fill": "#344C65",
              "ink": "#62E3A5",
              "edge": "#21303F"
            },
            "disabled": {
              "fill": "#313F60",
              "ink": "#62E3A5",
              "edge": "#1F283C"
            }
          },
          "warning": {
            "normal": {
              "fill": "#50324F",
              "ink": "#FFA552",
              "edge": "#321F31"
            },
            "pressed": {
              "fill": "#5E3B4F",
              "ink": "#FFA552",
              "edge": "#3B2531"
            },
            "disabled": {
              "fill": "#50324F",
              "ink": "#FFA552",
              "edge": "#321F31"
            }
          },
          "danger": {
            "normal": {
              "fill": "#502C5C",
              "ink": "#FF8494",
              "edge": "#321C3A"
            },
            "pressed": {
              "fill": "#5E3360",
              "ink": "#FF8494",
              "edge": "#3B203C"
            },
            "disabled": {
              "fill": "#502C5C",
              "ink": "#FF8494",
              "edge": "#321C3A"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#FFC93C",
              "line": "#FFC93C"
            },
            "pressed": {
              "fill": "#36244E",
              "ink": "#FFC93C",
              "line": "#FFC93C"
            },
            "disabled": {
              "ink": "#FFC93C",
              "line": "#FFC93C"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#6E5ABF"
            },
            "pressed": {
              "fill": "#36285D",
              "ink": "#FFFFFF",
              "line": "#6E5ABF"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#6E5ABF"
            }
          },
          "success": {
            "normal": {
              "ink": "#62E3A5",
              "line": "#62E3A5"
            },
            "pressed": {
              "fill": "#292655",
              "ink": "#62E3A5",
              "line": "#62E3A5"
            },
            "disabled": {
              "ink": "#62E3A5",
              "line": "#62E3A5"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFA552",
              "line": "#FFA552"
            },
            "pressed": {
              "fill": "#36214F",
              "ink": "#FFA552",
              "line": "#FFA552"
            },
            "disabled": {
              "ink": "#FFA552",
              "line": "#FFA552"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF8494",
              "line": "#FF8494"
            },
            "pressed": {
              "fill": "#361E54",
              "ink": "#FF8494",
              "line": "#FF8494"
            },
            "disabled": {
              "ink": "#FF8494",
              "line": "#FF8494"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#FFC93C"
            },
            "pressed": {
              "fill": "#36244E",
              "ink": "#FFC93C"
            },
            "disabled": {
              "ink": "#FFC93C"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#36285D",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#62E3A5"
            },
            "pressed": {
              "fill": "#292655",
              "ink": "#62E3A5"
            },
            "disabled": {
              "ink": "#62E3A5"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFA552"
            },
            "pressed": {
              "fill": "#36214F",
              "ink": "#FFA552"
            },
            "disabled": {
              "ink": "#FFA552"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF8494"
            },
            "pressed": {
              "fill": "#361E54",
              "ink": "#FF8494"
            },
            "disabled": {
              "ink": "#FF8494"
            }
          }
        }
      }
    },
    "surface": {
      "ground": "#3A2776",
      "text": "#FFFFFF",
      "muted": "#CFC4F5",
      "tone_text": {
        "primary": "#FFC93C",
        "neutral": "#CFC4F5",
        "success": "#62E3A5",
        "warning": "#FFA552",
        "danger": "#FF8494"
      },
      "tone_mark": {
        "primary": "#FFC93C",
        "neutral": "#CFC4F5",
        "success": "#62E3A5",
        "warning": "#FFA552",
        "danger": "#FF8494"
      },
      "outline": "#8B7BCB",
      "outline_faint": "#6E5ABF",
      "outline_faintest": "#6E5ABF",
      "dividing_line": "#5945A1",
      "picker_line": "#5E4AA9",
      "focus": "#86F3FF",
      "held_fill": "#46478B",
      "row_pressed": "#493880",
      "lightly_pressed": "#493880",
      "card": {
        "fill": "#3A2776",
        "ink": "#FFFFFF",
        "edge": "#24194A"
      },
      "card_pressed": "#493880",
      "list": {
        "window": {
          "fill": "#61476B",
          "text": "#FFFFFF",
          "danger": "#FFB5BE",
          "detail": "#CFC4F5",
          "chosen": "#FFC93C",
          "icon": {
            "primary": "#FFC93C",
            "neutral": "#FFC93C",
            "success": "#62E3A5",
            "warning": "#FFA552",
            "danger": "#FF8494"
          }
        },
        "beside": {
          "text": "#FFFFFF",
          "danger": "#FF8494",
          "detail": "#CFC4F5",
          "chosen": "#FFC93C",
          "icon": {
            "primary": "#FFC93C",
            "neutral": "#CFC4F5",
            "success": "#62E3A5",
            "warning": "#FFA552",
            "danger": "#FF8494"
          },
          "farthest": {
            "text": "#B4ACCA",
            "danger": "#B46088",
            "detail": "#9688C4",
            "chosen": "#B48B53",
            "icon": {
              "primary": "#B48B53",
              "neutral": "#9688C4",
              "success": "#529B93",
              "warning": "#B47560",
              "danger": "#B46088"
            }
          }
        }
      },
      "wheel": {
        "fill": "#55409F",
        "ink": "#FFFFFF",
        "next": "#9D90CB",
        "farthest": "#8475B5",
        "fading": [
          "#CFC4F5",
          "#C7BCEE",
          "#C0B4E8",
          "#B8ACE1",
          "#B1A4DB",
          "#A99CD5",
          "#A294CE",
          "#9A8DC8",
          "#9385C2",
          "#8B7DBB",
          "#8475B5"
        ]
      },
      "alert": {
        "primary": {
          "fill": "#61476B",
          "icon": "#FFC93C",
          "title": "#FFFFFF",
          "text": "#E8E4E9",
          "close": "#CFC4F5"
        },
        "neutral": {
          "fill": "#57468F",
          "icon": "#CFC4F5",
          "title": "#FFFFFF",
          "text": "#E6E4EF",
          "close": "#CFC4F5"
        },
        "success": {
          "fill": "#424C7F",
          "icon": "#62E3A5",
          "title": "#FFFFFF",
          "text": "#E3E5EC",
          "close": "#CFC4F5"
        },
        "warning": {
          "fill": "#61406F",
          "icon": "#FFA552",
          "title": "#FFFFFF",
          "text": "#E8E3EA",
          "close": "#CFC4F5"
        },
        "danger": {
          "fill": "#61397C",
          "icon": "#FF8494",
          "title": "#FFFFFF",
          "text": "#E8E2EC",
          "close": "#CFC4F5"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#694D69",
          "ink": "#FFC93C"
        },
        "neutral": {
          "fill": "#55409F",
          "ink": "#FFFFFF"
        },
        "success": {
          "fill": "#435481",
          "ink": "#62E3A5"
        },
        "warning": {
          "fill": "#69456E",
          "ink": "#FFB774"
        },
        "danger": {
          "fill": "#693D7D",
          "ink": "#FFB5BE"
        }
      },
      "art": {
        "fill": "#694D69",
        "ink": "#FFC93C"
      },
      "past_bar": {
        "primary": "#926F5C",
        "neutral": "#7D6DAF",
        "success": "#4C7B8B",
        "warning": "#925F66",
        "danger": "#925083"
      },
      "area": {
        "primary": "#694D69",
        "neutral": "#5D4C94",
        "success": "#435481",
        "warning": "#69456E",
        "danger": "#693D7D"
      },
      "level_fill": {
        "primary": "#5D446C",
        "success": "#41487E"
      },
      "horizon": {
        "sky": "#926F5C",
        "ground": "#655694",
        "on_sky": "#FFFFFF",
        "on_ground": "#FFFFFF",
        "wings": "#FFA552"
      },
      "near_area": "#714A6C",
      "presence_icon": "#25164F",
      "shares": [
        "#FFC93C",
        "#62E3A5",
        "#FFA552",
        "#FF8494",
        "#CFC4F5",
        "#A78156",
        "#508F90",
        "#A76D62",
        "#A75B87",
        "#8C7EBC"
      ],
      "knob": {
        "fill": "#55409F",
        "notch": "#FFFFFF",
        "line": "#6C5AAC"
      },
      "cell": {
        "off": {
          "fill": "#55409F",
          "line": "#6E5ABF",
          "bar": "#CFC4F5",
          "rest": "#7361B4",
          "ink": "#CFC4F5",
          "ring": "#86F3FF"
        },
        "on": {
          "primary": {
            "line": "#FFC93C",
            "fill": [
              "#997678",
              "#A37F72",
              "#AD876C",
              "#B78F66",
              "#C19760",
              "#CC9F5A",
              "#D6A854",
              "#E0B04E",
              "#EAB848",
              "#F4C042",
              "#FFC93C"
            ],
            "ink": [
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D"
            ],
            "rest": [
              "#6C5354",
              "#7A6158",
              "#816754",
              "#886C50",
              "#977953",
              "#9F7F4F",
              "#A6854B",
              "#AD8B46",
              "#BB9849",
              "#C29E45",
              "#CAA441"
            ],
            "ring": [
              "#86F3FF",
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#366266",
              "#366266",
              "#366266",
              "#366266",
              "#437A80"
            ]
          },
          "neutral": {
            "line": "#CFC4F5",
            "fill": [
              "#8574C1",
              "#8D7CC6",
              "#9484CB",
              "#9B8CD0",
              "#A394D6",
              "#AA9CDB",
              "#B1A4E0",
              "#B9ACE5",
              "#C0B4EA",
              "#C7BCEF",
              "#CFC4F5"
            ],
            "ink": [
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#4D4D4D",
              "#4D4D4D"
            ],
            "rest": [
              "#5E5288",
              "#6B5F93",
              "#706596",
              "#756A9A",
              "#8277A6",
              "#877DA9",
              "#8C83AD",
              "#9188B0",
              "#968EB4",
              "#A39BBF",
              "#A8A1C3"
            ],
            "ring": [
              "#86F3FF",
              "#1B3133",
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#366266",
              "#366266",
              "#366266",
              "#366266"
            ]
          },
          "success": {
            "line": "#62E3A5",
            "fill": [
              "#5A81A1",
              "#5A8AA1",
              "#5B94A2",
              "#5C9EA2",
              "#5DA8A2",
              "#5EB2A3",
              "#5EBBA3",
              "#5FC5A3",
              "#60CFA4",
              "#61D9A4",
              "#62E3A5"
            ],
            "ink": [
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#4D4D4D",
              "#4D4D4D"
            ],
            "rest": [
              "#3F5B71",
              "#476979",
              "#48707A",
              "#49777A",
              "#518581",
              "#528C82",
              "#529382",
              "#529A82",
              "#53A183",
              "#5BAF8A",
              "#5CB68B"
            ],
            "ring": [
              "#86F3FF",
              "#1B3133",
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#366266",
              "#366266",
              "#366266",
              "#366266"
            ]
          },
          "warning": {
            "line": "#FFA552",
            "fill": [
              "#996881",
              "#A36E7C",
              "#AD7477",
              "#B77A73",
              "#C1806E",
              "#CC866A",
              "#D68C65",
              "#E09260",
              "#EA985C",
              "#F49E57",
              "#FFA552"
            ],
            "ink": [
              "#000000",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#333333"
            ],
            "rest": [
              "#6C495B",
              "#734D57",
              "#81595C",
              "#885E59",
              "#8F6255",
              "#976652",
              "#A67256",
              "#AD7653",
              "#B47A50",
              "#BB7E4D",
              "#C28349"
            ],
            "ring": [
              "#86F3FF",
              "#86F3FF",
              "#1B3133",
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#366266",
              "#366266"
            ]
          },
          "danger": {
            "line": "#FF8494",
            "fill": [
              "#995B9B",
              "#A35F9A",
              "#AD639A",
              "#B76799",
              "#C16B98",
              "#CC6F98",
              "#D67397",
              "#E07796",
              "#EA7B96",
              "#F47F95",
              "#FF8494"
            ],
            "ink": [
              "#FFFFFF",
              "#000000",
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333"
            ],
            "rest": [
              "#B78CB9",
              "#73436C",
              "#7A466C",
              "#885073",
              "#8F5373",
              "#975673",
              "#9E5972",
              "#A55C71",
              "#B46679",
              "#BB6978",
              "#C26C77"
            ],
            "ring": [
              "#86F3FF",
              "#86F3FF",
              "#86F3FF",
              "#1B3133",
              "#1B3133",
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D"
            ]
          }
        }
      },
      "keys": {
        "white": "#F2F2F5",
        "black": "#433667",
        "line": "#635881",
        "down": "#CCA130",
        "mark_white": "#997924",
        "mark_black": "#FFC93C",
        "ink_white": "#68627B",
        "ink_down": "#3A2500",
        "gone_white": "#7B6FA3",
        "gone_black": "#3E2D70"
      },
      "cards": {
        "face": "#F9F9FA",
        "line": "#C3BFCE",
        "black": "#433667",
        "red": "#995059",
        "back": "#997924",
        "back_mark": "#BDA975",
        "place": "#6E5ABF"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#CCA130"
        },
        "neutral": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#55409F"
        },
        "success": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#4FB684"
        },
        "warning": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#E6954A"
        },
        "danger": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#FF8494"
        }
      },
      "learning": "#FFA552",
      "no_further": "#9183C1",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#FFC93C",
              "ink": "#3A2500",
              "edge": "#9F7D26"
            },
            "pressed": {
              "fill": "#F0BC38",
              "ink": "#3A2500",
              "edge": "#957523"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            },
            "pressed": {
              "fill": "#624FA6",
              "ink": "#FFFFFF",
              "edge": "#3D3167"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "success": {
            "normal": {
              "fill": "#62E3A5",
              "ink": "#06291A",
              "edge": "#3D8D67"
            },
            "pressed": {
              "fill": "#5BD59A",
              "ink": "#06291A",
              "edge": "#398560"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "warning": {
            "normal": {
              "fill": "#FFA552",
              "ink": "#341800",
              "edge": "#9F6733"
            },
            "pressed": {
              "fill": "#EF9A4C",
              "ink": "#341800",
              "edge": "#956030"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "danger": {
            "normal": {
              "fill": "#FF8494",
              "ink": "#3A0009",
              "edge": "#9F525C"
            },
            "pressed": {
              "fill": "#F07A89",
              "ink": "#3A0009",
              "edge": "#954C55"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#61476B",
              "ink": "#FFC93C",
              "edge": "#3D2D43"
            },
            "pressed": {
              "fill": "#6D5168",
              "ink": "#FFC93C",
              "edge": "#443341"
            },
            "disabled": {
              "fill": "#61476B",
              "ink": "#FFC93C",
              "edge": "#3D2D43"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            },
            "pressed": {
              "fill": "#624FA6",
              "ink": "#FFFFFF",
              "edge": "#3D3167"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "success": {
            "normal": {
              "fill": "#424C7F",
              "ink": "#62E3A5",
              "edge": "#29304F"
            },
            "pressed": {
              "fill": "#445882",
              "ink": "#62E3A5",
              "edge": "#2B3751"
            },
            "disabled": {
              "fill": "#424C7F",
              "ink": "#62E3A5",
              "edge": "#29304F"
            }
          },
          "warning": {
            "normal": {
              "fill": "#61406F",
              "ink": "#FFAE63",
              "edge": "#3D2845"
            },
            "pressed": {
              "fill": "#6D486F",
              "ink": "#FFAE63",
              "edge": "#442D45"
            },
            "disabled": {
              "fill": "#61406F",
              "ink": "#FFAE63",
              "edge": "#3D2845"
            }
          },
          "danger": {
            "normal": {
              "fill": "#61397C",
              "ink": "#FFA8B4",
              "edge": "#3D244D"
            },
            "pressed": {
              "fill": "#6D4180",
              "ink": "#FFA8B4",
              "edge": "#442950"
            },
            "disabled": {
              "fill": "#61397C",
              "ink": "#FFA8B4",
              "edge": "#3D244D"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#FFC93C",
              "line": "#FFC93C"
            },
            "pressed": {
              "fill": "#493372",
              "ink": "#FFC93C",
              "line": "#FFC93C"
            },
            "disabled": {
              "ink": "#FFC93C",
              "line": "#FFC93C"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#6E5ABF"
            },
            "pressed": {
              "fill": "#493880",
              "ink": "#FFFFFF",
              "line": "#6E5ABF"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#6E5ABF"
            }
          },
          "success": {
            "normal": {
              "ink": "#62E3A5",
              "line": "#62E3A5"
            },
            "pressed": {
              "fill": "#3D3679",
              "ink": "#62E3A5",
              "line": "#62E3A5"
            },
            "disabled": {
              "ink": "#62E3A5",
              "line": "#62E3A5"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFA552",
              "line": "#FFA552"
            },
            "pressed": {
              "fill": "#493174",
              "ink": "#FFA552",
              "line": "#FFA552"
            },
            "disabled": {
              "ink": "#FFA552",
              "line": "#FFA552"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF8494",
              "line": "#FF8494"
            },
            "pressed": {
              "fill": "#492E78",
              "ink": "#FF8494",
              "line": "#FF8494"
            },
            "disabled": {
              "ink": "#FF8494",
              "line": "#FF8494"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#FFC93C"
            },
            "pressed": {
              "fill": "#493372",
              "ink": "#FFC93C"
            },
            "disabled": {
              "ink": "#FFC93C"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#493880",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#62E3A5"
            },
            "pressed": {
              "fill": "#3D3679",
              "ink": "#62E3A5"
            },
            "disabled": {
              "ink": "#62E3A5"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFA552"
            },
            "pressed": {
              "fill": "#493174",
              "ink": "#FFA552"
            },
            "disabled": {
              "ink": "#FFA552"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FF8494"
            },
            "pressed": {
              "fill": "#492E78",
              "ink": "#FF8494"
            },
            "disabled": {
              "ink": "#FF8494"
            }
          }
        }
      }
    },
    "raised": {
      "ground": "#55409F",
      "text": "#FFFFFF",
      "muted": "#CFC4F5",
      "tone_text": {
        "primary": "#FFC93C",
        "neutral": "#CFC4F5",
        "success": "#62E3A5",
        "warning": "#FFB774",
        "danger": "#FFB5BE"
      },
      "tone_mark": {
        "primary": "#FFC93C",
        "neutral": "#CFC4F5",
        "success": "#62E3A5",
        "warning": "#FFA552",
        "danger": "#FF8494"
      },
      "outline": "#A89CD8",
      "outline_faint": "#8B7BCB",
      "outline_faintest": "#7C6AC5",
      "dividing_line": "#644FB2",
      "picker_line": "#6652B5",
      "focus": "#86F3FF",
      "held_fill": "#5C5CAE",
      "row_pressed": "#624FA6",
      "lightly_pressed": "#624FA6",
      "card": {
        "fill": "#3A2776",
        "ink": "#FFFFFF",
        "edge": "#24194A"
      },
      "card_pressed": "#493880",
      "list": {
        "window": {
          "fill": "#775B8C",
          "text": "#FFFFFF",
          "danger": "#FFE6E9",
          "detail": "#EBE7FB",
          "chosen": "#FFC93C",
          "icon": {
            "primary": "#FFC93C",
            "neutral": "#FFC93C",
            "success": "#62E3A5",
            "warning": "#FFAE63",
            "danger": "#FFA8B4"
          }
        },
        "beside": {
          "text": "#FFFFFF",
          "danger": "#FFB5BE",
          "detail": "#CFC4F5",
          "chosen": "#FFC93C",
          "icon": {
            "primary": "#FFC93C",
            "neutral": "#CFC4F5",
            "success": "#62E3A5",
            "warning": "#FFA552",
            "danger": "#FF8494"
          },
          "farthest": {
            "text": "#BEB6DA",
            "danger": "#BE88B2",
            "detail": "#A091D4",
            "chosen": "#BE9462",
            "icon": {
              "primary": "#BE9462",
              "neutral": "#A091D4",
              "success": "#5DA5A2",
              "warning": "#BE7E70",
              "danger": "#BE6A99"
            }
          }
        }
      },
      "wheel": {
        "fill": "#3A2776",
        "ink": "#FFFFFF",
        "next": "#A698D8",
        "farthest": "#9282CA",
        "fading": [
          "#CFC4F5",
          "#C8BDF0",
          "#C2B6EC",
          "#BCB0E8",
          "#B6A9E3",
          "#B0A3DF",
          "#AA9CDB",
          "#A495D6",
          "#9E8FD2",
          "#9888CE",
          "#9282CA"
        ]
      },
      "alert": {
        "primary": {
          "fill": "#775B8C",
          "icon": "#FFC93C",
          "title": "#FFFFFF",
          "text": "#EBE7EE",
          "close": "#EBE7FB"
        },
        "neutral": {
          "fill": "#6D5AB0",
          "icon": "#CFC4F5",
          "title": "#FFFFFF",
          "text": "#EAE7F4",
          "close": "#EBE7FB"
        },
        "success": {
          "fill": "#5760A0",
          "icon": "#62E3A5",
          "title": "#FFFFFF",
          "text": "#E6E8F1",
          "close": "#E7E1FA"
        },
        "warning": {
          "fill": "#775490",
          "icon": "#FFA552",
          "title": "#FFFFFF",
          "text": "#EBE6EF",
          "close": "#E2DBF9"
        },
        "danger": {
          "fill": "#774D9D",
          "icon": "#FF9CA9",
          "title": "#FFFFFF",
          "text": "#EBE5F1",
          "close": "#E2DBF9"
        }
      },
      "avatar": {
        "primary": {
          "fill": "#7D6088",
          "ink": "#FFEEC4"
        },
        "neutral": {
          "fill": "#55409F",
          "ink": "#FFFFFF"
        },
        "success": {
          "fill": "#5867A0",
          "ink": "#CFF6E4"
        },
        "warning": {
          "fill": "#7D588D",
          "ink": "#FFE4CB"
        },
        "danger": {
          "fill": "#7D509D",
          "ink": "#FFDADE"
        }
      },
      "art": {
        "fill": "#7D6088",
        "ink": "#FFC93C"
      },
      "past_bar": {
        "primary": "#A17D73",
        "neutral": "#8B7BC5",
        "success": "#5A89A1",
        "warning": "#A16D7D",
        "danger": "#A15E9B"
      },
      "area": {
        "primary": "#7D6088",
        "neutral": "#725FB3",
        "success": "#5867A0",
        "warning": "#7D588D",
        "danger": "#7D509D"
      },
      "level_fill": {
        "primary": "#73588E",
        "success": "#575DA0"
      },
      "horizon": {
        "sky": "#A17D73",
        "ground": "#7A6AB4",
        "on_sky": "#FFFFFF",
        "on_ground": "#FFFFFF",
        "wings": "#664221"
      },
      "near_area": "#845C8A",
      "presence_icon": "#25164F",
      "shares": [
        "#FFC93C",
        "#62E3A5",
        "#FFA552",
        "#FF8494",
        "#CFC4F5",
        "#B38C68",
        "#5D9AA3",
        "#B37874",
        "#B36698",
        "#9989CF"
      ],
      "knob": {
        "fill": "#6653A8",
        "notch": "#FFFFFF",
        "line": "#7B6BB4"
      },
      "cell": {
        "off": {
          "fill": "#6653A8",
          "line": "#7C6AC5",
          "bar": "#CFC4F5",
          "rest": "#806FBB",
          "ink": "#E2DBF9",
          "ring": "#86F3FF"
        },
        "on": {
          "primary": {
            "line": "#FFC93C",
            "fill": [
              "#A3827D",
              "#AC8977",
              "#B59070",
              "#BE976A",
              "#C79E63",
              "#D1A55D",
              "#DAAC56",
              "#E3B350",
              "#ECBA49",
              "#F5C143",
              "#FFC93C"
            ],
            "ink": [
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#4D4D4D",
              "#4D4D4D",
              "#4D4D4D"
            ],
            "rest": [
              "#7A6360",
              "#81685C",
              "#876D57",
              "#95795A",
              "#9B7E55",
              "#A28351",
              "#A8884C",
              "#AF8D48",
              "#BD9A4A",
              "#C39F46",
              "#CAA441"
            ],
            "ring": [
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#366266",
              "#366266",
              "#366266",
              "#366266",
              "#437A80"
            ]
          },
          "neutral": {
            "line": "#CFC4F5",
            "fill": [
              "#9080C6",
              "#9686CB",
              "#9C8DD0",
              "#A294D4",
              "#A99BD9",
              "#AFA2DD",
              "#B5A8E2",
              "#BCAFE7",
              "#C2B6EB",
              "#C8BDF0",
              "#CFC4F5"
            ],
            "ink": [
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#4D4D4D",
              "#4D4D4D"
            ],
            "rest": [
              "#6D6293",
              "#716696",
              "#756B9A",
              "#8177A4",
              "#867CA8",
              "#8A81AA",
              "#8E85AE",
              "#938AB1",
              "#988FB4",
              "#A49CC0",
              "#A8A1C3"
            ],
            "ring": [
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#366266",
              "#366266",
              "#366266",
              "#366266",
              "#366266"
            ]
          },
          "success": {
            "line": "#62E3A5",
            "fill": [
              "#658CA7",
              "#6595A7",
              "#649DA7",
              "#64A6A7",
              "#64AFA7",
              "#64B7A6",
              "#63C0A6",
              "#63C9A6",
              "#63D1A6",
              "#63DAA6",
              "#62E3A5"
            ],
            "ink": [
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#4D4D4D",
              "#4D4D4D"
            ],
            "rest": [
              "#4F6A7D",
              "#4F717D",
              "#4E767D",
              "#568485",
              "#568A85",
              "#569084",
              "#559684",
              "#559C84",
              "#55A284",
              "#5DB08C",
              "#5CB68B"
            ],
            "ring": [
              "#1B3133",
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#366266",
              "#366266",
              "#366266",
              "#366266",
              "#366266"
            ]
          },
          "warning": {
            "line": "#FFA552",
            "fill": [
              "#A37386",
              "#AC7881",
              "#B57D7C",
              "#BE8277",
              "#C78771",
              "#D18C6C",
              "#DA9167",
              "#E39662",
              "#EC9B5D",
              "#F5A058",
              "#FFA552"
            ],
            "ink": [
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#333333",
              "#333333"
            ],
            "rest": [
              "#7A5966",
              "#815C63",
              "#87605F",
              "#8D635C",
              "#946757",
              "#A2725B",
              "#A87558",
              "#AF7954",
              "#B57C51",
              "#BB804D",
              "#C28349"
            ],
            "ring": [
              "#86F3FF",
              "#1B3133",
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#366266",
              "#366266",
              "#366266"
            ]
          },
          "danger": {
            "line": "#FF8494",
            "fill": [
              "#A366A0",
              "#AC699F",
              "#B56C9E",
              "#BE6F9D",
              "#C7729C",
              "#D1759A",
              "#DA7899",
              "#E37B98",
              "#EC7E97",
              "#F58196",
              "#FF8494"
            ],
            "ink": [
              "#000000",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#1A1A1A",
              "#333333",
              "#333333",
              "#333333",
              "#333333"
            ],
            "rest": [
              "#734870",
              "#815278",
              "#875477",
              "#8D5676",
              "#945875",
              "#9B5A74",
              "#A15C73",
              "#AF667A",
              "#B56879",
              "#BB6A79",
              "#C26C77"
            ],
            "ring": [
              "#86F3FF",
              "#86F3FF",
              "#1B3133",
              "#1B3133",
              "#1B3133",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D",
              "#29494D"
            ]
          }
        }
      },
      "keys": {
        "white": "#F2F2F5",
        "black": "#433667",
        "line": "#635881",
        "down": "#CCA130",
        "mark_white": "#997924",
        "mark_black": "#FFC93C",
        "ink_white": "#68627B",
        "ink_down": "#3A2500",
        "gone_white": "#8C7FBE",
        "gone_black": "#4E3C8B"
      },
      "cards": {
        "face": "#F9F9FA",
        "line": "#C3BFCE",
        "black": "#433667",
        "red": "#995059",
        "back": "#997924",
        "back_mark": "#BDA975",
        "place": "#8B7BCB"
      },
      "fader_cap": {
        "primary": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#CCA130"
        },
        "neutral": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#55409F"
        },
        "success": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#4FB684"
        },
        "warning": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#E6954A"
        },
        "danger": {
          "fill": "#FFFFFF",
          "edge": "#FFFFFF",
          "line": "#FF8494"
        }
      },
      "learning": "#FFA552",
      "no_further": "#9183C1",
      "controls": {
        "solid": {
          "primary": {
            "normal": {
              "fill": "#FFC93C",
              "ink": "#3A2500",
              "edge": "#9F7D26"
            },
            "pressed": {
              "fill": "#F0BC38",
              "ink": "#3A2500",
              "edge": "#957523"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            },
            "pressed": {
              "fill": "#624FA6",
              "ink": "#FFFFFF",
              "edge": "#3D3167"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "success": {
            "normal": {
              "fill": "#62E3A5",
              "ink": "#06291A",
              "edge": "#3D8D67"
            },
            "pressed": {
              "fill": "#5BD59A",
              "ink": "#06291A",
              "edge": "#398560"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "warning": {
            "normal": {
              "fill": "#FFA552",
              "ink": "#341800",
              "edge": "#9F6733"
            },
            "pressed": {
              "fill": "#EF9A4C",
              "ink": "#341800",
              "edge": "#956030"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "danger": {
            "normal": {
              "fill": "#FF8494",
              "ink": "#3A0009",
              "edge": "#9F525C"
            },
            "pressed": {
              "fill": "#F07A89",
              "ink": "#3A0009",
              "edge": "#954C55"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          }
        },
        "soft": {
          "primary": {
            "normal": {
              "fill": "#775B8C",
              "ink": "#FFE49D",
              "edge": "#4A3957"
            },
            "pressed": {
              "fill": "#81658D",
              "ink": "#FFE49D",
              "edge": "#503F58"
            },
            "disabled": {
              "fill": "#775B8C",
              "ink": "#FFE49D",
              "edge": "#4A3957"
            }
          },
          "neutral": {
            "normal": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            },
            "pressed": {
              "fill": "#624FA6",
              "ink": "#FFFFFF",
              "edge": "#3D3167"
            },
            "disabled": {
              "fill": "#55409F",
              "ink": "#FFFFFF",
              "edge": "#352863"
            }
          },
          "success": {
            "normal": {
              "fill": "#5760A0",
              "ink": "#B0F1D2",
              "edge": "#363C64"
            },
            "pressed": {
              "fill": "#5E6BA4",
              "ink": "#B0F1D2",
              "edge": "#3B4366"
            },
            "disabled": {
              "fill": "#5760A0",
              "ink": "#B0F1D2",
              "edge": "#363C64"
            }
          },
          "warning": {
            "normal": {
              "fill": "#775490",
              "ink": "#FFDBB9",
              "edge": "#4A355A"
            },
            "pressed": {
              "fill": "#815E93",
              "ink": "#FFDBB9",
              "edge": "#503B5C"
            },
            "disabled": {
              "fill": "#775490",
              "ink": "#FFDBB9",
              "edge": "#4A355A"
            }
          },
          "danger": {
            "normal": {
              "fill": "#774D9D",
              "ink": "#FFDADE",
              "edge": "#4A3062"
            },
            "pressed": {
              "fill": "#8158A2",
              "ink": "#FFDADE",
              "edge": "#503765"
            },
            "disabled": {
              "fill": "#774D9D",
              "ink": "#FFDADE",
              "edge": "#4A3062"
            }
          }
        },
        "outline": {
          "primary": {
            "normal": {
              "ink": "#FFC93C",
              "line": "#FFC93C"
            },
            "pressed": {
              "fill": "#624A98",
              "ink": "#FFC93C",
              "line": "#FFC93C"
            },
            "disabled": {
              "ink": "#FFC93C",
              "line": "#FFC93C"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF",
              "line": "#6E5ABF"
            },
            "pressed": {
              "fill": "#624FA6",
              "ink": "#FFFFFF",
              "line": "#6E5ABF"
            },
            "disabled": {
              "ink": "#FFFFFF",
              "line": "#6E5ABF"
            }
          },
          "success": {
            "normal": {
              "ink": "#62E3A5",
              "line": "#62E3A5"
            },
            "pressed": {
              "fill": "#564D9F",
              "ink": "#62E3A5",
              "line": "#62E3A5"
            },
            "disabled": {
              "ink": "#62E3A5",
              "line": "#62E3A5"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFB774",
              "line": "#FFA552"
            },
            "pressed": {
              "fill": "#62499C",
              "ink": "#FFB774",
              "line": "#FFA552"
            },
            "disabled": {
              "ink": "#FFB774",
              "line": "#FFA552"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FFB5BE",
              "line": "#FF8494"
            },
            "pressed": {
              "fill": "#6249A1",
              "ink": "#FFB5BE",
              "line": "#FF8494"
            },
            "disabled": {
              "ink": "#FFB5BE",
              "line": "#FF8494"
            }
          }
        },
        "ghost": {
          "primary": {
            "normal": {
              "ink": "#FFC93C"
            },
            "pressed": {
              "fill": "#624A98",
              "ink": "#FFC93C"
            },
            "disabled": {
              "ink": "#FFC93C"
            }
          },
          "neutral": {
            "normal": {
              "ink": "#FFFFFF"
            },
            "pressed": {
              "fill": "#624FA6",
              "ink": "#FFFFFF"
            },
            "disabled": {
              "ink": "#FFFFFF"
            }
          },
          "success": {
            "normal": {
              "ink": "#62E3A5"
            },
            "pressed": {
              "fill": "#564D9F",
              "ink": "#62E3A5"
            },
            "disabled": {
              "ink": "#62E3A5"
            }
          },
          "warning": {
            "normal": {
              "ink": "#FFB774"
            },
            "pressed": {
              "fill": "#62499C",
              "ink": "#FFB774"
            },
            "disabled": {
              "ink": "#FFB774"
            }
          },
          "danger": {
            "normal": {
              "ink": "#FFB5BE"
            },
            "pressed": {
              "fill": "#6249A1",
              "ink": "#FFB5BE"
            },
            "disabled": {
              "ink": "#FFB5BE"
            }
          }
        }
      }
    }
  },
  "track_empty": "#55409F",
  "anywhere": {
    "scrim": {
      "color": "#000000",
      "percent": 65
    },
    "toast": {
      "fill": "#55409F",
      "ink": "#FFFFFF",
      "action": "#FFC93C",
      "icon": {
        "primary": "#FFC93C",
        "neutral": "#CFC4F5",
        "success": "#62E3A5",
        "warning": "#FFA552",
        "danger": "#FF8494"
      }
    },
    "hint": {
      "fill": "#FFFFFF",
      "ink": "#25164F"
    },
    "switch": {
      "on": {
        "fill": "#FFC93C",
        "knob": "#3A2500"
      },
      "off": {
        "fill": "#6A57AE",
        "knob": "#FFFFFF"
      }
    },
    "position_handle": "#FFFFFF",
    "skeleton": {
      "from": "#55409F",
      "to": "#806FBD"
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
