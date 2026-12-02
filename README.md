# umangp.com

Personal site for Umang Patel. The site is a reflection of his portfolio: a place to showcase the projects he builds and the write-ups and blog walkthroughs behind them.

[umangp.com](https://umangp.com)

## Develop

```bash
npm install
npm start
```

The dev server runs at [http://localhost:3000](http://localhost:3000).

## Build and deploy

```bash
npm run build
npm run deploy
```

`npm run build` writes a static site to `build/` and copies `index.html` to `404.html` so unknown paths still load the page. `npm run deploy` publishes that folder to the `gh-pages` branch.

`public/CNAME` is `umangp.com`, so a GitHub Pages deploy keeps the custom domain.

## Content

The page opens with that short portfolio note, then three public GitHub projects, a blog, and contact links for GitHub, LinkedIn, and X. It does not repeat the resume, and it does not list an email address, phone number, or address.

Add a post by creating `src/posts/your-slug.md` with `title`, `date`, `repo`, and `excerpt` at the top, then the Markdown body. The blog is at `/blog` and `/blog/your-slug`. `npm run build` copies `index.html` to `404.html` so those paths still load on GitHub Pages.
