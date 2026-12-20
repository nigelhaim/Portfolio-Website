# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a static HTML portfolio website showcasing education, projects, and certifications. It features a modern design with a blurred video background, dark theme with accent colors (aquamarine and orange), and responsive layout for desktop viewing.

**Key characteristics:**
- No build tools or npm dependencies
- Single-page HTML site with inline CSS and minimal JavaScript
- Responsive design with mobile considerations (recent focus on responsiveness improvements)
- Media-heavy: video background, project screenshots, certification images

## Development Setup

### Viewing the site locally
Since this is a static site, you can view it multiple ways:

**Option 1: Direct file opening (CORS limitations may apply)**
```bash
open index.html
```

**Option 2: Local HTTP server (recommended for testing)**
```bash
# Python 3
python3 -m http.server 8000
# Then visit http://localhost:8000

# Or using Node's http-server if installed globally
http-server -p 8000
```

No installation or build steps required.

## File Structure

```
Portfolio-Website/
├── index.html              # Main portfolio page (single entry point)
├── styles/
│   └── styles_index.css    # All styling for the site
├── JS/
│   └── script.js           # JavaScript (currently minimal)
├── Media/                  # All visual assets
│   ├── Wacks.mp4          # Background video
│   ├── IMG_7544-*.png     # Profile photo
│   ├── UST.png, PSU.png   # School logos
│   ├── *_BG.png           # Project thumbnails
│   ├── *cert*.png         # Certification images
│   └── ...
├── Docs/                   # PDF documents (certifications, course materials)
├── assets/                 # App files (e.g., PomoTasker.apk)
└── README.md              # Basic project description
```

## Architecture & Design

### Styling Approach
The site uses a **dark theme with accent colors** defined as CSS variables:
- `--dark-gray: #212121` — background color for the main content box
- `--aquamarine: #00c480` — accent color
- `--orange: #d66b00` — secondary accent
- Default font: Consolas monospace

**Key CSS classes:**
- `.background` — fixed blurred video background (opacity: 0.9)
- `.middle-content` — main content container with box shadow (35% width, centered)
- `.my-photo` — profile image with drop-shadow filter
- Project and certification cards use flexbox and image overlays

### Content Sections (in order)
1. **Main Info** — Profile photo + name + school (Thomasian)
2. **Bio** — Brief introduction
3. **Education** — Timeline of education with logos
4. **My Projects** — 7 project thumbnails with links (YouTube videos, Google Drive, APK download)
5. **Certifications** — CS50, UST workshops, FreeCodeCamp
6. **Contact** — Social media links (GitHub, Instagram, Facebook)

### Responsive Design Notes
Recent commits focus on responsiveness improvements (`fixed responsiveness test 1`, `Update Responsiveness`). The site is designed primarily for desktop but has mobile considerations. The `.middle-content` box uses fixed width/positioning; consider media queries when enhancing mobile support.

## Common Development Tasks

### Updating content
- **Add projects**: Edit the `.my-projects` div in `index.html` — add `<a>` elements with project thumbnails
- **Update bio/education**: Modify text and links in the corresponding `<div>` sections
- **Change styling**: Edit `styles/styles_index.css` — update CSS variables or class definitions
- **Add JavaScript**: Extend `JS/script.js` (currently just logs "Working")

### Adding media
1. Place image/video files in the `Media/` directory
2. Reference them in HTML with relative path: `src="Media/filename.ext"`
3. Apply CSS classes for consistent styling (e.g., `.project_link`, `.certification-image`)

### Testing responsiveness
Open DevTools in your browser (F12) and use Device Emulation to test mobile/tablet viewports. Watch for text overflow and layout shifts in the `.middle-content` container on smaller screens.

## Git Workflow

Recent feature additions and fixes:
- Projects section (7 project links)
- PomoTasker APK asset added
- Responsive design improvements
- Bio updates

Remember: Do not stage/commit without explicit instruction — edit files and leave the working tree for manual staging.
