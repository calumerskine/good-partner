// Palette alternatives — three ways the colour could work, each shown on the same two screens.
// Values were computed in OKLCH so each dimension set sits at one lightness and chroma (see the lede).
// Every text pair is ≥ 4.5:1. Edit a value here and reload.

// Category (dimension) colour sets. Faces are hand-picked; tint, edge and ink are derived from each face's
// OKLCH hue. deutan/protan are simulated (Machado 2009) for the comparison strip; closest = least-distinct pair, ΔE×100 in OKLab.
const CATS = {
 "poster": {
  "name": "Poster",
  "blurb": "The set now used in the Ledge reference. Six hues about 40\u00b0 apart that step around periwinkle and mint, each face at its natural lightness, every other role at a shared lightness. Each colour has a secondary, a deep partner hue (Lagoon with Plum, Sun with Violet\u2026), which draws its icon and anything else that sits on it.",
  "dims": {
   "presence": {
    "face": "#3DC6D4",
    "tint": "#E3F8FA",
    "edge": "#B1E6EC",
    "ink": "#005259",
    "glyph": "#85006E",
    "pair": "#85006E",
    "deep": "#85006E",
    "cname": "Lagoon",
    "deutan": "#A0AED4",
    "protan": "#B6BED5",
    "secondName": "Plum"
   },
   "expression": {
    "face": "#F25776",
    "tint": "#FFEFF0",
    "edge": "#FDCDD1",
    "ink": "#782737",
    "glyph": "#004729",
    "pair": "#004729",
    "deep": "#002D19",
    "cname": "Rose",
    "deutan": "#A39A72",
    "protan": "#7B7A76",
    "secondName": "Pine"
   },
   "initiative": {
    "face": "#FFC923",
    "tint": "#FAF3E3",
    "edge": "#EAD9B2",
    "ink": "#5A4400",
    "glyph": "#7436B5",
    "pair": "#7436B5",
    "deep": "#7436B5",
    "cname": "Sun",
    "deutan": "#EFD630",
    "protan": "#E2C800",
    "secondName": "Violet"
   },
   "resilience": {
    "face": "#C662C4",
    "tint": "#FCEFFB",
    "edge": "#F0CFED",
    "ink": "#653064",
    "glyph": "#003F45",
    "pair": "#003F45",
    "deep": "#002428",
    "cname": "Orchid",
    "deutan": "#788DC1",
    "protan": "#5A80C7",
    "secondName": "Deep sea"
   },
   "curiosity": {
    "face": "#FF8A37",
    "tint": "#FFF0E8",
    "edge": "#F9D1BA",
    "ink": "#713401",
    "glyph": "#3823A2",
    "pair": "#3823A2",
    "deep": "#3823A2",
    "cname": "Tangerine",
    "deutan": "#C8B335",
    "protan": "#AC992B",
    "secondName": "Iris"
   },
   "reliability": {
    "face": "#3A9BEC",
    "tint": "#EBF5FF",
    "edge": "#BFDFFE",
    "ink": "#184A75",
    "glyph": "#8A0034",
    "pair": "#8A0034",
    "deep": "#610023",
    "cname": "Cerulean",
    "deutan": "#5C8EEA",
    "protan": "#769FEF",
    "secondName": "Wine"
   }
  },
  "closest": {
   "normal": [
    13.6,
    "presence",
    "reliability"
   ],
   "deuteranopia": [
    6.7,
    "resilience",
    "reliability"
   ],
   "protanopia": [
    10.3,
    "resilience",
    "reliability"
   ]
  },
  "vsBrand": [
   7.3,
   "curiosity",
   "mint",
   "deuteranopia"
  ]
 },
 "panels": {
  "name": "Six panels",
  "blurb": "The six-panel poster, exact: the panel grounds are the faces (cobalt, plum, coral rose, yellow, peacock teal, blush), and each panel's own shape is its partner: peach on cobalt, magenta on yellow, cream on teal. Charcoal and cream draw every glyph. Coral and blush are the closest pair; the set is pinned to option H.",
  "dims": {
   "presence": {
    "face": "#009EB8",
    "tint": "#E5F7FC",
    "edge": "#B3E5F1",
    "ink": "#00515F",
    "glyph": "#262426",
    "pair": "#FAF6F2",
    "deep": "#262426",
    "cname": "Peacock teal",
    "deutan": "#778AB8",
    "protan": "#8C99B9"
   },
   "expression": {
    "face": "#EE6B7B",
    "tint": "#FEEFF0",
    "edge": "#FDCDCF",
    "ink": "#742D36",
    "glyph": "#262426",
    "pair": "#99268E",
    "deep": "#262426",
    "cname": "Coral rose",
    "deutan": "#A99F78",
    "protan": "#88857B"
   },
   "initiative": {
    "face": "#FAD600",
    "tint": "#F7F4E5",
    "edge": "#E5DBB3",
    "ink": "#554700",
    "glyph": "#262426",
    "pair": "#E84CA1",
    "deep": "#262426",
    "cname": "Sunny yellow",
    "deutan": "#F7DD24",
    "protan": "#EED100"
   },
   "resilience": {
    "face": "#99268E",
    "tint": "#FCEFF9",
    "edge": "#F1CEEB",
    "ink": "#6A2B63",
    "glyph": "#FAF6F2",
    "pair": "#FAD600",
    "deep": "#FAF6F2",
    "cname": "Royal plum",
    "deutan": "#4C5F8B",
    "protan": "#1F4F91"
   },
   "curiosity": {
    "face": "#F4A5B5",
    "tint": "#FEEFF2",
    "edge": "#FCCDD5",
    "ink": "#633A43",
    "glyph": "#262426",
    "pair": "#3359A6",
    "deep": "#262426",
    "cname": "Blush",
    "deutan": "#C4C0B3",
    "protan": "#B1B2B5"
   },
   "reliability": {
    "face": "#3359A6",
    "tint": "#EEF4FF",
    "edge": "#C9DBFE",
    "ink": "#304773",
    "glyph": "#FAF6F2",
    "pair": "#EE8D74",
    "deep": "#FAF6F2",
    "cname": "Cobalt",
    "deutan": "#1B57A4",
    "protan": "#3261A9"
   }
  },
  "closest": {
   "normal": [
    13.2,
    "expression",
    "curiosity"
   ],
   "deuteranopia": [
    7.1,
    "resilience",
    "reliability"
   ],
   "protanopia": [
    6.5,
    "resilience",
    "reliability"
   ]
  },
  "vsBrand": [
   5.9,
   "curiosity",
   "mint",
   "deuteranopia"
  ]
 },
 "shapes": {
  "name": "Shape cards",
  "blurb": "Only colours from the shape flash-card sheet. The brand moved first (periwinkle to the sheet's navy, iris to its purple, mint to its green) and these six were picked from what was left to stay apart from them. Each partner is the shape the sheet drew on that card: navy barrel on sky, peach heart on brick, lime half-barrel on forest. Brand check is against navy and green; pinned to option I.",
  "dims": {
   "presence": {
    "face": "#92D4F4",
    "tint": "#E7F6FF",
    "edge": "#B7E2F8",
    "ink": "#294D5D",
    "glyph": "#000000",
    "pair": "#275B94",
    "deep": "#000000",
    "cname": "Sky",
    "deutan": "#B6C6F4",
    "protan": "#C4D1F6"
   },
   "expression": {
    "face": "#B23640",
    "tint": "#FEEFEF",
    "edge": "#FDCDCC",
    "ink": "#742E31",
    "glyph": "#D8F2F1",
    "pair": "#F4C7B2",
    "deep": "#D8F2F1",
    "cname": "Brick",
    "deutan": "#776D3D",
    "protan": "#57523F"
   },
   "initiative": {
    "face": "#F0CA43",
    "tint": "#F8F3E5",
    "edge": "#E7DBB3",
    "ink": "#574603",
    "glyph": "#000000",
    "pair": "#D99E38",
    "deep": "#000000",
    "cname": "Mustard",
    "deutan": "#E9D24B",
    "protan": "#E0C72E"
   },
   "resilience": {
    "face": "#BD93D3",
    "tint": "#F8F0FD",
    "edge": "#E8D1F4",
    "ink": "#543D60",
    "glyph": "#000000",
    "pair": "#683496",
    "deep": "#000000",
    "cname": "Orchid",
    "deutan": "#92A4D1",
    "protan": "#89A0D6"
   },
   "curiosity": {
    "face": "#EA54AB",
    "tint": "#FFEEF6",
    "edge": "#F7CDE1",
    "ink": "#732653",
    "glyph": "#000000",
    "pair": "#E9B9F7",
    "deep": "#000000",
    "cname": "Pink",
    "deutan": "#9297A7",
    "protan": "#677DAE"
   },
   "reliability": {
    "face": "#2E6955",
    "tint": "#E7F8F1",
    "edge": "#B9E7D4",
    "ink": "#2F4F43",
    "glyph": "#E0F38A",
    "pair": "#E0F38A",
    "deep": "#E0F38A",
    "cname": "Forest",
    "deutan": "#5E5C56",
    "protan": "#666254"
   }
  },
  "closest": {
   "normal": [
    14.4,
    "resilience",
    "curiosity"
   ],
   "deuteranopia": [
    6.2,
    "resilience",
    "curiosity"
   ],
   "protanopia": [
    5.8,
    "expression",
    "reliability"
   ]
  },
  "vsBrand": [
   9.9,
   "initiative",
   "green",
   "protanopia"
  ]
 },
 "tiles": {
  "name": "Category tiles",
  "blurb": "Only colours from the category-tile sheet. The brand is the Personal care bottle's lavender, set in black (5.9:1; white on it is 3.1:1) on that tile's own periwinkle as its tint. The clothing tile's navy is the ink and the stage, the food tile's leaf mint is done, and these six were picked from what was left. Each partner is the tile its shape sits on: sage behind cyan, maroon behind red, brown behind orange. The sheet's blue was left out as too close to acting. Brand check is against lavender and leaf mint; pinned to option J.",
  "dims": {
   "presence": {
    "face": "#71E1F9",
    "tint": "#E5F7FC",
    "edge": "#B2E5F0",
    "ink": "#0A515D",
    "glyph": "#141414",
    "pair": "#61A399",
    "deep": "#141414",
    "cname": "Cyan",
    "deutan": "#BACBF9",
    "protan": "#CFDBFA"
   },
   "expression": {
    "face": "#F91548",
    "tint": "#FEEFEF",
    "edge": "#FDCDCD",
    "ink": "#7B242D",
    "glyph": "#141414",
    "pair": "#884044",
    "deep": "#141414",
    "cname": "Red",
    "deutan": "#9E8F40",
    "protan": "#686148"
   },
   "initiative": {
    "face": "#FF9D01",
    "tint": "#FDF1E6",
    "edge": "#F4D5B6",
    "ink": "#663D03",
    "glyph": "#141414",
    "pair": "#975B1D",
    "deep": "#141414",
    "cname": "Orange",
    "deutan": "#D4BD0A",
    "protan": "#BDA600"
   },
   "resilience": {
    "face": "#9330B1",
    "tint": "#F9F0FD",
    "edge": "#EAD0F3",
    "ink": "#612E71",
    "glyph": "#FEFEFF",
    "pair": "#FE2494",
    "deep": "#FEFEFF",
    "cname": "Purple",
    "deutan": "#3262AE",
    "protan": "#0059B5"
   },
   "curiosity": {
    "face": "#B0EA02",
    "tint": "#F0F6E8",
    "edge": "#D2E2BB",
    "ink": "#3B5002",
    "glyph": "#141414",
    "pair": "#009D00",
    "deep": "#141414",
    "cname": "Lime",
    "deutan": "#F0D631",
    "protan": "#F7D900"
   },
   "reliability": {
    "face": "#FE2494",
    "tint": "#FEEFF3",
    "edge": "#FACDDB",
    "ink": "#772549",
    "glyph": "#141414",
    "pair": "#9330B1",
    "deep": "#141414",
    "cname": "Hot pink",
    "deutan": "#98968F",
    "protan": "#5D6E96"
   }
  },
  "closest": {
   "normal": [
    10.2,
    "expression",
    "reliability"
   ],
   "deuteranopia": [
    7.9,
    "initiative",
    "curiosity"
   ],
   "protanopia": [
    11.5,
    "expression",
    "reliability"
   ]
  },
  "vsBrand": [
   10.3,
   "curiosity",
   "mint",
   "protanopia"
  ]
 },
 "grandmama": {
  "name": "Grandmama posters",
  "blurb": "Straight from the Korean poster series: cobalt, purple, coral red, yellow, cyan, peach. Pure, flat, high-chroma; every ground has a figure in a partner colour. Loudest set here; cobalt and purple sit close to the brand.",
  "dims": {
   "presence": {
    "face": "#00B6C4",
    "tint": "#E3F8FA",
    "edge": "#B1E6EC",
    "ink": "#005259",
    "glyph": "#003D43",
    "pair": "#F1F1F1",
    "deep": "#003D43",
    "cname": "Cyan",
    "deutan": "#8F9EC4",
    "protan": "#A6AEC5"
   },
   "expression": {
    "face": "#F05B6E",
    "tint": "#FFEFEF",
    "edge": "#FDCDCE",
    "ink": "#772933",
    "glyph": "#FFFFFF",
    "pair": "#F5A1AE",
    "deep": "#611321",
    "cname": "Coral red",
    "deutan": "#A59A6A",
    "protan": "#7F7B6E"
   },
   "initiative": {
    "face": "#FFDD00",
    "tint": "#F7F4E3",
    "edge": "#E4DCB3",
    "ink": "#544700",
    "glyph": "#3F3500",
    "pair": "#EE5FA0",
    "deep": "#3F3500",
    "cname": "Yellow",
    "deutan": "#FEE326",
    "protan": "#F5D700"
   },
   "resilience": {
    "face": "#A2238E",
    "tint": "#FEEEF9",
    "edge": "#F3CEE9",
    "ink": "#6C2A60",
    "glyph": "#FFFFFF",
    "pair": "#FFDD00",
    "deep": "#55194B",
    "cname": "Purple",
    "deutan": "#53638B",
    "protan": "#245191"
   },
   "curiosity": {
    "face": "#F88B63",
    "tint": "#FFF0EA",
    "edge": "#FCCFC0",
    "ink": "#6E3621",
    "glyph": "#59230D",
    "pair": "#FFDD00",
    "deep": "#59230D",
    "cname": "Peach",
    "deutan": "#C2B262",
    "protan": "#A89A5F"
   },
   "reliability": {
    "face": "#3255A6",
    "tint": "#EEF4FF",
    "edge": "#C9DBFF",
    "ink": "#314674",
    "glyph": "#FFFFFF",
    "pair": "#F88B63",
    "deep": "#1F335F",
    "cname": "Cobalt",
    "deutan": "#0A54A4",
    "protan": "#295EA9"
   }
  },
  "closest": {
   "normal": [
    11.1,
    "expression",
    "curiosity"
   ],
   "deuteranopia": [
    8.4,
    "expression",
    "curiosity"
   ],
   "protanopia": [
    5.1,
    "resilience",
    "reliability"
   ]
  },
  "vsBrand": [
   3.8,
   "curiosity",
   "mint",
   "deuteranopia"
  ]
 },
 "orchard": {
  "name": "Orchard sweep",
  "blurb": "From the slanted-band poster: farm green to chilli in one analogous sweep on cream. Reads as a spectrum, so a program walks along it. Three greens fight the done-mint, and the greens merge for protanopes.",
  "dims": {
   "presence": {
    "face": "#AED141",
    "tint": "#F1F6E6",
    "edge": "#D4E1B9",
    "ink": "#3F4F00",
    "glyph": "#2E3B00",
    "pair": "#156049",
    "deep": "#2E3B00",
    "cname": "Lemon green",
    "deutan": "#D9C44D",
    "protan": "#DDC42A"
   },
   "expression": {
    "face": "#BE2041",
    "tint": "#FFEFEF",
    "edge": "#FDCDCE",
    "ink": "#792731",
    "glyph": "#FFFFFF",
    "pair": "#E5EA98",
    "deep": "#621321",
    "cname": "Chilli",
    "deutan": "#796E3C",
    "protan": "#514E41"
   },
   "initiative": {
    "face": "#F7C914",
    "tint": "#F9F3E3",
    "edge": "#E8DAB2",
    "ink": "#584500",
    "glyph": "#423400",
    "pair": "#BE2041",
    "deep": "#423400",
    "cname": "Lemon",
    "deutan": "#ECD328",
    "protan": "#E1C600"
   },
   "resilience": {
    "face": "#2BA048",
    "tint": "#EAF8EB",
    "edge": "#C3E5C6",
    "ink": "#1A5527",
    "glyph": "#FFFFFF",
    "pair": "#E5EA98",
    "deep": "#004214",
    "cname": "Lettuce",
    "deutan": "#94884F",
    "protan": "#A29240"
   },
   "curiosity": {
    "face": "#F6943D",
    "tint": "#FFF0E6",
    "edge": "#F7D3B8",
    "ink": "#6B3905",
    "glyph": "#522900",
    "pair": "#BE2041",
    "deep": "#522900",
    "cname": "Pumpkin",
    "deutan": "#C9B53D",
    "protan": "#B29E31"
   },
   "reliability": {
    "face": "#156049",
    "tint": "#E6F9F0",
    "edge": "#B9E7D4",
    "ink": "#2C5042",
    "glyph": "#FFFFFF",
    "pair": "#AED141",
    "deep": "#193D30",
    "cname": "Farm green",
    "deutan": "#54524B",
    "protan": "#5D5948"
   }
  },
  "closest": {
   "normal": [
    10.0,
    "presence",
    "initiative"
   ],
   "deuteranopia": [
    4.7,
    "presence",
    "curiosity"
   ],
   "protanopia": [
    1.3,
    "presence",
    "initiative"
   ]
  },
  "vsBrand": [
   6.4,
   "presence",
   "mint",
   "protanopia"
  ]
 },
 "current": {
  "name": "Current",
  "blurb": "The OKLCH rainbow from the last pass, for comparison.",
  "dims": {
   "presence": {
    "face": "#44A8E7",
    "tint": "#DDF4FF",
    "edge": "#AADBFF",
    "ink": "#004771",
    "glyph": "#004771",
    "deutan": "#7499E6",
    "protan": "#8BA8EA"
   },
   "expression": {
    "face": "#DA7BAA",
    "tint": "#FFE8F3",
    "edge": "#FAC2DB",
    "ink": "#67294A",
    "glyph": "#67294A",
    "deutan": "#9D9FA8",
    "protan": "#858FAC"
   },
   "initiative": {
    "face": "#C8942D",
    "tint": "#FCEED8",
    "edge": "#EDD09F",
    "ink": "#5D3B00",
    "glyph": "#5D3B00",
    "deutan": "#B5A232",
    "protan": "#A9951B"
   },
   "resilience": {
    "face": "#5CB572",
    "tint": "#E2F7E5",
    "edge": "#B3E2BC",
    "ink": "#0B5024",
    "glyph": "#0B5024",
    "deutan": "#A99F76",
    "protan": "#B6A86D"
   },
   "curiosity": {
    "face": "#E28061",
    "tint": "#FFE9E1",
    "edge": "#FFC5B3",
    "ink": "#6C2C17",
    "glyph": "#6C2C17",
    "deutan": "#B1A360",
    "protan": "#998E5E"
   },
   "reliability": {
    "face": "#00B6BE",
    "tint": "#DAF7F8",
    "edge": "#A0E2E6",
    "ink": "#005055",
    "glyph": "#005055",
    "deutan": "#919DBF",
    "protan": "#A7ADBF"
   }
  },
  "closest": {
   "normal": [
    8.6,
    "presence",
    "reliability"
   ],
   "deuteranopia": [
    3.4,
    "resilience",
    "curiosity"
   ],
   "protanopia": [
    6.8,
    "initiative",
    "curiosity"
   ]
  },
  "vsBrand": [
   7.0,
   "curiosity",
   "mint",
   "deuteranopia"
  ]
 },
 "riso": {
  "name": "Riso inks",
  "blurb": "Flat, fluorescent print inks \u2014 the colours of a risograph zine. Loud, graphic, unmistakably playful; each sits at its own natural lightness.",
  "dims": {
   "presence": {
    "face": "#62A8E5",
    "tint": "#E1F3FF",
    "edge": "#B3D9FC",
    "ink": "#12456D",
    "glyph": "#12456D",
    "deutan": "#7C9CE4",
    "protan": "#8EAAE8"
   },
   "expression": {
    "face": "#FF48B0",
    "tint": "#FFE7F3",
    "edge": "#FEBFDB",
    "ink": "#6B244A",
    "glyph": "#FFFFFF",
    "deutan": "#9A9EAC",
    "protan": "#667EB3"
   },
   "initiative": {
    "face": "#FFB511",
    "tint": "#FDEED7",
    "edge": "#F1CF98",
    "ink": "#613800",
    "glyph": "#613800",
    "deutan": "#E2CA1F",
    "protan": "#D1B800"
   },
   "resilience": {
    "face": "#00A95C",
    "tint": "#DFF8E5",
    "edge": "#ACE4BC",
    "ink": "#005224",
    "glyph": "#FFFFFF",
    "deutan": "#998E61",
    "protan": "#A99A56"
   },
   "curiosity": {
    "face": "#FF6C2F",
    "tint": "#FFE9DF",
    "edge": "#FFC3AC",
    "ink": "#702808",
    "glyph": "#702808",
    "deutan": "#BAA629",
    "protan": "#968525"
   },
   "reliability": {
    "face": "#00838A",
    "tint": "#DFF5F7",
    "edge": "#ADDFE2",
    "ink": "#004D52",
    "glyph": "#FFFFFF",
    "deutan": "#68718A",
    "protan": "#787D8B"
   }
  },
  "closest": {
   "normal": [
    15.2,
    "resilience",
    "reliability"
   ],
   "deuteranopia": [
    9.2,
    "presence",
    "expression"
   ],
   "protanopia": [
    6.4,
    "expression",
    "reliability"
   ]
  },
  "vsBrand": [
   7.5,
   "initiative",
   "mint",
   "protanopia"
  ]
 },
 "gem": {
  "name": "Gem tokens",
  "blurb": "Deep, rich, saturated \u2014 six gems to collect. White glyphs on dark faces; the gold and emerald stay bright so the set has highs and lows.",
  "dims": {
   "presence": {
    "face": "#2A9DE0",
    "tint": "#DCF4FF",
    "edge": "#A7DCFF",
    "ink": "#004774",
    "glyph": "#FFFFFF",
    "deutan": "#648EDF",
    "protan": "#7D9EE3"
   },
   "expression": {
    "face": "#B8175A",
    "tint": "#FFE7ED",
    "edge": "#FFBFCE",
    "ink": "#6F233C",
    "glyph": "#FFFFFF",
    "deutan": "#6F6A56",
    "protan": "#464C5B"
   },
   "initiative": {
    "face": "#F7B21C",
    "tint": "#FDEED6",
    "edge": "#F1CF98",
    "ink": "#603900",
    "glyph": "#603900",
    "deutan": "#DDC526",
    "protan": "#CDB400"
   },
   "resilience": {
    "face": "#3CCB86",
    "tint": "#DEF8E7",
    "edge": "#A8E5C0",
    "ink": "#00532A",
    "glyph": "#00532A",
    "deutan": "#B7AE8A",
    "protan": "#C9BB82"
   },
   "curiosity": {
    "face": "#E8611F",
    "tint": "#FFE9DE",
    "edge": "#FFC4AB",
    "ink": "#702904",
    "glyph": "#FFFFFF",
    "deutan": "#A99618",
    "protan": "#887811"
   },
   "reliability": {
    "face": "#14707E",
    "tint": "#E1F4F8",
    "edge": "#B3DDE5",
    "ink": "#0B4B55",
    "glyph": "#FFFFFF",
    "deutan": "#57617E",
    "protan": "#656C7F"
   }
  },
  "closest": {
   "normal": [
    18.1,
    "presence",
    "reliability"
   ],
   "deuteranopia": [
    8.4,
    "expression",
    "reliability"
   ],
   "protanopia": [
    8.6,
    "initiative",
    "resilience"
   ]
  },
  "vsBrand": [
   3.2,
   "resilience",
   "mint",
   "protanopia"
  ]
 },
 "dusk": {
  "name": "Dusk",
  "blurb": "A sunset around the indigo: warm rose, apricot and butter against a soft sky, a mint and one plum. Softest of the three; never shouts.",
  "dims": {
   "presence": {
    "face": "#78B0F2",
    "tint": "#E3F2FF",
    "edge": "#B8D7FD",
    "ink": "#1E446E",
    "glyph": "#1E446E",
    "deutan": "#86A7F1",
    "protan": "#96B3F5"
   },
   "expression": {
    "face": "#DC4F84",
    "tint": "#FFE7EF",
    "edge": "#FFBFD1",
    "ink": "#6E233F",
    "glyph": "#FFFFFF",
    "deutan": "#908C81",
    "protan": "#6A7185"
   },
   "initiative": {
    "face": "#F8CB4E",
    "tint": "#FAF0D6",
    "edge": "#EAD297",
    "ink": "#5A3D00",
    "glyph": "#5A3D00",
    "deutan": "#ECD554",
    "protan": "#E1C93E"
   },
   "resilience": {
    "face": "#6DCBB0",
    "tint": "#E0F6EE",
    "edge": "#B0E0D1",
    "ink": "#004F3E",
    "glyph": "#004F3E",
    "deutan": "#B7B6B2",
    "protan": "#C6C0AF"
   },
   "curiosity": {
    "face": "#F28B4E",
    "tint": "#FFEADC",
    "edge": "#FFC5A6",
    "ink": "#6E2B00",
    "glyph": "#6E2B00",
    "deutan": "#C1AE4D",
    "protan": "#A89848"
   },
   "reliability": {
    "face": "#8E4CA5",
    "tint": "#FAE9FF",
    "edge": "#EAC5F8",
    "ink": "#592C69",
    "glyph": "#FFFFFF",
    "deutan": "#4E69A3",
    "protan": "#3863A8"
   }
  },
  "closest": {
   "normal": [
    14.1,
    "presence",
    "resilience"
   ],
   "deuteranopia": [
    11.7,
    "resilience",
    "curiosity"
   ],
   "protanopia": [
    10.0,
    "expression",
    "reliability"
   ]
  },
  "vsBrand": [
   5.8,
   "curiosity",
   "mint",
   "deuteranopia"
  ]
 },
 "ramps": {
  "name": "Pinboard ramps",
  "blurb": "Straight from the reference's ramps: Skyline, Rose dust, Sunny (light and deep), Minty, Teal wave. Familiar Tailwind-era UI colours, picked per hue at the step that looks best.",
  "dims": {
   "presence": {
    "face": "#60A5FA",
    "tint": "#E1F2FF",
    "edge": "#B1D7FF",
    "ink": "#11427A",
    "glyph": "#11427A",
    "deutan": "#6C9CF8",
    "protan": "#81AAFE"
   },
   "expression": {
    "face": "#E11D48",
    "tint": "#FFE7E7",
    "edge": "#FFC0C1",
    "ink": "#71232C",
    "glyph": "#FFFFFF",
    "deutan": "#8E8242",
    "protan": "#5F5A48"
   },
   "initiative": {
    "face": "#FFD166",
    "tint": "#FAEFD7",
    "edge": "#EAD29C",
    "ink": "#5A3D00",
    "glyph": "#5A3D00",
    "deutan": "#F2DC6A",
    "protan": "#E7D05B"
   },
   "resilience": {
    "face": "#34D399",
    "tint": "#DCF8EA",
    "edge": "#A3E5C5",
    "ink": "#005331",
    "glyph": "#005331",
    "deutan": "#BCB59D",
    "protan": "#CFC396"
   },
   "curiosity": {
    "face": "#FF7A00",
    "tint": "#FFEADC",
    "edge": "#FFC6A5",
    "ink": "#6E2C00",
    "glyph": "#6E2C00",
    "deutan": "#C1AC00",
    "protan": "#A18D00"
   },
   "reliability": {
    "face": "#0D9488",
    "tint": "#DEF6F2",
    "edge": "#AAE1D9",
    "ink": "#004F48",
    "glyph": "#FFFFFF",
    "deutan": "#7C7F89",
    "protan": "#8C8B88"
   }
  },
  "closest": {
   "normal": [
    18.3,
    "expression",
    "curiosity"
   ],
   "deuteranopia": [
    10.2,
    "expression",
    "reliability"
   ],
   "protanopia": [
    8.6,
    "initiative",
    "resilience"
   ]
  },
  "vsBrand": [
   3.5,
   "resilience",
   "mint",
   "protanopia"
  ]
 },
 "illus": {
  "name": "Pinboard illustration",
  "blurb": "Sampled from the reference's artwork: soft teal, hot pink, sunny, lilac, coral \u2014 and navy for Reliability, the anchor. Warm, friendly, editorial.",
  "dims": {
   "presence": {
    "face": "#5FBEC5",
    "tint": "#E0F5F7",
    "edge": "#AFDFE2",
    "ink": "#004D52",
    "glyph": "#004D52",
    "deutan": "#A1ABC6",
    "protan": "#B2B7C6"
   },
   "expression": {
    "face": "#FA4F80",
    "tint": "#FFE7EC",
    "edge": "#FFBFCB",
    "ink": "#702338",
    "glyph": "#FFFFFF",
    "deutan": "#A49C7C",
    "protan": "#777981"
   },
   "initiative": {
    "face": "#FEBC31",
    "tint": "#FDEED6",
    "edge": "#F0CF98",
    "ink": "#603900",
    "glyph": "#603900",
    "deutan": "#E6CE38",
    "protan": "#D6BE0E"
   },
   "resilience": {
    "face": "#9B86D6",
    "tint": "#F1EDFF",
    "edge": "#D7CCFB",
    "ink": "#46376C",
    "glyph": "#FFFFFF",
    "deutan": "#7391D4",
    "protan": "#7093D9"
   },
   "curiosity": {
    "face": "#FD8475",
    "tint": "#FFE8E3",
    "edge": "#FFC1B7",
    "ink": "#72251E",
    "glyph": "#72251E",
    "deutan": "#BFB173",
    "protan": "#A19773"
   },
   "reliability": {
    "face": "#152C5E",
    "tint": "#E8F1FF",
    "edge": "#C3D5F7",
    "ink": "#2E4168",
    "glyph": "#FFFFFF",
    "deutan": "#002B5D",
    "protan": "#0F3260"
   }
  },
  "closest": {
   "normal": [
    11.1,
    "expression",
    "curiosity"
   ],
   "deuteranopia": [
    7.6,
    "expression",
    "curiosity"
   ],
   "protanopia": [
    11.8,
    "expression",
    "curiosity"
   ]
  },
  "vsBrand": [
   2.5,
   "curiosity",
   "mint",
   "deuteranopia"
  ]
 }
};
let CAT = (location.hash.match(/cat=(\w+)/) || [])[1] || "poster";

const NEUT = {"A":{"canvas":"#F7F6F2","subtle":"#EFECE8","cardledge":"#D9DAE1","content":"#1A1B2B","muted":"#606272","border":"#E3E4EA","borderstrong":"#C9CAD2","track":"#EAE8E3"},
  "B":{"canvas":"#FCF4E5","subtle":"#F4EAD5","cardledge":"#E4D5BE","content":"#1C1D30","muted":"#625D6D","border":"#EAE0CB","borderstrong":"#D8C8AE","track":"#EFE5D0"},
  "C":{"canvas":"#F6F3EC","subtle":"#EEE9DF","cardledge":"#DAD1C3","content":"#1A1941","muted":"#5B5E7A","border":"#E8E2D9","borderstrong":"#CCC3B5","track":"#E8E2D9","stage":"#2E227C","stage2":"#3D3493","stagemuted":"#CBCEEF","stagetrack":"#494792"}} ;
// E · Iris & apricot (reference 2): the stage is apricot and everything on it is set in iris; the recommended card is iris.
NEUT.E = {"canvas":"#FBF4E6","subtle":"#F5EAD3","cardledge":"#EBD7B3","content":"#2A2670","muted":"#5E5985","border":"#F0E3CA","borderstrong":"#DFC9A2","track":"#F0E3CA","stage":"#EDBA40","stage2":"#F3CB62","stagemuted":"#3B3686","stagetrack":"#D69F2A","stageink":"#2A2670","navy":"#3B3686","navyledge":"#262163","navymuted":"#C9C8EE"};
// F · Poster stage (reference 3): the brand's moments stay iris; the program's moments wear the program's own colour.
NEUT.F = { ...NEUT.C };
// G · Orchard (reference 1): cream paper, green-black ink, the program path as one sweep of slanted bands.
NEUT.G = {"canvas":"#F0EFE4","subtle":"#E6E5D6","cardledge":"#D6D4BF","content":"#17302A","muted":"#56635C","border":"#E2E0CF","borderstrong":"#CBC9B2","track":"#E2E0CF"};
// D borrows the reference's surface: blush paper and navy ink, with navy as a second, quieter anchor colour.
NEUT.D = {"canvas":"#FCF8F7","subtle":"#F4EDEB","cardledge":"#E1D4D3","content":"#152C5E","muted":"#58637B","border":"#EEE5E5","borderstrong":"#D7CACA","track":"#F0E7E7","navy":"#152C5E","navyledge":"#081431","navymuted":"#C1CBDF"};
// H · Six panels (reference 4): every colour is from the poster or a shade of one. Cream paper, charcoal ink,
// a cobalt stage, and charcoal (not periwinkle) as the action colour, so nothing on screen is off-palette.
NEUT.H = {"canvas":"#FAF6F2","subtle":"#F1EAE3","cardledge":"#D8CFC6","content":"#262426","muted":"#676167","border":"#EAE3DC","borderstrong":"#CFC6BD","track":"#EAE3DC",
  "stage":"#3359A6","stage2":"#3C63B0","stagemuted":"#D2DFF6","stagetrack":"#97ABD2","stageink":"#FAF6F2",
  "brand":{"face":"#262426","ledge":"#0C0B0C","on":"#FAF6F2","soft":"#F0E8E0","softledge":"#D3C9BE","ink":"#262426"}};
// I · Shape cards (reference 5): every role takes its nearest colour on the flash-card sheet. Periwinkle → navy,
// iris stage → purple, mint → green, paper → ice, ink → the sheet's black. White isn't on the sheet, so cards are an ice tint.
NEUT.I = {"canvas":"#D8F2F1","card":"#F4FCFC","rim":"#D8F2F1","subtle":"#CCE8E7","cardledge":"#B1D2D1","content":"#000000","muted":"#425B5A","border":"#C8E5E4","borderstrong":"#A5C5C4","track":"#C8E5E4",
  "stage":"#683496","stage2":"#7847A6","stagemuted":"#D3C0F7","stagetrack":"#916CB9","stageink":"#D8F2F1",
  "brand":{"face":"#275B94","ledge":"#143E6B","on":"#D8F2F1","soft":"#DAEAFC","softledge":"#AFCEF1","ink":"#275B94"},
  "done":{"face":"#57BE6D","ledge":"#2E8644","on":"#000000"}};
NEUT.H.rim = "#FAF6F2";
// J · Category tiles (reference 6): the brand is the Personal care bottle's lavender, set in black because white fails on it;
// its tint is that tile's own periwinkle. Navy (the clothing tile) is ink and stage; leaf mint is done; paper is a tint of the plants tile's sand.
NEUT.J = {"canvas":"#FCF3E4","subtle":"#F4E8D4","cardledge":"#DDCFB8","content":"#262C46","muted":"#545A6F","border":"#EEE1CD","borderstrong":"#D5C5AB","track":"#EEE1CD",
  "stage":"#262C46","stage2":"#343B58","stagemuted":"#BBCFFF","stagetrack":"#49516F","stageink":"#FEFEFF",
  "brand":{"face":"#8E86E9","ledge":"#6357BA","on":"#141414","soft":"#BBCFFF","softledge":"#98B0EB","ink":"#5443AB"},
  "done":{"face":"#06F3A6","ledge":"#02AD75","on":"#262C46"}};
const BRAND = {"face":"#6265ED","ledge":"#423EBB","on":"#FFFFFF","soft":"#E9EDFF","softledge":"#C5CEFF","ink":"#3733A0"} ;
const DONE = {"face":"#5FD37F","ledge":"#25984D","on":"#033816"} ;

const OPTIONS = [
  { id: "A", name: "Paper & ink", mood: "Calm and grown-up. Colour is rare, so when it appears it means something.",
    rules: ["White cards on warm paper. Nothing is filled with colour except indigo, and indigo only means <i>act</i> or <i>chosen for you</i>.",
            "A dimension is a <b>token</b> — a filled circle with its icon — plus its name. Never a card fill.",
            "The recommended program is the one indigo card on the screen; its button inverts to white."] },
  { id: "B", name: "Sherbet on cream", mood: "Warm and playful. Colour everywhere, but one family — every tint is the same lightness, so nothing shouts.",
    rules: ["Cream table, white cards. A dimension may tint a card, but only at the shared tint level, edged and slabbed in its own deeper shade.",
            "Text on a tint is always that dimension's ink; the week number is set big in it.",
            "Indigo stays the only action colour; the recommended program wears an indigo frame, not an indigo fill."] },
  { id: "C", name: "Arcade night", tag: "Earlier pick", mood: "Bold and game-like. Big moments happen on an iris stage; everyday reading sits on warm paper below. Drawn with the old brand micro-palette (iris, periwinkle, mint, paper, ink). Was the chosen base until D replaced it; its full night screen survives, for welcome and program complete only.",
    rules: ["Results and program headers are a <b>stage</b>: deep indigo, white type, vivid dimension colours.",
            "Below the stage, white cards and tokens only — vivid colour stays on the stage, where it can't clash with reading.",
            "The stage makes indigo the brand without filling every button with it."] },
  { id: "D", name: "Blush & navy", tag: "Chosen structure · with J", mood: "From the reference: blush paper, navy ink, colour as numbered discs. Editorial and warm — navy grounds it, so the category colours can be bright.",
    rules: ["Blush canvas, white cards, navy text instead of near-black — every neutral leans warm, the ink leans blue.",
            "Navy is the anchor: the recommended program is a navy card with an inverted button. Indigo stays the action colour.",
            "Dimensions are numbered or iconed discs, as in the reference; no tinted cards."] },
  { id: "E", name: "Iris & apricot", tag: "New · ref 2", mood: "From the iris/apricot swatch card: two poles, cool and warm. The stage turns apricot and every word on it is iris. Nothing on screen is black or white text on colour; it is always one palette colour on another.",
    rules: ["Warm apricot <b>stage</b> for moments, set in iris type; cream table below. Iris replaces near-black for all text.",
            "The recommended program is the one <b>iris</b> card: the cool pole, under the warm stage. Periwinkle stays the action colour.",
            "Risk: a yellow-orange stage puts Sun and Tangerine tokens on a near-match ground; they need the sticker rim."] },
  { id: "F", name: "Poster stage", tag: "Earlier pick, with C", mood: "From the Grandmama poster series: each program gets its own poster. Iris stays the brand's stage (welcome, results, paywall); the program's own moments (its header, Today, week complete) sit on its lead dimension's colour, with one big figure in the partner colour.",
    rules: ["Two kinds of stage: <b>iris</b> for the brand, the <b>program's colour</b> for the program. A user in a Presence program lives on Lagoon.",
            "On a coloured stage, type is the dimension's deep colour, never white: colour on colour, as in the posters.",
            "The dimension's <b>secondary</b> draws everything on its colour: type, icons, the today ring, and one large figure bleeding off the stage corner."] },
  { id: "G", name: "Orchard", tag: "New · ref 1", mood: "From the slanted-band poster: cream paper and a program drawn as one sweep of colour. The path is the one place colour fills a card; every label on a band is another colour from the sweep.",
    rules: ["Cream paper, green-black ink. Results stay on paper; no stage.",
            "The program path is a stack of <b>slanted bands</b>, one per week, in its dimension's face, with every word on it in that dimension's deep colour.",
            "This brings tinted cards back (why B was rejected); it holds only because it happens on one screen. Small text in the deep colour falls to 3.6–3.9:1 on Orchid and Rose, so their outcome line would need a lighter face before this shipped."] },
  { id: "H", name: "Six panels", tag: "New · ref 4", cat: "panels", mood: "From the six-panel poster, using only its ten colours and shades of them. Cream paper and charcoal type; results on a cobalt stage set in cream; the program's own screens on its panel colour, as in F.",
    rules: ["Always wears the <b>Six panels</b> dimension set; the set picker above does not change it.",
            "<b>Charcoal</b> is the action colour (cream label, 14.3:1), because periwinkle is not in the poster. A charcoal button reads as ink, not as a dimension, but it gives up the brand's one ownable hue.",
            "On a panel stage, type is charcoal on light panels and cream on cobalt and plum (all ≥ 4.8:1); the panel's own shape colour is the figure only, never type."] },
  { id: "I", name: "Shape cards", tag: "New · ref 5", cat: "shapes", mood: "From the shape flash-card sheet, and nothing else. Every brand role took the sheet's nearest colour: navy acts, purple is the stage, green is done, ice is the paper, black is the ink. The six dimensions were then picked from what was left. Program screens sit on their card's colour, as in F.",
    rules: ["<b>Navy</b> <code>#275B94</code> is the action colour: the sheet's nearest to periwinkle (ΔE 16.0; purple was 16.9). Ice label, 5.9:1.",
            "Purple stage set in ice, with lilac for secondary text (5.0:1), as on the sheet's Rainbow card. The sheet has no white, so cards are an ice tint and every rim is ice.",
            "Coral, the sheet's loudest colour, is left out: for deuteranopes it merges with the done green (ΔE 4.9). Forest is the one green dimension; it stays 9.9 from done, but a dark green next to a green tick is the risk to watch."] },
  { id: "J", name: "Category tiles", tag: "Chosen colours · with D", cat: "tiles", mood: "From the category-tile sheet, with the Personal care bottle's lavender as the brand. Warm sand paper, navy ink, a navy stage, and the bottle's own tile periwinkle as every selected state. Program screens sit on their tile's colour, as in F.",
    rules: ["<b>Lavender</b> <code>#8E86E9</code> is the action colour, with a <b>black</b> label (5.9:1). The sheet sets it in white, but white on it is 3.1:1, the same failure that ruled out <code>#818CF8</code>.",
            "Selected options and your lowest scores sit on <b>periwinkle</b> <code>#BBCFFF</code>, the bottle's own tile; their text is a deep lavender (4.9:1).",
            "Navy stage set in white with periwinkle secondary text (8.8:1). The sheet's blue <code>#373EE6</code> is left out of the dimensions: it would read as a darker button."] },
];

// Scoped tokens: each option's container carries its own neutrals; the category set is shared and switchable.
function applyPal() {
  let css = "";
  for (const o of OPTIONS) {
    const n = NEUT[o.id], b = n.brand || BRAND, g = n.done || DONE, card = n.card || "#FFFFFF";
    css += `.pal-${o.id}{--rim:${n.rim || "#FFFFFF"};--canvas:${n.canvas};--canvas-subtle:${n.subtle};--card:${card};--surface:${card};--card-ledge:${n.cardledge};--content:${n.content};--muted:${n.muted};--border:${n.border};--border-strong:${n.borderstrong};--track:${n.track};--accent:${b.ink};--accent-soft:${b.soft};`;
    css += `--indigo-face:${b.face};--indigo-ledge:${b.ledge};--indigo-on:${b.on};--indigo-soft:${b.soft};--indigo-soft-ledge:${b.softledge};--indigo-ink:${b.ink};`;
    css += `--gray-face:${card};--gray-ledge:${n.cardledge};--gray-on:${n.content};--gray-soft:${card};--gray-soft-ledge:${n.cardledge};--gray-ink:${n.content};`;
    css += `--green-face:${g.face};--green-ledge:${g.ledge};--green-on:${g.on};`;
    if (n.navy) css += `--navy:${n.navy};--navy-ledge:${n.navyledge};--navy-muted:${n.navymuted};`;
    if (n.stage) css += `--stage:${n.stage};--stage-2:${n.stage2};--stage-muted:${n.stagemuted};--stage-track:${n.stagetrack};--stage-ink:${n.stageink || "#FFFFFF"};`;
    css += "}";
  }
  for (const h of ["indigo", "gray", "green"]) css += `.pal .hue-${h}{` + ["face", "ledge", "on", "soft", "soft-ledge", "ink"].map((r) => `--${r}:var(--${h}-${r}, var(--${h}-face));`).join("") + "}";
  css += `.pal .hue-white{--face:#FFFFFF;--ledge:var(--indigo-ledge);--on:var(--indigo-ink);}`;
  for (const [k, set] of Object.entries(CATS)) for (const [d, v] of Object.entries(set.dims))
    css += `.cat-${k} .dim-${d}${k === CAT ? `,.pal .dim-${d}` : ""}{--d-face:${v.face};--d-tint:${v.tint};--d-edge:${v.edge};--d-ink:${v.ink};--d-glyph:${v.glyph};--d-pair:${v.pair || v.edge};--d-deep:${v.deep || v.ink};}`;
  // An option with its own set ignores the picker (emitted last, so it wins at equal specificity).
  for (const o of OPTIONS) if (o.cat) for (const [d, v] of Object.entries(CATS[o.cat].dims))
    css += `.pal-${o.id} .dim-${d}{--d-face:${v.face};--d-tint:${v.tint};--d-edge:${v.edge};--d-ink:${v.ink};--d-glyph:${v.glyph};--d-pair:${v.pair || v.edge};--d-deep:${v.deep || v.ink};}`;
  let el = document.getElementById("pal-css");
  if (!el) el = document.head.appendChild(Object.assign(document.createElement("style"), { id: "pal-css" }));
  el.textContent = css;
}

// Shared pieces (tokenX, effort, bestTag, dimLabel, meta, scoreRows, altRow) live in parts.js.

function resultsX(o) {
  const sorted = [...DIMS].sort((a, b) => a.score - b.score), low = sorted.slice(0, 2).map((d) => d.id);
  const onStage = ["C", "E", "F", "H", "I", "J"].includes(o.id);
  const head = `<div class="stack"><div class="t-display">Here's what we found</div><div class="t-body ${onStage ? "stage-muted" : "muted"}">Here is how you scored, and the program built around your lowest areas.</div></div>`;
  const scores = `<div class="stack g12"><div class="between"><span class="t-overline ${onStage ? "stage-muted" : "muted"}">Your scores</span><span class="starthere">${icon("star")}Start here</span></div><div class="scores">${scoreRows(low)}</div>
    <p class="t-body ${onStage ? "stage-muted" : ""}">Your <b>curiosity</b> score suggests you've settled into assumptions about who your partner is.</p></div>`;
  const heroInner = (inv) => `${bestTag()}<div class="hrow" style="gap:6px">${tokenX(dimById("presence"), 30)}${tokenX(dimById("initiative"), 30)}</div>
    <div class="stack g4"><div class="t-heading">Showing up fully</div><div class="t-body">Works Presence, your lowest score, with Initiative.</div></div><div class="wrap" style="gap:14px">${meta()}</div>
    <div class="stack g4" style="margin-top:4px">${btn("Choose this program", inv ? "white" : "indigo")}${btnText("Preview")}</div>`;
  const lead = dimById(PROGRAM.primary);
  const hero = o.id === "A" ? `<div class="hero hero-fill">${heroInner(true)}</div>` : o.id === "D" || o.id === "E" ? `<div class="hero hero-fill hero-navy">${heroInner(true)}</div>`
    : ["F", "H", "I", "J"].includes(o.id) ? `<div class="hero hero-frame hero-poster dim-${lead.id}"><div class="hp-band"><i class="pfig"></i></div>${heroInner(false)}</div>` : `<div class="hero hero-frame">${heroInner(false)}</div>`;
  const program = `<div class="stack g12"><span class="t-overline muted">Your program</span>${hero}${altRow(o)}</div>`;
  if (onStage) return `<div class="stage">${head}${scores}</div><div class="on-table stack g24">${program}</div>`;
  return head + `<div class="card-flat">${scores}</div>` + program;
}

function overviewX(o) {
  const weeks = PROGRAM.weeks.map(([t, outc, dimId, lvl], i) => ({ t, outc, d: dimById(dimId), lvl, n: i + 1 }));
  const head = (cls = "") => `<div class="stack g4"><span class="t-overline ${cls}">Your program</span><div class="t-display">${PROGRAM.name}</div><div class="wrap ${cls}" style="gap:14px;margin-top:4px">${meta()}</div></div>`;
  if (o.id === "B") return head("muted") + `<div class="stack g12">${weeks.map((w) => `<div class="wk-tint dim-${w.d.id}"><span class="wk-num">${w.n}</span><div class="stack g4 grow"><div class="t-subhead">${w.t}</div><div class="t-caption">${w.outc}</div><div class="between" style="margin-top:6px">${dimLabel(w.d)}${effort(w.lvl)}</div></div></div>`).join("")}</div>`;
  const path = `<div class="path">${weeks.map((w) => `<div class="pstep"><div class="pnode">${tokenX(w.d, 40, `<b>${w.n}</b>`)}</div><div class="card-flat stack g4 grow"><div class="t-subhead">${w.t}</div><div class="t-caption muted">${w.outc}</div><div class="between" style="margin-top:6px">${dimLabel(w.d)}${effort(w.lvl)}</div></div></div>`).join("")}</div>`;
  const track = `<div class="minitrack">${weeks.map((w) => tokenX(w.d, 44, `<b>${w.n}</b>`)).join("<i></i>")}</div>`;
  if (o.id === "C" || o.id === "E") return `<div class="stage">${head("stage-muted")}${track}</div><div class="on-table">${path}</div>`;
  if (["F", "H", "I", "J"].includes(o.id)) { const lead = dimById(PROGRAM.primary);
    return `<div class="stage dimstage dim-${lead.id}"><i class="pfig"></i><i class="pfig2"></i>${head("stage-muted")}${track}</div><div class="on-table">${path}</div>`; }
  if (o.id === "G") return head("muted") + `<div class="bands">${weeks.map((w, i) => `<div class="band-o dim-${w.d.id}" style="--tilt:${i % 2 ? 1.6 : -1.6}deg"><span class="wk-num">${w.n}</span><div class="stack g4 grow"><div class="t-subhead">${w.t}</div><div class="t-caption">${w.outc}</div><div class="between" style="margin-top:6px"><span class="t-label">${w.d.name}</span>${effort(w.lvl)}</div></div></div>`).join("")}</div>`;
  return head("muted") + path;
}

function primitivesX() {
  return `<div class="stack g12">${btn("Continue")}${btn("Preview", "gray")}
    <div class="stack" data-group>${option("Together", true)}${option("Living apart")}</div>
    <div class="wrap" style="gap:6px">${DIMS.map((d) => tokenX(d, 30)).join("")}</div>
    <div class="wrap" style="gap:14px">${bestTag()}${effort("Easy")}${effort("Moderate")}${effort("Vulnerable")}</div></div>`;
}

function swatches(o) {
  const n = NEUT[o.id], b = n.brand || BRAND, dims = CATS[o.cat || CAT].dims;
  const sw = (hex, label) => `<span class="psw"><i style="background:${hex}"></i><small>${label}</small></span>`;
  return `<div class="wrap" style="gap:6px">${sw(b.face, "brand")}${sw(b.ledge, "slab")}${sw(b.soft, "tint")}${sw(n.canvas, "canvas")}${sw(n.card || "#FFFFFF", "card")}${sw(n.content, "ink")}${n.stage ? sw(n.stage, "stage") : ""}</div>
    <div class="dimgrid">${DIMS.map((d) => `<span style="background:${dims[d.id].face}"></span>`).join("")}${DIMS.map((d) => `<span style="background:${dims[d.id].tint}"></span>`).join("")}</div>`;
}

function renderPalettes() {
  return OPTIONS.map((o) => `<section class="pal pal-${o.id} prow" id="opt-${o.id}">
    <div class="pinfo spec"><header><b>${o.id} · ${o.name}</b>${o.tag ? `<small>${o.tag}</small>` : ""}</header><p class="t-body">${o.mood}</p>${swatches(o)}
      <ol class="rules">${o.rules.map((r) => `<li>${r}</li>`).join("")}</ol><h5>Primitives in this palette</h5>${primitivesX()}</div>
    ${phone(`${o.id}.results`, "results-step.tsx", resultsX(o), { cls: `ph-${o.id}` })}
    ${phone(`${o.id}.program-overview`, "program-overview-step.tsx", overviewX(o), { cls: `ph-${o.id}`, foot: `${btnText("Back")}${btn("Create account &amp; start week 1")}` })}
  </section>`).join("");
}

/** The category-colour comparison strip: each set, its six tokens, bars, and how it survives colour blindness. */
function renderCats() {
  const sim = (set, key) => `<div class="simrow"><small>${key}</small>${DIMS.map((d) => `<i style="background:${set.dims[d.id][key]}"></i>`).join("")}</div>`;
  return `<div class="catgrid">${Object.entries(CATS).map(([k, set]) => { const c = set.closest, weak = Math.min(c.deuteranopia[0], c.protanopia[0]);
    return `<button class="catcard cat-${k} ${k === CAT ? "on" : ""}" data-cat="${k}">
      <span class="between"><b class="t-subhead">${set.name}</b>${k === CAT ? `<span class="t-caption accent">Applied below</span>` : `<span class="t-caption muted">Use this set</span>`}</span>
      <span class="t-caption muted" style="min-height:60px">${set.blurb}</span>
      <span class="toks">${DIMS.map((d) => `<span class="tokname">${tokenX(d, 40)}<small>${d.name}</small></span>`).join("")}</span>
      <span class="minibars">${DIMS.map((d) => `<span class="sbar dim-${d.id}"><i style="width:${d.score}%"></i></span>`).join("")}</span>
      <span class="tints">${DIMS.map((d) => `<span class="dim-${d.id}">${icon(d.icon)}${set.dims[d.id].cname || d.name}</span>`).join("")}</span>
      <span class="pairs">${DIMS.map((d) => `<span class="dim-${d.id}"><i></i></span>`).join("")}</span>
      ${sim(set, "deutan")}${sim(set, "protan")}
      <span class="t-caption ${weak < 5 ? "danger" : "muted"}">Closest pair for colour-blind users: ${c.deuteranopia[1]} / ${c.deuteranopia[2]} at ΔE ${c.deuteranopia[0]} (deuteranopia), ${c.protanopia[0]} (protanopia)${weak < 5 ? " — too close" : ""}</span>
      ${set.vsBrand ? `<span class="t-caption ${set.vsBrand[0] < 5 ? "danger" : "muted"}">Closest to a brand colour: ${set.vsBrand[1]} / ${set.vsBrand[2]} at ΔE ${set.vsBrand[0]} (${set.vsBrand[3]})${set.vsBrand[0] < 5 ? " — could read as act/done" : ""}</span>` : ""}
    </button>`; }).join("")}</div>`;
}
