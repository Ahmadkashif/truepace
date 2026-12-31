# Data and licences

No data set is in the repository or in the product.

| What | Where | Terms | Used for |
|---|---|---|---|
| Standard Job Times for Miscellaneous Maintenance Tasks, US General Services Administration, from Cyclical Maintenance for Historic Buildings, J. Henry Chambers, National Park Service, 1976 | The link and the copy we read are in `rules/starting-times.json` | Work of the US government, public domain in the US | The starting times. `rules/starting-times.json` is our own short table of the figures, with one correction marked in it |
| California Janitor Workload Study, final report, 2025, for the Commission on Health and Safety and Workers' Compensation | https://www.dir.ca.gov/chswc/reports/2025/04-16-25-Janitor-Workload-Study-Report.pdf | The department's site says its information is in the public domain | Two averages quoted on the method page, and the size of the differences between made-up firms in `bench/firms.ts` |
| County Business Patterns 2023, US Census Bureau | https://www.census.gov/programs-surveys/cbp.html | Public domain | Company counts in `docs/MARKET.md` |

The firms in `bench/firms.ts` are made up by that program. The ISSA cleaning times are a paid publication. None of them is used, copied or included.

## Shipped with the product
| What | Licence |
|---|---|
| Schibsted Grotesk typeface | SIL Open Font License 1.1, `public/fonts/OFL.txt` |
| Packages | See `package-lock.json` |

The sample firm, its customers, buildings, hours and prices are made up in `src/product/seed.ts`. Drawings and logo were made for this product.
