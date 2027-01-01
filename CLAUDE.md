# Working on the Malaria Museum site

- **Posts:** one file each in `src/content/posts/`, named `YYYY-MM-DD-slug`. Use `.md` for new posts; the older ones are `.html` copied from WordPress.
- **Pages:** `src/content/pages/`.
- **Images and files:** `public/wp-content/uploads/YYYY/MM/`. Link to them as `/wp-content/uploads/...`.
- **Look:** `public/theme/site.css`. What comes first on the home, collection and stories pages: `src/data/home.js`.
- **Photos:** link to the original. The build makes the smaller copies, and a click enlarges any photo. Three or more photos in a row become a grid.
- **Layout:** `src/layouts/` and `src/components/`. Menu and site name: `src/lib/site.js`. Category and country names: `src/data/taxonomy.json`.

## Adding a post

    ---
    title: A new exhibit
    date: '2027-01-15T10:00:00'
    slug: a-new-exhibit
    section: news
    categories:
    - News
    description: One sentence for search results and sharing.
    ---
    Text in Markdown.

`section` is where it appears. Collection: `posters`, `objects`, `papers`, `film`. Stories: `articles`, `field`, `news` (only `news` shows its month). Optional: `note` (a few words under the title), `summary` (the line on a story's card), `fit: contain` (don't crop its card photo).

Its address is `/blog/2027/01/15/a-new-exhibit/`.

## Rules

- Never change the date or slug of a published post: that changes its address.
- Write addresses from the site root (`/about/`).
- Before pushing: `npm run build && npm run check`.
- The site is served at https://malariamuseum.com (GitHub Pages; the domain is set in the repository's Pages settings). To publish a copy in a sub-folder, set `BASE_PATH=/folder` when building.
- This repository is public. Keep passwords and private information out of it.
