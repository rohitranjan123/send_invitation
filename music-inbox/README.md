# Music inbox

Drop audio files you have the rights to use here, then run `npm run music:import`.

For each file add a row to `tracks.csv`:

```
file,title,source_url,licence,events,moods
shehnai-wedding.mp3,Shehnai Wedding,https://pixabay.com/music/...,Pixabay Content License,wedding|reception,royal|traditional
```

- `source_url` and `licence` are required. Files without them are skipped.
- Only use tracks whose licence allows use inside videos you sell (for example the Pixabay Content
  License, CC0, or a paid licence that covers resale in a platform). Never film songs.
- events and moods are separated by `|`.
