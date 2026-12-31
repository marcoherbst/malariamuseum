# Working on the Malaria Museum site

- **Posts:** one file each in `src/content/posts/`, named `YYYY-MM-DD-slug`. Use `.md` for new posts; the older ones are `.html` copied from WordPress.
- **Pages:** `src/content/pages/`.
- **Images and files:** `public/wp-content/uploads/YYYY/MM/`. Link to them as `/wp-content/uploads/...`.
- **Look:** `public/theme/site.css` (our settings and additions). `fruitful.css` is the original theme; leave it alone.
- **Layout:** `src/layouts/` and `src/components/`. Menu and site name: `src/lib/site.js`. Category and country names: `src/data/taxonomy.json`.

## Adding a post

    ---
    title: A new exhibit
    date: '2027-01-15T10:00:00'
    slug: a-new-exhibit
    categories:
    - News
    description: One sentence for search results and sharing.
    ---
    Text in Markdown.

Its address is `/blog/2027/01/15/a-new-exhibit/`.

## Rules

- Never change the date or slug of a published post: that changes its address.
- Write addresses from the site root (`/about/`).
- Before pushing: `npm run build && npm run check`.
- The site is served at https://malariamuseum.com (GitHub Pages; the domain is set in the repository's Pages settings). To publish a copy in a sub-folder, set `BASE_PATH=/folder` when building.
- This repository is public. Keep passwords and private information out of it.
