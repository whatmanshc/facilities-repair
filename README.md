# Building

Live app: https://script.google.com/a/macros/shc.ac.th/s/AKfycbxj6xnqvsNp1tiM7FU_ItwaTPaoP8f7OU4kg4sxCYuI4RquJ3zHMcGi07GRQTvp-M-bXw/exec

Use a school `@shc.ac.th` account. `?page=user` opens the repair form. The default route and `?page=admin` open the admin dashboard for `whatman@shc.ac.th` only.

`Code.gs` and `Index.html` are the Apps Script HtmlService source. GitHub Pages is a source/backup page, not the app runtime; the UI uses `google.script.run`. Server checks the school domain and exact admin email. The app reads the private Sheet without sharing it. Read-only request/audit operations do not create sheets or write rows. Submitting a repair or saving an admin update writes data.

Verified on Version 10: index, user form, admin dashboard, list read, and `getAudit` read as `whatman@shc.ac.th`. No test request was submitted.
