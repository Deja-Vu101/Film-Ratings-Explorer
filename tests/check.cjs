const assert = require('node:assert/strict');
const engine = require('../docs/engine.js');
const data = require('../docs/data.json');
const models = require('../docs/models.json');

const ratings = engine.ratings;
const related = engine.related;
const picks = engine.picks;

assert.equal(data.length, 4798);

let count = 0;
for (let i = 0; i < data.length; i++) {
  const row = data[i];
  const title = row[0];
  const year = row[1];
  const genres = row[2];
  const minutes = row[3];
  const score = row[4];
  const id = row[5];
  const expected = row.slice(6);

  if (year < 2010) {
    continue;
  }

  const genreList = genres.split('|');
  const predictions = ratings(models, genreList, year, minutes);

  assert.equal(predictions.length, 4);

  for (let j = 0; j < predictions.length; j++) {
    const value = predictions[j];
    const diff = Math.abs(value - expected[j]);
    const isOk = diff < 0.000051;
    assert.ok(isOk, title);
  }

  count = count + 1;
}

assert.equal(count, 1438);

const results = picks(data, 'Comedy', 110, 7);
assert.ok(results.length > 0);
for (let i = 0; i < results.length; i++) {
  const r = results[i];
  const hasComedy = r[2].split('|').includes('Comedy');
  const okMinutes = r[3] <= 110;
  const okScore = r[4] >= 7;
  assert.ok(hasComedy && okMinutes && okScore);
}

const similar = related(data, ['Sci-Fi'], 2014, 169, 'tt0816692');
assert.equal(similar.length, 4);
for (let i = 0; i < similar.length; i++) {
  const r = similar[i];
  assert.ok(r[5] !== 'tt0816692' && r[2].includes('Sci-Fi'));
}

console.log('Passed: 4 predictions per test film, genre filters and recommendations.');