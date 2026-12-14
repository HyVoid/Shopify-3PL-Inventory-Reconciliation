# Shopify & 3PL Inventory Reconciliation Excel Template (Warehouse Discrepancy, Cycle Count & Shrinkage Cost Calculator)

<img width="1102" height="790" alt="Shopify and 3PL Inventory Reconciliation Excel Template Preview" src="https://github.com/user-attachments/assets/3a637973-b460-4160-a098-eed931e2dc18" />

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](./LICENSE)
![Format: Excel Workbook (.xlsx)](https://img.shields.io/badge/Format-Excel%20Workbook%20(.xlsx)-217346.svg)
![Tool Type: Inventory Reconciliation & Shrinkage Audit](https://img.shields.io/badge/Tool-Inventory%20Reconciliation%20%26%20Shrinkage-2251FF.svg)

A **Multi-Node Inventory Reconciliation and COGS-Weighted Shrinkage Audit Excel Workbook (`.xlsx`)** built for DTC ecommerce brands, Shopify operators, warehouse managers, and ecommerce bookkeepers. It aligns **Shopify storefront inventory**, internal **Warehouse Management System (WMS) balances**, and **Third-Party Logistics (3PL) physical cycle counts** side by side by standardized SKU—isolating IT sync delays from physical warehouse losses, quantifying estimated financial shrinkage exposure using unit COGS, surfacing ghost-inventory overselling risks, and ranking the **Top 10 Loss-Value SKUs** inside one offline spreadsheet.

**Try the workflow:** [Open the Interactive Browser Trial Experience](https://hyvoid.github.io/Shopify-3PL-Inventory-Reconciliation/) — Explore a representative 3-way inventory reconciliation and COGS shrinkage workflow in your browser. This browser trial demonstrates the problem-solving process; it does not include the full six-worksheet Excel architecture, raw multi-source CSV paste zones, custom `Config_Master` cost tables, or offline monthly audit archiving.

**Use the Excel workbench:** [Get the Multi-Node Inventory Reconciliation Excel Workbook (`.xlsx`)](https://www.theseusworkshop.com/l/ddongr?utm_source=github&utm_medium=GitHub%20README&utm_campaign=readme%20new%20launch&utm_content=inventory-reconciliation-shrinkage) — Run recurring weekly or monthly reconciliations locally on your own Shopify, WMS, and 3PL exports while keeping SKU costs, cycle-count variances, and 3PL claim documentation offline.

---

## Browser Demo vs. Excel Workbook at a Glance

The **Browser Demo** (hosted via GitHub Pages) is a lightweight trial experience that demonstrates how 3-way SKU matching and COGS-weighted shrinkage prioritization work before you adopt the spreadsheet. The **Excel Workbook (`.xlsx`)** is the complete offline operational audit tool structured across six coordinated worksheets (`Dashboard`, `Config_Master`, `Import_Shopify`, `Import_WMS`, `Import_3PL`, and `Calc_Engine`).

| Capability / Component | Browser Demo (Trial Experience) | Excel Workbook (`.xlsx`) |
| :--- | :---: | :---: |
| **Best For** | Exploring 3-way triangulation and COGS-weighted variance logic on sample data | Running recurring weekly/monthly Shopify, WMS, and 3PL audits on real exports |
| **Access & Format** | Free browser walkthrough (no installation or signup required) | Local Microsoft Excel `.xlsx` workbook (available via [Theseus Workshop](https://www.theseusworkshop.com/l/ddongr?utm_source=github&utm_medium=GitHub%20README&utm_campaign=readme%20new%20launch&utm_content=inventory-reconciliation-shrinkage)) |
| **Privacy & Offline Use** | Runs in a web browser; use synthetic test figures only | Runs fully offline on your local computer; unit COGS, exports, and 3PL claim data stay in your own files |
| **Save & Recurring Monthly Archiving** | Session-based trial only | Save dated local workbook snapshots for month-end accounting close and 3PL SLA claim history |
| **Master SKU Cost & Threshold Configuration** | Representative sample rules | Dedicated `Config_Master` storing standard SKUs, unit COGS, and quantity/rate discrepancy thresholds |
| **Three Dedicated Raw CSV Paste Zones** | Simplified sample inputs | Isolated `Import_Shopify`, `Import_WMS`, and `Import_3PL` paste tabs compatible with leading blank rows |
| **Automated SKU Text Normalization** | Basic preview | `Calc_Engine` applies `UPPER(TRIM(...))` normalization prior to `XLOOKUP` / `INDEX + MATCH` retrieval |
| **COGS Shrinkage Valuation & Top 10 Ranking** | Representative output | Automated dollar exposure calculation, 3PL vs. internal discrepancy rates, and Top 10 Loss-Value SKU dashboard |
| **Formula Transparency & Macro-Free Design** | Fixed web interface | Inspectable native Excel formulas; zero VBA macros or external add-ins required |

*Optional layout preview:* You can also inspect the static worksheet structure via the [Google Sheets Spreadsheet Preview](https://docs.google.com/spreadsheets/d/1Q3asoANhefbhf7J_u2f25mcqMxDa-jhn/edit?usp=sharing&ouid=108770714531989318327&rtpof=true&sd=true). *Compatibility note: Google Sheets may display preview-only `#NAME?` warnings due to Excel formula differences; download and open the `.xlsx` file in Microsoft Excel for full functionality. Current pricing, licensing, and delivery terms for the Excel workbook are listed on the [official product page](https://www.theseusworkshop.com/l/ddongr?utm_source=github&utm_medium=GitHub%20README&utm_campaign=readme%20new%20launch&utm_content=inventory-reconciliation-shrinkage).*

---

## What It Helps You Track

Knowing that stock counts disagree is only half the task—operations and finance also need to know *where* the discrepancy sits and *how much money* is exposed. This workbook addresses five recurring multichannel inventory audit bottlenecks:

| User Question / Inventory Pain Point | What the Workbook Handles | Result or Decision Supported |
| :--- | :--- | :--- |
| **Why do Shopify, WMS, and 3PL report three different stock counts?** | Normalizes SKU keys (`UPPER(TRIM(...))`) and aligns `Import_Shopify`, `Import_WMS`, and `Import_3PL` quantities side by side in `Calc_Engine`. | Separates storefront IT sync delays (`Shopify` vs. `WMS`) from physical warehouse discrepancies (`WMS` vs. `3PL`). |
| **How much money is actually at risk from missing units?** | Multiplies SKU-level unit variances against configured unit COGS maintained in `Config_Master`. | Quantifies estimated **Financial Shrinkage Exposure** to support month-end write-off reviews and prioritization. |
| **Is our 3PL losing inventory beyond its contractual shrinkage cap?** | Tracks **3PL Discrepancy Rate (%)** separately from **Internal Warehouse Discrepancy Rate (%)** against configured thresholds. | Generates a structured, SKU-level variance record to substantiate formal 3PL reimbursement or SLA discussions. |
| **Which SKUs are at risk of ghost-inventory overselling on Shopify?** | Compares digital storefront availability (`Import_Shopify`) directly against physical fulfillment stock (`Import_3PL`). | Flags SKUs where digital stock exceeds physical shelves so teams can correct Shopify inventory before overselling. |
| **Which discrepancies should our warehouse team recount first?** | Filters matching rows out of management view and ranks exceptions by dollar loss on `Dashboard`. | Focuses labor immediately on the **Top 10 Highest Dollar-Loss SKUs** instead of scrolling through thousands of balanced rows. |

---

## Quick Start Workflow

The workbook follows a single-direction reconciliation flow—**Input -> Normalize -> Reconcile -> Quantify -> Flag -> Present**—designed for weekly or monthly audits in four steps:

### Step 1: Configure Standard SKUs, Unit COGS & Warning Thresholds (`Config_Master`)
Populate `Config_Master` with your authoritative **Standard SKU list**, product names, **Unit Cost (COGS)**, and acceptable **Discrepancy / Warning Thresholds** (by unit quantity and discrepancy rate). Updating a unit cost or tolerance once refreshes the entire audit model.

### Step 2: Export Same-Cutoff Snapshots & Paste Raw CSVs (`Import_Shopify`, `Import_WMS`, `Import_3PL`)
Export inventory snapshots from all three systems at the **same business cut-off timestamp** (e.g., Sunday `23:59:59`) to avoid timing-induced false variances, then paste them into their dedicated paste zones:
- **`Import_Shopify`:** Storefront product inventory export.
- **`Import_WMS`:** Internal WMS or ERP stock ledger export.
- **`Import_3PL`:** Fulfillment partner physical cycle count or ending inventory report (e.g., ShipBob, ShipMonk, Flexport, Amazon MCF, or regional 3PL portals).

### Step 3: Review Financial Exposure & Top 10 Exceptions (`Dashboard`)
Switch to `Dashboard` to inspect total quantity variance, total estimated financial loss, 3PL vs. internal warehouse discrepancy rates, node-level loss distribution, and the **Top 10 Loss-Value SKUs**.

### Step 4: Investigate Root Causes, Correct Counts & Archive (`Calc_Engine` & Local Archive)
Drill into flagged SKUs to verify whether residual variances stem from timing/returns lag, storefront sync issues, or actual physical loss. Document verified 3PL variances for SLA claims, correct confirmed storefront discrepancies, and save a dated local copy of the workbook for each audit period.

> **Browser Demo vs. Full Excel Scope:** You can explore a simplified version of Steps 1–3 on sample SKUs in the [Interactive Browser Trial Experience](https://hyvoid.github.io/Shopify-3PL-Inventory-Reconciliation/). Maintaining your full `Config_Master` cost matrix, pasting raw multi-system CSV exports into isolated import tabs, and saving recurring local audit logs require the [Excel Workbook (`.xlsx`)](https://www.theseusworkshop.com/l/ddongr?utm_source=github&utm_medium=GitHub%20README&utm_campaign=readme%20new%20launch&utm_content=inventory-reconciliation-shrinkage).

---

## The Business Logic & Methodology

### The Industry Logic Behind Multi-Node Inventory Reconciliation (and 4 Costly Blind Spots)

> **Core Principle:** A quantity mismatch between two systems is an operational clue—not automatically inventory shrinkage. Reliable inventory control requires **consistent cut-off timing**, **3-way node triangulation**, **text normalization before lookup**, and **COGS-weighted exception ranking**.

Ecommerce brands repeatedly lose margin and waste recount labor because of four structural blind spots:

#### 1. The "Two-System Blindness" Blind Spot (IT Sync Lag vs. Physical Loss)
- **What happens in practice:** An operator compares Shopify ($100$ units) directly against the 3PL physical report ($80$ units), sees a $20$-unit gap, and assumes $20$ units were lost at the warehouse.
- **Why the common approach fails:** A two-way check cannot isolate *where* the break occurred—whether an API webhook failed to sync unfulfilled orders or physical cartons disappeared in the warehouse.
- **The consequence:** Teams file unfounded 3PL claims for IT integration bugs, or blame Shopify sync glitches while physical theft and damage go unchallenged.
- **How this workbook addresses it:** `Calc_Engine` triangulates **Shopify + WMS + 3PL** side by side:
  - When $\text{Shopify} \ne \text{WMS}$ while $\text{WMS} = \text{3PL}$, the break points to storefront integration or unfulfilled-order sync lag.
  - When $\text{Shopify} = \text{WMS}$ while $\text{3PL} < \text{WMS}$, the break points to a physical fulfillment-center discrepancy requiring warehouse recount or 3PL review.

#### 2. The "Unit-Count Priority" Blind Spot (Chasing Cheap Mailers Over High-Value Goods)
- **What happens in practice:** *Illustrative example:* After a cycle count, a team sorts discrepancies by missing unit count alone and spends hours investigating `SKU-A` (Branded Poly-Mailer: $-50$ units at $\$0.20$ COGS $= -\$10.00$ exposure) ahead of `SKU-B` (Wireless Headphones: $-4$ units at $\$115.00$ COGS $= -\$460.00$ exposure).
- **Why the common approach fails:** Raw unit variance ignores unit economics—treating a $\$10$ packaging gap as more urgent than a $\$460$ finished-goods loss ($46\times$ larger financial impact).
- **The consequence:** Warehouse labor burns out recounting low-cost items while high-ticket shrinkage erodes net profit.
- **How this workbook addresses it:** `Calc_Engine` calculates estimated financial exposure as:
  $$\text{Estimated Loss Value} = \text{Variance Quantity} \times \text{Unit Cost}$$
  and `Dashboard` ranks the **Top 10 Loss-Value SKUs** by dollar exposure.

#### 3. The "Mismatched Cut-Off & Informal Claim" Blind Spot
- **What happens in practice:** Teams compare a Friday afternoon Shopify export against a Sunday night 3PL count—or email informal missing-unit complaints to their 3PL after contractual claim windows close.
- **Why the common approach fails:** Shipments, returns, and adjustments occurring between mismatched timestamps create false variances, while 3PL contracts enforce strict shrinkage caps (commonly $0.5\%$–$2.0\%$) and short SKU-level documentation deadlines.
- **The consequence:** Legitimate reimbursement claims get rejected for lack of verifiable cut-off evidence, while timing noise triggers unnecessary inventory write-offs.
- **How this workbook addresses it:** The workflow enforces a **common snapshot cut-off** across all three paste zones and outputs structured node discrepancy rates (`Absolute Variance / Reference Inventory`) and SKU-level dollar variance logs to support factual reviews.

#### 4. The "Ghost Inventory" Overselling Blind Spot
- **What happens in practice:** Shopify displays $50$ units available for sale, so Meta and Google ads continue sending paid traffic to a product page while the 3PL shelf actually holds $0$ units.
- **Why the common approach fails:** Storefront availability is rarely audited proactively against physical 3PL stock until fulfillment fails.
- **The consequence:** Wasted ad spend, manual order cancellations, lost payment processing fees, and damaged customer trust during peak promotions.
- **How this workbook addresses it:** Comparing `Import_Shopify` directly against `Import_3PL` highlights every SKU where digital availability exceeds physical stock so teams can correct storefront counts before overselling.

### Why Understanding 3-Way Reconciliation Is Easy — But Applying It Yourself Breaks Down

Subtracting two inventory columns sounds trivial. Running a repeatable 3-way reconciliation across thousands of SKUs in an ad-hoc spreadsheet breaks down because six data-hygiene and logic variables constantly interact:

| Interacting Factor | What Goes Wrong in a DIY Spreadsheet / Manual Process | How This Workbook Handles It |
| :--- | :--- | :--- |
| **Dirty SKU Strings & Whitespace** | Exporting `"sku-001"` from Shopify, `"SKU-001"` from WMS, and `" SKU-001 "` from a 3PL causes naive exact matches to return false `#N/A` discrepancies. | Applies `UPPER(TRIM(...))` normalization in `Calc_Engine` before cross-system lookup so formatting noise never triggers false shrinkage alerts. |
| **Mismatched Row Orders & Blank Headers** | Sorting three CSV files differently or pasting exports with leading header/blank rows breaks positional cell links and manual `VLOOKUP` ranges. | Uses `Config_Master` Standard SKUs as the single reconciliation key with `XLOOKUP` (or `INDEX + MATCH`) and paste-zone compatibility for leading blank rows. |
| **Directional vs. Magnitude Variance** | Looking only at net sum totals lets a $+50$ overage on one SKU cancel out a $-50$ shortage on another, hiding real operational errors. | Tracks directional variances (overage vs. shortage) alongside `ABS()` variance magnitudes for discrepancy rates and exception ranking. |
| **Decoupled Unit COGS Maintenance** | Hard-coding product costs inside weekly reconciliation copies causes finance and operations to value the same shortage differently when costs change. | Centralizes SKU unit costs and discrepancy thresholds in `Config_Master` so every variance valuation updates consistently. |
| **Noise From Thousands of Balanced SKUs** | Scanning 5,000+ rows manually after every cycle count causes decision fatigue and lets high-dollar leaks slip past unnoticed. | Keeps raw pastes and calculations separate from `Dashboard`, surfacing only KPI totals, node loss distribution, and Top 10 dollar-loss exceptions. |
| **Confusing Timing Lag With Permanent Loss** | Treating every raw numerical difference as a confirmed write-off misstates accounting entries when returns or in-transit orders straddle cut-off times. | Pairs automated discrepancy flagging with explicit cut-off and business-context validation rules before classifying variances as permanent shrinkage. |

### Everyday DIY Spreadsheets vs. This Workbook

An experienced analyst can stitch three inventory exports together manually given enough time each month. The practical difference is repeatability, SKU-cleaning hygiene, and exception visibility:

| Real-World Challenge | Common DIY / Manual `VLOOKUP` Approach | How This Workbook Handles It |
| :--- | :--- | :--- |
| **Aligning Shopify, WMS & 3PL Exports** | Rebuilding cross-file lookup formulas every cycle and fixing broken ranges whenever SKU counts change. | Provides dedicated paste zones (`Import_Shopify`, `Import_WMS`, `Import_3PL`) feeding one centralized `Calc_Engine`. |
| **Handling Formatting & Capitalization Drift** | Hunting down false `#N/A` errors caused by trailing spaces or lowercase SKU strings. | Normalizes SKU identifiers with `UPPER(TRIM(...))` automatically before cross-system matching. |
| **Prioritizing Recounts & Financial Impact** | Sorting raw sheets by missing unit count and looking up COGS manually at month-end. | Weights every variance by unit COGS from `Config_Master` and highlights the **Top 10 Loss-Value SKUs** automatically on `Dashboard`. |
| **Supporting 3PL SLA Reviews & Audits** | Arguing over missing stock informally via email without node-level discrepancy percentages. | Calculates 3PL vs. internal warehouse discrepancy rates and itemized dollar exposure—while leaving physical recounts, accounting journal approvals, and contractual claim decisions firmly under management control. |

---

## Who Uses It & Supported Scenarios

### Intended Users

- **Shopify Store Owners & DTC Brand Founders:** Audit storefront availability against warehouse shelves to catch ghost inventory and shrinkage without hiring a dedicated data analyst.
- **Ecommerce Operations & Fulfillment Managers:** Monitor external 3PL accuracy (e.g., ShipBob, ShipMonk, Flexport, Amazon MCF, or regional 3PLs) against internal WMS records and contractual shrinkage tolerances.
- **Warehouse Managers & Inventory Control Leads:** Prioritize physical cycle-count recounts by dollar value at risk rather than raw unit volume.
- **Ecommerce Bookkeepers & Fractional CFOs:** Quantify estimated monthly inventory shrinkage exposure to support month-end COGS write-off reviews in QuickBooks Online, Xero, or NetSuite.
- **Multichannel Operations Analysts:** Audit stock consistency across online sales channels, internal warehouses, and external 3PL nodes inside one standardized workbook.

### Supported Scenarios

- **Peak-Season Ghost Inventory Audits (Q4 / BFCM):** Weekly checks ensuring Shopify storefront counts do not exceed physical 3PL stock before scaling paid ad spend.
- **3PL SLA & Shrinkage Allowance Reviews:** Isolating WMS-to-3PL discrepancies by SKU and dollar value to support timely reimbursement claims.
- **Monthly Inventory Shrinkage Valuation:** Converting cycle-count unit gaps into COGS-weighted financial exposure for month-end accounting close.
- **Messy Multi-System CSV Reconciliation:** Standardizing inconsistent SKU formatting across three exports without rebuilding fragile `VLOOKUP` sheets.

### Scope Boundaries & Limitations

This workbook is an **offline reconciliation and financial-loss prioritization layer**—not a live inventory-control platform, WMS, ERP, or Transportation Management System (TMS). Out of the box, it does **not**:

- Guarantee real-time Shopify, WMS, or 3PL API synchronization, or prevent a warehouse from shipping insufficient stock.
- Enforce physical 3PL cycle-count procedures, track live GPS shipment locations, or automatically file contractual claims.
- Serve directly as a statutory accounting entry—**a quantity difference is not automatically permanent shrinkage** (returns timing and snapshot cut-off mismatches must be investigated first), and **financial-loss values are estimates** dependent on configured unit COGS and clean source data.
- **Excel Compatibility:** Uses modern Excel lookup and normalization functions (`XLOOKUP` / `INDEX + MATCH`, `TRIM`, `UPPER`, `ABS`, and conditional formatting). **Microsoft 365** or **Excel 2021+ / Excel 2024** (desktop or web) is recommended for full native formula compatibility.

---

## Technical Details

<details>
<summary><strong>For technical reviewers, Excel practitioners, and collaborators</strong></summary>

### Workbook Architecture (6 Worksheets)

The workbook is designed as a lightweight, macro-free **reconciliation engine + financial-loss decision dashboard** rather than a permanent inventory database. Each audit cycle can refresh over the previous paste set or be saved as a separate dated workbook.

```text
                    +----------------------+
                    |    Config_Master     |
                    |  SKU / Cost / Rules  |
                    +----------+-----------+
                               |
             +-----------------+-----------------+
             |                 |                 |
             v                 v                 v
     Import_Shopify       Import_WMS       Import_3PL
     Storefront stock     WMS ledger       Physical count
             |                 |                 |
             +-----------------+-----------------+
                               v
                    +----------------------+
                    |     Calc_Engine      |
                    | Normalize + Match    |
                    | Variance Calculation |
                    | Loss Valuation       |
                    | Exception Flagging   |
                    +----------+-----------+
                               |
                               v
                    +----------------------+
                    |      Dashboard       |
                    | KPI + Loss Analysis  |
                    | Top 10 Risk Ranking  |
                    +----------------------+
```

| Sheet | Layer | Primary Responsibility | Primary User |
| :--- | :--- | :--- | :--- |
| `Dashboard` | Decision | KPI summary, total financial loss exposure, 3PL vs. internal discrepancy rates, node distribution, Top 10 loss-value exceptions | CEO / Management |
| `Config_Master` | Configuration | Standard SKU list, product names, unit cost (COGS), quantity/rate discrepancy thresholds | Operations / Finance |
| `Import_Shopify` | Input | Raw Shopify inventory CSV paste zone (compatible with leading blank rows) | Operations |
| `Import_WMS` | Input | Raw internal WMS/ERP inventory CSV paste zone | Warehouse / Operations |
| `Import_3PL` | Input | Raw 3PL physical cycle-count or ending inventory CSV paste zone | 3PL / Operations |
| `Calc_Engine` | Calculation | SKU normalization, cross-system lookup, directional & absolute variance, COGS loss valuation, exception flags | Hidden technical layer |

### Data Flow & Operating Principles

```text
Raw Export -> TRIM / UPPER Normalization -> Standard SKU Key -> Cross-System Lookup
-> Shopify / WMS / 3PL Quantities -> Directional & Absolute Variance
-> Relative Variance (%) & Unit Cost -> Estimated Financial Loss -> Warning Flags -> Dashboard
```

1. **Common Cut-Off Requirement:** All three exports (`Shopify`, `WMS`, `3PL`) must reflect the exact same business cut-off timestamp (e.g., Sunday `23:59:59`). Mismatched timestamps introduce false discrepancies caused by in-flight shipments, returns, or adjustments.
2. **Single SKU Key:** Reconciliation is driven strictly by normalized SKU identity in `Config_Master` rather than source row ordering. Each physical product must map to one unique standard SKU.
3. **Exception-First Dashboard Flow:** Management reviews `How much is different? -> How much money is exposed? -> Which node holds the gap? -> Which Top 10 SKUs matter most? -> Process fix or 3PL claim?`

### Browser Trial Architecture vs. Excel Workbook

The GitHub Pages trial (`https://hyvoid.github.io/MULTI-NODE-INVENTORY-RECONCILIATION/`) provides a client-side interactive walkthrough demonstrating 3-way SKU reconciliation and COGS-weighted variance ranking on sample records. It does not replicate the six-worksheet Excel workbook, isolated multi-system CSV paste zones, full `Config_Master` threshold controls, or local monthly `.xlsx` archiving.

### Illustrative Worked Example

*The following scenario uses illustrative figures (not actual company results) captured at a common weekly cut-off time for a SKU with a configured Unit Cost of $\$18$:*

| Source Node | Reported Quantity |
| :--- | ---: |
| **Shopify** | `1,000` |
| **WMS** | `992` |
| **3PL Physical Count** | `970` |

**Step-by-Step Triangulation:**
- **Shopify vs. WMS:** $1{,}000 - 992 = 8\text{ units}$ *(points to storefront sync or unfulfilled-order timing)*
- **WMS vs. 3PL:** $992 - 970 = 22\text{ units}$ *(largest gap concentrated at the 3PL node)*
- **Estimated 3PL Exposure (if unexplained after returns/timing review):** $22 \times \$18 = \$396$

Instead of treating all $30$ units uniformly as lost stock, operations investigates the $22$-unit 3PL gap first for physical loss, damage, or count error, while checking the $8$-unit Shopify-to-WMS gap separately as a sync issue.

### Formula Reference

The calculation patterns below document the core logic inside `Calc_Engine`:

1. **SKU Normalization:**
   ```excel
   =UPPER(TRIM([@SKU]))
   ```
   Strips leading/trailing/redundant spaces and standardizes capitalization prior to matching.

2. **Cross-System Lookup (`XLOOKUP` or `INDEX + MATCH`):**
   ```excel
   =XLOOKUP(Normalized_SKU, Source_SKU_Column, Source_Quantity_Column, 0)
   ```

3. **Directional Variance, Magnitude & Discrepancy Rate:**
   $$\text{Absolute Variance} = \text{Source Qty} - \text{Reference Qty}, \qquad \text{Variance Magnitude} = \left|\text{Source Qty} - \text{Reference Qty}\right|$$
   $$\text{Discrepancy Rate} = \frac{\left|\text{Source Qty} - \text{Reference Qty}\right|}{\text{Reference Inventory}}$$

4. **COGS Financial Loss Valuation:**
   $$\text{Estimated Loss Value} = \text{Variance Quantity} \times \text{Unit Cost}$$
   *(Unit Cost retrieved from `Config_Master`; rows breaching configured quantity or rate thresholds are flagged for dashboard highlighting.)*

### Validation Rules & Control Boundaries

| Field / Control | Rule | Expected Behavior / Governance |
| :--- | :--- | :--- |
| **SKU Standardization & Uniqueness** | One physical product maps to one unique normalized SKU across all three exports | Treat unmatched or malformed strings as data-quality exceptions—not automatic shrinkage |
| **Unit Cost (`Config_Master`)** | Populated for every active SKU requiring dollar valuation | Quantity variance remains visible, but missing cost prevents reliable financial exposure valuation |
| **Snapshot Cut-Off** | Identical timestamp across Shopify, WMS, and 3PL exports | Re-export or adjust if cut-offs differ to eliminate false timing differences |
| **Discrepancy Thresholds** | Configured centrally in `Config_Master` (never hard-coded in outputs) | Conditional formatting and status flags highlight SKUs exceeding tolerance |
| **Returns & Sync Timing** | Account for 3PL receiving vs. Shopify refund timing lag | Verify operational context before booking permanent shrinkage or filing 3PL claims |
| **3PL SLA Tolerance** | Compare calculated discrepancy rate against contractual allowance | Workbook supplies factual evidence; management determines contractual claim eligibility |

### Recurring Operating Cycle

```text
Export Shopify + WMS + 3PL at Same Cut-Off
        |
        v
Paste Three Snapshots into Import_ Tabs
        |
        v
Refresh Reconciliation & Inspect Dashboard (Top 10 Loss-Value SKUs)
        |
        v
Investigate Sync vs. Physical Root Cause -> Adjust Storefront / File 3PL Claim -> Archive Local Copy
```

### Software Compatibility Note

- **Recommended Excel Version:** **Microsoft 365** or **Excel 2021+ / Excel 2024** (desktop or web) for native `XLOOKUP` and modern calculation support.
- **VBA / Macros:** None required (`.xlsx` format).
- **Google Sheets Preview Caveat:** Opening the `.xlsx` in Google Sheets may trigger `#NAME?` or minor compatibility differences; use Microsoft Excel for production reconciliations.

</details>

---

## Questions, Feedback & Ongoing Product Updates

This product is maintained and improved through practical use and user feedback. If you use the tool, you can ask questions, suggest improvements, report issues, or follow product updates through the links below:

- **Questions & workflow fit:** [Ask a question](https://github.com/HyVoid/business-decision-toolbox/discussions/categories/questions)
- **Ideas & improvements:** [Suggest an improvement](https://github.com/HyVoid/business-decision-toolbox/discussions/categories/ideas)
- **Report a bug or issue:** Use the **Report a bug** issue form under this repository's **Issues** tab *(include your workbook version, Excel version, affected worksheet or reconciliation step, expected vs. actual result, and reproducible steps)*
- **Product updates & changelog:** [Follow product updates](https://github.com/HyVoid/business-decision-toolbox/discussions/categories/product-updates)

*Privacy & data handling reminder: Share synthetic or adequately de-identified examples only. Do not publish raw workbooks, Shopify or WMS inventory exports, 3PL cycle-count reports, supplier unit costs, 3PL SLA contracts, warehouse addresses, API credentials, or confidential financial loss records in public GitHub issues or discussions. Use fictional SKU codes, quantities, and unit costs. For browser-based tools, do not infer data storage, transmission, or retention behavior from the user interface alone—use synthetic data whenever uncertain.*

---

## About Theseus Workshop

**Practical industry frameworks, simplified into everyday Excel tools.**

Theseus Workshop turns established business and operational logic into practical, lightweight decision tools. Our focus is to make useful analysis accessible through familiar spreadsheets, with clear workflows and without unnecessary software complexity.

- **Get this tool:** [Shopify & 3PL Inventory Reconciliation Excel Workbook](https://www.theseusworkshop.com/l/ddongr?utm_source=github&utm_medium=GitHub%20README&utm_campaign=readme%20new%20launch&utm_content=inventory-reconciliation-shrinkage)
- **Browse all toolkits:** [Theseus Workshop](https://theseusworkshop.com)

### Companion Tools

If your reconciliation audit connects to replenishment planning, multi-warehouse fulfillment allocation, multi-store ledgers, or DTC pre-order governance, these adjacent tools cover related inventory workflows:

- **[inventory-planning-reorder-point-excel](https://github.com/HyVoid/inventory-planning-reorder-point-excel)** — Forecasts replenishment needs by combining 30/90-day demand trends, supplier lead-time risk, MOQ purchasing recommendations, and working-capital exposure.
- **[inventory-allocation-fulfillment-excel](https://github.com/HyVoid/inventory-allocation-fulfillment-excel)** — Reconciles physical stock, order reservations, in-transit containers, and open POs across multiple locations to calculate ATP feasibility and net procurement requirements.
- **[Retail-and-Maquila-Inventory-Ledger](https://github.com/HyVoid/Retail-and-Maquila-Inventory-Ledger)** — Tracks event-driven stock movements, bulk-to-SKU breakdowns, categorized shrinkage (*merma*), and COGS valuation across warehouses and retail branches.
- **[Cross-Border-DTC-Inventory-Governance-Console](https://github.com/HyVoid/Cross-Border-DTC-Inventory-Governance-Console)** — Reconstructs true purchasing demand by isolating pre-order obligations and expected returns from raw sales data.
- **[Retail-SKU-Concentration-Assortment-Diagnostic-Console](https://github.com/HyVoid/Retail-SKU-Concentration-Assortment-Diagnostic-Console)** — Identifies SKU concentration risk and assortment efficiency across retail product catalogs.

---

## License

The files in this repository are licensed under the **Apache License 2.0**.

See the [LICENSE](./LICENSE) file for the complete license terms. You are free to use, modify, distribute, and adapt repository materials covered by this license in accordance with its terms. If packaged Excel deliverables downloaded via external store listings specify additional or separate terms, refer to the license documentation included with that package.

---

## Stay Connected with Theseus Workshop

This workbook is part of a wider collection of practical tools for recurring business decisions. **Theseus Workshop** turns established business and industry logic into straightforward Excel tools that everyday operators can use—without unnecessary software complexity.

If you would like to hear about new tools, practical workflow ideas, and updates from our work, you are welcome to follow along *(completely optional)*:

1. **Browse all toolkits:** [Theseus Workshop](https://theseusworkshop.com)
2. **Read the Journal:** [learn the magic here](https://blog.theseusworkshop.com/)
3. **subscribe to our latest updates:** [let's see what's cool next](https://theseusworkshop.com/subscribe)

Thank you again for being part of **Theseus Workshop**. We hope this workbook makes your inventory audits and reconciliation reviews clearer, smoother, and more rewarding.
