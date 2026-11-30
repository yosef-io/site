---
title: "CLI | ..."
date: 2026-09-09 10:00:00 +0300
excerpt: "CLI ref."
tags: [terminal, cli]
read_time: "ctl + f"
---

CLI commands reference.

## Ref

bash.

## Scripts

### Generate a list of all URLs ending with `mkv|flac|mp4|srt`

**Language:** JavaScript

```javascript
const links = Array.from(document.querySelectorAll('a'))
  .map(link => link.href)
  .filter(href => href.match(/\.(mkv|flac|mp4|srt)(\?.*)?$/i))
  .join('\n');
const blob = new Blob([links], { type: 'text/plain' });
const a = document.createElement('a');
a.href = URL.createObjectURL(blob);
a.download = 'media_links.txt';
a.click();
```

### Make Video Play speed 5x

**Language:** JavaScript

```javascript
(function setSpeed(rate = 2) {
  // 1. Target direct videos + enforce speed if site attempts to reset it
  const hookVideo = (v) => {
    v.playbackRate = rate;
    v.onratechange = () => { if (v.playbackRate !== rate) v.playbackRate = rate; };
  };

  document.querySelectorAll('video').forEach(hookVideo);

  // 2. Target videos inside same-origin iframes
  document.querySelectorAll('iframe').forEach(frame => {
    try {
      frame.contentDocument.querySelectorAll('video').forEach(hookVideo);
    } catch (e) {} // Ignore cross-origin frames
  });

  // 3. Catch dynamically loaded videos
  new MutationObserver(mutations => {
    mutations.forEach(m => m.addedNodes.forEach(node => {
      if (node.tagName === 'VIDEO') hookVideo(node);
      if (node.querySelectorAll) node.querySelectorAll('video').forEach(hookVideo);
    }));
  }).observe(document.body, { childList: true, subtree: true });

  console.log(`Playback rate locked to ${rate}x`);
})(5);
```
