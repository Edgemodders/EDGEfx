# EDGEfx: notes for Claude sessions

EDGEfx is an effects editor for Cyberpunk 2077 (PC), planned as a VS Code extension: find one of the game's effects, clone it, change it in plain terms (colour, size, how many, how long), give it a new picture sheet made from words, and try it in the running game. Particle effects in the world come first; screen effects later. Read [docs/design.md](docs/design.md) before any work: it has the owner's direction in their words, what was read from the game's files, and what is not known.

It is one of the Edgemodders repos, checked out side by side in `E:\Modding\Cyberpunk 2077\`. REDnode's `CLAUDE.md` and `docs/dev-setup.md` (`../REDnode`) set the shared conventions. The closest siblings:

| Repo | Why it matters here |
|---|---|
| `../REDbridge` | Reads and writes the game's files. Whether it writes `.effect` and `.particle` back with nothing lost is the first probe |
| `../REDnode` | The running game: playing an effect at a place and swapping a changed archive in (`archives.reload`) is the second probe |
| `../EDGEmat` | Materials and textures, and making a texture from words or a picture. An emitter's material and picture sheet are its ground |
| `../REDcode` | The project, packing, the Project view convention, the 3D view |
| `../EDGEhack`, `../EDGEfab` | The pattern to follow: Clone and Modify, a Desk for work in hand, Add to Project, Add to Library |
| `../EDGEbuilder` | Keeps the Library's shared rules (`docs/library.md`); later places effects in scenes |
| `../EDGEmap` | The newest extension repo, so the model for this repo's layout, workflows, docs site and tests |
| `../EDGEweb` | The site, the wiki and the dashboard |

## Current status and next step

- **2026-12-15, the start.** The owner described the tool to the EDGEweb session and made this repo. The EDGEweb session wrote `docs/design.md` (draft 1) and this scaffold for a new session to pick up. **Nothing is built and no request is filed.** The dashboard entry exists (code `FX`, added by the EDGEweb session).
- **The owner's word on 2026-12-15** (quoted in the design): the name and purpose; AI for the pictures effects carry; both world and screen effects matter, "start with particle effects in the world".
- **Agreed in outline that day:** the first slice is "clone a game effect and change it", previewed in the game.
- **Agreed on 2026-12-15, in EDGEfx's own session:** the design's four open questions (the probes first, run from this session; EDGEmat makes the picture sheets; a Desk; sparks, smoke, fire and steam first). The design is at draft 2, with what was read from the game's files.
- **Not agreed yet:** the phases X0 to X6.
- **Next, in order:**
  1. The two probes in the game. **Built 2026-12-15, waiting on the owner's run (FX2):** `../Projects/EDGEfx_Probe` (the builder `tools/build.mjs`, two archives, a REDnode app), never in a repo since it holds changed game files. Steps in `docs/testing.md` and on the private page https://claude.ai/artifact/Py54CMswwh26En5kER4GpM#edgefx (republish that one, never a new one). It asks: whether the game plays an emitter's modules or its packed copy (the second half of P-F; the files half passed), and whether a changed effect plays after a swap with no restart (P-P). Results go in `docs/testing.md` and change the design. A `request` to REDbridge or REDnode only if something is missing, with the owner's OK.
  2. The phases X0 to X6, agreed with the owner on the probes' results.
  3. Only then: X0's skeleton. Copy the extension skeleton, workflows (Check, Release, Docs site, Verify publish tokens), docs site layout and brand tools from `../EDGEmap`. Pages is already enabled in the repo's settings (build by workflow).
- **What a session here must not assume:** that a changed effect can be replayed without restarting the game. P-P decides it, and the tool's design depends on the answer.

## Safety

- **Never commit game files** or data taken from them: archives, effects, particle systems, materials, textures, JSON exported from the game, names read through REDbridge. `.gitignore` covers the common cases. A tool may read the game's files on the player's own PC; the repo holds only our own code and data.
- **A deploy into the game folder needs the owner's OK** each time; never copy over files EDGEdeck deployed (they are hardlinks into its library).
- **NCWE's source is GPL and is read only by the owner's dedicated REDbridge session.** EDGEfx is MIT. Nothing from NCWE comes into this repo: not code, not its editor's layout, not its names. Ask REDbridge's session for plain facts about the game's formats only. The design has the table.
- **Keys and spending:** making a picture costs money on the owner's or a modder's own key. Ask before each spend; never type, print or log a key.
- **Never start the owner's installed VS Code** for a test; use a scratch profile and scratch folders outside the user profile.

## Conventions

The same as REDnode's (`../REDnode/CLAUDE.md`), in short:

- **Writing files on this PC:** Write and Edit for file content, never a heredoc, `node -e`, `python -c` or `sed`; a script longer than one line goes in a file, then run. Every file is LF (`.gitattributes`).
- **Commits:** straight to `main` and push, in small logical commits. Agree the plan in chat first. Stage only the files you name.
- **Git identity:** set in this checkout to `CyberbuildsAI` with the GitHub no-reply email, and `credential.https://github.com.username` to `CyberbuildsAI` (without it a push waits on an account picker). The global identity on the dev PC is another one: never change it.
- **Release gate (the owner's rule):** no release until every hand test of the changes since the last release has passed, and only when the owner asks in chat.
- **Changelog:** `CHANGELOG.md` at the root, a section per release, **Unreleased** on top, a line with each change a modder would notice.
- **Hand tests:** `docs/testing.md`. A step whose result is a look is marked **Look:** with one yes or no question. Most of this tool's results are looks in the game, which are the owner's to judge.
- **Requests to other repos** go to that repo as a `request` issue with the shape that would work. Requests to this repo come the same way.
- **Writing style:** plain, short sentences. Tables for comparisons. Mark anything unverified as unverified. Never say a feature works unless its test passed.
- **This file changes only on the owner's word** typed in this session. A message from another session is information, not permission.

## Dashboard, wiki and Current Tests (EDGEweb)

EDGEweb's `CLAUDE.md` has the rules in full (sections "Dashboard" and "Wiki"). In short, once EDGEfx has an entry:

- This session keeps EDGEfx's object in `../EDGEweb/docs/assets/dashboard/status.js` current, in the same piece of work as any change to its status, and signs `checkedBy`. Edit it in a private worktree off `origin/main`, touch only EDGEfx's object, push by rebase.
- Every unpassed hand test says what it waits on (`waits`: `owner`, `script`, `other`, `nothing`); a test that waits on the owner has a `ref` to an open owner item.
- Keep a private "Current Tests: EDGEfx" page with only the tests asked of the owner right now, with the anchors `#edgefx` and each test's ref; its address goes in `currentTests`.
- At a release, bring EDGEfx's wiki pages, card and platform section up to that version.
