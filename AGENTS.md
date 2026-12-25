# react-ui

`CLAUDE.md` imports this file. Edit this one.

- `pnpm verify` is the gate CI runs. See Develop in the README for a host without WebKit.
- The design system owns the look. Read a component's section in `language/components.md` of `@filipgutica/design-system` before you build or change it. Match `@filipgutica/ui` in names and behaviour, and use React's prop pairs, such as `value` and `onValueChange`.
- Every selector in `src/styles` names an `fg-` class, and every rule is in `@layer components`. A test checks both.
- No component may write a `<style>` element. The browser tests run under `style-src 'self'`. Radix's modal `Dialog`, `Select`, and `ScrollArea`, and a modal `DropdownMenu`, break this.
- When props change, change `docs/API.md` and the matching example in `docs/src/examples`.
- `release.yml` is the file name npm trusts. Do not rename it.
