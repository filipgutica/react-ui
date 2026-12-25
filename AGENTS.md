# react-ui

`CLAUDE.md` imports this file. Edit this one.

- `pnpm verify` is the gate CI runs. See Develop in the README for a host without WebKit.
- The design system owns the look. Read a component's section in `language/components.md` of `@filipgutica/design-system` before you build or change it. Match `@filipgutica/ui` in names and behaviour, and use React's prop pairs, such as `value` and `onValueChange`.
- Every selector in `src/styles` and `src/site/site.css` names an `fg-` class, and every rule is in `@layer components`. A test checks both.
- No component may write a `<style>` element. The browser tests run under `style-src 'self'`. Radix's modal `Dialog`, `Select`, and `ScrollArea`, and a modal `DropdownMenu`, break this.
- When props change, change `docs/API.md` and the component's entry in `docs/src/component-docs.ts`. A new component also needs `docs/src/demos/<slug>.tsx`. A test compares the entries with the types, and compiles the code that each sandbox prints.
- The docs draw every control with the library. ESLint rejects a raw `button`, `input`, `table`, and the like in `docs/src`. When nothing fits, add the component to the library first.
- `docs/src/examples` holds the longer examples. The browser tests open them by file name.
- Every project site shares the storage keys `tool-site-theme` and `tool-site-shortcuts`. Do not rename them or change their values.
- `release.yml` is the file name npm trusts. Do not rename it.
