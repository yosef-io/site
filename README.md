# Yosef.io

Minimal Jekyll personal site & Markdown blog.

## Structure

```
.
├── posts/                 # Blog posts (one folder per post + its images)
│   └── cli/
│       └── index.md
├── _layouts/
│   ├── default.html       # Site shell (sidebar, modals, command palette)
│   └── post.html          # Blog post layout
├── _includes/
│   └── watermelon.html    # Reusable SVG icon
├── assets/
│   ├── app.js             # Theme, shortcuts, color mixer, ⌘K search
│   ├── style.css          # Styles
│   └── images/            # Favicons & brand icons
├── index.html             # Home, About, and Writing views
├── 404.html               # Not found page
└── _config.yml            # Jekyll config
```

## Writing a New Blog Post

1. Create a folder under `posts/` with an `index.md` and drop any images right next to it:

```
posts/
  my-new-post/
    index.md
    cover.png
    diagram.png
```

*(If a post has no images, you can also just create a single file: `posts/quick-note.md`.)*

2. Add minimal YAML front matter and write standard Markdown:

```markdown
---
title: "My New Post"
date: 2026-12-01
tags: [systems, notes]
# Optional:
# excerpt: "Short summary shown in the post list."
# image: cover.png
# read_time: "3 min read"
# draft: true
---

Your content here. Reference images in the same folder directly:

![Architecture diagram](diagram.png)
```

- `layout: post` is applied automatically.
- `read_time` and `excerpt` are auto-generated if omitted.
- Set `draft: true` to hide a post from the listing while working on it.
- Relative image paths work both in your local Markdown preview and on the live site (`/posts/my-new-post/`).

## Local Preview

```bash
bundle exec jekyll serve
```

Open `http://localhost:4000/#writing`.
