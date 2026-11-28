---
project: tide
title: Tide
lede: My own hub for watching, reading and listening, built so I get fewer distractions. It is private, with two accounts and no public link.
status: private
started: 2025-09
facts: **127** commits · latest chapter **28 Nov 2026**
stack: React · Vite · Supabase · YouTube Data API · MCP
---

![Tide's Home screen on a laptop: a greeting, a Continue row of videos, an India news lane and music tiles, with a player bar at the bottom. Thumbnails and titles are blurred.](01-home.webp "Home. Thumbnails and titles are blurred: that is my watch history.")

### Why I built it

I want to stay focused on what I'm doing. I didn't want to be stuck in the trap of YouTube's recommendations, which keep you watching and watching. It got worse when Shorts came: they are bad for focus, and you lose control of your time.

But I still want media. Some entertainment, and some education.

So Tide started as a way to watch through my own YouTube API key. Then my subscriptions became my own feed. Then came saving and playlists, then music and a reading feed. Slowly it became my hub for everything I watch, read and listen to, and now it has my home server too.

Mostly it came from wanting fewer distractions. YouTube is blocked on my phone and on my Mac, so Tide is the only way I watch YouTube.

*A side note: I also like my own UI more than YouTube's.*

### How it went

- 28 Sep 2025 · the start · Three files: one page, one script and one stylesheet. A search box that called YouTube with my own API key, and nothing else.
- Oct 2025 · my own feed · My subscriptions became my own feed. Then sign-in, with my API key saved to my account.
- Oct 2025 · Save a video and keep my place in it.
- Jan 2026 · Playlists, and a move to React and Vite. Keyboard shortcuts and media keys came the same month.
- Jul 2026 · It opens on my subscriptions now and works on the phone. A daily job indexes my channels, so browsing them costs no YouTube quota.
- 15 Oct 2026 · My phone blocks YouTube. Loading the player from youtube-nocookie.com let Tide keep playing through the block.
- 24 Oct 2026 · shorts out · Skip Shorts, per channel. Shorts are bad for focus, so each channel can now hide them.
- 30 Oct 2026 · the hub · 30 commits in one day. The YouTube app became Tide: Watch, Read and Listen. Music came in: about 300 of my Spotify songs became two playlists, and my reading feed moved in from LifeOS. It got its own MCP server so my agents can drive it.
- Oct 2026 · The hard part was the locked iPhone. It stops a web page's sound when the screen locks. A silent-loop trick worked once and broke again the same day. Songs I save now play offline instead.
- 31 Oct 2026 · Movies from my home server, so the hub has films too. And a second account that can only watch.
- Nov 2026 · An offline player, channel categories, every audio track and subtitle of a movie in the browser, and a play history for music.
- 28 Nov 2026 · latest · I wrote down four things that annoyed me: search went away when I opened a video, the music player felt weird, the offline page was hidden and the settings made no sense. Three review agents turned that into 45 findings. The fixes went live the same day, 34 commits.

![Search in Tide with a video playing in place above the results; the search box still shows the query.](03-search.webp "Search with a video playing above the results, so the search stays. The film is Big Buck Bunny (Blender Foundation, CC BY).")

### What it is today

- **Watch** The latest from my channels, Continue, Saved, Playlists and my home server.
- **Read** Daily feeds in lanes: Learn, Pulse, India and Blogs.
- **Listen** About 500 songs, playlists, and downloads for offline.
- **Search** Looks in my library first and goes to YouTube last.

![Watch, Latest tab: category chips, a row of channel chips and a grid of new videos. Channel names and thumbnails are blurred.](02-watch.webp "Watch, Latest. Channel names and thumbnails are blurred.")

![Listen with the now-playing sheet open on the right: artwork, seek bar, shuffle and repeat, volume and an Up next list. Song titles are blurred.](05-now-playing.webp "Now playing, with Up next. Song titles are blurred.")

![Phone: search with the video on top and the results under it, bottom tabs Home, Watch, Read, Listen.](06-phone-search.webp "On the phone: search with a video.")
![Phone: Listen with playlist tiles, All songs and the mini player above the bottom tabs. Song titles are blurred.](07-phone-listen.webp "On the phone: Listen.")

### How I build it

I don't type the code. I say what I want, review the plan, and my agents build and test it. 82 of the 127 commits name an agent as co-author.

React, Vite, Supabase and the YouTube Data API, plus a small worker on my Mac and a home server.

### What I learned

Owning the feed is how I got fewer distractions. I still watch and learn, just not what a recommendation picks for me.

### What's next

Still to check on a real phone: the lock screen, media keys and offline.
