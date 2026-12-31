# celestialdocs

A landing page and documentation website, set up from one config file. Built on [Astro](https://astro.build).

This is an early version of CelestialDocs v3, and it can still change. The website still describes v2. Until v3 is released, read its [documentation on GitHub](https://github.com/HYP3R00T/CelestialDocs/tree/dev/docs/content).

## Get started

Run this in the folder of your project, or in an empty one:

```sh
npm create celestialdocs@next
```

It adds a `docs` folder with your content and `celestialdocs.config.ts`, and these scripts:

| Script         | Result                                     |
| -------------- | ------------------------------------------ |
| `docs:dev`     | Starts a server that updates as you edit   |
| `docs:build`   | Writes the finished website to `docs/dist` |
| `docs:preview` | Serves the finished website                |

You need Node.js 22.23.4 or newer.

## Update

```sh
npm install --save-dev celestialdocs@next
```

Keep the `@next`, because `latest` is a template from 2024. pnpm skips versions that are less than 24 hours old. To get one at once, write its number, such as `celestialdocs@0.1.1`.

## License

MIT. The package also contains work by others, with their licenses beside the files:

- [Geist Pixel](https://github.com/vercel/geist-font) by Vercel, under the SIL Open Font License 1.1
- Icons from [Fluent UI System Icons](https://github.com/microsoft/fluentui-system-icons) by Microsoft, under MIT
- Colors from Catppuccin, Dracula, Everforest, Gruvbox, Nord and Tokyo Night, under MIT

CelestialDocs is an independent project. It is not made or endorsed by the Astro team.
