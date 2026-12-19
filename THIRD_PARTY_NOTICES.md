# Third-party notices

This project bundles the following open-source library for the real-time 3D experience:

## Three.js

- Version: 0.187.0
- License: MIT
- Copyright © 2010–2025 three.js authors
- https://threejs.org

The bundled file `nexus.bundle.js` contains Three.js and selected post-processing modules from its examples folder.

## Microsoft Rocketbox

[Eight adapted adult avatars](assets/cast/README.md) include Microsoft Rocketbox textures, skeletons and neutral walks. Copyright © 2020 Microsoft. Distributed under the [MIT license](assets/cast/LICENSE.md). The city bundle uses Three.js, GLTFLoader and SkeletonUtils.

## Recordings

Some planet rooms stream a real performance of the work they describe. Every one
of those recordings is public domain or openly licensed, is credited in the
player itself, and is listed with performer, licence, source page and file size in
[`audio/CREDITS.md`](audio/CREDITS.md).

- Recordings are streamed from Wikimedia Commons and the Internet Archive; nothing
  is bundled with this repository, and no commercial recording is used.
- Where no free recording of a work exists (most 20th-century popular music), the
  player says so and performs a **live procedural sketch** instead — a short
  generative piece in the style of the era, synthesised in the browser with the
  Web Audio API. It is labelled `即時生成` in the interface, never presented as the
  original recording.
- The machine-readable catalogue lives in `audio/manifest.json`; `audio/manifest.js`
  is generated from it by `node _tools/build-manifest.js`.

The music metadata, artwork, interface, shaders, procedural geometry, and
interaction design in this project are original to this prototype.
