const assert = require('node:assert/strict');
const E = require('./engine.js');
const F = require('./focus-engine.js');
const T = require('./trails-engine.js');

const profile = T.upgrade(E.blank());
const progress = F.progressFor(profile);
const opts = {today: 100, random: () => 0};
const answers = question => question.fields.map(field => field.answer);
assert.deepEqual(progress.tables, [2, 3, 4, 5, 10]);
assert.deepEqual(F.tablesFor([12, 3, 3, -1, '5']), [3, 12]);
assert.deepEqual(F.tablesFor([]), F.DEFAULT_TABLES);

const round = new F.Session(profile, progress, 'bridge', opts);
const first = round.next();
assert.equal(round.next(), first);
assert.equal(round.finish(), null);
assert.equal(round.answer([first.fields[0].answer + .5]), null);
assert.equal(round.answer([0], false).outcome, 'review');
assert.equal(profile.facts[first.key].correct, 0);
assert.equal(progress.facts[first.key].days, 0);
const second = round.next();
assert.equal(round.answer(answers(second), true).outcome, 'supported');
assert.equal(profile.facts[second.key].stage, 0);
for (let i = 0; i < 2; i++) {
  const card = round.next();
  assert.notEqual(card.key, first.key);
  round.answer(answers(card), false);
}
const retry = round.next();
assert.equal(retry.retry, true);
assert.equal(retry.key, first.key);
assert.equal(retry.a, first.b);
assert.equal(round.answer(answers(retry), false).outcome, 'recalled');
assert.equal(progress.facts[first.key].days, 0, 'a same-day retry cannot create recall credit');
assert.equal(profile.facts[first.key].stage, 0);

function complete(session) {
  let card;
  while ((card = session.next())) session.answer(answers(card), false);
  return session.finish();
}

const result = complete(round);
assert.equal(result.total, 8);
assert.equal(result.partEarned, true);
assert.deepEqual(result.helped, [second.key]);
assert.deepEqual(result.missed, [first.key]);
assert.deepEqual(result.recovered, [first.key, second.key]);
assert.deepEqual(result.applications.map(r => r.question.name), ['Equal groups', 'The ×9 shortcut']);
assert.equal(progress.projects.bridge, 1);
assert.equal(round.finish(), result);
assert.equal(complete(new F.Session(profile, progress, 'lanterns', opts)).partEarned, false);
assert.equal(progress.projects.lanterns, 0);
assert.equal(profile.coins, 0);

const reloaded = JSON.parse(JSON.stringify(profile));
const saved = F.progressFor(reloaded);
const next = new F.Session(reloaded, saved, 'lanterns', {...opts, today: 101});
assert.ok(next.questions.some(q => q.key === first.key));
assert.ok(next.questions.some(q => q.key === second.key));
const nextResult = complete(next);
assert.equal(saved.facts[first.key].days, 1);
assert.equal(saved.facts[second.key].days, 1);
assert.equal(nextResult.partEarned, true);
assert.equal(saved.projects.lanterns, 1);
const third = new F.Session(reloaded, saved, 'bridge', {...opts, today: 102});
assert.ok(third.questions.some(q => q.key === first.key));
complete(third);
assert.ok(F.remembered(saved).includes(first.key));
assert.equal(saved.projects.bridge, 2);

const other = T.upgrade(E.blank());
const isolated = F.progressFor(other);
assert.deepEqual(isolated.projects, {bridge: 0, lanterns: 0});
assert.deepEqual(F.remembered(isolated), []);
isolated.tables = [12];
const oneTable = new F.Session(other, isolated, 'lanterns', opts);
assert.equal(new Set(oneTable.questions.map(c => c.key)).size, 8);
assert.ok(oneTable.questions.every(c => c.a === 12 || c.b === 12));
assert.deepEqual(complete(oneTable).applications[0].question.fields.map(f => f.label), ['Full posts', 'Lanterns left']);
console.log('Focus targeting, spaced retries, hints, next-day recall, checkpoints and per-runner saving passed');
