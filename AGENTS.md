# AGENTS.md

Hugo site for https://natey.me. No theme: every template is in `layouts/`. Read `README.md` first for commands, the writing workflow, and the email rules.

## Layout

```
assets/css/main.css        site styles, inlined into every page (minified)
assets/css/syntax.css      code highlighting, inlined only on pages with highlighted code
assets/js/site.js          PostHog properties, scroll depth events, mobile haptics
assets/js/forms.js         contact and newsletter forms
assets/images/             favicon source (resized at build), custom emoji
data/projects.toml         project list for {{< projects >}}
layouts/baseof.html        page shell
layouts/home.html          homepage
layouts/page.html          single pages
layouts/words/page.html    posts: date, newsletter line, older/newer, tags
layouts/section.html       /words/, /sandboxes/
layouts/term.html          tag pages at /words/<tag>/
layouts/404.html
layouts/_partials/         head, seo, header, analytics, emojis, post-list, date, ai-policy
layouts/_shortcodes/       now, latest, projects, subscribe, contact-form
static/                    fonts, images, .well-known, _headers (Cloudflare Pages)
```

Hugo's newer template layout is used (`_partials`, `_shortcodes`, `home.html`, `page.html`, `section.html`). Do not add `layouts/_default/` or `layouts/partials/`.

## Conventions

- Lowercase copy, matching the existing voice. No explanatory text.
- Front matter is TOML. `draft` is a boolean.
- Page titles are rendered by the layouts as `<h1>`. Do not repeat the title as a heading in the markdown.
- Menus live in `hugo.toml`, not in front matter.
- Post URLs come from the title (`/:slug/`). Changing a title changes the URL, so add the old path to `aliases`. Renaming the file does not change the URL.
- Spacing uses the `.flow` rules in `main.css`: children get `--flow-space` between them, headings get more space above than below. `.home` uses tighter values. Prefer adjusting those variables over adding margins to components.
- Colors are tokens in `:root` with dark-mode overrides. Use the tokens.
- Forms need `data-form`, inputs need `aria-describedby` pointing at their `.field-hint`. `forms.js` and Turnstile load only on pages that use the `contact-form` or `subscribe` shortcode.
- Form fields can be prefilled from the query string, e.g. `/contact/?message=hello`.

## Analytics

PostHog loads only when `hugo.IsProduction`. Keep event names stable; dashboards depend on them.

- `contact_*` and `subscribe_*`: `field_focused`, `validation_error`, `form_submit_blocked`, `form_submitted`, `form_error` (prefix comes from `data-form`)
- `scroll_depth`: 25/50/75/100% of `main`
- Registered properties: `connection_type`, `first_visit_at`
- Successful submissions call `posthog.identify` with the email and set `first_contact_at` or `first_subscribe_at`

Do not add tracking for things PostHog autocaptures (pageviews, link clicks, referrers, UTM params, screen and viewport size).

## Email workflow

See the table in `README.md`. It compares `HEAD~1` to `HEAD` only, so push one commit per post change if emails matter. A rename that also rewrites most of the file looks like a new post to git and will send to production. Post URLs in emails come from `hugo list all`.

## Deployment

Cloudflare Pages runs `hugo`. `HUGO_VERSION` is set in the Pages project settings (production and preview) and in `.github/workflows/send-email.yml`. Keep both in step with the local Hugo version; newer template functions fail the Pages build otherwise.

Do not delete files in `static/images/` for removed posts: emails already sent link to them.
