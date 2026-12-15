Step definitions for `../features/*.feature`, one file per epic: `epic-1.steps.ts` and so on.

`common.steps.ts` holds the steps that several epics use: the sign-in of the three accounts and
"I select the parcel". It also replaces the map tiles with one-colour images in every scenario.

`common.steps.ts` and `../support/map.ts` are frozen; see "File ownership" in the architecture
document. Each epic puts its own steps and helpers in new files.
