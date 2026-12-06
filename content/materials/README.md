# Course materials (LMS content)

Drop your PPT, PPTX, and PDF files into a course folder here. They are picked up
automatically — no code or JSON edits needed per file.

## How it works

```
content/materials/
  courses.json          <- optional metadata for each course (title, description, image, order)
  dotnet/               <- one folder per course (folder name = course slug)
    01-intro.pdf
    02-csharp-basics.pptx
    ...
```

- The **folder name** is the course slug (e.g. `dotnet` -> /learn/dotnet).
- Any `.pdf`, `.ppt`, or `.pptx` file inside a course folder becomes a lesson.
- The lesson **title** is derived from the file name: a leading number like
  `01-` or `1.` is treated as the lesson order, dashes/underscores become
  spaces, and the extension is dropped. Example: `02-csharp-basics.pptx`
  shows as "C# Basics" and sorts second.
- To control a course's title/description/cover image or its order on the
  `/learn` page, add an entry to `courses.json`. A folder with no entry still
  shows up (its slug is used as the title).

## Adding a new course

1. Create a folder: `content/materials/<your-slug>/`
2. Drop PDFs / PPTXs inside.
3. (Optional) Add a `courses.json` entry for a nicer title/description/image.

That's it — the course appears at `/learn/<your-slug>`.

## Viewing

- **PDFs** render inline in the browser.
- **PPT/PPTX** render through Microsoft's Office Online viewer, which requires
  the file to be reachable at a public URL. In local dev it falls back to a
  download link. Set `NEXT_PUBLIC_SITE_URL` to your deployed domain for the
  embedded PPT viewer to work in production.
