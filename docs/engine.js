function ratings(model, genres, year, runtime) {
  var genreFeatures = model.features.slice(0, model.features.length - 2);
  var x = [];

  for (var i = 0; i < genreFeatures.length; i++) {
    var g = genreFeatures[i];
    if (genres.indexOf(g) !== -1) {
      x.push(1);
    } else {
      x.push(0);
    }
  }
  x.push(year);
  x.push(runtime);

  function traverse(tree) {
    var node = tree[0];
    while (typeof node !== "number") {
      var featureIndex = node[0];
      var threshold = node[1];
      var leftChild = node[2];
      var rightChild = node[3];

      if (x[featureIndex] <= threshold) {
        node = tree[leftChild];
      } else {
        node = tree[rightChild];
      }
    }
    return node;
  }

  var meanPred = model.mean;

  var bias = model.ridge[0];
  var weights = model.ridge[1];
  var ridgePred = bias;
  for (var i = 0; i < weights.length; i++) {
    ridgePred = ridgePred + weights[i] * x[i];
  }

  var forestSum = 0;
  for (var i = 0; i < model.forest.length; i++) {
    forestSum = forestSum + traverse(model.forest[i]);
  }
  var forestPred = forestSum / model.forest.length;

  var initVal = model.boost[0];
  var rate = model.boost[1];
  var trees = model.boost[2];
  var boostPred = initVal;
  for (var i = 0; i < trees.length; i++) {
    boostPred = boostPred + rate * traverse(trees[i]);
  }

  return [meanPred, ridgePred, forestPred, boostPred];
}

function related(data, tags, year, runtime, skip) {
  var scored = [];

  for (var i = 0; i < data.length; i++) {
    var r = data[i];
    if (skip === r[5]) {
      continue;
    }

    var rowGenres = r[2].split("|");
    var shared = 0;
    for (var j = 0; j < rowGenres.length; j++) {
      if (tags.indexOf(rowGenres[j]) !== -1) {
        shared = shared + 1;
      }
    }

    if (shared === 0) {
      continue;
    }

    var unionCount = rowGenres.length + tags.length - shared;
    var genreSim = shared / unionCount;
    var runtimeDiff = Math.abs(r[3] - runtime);
    var yearDiff = Math.abs(r[1] - year);

    var sim =
      0.68 * genreSim +
      0.20 * Math.exp(-runtimeDiff / 35) +
      0.12 * Math.exp(-yearDiff / 15);

    scored.push({ r: r, sim: sim });
  }

  scored.sort(function (a, b) {
    return b.sim - a.sim;
  });

  var topFour = scored.slice(0, 4);
  var result = [];
  for (var i = 0; i < topFour.length; i++) {
    result.push(topFour[i].r);
  }
  return result;
}

function picks(data, genre, limit, min) {
  var filtered = [];

  for (var i = 0; i < data.length; i++) {
    var r = data[i];
    var genresList = r[2].split("|");
    var genreOk = !genre || genresList.indexOf(genre) !== -1;
    var limitOk = r[3] <= limit;
    var minOk = r[4] >= min;
    var runtimeOk = r[3] >= 55;

    if (genreOk && limitOk && minOk && runtimeOk) {
      filtered.push(r);
    }
  }

  filtered.sort(function (a, b) {
    return b[4] - a[4];
  });

  return filtered;
}

if (typeof module !== "undefined") {
  module.exports = {
    ratings: ratings,
    related: related,
    picks: picks
  };
}