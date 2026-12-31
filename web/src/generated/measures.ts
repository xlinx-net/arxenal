// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.

/** What sensors measure, each in the units that it can be written in. What is handed in is in the first. */
export const quantities = {
  "temperature": [
    {
      "id": "c",
      "label": "°C",
      "factor": 1,
      "offset": 0,
      "step": 0.1
    },
    {
      "id": "f",
      "label": "°F",
      "factor": 0.5555556,
      "offset": -17.77778,
      "step": 0.1
    },
    {
      "id": "k",
      "label": "K",
      "factor": 1,
      "offset": -273.15,
      "step": 0.1
    }
  ],
  "pressure": [
    {
      "id": "hpa",
      "label": "hPa",
      "factor": 1,
      "offset": 0,
      "step": 1
    },
    {
      "id": "kpa",
      "label": "kPa",
      "factor": 10,
      "offset": 0,
      "step": 0.1
    },
    {
      "id": "inhg",
      "label": "inHg",
      "factor": 33.86389,
      "offset": 0,
      "step": 0.01
    },
    {
      "id": "mmhg",
      "label": "mmHg",
      "factor": 1.333224,
      "offset": 0,
      "step": 1
    }
  ],
  "length": [
    {
      "id": "m",
      "label": "m",
      "factor": 1,
      "offset": 0,
      "step": 0.01
    },
    {
      "id": "cm",
      "label": "cm",
      "factor": 0.01,
      "offset": 0,
      "step": 1
    },
    {
      "id": "ft",
      "label": "ft",
      "factor": 0.3048,
      "offset": 0,
      "step": 0.1
    },
    {
      "id": "in",
      "label": "in",
      "factor": 0.0254,
      "offset": 0,
      "step": 0.1
    }
  ],
  "speed": [
    {
      "id": "ms",
      "label": "m/s",
      "factor": 1,
      "offset": 0,
      "step": 0.1
    },
    {
      "id": "kmh",
      "label": "km/h",
      "factor": 0.2777778,
      "offset": 0,
      "step": 1
    },
    {
      "id": "mph",
      "label": "mph",
      "factor": 0.44704,
      "offset": 0,
      "step": 1
    },
    {
      "id": "kn",
      "label": "kn",
      "factor": 0.5144445,
      "offset": 0,
      "step": 1
    }
  ],
  "acceleration": [
    {
      "id": "ms2",
      "label": "m/s²",
      "factor": 1,
      "offset": 0,
      "step": 0.1
    },
    {
      "id": "g",
      "label": "g",
      "factor": 9.80665,
      "offset": 0,
      "step": 0.01
    }
  ],
  "rotation": [
    {
      "id": "dps",
      "label": "°/s",
      "factor": 1,
      "offset": 0,
      "step": 1
    },
    {
      "id": "rads",
      "label": "rad/s",
      "factor": 57.29578,
      "offset": 0,
      "step": 0.01
    }
  ],
  "magnetism": [
    {
      "id": "ut",
      "label": "µT",
      "factor": 1,
      "offset": 0,
      "step": 1
    },
    {
      "id": "gauss",
      "label": "G",
      "factor": 100,
      "offset": 0,
      "step": 0.01
    }
  ],
  "mass": [
    {
      "id": "g",
      "label": "g",
      "factor": 1,
      "offset": 0,
      "step": 1
    },
    {
      "id": "kg",
      "label": "kg",
      "factor": 1000,
      "offset": 0,
      "step": 0.01
    },
    {
      "id": "oz",
      "label": "oz",
      "factor": 28.34952,
      "offset": 0,
      "step": 0.1
    },
    {
      "id": "lb",
      "label": "lb",
      "factor": 453.5924,
      "offset": 0,
      "step": 0.01
    }
  ],
  "volume": [
    {
      "id": "l",
      "label": "l",
      "factor": 1,
      "offset": 0,
      "step": 1
    },
    {
      "id": "m3",
      "label": "m³",
      "factor": 1000,
      "offset": 0,
      "step": 0.01
    },
    {
      "id": "gal",
      "label": "gal",
      "factor": 3.785412,
      "offset": 0,
      "step": 0.1
    },
    {
      "id": "impgal",
      "label": "imp gal",
      "factor": 4.54609,
      "offset": 0,
      "step": 0.1
    }
  ],
  "energy": [
    {
      "id": "wh",
      "label": "Wh",
      "factor": 1,
      "offset": 0,
      "step": 1
    },
    {
      "id": "kwh",
      "label": "kWh",
      "factor": 1000,
      "offset": 0,
      "step": 0.01
    },
    {
      "id": "kj",
      "label": "kJ",
      "factor": 0.2777778,
      "offset": 0,
      "step": 1
    }
  ]
} as const;

/** What a value counts as, by what shows it, where nobody says otherwise. The catalogue's README names whom each follows. */
export const zones = {
  "hygrometer": [
    {
      "from": 0,
      "to": 30,
      "word": "dry",
      "tone": "warning"
    },
    {
      "from": 30,
      "to": 60,
      "word": "comfortable",
      "tone": "success"
    },
    {
      "from": 60,
      "to": 101,
      "word": "humid",
      "tone": "warning"
    }
  ],
  "barometer": [
    {
      "from": -1000,
      "to": -6.05,
      "word": "falling_very_rapidly",
      "tone": "danger"
    },
    {
      "from": -6.05,
      "to": -3.55,
      "word": "falling_quickly",
      "tone": "warning"
    },
    {
      "from": -3.55,
      "to": -1.55,
      "word": "falling"
    },
    {
      "from": -1.55,
      "to": -0.05,
      "word": "falling_slowly"
    },
    {
      "from": -0.05,
      "to": 0.05,
      "word": "steady"
    },
    {
      "from": 0.05,
      "to": 1.55,
      "word": "rising_slowly"
    },
    {
      "from": 1.55,
      "to": 3.55,
      "word": "rising"
    },
    {
      "from": 3.55,
      "to": 6.05,
      "word": "rising_quickly",
      "tone": "warning"
    },
    {
      "from": 6.05,
      "to": 1000,
      "word": "rising_very_rapidly",
      "tone": "danger"
    }
  ],
  "wind": [
    {
      "from": 0,
      "to": 0.3,
      "word": "calm",
      "tone": "success"
    },
    {
      "from": 0.3,
      "to": 1.6,
      "word": "light_air",
      "tone": "success"
    },
    {
      "from": 1.6,
      "to": 3.4,
      "word": "light_breeze",
      "tone": "success"
    },
    {
      "from": 3.4,
      "to": 5.5,
      "word": "gentle_breeze",
      "tone": "success"
    },
    {
      "from": 5.5,
      "to": 8,
      "word": "moderate_breeze",
      "tone": "success"
    },
    {
      "from": 8,
      "to": 10.8,
      "word": "fresh_breeze",
      "tone": "success"
    },
    {
      "from": 10.8,
      "to": 13.9,
      "word": "strong_breeze",
      "tone": "warning"
    },
    {
      "from": 13.9,
      "to": 17.2,
      "word": "near_gale",
      "tone": "warning"
    },
    {
      "from": 17.2,
      "to": 20.8,
      "word": "gale",
      "tone": "danger"
    },
    {
      "from": 20.8,
      "to": 24.5,
      "word": "strong_gale",
      "tone": "danger"
    },
    {
      "from": 24.5,
      "to": 28.5,
      "word": "storm",
      "tone": "danger"
    },
    {
      "from": 28.5,
      "to": 32.7,
      "word": "violent_storm",
      "tone": "danger"
    },
    {
      "from": 32.7,
      "to": 100,
      "word": "hurricane",
      "tone": "danger"
    }
  ],
  "battery": [
    {
      "from": 0,
      "to": 11,
      "word": "battery_empty",
      "tone": "danger"
    },
    {
      "from": 11,
      "to": 21,
      "word": "battery_low",
      "tone": "warning"
    },
    {
      "from": 21,
      "to": 101,
      "tone": "success"
    }
  ],
  "air_quality co2": [
    {
      "from": 0,
      "to": 1000,
      "word": "good",
      "tone": "success"
    },
    {
      "from": 1000,
      "to": 2001,
      "word": "fair",
      "tone": "warning"
    },
    {
      "from": 2001,
      "to": 40000,
      "word": "poor",
      "tone": "danger"
    }
  ],
  "air_quality voc": [
    {
      "from": 0,
      "to": 101,
      "word": "as_usual",
      "tone": "success"
    },
    {
      "from": 101,
      "to": 501,
      "word": "more_than_usual",
      "tone": "warning"
    }
  ],
  "air_quality particles": [
    {
      "from": 0,
      "to": 16,
      "word": "good",
      "tone": "success"
    },
    {
      "from": 16,
      "to": 76,
      "word": "fair",
      "tone": "warning"
    },
    {
      "from": 76,
      "to": 1000,
      "word": "poor",
      "tone": "danger"
    }
  ],
  "light_level lux": [
    {
      "from": 0,
      "to": 11,
      "word": "pitch_black"
    },
    {
      "from": 11,
      "to": 51,
      "word": "very_dark"
    },
    {
      "from": 51,
      "to": 201,
      "word": "dark_indoors"
    },
    {
      "from": 201,
      "to": 401,
      "word": "dim_indoors",
      "tone": "primary"
    },
    {
      "from": 401,
      "to": 1001,
      "word": "normal_indoors",
      "tone": "primary"
    },
    {
      "from": 1001,
      "to": 5001,
      "word": "bright_indoors",
      "tone": "primary"
    },
    {
      "from": 5001,
      "to": 10001,
      "word": "dim_outdoors",
      "tone": "warning"
    },
    {
      "from": 10001,
      "to": 30001,
      "word": "cloudy_outdoors",
      "tone": "warning"
    },
    {
      "from": 30001,
      "to": 100001,
      "word": "direct_sunlight",
      "tone": "warning"
    }
  ],
  "light_level uv": [
    {
      "from": 0,
      "to": 3,
      "word": "uv_low",
      "tone": "success"
    },
    {
      "from": 3,
      "to": 6,
      "word": "uv_moderate",
      "tone": "warning"
    },
    {
      "from": 6,
      "to": 8,
      "word": "uv_high",
      "tone": "warning"
    },
    {
      "from": 8,
      "to": 11,
      "word": "uv_very_high",
      "tone": "danger"
    },
    {
      "from": 11,
      "to": 20,
      "word": "uv_extreme",
      "tone": "danger"
    }
  ]
} as const;
