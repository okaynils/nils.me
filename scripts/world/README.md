# Forever World

Static WebGL viewer at /world/. The committed bundle keeps deployment independent of Minecraft, Python and Drive. Run from this directory to rebuild the JS with Node 20+.

    npm install --no-save --prefix . three@0.180.0 lucide@1.97.0 esbuild@0.28.2
    npx esbuild app.js --bundle --minify --format=esm --outfile=../../public/world/app.js

Use Python 3.12 with nbtlib 2.0.4, Pillow 10.4 and numpy 2.1.1. Running export.py reads the newest verified Beta ZIP in ~/Minecraft-Backups/Beta-Unleashed. The --first flag exports the earliest archive for comparison. Never point the exporter at a save directory. It only needs archives and backup.log. Surface and illuminated geometry are publicly downloadable, including some caves. Entity records, player data, signs and the seed stay private.

Tiles are gzip streams containing seven equally sized uint8 planes in order of local X, local Z, Y, block ID, face mask, packed sky and emitted light, and block metadata. Tile coordinates are multiples of 64. Only the changed tile hashes need to ship.

The Windows publisher runs from a dedicated local copy of publish.py and export.py in %LOCALAPPDATA%/ForeverWorld. Keep nbtlib available beside those scripts. It uses Git Credential Manager and a temporary shallow clone. Only verified newer snapshots with no loss of chunks or mapped tiles can replace the current map. It never force pushes. Updates to export.py require refreshing the installed copy. See publish.log for errors. Disable the ForeverWorld-Publish task to pause. To roll back the site, pause publishing and revert the relevant map commit. This site is not a backup. Recover the game from an original ZIP in a separate test instance as described in the local backup instructions.
