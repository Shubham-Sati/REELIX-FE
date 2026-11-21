// Saving a chart as a file: PNG, PDF or CSV. No extra library: the PDF is a one-page file that holds the picture as a JPEG.

function save(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const fileSafe = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "chart";

/**
 * The picture that gets saved: a solid background (a bare chart canvas is see-through), the title and subtitle, the chart
 * itself, and the legend, so the file makes sense on its own.
 * chartCanvas: the chart's <canvas>. legend: [{ label, value, color }]. colors: { background, text, muted }.
 */
export function composeChartImage({ chartCanvas, title, subtitle, legend = [], colors }) {
  const scale = chartCanvas.width / chartCanvas.clientWidth || 2; // the chart is drawn at the screen's pixel density
  const pad = 20 * scale;
  const font = (px, weight = 400) => `${weight} ${px * scale}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`;
  const probe = document.createElement("canvas").getContext("2d");
  // lay the legend out in rows that fit the width
  const rows = [[]];
  let x = 0;
  probe.font = font(11);
  const maxWidth = chartCanvas.width;
  for (const item of legend) {
    const text = item.value != null ? `${item.label}: ${item.value}` : item.label;
    const w = 18 * scale + probe.measureText(text).width + 16 * scale;
    if (x + w > maxWidth && rows[rows.length - 1].length) { rows.push([]); x = 0; }
    rows[rows.length - 1].push({ ...item, text, w });
    x += w;
  }
  const head = (title ? 22 : 0) * scale + (subtitle ? 16 : 0) * scale + (title || subtitle ? 10 * scale : 0);
  const foot = legend.length ? rows.length * 18 * scale + 10 * scale : 0;
  const out = document.createElement("canvas");
  out.width = chartCanvas.width + pad * 2;
  out.height = chartCanvas.height + head + foot + pad * 2;
  const ctx = out.getContext("2d");
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.textBaseline = "top";
  let y = pad;
  if (title) { ctx.fillStyle = colors.text; ctx.font = font(15, 600); ctx.fillText(title, pad, y); y += 22 * scale; }
  if (subtitle) { ctx.fillStyle = colors.muted; ctx.font = font(11); ctx.fillText(subtitle, pad, y); y += 16 * scale; }
  if (title || subtitle) y += 10 * scale;
  ctx.drawImage(chartCanvas, pad, y);
  y += chartCanvas.height + 10 * scale;
  ctx.font = font(11);
  for (const row of rows) {
    let lx = pad;
    for (const item of row) {
      ctx.fillStyle = item.color;
      ctx.fillRect(lx, y + 2 * scale, 10 * scale, 10 * scale);
      ctx.fillStyle = colors.text;
      ctx.fillText(item.text, lx + 16 * scale, y);
      lx += item.w;
    }
    y += 18 * scale;
  }
  return out;
}

export function savePng(canvas, fileName) {
  canvas.toBlob((blob) => blob && save(blob, `${fileName}.png`), "image/png");
}

/** A one-page PDF, the size of the picture, holding it as a JPEG. */
export function pdfFromJpeg(jpeg, width, height, pageWidth, pageHeight) {
  const text = new TextEncoder();
  const parts = [];
  const offsets = [];
  let at = 0;
  const push = (x) => { const bytes = typeof x === "string" ? text.encode(x) : x; parts.push(bytes); at += bytes.length; };
  const object = (n, body) => { offsets[n] = at; push(`${n} 0 obj\n`); body(); push("\nendobj\n"); };
  push("%PDF-1.4\n");
  object(1, () => push("<< /Type /Catalog /Pages 2 0 R >>"));
  object(2, () => push("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"));
  object(3, () => push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`));
  object(4, () => {
    push(`<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
    push(jpeg);
    push("\nendstream");
  });
  const draw = `q ${pageWidth} 0 0 ${pageHeight} 0 0 cm /Im0 Do Q`;
  object(5, () => push(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`));
  const xref = at;
  push("xref\n0 6\n0000000000 65535 f \n");
  for (let n = 1; n <= 5; n += 1) push(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}

export function savePdf(canvas, fileName) {
  const data = atob(canvas.toDataURL("image/jpeg", 0.94).split(",")[1]);
  const jpeg = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i += 1) jpeg[i] = data.charCodeAt(i);
  const scale = 0.5; // 2 picture pixels = 1 PDF point, so it prints at a sensible size
  save(pdfFromJpeg(jpeg, canvas.width, canvas.height, Math.round(canvas.width * scale), Math.round(canvas.height * scale)), `${fileName}.pdf`);
}

/** The numbers behind the chart as a CSV file: one row per label, one column per series. */
export function saveCsv(labels, series, fileName) {
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["", ...series.map((s) => s.name)], ...labels.map((label, i) => [label, ...series.map((s) => s.values[i] ?? "")])];
  save(new Blob([rows.map((r) => r.map(cell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" }), `${fileName}.csv`);
}
