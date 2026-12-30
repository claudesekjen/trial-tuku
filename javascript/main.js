const DATA_URL = "Aset/penjualan-kopi-tuku-simulasi.json";
const monthNames = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const shortMonths = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const categoryColors = ["#98613d", "#d58d50", "#bd9a6c", "#76503a", "#e4bd88"];
const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});
const numberFormat = new Intl.NumberFormat("id-ID");
const elements = {
  month: document.querySelector("#month-filter"),
  branch: document.querySelector("#branch-filter"),
  reset: document.querySelector("#reset-filter"),
  revenue: document.querySelector("#revenue-value"),
  units: document.querySelector("#units-value"),
  transactions: document.querySelector("#transactions-value"),
  average: document.querySelector("#average-value"),
  dataPeriod: document.querySelector("#data-period"),
  trendChart: document.querySelector("#trend-chart"),
  trendTotal: document.querySelector("#trend-total"),
  trendSubtitle: document.querySelector("#trend-subtitle"),
  trendCaption: document.querySelector("#trend-caption"),
  categoryChart: document.querySelector("#category-chart"),
  categoryTotal: document.querySelector("#category-total"),
  categoryLegend: document.querySelector("#category-legend"),
  productList: document.querySelector("#product-list"),
  transactionRows: document.querySelector("#transaction-rows"),
  emptyState: document.querySelector("#empty-state"),
  periodRows: document.querySelector("#period-rows"),
  periodSubtitle: document.querySelector("#period-subtitle"),
  branchRows: document.querySelector("#branch-rows"),
  productRows: document.querySelector("#product-rows"),
  categoryRows: document.querySelector("#category-rows"),
  allTransactionRows: document.querySelector("#all-transaction-rows"),
  allTransactionsCount: document.querySelector("#all-transactions-count"),
  error: document.querySelector("#error-banner"),
  export: document.querySelector("#export-button")
};

const views = {
  overview: {
    menu: "Ringkasan",
    title: "Halo, Tim Tuku",
    description: "Pantau performa dan tren penjualan kopi Tuku dalam satu tempat."
  },
  trend: {
    menu: "Tren penjualan",
    title: "Tren penjualan",
    description: "Lihat pergerakan pendapatan per periode dan bandingkan performa cabang."
  },
  products: {
    menu: "Produk",
    title: "Produk",
    description: "Lihat performa penjualan setiap produk dan kategori."
  },
  transactions: {
    menu: "Transaksi",
    title: "Transaksi",
    description: "Daftar lengkap transaksi penjualan sesuai filter."
  }
};

let sales = [];

function dateLabel(date, options) {
  return new Intl.DateTimeFormat("id-ID", options).format(new Date(`${date}T00:00:00`));
}

function revenueFor(rows) {
  return rows.reduce((total, row) => total + row.jumlah * row.harga, 0);
}

function populateFilters(rows) {
  const monthKeys = [...new Set(rows.map((row) => row.tanggal.slice(0, 7)))].sort();
  const branches = [...new Set(rows.map((row) => row.cabang))].sort();
  const allMonths = document.createElement("option");
  allMonths.value = "all";
  allMonths.textContent = "Semua periode";
  elements.month.append(allMonths);

  monthKeys.forEach((key) => {
    const [year, month] = key.split("-").map(Number);
    const option = document.createElement("option");
    option.value = key;
    option.textContent = `${monthNames[month - 1]} ${year}`;
    elements.month.append(option);
  });

  const allBranches = document.createElement("option");
  allBranches.value = "all";
  allBranches.textContent = "Semua cabang";
  elements.branch.append(allBranches);
  branches.forEach((branch) => {
    const option = document.createElement("option");
    option.value = branch;
    option.textContent = branch;
    elements.branch.append(option);
  });
}

function filteredSales() {
  return sales.filter((row) => {
    const matchesMonth = elements.month.value === "all" || row.tanggal.startsWith(elements.month.value);
    const matchesBranch = elements.branch.value === "all" || row.cabang === elements.branch.value;
    return matchesMonth && matchesBranch;
  });
}

function renderKpis(rows) {
  const revenue = revenueFor(rows);
  const units = rows.reduce((total, row) => total + row.jumlah, 0);
  elements.revenue.textContent = rupiah.format(revenue);
  elements.units.textContent = numberFormat.format(units);
  elements.transactions.textContent = numberFormat.format(rows.length);
  elements.average.textContent = rupiah.format(rows.length ? Math.round(revenue / rows.length) : 0);
}

function renderDataPeriod(rows) {
  if (!rows.length) {
    elements.dataPeriod.textContent = "Tidak ada data pada filter ini";
    return;
  }
  const dates = rows.map((row) => row.tanggal).sort();
  const firstDate = dateLabel(dates[0], { day: "numeric", month: "short", year: "numeric" });
  const lastDate = dateLabel(dates[dates.length - 1], { day: "numeric", month: "short", year: "numeric" });
  elements.dataPeriod.textContent = `${firstDate} – ${lastDate}`;
}

function buildTrend(rows) {
  const selectedMonth = elements.month.value;
  const buckets = new Map();
  if (selectedMonth !== "all") {
    const [year, month] = selectedMonth.split("-").map(Number);
    const daysInMonth = new Date(year, month, 0).getDate();
    for (let day = 1; day <= daysInMonth; day += 1) {
      const key = `${selectedMonth}-${String(day).padStart(2, "0")}`;
      buckets.set(key, 0);
    }
    rows.forEach((row) => buckets.set(row.tanggal, (buckets.get(row.tanggal) || 0) + row.jumlah * row.harga));
    elements.trendSubtitle.textContent = "Pergerakan pendapatan harian";
    elements.trendCaption.textContent = "total pendapatan dalam bulan ini";
  } else {
    const monthKeys = [...new Set(sales.map((row) => row.tanggal.slice(0, 7)))].sort();
    monthKeys.forEach((key) => buckets.set(key, 0));
    rows.forEach((row) => {
      const key = row.tanggal.slice(0, 7);
      buckets.set(key, (buckets.get(key) || 0) + row.jumlah * row.harga);
    });
    elements.trendSubtitle.textContent = "Pergerakan pendapatan dari waktu ke waktu";
    elements.trendCaption.textContent = "total pendapatan dalam periode";
  }
  return [...buckets.entries()].map(([key, value]) => ({ key, value }));
}

function compactRupiah(value) {
  if (value >= 1000000) return `Rp${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(value / 1000000)} jt`;
  if (value >= 1000) return `Rp${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(value / 1000)} rb`;
  return `Rp${numberFormat.format(value)}`;
}

function renderTrend(rows) {
  const points = buildTrend(rows);
  const total = revenueFor(rows);
  elements.trendTotal.textContent = rupiah.format(total);
  if (!points.length) {
    elements.trendChart.innerHTML = '<div class="chart-empty">Belum ada data penjualan</div>';
    return;
  }

  const width = elements.trendChart.clientWidth || 720;
  const height = elements.trendChart.clientHeight || 190;
  const left = 58;
  const right = 12;
  const top = 9;
  const bottom = 29;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const maxValue = Math.max(...points.map((point) => point.value), 1);
  const rawStep = maxValue / 4;
  const stepMagnitude = 10 ** Math.floor(Math.log10(rawStep || 1));
  const scaleMax = Math.ceil(rawStep / stepMagnitude) * stepMagnitude * 4 || maxValue;
  const coords = points.map((point, index) => ({
    ...point,
    x: left + (points.length === 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth),
    y: top + plotHeight - (point.value / scaleMax) * plotHeight
  }));
  const linePath = coords.map((point, index) => `${index ? "L" : "M"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(top + plotHeight).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(top + plotHeight).toFixed(1)} Z`;
  const grid = Array.from({ length: 5 }, (_, index) => {
    const y = top + (plotHeight / 4) * index;
    const value = scaleMax * (1 - index / 4);
    return `<line class="grid-line" x1="${left}" y1="${y}" x2="${width - right}" y2="${y}"></line><text x="${left - 8}" y="${y + 3}" text-anchor="end">${compactRupiah(value)}</text>`;
  }).join("");
  const labelStep = Math.max(1, Math.ceil(coords.length / 6));
  const labels = coords.map((point, index) => {
    if (index % labelStep !== 0 && index !== coords.length - 1) return "";
    const label = selectedTrendLabel(point.key, elements.month.value !== "all");
    return `<text x="${point.x}" y="${height - 6}" text-anchor="middle">${label}</text>`;
  }).join("");
  const circles = coords.map((point) => {
    const label = elements.month.value === "all" ? `${monthNames[Number(point.key.slice(5, 7)) - 1]} ${point.key.slice(0, 4)}` : dateLabel(point.key, { day: "numeric", month: "long" });
    return `<circle class="trend-point" cx="${point.x}" cy="${point.y}" r="3.5"><title>${label}: ${rupiah.format(point.value)}</title></circle>`;
  }).join("");
  elements.trendChart.innerHTML = `<svg class="trend-svg" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="chart-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#d5a170" stop-opacity=".3"></stop><stop offset="100%" stop-color="#d5a170" stop-opacity="0"></stop></linearGradient></defs>${grid}<path class="area" d="${areaPath}"></path><path class="trend-line" d="${linePath}"></path>${circles}${labels}</svg>`;
}

function selectedTrendLabel(key, daily) {
  if (daily) return String(Number(key.slice(8, 10)));
  return shortMonths[Number(key.slice(5, 7)) - 1];
}

function renderCategories(rows) {
  const totals = new Map();
  rows.forEach((row) => totals.set(row.kategori, (totals.get(row.kategori) || 0) + row.jumlah * row.harga));
  const categories = [...totals.entries()].sort((a, b) => b[1] - a[1]);
  const total = categories.reduce((sum, [, value]) => sum + value, 0);
  elements.categoryTotal.textContent = compactRupiah(total);

  let accumulated = 0;
  const segments = categories.map(([, value], index) => {
    const start = accumulated;
    accumulated += total ? (value / total) * 100 : 0;
    return `${categoryColors[index % categoryColors.length]} ${start}% ${accumulated}%`;
  });
  elements.categoryChart.style.background = segments.length
    ? `conic-gradient(${segments.join(", ")})`
    : "conic-gradient(#edf1eb 0 100%)";
  elements.categoryChart.setAttribute("aria-label", categories.length
    ? `Kontribusi pendapatan: ${categories.map(([name, value]) => `${name} ${Math.round((value / total) * 100)} persen`).join(", ")}`
    : "Belum ada kontribusi kategori");
  elements.categoryLegend.replaceChildren();
  categories.forEach(([name, value], index) => {
    const item = document.createElement("div");
    item.className = "category-item";
    const dot = document.createElement("span");
    dot.className = "category-dot";
    dot.style.background = categoryColors[index % categoryColors.length];
    const label = document.createElement("span");
    label.textContent = name;
    const share = document.createElement("span");
    share.className = "category-share";
    share.textContent = `${Math.round((value / total) * 100)}%`;
    item.append(dot, label, share);
    elements.categoryLegend.append(item);
  });
}

function renderProducts(rows) {
  const totals = new Map();
  rows.forEach((row) => totals.set(row.produk, (totals.get(row.produk) || 0) + row.jumlah));
  const products = [...totals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxUnits = products.length ? products[0][1] : 0;
  elements.productList.replaceChildren();
  products.forEach(([name, units]) => {
    const row = document.createElement("div");
    row.className = "product-row";
    const label = document.createElement("span");
    label.className = "product-name";
    label.textContent = name;
    const track = document.createElement("span");
    track.className = "product-track";
    const bar = document.createElement("span");
    bar.className = "product-bar";
    bar.style.width = `${(units / maxUnits) * 100}%`;
    track.append(bar);
    const count = document.createElement("span");
    count.className = "product-count";
    count.textContent = numberFormat.format(units);
    row.append(label, track, count);
    elements.productList.append(row);
  });
  if (!products.length) {
    const empty = document.createElement("div");
    empty.className = "chart-empty";
    empty.textContent = "Belum ada data produk";
    elements.productList.append(empty);
  }
}

function renderTransactions(rows) {
  const latest = [...rows].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 5);
  elements.transactionRows.replaceChildren();
  latest.forEach((transaction) => {
    const row = document.createElement("tr");
    const product = document.createElement("td");
    product.textContent = transaction.produk;
    const branchCell = document.createElement("td");
    const branch = document.createElement("span");
    branch.className = "branch-pill";
    branch.textContent = transaction.cabang;
    branchCell.append(branch);
    const date = document.createElement("td");
    date.textContent = dateLabel(transaction.tanggal, { day: "numeric", month: "short" });
    const units = document.createElement("td");
    units.textContent = `${numberFormat.format(transaction.jumlah)} unit`;
    row.append(product, branchCell, date, units);
    elements.transactionRows.append(row);
  });
  elements.emptyState.hidden = latest.length > 0;
}

function fillTable(tbody, tableRows, numericFrom) {
  tbody.replaceChildren();
  tableRows.forEach((values) => {
    const row = document.createElement("tr");
    values.forEach((value, index) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      if (index >= numericFrom) cell.className = "num";
      row.append(cell);
    });
    tbody.append(row);
  });
  if (!tableRows.length) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.className = "detail-empty";
    cell.colSpan = tbody.parentElement.tHead.rows[0].cells.length;
    cell.textContent = "Tidak ada data untuk filter ini.";
    row.append(cell);
    tbody.append(row);
  }
}

function summarize(rows, keyFor) {
  const groups = new Map();
  rows.forEach((row) => {
    const key = keyFor(row);
    const group = groups.get(key) || { key, transactions: 0, units: 0, revenue: 0 };
    group.transactions += 1;
    group.units += row.jumlah;
    group.revenue += row.jumlah * row.harga;
    groups.set(key, group);
  });
  return [...groups.values()].sort((a, b) => b.revenue - a.revenue);
}

function fillSummary(tbody, groups, labelFor = (key) => key) {
  const total = groups.reduce((sum, group) => sum + group.revenue, 0);
  fillTable(tbody, groups.map((group) => [
    labelFor(group.key),
    numberFormat.format(group.transactions),
    numberFormat.format(group.units),
    rupiah.format(group.revenue),
    `${total ? Math.round((group.revenue / total) * 100) : 0}%`
  ]), 1);
}

function renderDetails(rows) {
  const daily = elements.month.value !== "all";
  const periods = summarize(rows, (row) => (daily ? row.tanggal : row.tanggal.slice(0, 7)))
    .sort((a, b) => a.key.localeCompare(b.key));
  elements.periodSubtitle.textContent = daily ? "Penjualan per hari yang memiliki transaksi" : "Penjualan per bulan";
  fillSummary(elements.periodRows, periods, (key) => (daily
    ? dateLabel(key, { day: "numeric", month: "long", year: "numeric" })
    : `${monthNames[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`));
  fillSummary(elements.branchRows, summarize(rows, (row) => row.cabang));
  fillSummary(elements.productRows, summarize(rows, (row) => row.produk));
  fillSummary(elements.categoryRows, summarize(rows, (row) => row.kategori));

  elements.allTransactionsCount.textContent = `${numberFormat.format(rows.length)} transaksi, diurutkan dari yang terbaru`;
  fillTable(elements.allTransactionRows, [...rows]
    .sort((a, b) => b.tanggal.localeCompare(a.tanggal))
    .map((row) => [
      dateLabel(row.tanggal, { day: "numeric", month: "short", year: "numeric" }),
      row.produk,
      row.kategori,
      row.cabang,
      row.pembayaran || "—",
      numberFormat.format(row.jumlah),
      rupiah.format(row.harga),
      rupiah.format(row.jumlah * row.harga)
    ]), 5);
}

function showView() {
  const hash = window.location.hash.slice(1);
  const name = Object.hasOwn(views, hash) ? hash : "overview";
  const view = views[name];
  document.querySelector(".app-shell").dataset.view = name;
  document.querySelectorAll("[data-views]").forEach((section) => {
    section.hidden = !section.dataset.views.split(" ").includes(name);
  });
  document.querySelectorAll(".nav-item").forEach((item) => {
    const active = item.getAttribute("href") === `#${name}`;
    item.classList.toggle("is-active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  document.querySelector("#breadcrumb-current").textContent = view.menu;
  document.querySelector("#page-title-text").textContent = view.title;
  document.querySelector("#page-emoji").hidden = name !== "overview";
  document.querySelector("#page-description").textContent = view.description;
  document.title = `${view.menu} — Kopi Tuku`;
  window.scrollTo(0, 0);
  // Ukuran grafik mengikuti lebar halaman yang sedang aktif.
  if (sales.length) renderTrend(filteredSales());
}

function render() {
  const rows = filteredSales();
  renderKpis(rows);
  renderDataPeriod(rows);
  renderTrend(rows);
  renderCategories(rows);
  renderProducts(rows);
  renderTransactions(rows);
  renderDetails(rows);
}

function exportCsv() {
  const rows = filteredSales();
  const columns = ["tanggal", "cabang", "produk", "kategori", "jumlah", "harga", "pendapatan", "pembayaran"];
  const csvRows = [columns.join(",")];
  rows.forEach((row) => {
    const values = [row.tanggal, row.cabang, row.produk, row.kategori, row.jumlah, row.harga, row.jumlah * row.harga, row.pembayaran];
    csvRows.push(values.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","));
  });
  const blob = new Blob(["\uFEFF", csvRows.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const period = elements.month.value === "all" ? "semua-periode" : elements.month.value;
  const branch = elements.branch.value === "all" ? "semua-cabang" : elements.branch.value.toLowerCase().replace(/\s+/g, "-");
  link.href = url;
  link.download = `laporan-penjualan-tuku-${period}-${branch}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

async function loadSales() {
  const response = await fetch(DATA_URL);
  if (!response.ok) throw new Error(`Data penjualan tidak dapat dimuat (HTTP ${response.status}).`);
  const data = await response.json();
  if (!Array.isArray(data) || data.some((row) =>
    typeof row.tanggal !== "string" || typeof row.cabang !== "string" ||
    typeof row.produk !== "string" || typeof row.kategori !== "string" ||
    !Number.isFinite(row.jumlah) || !Number.isFinite(row.harga)
  )) {
    throw new Error("Format data penjualan tidak sesuai dengan yang diharapkan.");
  }
  return data;
}

window.addEventListener("hashchange", showView);
window.addEventListener("resize", () => {
  if (sales.length) renderTrend(filteredSales());
});
showView();

elements.month.addEventListener("change", render);
elements.branch.addEventListener("change", render);
elements.reset.addEventListener("click", () => {
  elements.month.value = "all";
  elements.branch.value = "all";
  render();
});
elements.export.addEventListener("click", exportCsv);
document.querySelector("#today-label").textContent = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric"
}).format(new Date());

loadSales()
  .then((data) => {
    sales = data;
    populateFilters(sales);
    render();
    elements.error.hidden = true;
  })
  .catch((error) => {
    elements.error.textContent = `${error.message} Pastikan halaman dibuka melalui server lokal agar file JSON dapat diakses.`;
    elements.error.hidden = false;
    elements.dataPeriod.textContent = "Data belum tersedia";
  });