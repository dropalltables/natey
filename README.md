# [natey.me](https://natey.me)

Personal site and blog, built with [Hugo](https://gohugo.io/). Newsletter and contact forms go through [resender](https://github.com/dropalltables/resender).

## Development

```bash
brew install hugo
hugo server -D        # http://localhost:1313, drafts included
hugo                  # production build into public/
```

Analytics only load in production builds.

## Writing

```bash
hugo new content words/post-name.md   # new post, starts as a draft
./datedooter.sh post-name             # set the post's date to now
```

Set `draft = false` and push to `main` to publish. A post's URL comes from its title, so changing the title moves the post; add the old path to `aliases` when that happens.

Homepage pieces are shortcodes used in `content/_index.md`: `{{< now >}}`, `{{< latest >}}`, `{{< projects >}}` (from `data/projects.toml`), and `{{< subscribe >}}`. Custom emoji: `:wave.gif:` renders `assets/images/emojis/wave.gif`.

## Email

`.github/workflows/send-email.yml` runs on pushes to `main` that touch `content/words/`:

| Change | Sent to |
|---|---|
| New post, `draft = false` | Production segment |
| New or updated draft | Test segment, subject prefixed `[DRAFT]` |
| Draft switched to `draft = false` | Production segment |
| Edit to a published post | Nothing, unless the commit message contains `[[REPUBLISH file.md]]` |

Renames and deletions send nothing. Secrets: `RESEND_API_KEY`, `RESEND_SEGMENT_ID`, `RESEND_TEST_SEGMENT_ID`.

## Deployment

Cloudflare Pages builds with `hugo` into `public/`. The Hugo version is pinned by the `HUGO_VERSION` environment variable in the Pages project and in the email workflow; update both when upgrading Hugo locally.

## License

[AGPL-3.0](LICENSE). Copyright © 2026, natey hecht.
