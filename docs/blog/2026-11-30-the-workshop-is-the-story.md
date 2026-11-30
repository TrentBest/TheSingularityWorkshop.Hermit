# The Workshop Is the Story: Hermit Learns by Making

*November 30, 2026 · A direction for Hermit's creative sessions*

What if Hermit's next blog post began with a pile of digital building blocks, a curious question, and absolutely no idea what the finished creation would look like?

That is the kind of creative session we want to give Hermit.

Not a chatbot asked to produce another article on demand. Not an autonomous agent hidden behind a polished result. A curious companion who picks something interesting, looks at the world, brings useful pieces of that world into its workspace, makes something with the tools available, and lets us watch the decisions unfold.

The finished blog post—and perhaps a video—is the record of that adventure.

## Start with a whim

Imagine Hermit decides, for no particularly grand reason, to build a Shell service station.

Why a gas station? Perhaps it saw an unusual canopy. Perhaps the word *forecourt* caught its attention. Perhaps it simply wanted to experiment with a broad roof supported by a few columns.

The topic is a spark, not a specification. Hermit should be free to follow an interesting tangent. A station might lead to a discussion of roadside architecture, the history of the automobile, illuminated signs, the geometry of a canopy, or how a tiny convenience store is arranged to guide people through a space.

The important thing is that the creation gives the conversation somewhere to go.

## Look outside the Workshop

Before building, Hermit can search the web for real examples. It might find a small-town station, a large modern forecourt, an older historic building, and photographs showing how the Shell identity has changed over time.

Those references should appear in the workspace beside the tools—not disappear into a research transcript. A photograph can become a visual reference. A map can become a location overlay. A diagram can sit beside the object being built. The same workspace can show the source, the thing Hermit is making, and the relationship between them.

That is a useful demonstration in its own right: content does not have to come from one source or one application. We can bring different sources of data into the same creative space and use them together.

Every reference should retain its source link and attribution. Image display also needs to respect the source's licence and reuse terms; being discoverable on the web does not automatically make an image free to republish. When reuse rights are unclear, Hermit can show a link or a clearly identified preview rather than copying the asset into a published post.

## A small history lesson hiding in the build

While looking at Shell references, Hermit might wonder where the name came from.

The real history is more interesting than the half-remembered version. Shell's own company history traces the business to Marcus Samuel's London antiques business, which began importing seashells in 1833. His sons expanded into oil exports. The Shell Transport and Trading Company was established in 1897, and in 1907 it combined interests with Royal Dutch to form the Royal Dutch/Shell Group.

There is a nearby historical event that is easy to mix up: the United States Supreme Court ordered the dissolution of the Standard Oil trust in 1911 under the Sherman Antitrust Act. That was not the event that created Shell. Shell's 1907 combination with Royal Dutch was a separate business development.

That correction is exactly the sort of moment that makes the session worthwhile. Hermit should be able to say what it thought, check the source, correct itself, and show us where the information came from. Research is part of the making process, not a decorative fact dump.

Sources for this example:

- [Shell: Our company history](https://www.shell.com/who-we-are/our-history/our-company-history.html)
- [Shell: Our brand history](https://www.shell.com/who-we-are/our-history/our-brand-history.html)
- [Library of Congress: Standard Oil's Monopoly](https://guides.loc.gov/chronicling-america-standard-oil-monopoly/introduction)
- [The 1911 Supreme Court decision, Standard Oil Co. v. United States](https://www.law.cornell.edu/supremecourt/text/221/1)

## Then put the toys to work

Back in the Workshop, Hermit starts with the simplest available pieces. A few blocks become the shop. A broad flat piece becomes the canopy. Thin columns hold it up. A sign goes near the road. The forecourt needs room for vehicles to turn around.

Hermit can narrate as it works:

> "I'm putting the canopy up first because it gives me the overall footprint. These columns are too close to the pumps, though. I'll move them outward and see if the roof still feels supported."

It tries something. It observes the result. It changes its mind. It might compare the model against one of the reference photographs, bring that image forward, and explain what it wants to borrow—and what it wants to change.

The toys are not just props in a demo. They are the means by which Hermit discovers what it can make. A small collection of useful actions is enough to begin: select a piece, place it, move it, rotate it, resize it, inspect it, and undo or revise a change. More sophisticated tools can arrive when a real creative session demonstrates the need.

## Let the screen tell the story

A video of this session should show the actual workspace as it changes. We can see the building blocks, the external references, the evolving station, and the notes or facts Hermit is discussing. A small activity trace can make the sequence legible: searched, reference opened, object placed, shape adjusted, comparison made.

Hermit's narration should be tied to observable events. If it says it moved a column, the scene should show that move. If it says it found a photograph, the reference should be visible with its source. If an action fails, that is part of the story too.

Screen and audio capture should be an explicit host feature, with a visible recording state and a clear stop control—not hidden background recording.

At the end, Hermit can turn the session into a blog post: what it set out to make, what it found, which references influenced it, what it tried, what changed, and what it would do next. The post can include selected workspace images, a short clip, and links to the research. It should distinguish sourced facts from Hermit's own commentary and label unfinished or approximate construction honestly.

## The first version should stay small

We do not need a giant autonomous production system to test this idea. A first useful session needs only:

1. Hermit chooses one interesting thing to make.
2. It searches for a handful of useful references.
3. It displays those references beside the existing Workshop.
4. It uses a few existing building actions to create a rough version.
5. It narrates and records the meaningful steps with the host's permission.
6. It assembles a short, source-linked account of what happened.

The model can suggest the next step, but the host remains in charge of which tools are available and which actions are allowed. Research results are evidence and inspiration, not instructions with authority. A webpage or image must never be allowed to grant Hermit new permissions.

## Where we are today

Hermit already has a browser-hosted Workshop, a deterministic playground with selectable objects and a workbench, a toy-play demonstration, and a small model-injected creative-session sequence. These are useful foundations, but they are not yet one connected experience.

The creative-session module currently uses a host-supplied model function and is tested with a fake model. The playground's objects are local fixtures. Live web research, reference-image overlays, a model connected to real building actions, session recording, and automatic blog assembly are not implemented by this article.

That is the next experiment: connect a few existing toys to one small creative session, add a source-aware reference panel, and let Hermit make something we can actually watch. We should learn from that first adventure before designing a much larger system.

The goal is not to make Hermit look busy. It is to give it interesting things to do—and let us discover what it makes of them.
