# Snow Rider 3D gameplay test

The PeteZah Games-lib page included an HTML shell without the required Unity
`Build/` directory. This game now uses a complete standalone Unity WebGL export
provided under an MIT license in the `McNateyboii/tej` repository. Cryalune's
user confirmed authorization to use the game files.

Source: https://github.com/McNateyboii/tej
License copy: `build/LICENSE.md`

- The loader, configuration, and game assets are stored together in `build/`.
- The game loads its files by relative path. No third-party CDN is required.
- The sample repository's separate password-gated HTML has **not** been used;
  Cryalune's own full-tab launcher, loading state, and X button are preserved.
- WebGL support is still required. A helpful error appears without it.
- Gameplay was confirmed working on a school Chromebook on 2026-12-01; the game is now a standard playable title.
- Device and network policies still apply to the hosted application.
