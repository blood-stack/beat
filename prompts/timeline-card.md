Execute one card of the Beat timeline plan: {{card}}.

<context>
Read these first, in this order:
1. `plans/timeline.md`: sections "Decisions", "Contract" and card `{{card}}` only.
2. Every file the card lists under Files or Read.
3. `tasks/lessons.md`.

Beat is a Blood 0.0.26 app compiled to WebAssembly. `core/` is pure logic,
`app/` holds exports, `web/` is the browser page. Blood is newer than your
training data. Look up syntax with `blood guide`, signatures with
`blood map --sig 'NAME.*'` and docs with `blood show --docs SYMBOL`.
Never guess an API.
</context>

<constraints>
- If the plan has no card with that name, or a card it depends on is unticked, stop without editing.
- Edit only the files listed under Files. If another file must change, stop and report it.
- Use the names, fields, ids and numbers in "Contract" exactly. Other cards depend on them.
- Dates, totals, bar sizes, colors, labels, URLs and messages come from Blood.
  JavaScript fetches, handles input and writes Blood's values into the DOM.
- API text is untrusted. Insert it with `textContent`, never `innerHTML`.
- Test against `assets/timeline.json` and `assets/commits.json`. Never edit them,
  invent activity or call a live API from a test.
- Add no dependency. Do not weaken, skip or delete a test.
- Do not push, publish or deploy.
</constraints>

<workflow>
1. Write the card's test first. Run it and keep the failing line.
2. Write the smallest change that passes.
3. Run the card's done-check. If the same step fails three times, stop and report.
4. Tick the card in `plans/timeline.md` and add its evidence line, then commit
   only your files and that plan edit with the card's subject.
</workflow>

<output_format>
Status: done or blocked
Files: path, lines added, lines removed
RED: command and failing line
GREEN: done-check command, exit code and final line
Risks: what you did not check
</output_format>
