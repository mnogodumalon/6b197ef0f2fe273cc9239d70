/**
 * pages — the plan's DESIGNED public pages as data: ONE spec per page (`orchestrator/pagespec.py`), generated
 * from plan + structure. Its parts are in the plural (sources with their role, creates, selections,
 * counters, previews, extras); `src/config/entries.ts` and `src/config/lists.ts` are VIEWS of it.
 */
import type { PageSpec } from '@/lib/journey/pageSpec';

/** slug → the page's spec. Empty when the plan has no designed page shape. */
export const PAGES: Record<string, PageSpec> = {
  "ferienhaus-anfragen": {
    "slug": "ferienhaus-anfragen",
    "shape": "entry",
    "frame": {
      "link": {
        "name": "haus",
        "entity": "ferienhaeuser",
        "labelField": "haus_name"
      }
    },
    "sources": [
      {
        "role": "subject",
        "entity": "ferienhaeuser",
        "parentRef": null,
        "mode": "all",
        "conditions": [],
        "maxRecords": null,
        "title": "haus_name",
        "body": [
          "max_personen",
          "preis_pro_nacht"
        ],
        "scopedByDoor": false,
        "self": true
      }
    ],
    "creates": [
      {
        "role": "main",
        "entity": "buchungen",
        "fields": [
          {
            "key": "email",
            "required": true
          },
          {
            "key": "abreise",
            "required": true
          },
          {
            "key": "anreise",
            "required": true
          },
          {
            "key": "telefon",
            "required": true
          },
          {
            "key": "nachricht",
            "required": false
          },
          {
            "key": "gast_vorname",
            "required": true
          },
          {
            "key": "gast_nachname",
            "required": true
          },
          {
            "key": "anzahl_personen",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": {
          "field": "haus",
          "preset": true
        },
        "shownRef": "haus"
      }
    ],
    "selections": [
      {
        "kind": "one",
        "field": "haus",
        "source": "ferienhaeuser"
      }
    ],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {
      "ferienhaeuser": []
    },
    "choices": [
      {
        "id": "booking",
        "on": {
          "part": "main",
          "field": null
        },
        "source": {
          "kind": "period",
          "from": "anreise",
          "to": "abreise",
          "unit": "night"
        },
        "taken": {
          "entity": "buchungen",
          "per": "haus",
          "keys": [],
          "period": {
            "from": "anreise",
            "to": "abreise"
          },
          "free": {
            "statusField": "status",
            "freeKeys": [
              "abgelehnt",
              "storniert"
            ]
          },
          "skip": null
        },
        "max": {
          "each": 1,
          "stock": null,
          "perSend": null
        }
      }
    ]
  },
  "ferienhaus-anfragen-kopie": {
    "slug": "ferienhaus-anfragen-kopie",
    "shape": "entry",
    "frame": {
      "link": {
        "name": "haus",
        "entity": "ferienhaeuser",
        "labelField": "haus_name"
      }
    },
    "sources": [
      {
        "role": "subject",
        "entity": "ferienhaeuser",
        "parentRef": null,
        "mode": "all",
        "conditions": [],
        "maxRecords": null,
        "title": "haus_name",
        "body": [
          "max_personen",
          "preis_pro_nacht"
        ],
        "scopedByDoor": false,
        "self": true
      }
    ],
    "creates": [
      {
        "role": "main",
        "entity": "buchungen",
        "fields": [
          {
            "key": "email",
            "required": true
          },
          {
            "key": "abreise",
            "required": true
          },
          {
            "key": "anreise",
            "required": true
          },
          {
            "key": "telefon",
            "required": true
          },
          {
            "key": "nachricht",
            "required": false
          },
          {
            "key": "gast_vorname",
            "required": true
          },
          {
            "key": "gast_nachname",
            "required": true
          },
          {
            "key": "anzahl_personen",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": {
          "field": "haus",
          "preset": true
        },
        "shownRef": "haus"
      }
    ],
    "selections": [
      {
        "kind": "one",
        "field": "haus",
        "source": "ferienhaeuser"
      }
    ],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {
      "ferienhaeuser": []
    },
    "choices": [
      {
        "id": "booking",
        "on": {
          "part": "main",
          "field": null
        },
        "source": {
          "kind": "period",
          "from": "anreise",
          "to": "abreise",
          "unit": "night"
        },
        "taken": {
          "entity": "buchungen",
          "per": "haus",
          "keys": [],
          "period": {
            "from": "anreise",
            "to": "abreise"
          },
          "free": {
            "statusField": "status",
            "freeKeys": [
              "abgelehnt",
              "storniert"
            ]
          },
          "skip": null
        },
        "max": {
          "each": 1,
          "stock": null,
          "perSend": null
        }
      }
    ]
  },
  "ferienhaus-anfragen-kopie-2": {
    "slug": "ferienhaus-anfragen-kopie-2",
    "shape": "entry",
    "frame": {
      "link": {
        "name": "haus",
        "entity": "ferienhaeuser",
        "labelField": "haus_name"
      }
    },
    "sources": [
      {
        "role": "subject",
        "entity": "ferienhaeuser",
        "parentRef": null,
        "mode": "all",
        "conditions": [],
        "maxRecords": null,
        "title": "haus_name",
        "body": [
          "max_personen",
          "preis_pro_nacht"
        ],
        "scopedByDoor": false,
        "self": true
      }
    ],
    "creates": [
      {
        "role": "main",
        "entity": "buchungen",
        "fields": [
          {
            "key": "email",
            "required": true
          },
          {
            "key": "abreise",
            "required": true
          },
          {
            "key": "anreise",
            "required": true
          },
          {
            "key": "telefon",
            "required": true
          },
          {
            "key": "nachricht",
            "required": false
          },
          {
            "key": "gast_vorname",
            "required": true
          },
          {
            "key": "gast_nachname",
            "required": true
          },
          {
            "key": "anzahl_personen",
            "required": true
          }
        ],
        "systemFields": [],
        "deviceFields": [],
        "keyField": null,
        "linkRef": {
          "field": "haus",
          "preset": true
        },
        "shownRef": "haus"
      }
    ],
    "selections": [
      {
        "kind": "one",
        "field": "haus",
        "source": "ferienhaeuser"
      }
    ],
    "counters": [],
    "previews": [],
    "extras": [],
    "reads": {
      "ferienhaeuser": []
    },
    "choices": [
      {
        "id": "booking",
        "on": {
          "part": "main",
          "field": null
        },
        "source": {
          "kind": "period",
          "from": "anreise",
          "to": "abreise",
          "unit": "night"
        },
        "taken": {
          "entity": "buchungen",
          "per": "haus",
          "keys": [],
          "period": {
            "from": "anreise",
            "to": "abreise"
          },
          "free": {
            "statusField": "status",
            "freeKeys": [
              "abgelehnt",
              "storniert"
            ]
          },
          "skip": null
        },
        "max": {
          "each": 1,
          "stock": null,
          "perSend": null
        }
      }
    ]
  }
};
