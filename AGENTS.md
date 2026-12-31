# react-ui

`CLAUDE.md` imports this file. Edit this one.

- `pnpm verify` is the gate CI runs. See Develop in the README for a host without WebKit.
- The design system owns the look. Read a component's section in `language/components.md` of `@filipgutica/design-system` before you build or change it. Use React's prop pairs, such as `value` and `onValueChange`.
- Every selector in `src/styles`, `src/charts/charts.css`, and `src/site/*.css` names an `fg-` class, and every rule is in `@layer components`. Only the element defaults of `fg-site-docs` are in `@layer base`. A test checks the class and that each rule has a layer.
- Project sites render on a server. A control that needs JavaScript waits for `useHydrated`, and a server writes no `style` attribute for the parts in `src/site`.
- The page classes in `src/site/page.css` are documented in `pageClasses` in `docs/src/component-docs.ts` and in `docs/API.md`. `docs/project-site.html` uses them on a server-rendered page, which the browser tests open.
- `src/site/projects.json` is the list that every project site's menu loads. The docs publish it. Keep its shape.
- No component may write a `<style>` element. The browser tests run under `style-src 'self'`. Base UI's `Select`, `ScrollArea`, and `PasswordField` break this. No component may write a script either, as its `Slider` does with `thumbAlignment="edge"`.
- Build behaviour on Base UI, one part at a time, such as `@base-ui/react/tabs`. An app needs no Tailwind, so the package ships none.
- Only `src/charts` imports D3, and only the modules that do maths: `d3-scale` and `d3-shape`. React draws. A new chart with axes adds its marks to `ChartPlot`, which owns the scales, axes, pointer, and keys. `pnpm consumer:smoke` checks that an app with only `Table` ships neither D3 nor TanStack Table.
- `components.json` sets the shadcn CLI to its Base UI style. Run `pnpm dlx shadcn@latest add <name> --dry-run --view` to read a component, then port its structure to `src/components` with `fg-` classes. Without `--dry-run` it writes to `shadcn/`, which Git ignores, and adds Tailwind helpers to `dependencies`. Remove those. A test checks the list.
- When props change, change `docs/API.md` and the component's entry in `docs/src/component-docs.ts`. A new component also needs `docs/src/demos/<slug>.tsx`. A test compares the entries with the types, and compiles the code that each sandbox prints.
- The docs draw every control with the library. ESLint rejects a raw `button`, `input`, `table`, and the like in `docs/src`. When nothing fits, add the component to the library first.
- `docs/src/examples` holds the longer examples. The browser tests open them by file name.
- Every project site shares the storage keys `tool-site-theme` and `tool-site-shortcuts`. Do not rename them or change their values.
- `release.yml` is the file name npm trusts. Do not rename it.
