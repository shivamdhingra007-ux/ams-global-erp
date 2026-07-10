# Demos

Two standalone HTML files. No build, no database, no network. Open in a browser.

- `hrms.html` — all sixteen screens, six entities, 39 seeded employees, role
  switching, live audit log.
- `ctc-engine.html` — the salary engine alone, side by side with the numbers
  from `CTC_Calculator_PF.xlsx`.

The salary maths in both is the production code from `src/lib/payroll/`,
ported to plain JS. Everything else is mock data.

**These demos hide nav items by role. That is not access control.** The real
app enforces permissions in `requireEntityAccess()` at the query layer. Do not
show a stakeholder the demo's role switcher as evidence that RBAC works.

To host: drag either file onto Netlify Drop, or commit to a repo and enable
GitHub Pages. Both give you a shareable URL in about two minutes.
