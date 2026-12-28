# Touch music card

**One Music Assistant card for every touch screen in the house.** A Nest Hub on the desk, a tablet on the wall, the phone in your pocket. The card fits itself to each of them and you drive it with your thumbs.

![The card on a Nest Hub, a wall tablet and a phone](images/music-card-screens.png)

It started on a second-hand Nest Hub, and that is still where it stands out. A Nest Hub has no keyboard, and speaking to it hands you back to Google and closes your dashboard. So this card brings its own on-screen keyboard and needs nothing but taps. It is one of the few music cards you can fully use on a Nest Hub: search, browse, pick a speaker, play.

## Highlights

- **Made for the Nest Hub.** Its own keyboard for search (QWERTY, AZERTY, Norwegian or ABC), big touch targets at 1024×600, and covers loaded at a small size so the Hub stays quick.
- **Fits any screen.** Two columns on a landscape screen. Player on top when the screen stands upright. A compact player with three covers per row on a phone. On a large wall tablet everything grows along.
- **Music follows you.** Your speakers are zones. Switch while something plays and the queue moves to the other speaker.
- **Tiles for what you play.** Your playlists, radio stations and mixes as covers. Write the list yourself, or let Music Assistant fill it: recently played, favourites, a random dozen albums.
- **Seek with your finger.** Tap or drag on the progress bar to jump to another point in the song, on speakers that support it.
- **Search that goes deeper.** Tracks, albums, artists and playlists. An album opens its tracks, an artist opens a page of their own.
- **An artist page.** Top tracks, the latest album, every track, the full discography, playlists and artist radio. Install [mass_queue](https://github.com/droans/mass_queue) as well to get every album. See [The artist page](#the-artist-page).
- **Any music source.** It talks to Music Assistant, so Spotify, local files, Plex, Jellyfin, Tidal, Qobuz, YouTube Music, radio and the rest all work.
- **No YAML needed.** Everything is in the card editor, in English, Dutch or Norwegian.

It has a sibling for cameras: [Touch camera card](https://github.com/mnrgrrt/touch-camera-card). Same idea, same screens, and the two sit side by side as views on one dashboard.

## On a Nest Hub

Cast a dashboard to the Hub and the card fills the screen at 1024×600. Speakers along the top, what is playing on the left, everything you might want to start on the right. Search opens a keyboard on the screen itself, because the Hub has none.

![The card on a Nest Hub](images/music-card-nesthub.png)

Search opens the keyboard on the screen. Tap *Search* and the results come in as covers: tracks, albums, artists and playlists.

<img src="images/music-card-keyboard.png" alt="The on-screen keyboard" width="49%"> <img src="images/music-card-search-light.png" alt="Search results" width="49%">

The right side shows whatever you put in your categories. Radio stations from Music Assistant, your most played artists, or your own playlists and mixes:

<img src="images/music-card-stations.png" alt="Radio stations" width="49%"> <img src="images/music-card-artists.png" alt="Artists, filled by Music Assistant" width="49%">

More people in the house with their own Spotify? Add `profiles` and a "who is listening?" button appears in front of the tabs. Pick a person and the tabs fill with that person's playlists, albums and artists. *Everyone* here is just another profile with its own shared Spotify account, not a mix of Anna and Tom. Want a mix? Give that profile both accounts: `provider: [spotify--anna, spotify--tom]`. Speakers can show their names instead of icons (`zone_labels`).

![The "who is listening?" menu: Everyone, Anna and Tom](images/music-card-profiles.png)

And in a dark theme, with other categories:

![The card in a dark theme](images/music-card-dark.png)

## On a wall tablet or a phone

When the screen stands upright, the card puts the player on top: cover, title and buttons, with your tiles below. It does this by itself (`layout: auto`); set `layout: stacked` or `layout: columns` to choose.

- **Wall tablet.** The card scales with its width. On a large tablet the cover, buttons and covers get bigger, so you get fewer but larger covers per row. It stops growing at 1.6 times the normal size, from a card width of 1280 pixels.
- **Tablet in landscape.** The two columns grow too. Up to 1024 pixels wide the card looks exactly as on a Nest Hub; wider than that, everything grows with the width, to at most 1.6 times. Too big or too small for your screen? Set `scale` yourself. Want a wider or narrower player next to the tiles? Set `player_width`.
- **Phone.** The player becomes a compact block: a small cover with the title beside it, the buttons and volume below. The tiles go three in a row, so most of the screen is left for your music.
- **Fill the screen.** With `fill: true` the card ends exactly at the bottom of the screen and the tiles scroll inside it. Handy for a kiosk.
- With one speaker the speaker switcher is left out. `show_volume: false` hides the volume when that lives on an amplifier or a remote.

<img src="images/music-card-portrait.png" alt="The card on a tablet on the wall" width="380"> <img src="images/music-card-phone.png" alt="The card on a phone" width="300">

## Does it need Spotify?

No. The card talks to **Music Assistant**, not to a music service.

| What | How |
| --- | --- |
| Searching | `music_assistant.search` |
| Starting something | `music_assistant.play_media` |
| Opening an album or playlist | `media_player/browse_media` |
| An artist page | `music_assistant.search`, `music_assistant.get_library`, and for the full discography `mass_queue.send_command` (optional, see [The artist page](#the-artist-page)) |

Music Assistant answers with whatever providers you have enabled: local files, Jellyfin, Plex, Navidrome, Subsonic, YouTube Music, Apple Music, Deezer, Tidal, Qobuz, SoundCloud, radio. The card never learns which one answered. There is no service account, token or integration for it to care about beyond Music Assistant itself.

One Spotify-shaped detail is worth naming, because you will find it in the source. The card rewrites Spotify's CDN image URLs to a smaller size before putting a cover on screen, which keeps a Nest Hub quick. It is a plain text replacement: a URL from any other provider passes through untouched and works normally, only at its original size. If that bothers you, give the tile its own `image:` URL, or add a rewrite rule of your own at the top of the file.

## What it does

**Speakers as zones.** A row of buttons for the players and groups you care about. Switching while something is playing moves the queue across, so the music follows you rather than stopping. A zone can turn a group off or join speakers together first; see the caveat under `before` before you use it.

**A volume slider that fits the speaker.** A soundbar can already be loud at 20%, which leaves you fiddling in the first fifth of the slider. Set `volume_max: 20` and the whole slider maps onto 0 to 20%. The volume can also point to an `input_number` or `number`, for an amplifier. The card writes a volume only when you move the slider or press the buttons. It never quietly sets one for you. The − and + buttons move the volume a twentieth of the slider per press, or as far as you set with `volume_step`.

**Tiles for what you actually play.** Categories of tiles with cover art: your playlists, your radio stations, a daily mix. Tapping one opens its tracks, or plays it straight away if you would rather.

**Categories that fill themselves.** A category can be a list you write, or a question you ask Music Assistant: recently played playlists, your favourites, a random dozen albums. See [Categories](#categories-by-hand-or-filled-for-you).

**Covers that do not go stale.** A tile does not need an image URL. The card asks Music Assistant what the cover is now, so a playlist that changes its artwork changes on the card too. Pin an `image:` only when you want a particular one.

**Search with its own keyboard.** Tracks, albums, artists and playlists, with an on-screen keyboard: QWERTY, AZERTY, Norwegian QWERTY (ÆØÅ) or ABC. On a phone or PC you can switch it off and use the normal keyboard. Results drill down: an album opens its tracks, an artist opens [the artist page](#the-artist-page).

**Light or dark from the theme it sits in.** The card measures the background its own theme gives it, not the operating system's preference. A view can carry a theme of its own, so a light dashboard on a laptop set to dark mode still gets dark text.

**A form for everything.** Speakers, categories, tiles, navigation buttons: all of it from the dashboard editor, no YAML needed. The layout and the language are under *Display*, hiding the volume under *Playing*, the keyboard layout under *Search*. The editor itself follows the card's language. The code editor keeps working and stays authoritative for keys the form does not know about.

<img src="images/music-card-settings-light.png" alt="The settings in the dashboard editor" width="49%"> <img src="images/music-card-settings-display.png" alt="The Display settings: height, layout, size and the width of the player" width="49%">

## The artist page

Tap an artist, on a tile or in the search results, and the card opens a page for that artist. Tapping the artist name under what is playing does the same.

<img src="images/music-card-artist.png" alt="An artist page: the latest album and the top tracks" width="49%"> <img src="images/music-card-artist-albums.png" alt="An artist page: every album" width="49%">

- **Overview.** The latest album and the top tracks.
- **Tracks.** Your own tracks of this artist first, then the rest. *Load all tracks* goes through every album and makes one list, A to Z, with each song once. A remaster or deluxe version counts as the same song; a live or acoustic version stays as its own line. The list grows while it loads.
- **Albums.** Every album, EP, single and live album, newest first, with the year and the kind under each cover.
- **Playlists.** Playlists with the artist's name in the title, as your music service has them.
- **Radio.** Radio on the artist, or on one of the top tracks. The radio button at the top starts the first top track straight away and adds the artist radio behind it, so you do not wait for Music Assistant to build the mix.

Play, shuffle and radio sit at the top. Shuffle that the card switched on goes off again when you pick something else; shuffle you switched on yourself is left alone.

**Full discography with mass_queue.** The Music Assistant integration in Home Assistant can search, but a search returns at most 25 albums and no years. For a large artist that leaves a lot out. Install the HACS integration [mass_queue](https://github.com/droans/mass_queue) and the card asks Music Assistant for the complete list instead, with years, so it also knows which album is the latest. This works for every user, also a non-admin dashboard user on a Nest Hub. The card editor finds mass_queue by itself and fills in `mass_queue_entry`: open the card in the editor once and save. Without mass_queue the page still works, with the albums a search finds. An admin with Music Assistant as a Home Assistant app gets the full list without mass_queue too.

**The first time is slow.** Music Assistant asks your music service for every album it does not know yet. With Spotify that can take a few seconds per album, and Spotify slows down when asked too much at once. So the card fetches one album at a time and skips live albums and compilations when loading all tracks. Music Assistant keeps what it fetched, so the next time it is quick.

## Install

The card is in the HACS default list:

1. Open HACS and search for **Touch music card**
2. Click **Download**, then hard-refresh your browser

[![Open in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=mnrgrrt&repository=touch-music-card&category=plugin)

Or copy `touch-music-card.js` to `config/www/` yourself and add it under Settings → Dashboards → three dots → Resources as `/local/touch-music-card.js`, type JavaScript module.

You need the [Music Assistant](https://www.music-assistant.io/) integration set up with at least one provider and at least one player.

> [!TIP]
> **Recommended: also install [mass_queue](https://github.com/droans/mass_queue).** It is a HACS integration. With it the [artist page](#the-artist-page) shows the full discography of an artist, also on a Nest Hub. Without it you only get the albums a search finds. Install it in HACS, add it under Settings → Devices & services, then open the card in the editor once and save. The editor fills in `mass_queue_entry` by itself and shows a green line when it found mass_queue.

## Getting started

There is nothing to look up or type in. Edit a dashboard, **Add card**, and pick **Touch music card** from the list.

- **One Music Assistant** — the card finds it by itself and fills it in.
- **More than one** — choose the right one from the *Music Assistant* dropdown at the top of the editor.

The new card starts with one category, *Recently played*, which Music Assistant fills for you, so there is something to tap straight away. Add your speakers under *Zones* and you are done. Everything else is optional.

If you prefer YAML, the same card looks like this. `config_entry_id` is the value the dropdown writes for you; the one below is only an example.

```yaml
type: custom:touch-music-card
config_entry_id: 01JXXXXXXXXXXXXXXXXXXXXXXX
zones:
  - name: Kitchen
    entity: media_player.kitchen
categories:
  - name: Recently played
    source:
      media_type: playlist
      order_by: last_played_desc
      limit: 12
```

A tablet on the wall in portrait, one speaker, volume on the amplifier:

```yaml
type: custom:touch-music-card
config_entry_id: 01JXXXXXXXXXXXXXXXXXXXXXXX
layout: auto          # player on top while the screen stands upright
fill: true            # use the whole screen below the card
show_volume: false
zones:
  - name: Living room
    entity: media_player.living_room
categories:
  - name: Recently played
    source:
      media_type: playlist
      order_by: last_played_desc
      limit: 30
```

## Which settings for which screen

Most screens need little or nothing. The card picks its layout and size from the space it gets. Only change something if it does not look right.

| Screen | What to set |
| --- | --- |
| Nest Hub, cast dashboard | Nothing. |
| Tablet in landscape, card fills the screen | `fill: true`. The card grows by itself on a wide screen. Still too small or too big? Set `scale`, for example `1.3`. |
| Tablet upright on the wall | `fill: true`. The player moves to the top by itself. |
| Phone | `keyboard: false`, so search uses the phone's own keyboard. `fill: true` if it is the only card on the page. The layout stacks by itself. |
| A card among others on a PC dashboard | `keyboard: false`. Change `height` if the card is too high or too low. |

Want a wider or narrower player next to the tiles? Use `player_width`. Want the old size everywhere? Use `scale: 1`.

### Examples

Only the lines that matter are shown. The editor fills in `config_entry_id` for you.

**Nest Hub.** Nothing to change: this is what a new card looks like.

```yaml
type: custom:touch-music-card
config_entry_id: 01J...
```

**Tablet in landscape, full screen.** Fill the screen and let the card grow. Optionally a bit bigger still, and a wider player:

```yaml
type: custom:touch-music-card
config_entry_id: 01J...
fill: true
scale: 1.3          # optional, leave out for automatic
player_width: 35    # optional, leave out for the normal width
```

**Tablet upright on the wall.** The player moves to the top by itself:

```yaml
type: custom:touch-music-card
config_entry_id: 01J...
fill: true
```

**Phone.** The phone's own keyboard, and the whole screen for the card:

```yaml
type: custom:touch-music-card
config_entry_id: 01J...
keyboard: false
fill: true
```

**PC dashboard, between other cards.** A normal keyboard and a lower card:

```yaml
type: custom:touch-music-card
config_entry_id: 01J...
keyboard: false
height: 480
```

**A complete card.** Two speakers and a group, your own playlists and radio stations, and a category that Music Assistant fills by itself:

```yaml
type: custom:touch-music-card
config_entry_id: 01J...
fill: true
zones:
  - name: Kitchen
    entity: media_player.kitchen
    icon: speaker
  - name: Living room
    entity: media_player.living_room
    icon: soundbar
  - name: Both
    entity: media_player.downstairs
    icon: groep
categories:
  - name: Mine
    tiles:
      - name: Liked songs
        uri: library://playlist/51
        icon: hart
      - name: Road trip
        uri: library://playlist/12
  - name: Radio
    tiles:
      - name: My station
        uri: library://radio/3
  - name: Recently played
    source:
      media_type: playlist
      order_by: last_played_desc
      limit: 12
```

The `uri` values are examples. See [Finding media ids](#finding-media-ids) for your own.

## Categories: by hand or filled for you

Each category answers one question in the editor: **do you write the list, or does Music Assistant?**

*By hand* is what you want for taste. "Rock" and "Party" are a choice, and a choice has an order you picked. You add tiles one at a time.

*Filled by Music Assistant* is what you want for anything that moves on its own:

```yaml
categories:
  - name: Recently played
    source:
      media_type: playlist
      order_by: last_played_desc
      limit: 12
  - name: Favourites
    source:
      media_type: playlist
      favorite: true
      limit: 24
  - name: Something else
    source:
      media_type: album
      order_by: random
      limit: 12
  - name: Stations
    source:
      media_type: radio
      limit: 50
      play: true
```

The card asks `music_assistant.get_library` and shows what comes back, cover art included. Your steering wheel is Music Assistant itself: mark something as a favourite there and it turns up in a `favorite: true` category on its own.

A source category has no `tiles` of its own, and you cannot reorder it — that is the trade you make for it staying current.

### How this stays fast

A cast dashboard is open for days and a Nest Hub is not quick, so the rule is that **drawing never waits for the network**. The card paints what it already knows, asks for the rest in the background, and redraws once when it arrives.

Around that:

- One fetch per distinct source, cached for ten minutes, shared between categories that ask the same thing
- Requests that arrive while one is in flight join it rather than starting a second
- Covers are looked up in one library fetch per media type, not one per tile — and not at all for a tile that pins its own `image`
- A failed fetch is remembered for the same ten minutes, so a Music Assistant that is down does not turn every redraw into another attempt

In practice: one or two service calls when the card first appears, and then nothing until the cache expires.

### One caveat about covers

Most covers come straight from the provider over https and load anywhere. The exception is an item Music Assistant has no artwork for and proxies itself: it answers with its own address, `http://<your-ma-host>:8095/imageproxy/…`, and a dashboard served over https refuses to load that as mixed content.

The card treats such a URL as absent and falls back to the tile's icon. On a streaming-only library that is not a workaround but the better result: the handful of items affected are the smart playlists — recently played, random album, all favourites — and they have no artwork to show, only one generic placeholder shared between them. An icon reads better than that, and the card asks for nothing it will not use.

It starts to matter once you have local music whose album art Music Assistant proxies, because then those URLs carry real covers. The fix is not in the card: give Music Assistant an https address of its own through a reverse proxy and set that as its base URL. Check what else that address is used for before committing to it — stream URLs may follow it.

## Finding media ids

Tiles are the one place where the editor cannot help you: `uri` is a text box, and nothing on screen tells you what belongs in it.

Go to **Developer tools → Actions → "Music Assistant: Search"**, choose your Music Assistant entry, fill in a name and a media type, and run it. The response gives you exactly what a tile needs:

```yaml
playlists:
  - media_type: playlist
    uri: library://playlist/65
    name: Op repeat
    image: https://pickasso.spotifycdn.com/image/...
```

Copy `uri` into the tile, and `image` too if you want that cover.

Prefer `library://` ids where you can. Those are Music Assistant's own library numbers, so they keep working if you ever switch providers. They are also specific to your installation — the number 65 above means nothing on anyone else's system, which is why a configuration copied from someone else never works as-is.

## Options

### Card

| Key | Default | What it does |
| --- | --- | --- |
| `config_entry_id` | filled in | Your Music Assistant integration. Filled in for you when there is only one; otherwise picked from the dropdown. |
| `zones` | — | The speakers along the top. |
| `categories` | — | Groups of tiles on the right. |
| `links` | — | Navigation buttons to other dashboard views. |
| `height` | `556` | Fixed height in pixels. |
| `fill` | `false` | Work out the height from the space available instead: the card ends at the bottom of the screen and the tiles scroll inside it. Also on a phone. |
| `scale` | `auto` | Makes everything in the card bigger or smaller, for example `1.3`. `auto` leaves the card as on a Nest Hub up to 1024 pixels wide and lets two columns grow on a wider card, to at most 1.6 times. `1` keeps the normal size everywhere. With a fixed `height`, the height grows along; with `fill: true` the card still ends at the bottom of the screen. |
| `player_width` | — | The share of the card for the player in two columns, in percent, for example `40`. 28 is about the normal width. The cover grows with it. Ignored when the player is on top. |
| `layout` | `auto` | `auto` puts the player on top as soon as the screen stands upright (portrait), `columns` always keeps the two columns, `stacked` always puts the player on top. For a portrait kiosk, combine it with `fill: true`. |
| `fill_margin` | `8` | Space to leave at the bottom when filling. |
| `volume_max` | `100` | The end of the slider, in percent. |
| `volume_start` | — | Drop back to this percentage when starting above `volume_max`. Leave it out and the card never touches your volume on its own. |
| `volume_step` | — | How far one press on − or + moves the volume, in percent (for example `1` or `2.5`). Leave it out and a press is a twentieth of the slider, at least 1%. |
| `show_volume` | `true` | Set to `false` to hide the volume control, for example when the volume lives on an amplifier or a remote. |
| `limit` | `24` | Search results per type. |
| `search_types` | all four | Which of track, album, artist, playlist can be searched. |
| `tile_action` | `open` | `open` shows a tile's tracks, `play` starts it straight away. |
| `keyboard` | `true` | The on-screen keyboard. Set `false` on a phone or PC to use a normal text field. |
| `keyboard_layout` | `qwerty` | Letter layout of the on-screen keyboard: `qwerty`, `azerty`, `nb` (Norwegian, with Æ Ø Å) or `abc` (alphabetical). |
| `arrows` | `true` | Scroll buttons beside the lists, for panels without a scrollbar. |
| `zone_labels` | `false` | Show each speaker's name next to its icon, handy on a touch screen where nobody sees a tooltip. A long name is shortened; with more than four speakers the names are left out. |
| `zone_icons` | `true` | `false` shows only the speaker names on the buttons, without the icons. |
| `two_line_names` | `false` | Let a long name under a tile use two lines when there is room. In a list that just fits, the covers may get up to 16px smaller to keep it scroll-free; in a long list you scroll anyway, they stay full size. Handy on a taller screen such as a 1024x768 panel. |
| `profiles` | — | A "who is listening?" button in front of the tabs. Each person gets a `name` and the Music Assistant `provider` whose library fills the categories with a `source`, for example someone's own Spotify account: `profiles: [{name: Home, provider: spotify--4EB4y8TB}, {name: Anna, provider: spotify--ah3VSrry}]`. `provider` can also be a list, to mix sources on one tab: `provider: [spotify--ah3VSrry, builtin]` adds Music Assistant's own smart lists (Recently played, Random tracks) to that person's lists. A profile does not combine the other profiles by itself: for a shared tab with everyone's lists, give it all the providers, for example `{name: Everyone, label: All, provider: [spotify--4EB4y8TB, spotify--ah3VSrry]}`. Leave out `provider` for a person who sees everything. Optional per person: `entity` (use the picture Home Assistant has for it, such as `person.anna`), `image` (a picture), `icon`, `label` (up to three letters instead of the first letter of the name, for example `All`) and `color`. Hand-made tiles, such as your radio stations, stay the same for everyone. The provider ids are on the Music Assistant settings page of each source, in its address. |
| `profile_entity` | — | An `input_select` that holds the chosen person, with the profile names as its options. Screens that use the same helper show the same person, and an automation can switch back, for example every morning. Without it each screen keeps its own choice. |
| `profile_reset` | `30` | Without `profile_entity`: back to the first person after this many minutes. `0` keeps the choice. |
| `transfer_on_switch` | `true` | Move the queue along when you switch speaker. `false` switches the view only. |
| `retry_next` | `true` | Re-send a skip if nothing happens, which Chromecast players sometimes need. |
| `radio_lag` | — | Some radio stations name the next song while you still hear the previous one. `radio_lag: 1` keeps the title one song behind, for every station. Better: name only the stations that run ahead, by the name Music Assistant gives them or by their uri, for example `radio_lag: {"NPO 2": 1}`. Other stations are left alone. |
| `radio_delay` | — | Holds every change in radio title and artwork back by this many seconds, for speakers that play far behind the stream. |
| `mass_queue_entry` | filled in | The [mass_queue](https://github.com/droans/mass_queue) integration, for the full discography on [the artist page](#the-artist-page). Filled in by the card editor when mass_queue is installed. Leave it out without mass_queue. |
| `language` | follows HA | A language from [translations](translations/), for example `en` or `nl`. Sets both the card and its editor. A text that is not translated yet shows in English. See [Translations](#translations). |

With a single speaker the card leaves out the speaker switcher: there is nothing to switch between.

### Zone

| Key | Default | What it does |
| --- | --- | --- |
| `name` | — | The label on the button. |
| `entity` | — | A Music Assistant `media_player`, a single speaker or a group. Not the speaker's own entity from Cast, DLNA or Sonos: that one only gets a bare stream from Music Assistant, with the stream URL as title and no working buttons. The card swaps such an entity for the Music Assistant player with the same name, or tells you it gets no track info. See *Speakers that Music Assistant reaches through Home Assistant* below. |
| `icon` | — | One of the card's built-in icons, or an `mdi:` name. |
| `volume` | `entity` | Send volume to a different entity than the one that plays: another media player, or an `input_number` or `number` (an amplifier, a DSP). For a number the card maps the slider onto its own min and max. |
| `volume_max` | inherits | Override the slider range for this zone. |
| `volume_step` | inherits | Override the volume step for this zone. |
| `volume_start` | inherits | Override the fallback volume for this zone. |
| `before` | — | Switch a group off, detach speakers, or join them together before playing here. |

### Playing on several speakers at once

There are two ways, and the card supports both because my own house needs both.

**Downstairs**, the kitchen and the conservatory have Sonos speakers. Sonos can group itself, so the card does it: the *Both* button plays on the kitchen speaker and first joins the conservatory to it. Going from *Kitchen* to *Both* is the same player, so nothing moves and the music doesn't stop; the second speaker simply falls in.

```yaml
zones:
  - name: Kitchen
    entity: media_player.kitchen
    before:
      unjoin: media_player.conservatory
  - name: Both
    entity: media_player.kitchen
    icon: groep
    before:
      join:
        leader: media_player.kitchen
        members: [media_player.conservatory]
```

**In my study**, a JBL soundbar and a JBL speaker play over Chromecast, and those cannot group themselves. There, a group made in Music Assistant does the job. It is a player of its own, so you add it as a zone, and switching to it moves the queue across.

```yaml
zones:
  - name: Soundbar
    entity: media_player.jbl_soundbar
    before:
      turn_off: media_player.jbl_group
  - name: Both
    entity: media_player.jbl_group
    icon: groep
```

Which one you need depends on your speakers. Can they group themselves (Sonos, and several other players Music Assistant can sync), use `join`: it is the smoothest. Can they not, or do you want to combine different kinds of speakers, make a group in Music Assistant.

**Speakers that Music Assistant reaches through Home Assistant.** Music Assistant can use any Home Assistant media player through its *Home Assistant MediaPlayers* provider. As far as I can tell, it then makes no Home Assistant entity of its own for that speaker. The card can only point at the speaker's own entity, which gets a bare stream from Music Assistant: no title, no cover, no queue. Play, pause and volume work, next and previous do not. The card says *No track info from Music Assistant* in that case. The fix is one switch in Music Assistant. Open the speaker's player settings there and switch on **Expose this player to Home Assistant**. Music Assistant then makes a second `media_player` for the same speaker. That one is a real Music Assistant player, so point the zone at it: title, cover, shuffle, repeat and next/previous all work. Thanks to [@CountParadox](https://github.com/CountParadox) for finding this and testing it ([#2](https://github.com/mnrgrrt/touch-music-card/issues/2)).

If Music Assistant can also reach the speaker with one of its own providers (Chromecast, AirPlay, Sonos and so on), that works too.

**A warning about `before: turn_off`.** If the player you switch off shares its queue with the player you are switching to — which is what a Music Assistant group and its members do — then switching it off empties that queue, and the queue transfer that follows finds nothing to move. The music stops instead of following you. The card guards against this by deferring such a switch-off until after the transfer, and falls back to restarting the track if Music Assistant refuses the transfer anyway. Even so: if a zone is a member of the group you are turning off, you usually do not need `before` at all. The transfer moves playback off the group by itself.

### Category

| Key | Default | What it does |
| --- | --- | --- |
| `name` | — | The heading above the tiles. |
| `tiles` | — | The tiles in this category, written by you. |
| `source` | — | Let Music Assistant fill it instead. Replaces `tiles`. |
| `profile` | — | With `profiles`: show this tab only for this person, or for a list of persons, for example `profile: Anna` for her own hand-made tiles. |

### Source

| Key | Default | What it does |
| --- | --- | --- |
| `media_type` | `playlist` | `playlist`, `album`, `artist`, `track` or `radio` (your radio stations). `recent` shows what was played lately on the music service itself, also lists nobody saved; with `profiles`, for the chosen person's account. Needs [mass_queue](https://github.com/droans/mass_queue). |
| `limit` | `12` | How many tiles. |
| `order_by` | library order | `last_played_desc`, `timestamp_added_desc` or `random`. |
| `favorite` | `false` | Only what is marked as a favourite in Music Assistant. |
| `play` | `false` | Tapping a tile plays it straight away instead of opening it. |
| `icons` | — | Icons for lists without a cover of their own, by uri: `icons: {"library://playlist/46": shuffle}`. Without it they all get the same music note. |
| `profile` | `true` | With `profiles`: `false` keeps this source the same for every person instead of following the chosen person's provider. Radio stations (`media_type: radio`) stay the same for everyone unless you set `true`. |

### Tile

| Key | Default | What it does |
| --- | --- | --- |
| `uri` | — | Required. A Music Assistant media id — see [Finding media ids](#finding-media-ids). |
| `name` | — | The label under the tile. |
| `image` | fetched | A cover image URL. Leave it out and the card uses whatever cover Music Assistant has for this `uri` right now; set it to pin one particular image. If neither exists, the tile shows its icon. |
| `image_entity` | — | A Home Assistant `image` entity. The tile uses its current image and updates when the entity changes; it takes precedence over `image`. When this tile's `uri` is playing, the player shows the same image: handy for a radio station without artwork of its own. |
| `icon` | — | One of the card's built-in icons, or an `mdi:` name. |
| `play` | `false` | Always play this tile straight away, whatever `tile_action` says. |
| `radio_mode` | `false` | Start it in Music Assistant's radio mode, which keeps picking similar tracks. |

### Navigation button

| Key | Default | What it does |
| --- | --- | --- |
| `name` | — | The label. |
| `icon` | — | An icon beside it. |
| `path` | — | A dashboard path, for example `/nesthub/home`. |

## Goes well with

**[Touch camera card](https://github.com/mnrgrrt/touch-camera-card)** — your cameras behind tabs of their own, for the same Nest Hub: snapshot tiles that recover by themselves, a large MJPEG view with a watchdog that notices a frozen stream, today's Frigate notifications beside the images, and weather radar tiles. Put both cards on their own view of one cast dashboard and use `links` here to jump between them.

## Status

This runs on my own Nest Hub every day. I made it for myself, and I am sharing it because someone else might have the same small screen on their desk.

I would really like to hear what you think of it. Are you using it, and on what? Did you change something, or build something on top of it? Is there an idea that would make it better? Open an [issue](https://github.com/mnrgrrt/touch-music-card/issues) and tell me — good ideas are very welcome, and so is simply telling me it works for you.

Be aware that I do not maintain it actively. I work on it now and then when I have time, so an answer or a fix can take a while. Pull requests are welcome and I will look at them, and you are free to fork it and make it your own without asking.

What you install is still one file. The source is kept almost the same way: `src/touch-music-card.js` holds all the code, and only the interface texts live apart in `translations/`, one JSON file per language. A tiny script, `build.mjs`, puts them together into `touch-music-card.js`. It needs nothing but Node — no npm packages, no bundler, no TypeScript — and a GitHub Action runs it on every push, so you never have to. Do not edit `touch-music-card.js` in the root directly: your change would be overwritten on the next build.

## Translations

The card speaks English, Dutch and Norwegian (thanks to [@grotteru](https://github.com/grotteru)). Adding your language is welcome and needs no code:

1. Copy `translations/en.json` to `translations/<code>.json`, using the two-letter code Home Assistant uses for your language (`nb` for Norwegian Bokmål, `de` for German, and so on).
2. Set `languageName` to the name of the language in that language, and translate the texts on the right of each `:`. Leave the names on the left as they are.
3. Open a pull request.

You do not have to translate everything at once. Anything you leave out shows in English, and the check on your pull request lists what is still missing. The card picks the language of Home Assistant by itself, or the one you set with `language:`.

## How this was built

To be clear about who did what: I did not write this code, [Claude](https://claude.ai) did. I am not a developer. What is mine is the idea, knowing what the card had to do on a Nest Hub, and testing every version on the real device until it was right. I had wanted a card like this for years and it never got made, and working with an AI is what finally made it possible. So read the source as AI-written code, and do not give me credit for the programming.

## Licence

MIT. See [LICENSE](LICENSE).
