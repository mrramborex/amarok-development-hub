export const toolCatalog={
  "workspace": [
    "Local Text Workspace",
    "Edit plain text"
  ],
  "configuration-workshop": [
    "Configuration Workshop",
    "Edit and compare configuration files"
  ],
  "validator": [
    "XML & JSON Validator",
    "Check file syntax"
  ],
  "economy": [
    "Economy Inspector",
    "Recognize Central Economy files"
  ],
  "types-editor": [
    "Types.xml Editor",
    "Edit loot economy values"
  ],
  "events-editor": [
    "Events.xml Editor",
    "Edit dynamic event settings"
  ],
  "spawnable-editor": [
    "Spawnable Types Editor",
    "Configure spawned equipment"
  ],
  "positions-editor": [
    "Event Spawn Positions Editor",
    "Edit event coordinates on the terrain map"
  ],
  "globals-editor": [
    "Globals.xml Editor",
    "Edit global economy settings"
  ],
  "classnames": [
    "Classname Management",
    "Search classnames and asset references"
  ],
  "mapping-files": [
    "Mapping File Toolkit",
    "Inspect JSON mappings and supported DZE files"
  ]
};
export const relatedTools={
  "workspace": [
    "configuration-workshop",
    "validator",
    "economy"
  ],
  "configuration-workshop": [
    "validator",
    "economy",
    "classnames"
  ],
  "validator": [
    "configuration-workshop",
    "economy",
    "mapping-files"
  ],
  "economy": [
    "types-editor",
    "events-editor",
    "spawnable-editor",
    "positions-editor",
    "globals-editor",
    "classnames",
    "validator"
  ],
  "types-editor": [
    "spawnable-editor",
    "classnames",
    "validator",
    "economy"
  ],
  "events-editor": [
    "positions-editor",
    "types-editor",
    "classnames",
    "validator",
    "economy"
  ],
  "spawnable-editor": [
    "types-editor",
    "classnames",
    "validator",
    "economy"
  ],
  "positions-editor": [
    "events-editor",
    "mapping-files",
    "validator",
    "economy"
  ],
  "globals-editor": [
    "types-editor",
    "events-editor",
    "validator",
    "economy"
  ],
  "classnames": [
    "types-editor",
    "spawnable-editor",
    "mapping-files",
    "configuration-workshop"
  ],
  "mapping-files": [
    "classnames",
    "positions-editor",
    "validator"
  ]
};
