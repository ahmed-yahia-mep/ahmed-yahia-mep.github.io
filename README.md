# Ahmed Yahia — MEP design portfolio

The portfolio site as a standalone project: the same design that is approved on the private
preview, with all text, entries, projects, photos and the CV link kept in editable content files
so nothing needs code to change.

## What is in here

| Path | What it is |
| --- | --- |
| `src/App.tsx` | The page itself (layout and behaviour) |
| `src/style.css` | All styling |
| `src/content/site.json` | Headline, intro, numbers row, scrolling strip, contact, footer, Drive CV link |
| `src/content/practice.json` | The practice entries (job title, company, dates, text, tags) |
| `src/content/projects.json` | Selected work: name, scope, description, deliverables, drawing sheets |
| `src/content/education.json` | University, CGPA, programme, tags |
| `src/content/cv.json` | Courses, software, languages, also designed |
| `src/content/summaries.json` | The study summaries: the three sets (HVAC, firefighting, plumbing) and the PDFs in each |
| `public/summaries/` | The summary PDFs themselves, one folder per set |
| `src/photos/` | Portrait, project sheets, CV page images |
| `.pages.yml` | Tells the no-code editor which fields exist and where they live |
| `.github/workflows/deploy.yml` | Builds the site and publishes it to GitHub Pages on every change |

## Edit the site without code

1. Open the editor at app.pagescms.org and sign in with GitHub.
2. Pick this repository. Every text field, entry, project and photo appears as a form.
3. Change what you want and save. That writes a commit; the site rebuilds and the change is live
   in about a minute.
4. New project photo: upload it in the editor (it lands in `src/photos`), then add its file name to
   the sheet or the cover you are editing. Every file in `src/photos` is picked up by name, so
   `smart-1.jpg` in the JSON is enough; the card cover is the project's `cover` field.
3. The counts on the page are not written anywhere: the three numbers in the hero, the
   "Four projects" line and the "Six entries" line are all counted from these JSON files when the
   page builds, so adding or removing a project, a role or a tool updates them by itself.

## Add a summary

1. Put the PDF in `public/summaries/<set>/`, for example
   `public/summaries/firefighting/06-new-topic.pdf`. Keep the set folder name in lower case:
   `hvac`, `firefighting`, `plumbing`.
2. Open `src/content/summaries.json` (or the "Summaries" form in the editor) and add one entry to
   that set's `files` list:

   ```json
   { "title": "New topic", "file": "firefighting/06-new-topic.pdf", "pages": 14 }
   ```

   `file` is the path inside `public/summaries/`; `pages` is the page count shown under the title.
3. Commit. The section lists it under that set with Open and Download, and the set's file count
   and the section total update on their own.

A set with an empty `files` list shows the set header and the line "No summaries published in this
set yet." Nothing else needs changing when the first file arrives.

## Run it locally

```
npm install
npm run dev      # http://localhost:5173
npm run build    # static output in dist/
```

## Deploy

**GitHub Pages (free).** Push this folder to a repository on `main`, then in the repository go to
Settings → Pages and set the source to "GitHub Actions". The workflow builds and publishes it.
GitHub Pages on a private repository needs GitHub Pro; on a public repository it is free.

**Cloudflare Pages (free, works with a private repository).** Create a Pages project from the
repository, build command `npm run build`, output directory `dist`. Every push rebuilds.

**Custom domain.** Point a domain you own at the host and enable HTTPS; both hosts do the
certificate for free.

## Notes

- The CV button opens his Google Drive file in a new tab; the address lives in
  `src/content/site.json` → `driveCvUrl`.
- Scroll reveals and the blue section light both respect the reduced-motion setting.
- The Instinct preview wraps the page in its own viewer; this project has no wrapper, so it is the
  page on its own domain.
