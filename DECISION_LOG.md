\# TableTurn — Menu Management Decision Log



\*\*Project:\*\* TableTurn

\*\*Module:\*\* Menu Management

\*\*Source workbook:\*\* `BOWLFUL\_BRANDS\_MENU\_09DEC.xlsx`

\*\*Status:\*\* Updated 26 December 2026



\## 1. Confirmed Technical Decisions



| ID | Decision | Status |

|---|---|---|

| D-001 | Kitchen station names match the seven stations in the source workbook: Biryani, Cold, Curry, Fry, Grill, Tawa and Wok. | Completed |

| D-002 | Preparation times are normalized into minutes. For ranges, the higher value is used. Original source values are retained. | Completed |

| D-003 | Missing packaging codes remain NULL rather than being invented. | Applied |

| D-004 | Menu items retain their original Excel source row and sheet for traceability. | Applied |



\## 2. Pending Client Confirmations



| ID | Topic | Pending decision | Owner | Status |

|---|---|---|---|---|

| P-001 | Thali preparations | Confirm exact base preparation names and mappings for dal, daily sabzi, rice, roti, paneer makhani, gulab jamun and butter chicken gravy. | Ananya | Pending |

| P-002 | App pricing | Confirm the second app-price source or corrected app prices before applying the higher-price rule. | Harish | Pending |

| P-003 | Dietary classification | Confirm disputed classifications for Veg Deluxe Thali, Chilli Paneer Bowl and Veg Mini Thali. | Joseph | Pending |

| P-004 | Outlet pricing | Confirm whether Excel prices apply to both HSR and Whitefield or separate outlet prices will be supplied. | Ananya | Pending |

| P-005 | Time slots | Confirm serving days and time windows for menu items. | Ananya | Pending |

| P-006 | Choices and portions | Confirm item-wise customization options, portion sizes and additional charges. | Ananya | Pending |



\## 3. Verification Findings



\### Kitchen Stations

All seven station names in the BASE\_PREPS sheet match the database station names. No normalization changes were required.



\### Preparation Times

All 40 menu items have normalized preparation times. Original preparation-time strings are retained.



\### Outlet Pricing

Only one item currently has outlet-specific pricing:

\- Butter Chicken Rice Bowl (BO101)

\- HSR: ₹249 own-site / ₹261 app

\- Whitefield: ₹259 own-site / ₹271 app



The remaining 39 items have no outlet pricing records. Awaiting confirmation.



\### Time Slots

Only one active time slot exists:

\- Butter Chicken Rice Bowl (BO101)

\- Monday, 11:00–15:00



The Excel workbook does not contain a serving-time column. Remaining schedules require client confirmation.



\### Choices and Portions

Only Butter Chicken Rice Bowl (BO101) currently has:

\- 1 choice group

\- 3 add-on options

\- 3 portion options



Item-wise requirements require client confirmation.



\### Sample Menu Item Verification

Rajma Chawal Dabba (DE132), Excel row 2, was compared with its database record.



SKU, name, source prices, preparation time, dietary type, base preparation, station, packaging and live status matched the source workbook.



Result: Passed.



\## 4. Scope and Assumptions



| ID | Topic | Decision / Assumption | Status |

|---|---|---|---|

| S-001 | Kitchen stations | Preserve matching station names without unnecessary changes. | Applied |

| S-002 | Preparation times | Convert to minutes; use higher value for ranges. | Applied |

| S-003 | Packaging | Do not invent missing packaging codes. | Applied |

| S-004 | Combo offers | Combo offers are deferred and excluded from the current launch scope. | Deferred |

| S-005 | Bowlful Fit | Nutrition display-only approach and proposed R20 deferral remain subject to final approval. | Pending approval |

| S-006 | Thali mappings | Retain existing generic Thali Assembly links until exact preparation mappings are confirmed. | Pending |



\## 5. Change Control



No disputed dietary classifications, unconfirmed serving schedules, unapproved outlet prices or unconfirmed customization options should be changed until the responsible client confirms the requirements.



Update this log whenever a client decision is received or an approved implementation changes the current assumptions.