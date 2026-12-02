# Ameen Gamal Mohamed · Applied AI Engineer

[View the live portfolio](https://ameen-gamal-portfolio.pages.dev/)

The site serves six interactive project examples from `dist/`. It uses HTML, CSS, JavaScript, and checked-in evidence fixtures. There is no build step.

With Python installed, run the following from the extracted folder and open [localhost:8080](http://localhost:8080).

```powershell
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

The search and investigation examples compute results in the browser. Floor Plan Studio and VisionGuard use recorded runs on synthetic inputs. Credit Risk and MHEALTH explore aggregate evaluation results. Each demo links to the corresponding evidence and the exact source revision on GitHub.

The portfolio links to a public CV copy under `dist/assets/`. When publishing with [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/), upload the contents of `dist/` so `index.html` is at the upload root.
