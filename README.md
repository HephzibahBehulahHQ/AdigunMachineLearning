# AdigunMachineLearning · Data Lab

An independent browser laboratory for learning regression with original synthetic data. Generate linear, curved or outlier scenarios; choose a training/test split; fit linear or quadratic least squares; compare RMSE, MAE and R² against a training-mean baseline; inspect residuals; export the generated CSV and chart; and answer ten original questions.

The interface follows Hephzibah Behulah's cyan/gold sci-fi visual identity and five-brand header/footer. The charts are drawn from the actual generated data and fitted coefficients. No external AI, network API, account or uploaded data is used. Only the optional colour theme is stored locally.

## Run and verify

Requires Node 22 or later. No package installation is needed.

```sh
npm test
npm run build
python3 -m http.server 8080 --directory dist
```

## Publication boundary

**Publish `dist` only.** `scripts/build.mjs` copies five named application files, the existing product CNAME and explicit product metadata. The existing nested coursework, XLSX/SQL databases, notebooks, customer/staff-labelled tables and images are not part of this application or its build. Their provenance has not been established; no public redistribution claim is made for them. Do not serve the repository root or use legacy branch-root Pages publication.

New lessons, numerical code, CSS and generated examples are original project material. The official company mark is reused from the corporate project. External NIST links are references, not bundled content.

## Numerical scope

Least squares uses centred/scaled inputs and pivoted elimination for degrees zero through two. Tests independently verify known coefficients, metrics, singular inputs, held-out-label isolation and all supported scenario/split combinations. R² is shown as undefined when the target variance is zero; it can otherwise be negative. Synthetic examples do not establish real-world model performance or engineering safety.

## Release status

The canonical existing hostname is `adigunmachinelearning.hephzibahbehulah.com`. The first Data Lab release is live and independently verified at this hostname. Public metadata describes this synthetic-data learning workflow; the historical coursework has not been migrated or cleared for redistribution. A CNAME or successful local build alone is not evidence that a future release is live.
