---
title: "Laureum: where it all started"
date: 2026-11-29
project: PR202602-laureum
summary: "Why Laureum exists: a love letter to the strategy games of my past,
  with a modern 3D look on top of an open-source engine."
tags:
  - laureum
  - idea
  - godot
cover: /static/diary/laureum-first-ideas.jpg
draft: false
---
Laureum began as a way of revisiting a genre with more than thirty years of history: the depth of Freeciv as a simulation engine, with a visual side brought up to date thanks to Godot.

Over the years the genre has kept piling up layer after layer of mechanics and endless options. My proposal is to take a step back, towards the essentials. Going back to that pure base is almost a statement of intent: the simplicity of sitting down for a straightforward game, with no frills, matters too, and there is a beauty of its own in that clarity.

## Why

Somewhere along the way I realised this game was turning into something much more personal: a love letter to strategy games, and to a time in my past when the world was an unknown place out there, waiting to be explored, studied and conquered. A time when hours didn't weigh and every game felt endless.

Little by little it became clear that what really mattered wasn't piling up systems, or the satisfaction of winning at all costs, but evoking those feelings again. In the end, what always counted was the journey.

## Not starting from zero

Building the rules of a 4X game from scratch is a huge job, and a very good one already exists. [Freeciv](https://www.freeciv.org/) is an open-source strategy game whose server handles the whole rules side: turns, combat, research, diplomacy, even the AI players. What it lacks, for my taste, is a modern face.

So the plan is to keep the proven server and its rules, and write **a new 3D client with Godot** that talks to it. That way I can spend my time on what the player sees and feels, and not on re-inventing the rules.

![A walled city in Laureum, seen up close](/static/projects/PR202602-3.jpg)

*The client as it looks today.*

:::note The first day
The first day went into proving the idea could work. By the end of it the prototype could:

- connect to the Freeciv server and show the game in 3D,
- move units, fight and take turns,
- open a city screen with production, buying and a build queue,
- research technologies and change government,
- hide what you haven't explored yet, and end the game with a winner.

Nothing pretty yet, but all the loop was there: you could play a game from start to finish.
:::

## What I want it to be

A few ideas I'm holding on to from the start:

- **A map that is a joy to look at.** An isometric 3D world that zooms out into a globe with day and night, and cities that visibly grow as their population does.
- **Everything made in code.** Terrain, water, clouds and models are generated procedurally, so the game stays light and I don't depend on downloaded assets.
- **A simple, readable style.** Flat-faced volumes you can read from far away, instead of chasing realism.
- **Advisors with personality.** Animated characters who talk to you along the way.
- **A game about the journey.** No gimmicks: what matters isn't winning at all costs.

![The Laureum world seen as a globe](/static/projects/PR202602-8.jpg)

*The globe view today.*

More soon, there is already a lot to tell about how the map and the cities came together.
