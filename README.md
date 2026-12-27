# UMAAL Technologies — HR Attendance Portal

A standalone, responsive HR attendance management web application built for **UMAAL Technologies** (Est. 2026) using plain **HTML5, CSS3, and vanilla JavaScript**. It requires no backend server, database, or external frameworks—all employee records and attendance logs are saved directly in the browser via `localStorage`.

Designed to match the core UMAAL Technologies visual identity: dark carbon (`#0d0f12`), metallic gold (`#D4AF37`, `#e7af47`), and electric cyan (`#00F0FF`).

---

## Project Structure

Keep all three files in the same folder so relative stylesheet and script paths resolve properly:

```text
hr-portal/
├── hr-attendance.html   # Page markup, views, forms, tables, and controls
├── hr-attendance.css    # Dark carbon/gold/cyan styling, responsive layout, print rules
└── hr-attendance.js     # State management, localStorage sync, filtering, stats, CSV export
