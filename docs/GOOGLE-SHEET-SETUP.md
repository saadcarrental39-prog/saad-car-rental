# Bookings, Deals and Google Sheet (owner app)

Owner app > tab **Deals**:
- **Bookings**: every website booking arrives here by itself (status Pending, yellow) and also goes to your Google Sheet at once. Add bookings by hand with "+ Nayi booking".
  Status buttons: Pending (yellow), Confirmed (light blue), **DEAL (green)**, Cancelled (red). Press DEAL when the trip is done and the payment is received.
- Each booking: car (comes from the booking, you can change it), start and end date (days are counted automatically), **Local rate** and **Out of Station rate** typed by you, choose Local or Out of Station, extras, discount, a final price if you want to type it, payment received, balance, notes.
- **Calculator**: dates + rates = total for Local and Out of Station, copy the quote or send it on WhatsApp, or turn it into a booking.
- **My commission**: write your commission on a booking. In this tab press **Clear karein** when it is cleared (Not clear / Clear).
- **Google Sheet**: connect your sheet (below), send all bookings, download CSV.

## Connect the Google Sheet (once, 5 minutes)
1. With the Saad Car Rental Gmail open https://sheets.new and name it "Saad Bookings".
2. Extensions > Apps Script. Delete the old code, paste `docs/google-sheet-script.gs` (or use "Code copy karein" in the app, Sheet tab).
3. Change `CHANGE-THIS-TO-A-LONG-SECRET` to your own long secret.
4. Deploy > New deployment > Web app. Execute as: **Me**. Who has access: **Anyone**. Deploy and Allow.
5. In the app (Deals > Google Sheet): paste the Web app URL and the same secret, Save, Test, then "Saari bookings sheet mein bhejein".
After that every new website booking and every change you make in the app updates the sheet (status cell colours: yellow / light blue / green / red).

Notes: changes go from the app to the sheet. Editing a cell in the sheet does not come back to the app. Optional: the URL and secret can also be set as Cloudflare variables SHEETS_URL and SHEETS_TOKEN.
