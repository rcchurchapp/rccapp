// Browser-only export. All content is plain text; no server report file,
// remote printer, CSV formula execution or untrusted HTML is involved.
(() => {
  "use strict";
  const csvCell = value => {
    let text = String(value);
    if (/^[\s]*[=+@-]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  window.rccReportExport = (action, title, data, filename) => {
    const rows = JSON.parse(data);
    if (action === "csv") {
      const csv = rows.map(row => row.map(csvCell).join(",")).join("\r\n");
      const url = URL.createObjectURL(new Blob(["\ufeff", csv], {type:"text/csv;charset=utf-8"}));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      return true;
    }
    if (action !== "print") return false;
    const page = window.open("", "_blank");
    if (!page) return false;
    page.opener = null;
    const doc = page.document;
    doc.title = title;
    const style = doc.createElement("style");
    style.textContent = "body{font:14px system-ui;color:#102c49;margin:24px}h1{font-size:22px}table{border-collapse:collapse;width:100%}th,td{padding:9px 7px;text-align:left;border-bottom:1px solid #cbd5e1}th{background:#e8f3ff}tr{break-inside:avoid}button{padding:8px 14px;margin:14px 0}@media print{button{display:none}body{margin:0}}";
    doc.head.append(style);
    const heading = doc.createElement("h1");
    heading.textContent = title;
    const button = doc.createElement("button");
    button.textContent = "Print / Save as PDF";
    button.onclick = () => page.print();
    const table = doc.createElement("table");
    rows.forEach((row, index) => {
      const item=doc.createElement("tr");
      for (const value of row) {
        const cell=doc.createElement(index===0?"th":"td");
        cell.textContent=String(value);
        item.append(cell);
      }
      table.append(item);
    });
    doc.body.append(heading,button,table);
    page.focus();
    setTimeout(() => page.print(),100);
    return true;
  };
})();
