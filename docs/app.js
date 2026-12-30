function getById(id) {
  return document.getElementById(id);
}

function escapeHtml(value) {
  var text = String(value);
  text = text.replaceAll("&", "&amp;");
  text = text.replaceAll("<", "&lt;");
  text = text.replaceAll(">", "&gt;");
  return text;
}

function average(items, getValue) {
  if (items.length === 0) {
    return null;
  }
  var sum = 0;
  for (var i = 0; i < items.length; i++) {
    sum = sum + getValue(items[i]);
  }
  return sum / items.length;
}

function formatNumber(value) {
  if (value === null || value === undefined) {
    return "—";
  }
  return value.toFixed(2);
}

function getUnique(items) {
  var result = [];
  for (var i = 0; i < items.length; i++) {
    if (result.indexOf(items[i]) === -1) {
      result.push(items[i]);
    }
  }
  return result;
}

function fillSelectOptions(selectId, values) {
  var select = getById(selectId);
  select.replaceChildren();
  for (var i = 0; i < values.length; i++) {
    var option = new Option(values[i], values[i]);
    select.appendChild(option);
  }
}

var data = [];
var rows = [];
var page = 0;
var modelIndex = 8;
var showAllYears = false;

function setMode(isAll) {
  showAllYears = isAll;

  if (isAll) {
    getById("all").setAttribute("aria-pressed", "true");
    getById("test").setAttribute("aria-pressed", "false");
  } else {
    getById("all").setAttribute("aria-pressed", "false");
    getById("test").setAttribute("aria-pressed", "true");
  }

  var years = [];
  for (var i = 0; i < data.length; i++) {
    var y = data[i][1];
    if (isAll || y >= 2010) {
      years.push(y);
    }
  }
  years = getUnique(years);
  years.sort(function (a, b) {
    return a - b;
  });

  var reversedYears = years.slice().reverse();
  fillSelectOptions("start", years);
  fillSelectOptions("end", reversedYears);
  update();
}

function getRowError(row) {
  var pred = row[modelIndex];
  if (pred === null || pred === undefined) {
    return null;
  }
  return Math.abs(row[4] - pred);
}

function chart() {
  var groups = new Map();
  var genres = new Map();

  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    var year = r[1];

    if (!groups.has(year)) {
      groups.set(year, []);
    }
    groups.get(year).push(r);

    var rowGenres = r[2].split("|");
    for (var j = 0; j < rowGenres.length; j++) {
      var g = rowGenres[j];
      if (!genres.has(g)) {
        genres.set(g, []);
      }
      genres.get(g).push(r);
    }
  }

  var years = Array.from(groups.keys());
  years.sort(function (a, b) {
    return a - b;
  });

  var minYear = years[0];
  var maxYear = years[years.length - 1];

  function getX(year) {
    if (minYear === maxYear) {
      return 284;
    }
    return 44 + (476 * (year - minYear)) / (maxYear - minYear);
  }

  function getY(val) {
    return 252 - 22 * val;
  }

  var svg = '<svg viewBox="0 0 560 296" role="img" aria-label="Average audience and predicted ratings by year">';

  for (var z = 0; z <= 10; z = z + 2) {
    var yPos = getY(z);
    svg = svg + '<path stroke="#e5e5e5" d="M37 ' + yPos + 'H535"/><text x="9" y="' + (yPos + 5) + '">' + z + "</text>";
  }

  var lastX = -100;
  for (var i = 0; i < years.length; i++) {
    var t = years[i];
    var xPos = getX(t);
    if (t === maxYear || (xPos - lastX > 55 && getX(maxYear) - xPos > 55)) {
      lastX = xPos;
      svg = svg + '<text x="' + xPos + '" y="280" text-anchor="middle">' + t + "</text>";
    }
  }

  var seriesCols = [4, modelIndex];
  for (var s = 0; s < seriesCols.length; s++) {
    var k = seriesCols[s];
    var pts = [];

    for (var i = 0; i < years.length; i++) {
      var t = years[i];
      var bucket = groups.get(t);
      if (bucket[0][k] !== null && bucket[0][k] !== undefined) {
        var avgVal = average(bucket, function (r) {
          return r[k];
        });
        pts.push([getX(t), getY(avgVal), t, avgVal, bucket.length]);
      }
    }

    var color = k === 4 ? "#215bba" : "#be531a";
    var dash = k === 4 ? "" : 'stroke-dasharray="6 4"';
    var pointStrings = [];
    for (var i = 0; i < pts.length; i++) {
      pointStrings.push(pts[i][0] + "," + pts[i][1]);
    }

    svg = svg + '<polyline fill="none" stroke="' + color + '" stroke-width="3" ' + dash + ' points="' + pointStrings.join(" ") + '"/>';

    var radius = pts.length > 25 ? 3 : 5;
    var label = k === 4 ? "Audience" : "Model";

    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      svg = svg + '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + radius + '" fill="' + color + '"><title>' + p[2] + " • " + label + " " + formatNumber(p[3]) + " (" + p[4] + " films)</title></circle>";
    }
  }

  var trendEl = getById("trend");
  if (years.length > 0) {
    trendEl.innerHTML = svg + "</svg>";
  } else {
    trendEl.innerHTML = "No films match these filters.";
  }

  var genreEntries = Array.from(genres.entries());
  genreEntries.sort(function (a, b) {
    return b[1].length - a[1].length;
  });
  var topGenres = genreEntries.slice(0, 8);

  var barsHtml = "";
  for (var i = 0; i < topGenres.length; i++) {
    var g = topGenres[i][0];
    var v = topGenres[i][1];
    var score = average(v, function (r) {
      return r[4];
    });
    var widthPct = score * 10;
    barsHtml = barsHtml + '<div class="bar" title="' + v.length + ' films"><span>' + escapeHtml(g) + '</span><div><i style="width:' + widthPct + '%"></i></div><b>' + formatNumber(score) + "</b></div>";
  }
  getById("bars").innerHTML = barsHtml;
}

function list() {
  var pageSize = 12;
  var pages = Math.ceil(rows.length / pageSize);
  var startIdx = page * pageSize;
  var pageRows = rows.slice(startIdx, startIdx + pageSize);

  var html = "";
  for (var i = 0; i < pageRows.length; i++) {
    var r = pageRows[i];
    var errVal = getRowError(r);
    var errClass = errVal >= 1 ? "err" : "";
    var genresText = escapeHtml(r[2].replaceAll("|", ", "));
    var titleText = escapeHtml(r[0]);

    html = html +
      "<tr>" +
      '<td><div class="entry">' + poster(r, "mini") + '<div><a target="_blank" rel="noopener" href="https://www.imdb.com/title/' + r[5] + '/">' + titleText + '</a><button data-match="' + r[5] + '">Compare</button></div></div></td>' +
      "<td>" + r[1] + "</td>" +
      "<td>" + genresText + "</td>" +
      "<td>" + r[3] + "</td>" +
      "<td>" + r[4].toFixed(1) + "</td>" +
      "<td>" + formatNumber(r[modelIndex]) + "</td>" +
      '<td class="' + errClass + '">' + formatNumber(errVal) + "</td>" +
      "</tr>";
  }

  if (html === "") {
    html = '<tr><td colspan="7">No matches. Try resetting the filters.</td></tr>';
  }

  getById("list").innerHTML = html;

  var pageText = pages > 0 ? "Page " + (page + 1) + " of " + pages : "0 films";
  getById("page").textContent = pageText;
  getById("prev").disabled = page === 0;
  getById("next").disabled = page + 1 >= pages;
}

function update() {
  page = 0;
  modelIndex = Number(getById("model").value);

  var term = getById("search").value.toLowerCase().trim();
  var selectedGenre = getById("genre").value;
  var startYear = Number(getById("start").value);
  var endYear = Number(getById("end").value);

  var filtered = [];
  for (var i = 0; i < data.length; i++) {
    var r = data[i];
    var yearOk = r[1] >= startYear && r[1] <= endYear;
    var nameOk = r[0].toLowerCase().indexOf(term) !== -1;
    var genreList = r[2].split("|");
    var genreOk = selectedGenre === "All genres" || genreList.indexOf(selectedGenre) !== -1;

    if (yearOk && nameOk && genreOk) {
      filtered.push(r);
    }
  }
  rows = filtered;

  var testRows = [];
  for (var i = 0; i < rows.length; i++) {
    var pred = rows[i][modelIndex];
    if (pred !== null && pred !== undefined) {
      testRows.push(rows[i]);
    }
  }

  var sortMode = getById("sort").value;
  rows.sort(function (a, b) {
    if (sortMode === "year") {
      return b[1] - a[1];
    }
    if (sortMode === "name") {
      return a[0].localeCompare(b[0]);
    }
    if (sortMode === "rating") {
      return b[4] - a[4];
    }

    var aNull = a[modelIndex] === null || a[modelIndex] === undefined ? 1 : 0;
    var bNull = b[modelIndex] === null || b[modelIndex] === undefined ? 1 : 0;
    if (aNull !== bNull) {
      return aNull - bNull;
    }

    var direction = sortMode === "big" ? -1 : 1;
    return direction * (getRowError(a) - getRowError(b));
  });

  var statsItems = [
    ["Selected films", rows.length.toLocaleString("en-US")],
    ["Audience average", formatNumber(average(rows, function (r) { return r[4]; }))],
    ["Model average", formatNumber(average(testRows, function (r) { return r[modelIndex]; }))],
    ["Mean absolute error", formatNumber(average(testRows, getRowError))]
  ];

  var statsHtml = "";
  for (var i = 0; i < statsItems.length; i++) {
    statsHtml = statsHtml + "<div><span>" + statsItems[i][0] + "</span><b>" + statsItems[i][1] + "</b></div>";
  }
  getById("stats").innerHTML = statsHtml;

  getById("info").textContent =
    "Historical IMDb scores. Model metrics cover " +
    testRows.length.toLocaleString("en-US") +
    " selected test films from 2010–2016. Earlier films were used for training.";

  getById("export").disabled = rows.length === 0;

  chart();
  list();
}

function csvEscape(val) {
  var str = val === null || val === undefined ? "" : String(val);
  if (/^[=+@-]/.test(str)) {
    str = "'" + str;
  }
  str = str.replaceAll('"', '""');
  return '"' + str + '"';
}

var catalogue = fetch("data.json")
  .then(function (response) {
    return response.json();
  })
  .then(function (loadedData) {
    data = loadedData;

    var allGenres = [];
    for (var i = 0; i < data.length; i++) {
      var parts = data[i][2].split("|");
      for (var j = 0; j < parts.length; j++) {
        allGenres.push(parts[j]);
      }
    }
    var uniqueGenres = getUnique(allGenres);
    uniqueGenres.sort();
    uniqueGenres.unshift("All genres");
    fillSelectOptions("genre", uniqueGenres);

    getById("test").onclick = function () {
      setMode(false);
    };
    getById("all").onclick = function () {
      setMode(true);
    };

    var filterIds = ["genre", "sort", "model", "search", "start", "end"];
    for (var i = 0; i < filterIds.length; i++) {
      (function (controlId) {
        getById(controlId).oninput = function () {
          var startVal = Number(getById("start").value);
          var endVal = Number(getById("end").value);
          if (startVal > endVal) {
            if (controlId === "start") {
              getById("end").value = getById("start").value;
            } else {
              getById("start").value = getById("end").value;
            }
          }
          update();
        };
      })(filterIds[i]);
    }

    getById("reset").onclick = function () {
      getById("search").value = "";
      getById("genre").selectedIndex = 0;
      getById("model").selectedIndex = 0;
      getById("sort").selectedIndex = 0;
      setMode(false);
    };

    getById("prev").onclick = function () {
      page = page - 1;
      list();
    };

    getById("next").onclick = function () {
      page = page + 1;
      list();
    };

    getById("learn").onclick = function () {
      getById("method").open = true;
    };

    getById("export").onclick = function () {
      var modelSelect = getById("model");
      var modelName = modelSelect.options[modelSelect.selectedIndex].text;

      var lines = [];
      lines.push([
        csvEscape("Title"),
        csvEscape("Year"),
        csvEscape("Genres"),
        csvEscape("Runtime"),
        csvEscape("Rating"),
        csvEscape("IMDb ID"),
        csvEscape(modelName),
        csvEscape("Absolute error")
      ].join(","));

      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        var errVal = getRowError(r);
        var formattedErr = errVal === null ? "" : formatNumber(errVal);
        var line = [
          csvEscape(r[0]),
          csvEscape(r[1]),
          csvEscape(r[2]),
          csvEscape(r[3]),
          csvEscape(r[4]),
          csvEscape(r[5]),
          csvEscape(r[modelIndex]),
          csvEscape(formattedErr)
        ].join(",");
        lines.push(line);
      }

      var csvContent = lines.join("\r\n");
      var blob = new Blob(["\ufeff" + csvContent], { type: "text/csv;charset=utf-8" });
      var url = URL.createObjectURL(blob);

      var link = document.createElement("a");
      link.href = url;
      link.download = "film-ratings.csv";
      link.click();

      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
    };

    setMode(false);
    return loadedData;
  })
  .catch(function (error) {
    getById("stats").textContent = "Unable to load film data. Reload this page.";
    console.error(error);
    return [];
  });