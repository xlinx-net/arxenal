// Written by scripts/generate.ts from ../catalogue. Change that, and run it again.
/** What A2UI's catalog of these components has, as src/a2ui needs it. Only `@xlinx/arxenal/a2ui` ships it. */
export interface Property {
  readonly key: string;
  /** As the catalogue calls it. What A2UI's basic catalog has is only known by its key. */
  readonly option?: string;
  readonly type: string;
  readonly required?: boolean;
  readonly nullable?: boolean;
  /** A number that the empty text says there is none of. */
  readonly canBeNone?: boolean;
  readonly holes?: boolean;
  readonly values?: readonly string[];
  readonly fields?: readonly Property[];
  readonly of?: string;
  readonly args?: readonly string[];
  readonly least?: number;
}
export interface ComponentTable {
  readonly also?: readonly string[];
  readonly hasId?: boolean;
  readonly children?: string;
  readonly over?: boolean;
  readonly properties: readonly Property[];
}
export const groups: Readonly<Record<string, readonly Property[]>> = {
  control: [{"key":"disabled","option":"disabled","type":"bool"},{"key":"hidden","option":"hidden","type":"bool"},{"key":"learning","option":"learning","type":"bool"},{"key":"whyDisabled","option":"why_disabled","type":"string"}],
  value: [{"key":"changed","option":"changed","type":"bool"},{"key":"now","option":"now","type":"string"}],
  field: [{"key":"required","option":"required","type":"bool"},{"key":"changed","option":"changed","type":"bool"},{"key":"now","option":"now","type":"string"}],
  sensor: [{"key":"age","option":"age","type":"whole","nullable":true}],
  range: [{"key":"marks","option":"marks","type":"records","fields":[{"key":"value","option":"value","type":"number","nullable":true},{"key":"word","option":"word","type":"string"},{"key":"at","option":"at","type":"whole","nullable":true}]},{"key":"scale","option":"scale","type":"scale","nullable":true},{"key":"steps","option":"steps","type":"whole"},{"key":"defaultValue","option":"default_value","type":"number","nullable":true},{"key":"says","option":"says","type":"records","fields":[{"key":"value","option":"value","type":"number","required":true},{"key":"text","option":"text","type":"string","required":true}]},{"key":"onlySays","option":"only_says","type":"bool"},{"key":"passing","option":"passing","type":"bool"},{"key":"mustReach","option":"must_reach","type":"bool"}],
  parts: [{"key":"disabledParts","option":"disabled_parts","type":"records","fields":[{"key":"part","option":"part","type":"string","required":true},{"key":"why","option":"why","type":"string"}]},{"key":"partNames","option":"part_names","type":"records","fields":[{"key":"part","option":"part","type":"string","required":true},{"key":"name","option":"name","type":"string"},{"key":"letter","option":"letter","type":"string"}]}],
};
export const components: Readonly<Record<string, ComponentTable>> = {
  page: {"children":"any","properties":[{"key":"title","option":"title","type":"string"},{"key":"gap","option":"gap","type":"whole"},{"key":"centered","option":"centered","type":"bool"},{"key":"height","option":"height","type":"whole"}]},
  button: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"variant","option":"variant","type":"enum","values":["solid","soft","outline","ghost"]},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"size","option":"size","type":"enum","values":["small","medium","large"]},{"key":"width","option":"width","type":"width"},{"key":"primary","option":"primary","type":"bool"},{"key":"onPress","option":"on_press","type":"action","args":[]},{"key":"loading","option":"loading","type":"bool"}]},
  icon_button: {"also":["control"],"properties":[{"key":"icon","option":"icon","type":"icon","required":true},{"key":"label","option":"label","type":"string","required":true},{"key":"onPress","option":"on_press","type":"action","required":true,"args":[]},{"key":"variant","option":"variant","type":"enum","values":["solid","soft","outline","ghost"]},{"key":"size","option":"size","type":"enum","values":["small","medium","large"]}]},
  segmented: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"choices","option":"choices","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"chosen","option":"chosen","type":"whole"},{"key":"size","option":"size","type":"enum","values":["small","medium","large"]},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["index"]},{"key":"resetTo","option":"reset_to","type":"string"}]},
  toggle: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"on","option":"on","type":"bool","nullable":true},{"key":"showsLabel","option":"shows_label","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["on"]},{"key":"resetTo","option":"reset_to","type":"bool","nullable":true},{"key":"passing","option":"passing","type":"bool"}]},
  checkbox: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"on","option":"on","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["on"]},{"key":"resetTo","option":"reset_to","type":"bool","nullable":true},{"key":"passing","option":"passing","type":"bool"}]},
  radio: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"choices","option":"choices","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"chosen","option":"chosen","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["index"]},{"key":"resetTo","option":"reset_to","type":"string"}]},
  chip: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"on","option":"on","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["on"]},{"key":"resetTo","option":"reset_to","type":"bool","nullable":true},{"key":"passing","option":"passing","type":"bool"}]},
  slider: {"also":["range","value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"fill","option":"fill","type":"enum","values":["zero","start","none"]},{"key":"fillFrom","option":"fill_from","type":"number","nullable":true},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["value"]}]},
  fader: {"also":["range","value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"length","option":"length","type":"whole"},{"key":"ruler","option":"ruler","type":"bool"},{"key":"showsValue","option":"shows_value","type":"bool"},{"key":"showsLabel","option":"shows_label","type":"bool"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"fill","option":"fill","type":"enum","values":["zero","start","none"]},{"key":"fillFrom","option":"fill_from","type":"number","nullable":true},{"key":"width","option":"width","type":"width"},{"key":"sprung","option":"sprung","type":"bool"},{"key":"pickup","option":"pickup","type":"number","nullable":true},{"key":"takesHold","option":"takes_hold","type":"enum","values":["pickup","jump","scaled"]},{"key":"onChange","option":"on_change","type":"action","args":["value"]},{"key":"onControl","option":"on_control","type":"action","args":["at"]}]},
  range_slider: {"also":["value","control","parts"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"low","option":"low","type":"number"},{"key":"high","option":"high","type":"number"},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["low","high"]},{"key":"lowSays","option":"low_says","type":"records","fields":[{"key":"value","option":"value","type":"number","required":true},{"key":"text","option":"text","type":"string","required":true}]},{"key":"highSays","option":"high_says","type":"records","fields":[{"key":"value","option":"value","type":"number","required":true},{"key":"text","option":"text","type":"string","required":true}]}]},
  dial: {"also":["range","value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"size","option":"size","type":"whole"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"showsLabel","option":"shows_label","type":"bool"},{"key":"endless","option":"endless","type":"bool"},{"key":"letsThrough","option":"lets_through","type":"bool"},{"key":"fill","option":"fill","type":"enum","values":["zero","start","none"]},{"key":"fillFrom","option":"fill_from","type":"number","nullable":true},{"key":"sprung","option":"sprung","type":"bool"},{"key":"pickup","option":"pickup","type":"number","nullable":true},{"key":"takesHold","option":"takes_hold","type":"enum","values":["pickup","jump","scaled"]},{"key":"onChange","option":"on_change","type":"action","args":["value"]}]},
  number: {"also":["range","value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["value"]}]},
  rating: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"whole"},{"key":"max","option":"max","type":"whole"},{"key":"icon","option":"icon","type":"icon"},{"key":"onChange","option":"on_change","type":"action","args":["value"]}]},
  cell: {"also":["value","control","parts"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"on","option":"on","type":"bool"},{"key":"amount","option":"amount","type":"number"},{"key":"twoSided","option":"two_sided","type":"bool"},{"key":"step","option":"step","type":"number"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"color","option":"color","type":"color","nullable":true},{"key":"held","option":"held","type":"bool"},{"key":"size","option":"size","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"},{"key":"momentary","option":"momentary","type":"bool"},{"key":"amountMarks","option":"amount_marks","type":"records","fields":[{"key":"value","option":"value","type":"number","nullable":true},{"key":"word","option":"word","type":"string"},{"key":"at","option":"at","type":"whole","nullable":true}]},{"key":"amountResetTo","option":"amount_reset_to","type":"number","nullable":true},{"key":"amountEnding","option":"amount_ending","type":"string"},{"key":"onChange","option":"on_change","type":"action","args":["on"]},{"key":"onAmount","option":"on_amount","type":"action","args":["amount"]},{"key":"onHold","option":"on_hold","type":"action","args":["held"]},{"key":"onPress","option":"on_press","type":"action","args":[]},{"key":"amountSays","option":"amount_says","type":"records","fields":[{"key":"value","option":"value","type":"number","required":true},{"key":"text","option":"text","type":"string","required":true}]}]},
  cell_grid: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"rows","option":"rows","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"columns","option":"columns","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"cells","option":"cells","type":"records","fields":[{"key":"row","option":"row","type":"string","required":true},{"key":"column","option":"column","type":"string","required":true},{"key":"on","option":"on","type":"bool"},{"key":"amount","option":"amount","type":"number"},{"key":"color","option":"color","type":"color","nullable":true},{"key":"held","option":"held","type":"bool"}]},{"key":"twoSided","option":"two_sided","type":"bool"},{"key":"step","option":"step","type":"number"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"size","option":"size","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"amountMarks","option":"amount_marks","type":"records","fields":[{"key":"value","option":"value","type":"number","nullable":true},{"key":"word","option":"word","type":"string"},{"key":"at","option":"at","type":"whole","nullable":true}]},{"key":"amountResetTo","option":"amount_reset_to","type":"number","nullable":true},{"key":"amountEnding","option":"amount_ending","type":"string"},{"key":"onChange","option":"on_change","type":"action","args":["row","column","on"]},{"key":"onAmount","option":"on_amount","type":"action","args":["row","column","amount"]},{"key":"onHold","option":"on_hold","type":"action","args":["row","column","held"]}]},
  progress: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"}]},
  progress_ring: {"properties":[{"key":"value","option":"value","type":"number"},{"key":"text","option":"text","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"size","option":"size","type":"whole"}]},
  gauge: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number"},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"bands","option":"bands","type":"records","fields":[{"key":"to","option":"to","type":"number","required":true},{"key":"tone","option":"tone","type":"enum","required":true,"values":["primary","neutral","success","warning","danger"]}]},{"key":"size","option":"size","type":"whole"}]},
  spinner: {"properties":[{"key":"size","option":"size","type":"enum","values":["small","medium","large"]}]},
  skeleton: {"properties":[{"key":"shape","option":"shape","type":"enum","required":true,"values":["line","circle","box"]},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"}]},
  stat: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"unit","option":"unit","type":"string"},{"key":"change","option":"change","type":"string"},{"key":"changeTone","option":"change_tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"trend","option":"trend","type":"enum","values":["none","up","down"]},{"key":"icon","option":"icon","type":"icon"},{"key":"width","option":"width","type":"width"}]},
  sparkline: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"values","option":"values","type":"numbers","holes":true},{"key":"marked","option":"marked","type":"whole"},{"key":"step","option":"step","type":"number"},{"key":"leastStep","option":"least_step","type":"number","nullable":true},{"key":"unit","option":"unit","type":"string"},{"key":"bars","option":"bars","type":"bool"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"}]},
  reading: {"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"text","option":"text","type":"string"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"past","option":"past","type":"numbers","holes":true},{"key":"leastStep","option":"least_step","type":"number","nullable":true},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"}]},
  line_chart: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"points","option":"points","type":"records","fields":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"id","option":"id","type":"string"}]},{"key":"series","option":"series","type":"records","fields":[{"key":"label","option":"label","type":"string"},{"key":"values","option":"values","type":"numbers","holes":true},{"key":"tone","option":"tone","type":"enum","nullable":true,"values":["primary","neutral","success","warning","danger"]},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"leastStep","option":"least_step","type":"number","nullable":true}]},{"key":"point","option":"point","type":"whole"},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"leastStep","option":"least_step","type":"number","nullable":true},{"key":"unit","option":"unit","type":"string"},{"key":"ownScales","option":"own_scales","type":"bool"},{"key":"filled","option":"filled","type":"bool"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"},{"key":"onChange","option":"on_change","type":"action","args":["point"]}]},
  bar_chart: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"points","option":"points","type":"records","fields":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"id","option":"id","type":"string"}]},{"key":"point","option":"point","type":"whole"},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"},{"key":"onChange","option":"on_change","type":"action","args":["point"]}]},
  level_meter: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number"},{"key":"peak","option":"peak","type":"number","nullable":true},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"bands","option":"bands","type":"records","fields":[{"key":"to","option":"to","type":"number","required":true},{"key":"tone","option":"tone","type":"enum","required":true,"values":["primary","neutral","success","warning","danger"]}]},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"}]},
  range_bar: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number"},{"key":"low","option":"low","type":"number"},{"key":"high","option":"high","type":"number"},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"outside","option":"outside","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"}]},
  donut: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"shares","option":"shares","type":"records","fields":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number"},{"key":"id","option":"id","type":"string"}]},{"key":"total","option":"total","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"legend","option":"legend","type":"bool"},{"key":"size","option":"size","type":"whole"},{"key":"width","option":"width","type":"width"}]},
  usage_bar: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"shares","option":"shares","type":"records","fields":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number"},{"key":"id","option":"id","type":"string"}]},{"key":"total","option":"total","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"legend","option":"legend","type":"bool"},{"key":"size","option":"size","type":"whole"},{"key":"width","option":"width","type":"width"}]},
  badge: {"properties":[{"key":"text","option":"text","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"variant","option":"variant","type":"enum","values":["solid","soft","outline","ghost"]}]},
  avatar: {"properties":[{"key":"name","option":"name","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"picture","option":"picture","type":"picture"},{"key":"size","option":"size","type":"enum","values":["small","medium","large"]},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"dot","option":"dot","type":"bool"}]},
  card: {"also":["control"],"hasId":true,"children":"any","properties":[{"key":"title","option":"title","type":"string"},{"key":"text","option":"text","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"gap","option":"gap","type":"whole"},{"key":"flush","option":"flush","type":"bool"},{"key":"onPress","option":"on_press","type":"action","args":[]}]},
  row: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"detail","option":"detail","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"avatar","option":"avatar","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"trailing","option":"trailing","type":"enum","values":["none","chevron","switch","check"]},{"key":"on","option":"on","type":"bool"},{"key":"onPress","option":"on_press","type":"action","args":[]},{"key":"onChange","option":"on_change","type":"action","args":["on"]}]},
  section: {"properties":[{"key":"label","option":"label","type":"string","required":true},{"key":"value","option":"value","type":"string"}]},
  divider: {"properties":[{"key":"label","option":"label","type":"string"}]},
  text: {"properties":[{"key":"text","option":"text","type":"string"},{"key":"muted","option":"muted","type":"bool"},{"key":"title","option":"title","type":"bool"},{"key":"align","option":"align","type":"enum","values":["left","center","right"]},{"key":"maxLines","option":"max_lines","type":"whole"},{"key":"width","option":"width","type":"width"}]},
  marquee: {"properties":[{"key":"text","option":"text","type":"string"},{"key":"muted","option":"muted","type":"bool"},{"key":"title","option":"title","type":"bool"},{"key":"align","option":"align","type":"enum","values":["left","center","right"]},{"key":"speed","option":"speed","type":"whole"},{"key":"moves","option":"moves","type":"bool"},{"key":"at","option":"at","type":"number"},{"key":"width","option":"width","type":"width"}]},
  alert: {"also":["control"],"hasId":true,"properties":[{"key":"title","option":"title","type":"string"},{"key":"text","option":"text","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"icon","option":"icon","type":"icon"},{"key":"canClose","option":"can_close","type":"bool"},{"key":"onClose","option":"on_close","type":"action","args":[]}]},
  empty: {"properties":[{"key":"icon","option":"icon","type":"icon"},{"key":"title","option":"title","type":"string"},{"key":"text","option":"text","type":"string"},{"key":"action","option":"action","type":"string"},{"key":"onAction","option":"on_action","type":"action","args":[]}]},
  timeline: {"properties":[{"key":"moments","option":"moments","type":"records","required":true,"fields":[{"key":"title","option":"title","type":"string"},{"key":"detail","option":"detail","type":"string"},{"key":"time","option":"time","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"done","option":"done","type":"bool"}]}]},
  steps: {"properties":[{"key":"steps","option":"steps","type":"strings","required":true},{"key":"now","option":"now","type":"whole"}]},
  breadcrumb: {"also":["control"],"properties":[{"key":"label","option":"label","type":"string","required":true},{"key":"path","option":"path","type":"records","required":true,"fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"onChange","option":"on_change","type":"action","args":["index"]}]},
  table: {"properties":[{"key":"head","option":"head","type":"strings"},{"key":"rows","option":"rows","type":"rows"},{"key":"align","option":"align","type":"enums","values":["left","center","right"]},{"key":"width","option":"width","type":"width"}]},
  qr_code: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"text","option":"text","type":"string"},{"key":"level","option":"level","type":"enum","values":["low","medium","quartile","high"]},{"key":"size","option":"size","type":"whole"}]},
  log_view: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"lines","option":"lines","type":"strings"},{"key":"rows","option":"rows","type":"whole"},{"key":"most","option":"most","type":"whole"},{"key":"width","option":"width","type":"width"}]},
  key_values: {"properties":[{"key":"title","option":"title","type":"string"},{"key":"rows","option":"rows","type":"records","fields":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"id","option":"id","type":"string"}]},{"key":"width","option":"width","type":"width"}]},
  code_block: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"text","option":"text","type":"string"},{"key":"rows","option":"rows","type":"whole"},{"key":"numbers","option":"numbers","type":"bool"},{"key":"width","option":"width","type":"width"}]},
  badge_row: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"badges","option":"badges","type":"records","fields":[{"key":"text","option":"text","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"variant","option":"variant","type":"enum","values":["solid","soft","outline","ghost"]}]},{"key":"most","option":"most","type":"whole"},{"key":"align","option":"align","type":"enum","values":["left","center","right"]},{"key":"width","option":"width","type":"width"}]},
  step_progress: {"properties":[{"key":"steps","option":"steps","type":"strings"},{"key":"step","option":"step","type":"whole"},{"key":"value","option":"value","type":"number"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"}]},
  status_dot: {"properties":[{"key":"text","option":"text","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"hollow","option":"hollow","type":"bool"}]},
  tabs: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"choices","option":"choices","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"chosen","option":"chosen","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["index"]}]},
  dots: {"properties":[{"key":"count","option":"count","type":"whole","required":true},{"key":"now","option":"now","type":"whole"}]},
  carousel: {"also":["control"],"hasId":true,"children":"pages","properties":[{"key":"label","option":"label","type":"string"},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"},{"key":"onChange","option":"on_change","type":"action","args":["page"]},{"key":"chosen","option":"chosen","type":"whole"}]},
  list: {"also":["control"],"hasId":true,"properties":[{"key":"title","option":"title","type":"string"},{"key":"items","option":"items","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"detail","option":"detail","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"chosen","option":"chosen","type":"bool"}]},{"key":"focused","option":"focused","type":"whole"},{"key":"onPick","option":"on_pick","type":"action","args":["index"]},{"key":"onFocus","option":"on_focus","type":"action","args":["index"]}]},
  wheel: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"items","option":"items","type":"strings"},{"key":"ids","option":"ids","type":"strings"},{"key":"chosen","option":"chosen","type":"whole"},{"key":"rows","option":"rows","type":"whole"},{"key":"loops","option":"loops","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["index"]},{"key":"resetTo","option":"reset_to","type":"string"}]},
  select: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"choices","option":"choices","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"chosen","option":"chosen","type":"whole"},{"key":"hint","option":"hint","type":"string"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["index"]}]},
  menu: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"items","option":"items","type":"records","fields":[{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"onPress","option":"on_press","type":"action","args":[]},{"key":"id","option":"id","type":"string"}]},{"key":"radial","option":"radial","type":"bool"},{"key":"variant","option":"variant","type":"enum","values":["solid","soft","outline","ghost"]},{"key":"showsLabel","option":"shows_label","type":"bool"}]},
  radial: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"items","option":"items","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"detail","option":"detail","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"chosen","option":"chosen","type":"bool"}]},{"key":"size","option":"size","type":"whole"},{"key":"letsThrough","option":"lets_through","type":"bool"},{"key":"onPick","option":"on_pick","type":"action","args":["index"]}]},
  accordion: {"also":["control"],"hasId":true,"children":"any","properties":[{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"text","option":"text","type":"string"},{"key":"open","option":"open","type":"bool"},{"key":"alone","option":"alone","type":"bool"},{"key":"onChange","option":"on_change","type":"action","args":["open"]}]},
  pager: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"page","option":"page","type":"whole"},{"key":"count","option":"count","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["page"]}]},
  bottom_bar: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"choices","option":"choices","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"chosen","option":"chosen","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["index"]}]},
  tree: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"nodes","option":"nodes","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"parent","option":"parent","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"detail","option":"detail","type":"string"}]},{"key":"open","option":"open","type":"strings"},{"key":"chosen","option":"chosen","type":"string"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["id"]},{"key":"onOpen","option":"on_open","type":"action","args":["id","open"]}]},
  transfer_list: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"items","option":"items","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"}]},{"key":"chosen","option":"chosen","type":"strings"},{"key":"availableLabel","option":"available_label","type":"string"},{"key":"chosenLabel","option":"chosen_label","type":"string"},{"key":"most","option":"most","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["chosen"]}]},
  tag_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"tags","option":"tags","type":"strings"},{"key":"most","option":"most","type":"whole"},{"key":"maxLength","option":"max_length","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["tags"]}]},
  combo_box: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"choices","option":"choices","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"chosen","option":"chosen","type":"whole"},{"key":"hint","option":"hint","type":"string"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["index"]}]},
  stepper: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"units","option":"units","type":"records","fields":[{"key":"label","option":"label","type":"string"},{"key":"id","option":"id","type":"string"},{"key":"factor","option":"factor","type":"number"},{"key":"offset","option":"offset","type":"number"},{"key":"step","option":"step","type":"number"}]},{"key":"unit","option":"unit","type":"string"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["value","unit"]},{"key":"mustReach","option":"must_reach","type":"bool"}]},
  pin_pad: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"digits","option":"digits","type":"whole"},{"key":"tries","option":"tries","type":"whole"},{"key":"onDone","option":"on_done","type":"action","args":["code"]},{"key":"onLocked","option":"on_locked","type":"action","args":[]}]},
  pad: {"also":["value","control","parts"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"x","option":"x","type":"number"},{"key":"y","option":"y","type":"number"},{"key":"minX","option":"min_x","type":"number"},{"key":"maxX","option":"max_x","type":"number"},{"key":"minY","option":"min_y","type":"number"},{"key":"maxY","option":"max_y","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"size","option":"size","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["x","y"]}]},
  reorder_list: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"items","option":"items","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["ids"]}]},
  dialog: {"hasId":true,"over":true,"properties":[{"key":"title","option":"title","type":"string"},{"key":"text","option":"text","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"buttons","option":"buttons","type":"records","fields":[{"key":"label","option":"label","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"onPress","option":"on_press","type":"action","args":[]},{"key":"id","option":"id","type":"string"}]},{"key":"canLeave","option":"can_leave","type":"bool"},{"key":"onClosed","option":"on_closed","type":"action","args":[]}]},
  sheet: {"hasId":true,"children":"any","over":true,"properties":[{"key":"title","option":"title","type":"string"},{"key":"height","option":"height","type":"whole"},{"key":"centered","option":"centered","type":"bool"},{"key":"onClosed","option":"on_closed","type":"action","args":[]}]},
  popover: {"children":"any","over":true,"properties":[{"key":"about","option":"about","type":"component","required":true},{"key":"width","option":"width","type":"whole"},{"key":"onClosed","option":"on_closed","type":"action","args":[]}]},
  chooser: {"hasId":true,"over":true,"properties":[{"key":"owner","option":"owner","type":"string"},{"key":"list","option":"list","type":"options","of":"list"},{"key":"radial","option":"radial","type":"bool"},{"key":"onClosed","option":"on_closed","type":"action","args":[]}]},
  toast: {"hasId":true,"over":true,"properties":[{"key":"text","option":"text","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"action","option":"action","type":"string"},{"key":"onAction","option":"on_action","type":"action","args":[]},{"key":"ms","option":"ms","type":"whole"}]},
  hint: {"over":true,"properties":[{"key":"about","option":"about","type":"component","required":true},{"key":"text","option":"text","type":"string","required":true},{"key":"ms","option":"ms","type":"whole"}]},
  drawer: {"hasId":true,"over":true,"properties":[{"key":"title","option":"title","type":"string"},{"key":"choices","option":"choices","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"chosen","option":"chosen","type":"whole"},{"key":"side","option":"side","type":"enum","values":["left","right"]},{"key":"onChange","option":"on_change","type":"action","args":["index"]},{"key":"onClosed","option":"on_closed","type":"action","args":[]}]},
  keypad: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"digits","option":"digits","type":"whole"},{"key":"secret","option":"secret","type":"bool"},{"key":"onDone","option":"on_done","type":"action","args":["code"]}]},
  time_picker: {"also":["value","control","parts"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"hour","option":"hour","type":"whole"},{"key":"minute","option":"minute","type":"whole"},{"key":"step","option":"step","type":"whole"},{"key":"twelve","option":"twelve","type":"bool"},{"key":"second","option":"second","type":"whole","nullable":true},{"key":"onChange","option":"on_change","type":"action","args":["hour","minute"]},{"key":"onTime","option":"on_time","type":"action","args":["hour","minute","second"]}]},
  color_picker: {"also":["value","control","parts"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"hue","option":"hue","type":"whole"},{"key":"light","option":"light","type":"whole"},{"key":"size","option":"size","type":"whole"},{"key":"onChange","option":"on_change","type":"action","args":["rgb","hue","saturation","light","alpha"]},{"key":"saturation","option":"saturation","type":"whole"},{"key":"alpha","option":"alpha","type":"whole"},{"key":"layout","option":"layout","type":"enum","values":["ring","square","sliders"]},{"key":"emptyMiddle","option":"empty_middle","type":"bool"},{"key":"onRgba","option":"on_rgba","type":"action","args":["rgba"]}]},
  calendar: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"date","option":"date","type":"string","canBeNone":true},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"first","option":"first","type":"string"},{"key":"last","option":"last","type":"string"},{"key":"today","option":"today","type":"string"},{"key":"firstWeekday","option":"first_weekday","type":"whole"},{"key":"months","option":"months","type":"strings"},{"key":"weekdays","option":"weekdays","type":"strings"},{"key":"marked","option":"marked","type":"strings"},{"key":"onChange","option":"on_change","type":"action","args":["day"]},{"key":"onDone","option":"on_done","type":"action","args":["day"]}]},
  date_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"order","option":"order","type":"enum","values":["day_month_year","month_day_year","year_month_day"]},{"key":"first","option":"first","type":"string"},{"key":"last","option":"last","type":"string"},{"key":"today","option":"today","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"week","option":"week","type":"bool"},{"key":"firstWeekday","option":"first_weekday","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text","valid"]},{"key":"onDone","option":"on_done","type":"action","args":["text"]}]},
  date_range: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"order","option":"order","type":"enum","values":["day_month_year","month_day_year","year_month_day"]},{"key":"first","option":"first","type":"string"},{"key":"last","option":"last","type":"string"},{"key":"today","option":"today","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text","valid"]},{"key":"onDone","option":"on_done","type":"action","args":["text"]}]},
  time_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"step","option":"step","type":"whole"},{"key":"first","option":"first","type":"string"},{"key":"last","option":"last","type":"string"},{"key":"twelve","option":"twelve","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text","valid"]},{"key":"onDone","option":"on_done","type":"action","args":["text"]}]},
  duration_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"whole","canBeNone":true},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"days","option":"days","type":"bool"},{"key":"seconds","option":"seconds","type":"bool"},{"key":"step","option":"step","type":"whole"},{"key":"min","option":"min","type":"whole"},{"key":"max","option":"max","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["seconds","valid"]},{"key":"onDone","option":"on_done","type":"action","args":["seconds"]}]},
  countdown: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"length","option":"length","type":"whole"},{"key":"elapsed","option":"elapsed","type":"whole"},{"key":"running","option":"running","type":"bool"},{"key":"at","option":"at","type":"number"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"size","option":"size","type":"whole"},{"key":"onDone","option":"on_done","type":"action","args":[]}]},
  stopwatch: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"elapsed","option":"elapsed","type":"whole"},{"key":"running","option":"running","type":"bool"},{"key":"at","option":"at","type":"number"},{"key":"tenths","option":"tenths","type":"bool"},{"key":"width","option":"width","type":"width"}]},
  clock: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"time","option":"time","type":"string"},{"key":"digits","option":"digits","type":"bool"},{"key":"twelve","option":"twelve","type":"bool"},{"key":"size","option":"size","type":"whole"},{"key":"width","option":"width","type":"width"}]},
  weekdays: {"also":["value","control","parts"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"days","option":"days","type":"strings"},{"key":"firstWeekday","option":"first_weekday","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["days"]}]},
  date_picker: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"order","option":"order","type":"enum","values":["day_month_year","month_day_year","year_month_day"]},{"key":"first","option":"first","type":"string"},{"key":"last","option":"last","type":"string"},{"key":"today","option":"today","type":"string"},{"key":"rows","option":"rows","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["date"]},{"key":"onDone","option":"on_done","type":"action","args":["date"]}]},
  level: {"also":["sensor","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"x","option":"x","type":"number","nullable":true},{"key":"y","option":"y","type":"number","nullable":true},{"key":"twoAxes","option":"two_axes","type":"bool"},{"key":"within","option":"within","type":"number"},{"key":"range","option":"range","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"size","option":"size","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onZero","option":"on_zero","type":"action","args":[]}]},
  attitude: {"also":["sensor"],"properties":[{"key":"label","option":"label","type":"string"},{"key":"pitch","option":"pitch","type":"number","nullable":true},{"key":"roll","option":"roll","type":"number","nullable":true},{"key":"step","option":"step","type":"number"},{"key":"size","option":"size","type":"whole"},{"key":"width","option":"width","type":"width"}]},
  compass: {"also":["sensor","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"heading","option":"heading","type":"number","nullable":true},{"key":"target","option":"target","type":"number","nullable":true},{"key":"points","option":"points","type":"whole"},{"key":"fixed","option":"fixed","type":"bool"},{"key":"size","option":"size","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onCalibrate","option":"on_calibrate","type":"action","args":[]}]},
  axes: {"also":["sensor","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"kind","option":"kind","type":"enum","values":["acceleration","rotation","magnetism"]},{"key":"x","option":"x","type":"number","nullable":true},{"key":"y","option":"y","type":"number","nullable":true},{"key":"z","option":"z","type":"number","nullable":true},{"key":"unit","option":"unit","type":"string"},{"key":"range","option":"range","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"magnitude","option":"magnitude","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onZero","option":"on_zero","type":"action","args":[]}]},
  thermometer: {"also":["sensor"],"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"unit","option":"unit","type":"enum","values":["c","f","k"]},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"zones","option":"zones","type":"records","fields":[{"key":"from","option":"from","type":"number"},{"key":"to","option":"to","type":"number"},{"key":"word","option":"word","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]}]},{"key":"feels","option":"feels","type":"number","nullable":true},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"}]},
  hygrometer: {"also":["sensor"],"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"temperature","option":"temperature","type":"number","nullable":true},{"key":"unit","option":"unit","type":"enum","values":["c","f","k"]},{"key":"zones","option":"zones","type":"records","fields":[{"key":"from","option":"from","type":"number"},{"key":"to","option":"to","type":"number"},{"key":"word","option":"word","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]}]},{"key":"width","option":"width","type":"width"}]},
  barometer: {"also":["sensor"],"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"unit","option":"unit","type":"enum","values":["hpa","kpa","inhg","mmhg"]},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"samples","option":"samples","type":"records","fields":[{"key":"at","option":"at","type":"whole","required":true},{"key":"value","option":"value","type":"number","required":true}]},{"key":"trends","option":"trends","type":"records","fields":[{"key":"from","option":"from","type":"number"},{"key":"to","option":"to","type":"number"},{"key":"word","option":"word","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]}]},{"key":"size","option":"size","type":"whole"},{"key":"width","option":"width","type":"width"}]},
  altimeter: {"also":["sensor","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"pressure","option":"pressure","type":"number","nullable":true},{"key":"reference","option":"reference","type":"number"},{"key":"unit","option":"unit","type":"enum","values":["m","cm","ft","in"]},{"key":"referenceUnit","option":"reference_unit","type":"enum","values":["hpa","kpa","inhg","mmhg"]},{"key":"step","option":"step","type":"number"},{"key":"width","option":"width","type":"width"},{"key":"onReference","option":"on_reference","type":"action","args":["reference"]}]},
  air_quality: {"also":["sensor","control"],"hasId":true,"properties":[{"key":"kind","option":"kind","type":"enum","values":["co2","voc","particles"]},{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"zones","option":"zones","type":"records","fields":[{"key":"from","option":"from","type":"number"},{"key":"to","option":"to","type":"number"},{"key":"word","option":"word","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]}]},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"width","option":"width","type":"width"},{"key":"onCalibrate","option":"on_calibrate","type":"action","args":[]}]},
  light_level: {"also":["sensor"],"properties":[{"key":"kind","option":"kind","type":"enum","values":["lux","uv"]},{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"zones","option":"zones","type":"records","fields":[{"key":"from","option":"from","type":"number"},{"key":"to","option":"to","type":"number"},{"key":"word","option":"word","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]}]},{"key":"width","option":"width","type":"width"}]},
  wind: {"also":["sensor"],"properties":[{"key":"label","option":"label","type":"string"},{"key":"speed","option":"speed","type":"number","nullable":true},{"key":"from","option":"from","type":"number","nullable":true},{"key":"gust","option":"gust","type":"number","nullable":true},{"key":"unit","option":"unit","type":"enum","values":["ms","kmh","mph","kn"]},{"key":"zones","option":"zones","type":"records","fields":[{"key":"from","option":"from","type":"number"},{"key":"to","option":"to","type":"number"},{"key":"word","option":"word","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]}]},{"key":"points","option":"points","type":"whole"},{"key":"size","option":"size","type":"whole"},{"key":"width","option":"width","type":"width"}]},
  battery: {"also":["sensor"],"properties":[{"key":"label","option":"label","type":"string"},{"key":"level","option":"level","type":"number","nullable":true},{"key":"charging","option":"charging","type":"bool"},{"key":"left","option":"left","type":"whole","nullable":true},{"key":"zones","option":"zones","type":"records","fields":[{"key":"from","option":"from","type":"number"},{"key":"to","option":"to","type":"number"},{"key":"word","option":"word","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]}]},{"key":"width","option":"width","type":"width"}]},
  power_meter: {"also":["sensor","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"shows","option":"shows","type":"enums","values":["voltage","current","power","energy"]},{"key":"voltage","option":"voltage","type":"number","nullable":true},{"key":"current","option":"current","type":"number","nullable":true},{"key":"power","option":"power","type":"number","nullable":true},{"key":"energy","option":"energy","type":"number","nullable":true},{"key":"unit","option":"unit","type":"enum","values":["wh","kwh","kj"]},{"key":"block","option":"block","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onReset","option":"on_reset","type":"action","args":[]}]},
  position: {"also":["sensor"],"properties":[{"key":"label","option":"label","type":"string"},{"key":"fix","option":"fix","type":"enum","values":["unknown","none","two","three"]},{"key":"satellites","option":"satellites","type":"whole","nullable":true},{"key":"latitude","option":"latitude","type":"number"},{"key":"longitude","option":"longitude","type":"number"},{"key":"form","option":"form","type":"enum","values":["decimal","minutes","seconds"]},{"key":"altitude","option":"altitude","type":"number","nullable":true},{"key":"altitudeUnit","option":"altitude_unit","type":"enum","values":["m","cm","ft","in"]},{"key":"speed","option":"speed","type":"number","nullable":true},{"key":"speedUnit","option":"speed_unit","type":"enum","values":["ms","kmh","mph","kn"]},{"key":"course","option":"course","type":"number","nullable":true},{"key":"width","option":"width","type":"width"}]},
  distance: {"also":["sensor"],"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number","nullable":true},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"nearAt","option":"near_at","type":"number","nullable":true},{"key":"unit","option":"unit","type":"enum","values":["m","cm","ft","in"]},{"key":"step","option":"step","type":"number"},{"key":"width","option":"width","type":"width"}]},
  presence: {"also":["sensor"],"properties":[{"key":"label","option":"label","type":"string"},{"key":"there","option":"there","type":"bool","nullable":true},{"key":"since","option":"since","type":"string"},{"key":"width","option":"width","type":"width"}]},
  tank: {"also":["sensor"],"properties":[{"key":"label","option":"label","type":"string"},{"key":"level","option":"level","type":"number","nullable":true},{"key":"capacity","option":"capacity","type":"number"},{"key":"unit","option":"unit","type":"enum","values":["l","m3","gal","impgal"]},{"key":"zones","option":"zones","type":"records","fields":[{"key":"from","option":"from","type":"number"},{"key":"to","option":"to","type":"number"},{"key":"word","option":"word","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]}]},{"key":"marks","option":"marks","type":"records","fields":[{"key":"at","option":"at","type":"number","required":true},{"key":"label","option":"label","type":"string"}]},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"height","option":"height","type":"whole"},{"key":"width","option":"width","type":"width"}]},
  scale: {"also":["sensor","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"weight","option":"weight","type":"number","nullable":true},{"key":"stable","option":"stable","type":"bool"},{"key":"tare","option":"tare","type":"number"},{"key":"capacity","option":"capacity","type":"number"},{"key":"unit","option":"unit","type":"enum","values":["g","kg","oz","lb"]},{"key":"step","option":"step","type":"number"},{"key":"width","option":"width","type":"width"},{"key":"onTare","option":"on_tare","type":"action","args":[]}]},
  pulse: {"also":["sensor"],"properties":[{"key":"label","option":"label","type":"string"},{"key":"worn","option":"worn","type":"bool"},{"key":"rate","option":"rate","type":"number","nullable":true},{"key":"oxygen","option":"oxygen","type":"number","nullable":true},{"key":"withOxygen","option":"with_oxygen","type":"bool"},{"key":"zones","option":"zones","type":"records","fields":[{"key":"from","option":"from","type":"number"},{"key":"to","option":"to","type":"number"},{"key":"word","option":"word","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]}]},{"key":"width","option":"width","type":"width"}]},
  ipv4_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"kind","option":"kind","type":"enum","values":["any","host","private"]},{"key":"prefix","option":"prefix","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text","valid"]},{"key":"onDone","option":"on_done","type":"action","args":["text"]}]},
  ipv6_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"byDigit","option":"by_digit","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text"]},{"key":"onDone","option":"on_done","type":"action","args":["text"]}]},
  prefix_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"family","option":"family","type":"enum","values":["v4","v6"]},{"key":"value","option":"value","type":"whole","canBeNone":true},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["prefix"]},{"key":"onDone","option":"on_done","type":"action","args":["prefix"]}]},
  mask_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text"]},{"key":"onDone","option":"on_done","type":"action","args":["text"]}]},
  cidr_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"byDigit","option":"by_digit","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text"]},{"key":"onDone","option":"on_done","type":"action","args":["text"]}]},
  port_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"whole","canBeNone":true},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"allowZero","option":"allow_zero","type":"bool"},{"key":"names","option":"names","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["port"]},{"key":"onDone","option":"on_done","type":"action","args":["port"]}]},
  mac_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"separator","option":"separator","type":"string"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text"]},{"key":"onDone","option":"on_done","type":"action","args":["text"]}]},
  host_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text","valid"]},{"key":"onDone","option":"on_done","type":"action","args":["text"]}]},
  signal: {"properties":[{"key":"dbm","option":"dbm","type":"whole"},{"key":"share","option":"share","type":"number"},{"key":"size","option":"size","type":"enum","values":["small","medium","large"]},{"key":"label","option":"label","type":"string"},{"key":"known","option":"known","type":"bool"},{"key":"showsDbm","option":"shows_dbm","type":"bool"},{"key":"noneAt","option":"none_at","type":"whole"},{"key":"bestAt","option":"best_at","type":"whole"}]},
  network_row: {"also":["control"],"hasId":true,"properties":[{"key":"name","option":"name","type":"string"},{"key":"dbm","option":"dbm","type":"whole"},{"key":"share","option":"share","type":"number"},{"key":"secured","option":"secured","type":"bool"},{"key":"inUse","option":"in_use","type":"bool"},{"key":"onPress","option":"on_press","type":"action","args":[]}]},
  color_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"alpha","option":"alpha","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text","rgba"]},{"key":"onDone","option":"on_done","type":"action","args":["text","rgba"]}]},
  alpha_slider: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"color","option":"color","type":"color"},{"key":"value","option":"value","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["percent"]}]},
  channels: {"also":["value","control","parts"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"space","option":"space","type":"enum","values":["rgb","hsv","hsl"]},{"key":"alpha","option":"alpha","type":"bool"},{"key":"step","option":"step","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text","rgba"]}]},
  swatches: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"colors","option":"colors","type":"records","fields":[{"key":"color","option":"color","type":"string","required":true},{"key":"name","option":"name","type":"string"}]},{"key":"value","option":"value","type":"string"},{"key":"remember","option":"remember","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text","rgba"]}]},
  color_well: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"alpha","option":"alpha","type":"bool"},{"key":"layout","option":"layout","type":"enum","values":["ring","square","sliders"]},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text","rgba"]},{"key":"onDone","option":"on_done","type":"action","args":["text","rgba"]}]},
  gradient_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"alpha","option":"alpha","type":"bool"},{"key":"layout","option":"layout","type":"enum","values":["ring","square","sliders"]},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text"]}]},
  keyboard: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"layout","option":"layout","type":"enum","values":["text","email","url","number","hex","digits"]},{"key":"page","option":"page","type":"enum","values":["letters","numbers","signs"]},{"key":"secret","option":"secret","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onKey","option":"on_key","type":"action","args":["key"]},{"key":"onDone","option":"on_done","type":"action","args":[]}]},
  text_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool","nullable":true},{"key":"placeholder","option":"placeholder","type":"string"},{"key":"maxLength","option":"max_length","type":"whole"},{"key":"kind","option":"kind","type":"enum","values":["text","email","url","number","hex","digits"]},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text"]},{"key":"onDone","option":"on_done","type":"action","args":["text"]}]},
  secret_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool","nullable":true},{"key":"placeholder","option":"placeholder","type":"string"},{"key":"maxLength","option":"max_length","type":"whole"},{"key":"kind","option":"kind","type":"enum","values":["text","email","url","number","hex","digits"]},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text"]},{"key":"onDone","option":"on_done","type":"action","args":["text"]}]},
  unseen_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"entered","option":"entered","type":"bool","nullable":true},{"key":"mark","option":"mark","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool","nullable":true},{"key":"placeholder","option":"placeholder","type":"string"},{"key":"maxLength","option":"max_length","type":"whole"},{"key":"kind","option":"kind","type":"enum","values":["text","email","url","number","hex","digits"]},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text"]},{"key":"onDone","option":"on_done","type":"action","args":["text","from","entered"]}]},
  search_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool","nullable":true},{"key":"placeholder","option":"placeholder","type":"string"},{"key":"maxLength","option":"max_length","type":"whole"},{"key":"list","option":"list","type":"component"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text"]},{"key":"onDone","option":"on_done","type":"action","args":["text"]}]},
  code_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool","nullable":true},{"key":"digits","option":"digits","type":"whole"},{"key":"letters","option":"letters","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text","valid"]},{"key":"onDone","option":"on_done","type":"action","args":["code"]}]},
  hex_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"bytes","option":"bytes","type":"whole"},{"key":"value","option":"value","type":"string"},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"separator","option":"separator","type":"string"},{"key":"group","option":"group","type":"whole"},{"key":"byDigit","option":"by_digit","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["text"]},{"key":"onDone","option":"on_done","type":"action","args":["text"]}]},
  hold_to_confirm: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"ms","option":"ms","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onConfirm","option":"on_confirm","type":"action","args":[]}]},
  slide_to_confirm: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"},{"key":"onConfirm","option":"on_confirm","type":"action","args":[]}]},
  read_first: {"also":["control"],"hasId":true,"properties":[{"key":"title","option":"title","type":"string"},{"key":"text","option":"text","type":"string"},{"key":"button","option":"button","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"height","option":"height","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onConfirm","option":"on_confirm","type":"action","args":[]}]},
  envelope: {"also":["value","control","parts"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"stages","option":"stages","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"time","option":"time","type":"number","nullable":true},{"key":"level","option":"level","type":"number","nullable":true},{"key":"fixed","option":"fixed","type":"bool"},{"key":"curve","option":"curve","type":"number"},{"key":"defaultTime","option":"default_time","type":"number","nullable":true},{"key":"defaultLevel","option":"default_level","type":"number","nullable":true},{"key":"place","option":"place","type":"number","nullable":true},{"key":"steps","option":"steps","type":"whole"},{"key":"defaultPlace","option":"default_place","type":"number","nullable":true},{"key":"levelSteps","option":"level_steps","type":"whole"},{"key":"timeSays","option":"time_says","type":"records","fields":[{"key":"value","option":"value","type":"number","required":true},{"key":"text","option":"text","type":"string","required":true}]},{"key":"levelSays","option":"level_says","type":"records","fields":[{"key":"value","option":"value","type":"number","required":true},{"key":"text","option":"text","type":"string","required":true}]}]},{"key":"shortest","option":"shortest","type":"number"},{"key":"longest","option":"longest","type":"number"},{"key":"steps","option":"steps","type":"whole"},{"key":"marks","option":"marks","type":"records","fields":[{"key":"value","option":"value","type":"number","nullable":true},{"key":"word","option":"word","type":"string"},{"key":"at","option":"at","type":"whole","nullable":true}]},{"key":"curves","option":"curves","type":"bool"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"},{"key":"onChange","option":"on_change","type":"action","args":["stage","part","value"]}]},
  waveform: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"samples","option":"samples","type":"numbers"},{"key":"shape","option":"shape","type":"enum","values":["none","sine","triangle","saw","saw_down","square"]},{"key":"turns","option":"turns","type":"number"},{"key":"length","option":"length","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"start","option":"start","type":"number","nullable":true},{"key":"end","option":"end","type":"number","nullable":true},{"key":"loopFrom","option":"loop_from","type":"number","nullable":true},{"key":"loopTo","option":"loop_to","type":"number","nullable":true},{"key":"playhead","option":"playhead","type":"number","nullable":true},{"key":"zoom","option":"zoom","type":"number"},{"key":"view","option":"view","type":"number"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"},{"key":"onChange","option":"on_change","type":"action","args":["mark","value"]}]},
  scope: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"samples","option":"samples","type":"numbers"},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"trigger","option":"trigger","type":"number","nullable":true},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"}]},
  spectrum: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"levels","option":"levels","type":"numbers"},{"key":"peaks","option":"peaks","type":"numbers"},{"key":"low","option":"low","type":"number"},{"key":"high","option":"high","type":"number"},{"key":"even","option":"even","type":"bool"},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"}]},
  keys: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"from","option":"from","type":"whole"},{"key":"to","option":"to","type":"whole"},{"key":"octave","option":"octave","type":"whole"},{"key":"leastOctave","option":"least_octave","type":"whole"},{"key":"mostOctave","option":"most_octave","type":"whole"},{"key":"velocity","option":"velocity","type":"whole"},{"key":"byPlace","option":"by_place","type":"bool"},{"key":"held","option":"held","type":"wholes"},{"key":"highlight","option":"highlight","type":"wholes"},{"key":"names","option":"names","type":"enum","values":["none","c","all"]},{"key":"middleC","option":"middle_c","type":"enum","values":["c3","c4"]},{"key":"flats","option":"flats","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"},{"key":"onNote","option":"on_note","type":"action","args":["note","velocity","on"]},{"key":"onOctave","option":"on_octave","type":"action","args":["octave"]}]},
  step_sequencer: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"rows","option":"rows","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"steps","option":"steps","type":"whole"},{"key":"length","option":"length","type":"whole"},{"key":"group","option":"group","type":"whole"},{"key":"on","option":"on","type":"records","fields":[{"key":"row","option":"row","type":"string"},{"key":"step","option":"step","type":"whole"},{"key":"on","option":"on","type":"bool"},{"key":"amount","option":"amount","type":"number"}]},{"key":"amounts","option":"amounts","type":"bool"},{"key":"playhead","option":"playhead","type":"whole"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"gap","option":"gap","type":"whole"},{"key":"rowGap","option":"row_gap","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["row","step","on"]},{"key":"onAmount","option":"on_amount","type":"action","args":["row","step","amount"]},{"key":"onLength","option":"on_length","type":"action","args":["length"]}]},
  piano_roll: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"notes","option":"notes","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"note","option":"note","type":"whole"},{"key":"at","option":"at","type":"number"},{"key":"length","option":"length","type":"number"},{"key":"velocity","option":"velocity","type":"whole"}]},{"key":"from","option":"from","type":"whole"},{"key":"to","option":"to","type":"whole"},{"key":"length","option":"length","type":"number"},{"key":"bar","option":"bar","type":"whole"},{"key":"snap","option":"snap","type":"number"},{"key":"highlight","option":"highlight","type":"wholes"},{"key":"playhead","option":"playhead","type":"number","nullable":true},{"key":"loopFrom","option":"loop_from","type":"number","nullable":true},{"key":"loopTo","option":"loop_to","type":"number","nullable":true},{"key":"zoom","option":"zoom","type":"number"},{"key":"view","option":"view","type":"number"},{"key":"zoomNotes","option":"zoom_notes","type":"number"},{"key":"viewNotes","option":"view_notes","type":"whole"},{"key":"selected","option":"selected","type":"strings"},{"key":"velocities","option":"velocities","type":"bool"},{"key":"tools","option":"tools","type":"bool"},{"key":"middleC","option":"middle_c","type":"enum","values":["c3","c4"]},{"key":"flats","option":"flats","type":"bool"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"},{"key":"onChange","option":"on_change","type":"action","args":["notes"]},{"key":"onEdit","option":"on_edit","type":"action","args":["edit"]},{"key":"onSelect","option":"on_select","type":"action","args":["ids"]},{"key":"onView","option":"on_view","type":"action","args":["zoom","view","zoom_notes","view_notes"]}]},
  clip_grid: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"tracks","option":"tracks","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"scenes","option":"scenes","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"icon","option":"icon","type":"icon"}]},{"key":"clips","option":"clips","type":"records","fields":[{"key":"track","option":"track","type":"string"},{"key":"scene","option":"scene","type":"string"},{"key":"name","option":"name","type":"string"},{"key":"state","option":"state","type":"enum","values":["empty","stopped","queued","playing","recording"]},{"key":"color","option":"color","type":"color","nullable":true}]},{"key":"canRecord","option":"can_record","type":"bool"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"},{"key":"onClip","option":"on_clip","type":"action","args":["track","scene","on"]},{"key":"onScene","option":"on_scene","type":"action","args":["scene"]},{"key":"onStop","option":"on_stop","type":"action","args":["track"]}]},
  scale_chooser: {"also":["value","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"root","option":"root","type":"whole"},{"key":"mode","option":"mode","type":"string"},{"key":"modes","option":"modes","type":"strings"},{"key":"flats","option":"flats","type":"bool"},{"key":"rows","option":"rows","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["root","mode"]},{"key":"onDone","option":"on_done","type":"action","args":["root","mode"]}]},
  note_lanes: {"properties":[{"key":"label","option":"label","type":"string"},{"key":"notes","option":"notes","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"note","option":"note","type":"whole"},{"key":"at","option":"at","type":"number"},{"key":"length","option":"length","type":"number"},{"key":"hand","option":"hand","type":"enum","values":["none","left","right"]},{"key":"state","option":"state","type":"enum","values":["waiting","due","hit","missed"]},{"key":"color","option":"color","type":"color","nullable":true}]},{"key":"from","option":"from","type":"whole"},{"key":"to","option":"to","type":"whole"},{"key":"octave","option":"octave","type":"whole"},{"key":"time","option":"time","type":"number"},{"key":"shows","option":"shows","type":"number"},{"key":"bar","option":"bar","type":"whole"},{"key":"middleC","option":"middle_c","type":"enum","values":["c3","c4"]},{"key":"flats","option":"flats","type":"bool"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"leftTone","option":"left_tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"}]},
  mpe_keys: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"from","option":"from","type":"whole"},{"key":"to","option":"to","type":"whole"},{"key":"octave","option":"octave","type":"whole"},{"key":"leastOctave","option":"least_octave","type":"whole"},{"key":"mostOctave","option":"most_octave","type":"whole"},{"key":"bendRange","option":"bend_range","type":"whole"},{"key":"relativeSlide","option":"relative_slide","type":"bool"},{"key":"members","option":"members","type":"whole"},{"key":"upper","option":"upper","type":"bool"},{"key":"velocity","option":"velocity","type":"whole"},{"key":"held","option":"held","type":"wholes"},{"key":"highlight","option":"highlight","type":"wholes"},{"key":"names","option":"names","type":"enum","values":["none","c","all"]},{"key":"middleC","option":"middle_c","type":"enum","values":["c3","c4"]},{"key":"flats","option":"flats","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"},{"key":"onStart","option":"on_start","type":"action","args":["note"]},{"key":"onMove","option":"on_move","type":"action","args":["note"]},{"key":"onEnd","option":"on_end","type":"action","args":["note"]},{"key":"onOctave","option":"on_octave","type":"action","args":["octave"]}]},
  xy_field: {"also":["value","control","parts"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"targets","option":"targets","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number"},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"marks","option":"marks","type":"records","fields":[{"key":"value","option":"value","type":"number","nullable":true},{"key":"word","option":"word","type":"string"},{"key":"at","option":"at","type":"whole","nullable":true}]},{"key":"scale","option":"scale","type":"scale","nullable":true},{"key":"steps","option":"steps","type":"whole"},{"key":"defaultValue","option":"default_value","type":"number","nullable":true},{"key":"says","option":"says","type":"records","fields":[{"key":"value","option":"value","type":"number","required":true},{"key":"text","option":"text","type":"string","required":true}]}]},{"key":"x","option":"x","type":"string"},{"key":"y","option":"y","type":"string"},{"key":"canChoose","option":"can_choose","type":"bool"},{"key":"sprung","option":"sprung","type":"bool"},{"key":"size","option":"size","type":"whole"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["target","value"]},{"key":"onChoose","option":"on_choose","type":"action","args":["x","y"]}]},
  xyz_surface: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"mode","option":"mode","type":"enum","values":["pads","faders","drums","free"]},{"key":"modes","option":"modes","type":"enums","values":["pads","faders","drums","free"]},{"key":"pads","option":"pads","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"lit","option":"lit","type":"bool"},{"key":"color","option":"color","type":"color","nullable":true},{"key":"note","option":"note","type":"whole"}]},{"key":"columns","option":"columns","type":"whole"},{"key":"rows","option":"rows","type":"whole"},{"key":"faders","option":"faders","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"number"},{"key":"color","option":"color","type":"color","nullable":true}]},{"key":"middleC","option":"middle_c","type":"enum","values":["c3","c4"]},{"key":"flats","option":"flats","type":"bool"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"width","option":"width","type":"width"},{"key":"height","option":"height","type":"whole"},{"key":"onStart","option":"on_start","type":"action","args":["touch"]},{"key":"onMove","option":"on_move","type":"action","args":["touch"]},{"key":"onEnd","option":"on_end","type":"action","args":["touch"]},{"key":"onFader","option":"on_fader","type":"action","args":["fader","value"]},{"key":"onMode","option":"on_mode","type":"action","args":["mode"]}]},
  mixer_strip: {"also":["control","parts"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"level","option":"level","type":"number","nullable":true},{"key":"takesHold","option":"takes_hold","type":"enum","values":["pickup","jump","scaled"]},{"key":"mustReach","option":"must_reach","type":"bool"},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"levelUnit","option":"level_unit","type":"string","nullable":true},{"key":"levelSteps","option":"level_steps","type":"whole"},{"key":"pan","option":"pan","type":"number"},{"key":"panMin","option":"pan_min","type":"number"},{"key":"panMax","option":"pan_max","type":"number"},{"key":"panStep","option":"pan_step","type":"number"},{"key":"panMiddle","option":"pan_middle","type":"number"},{"key":"mute","option":"mute","type":"bool"},{"key":"solo","option":"solo","type":"bool"},{"key":"arm","option":"arm","type":"bool"},{"key":"left","option":"left","type":"number","nullable":true},{"key":"right","option":"right","type":"number","nullable":true},{"key":"peakLeft","option":"peak_left","type":"number","nullable":true},{"key":"peakRight","option":"peak_right","type":"number","nullable":true},{"key":"clipLeft","option":"clip_left","type":"bool"},{"key":"clipRight","option":"clip_right","type":"bool"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"length","option":"length","type":"whole"},{"key":"onLevel","option":"on_level","type":"action","args":["level"]},{"key":"onPan","option":"on_pan","type":"action","args":["pan"]},{"key":"onMute","option":"on_mute","type":"action","args":["on"]},{"key":"onSolo","option":"on_solo","type":"action","args":["on"]},{"key":"onArm","option":"on_arm","type":"action","args":["on"]},{"key":"levelSays","option":"level_says","type":"records","fields":[{"key":"value","option":"value","type":"number","required":true},{"key":"text","option":"text","type":"string","required":true}]},{"key":"panSays","option":"pan_says","type":"records","fields":[{"key":"value","option":"value","type":"number","required":true},{"key":"text","option":"text","type":"string","required":true}]}]},
  stereo_meter: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"left","option":"left","type":"number","nullable":true},{"key":"right","option":"right","type":"number","nullable":true},{"key":"peakLeft","option":"peak_left","type":"number","nullable":true},{"key":"peakRight","option":"peak_right","type":"number","nullable":true},{"key":"clipLeft","option":"clip_left","type":"bool"},{"key":"clipRight","option":"clip_right","type":"bool"},{"key":"min","option":"min","type":"number"},{"key":"max","option":"max","type":"number"},{"key":"step","option":"step","type":"number"},{"key":"unit","option":"unit","type":"string"},{"key":"scale","option":"scale","type":"scale","nullable":true},{"key":"bands","option":"bands","type":"records","fields":[{"key":"to","option":"to","type":"number","required":true},{"key":"tone","option":"tone","type":"enum","required":true,"values":["primary","neutral","success","warning","danger"]}]},{"key":"hangs","option":"hangs","type":"bool"},{"key":"tone","option":"tone","type":"enum","values":["primary","neutral","success","warning","danger"]},{"key":"upright","option":"upright","type":"bool"},{"key":"ruler","option":"ruler","type":"bool"},{"key":"correlation","option":"correlation","type":"number","nullable":true},{"key":"length","option":"length","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"onClear","option":"on_clear","type":"action","args":[]}]},
  note_field: {"also":["field","control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"value","option":"value","type":"whole","canBeNone":true},{"key":"allowEmpty","option":"allow_empty","type":"bool"},{"key":"min","option":"min","type":"whole"},{"key":"max","option":"max","type":"whole"},{"key":"middleC","option":"middle_c","type":"enum","values":["c3","c4"]},{"key":"flats","option":"flats","type":"bool"},{"key":"width","option":"width","type":"width"},{"key":"onChange","option":"on_change","type":"action","args":["note","valid"]},{"key":"onDone","option":"on_done","type":"action","args":["note"]}]},
  midi_monitor: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"events","option":"events","type":"records","fields":[{"key":"kind","option":"kind","type":"enum","values":["note_on","note_off","poly_pressure","control","program","pressure","bend","clock","start","continue","stop","sysex","other"]},{"key":"channel","option":"channel","type":"whole"},{"key":"number","option":"number","type":"whole"},{"key":"value","option":"value","type":"whole"},{"key":"at","option":"at","type":"string"},{"key":"port","option":"port","type":"string"}]},{"key":"middleC","option":"middle_c","type":"enum","values":["c3","c4"]},{"key":"rows","option":"rows","type":"whole"},{"key":"most","option":"most","type":"whole"},{"key":"width","option":"width","type":"width"}]},
  transport: {"also":["control","parts"],"hasId":true,"properties":[{"key":"playing","option":"playing","type":"bool"},{"key":"onPrevious","option":"on_previous","type":"action","args":[]},{"key":"onNext","option":"on_next","type":"action","args":[]},{"key":"onPlay","option":"on_play","type":"action","args":["playing"]},{"key":"onStop","option":"on_stop","type":"action","args":[]},{"key":"record","option":"record","type":"bool"},{"key":"loop","option":"loop","type":"bool"},{"key":"metronome","option":"metronome","type":"bool"},{"key":"onRecord","option":"on_record","type":"action","args":["on"]},{"key":"onLoop","option":"on_loop","type":"action","args":["on"]},{"key":"onMetronome","option":"on_metronome","type":"action","args":["on"]},{"key":"tempo","option":"tempo","type":"number","nullable":true},{"key":"slowest","option":"slowest","type":"number"},{"key":"fastest","option":"fastest","type":"number"},{"key":"tempoStep","option":"tempo_step","type":"number"},{"key":"onTempo","option":"on_tempo","type":"action","args":["tempo"]},{"key":"tempoUnit","option":"tempo_unit","type":"string","nullable":true},{"key":"tempoSays","option":"tempo_says","type":"records","fields":[{"key":"value","option":"value","type":"number","required":true},{"key":"text","option":"text","type":"string","required":true}]},{"key":"at","option":"at","type":"number"},{"key":"position","option":"position","type":"whole","nullable":true},{"key":"resolution","option":"resolution","type":"whole"},{"key":"beats","option":"beats","type":"whole"},{"key":"beatUnit","option":"beat_unit","type":"whole"},{"key":"loopFrom","option":"loop_from","type":"whole","nullable":true},{"key":"loopTo","option":"loop_to","type":"whole","nullable":true},{"key":"length","option":"length","type":"whole"},{"key":"onLoopEnds","option":"on_loop_ends","type":"action","args":["from","to"]}]},
  now_playing: {"also":["control"],"properties":[{"key":"title","option":"title","type":"string"},{"key":"artist","option":"artist","type":"string"},{"key":"picture","option":"picture","type":"picture"},{"key":"seconds","option":"seconds","type":"number"},{"key":"at","option":"at","type":"number"},{"key":"onSeek","option":"on_seek","type":"action","args":["at"]},{"key":"transport","option":"transport","type":"options","of":"transport"}]},
  playing_card: {"also":["control"],"hasId":true,"properties":[{"key":"card","option":"card","type":"string"},{"key":"label","option":"label","type":"string"},{"key":"faceUp","option":"face_up","type":"bool"},{"key":"size","option":"size","type":"whole"},{"key":"onPress","option":"on_press","type":"action","args":[]}]},
  card_hand: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"cards","option":"cards","type":"records","fields":[{"key":"id","option":"id","type":"string"},{"key":"card","option":"card","type":"string"},{"key":"faceUp","option":"face_up","type":"bool"}]},{"key":"fan","option":"fan","type":"bool"},{"key":"picks","option":"picks","type":"bool"},{"key":"picked","option":"picked","type":"strings"},{"key":"most","option":"most","type":"whole"},{"key":"size","option":"size","type":"whole"},{"key":"width","option":"width","type":"width"},{"key":"letsThrough","option":"lets_through","type":"bool"},{"key":"onPlay","option":"on_play","type":"action","args":["id"]},{"key":"onPick","option":"on_pick","type":"action","args":["ids"]}]},
  card_pile: {"also":["control"],"hasId":true,"properties":[{"key":"label","option":"label","type":"string"},{"key":"count","option":"count","type":"whole"},{"key":"top","option":"top","type":"string"},{"key":"faceUp","option":"face_up","type":"bool"},{"key":"showsCount","option":"shows_count","type":"bool"},{"key":"size","option":"size","type":"whole"},{"key":"onPress","option":"on_press","type":"action","args":[]}]},
};

export interface Write {
  readonly on: string;
  readonly puts?: Readonly<Record<string, string>>;
  readonly into?: string;
  readonly where?: Readonly<Record<string, string>>;
  readonly adds?: Readonly<Record<string, unknown>>;
  /** The records that the component has where the list says none. */
  readonly without?: readonly Readonly<Record<string, unknown>>[];
  readonly field_named_by?: string;
  readonly option_named_by?: string;
  readonly value?: string;
  readonly in_or_out?: { readonly option: string; readonly id: string; readonly in: string };
  readonly orders?: { readonly option: string; readonly ids: string };
  readonly only_if_said?: boolean;
}
export const protocol = "1.0" as const;
export const catalogs = {
 "arxenal": "https://arxenal.net/a2ui/arxenal.catalog.json",
 "basic": "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"
} as const;
export const limits = {
 "surfaces": 16,
 "components": 1000,
 "drawn": 1000,
 "depth": 50,
 "items": 1000,
 "text": 10000,
 "values": 20000,
 "message_depth": 100,
 "message_values": 100000,
 "index": 10000,
 "errors": 20,
 "pattern": 256,
 "matched": 4096,
 "pattern_steps": 5000,
 "pattern_work": 1000000,
 "patterns_work": 2000000
} as const;
export const fillsTheScreen: readonly string[] = [
 "page",
 "list",
 "now_playing",
 "keypad",
 "pin_pad",
 "calendar",
 "dial"
];
export const secret: Readonly<Record<string, string>> = {
 "secret_field": "value"
};
export const keepsToItself: Readonly<Record<string, { readonly args: readonly string[]; readonly while?: string }>> = {
 "secret_field": {
  "args": [
   "text"
  ]
 },
 "keyboard": {
  "args": [
   "key"
  ],
  "while": "secret"
 }
};
export const nobodyDid: Readonly<Record<string, readonly string[]>> = {
 "countdown": [
  "on_done"
 ]
};
export const closes: Readonly<Record<string, string>> = {
 "alert": "on_close",
 "dialog": "on_closed",
 "sheet": "on_closed",
 "popover": "on_closed",
 "chooser": "on_closed",
 "drawer": "on_closed"
};
export const pictures = "^data:image/(png|jpeg|gif|webp);base64," as const;
export const links = "^https?://" as const;
export const email = "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$" as const;
export const words = {
 "no_video": "A video can't be shown here",
 "no_sound": "This can't be played here",
 "required": "This field is required.",
 "email": "Please enter a valid email address (e.g. user@example.com).",
 "pattern": "This isn't written as it has to be.",
 "shortest": "Minimum length is {n}.",
 "longest": "Maximum length is {n}.",
 "number": "Value must be a valid number.",
 "least": "Minimum value is {n}.",
 "most": "Maximum value is {n}.",
 "check": "This won't do."
} as const;
export const errors = {
 "not_an_object": "A message has to be an object.",
 "version": "The version has to be 1.0.",
 "kind": "A message has exactly one of createSurface, updateComponents, updateDataModel, deleteSurface, callRendererFunction and agentFunctionResponse.",
 "missing": "{name} is missing.",
 "unknown_property": "There is no {name} here.",
 "reserved": "{name} is reserved, and means nothing here.",
 "wrong": "This has to be {what}.",
 "no_component": "The catalog has no component {name}.",
 "no_function": "The catalog has no function {name}.",
 "no_catalog": "There is no catalog {name} here.",
 "no_default_catalog": "Neither this nor its surface says which catalog it is from.",
 "surface_there": "There is a surface {name} already.",
 "no_surface": "There is no surface {name}.",
 "circle": "{name} would be in itself.",
 "parent": "A Page can only be the root.",
 "twice": "{name} is in two places. Only the first is shown.",
 "too_deep": "{name} is deeper than {n}, and isn't shown.",
 "deep_message": "This is deeper than {n}.",
 "too_many_surfaces": "There can't be more than {n} surfaces.",
 "too_many_components": "A surface can't have more than {n} components.",
 "too_many_drawn": "Not more than {n} components are shown.",
 "too_many_items": "Not more than {n} of {name} are shown.",
 "too_many_values": "The data can't have more than {n} values.",
 "too_large": "A message can't have more than {n} values.",
 "too_long": "Only the first {n} letters of {name} are shown.",
 "path": "{name} is no place in the data.",
 "bound_wrong": "What {name} is bound to has to be {what}.",
 "picture": "This app doesn't load the picture of {name}.",
 "bound": "{name}: {why}",
 "expression": "\"{name}\" can't be read as an expression.",
 "argument": "{name} of {function} has to be {what}.",
 "index": "@index is only for what is made from a list.",
 "by_a_person": "Only a person can cause {name}.",
 "url": "This app doesn't open that address.",
 "bad_pattern": "The pattern can't be read.",
 "date": "This is no date.",
 "agent_call": "{name} can't be called by an agent.",
 "no_call": "Nobody called {name}."
} as const;
export const what = {
 "string": "a text",
 "number": "a number",
 "whole": "a whole number",
 "whole_from": "a whole number from {n}",
 "bool": "true or false",
 "list": "a list",
 "list_from": "a list of at least {n}",
 "strings": "a list of texts",
 "object": "an object",
 "one_of": "one of {all}",
 "id": "an id: letters, digits and _, and no digit first",
 "children": "a list of ids, or componentId and path",
 "action": "an event or a functionCall",
 "width": "a number of pixels, natural or fill",
 "icon": "the name of an icon",
 "color": "a colour such as #3D9BFF",
 "scale": "even, log or a list of points",
 "condition": "a path or a call",
 "digits": "a whole number from 0 to 20",
 "currency": "three letters such as EUR",
 "path": "a path"
} as const;
export const writes: Readonly<Record<string, readonly Write[]>> = {
 "segmented": [
  {
   "on": "on_change",
   "puts": {
    "chosen": "index"
   }
  }
 ],
 "toggle": [
  {
   "on": "on_change",
   "puts": {
    "on": "on"
   }
  }
 ],
 "checkbox": [
  {
   "on": "on_change",
   "puts": {
    "on": "on"
   }
  }
 ],
 "radio": [
  {
   "on": "on_change",
   "puts": {
    "chosen": "index"
   }
  }
 ],
 "chip": [
  {
   "on": "on_change",
   "puts": {
    "on": "on"
   }
  }
 ],
 "slider": [
  {
   "on": "on_change",
   "puts": {
    "value": "value"
   }
  }
 ],
 "fader": [
  {
   "on": "on_change",
   "puts": {
    "value": "value"
   }
  }
 ],
 "range_slider": [
  {
   "on": "on_change",
   "puts": {
    "low": "low",
    "high": "high"
   }
  }
 ],
 "dial": [
  {
   "on": "on_change",
   "puts": {
    "value": "value"
   }
  }
 ],
 "number": [
  {
   "on": "on_change",
   "puts": {
    "value": "value"
   }
  }
 ],
 "rating": [
  {
   "on": "on_change",
   "puts": {
    "value": "value"
   }
  }
 ],
 "cell": [
  {
   "on": "on_change",
   "puts": {
    "on": "on"
   }
  },
  {
   "on": "on_amount",
   "puts": {
    "amount": "amount"
   },
   "only_if_said": true
  }
 ],
 "cell_grid": [
  {
   "on": "on_change",
   "puts": {
    "on": "on"
   },
   "into": "cells",
   "where": {
    "row": "row",
    "column": "column"
   },
   "adds": {}
  },
  {
   "on": "on_amount",
   "puts": {
    "amount": "amount"
   },
   "into": "cells",
   "where": {
    "row": "row",
    "column": "column"
   },
   "adds": {},
   "only_if_said": true
  }
 ],
 "line_chart": [
  {
   "on": "on_change",
   "puts": {
    "point": "point"
   }
  }
 ],
 "bar_chart": [
  {
   "on": "on_change",
   "puts": {
    "point": "point"
   }
  }
 ],
 "row": [
  {
   "on": "on_change",
   "puts": {
    "on": "on"
   }
  }
 ],
 "tabs": [
  {
   "on": "on_change",
   "puts": {
    "chosen": "index"
   }
  }
 ],
 "carousel": [
  {
   "on": "on_change",
   "puts": {
    "chosen": "page"
   }
  }
 ],
 "wheel": [
  {
   "on": "on_change",
   "puts": {
    "chosen": "index"
   }
  }
 ],
 "select": [
  {
   "on": "on_change",
   "puts": {
    "chosen": "index"
   }
  }
 ],
 "accordion": [
  {
   "on": "on_change",
   "puts": {
    "open": "open"
   }
  }
 ],
 "pager": [
  {
   "on": "on_change",
   "puts": {
    "page": "page"
   }
  }
 ],
 "bottom_bar": [
  {
   "on": "on_change",
   "puts": {
    "chosen": "index"
   }
  }
 ],
 "tree": [
  {
   "on": "on_change",
   "puts": {
    "chosen": "id"
   }
  },
  {
   "on": "on_open",
   "in_or_out": {
    "option": "open",
    "id": "id",
    "in": "open"
   }
  }
 ],
 "transfer_list": [
  {
   "on": "on_change",
   "puts": {
    "chosen": "chosen"
   }
  }
 ],
 "tag_field": [
  {
   "on": "on_change",
   "puts": {
    "tags": "tags"
   }
  }
 ],
 "combo_box": [
  {
   "on": "on_change",
   "puts": {
    "chosen": "index"
   }
  }
 ],
 "stepper": [
  {
   "on": "on_change",
   "puts": {
    "value": "value",
    "unit": "unit"
   }
  }
 ],
 "pad": [
  {
   "on": "on_change",
   "puts": {
    "x": "x",
    "y": "y"
   }
  }
 ],
 "reorder_list": [
  {
   "on": "on_change",
   "orders": {
    "option": "items",
    "ids": "ids"
   }
  }
 ],
 "drawer": [
  {
   "on": "on_change",
   "puts": {
    "chosen": "index"
   }
  }
 ],
 "time_picker": [
  {
   "on": "on_change",
   "puts": {
    "hour": "hour",
    "minute": "minute"
   }
  },
  {
   "on": "on_time",
   "puts": {
    "second": "second"
   },
   "only_if_said": true
  }
 ],
 "color_picker": [
  {
   "on": "on_change",
   "puts": {
    "hue": "hue",
    "saturation": "saturation",
    "light": "light",
    "alpha": "alpha"
   }
  }
 ],
 "calendar": [
  {
   "on": "on_change",
   "puts": {
    "date": "day"
   }
  }
 ],
 "date_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "date_range": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "time_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "duration_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "seconds"
   }
  }
 ],
 "weekdays": [
  {
   "on": "on_change",
   "puts": {
    "days": "days"
   }
  }
 ],
 "date_picker": [
  {
   "on": "on_change",
   "puts": {
    "value": "date"
   }
  }
 ],
 "altimeter": [
  {
   "on": "on_reference",
   "puts": {
    "reference": "reference"
   },
   "only_if_said": true
  }
 ],
 "ipv4_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "ipv6_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "prefix_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "prefix"
   }
  }
 ],
 "mask_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "cidr_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "port_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "port"
   }
  }
 ],
 "mac_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "host_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "color_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "alpha_slider": [
  {
   "on": "on_change",
   "puts": {
    "value": "percent"
   }
  }
 ],
 "channels": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "swatches": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "color_well": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "gradient_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "text_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "secret_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "unseen_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  },
  {
   "on": "on_done",
   "puts": {
    "entered": "entered"
   },
   "only_if_said": true
  }
 ],
 "search_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "code_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "hex_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "text"
   }
  }
 ],
 "envelope": [
  {
   "on": "on_change",
   "into": "stages",
   "where": {
    "id": "stage"
   },
   "field_named_by": "part",
   "value": "value",
   "without": [
    {
     "id": "attack",
     "time": 10,
     "level": 1,
     "fixed": true
    },
    {
     "id": "decay",
     "time": 200
    },
    {
     "id": "sustain",
     "level": 0.7
    },
    {
     "id": "release",
     "time": 300,
     "level": 0,
     "fixed": true
    }
   ]
  }
 ],
 "waveform": [
  {
   "on": "on_change",
   "option_named_by": "mark",
   "value": "value"
  }
 ],
 "keys": [
  {
   "on": "on_octave",
   "puts": {
    "octave": "octave"
   },
   "only_if_said": true
  }
 ],
 "step_sequencer": [
  {
   "on": "on_change",
   "puts": {
    "on": "on"
   },
   "into": "on",
   "where": {
    "row": "row",
    "step": "step"
   },
   "adds": {}
  },
  {
   "on": "on_amount",
   "puts": {
    "amount": "amount"
   },
   "into": "on",
   "where": {
    "row": "row",
    "step": "step"
   },
   "adds": {
    "on": false
   },
   "only_if_said": true
  },
  {
   "on": "on_length",
   "puts": {
    "length": "length"
   },
   "only_if_said": true
  }
 ],
 "piano_roll": [
  {
   "on": "on_change",
   "puts": {
    "notes": "notes"
   },
   "only_if_said": true
  },
  {
   "on": "on_select",
   "puts": {
    "selected": "ids"
   },
   "only_if_said": true
  },
  {
   "on": "on_view",
   "puts": {
    "zoom": "zoom",
    "view": "view",
    "zoom_notes": "zoom_notes",
    "view_notes": "view_notes"
   },
   "only_if_said": true
  }
 ],
 "scale_chooser": [
  {
   "on": "on_change",
   "puts": {
    "root": "root",
    "mode": "mode"
   }
  }
 ],
 "mpe_keys": [
  {
   "on": "on_octave",
   "puts": {
    "octave": "octave"
   },
   "only_if_said": true
  }
 ],
 "xy_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "value"
   },
   "into": "targets",
   "where": {
    "id": "target"
   }
  },
  {
   "on": "on_choose",
   "puts": {
    "x": "x",
    "y": "y"
   }
  }
 ],
 "xyz_surface": [
  {
   "on": "on_fader",
   "puts": {
    "value": "value"
   },
   "into": "faders",
   "where": {
    "id": "fader"
   },
   "without": [
    {
     "id": "fader-1",
     "value": 0
    },
    {
     "id": "fader-2",
     "value": 0
    },
    {
     "id": "fader-3",
     "value": 0
    },
    {
     "id": "fader-4",
     "value": 0
    }
   ]
  },
  {
   "on": "on_mode",
   "puts": {
    "mode": "mode"
   },
   "only_if_said": true
  }
 ],
 "mixer_strip": [
  {
   "on": "on_level",
   "puts": {
    "level": "level"
   },
   "only_if_said": true
  },
  {
   "on": "on_pan",
   "puts": {
    "pan": "pan"
   },
   "only_if_said": true
  },
  {
   "on": "on_mute",
   "puts": {
    "mute": "on"
   },
   "only_if_said": true
  },
  {
   "on": "on_solo",
   "puts": {
    "solo": "on"
   },
   "only_if_said": true
  },
  {
   "on": "on_arm",
   "puts": {
    "arm": "on"
   },
   "only_if_said": true
  }
 ],
 "note_field": [
  {
   "on": "on_change",
   "puts": {
    "value": "note"
   }
  }
 ],
 "transport": [
  {
   "on": "on_play",
   "puts": {
    "playing": "playing"
   },
   "only_if_said": true
  },
  {
   "on": "on_record",
   "puts": {
    "record": "on"
   },
   "only_if_said": true
  },
  {
   "on": "on_loop",
   "puts": {
    "loop": "on"
   },
   "only_if_said": true
  },
  {
   "on": "on_metronome",
   "puts": {
    "metronome": "on"
   },
   "only_if_said": true
  },
  {
   "on": "on_tempo",
   "puts": {
    "tempo": "tempo"
   },
   "only_if_said": true
  },
  {
   "on": "on_loop_ends",
   "puts": {
    "loop_from": "from",
    "loop_to": "to"
   },
   "only_if_said": true
  }
 ],
 "now_playing": [
  {
   "on": "on_seek",
   "puts": {
    "at": "at"
   },
   "only_if_said": true
  }
 ],
 "card_hand": [
  {
   "on": "on_pick",
   "puts": {
    "picked": "ids"
   }
  }
 ]
};
export const icons: Readonly<Record<string, string>> = {
 "accountCircle": "person",
 "add": "plus",
 "arrowBack": "arrow_left",
 "arrowForward": "arrow_right",
 "calendarToday": "calendar",
 "check": "check",
 "close": "cross",
 "delete": "trash",
 "edit": "edit",
 "error": "warning",
 "event": "calendar",
 "favorite": "heart",
 "home": "home",
 "info": "info",
 "lock": "lock",
 "menu": "menu",
 "moreHoriz": "more",
 "moreVert": "more",
 "notifications": "bell",
 "pause": "pause",
 "person": "person",
 "play": "play",
 "refresh": "refresh",
 "search": "search",
 "settings": "settings",
 "share": "share",
 "skipNext": "next",
 "skipPrevious": "previous",
 "star": "star",
 "stop": "stop",
 "visibility": "eye",
 "volumeDown": "speaker",
 "volumeMute": "speaker",
 "volumeOff": "mute",
 "volumeUp": "speaker",
 "warning": "warning"
};
export const iconsWithoutAPicture: readonly string[] = [
 "attachFile",
 "call",
 "camera",
 "download",
 "favoriteOff",
 "folder",
 "help",
 "locationOn",
 "lockOpen",
 "mail",
 "notificationsOff",
 "payment",
 "phone",
 "photo",
 "print",
 "rewind",
 "fastForward",
 "send",
 "shoppingCart",
 "starHalf",
 "starOff",
 "upload",
 "visibilityOff"
];
export const messages: Readonly<Record<string, readonly Property[]>> = {
 "createSurface": [
  {
   "key": "surfaceId",
   "type": "plain_string",
   "required": true
  },
  {
   "key": "catalogId",
   "type": "plain_string"
  },
  {
   "key": "sendDataModel",
   "type": "plain_bool"
  },
  {
   "key": "components",
   "type": "components"
  },
  {
   "key": "dataModel",
   "type": "object"
  },
  {
   "key": "metadata",
   "type": "metadata"
  }
 ],
 "updateComponents": [
  {
   "key": "surfaceId",
   "type": "plain_string",
   "required": true
  },
  {
   "key": "components",
   "type": "components",
   "required": true
  }
 ],
 "updateDataModel": [
  {
   "key": "surfaceId",
   "type": "plain_string",
   "required": true
  },
  {
   "key": "path",
   "type": "plain_string"
  },
  {
   "key": "value",
   "type": "anything",
   "required": true
  }
 ],
 "deleteSurface": [
  {
   "key": "surfaceId",
   "type": "plain_string",
   "required": true
  }
 ],
 "callRendererFunction": [
  {
   "key": "surfaceId",
   "type": "plain_string"
  },
  {
   "key": "functionCallId",
   "type": "plain_string",
   "required": true
  },
  {
   "key": "callFunction",
   "type": "object",
   "required": true
  }
 ],
 "agentFunctionResponse": [
  {
   "key": "functionCallId",
   "type": "plain_string",
   "required": true
  },
  {
   "key": "value",
   "type": "anything"
  },
  {
   "key": "error",
   "type": "object"
  }
 ]
};
export const pieces = {
 "every_component": [
  {
   "key": "id",
   "type": "plain_string",
   "required": true
  },
  {
   "key": "component",
   "type": "plain_string",
   "required": true
  },
  {
   "key": "@catalogId",
   "type": "plain_string"
  },
  {
   "key": "@accessibility",
   "type": "accessibility"
  },
  {
   "key": "@metadata",
   "type": "metadata"
  }
 ],
 "accessibility": [
  {
   "key": "label",
   "type": "string"
  },
  {
   "key": "description",
   "type": "string"
  },
  {
   "key": "live",
   "type": "enum",
   "values": [
    "off",
    "polite",
    "assertive"
   ]
  },
  {
   "key": "hidden",
   "type": "bool"
  }
 ],
 "metadata": [
  {
   "key": "extensions",
   "type": "object"
  }
 ],
 "path": [
  {
   "key": "@path",
   "type": "plain_string",
   "required": true
  }
 ],
 "call": [
  {
   "key": "@call",
   "type": "plain_string",
   "required": true
  },
  {
   "key": "catalogId",
   "type": "plain_string"
  },
  {
   "key": "args",
   "type": "args",
   "required": true
  }
 ],
 "index": [
  {
   "key": "@call",
   "type": "plain_string",
   "required": true
  },
  {
   "key": "args",
   "type": "index_args"
  }
 ],
 "index_args": [
  {
   "key": "offset",
   "type": "number"
  }
 ],
 "children_from_a_list": [
  {
   "key": "componentId",
   "type": "child",
   "required": true
  },
  {
   "key": "path",
   "type": "plain_string",
   "required": true
  }
 ],
 "event": [
  {
   "key": "name",
   "type": "plain_string",
   "required": true
  },
  {
   "key": "userMessage",
   "type": "string"
  },
  {
   "key": "context",
   "type": "values"
  }
 ],
 "check": [
  {
   "key": "condition",
   "type": "condition",
   "required": true
  },
  {
   "key": "message",
   "type": "plain_string"
  }
 ],
 "svg": [
  {
   "key": "svgPath",
   "type": "string",
   "required": true
  }
 ]
} as const satisfies Readonly<Record<string, readonly Property[]>>;
export const basic: Readonly<Record<string, readonly Property[]>> = {
 "Text": [
  {
   "key": "text",
   "type": "string",
   "required": true
  },
  {
   "key": "variant",
   "type": "enum",
   "values": [
    "caption",
    "body"
   ]
  },
  {
   "key": "weight",
   "type": "plain_number"
  }
 ],
 "Image": [
  {
   "key": "url",
   "type": "string",
   "required": true
  },
  {
   "key": "description",
   "type": "string"
  },
  {
   "key": "fit",
   "type": "enum",
   "values": [
    "contain",
    "cover",
    "fill",
    "none",
    "scaleDown"
   ]
  },
  {
   "key": "variant",
   "type": "enum",
   "values": [
    "icon",
    "avatar",
    "smallFeature",
    "mediumFeature",
    "largeFeature",
    "header"
   ]
  },
  {
   "key": "weight",
   "type": "plain_number"
  }
 ],
 "Icon": [
  {
   "key": "name",
   "type": "basic_icon",
   "required": true
  },
  {
   "key": "weight",
   "type": "plain_number"
  }
 ],
 "Video": [
  {
   "key": "url",
   "type": "string",
   "required": true
  },
  {
   "key": "posterUrl",
   "type": "string"
  },
  {
   "key": "weight",
   "type": "plain_number"
  }
 ],
 "AudioPlayer": [
  {
   "key": "url",
   "type": "string",
   "required": true
  },
  {
   "key": "description",
   "type": "string"
  },
  {
   "key": "weight",
   "type": "plain_number"
  }
 ],
 "Row": [
  {
   "key": "children",
   "type": "children",
   "required": true
  },
  {
   "key": "justify",
   "type": "enum",
   "values": [
    "start",
    "center",
    "end",
    "spaceBetween",
    "spaceAround",
    "spaceEvenly",
    "stretch"
   ]
  },
  {
   "key": "align",
   "type": "enum",
   "values": [
    "start",
    "center",
    "end",
    "stretch"
   ]
  },
  {
   "key": "weight",
   "type": "plain_number"
  }
 ],
 "Column": [
  {
   "key": "children",
   "type": "children",
   "required": true
  },
  {
   "key": "justify",
   "type": "enum",
   "values": [
    "start",
    "center",
    "end",
    "spaceBetween",
    "spaceAround",
    "spaceEvenly",
    "stretch"
   ]
  },
  {
   "key": "align",
   "type": "enum",
   "values": [
    "start",
    "center",
    "end",
    "stretch"
   ]
  },
  {
   "key": "weight",
   "type": "plain_number"
  }
 ],
 "List": [
  {
   "key": "children",
   "type": "children",
   "required": true
  },
  {
   "key": "direction",
   "type": "enum",
   "values": [
    "vertical",
    "horizontal"
   ]
  },
  {
   "key": "align",
   "type": "enum",
   "values": [
    "start",
    "center",
    "end",
    "stretch"
   ]
  },
  {
   "key": "weight",
   "type": "plain_number"
  }
 ],
 "Card": [
  {
   "key": "child",
   "type": "child",
   "required": true
  },
  {
   "key": "weight",
   "type": "plain_number"
  }
 ],
 "Tabs": [
  {
   "key": "tabs",
   "type": "plain_records",
   "required": true,
   "least": 1,
   "fields": [
    {
     "key": "title",
     "type": "string",
     "required": true
    },
    {
     "key": "child",
     "type": "child",
     "required": true
    }
   ]
  },
  {
   "key": "weight",
   "type": "plain_number"
  }
 ],
 "Modal": [
  {
   "key": "trigger",
   "type": "child",
   "required": true
  },
  {
   "key": "content",
   "type": "child",
   "required": true
  },
  {
   "key": "weight",
   "type": "plain_number"
  }
 ],
 "Divider": [
  {
   "key": "axis",
   "type": "enum",
   "values": [
    "horizontal",
    "vertical"
   ]
  },
  {
   "key": "weight",
   "type": "plain_number"
  }
 ],
 "Button": [
  {
   "key": "child",
   "type": "child",
   "required": true
  },
  {
   "key": "variant",
   "type": "enum",
   "values": [
    "default",
    "primary",
    "borderless"
   ]
  },
  {
   "key": "action",
   "type": "action",
   "required": true
  },
  {
   "key": "weight",
   "type": "plain_number"
  },
  {
   "key": "@checks",
   "type": "checks"
  }
 ],
 "TextField": [
  {
   "key": "label",
   "type": "string",
   "required": true
  },
  {
   "key": "value",
   "type": "string",
   "required": true
  },
  {
   "key": "placeholder",
   "type": "string"
  },
  {
   "key": "variant",
   "type": "enum",
   "values": [
    "longText",
    "number",
    "shortText",
    "obscured"
   ]
  },
  {
   "key": "weight",
   "type": "plain_number"
  },
  {
   "key": "@checks",
   "type": "checks"
  }
 ],
 "CheckBox": [
  {
   "key": "label",
   "type": "string",
   "required": true
  },
  {
   "key": "value",
   "type": "bool",
   "required": true
  },
  {
   "key": "weight",
   "type": "plain_number"
  },
  {
   "key": "@checks",
   "type": "checks"
  }
 ],
 "ChoicePicker": [
  {
   "key": "label",
   "type": "string"
  },
  {
   "key": "variant",
   "type": "enum",
   "values": [
    "multipleSelection",
    "mutuallyExclusive"
   ]
  },
  {
   "key": "options",
   "type": "plain_records",
   "required": true,
   "fields": [
    {
     "key": "label",
     "type": "string",
     "required": true
    },
    {
     "key": "value",
     "type": "plain_string",
     "required": true
    }
   ]
  },
  {
   "key": "value",
   "type": "strings",
   "required": true
  },
  {
   "key": "displayStyle",
   "type": "enum",
   "values": [
    "checkbox",
    "chips"
   ]
  },
  {
   "key": "filterable",
   "type": "plain_bool"
  },
  {
   "key": "weight",
   "type": "plain_number"
  },
  {
   "key": "@checks",
   "type": "checks"
  }
 ],
 "Slider": [
  {
   "key": "label",
   "type": "string"
  },
  {
   "key": "min",
   "type": "plain_number"
  },
  {
   "key": "max",
   "type": "plain_number",
   "required": true
  },
  {
   "key": "value",
   "type": "number",
   "required": true
  },
  {
   "key": "steps",
   "type": "plain_int",
   "least": 1
  },
  {
   "key": "weight",
   "type": "plain_number"
  },
  {
   "key": "@checks",
   "type": "checks"
  }
 ],
 "DateTimeInput": [
  {
   "key": "value",
   "type": "string",
   "required": true
  },
  {
   "key": "enableDate",
   "type": "plain_bool"
  },
  {
   "key": "enableTime",
   "type": "plain_bool"
  },
  {
   "key": "min",
   "type": "string"
  },
  {
   "key": "max",
   "type": "string"
  },
  {
   "key": "label",
   "type": "string"
  },
  {
   "key": "weight",
   "type": "plain_number"
  },
  {
   "key": "@checks",
   "type": "checks"
  }
 ]
};
export const functions: Readonly<Record<string, readonly Property[]>> = {
 "required": [
  {
   "key": "value",
   "type": "any",
   "required": true
  }
 ],
 "regex": [
  {
   "key": "value",
   "type": "string",
   "required": true
  },
  {
   "key": "pattern",
   "type": "plain_string",
   "required": true
  }
 ],
 "length": [
  {
   "key": "value",
   "type": "any",
   "required": true
  },
  {
   "key": "min",
   "type": "plain_int",
   "least": 0
  },
  {
   "key": "max",
   "type": "plain_int",
   "least": 0
  }
 ],
 "numeric": [
  {
   "key": "value",
   "type": "number",
   "required": true
  },
  {
   "key": "min",
   "type": "plain_number"
  },
  {
   "key": "max",
   "type": "plain_number"
  }
 ],
 "email": [
  {
   "key": "value",
   "type": "string",
   "required": true
  }
 ],
 "formatString": [
  {
   "key": "value",
   "type": "string",
   "required": true
  }
 ],
 "formatNumber": [
  {
   "key": "value",
   "type": "number",
   "required": true
  },
  {
   "key": "decimals",
   "type": "number"
  },
  {
   "key": "grouping",
   "type": "bool"
  }
 ],
 "formatCurrency": [
  {
   "key": "value",
   "type": "number",
   "required": true
  },
  {
   "key": "currency",
   "type": "string",
   "required": true
  },
  {
   "key": "decimals",
   "type": "number"
  },
  {
   "key": "grouping",
   "type": "bool"
  }
 ],
 "formatDate": [
  {
   "key": "value",
   "type": "any",
   "required": true
  },
  {
   "key": "format",
   "type": "string",
   "required": true
  }
 ],
 "pluralize": [
  {
   "key": "value",
   "type": "number",
   "required": true
  },
  {
   "key": "zero",
   "type": "string"
  },
  {
   "key": "one",
   "type": "string"
  },
  {
   "key": "two",
   "type": "string"
  },
  {
   "key": "few",
   "type": "string"
  },
  {
   "key": "many",
   "type": "string"
  },
  {
   "key": "other",
   "type": "string",
   "required": true
  }
 ],
 "openUrl": [
  {
   "key": "url",
   "type": "string",
   "required": true
  }
 ],
 "and": [
  {
   "key": "values",
   "type": "bools",
   "required": true,
   "least": 2
  }
 ],
 "or": [
  {
   "key": "values",
   "type": "bools",
   "required": true,
   "least": 2
  }
 ],
 "not": [
  {
   "key": "value",
   "type": "bool",
   "required": true
  }
 ]
};
