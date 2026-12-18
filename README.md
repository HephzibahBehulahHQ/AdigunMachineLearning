# AdigunMachineLearning · Data Lab

An independent browser laboratory for regression and the existing sales/SQL study projects. Generate synthetic observations or select numeric columns from a local CSV; fit linear or quadratic models; compare held-out RMSE, MAE and R² with a training-mean baseline; inspect residuals; and deliberately export selected results.

The searchable library integrates reviewed editions of the owner's existing Sales Exploration and Bicycle SQL notebooks, a corrected Python starter, twelve SQL exercises, table schemas and a dashboard/DAX blueprint. Seven entries provide fourteen working study downloads. The original source notebooks were inspected without execution; only the newly reviewed editions were tested on their explicitly synthetic companions.

Two genuine product screen recordings, posters and captions are served locally. The interface retains the Hephzibah Behulah cyan/gold identity, official mark and five-brand header/footer. No external inference API, automatic dataset upload or runtime dependency on Admin/another product is used. The existing independent product account transport protects Studio access; its canonical origin, release attestation and pinned source are preserved.

## Run and verify

Node 22 or later; no package installation is needed for the browser application.

```sh
npm test
npm run build
python3 -m http.server 8080 --directory dist
```

The reviewed sales study downloads require local Python with pandas/openpyxl and matplotlib for the optional plot. The SQL notebook uses Python's standard-library sqlite3. The website displays code; it does not execute notebook/Python cells or arbitrary SQL.

## Publication boundary

**Publish `dist` only.** `scripts/build.mjs` lists every approved application, media and reviewed resource asset explicitly. It never traverses the old coursework directories. Raw notebooks with stored outputs, original CSV/customer/staff records, the original XLSX/database, Power BI connections/custom visuals and unverified classroom artwork are not copied. Every original educational file is accounted for in the separate private provenance/rights/PII review; no blanket redistribution rights are asserted.

`scripts/prepare-study-resources.py` reconstructs the manually reviewed teaching editions and newly authored synthetic companions without reading raw coursework datasets or executing original cells. The companions are not anonymized original records. Rights and attribution are included in each study pack. Power BI definitions are a study blueprint: create the date table and relationship, then add each measure individually as instructed.

## Local CSV privacy and limits

The optional comma-separated UTF-8 importer accepts at most 2 MB, 10,000 rows, 64 columns and bounded fields. Quoted commas, escaped quotes and embedded line breaks are supported. Users choose complete numeric columns or explicit row position; nonfinite/missing selected values are rejected. Only selected numbers enter the model. Unselected text, file names and column choices are discarded after selection; no raw data is uploaded or automatically persisted. Clear/Reset invalidates pending reads and removes previous hidden metrics/residuals. Theme and interface-language preferences are the only localStorage values. Exports save data only when the user explicitly chooses them.

Large local datasets use bounded chart/table previews; all selected rows contribute to fitting, metrics and numeric export. Identifiers/postcodes are not automatically meaningful predictive features. Original private data may be analysed locally without publishing it as a website resource.

## Numerical scope

Least squares centres/scales inputs and uses pivoted elimination for degrees zero through two. Tests independently verify known coefficients, metrics, singular inputs, held-out-label isolation and all supported synthetic scenarios/splits. R² can be negative and is undefined for a constant target. Neither synthetic examples nor a single train/test split establish real-world model performance or engineering safety.

## Releases

Canonical hostname: `adigunmachinelearning.hephzibahbehulah.com`. GitHub Pages Actions is the sole publisher and uploads only the reviewed `dist` artifact. The existing homepage notifier runs after successful publication. Public metadata describes working features; a CNAME, source merge or local build alone is not evidence that a release is live.

## Common interface languages

English (`en`), German (`de`), Yoruba (`yo`) and Nigerian Pidgin (`pcm`) are available on the landing and native Studio. Navigation, operating labels and meaningful native command search translate and persist through navigation/reload. Authored lessons, reviewed publications, technical notation and user CSV column names retain their original text. Translations have not received independent human review. Models, selected CSV numbers, study resources and genuine existing films are unchanged.

The current production account controller uses the existing root-approved release attestation and the independent `adigunmachinelearning-accounts` namespace. It enforces the exact canonical product origin and unchanged server-issued trial/member authority; foreign-origin previews do not activate it. This records the existing source baseline, not a new certification of OTP, cross-user privacy or remaining backend acceptance gates. No local fake login or timer is introduced.

## Current native workbench and cinematic entrance

The original regression experiment remains alongside the genuine worker-based classical model workbench: regression, classification, clustering, PCA, comparisons, predictions and explicit exports. See `docs/LOCAL_WORKBENCH.md` for exact methods, bounds and limitations. The existing optional local SmolLM2 helper loads only by explicit choice; it never replaces deterministic metrics, retrains classical models or automatically uploads a dataset. Its model weights are not part of this landing-page update.

A clean independent cinematic entrance keeps the genuine public quick-fit lesson, library, quiz and both original films on demand. Related real computing footage is independently bundled here: RDNE Stock project, Pexels 7581246, under the Pexels License (not Creative Commons/open-source). The silent 8.5-second original 1920×1080 framing is atmosphere, not a recording of this lab or model inference. See `web/media/computing-cinema-provenance.json` for source, licence and SHA-256. Settings preserve languages/theme and all films; pause/reduced-motion and existing native Studio/account boundaries remain.
