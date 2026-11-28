---
project: lifeos
title: LifeOS
lede: My second brain: capture, tasks, money, daily reviews and habits in one place, and my agents can use it too. It is for one user, me.
status: private
started: 2026-07
facts: **148** commits · latest chapter **28 Nov 2026**
stack: Supabase · React · TypeScript · Deno edge functions · a Node CLI · Telegram
---

![LifeOS Today screen on a laptop: the sidebar with Today, Inbox, Notes, Money, Lists, Daily Review, Habit Tracker and more, a capture bar on top, and today's list. Every task, note and event is covered by a grey box.](01-today.webp "Today. Every task, note and event is a grey box: only the layout and the menu are real.")

### Why I built it

I'm a person who builds systems so I can stay focused. I want to know what is urgent and what needs me, so I track my tasks and everything else. I try to keep a second brain where I can put things.

For years that system was Notion.

The best part of my Notion setup was capture. It started as a simple Mac and iPhone shortcut: it takes my text, and a Gemini classifier sorts it into a task or a note. So capturing any idea or task became very easy. Then I followed a GTD-style flow: do it now, schedule it, or keep it active.

It cleared my mind. But the inbox of captures started piling up, reviewing the system got hard, and Notion is so customizable that I ended up editing the system instead of using it. I wanted my own messages and reminders, and I wanted my agents to know when to add a task. Notion has an MCP server, but it felt slow. It was distracting and not well connected, and I was fed up.

So I built LifeOS, a personal hub. It started from capture, then task management, my Google Calendar, and money: Notion tables never worked for that. I needed an app where I add an amount and it comes off the balance, with categories. Because I already knew from Notion how to build a system, deciding what would work for me was easy.

Then I added daily reviews again. They were hard to keep up in Notion. In LifeOS they were life-changing: I stuck with it, and I review my days and log my expenses. I can do it with my agents too, because everything is in one place. It has really become my second brain.

### How it went

- around 2020 · notion · I build my system in Notion: tasks, notes and money in tables. Later it gets a capture shortcut with a Gemini classifier.
- 18 Jul 2026 · the start · First commit. By the next day it has capture with the classifier, tasks, money, Telegram messages, a CLI for my agents, and an import of my Notion tasks, notes and money ledger.
- Jul 2026 · Money the way I wanted it: income, expenses and recurring payments come off the balance, with savings and categories.
- 25 Jul 2026 · daily review · Daily review and habits, and a run loop so my agents can pick up tasks. I have written more than 120 daily reviews since July.
- 24 Aug 2026 · My Google Calendar, with more than one account, on the Today page.
- 25 Sep 2026 · notion out · LifeOS replaces Notion for my life. My notes stay in Obsidian.
- Oct 2026 · A daily learning feed, my email inside LifeOS, and an MCP server so my agents can reach it from anywhere.
- 10 Nov 2026 · It had been called capture-app since the start. It gets its real name, LifeOS.
- 12 Nov 2026 · A desk screen on a phone: today's tasks, the time plan, reminders and breaks.
- 28 Nov 2026 · latest · This site's lines, milestones and projects now live in LifeOS too. I write them there, and the site builds from them.

![Daily Review page: Yesterday and Today switch, and the review questions: What did you do today, Three good things, What did you improve, What could be better tomorrow, Three gratitudes, How clear did today feel, Tomorrow's one priority, Name the day. Answers are covered.](04-daily-review.webp "Daily Review. The eight questions are the app's own; the answers are covered.")

### What it is today

- **Capture** One box for anything: task, expense or note. It sorts itself into the inbox.
- **Inbox** One card at a time: do now, activate, someday, waiting, drop or done.
- **Money** Income, expenses, savings and categories, month by month.
- **Review** A daily review with eight questions, and a habit tracker that ticks itself when I review.
- **Agents** A CLI and an MCP server, so my agents add tasks, read my day and work through a queue.

![Inbox: one capture card with Critical, Today and Tomorrow buttons and the six actions Do now, Activate, Someday, Waiting, Drop and Done. The capture's text and its labels are covered.](02-inbox.webp "Inbox, one card at a time. The card's text and labels are covered.")

![Money: Income and Expenses tiles and the category table. Every amount, category and total is covered.](03-money.webp "Money. Every amount, category and total is covered.")

![Phone: Today with the focus card, a grid of habits with one named Daily Review, and the bottom bar Today, Inbox, Compose, Money, More. Everything else is covered.](06-phone-today.webp "Today on the phone. Only the Daily Review habit is named.")

![Habit tracker: a week of ticks for six habits; only the Daily Review habit is named, the others are covered.](05-habits.webp "The habit tracker, one week. Only the Daily Review habit is named.")

### How I build it

I don't type the code. I say what I want, review the plan, and my agents build and test it.

Supabase for the data and the sign-in, React for the web app, a CLI my agents use, Telegram and email for reminders. Sign-ups are off: it is for one user.

### What I learned

A system I keep editing is a system I'm not using. In LifeOS the system stays still, and I just use it.
