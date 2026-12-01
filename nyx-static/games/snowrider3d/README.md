# Snow Rider 3D gameplay test

PeteZah Games-lib includes the game's HTML shell but not the required Unity
`Build/` directory. This test therefore loads the matching published Unity
WebGL files from a pinned `drippy-cat/snowrider3D` revision on jsDelivr.

- The HTML launcher is hosted by Cryalune and shares its full-tab game player.
- The Unity build is **not** bundled with Cryalune. Snow Rider needs network
  access to the CDN and a browser with working WebGL graphics.
- An error state appears if the Unity loader cannot download or WebGL is absent.
- Keep this game in **test** mode until it has been confirmed on a Chromebook.
- For self-hosting, obtain an authorized complete Unity `Build/` export and
  replace `cdnRoot` in `boot.js` with a local assets path.
