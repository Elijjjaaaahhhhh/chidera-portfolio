# Chidera Ibeh portfolio (v2)

Static site. No build step: `index.html`, `styles.css`, `app.js`, `data.js` and `assets/`.

- Preview locally: `python3 -m http.server` in this folder, then open http://localhost:8000
- Chart data lives in `data.js`, pulled from the public repos (macro tracker `stress_index.csv`, Amazing Grace SQL daily summary, SupplyGuard README holdout table). Update the `stress` array to refresh Fig. 0.
- Replace `assets/chidera-ibeh-cv.pdf` to update the CV download.
- Deploys on Vercel as a static site (`vercel.json`).
