# create-celestialdocs

Adds a [CelestialDocs](https://www.npmjs.com/package/celestialdocs) website to your project, or starts a new project.

```sh
npm create celestialdocs@next
```

The command asks for the folder of your project and for a mode, and offers to install the dependencies:

- **Package:** your content and one config file, in `docs`. The website stays in the `celestialdocs` package, which you update like any other.
- **Source:** the same, with the full source code of the website. You change and maintain it yourself.

To skip the questions, give the answers:

```sh
npm create celestialdocs@next my-project -- --mode package --install
```

You need Node.js 22.23.4 or newer.
