# Happy New Year 2027 — Tulip Bouquet

A 3D ASCII-art tulip bouquet New Year greeting card, ready to host as a static site on **GitHub Pages** (and also includes the Python `pygame` version in `happy_new_year_bouquet.py`).

## Share Personalized Links

Once hosted, you can customize the greeting for anyone using URL parameters:

```text
https://<your-username>.github.io/<repo-name>/?to=Sarah&from=Alex
```

Supported query parameters:
- `to` — Recipient's name (e.g., `Sarah`)
- `title` — Main greeting title (default: `Happy New Year 2027!`)
- `msg` — Bottom wish message
- `from` — Optional sender signature (e.g., `Warmly, Alex`)

Visitors can also click **Personalize**, **Copy Link**, or **Save PNG** directly on the page.

## Host on GitHub Pages

1. Initialize Git in this folder and commit the files:
   ```bash
   git init
   git add index.html style.css app.js .gitignore README.md
   git commit -m "Add Happy New Year tulip bouquet website"
   ```
2. Create a new repository on GitHub (for example, `new-year-tulips`), then push:
   ```bash
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
3. In your GitHub repository:
   - Go to **Settings → Pages**
   - Under **Build and deployment**, set **Source** to **Deploy from a branch**
   - Select branch **`main`** and folder **`/ (root)`**, then click **Save**
4. Wait ~1 minute and open `https://<your-username>.github.io/<repo-name>/`.
