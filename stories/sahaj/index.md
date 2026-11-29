---
project: sahaj
title: Sahaj
lede: Someone close to me cannot read the time and always has to ask others. So I built her a clock that speaks in a way she understands and can slowly teach her to read the time. It is only the start.
status: live
started: 2026-11
facts: **14** commits · latest chapter **29 Nov 2026**
stack: Vite · JavaScript · a service worker · Web Audio · Maya2 Native, an open voice model
---

![The Sahaj clock on a phone in the afternoon: a large white clock face with the numbers 1 to 12, a short red hour hand and a long dark minute hand, on a blue sky with the sun. A small green tick sits in the top-left corner.](01-clock-afternoon.webp "The clock at about half past one. The sky follows the time of day; the green tick means it is saved on this phone.")
![The same clock at night: a navy sky with a moon and stars, the hands at about eleven.](02-clock-night.webp "The same clock at night.")

### Why I built it

Someone close to me cannot read the time on a clock. Whenever she wants to know it, she has to ask someone.

So I built this app for her. It speaks in a way she understands. Tap anywhere and it says the time, every time, so hearing it again and again can slowly teach her to read the clock herself.

This is just the start. Sahaj means easy, natural, and it is a home for more small apps like this one. Each app does one thing. There are no menus, no scores and no wrong answers: you tap, and a calm voice speaks.

### How it went

- 13 Nov 2026 · the idea · Research and a first design for a few small apps, with a 14-screen prototype. Nothing was built yet.
- 28 Nov 2026 · the clock · A one-page clock. Tap anywhere and it says the time in Punjabi, then the time that comes next.
- 28 Nov 2026 · One site and one address for all the apps. Each app is its own folder with its own icon and name, so each one sits on the home screen on its own.
- 28 Nov 2026 · the voice · I tried open voice models on my Mac, with no sign-up and no paid service. Three needed a login, so I skipped them. I liked Vaidehi, a built-in voice of Maya2 Native, best. It spoke all 80 clips the clock needs.
- 28 Nov 2026 · live · It went live. A native speaker checked the Punjabi wording.
- 29 Nov 2026 · It now says the nearest quarter, with ਲਗਭਗ ("about"), and then the next quarter. While it says the next one, the two numbers of that time light up.
- 29 Nov 2026 · latest · Offline did not work on my phone. The fix went live that morning, with a small mark that shows when it is saved.

### What the clock does

- **Tap** Tap anywhere on the screen. A tap while it is speaking does not start it again.
- **Now** It says the time to the nearest quarter: ਹੁਣ ਸਵੇਰ ਦੇ ਲਗਭਗ ਸਾਢੇ ਨੌਂ ਵੱਜੇ ਹਨ, "now it is about half past nine in the morning".
- **Next** Then the next quarter: ਅੱਗੇ ਪੌਣੇ ਦਸ ਵੱਜਣਗੇ, "next it will be quarter to ten".
- **Lit** While it says the next time, the hour number lights strongly and the minute number lightly, and two dashed hands show that time. The real hands keep the real time.
- **Sky** Morning, afternoon, evening and night each have their own sky.

### The decisions that shaped it

- **Voice first** A sentence is a row of short clips. If a clip has not loaded yet, the phone's own Punjabi voice speaks; if the phone has none, the sentence shows as large text for whoever is sitting alongside. A tap never ends in silence.
- **No internet** The first visit saves every page and every clip, about half a megabyte. After that it opens with no network.
- **A small mark** A mark in the top corner shows whether it is saved: a green tick when it is, a blue ring that fills while it saves. It takes no taps.
- **One icon per app** Each app installs on its own, with its own icon and name, and opens straight into itself.
- **A synthetic voice** The voice was made by a computer, from an open model with an open licence. No one's voice was recorded or copied.

![The Sahaj front page on a phone: one large clock tile with its Gurmukhi name under it, on a cream background. In the top-left corner, a blue ring with a down arrow.](03-front-page.webp "The front page has one tile per app. The blue ring means it is still saving for offline.")

### What went wrong

The day after it went live, I opened the clock from its home-screen icon with no internet. It never got past the opening screen.

An audit found the likely cause. The first save was all or nothing, and nothing on the screen showed it. On 28 Nov I had released about ten versions in three hours, and a release in the middle of a save could make it fail, or leave a mix of two versions. With no finished save, Chrome shows its own offline page, which looks almost like the opening screen.

Now every saved file is checked against the release it belongs to. A save that fails tries again by itself, opening it never hangs on the network, and the mark shows which state the phone is in. In a test with the network cut, all 95 files were saved and the clock opened offline in about a second.

### How I build it

I don't type the code. I say what I want, review the plan, and my agents build and test it.

Plain JavaScript and Vite, a hand-written service worker for offline, and Web Audio to join the clips. A check runs every minute of the day through the wording rules before each release.

### What I learned

Offline is not done until a phone has opened it with no network. A save you cannot see is a save you cannot trust, so now it shows.

### What's next

The clock is the first app. Lined up after it, each as its own small app inside Sahaj: one that tells her about dates, then one that explains basic numbers, then one for language.

*Try it: `sahaj-apps.vercel.app/clock/`.*
