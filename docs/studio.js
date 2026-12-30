var localCoversList = [
  "tt0816692", "tt3659388", "tt1375666", "tt1454468",
  "tt0468569", "tt0133093", "tt0482571", "tt0111161",
  "tt2096673", "tt0068646", "tt2278388", "tt0245429",
  "tt0120591", "tt1440129", "tt1430132", "tt0296572"
];

function hasLocalCover(imdbId) {
  return localCoversList.indexOf(imdbId) !== -1;
}

function poster(row, size) {
  if (size === undefined) {
    size = "";
  }
  var imdbId = row[5];
  var title = row[0];
  var url = "";

  if (hasLocalCover(imdbId)) {
    url = "posters/" + imdbId + ".jpg";
  } else {
    url = "https://images.metahub.space/poster/medium/" + imdbId + "/img";
  }

  return (
    '<div class="poster ' + size + '">' +
    "<span>" + escapeHtml(title) + "</span>" +
    '<img loading="lazy" referrerpolicy="no-referrer" alt="" src="' + url + '">' +
    "</div>"
  );
}

document.addEventListener(
  "error",
  function (event) {
    var target = event.target;
    if (target && target.matches && target.matches(".poster img")) {
      if (target.parentNode) {
        target.parentNode.removeChild(target);
      }
    }
  },
  true
);

window.addEventListener("DOMContentLoaded", function () {
  var viewButtons = Array.prototype.slice.call(document.querySelectorAll("#views button"));

  function go(viewName) {
    for (var i = 0; i < viewButtons.length; i++) {
      var btn = viewButtons[i];
      var btnView = btn.getAttribute("data-view");
      var isActive = btnView === viewName;

      if (isActive) {
        btn.setAttribute("aria-pressed", "true");
      } else {
        btn.setAttribute("aria-pressed", "false");
      }

      getById(btnView).hidden = !isActive;
    }

    if (viewName !== "explore") {
      getById("export").hidden = true;
    } else {
      getById("export").hidden = false;
    }
  }

  for (var i = 0; i < viewButtons.length; i++) {
    (function (btn) {
      btn.onclick = function () {
        go(btn.getAttribute("data-view"));
      };
    })(viewButtons[i]);
  }

  catalogue.then(function (loadedCatalogue) {
    var D = loadedCatalogue;
    if (!D || D.length === 0) {
      getById("load").textContent = "The catalogue could not load. Please reload.";
      return;
    }

    var byId = new Map();
    for (var i = 0; i < D.length; i++) {
      byId.set(D[i][5], D[i]);
    }

    var sorted = D.slice().sort(function (a, b) {
      return a[0].localeCompare(b[0]);
    });

    fetch("models.json")
      .then(function (response) {
        return response.json();
      })
      .then(function (models) {
        getById("load").hidden = true;

        var priority = [
          "Action", "Adventure", "Sci-Fi", "Thriller", "Drama",
          "Comedy", "Romance", "Horror", "Animation", "Crime"
        ];
        var combinedGenres = priority.concat(models.features.slice(0, models.features.length - 2));
        var genres = getUnique(combinedGenres);

        var chipsHtml = "";
        for (var i = 0; i < genres.length; i++) {
          var g = genres[i];
          chipsHtml =
            chipsHtml +
            "<label><input type=\"checkbox\" value=\"" + escapeHtml(g) + "\"><span>" + escapeHtml(g) + "</span></label>";
        }
        getById("chips").innerHTML = chipsHtml;

        var checks = Array.prototype.slice.call(getById("chips").querySelectorAll("input"));

        function card(r, modelCol) {
          var hasModelCol = modelCol !== null && modelCol !== undefined;
          var scoreHtml = "";

          if (hasModelCol) {
            if (r[modelCol] === null || r[modelCol] === undefined) {
              scoreHtml = "<p>Training film. No test prediction.</p>";
            } else {
              var absErr = Math.abs(r[4] - r[modelCol]);
              scoreHtml =
                "<p>Prediction <b>" + formatNumber(r[modelCol]) + "</b></p>" +
                "<p>Absolute error <b>" + formatNumber(absErr) + "</b></p>";
            }
          }

          var attrName = hasModelCol ? "data-try" : "data-match";
          var btnText = hasModelCol ? "Try these inputs" : "Compare";
          var genresFormatted = escapeHtml(r[2].replaceAll("|", ", "));

          return (
            '<div class="film">' +
            poster(r, "") +
            "<div>" +
            '<h3><a target="_blank" rel="noopener" href="https://www.imdb.com/title/' + r[5] + '/">' + escapeHtml(r[0]) + "</a></h3>" +
            "<p>" + r[1] + " · " + r[3] + " min</p>" +
            "<p>" + genresFormatted + "</p>" +
            '<span class="rating">★ ' + r[4].toFixed(1) + " / 10</span>" +
            scoreHtml +
            "<br>" +
            "<button " + attrName + '="' + r[5] + '">' + btnText + "</button>" +
            "</div>" +
            "</div>"
          );
        }

        var seed = null;
        var activeSeed = null;

        function predict() {
          var tags = [];
          for (var i = 0; i < checks.length; i++) {
            if (checks[i].checked) {
              tags.push(checks[i].value);
            }
          }

          var year = Number(getById("py").value);
          var rt = Number(getById("pr").value);
          var k = Number(getById("pm").value);

          if (tags.length === 0) {
            getById("err").textContent = "Select at least one genre.";
            return;
          }
          getById("err").textContent = "";

          var preds = ratings(models, tags, year, rt);
          var names = ["Mean baseline", "Ridge regression", "Random forest", "Gradient boosting"];

          var original = null;
          if (seed) {
            var sameYear = seed[1] === year;
            var sameRuntime = seed[3] === rt;
            var seedGenres = seed[2].split("|").sort().join(",");
            var tagGenres = tags.slice().sort().join(",");
            if (sameYear && sameRuntime && seedGenres === tagGenres) {
              original = seed;
            }
          }
          activeSeed = original;

          var infoText = "";
          if (original) {
            if (year < 2010) {
              infoText = escapeHtml(original[0]) + " (" + year + ") · Audience " + original[4].toFixed(1) + " · Training film";
            } else {
              var errVal = Math.abs(original[4] - preds[k]);
              infoText = escapeHtml(original[0]) + " (" + year + ") · Audience " + original[4].toFixed(1) + " · Error " + formatNumber(errVal);
            }
          } else {
            infoText = "Custom film · " + year + " · " + rt + " min";
          }

          var rowsOrder = [2, 3, 1];
          var rowsHtml = "";
          for (var i = 0; i < rowsOrder.length; i++) {
            var idx = rowsOrder[i];
            var focusClass = k === idx ? "focus" : "";
            rowsHtml =
              rowsHtml +
              '<div class="row ' + focusClass + '"><span>' + names[idx] + "</span><b>" + formatNumber(preds[idx]) + "</b></div>";
          }

          var periodNote = "";
          if (year > 2016) {
            periodNote = '<p class="notice">Beyond the 2016 data cutoff. This is an illustration, not a validated forecast for this year.</p>';
          } else if (year >= 2010) {
            periodNote = '<p class="muted">The test period covers 2010–2016.</p>';
          } else {
            periodNote = '<p class="notice">This year falls within the training period.</p>';
          }

          getById("score").innerHTML =
            "<strong>" + names[k].toUpperCase() + " ESTIMATE</strong>" +
            '<div class="number">' + formatNumber(preds[k]) + " <span>/ 10</span></div>" +
            "<p>" + infoText + "</p>" +
            '<p class="muted">' + escapeHtml(tags.join(" / ")) + "</p>" +
            rowsHtml +
            '<p class="muted">Models trained on 3,360 films released before 2010. The estimate uses no plot, cast or reviews.</p>' +
            periodNote;

          var skipId = original ? original[5] : undefined;
          var similarList = related(D, tags, year, rt, skipId);
          var similarHtml = "";
          for (var i = 0; i < similarList.length; i++) {
            similarHtml = similarHtml + card(similarList[i], null);
          }
          if (similarHtml === "") {
            similarHtml = "No similar titles in the sample.";
          }
          getById("similar").innerHTML = similarHtml;
        }

        function preset(r) {
          seed = r;
          getById("py").value = r[1];
          getById("pr").value = r[3];
          var filmGenres = r[2].split("|");
          for (var i = 0; i < checks.length; i++) {
            checks[i].checked = filmGenres.indexOf(checks[i].value) !== -1;
          }
          predict();
        }

        getById("predictForm").onsubmit = function (event) {
          event.preventDefault();
          predict();
        };

        getById("predictForm").oninput = function () {
          getById("err").textContent = "Press Predict rating to update the results.";
        };

        getById("pm").onchange = function () {
          if (getById("predictForm").reportValidity()) {
            predict();
          }
        };

        getById("sample").onclick = function () {
          preset(byId.get("tt1375666"));
        };

        function showPair() {
          var filmA = byId.get(getById("one").value);
          var filmB = byId.get(getById("two").value);
          var k = Number(getById("cm").value);

          if (!filmA || !filmB) {
            getById("pair").textContent = "No matches. Try another title.";
            return;
          }
          if (filmA === filmB) {
            getById("pair").textContent = "Select two different films.";
            return;
          }

          var delta = filmA[4] - filmB[4];
          var compareText = "";
          if (delta > 0) {
            compareText = escapeHtml(filmA[0]) + " scores " + formatNumber(Math.abs(delta)) + " points higher.";
          } else if (delta < 0) {
            compareText = escapeHtml(filmB[0]) + " scores " + formatNumber(Math.abs(delta)) + " points higher.";
          } else {
            compareText = "The films have the same audience rating.";
          }

          var runtimeDiff = Math.abs(filmA[3] - filmB[3]);
          getById("pair").innerHTML =
            '<div class="twofilms">' + card(filmA, k) + card(filmB, k) + "</div>" +
            '<p class="comparetext">' + compareText + " Runtime difference: " + runtimeDiff + " min.</p>";
        }

        function fillSelect(selectId, query, selectedVal) {
          var q = query.trim().toLowerCase();
          var matches = [];
          for (var i = 0; i < sorted.length; i++) {
            var r = sorted[i];
            if (r[0].toLowerCase().indexOf(q) !== -1) {
              matches.push(r);
            }
          }

          var options = [];
          for (var i = 0; i < matches.length; i++) {
            var r = matches[i];
            options.push(new Option(r[0] + " (" + r[1] + ")", r[5]));
          }

          var selectEl = getById(selectId);
          selectEl.replaceChildren.apply(selectEl, options);

          if (selectedVal) {
            selectEl.value = selectedVal;
          }
        }

        function compare(idOne, idTwo) {
          getById("q1").value = "";
          getById("q2").value = "";
          fillSelect("one", "", idOne);
          fillSelect("two", "", idTwo);
          showPair();
        }

        var pairInputs = [
          ["q1", "one"],
          ["q2", "two"]
        ];
        for (var i = 0; i < pairInputs.length; i++) {
          (function (pair) {
            var qId = pair[0];
            var selId = pair[1];
            getById(qId).oninput = function () {
              fillSelect(selId, getById(qId).value, null);
              showPair();
            };
            getById(selId).onchange = function () {
              showPair();
            };
          })(pairInputs[i]);
        }

        getById("cm").onchange = function () {
          showPair();
        };

        var genreOptions = [new Option("All genres", "")];
        for (var i = 0; i < genres.length; i++) {
          genreOptions.push(new Option(genres[i], genres[i]));
        }
        var tgSelect = getById("tg");
        tgSelect.replaceChildren.apply(tgSelect, genreOptions);

        var queue = [];
        var offset = 0;

        function choose(refresh) {
          if (refresh) {
            var allPicks = picks(D, getById("tg").value, Number(getById("limit").value), Number(getById("floor").value));
            var curatedIds = [
              "tt0816692", "tt2278388", "tt2096673", "tt0133093",
              "tt1375666", "tt1454468", "tt0482571", "tt3659388"
            ];

            var head = [];
            for (var i = 0; i < curatedIds.length; i++) {
              var candidate = byId.get(curatedIds[i]);
              if (candidate && allPicks.indexOf(candidate) !== -1) {
                head.push(candidate);
              }
            }

            var rest = [];
            for (var i = 0; i < allPicks.length; i++) {
              if (head.indexOf(allPicks[i]) === -1) {
                rest.push(allPicks[i]);
              }
            }

            queue = head.concat(rest);
            offset = 0;
          }

          if (queue.length > 0) {
            getById("count").textContent = queue.length + " matching films. Featured picks first, then highest rated.";
          } else {
            getById("count").textContent = "No matches. Increase your time limit or lower the minimum rating.";
          }

          var sliceRows = queue.slice(offset, offset + 4);
          var picksHtml = "";
          for (var i = 0; i < sliceRows.length; i++) {
            picksHtml = picksHtml + card(sliceRows[i], null);
          }
          getById("picks").innerHTML = picksHtml;
          getById("shuffle").disabled = queue.length <= 4;

          if (offset + 4 >= queue.length) {
            offset = 0;
          } else {
            offset = offset + 4;
          }
        }

        var pickControls = ["tg", "limit", "floor"];
        for (var i = 0; i < pickControls.length; i++) {
          (function (ctrlId) {
            getById(ctrlId).onchange = function () {
              choose(true);
            };
          })(pickControls[i]);
        }

        getById("shuffle").onclick = function () {
          choose(false);
        };

        document.addEventListener("click", function (event) {
          var target = event.target;
          var matchId = target && target.getAttribute ? target.getAttribute("data-match") : null;
          var tryId = target && target.getAttribute ? target.getAttribute("data-try") : null;

          if (matchId) {
            var baseId = activeSeed ? activeSeed[5] : "tt1375666";
            var otherId = baseId;
            if (baseId === matchId) {
              otherId = matchId === "tt0816692" ? "tt1375666" : "tt0816692";
            }
            compare(matchId, otherId);
            go("compare");
            getById("views").scrollIntoView();
          } else if (tryId) {
            preset(byId.get(tryId));
            go("predict");
            getById("views").scrollIntoView();
          }
        });

        compare("tt1375666", "tt0816692");
        choose(true);
        preset(byId.get("tt1375666"));
        go("predict");
      })
      .catch(function (err) {
        getById("load").textContent = "The prediction model is unavailable. Try the other views.";
        console.error(err);
        go("explore");
      });
  });
});