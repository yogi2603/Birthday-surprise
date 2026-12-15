# A Little Piece of Us — birthday website

A responsive, single-page birthday surprise inspired by the supplied reference video: a dark canvas, a tree that grows, and a bright heart-shaped flower canopy. It also includes editable memory cards and a birthday note.

## 1. Personalize it first

Open `index.html` in a code editor.

- Change the three `[ ... ]` memory prompts into real, specific memories. If you would rather keep it general, replace them with short birthday wishes.
- Edit the birthday note inside the `.letter` paragraph.
- Change the title in the `<title>` tag and the large heading if you want.
- You can change the closing line in the footer.

Keep details you are comfortable sharing. The site does not collect or send any information.

## 2. Preview on your computer

The site uses plain HTML, CSS and JavaScript; there is no build step or package installation.

1. Extract the project ZIP.
2. Open the `a_little_piece_of_us` folder.
3. Double-click `index.html` to preview it in your browser.

For the closest match to GitHub Pages, you can also use VS Code's Live Server extension, but it is optional.

## 3. Publish with GitHub Pages

1. Sign in to GitHub and create a **new public repository**. A name such as `birthday-surprise` works.
2. On the new repository page, choose **Add file → Upload files**.
3. Upload the contents of this folder (`index.html`, `style.css`, `script.js`, and `README.md`). Make sure `index.html` is at the repository's top level, not inside another nested folder.
4. Commit the files to the `main` branch.
5. Open **Settings → Pages** in the repository.
6. Under **Build and deployment**, choose **Deploy from a branch**.
7. Select branch **main** and folder **/(root)**, then click **Save**.
8. Wait a minute or two. Refresh **Settings → Pages**; GitHub will show the published website address, usually `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

If you edit the site later, upload/commit the changed files to `main`; Pages republishes automatically.

## Notes

- No API keys, backend, database, or dependencies are required.
- The flower tree is drawn in the browser with Canvas and JavaScript.
- Google Fonts are optional; if unavailable, the browser uses fallback fonts.
- The site is designed to work on phones and desktops and respects reduced-motion preferences.
