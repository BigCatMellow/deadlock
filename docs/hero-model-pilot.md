# Posed model rendering pilot

The community collection was downloaded (23/44) and its contact sheet was inspected: many images crop off legs and do not satisfy a true head-to-toe requirement. Do not activate them. The remaining 21 have no primary file in the public source folder.

The [Deadlock API hero schema](https://skmtc.dev/deadlock-api/apis/deadlock-api/docs/v1/assets/heroes/get) documents `models.hero_select` as a released hero's posed GLB including skinned mesh, props and animation. This pilot retrieves only Abrams, Wraith, Mo & Krill and Rem by exact name and release state, applies the selection pose animation, and frames all model geometry against a transparent background from four candidate directions. It uses the existing project's noncommercial art policy and publishes only a contact sheet and evidence; the temporary GLB files are never committed. Camera orientation, appearance, pose, geometry and weapon placement must be visually reviewed before rendering the entire roster. No main-branch or profile UI changes.

Credit: Valve Corporation; public model delivery via Deadlock API. [Fan-work terms](https://store.steampowered.com/subscriber_agreement/#2).
