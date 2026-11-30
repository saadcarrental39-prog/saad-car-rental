// The Google Apps Script the owner pastes into the Google Sheet (Extensions > Apps Script). Shown in the app (Sheet tab) with a Copy button.
// Rules for this text: no backticks and no dollar-brace, because it lives inside a template literal.
export const SHEET_SCRIPT = String.raw`// SAAD CAR RENTAL: bookings sheet connector. Paste this whole file in Extensions > Apps Script, change SECRET, then Deploy > New deployment > Web app.
var SECRET = "CHANGE-THIS-TO-A-LONG-SECRET";
var SHEET = "Bookings";
var HEAD = ["ID","Booking no","Created","Status","Customer","Phone","Car","Trip type","Pickup","Drop","Start date","End date","Days","Local rate/day","Out of Station rate/day","Rate used/day","Base","Extras","Discount","Total","Paid","Balance","Commission","Commission status","Notes","Updated"];
var COLORS = { "Pending": "#ffe27a", "Confirmed": "#a9d8ff", "Deal": "#8fe3a0", "Cancelled": "#ff9b9b" };

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEAD.length).setFontWeight("bold").setBackground("#16181b").setFontColor("#ffffff");
    sh.setColumnWidth(1, 60);
  }
  return sh;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function paint_(sh, r, row) {
  sh.getRange(r, 4).setBackground(COLORS[row[3]] || "#ffffff").setFontWeight("bold");
  sh.getRange(r, 24).setBackground(row[23] === "Clear" ? "#8fe3a0" : "#ffe27a");
  sh.getRange(r, 14, 1, 10).setNumberFormat("#,##0");
}
function doGet() { return out_({ ok: true, msg: "Saad Car Rental sheet is connected" }); }
function doPost(e) {
  try {
    var b = JSON.parse(e.postData.contents);
    if (b.token !== SECRET) return out_({ ok: false, error: "wrong secret (token)" });
    var lock = LockService.getScriptLock(); lock.waitLock(20000);
    try {
      var sh = sheet_();
      if (b.action === "upsert") upsert_(sh, b.rows || []);
      else if (b.action === "delete") del_(sh, b.ids || []);
      else if (b.action === "replace") replace_(sh, b.rows || []);
    } finally { lock.releaseLock(); }
    return out_({ ok: true });
  } catch (err) { return out_({ ok: false, error: String(err) }); }
}
function ids_(sh) {
  var n = sh.getLastRow() - 1, map = {};
  if (n < 1) return map;
  var v = sh.getRange(2, 1, n, 1).getValues();
  for (var i = 0; i < v.length; i++) map[String(v[i][0])] = i + 2;
  return map;
}
function upsert_(sh, rows) {
  var map = ids_(sh);
  for (var i = 0; i < rows.length; i++) {
    var row = rows[i], r = map[String(row[0])];
    if (!r) { r = sh.getLastRow() + 1; map[String(row[0])] = r; }
    sh.getRange(r, 1, 1, row.length).setValues([row]);
    paint_(sh, r, row);
  }
}
function del_(sh, ids) {
  var map = ids_(sh), rowsToDelete = [];
  for (var i = 0; i < ids.length; i++) if (map[String(ids[i])]) rowsToDelete.push(map[String(ids[i])]);
  rowsToDelete.sort(function (a, b) { return b - a; });
  for (var j = 0; j < rowsToDelete.length; j++) sh.deleteRow(rowsToDelete[j]);
}
function replace_(sh, rows) {
  var last = sh.getLastRow();
  if (last > 1) sh.getRange(2, 1, last - 1, HEAD.length).clearContent().setBackground(null);
  if (!rows.length) return;
  sh.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
  for (var i = 0; i < rows.length; i++) paint_(sh, i + 2, rows[i]);
}
`;
