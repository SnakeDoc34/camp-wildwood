(function (root) {
  'use strict';

  const E = typeof module !== 'undefined' ? require('./engine.js') : root.MeadowEngine;
  const TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  const DEFAULT_TABLES = [2, 3, 4, 5, 10];
  const ROUTES = ['bridge', 'lanterns'];
  const OUTCOMES = ['recalled', 'supported', 'review'];
  const ROUND_FACTS = 8;
  const MAX_RETRIES = 3;
  const PROJECT_PARTS = 3;
  const FACT_KEY = /^(?:[2-9]|1[0-2])x(?:[2-9]|1[0-2])$/;

  function tablesFor(values) {
    const selected = TABLES.filter(table => Array.isArray(values) && values.includes(table));
    return selected.length ? selected : [...DEFAULT_TABLES];
  }

  // Keep this evidence separate from the multiple-choice and older runner records.
  function progressFor(profile) {
    const saved = profile.trail.focus;
    const amount = route => Math.min(PROJECT_PARTS, Math.max(0, Number(saved?.projects?.[route]) || 0));
    const facts = {};
    for (const [key, value] of Object.entries(saved?.facts || {})) {
      if (!FACT_KEY.test(key) || !Number.isInteger(value?.day) || !OUTCOMES.includes(value.outcome)) continue;
      facts[key] = {day: value.day, outcome: value.outcome, days: [1, 2].includes(value.days) ? value.days : 0};
    }
    return profile.trail.focus = {
      tables: tablesFor(saved?.tables),
      facts,
      projects: {bridge: Math.floor(amount('bridge')), lanterns: Math.floor(amount('lanterns'))},
      lastProjectDay: Number.isInteger(saved?.lastProjectDay) ? saved.lastProjectDay : null
    };
  }

  function remembered(progress) {
    return Object.entries(progress.facts).filter(([, row]) => row.days >= 2).map(([key]) => key);
  }

  function reviewFacts(progress, tables = progress.tables) {
    return Object.entries(progress.facts)
      .filter(([key, row]) => row.days < 2 && key.split('x').some(factor => tables.includes(Number(factor))))
      .sort(([, a], [, b]) => (a.days - b.days) || (b.day - a.day))
      .map(([key]) => key);
  }

  function chooseFacts(profile, progress, tables, today, random) {
    const pool = E.factsFor(tables).filter(fact => fact.b >= 2);
    // Focus only uses factors 2–12, so reverse variants from an earlier review share a record.
    const shuffled = pool.map(fact => ({fact, order: random()})).sort((a, b) => a.order - b.order).map(item => item.fact);
    const trouble = shuffled.filter(({key}) => progress.facts[key]?.days === 0);
    const followup = shuffled.filter(({key}) => progress.facts[key]?.days === 1 && progress.facts[key].day < today);
    const due = shuffled.filter(({key}) => profile.facts[key] && profile.facts[key].due <= today);
    const known = shuffled.filter(({key}) => progress.facts[key]?.days >= 2 || profile.facts[key]?.stage >= 2);
    const fresh = shuffled.filter(({key}) => !progress.facts[key] && !profile.facts[key]);
    const chosen = [];
    function take(list, limit) {
      let added = 0;
      for (const fact of list) {
        if (added >= limit || chosen.length >= ROUND_FACTS) break;
        if (chosen.some(item => item.key === fact.key)) continue;
        chosen.push(fact);
        added++;
      }
    }
    // Open with a familiar fact when one is available, then mix in specific review targets.
    take(known, 1);
    take([...trouble, ...followup, ...due], 4);
    take(fresh, 2);
    take(known, 1);
    take([...trouble, ...followup, ...due, ...shuffled], ROUND_FACTS);
    return chosen;
  }

  function strategy(a, b) {
    const [small, large] = [a, b].sort((x, y) => x - y);
    if (a === 9 || b === 9) {
      const n = a === 9 ? b : a;
      return 'Use ten groups and take away one. Think ' + n + ' × 10 − ' + n + '.';
    }
    if (a === 10 || b === 10) return 'Think of ' + (a === 10 ? b : a) + ' groups of ten.';
    if (small === 2) return 'Double ' + large + '. Think ' + large + ' + ' + large + '.';
    if (small === 3) return 'Double ' + large + ', then add one more group of ' + large + '.';
    if (small === 4) return 'Double ' + large + ', then double that result.';
    if (a === 5 || b === 5) return 'Take half of ' + (a === 5 ? b : a) + ' groups of ten.';
    return 'Use one group fewer: ' + (small - 1) + ' × ' + large + ', then add ' + large + '.';
  }

  function factQuestion(fact, retry = false) {
    const a = retry ? fact.b : fact.a;
    const b = retry ? fact.a : fact.b;
    return {
      kind: 'fact', key: fact.key, a, b, retry,
      prompt: a + ' × ' + b + ' = ?',
      fields: [{label: 'Product', answer: a * b}],
      tip: strategy(a, b),
      solution: a + ' × ' + b + ' = ' + a * b + '.'
    };
  }

  function checkpoints(route, today, tables) {
    const rotation = ((today % 4) + 4) % 4;
    const a = tables[today % tables.length] || tables[0];
    const b = [4, 6, 7, 5][rotation];
    const leftover = a - 1;
    const remainder = {
      kind: 'application', name: 'Remainders',
      prompt: 'You have ' + (a * b + leftover) + ' lanterns. Each post holds ' + a + '. How many posts can you fill, and how many lanterns are left?',
      fields: [{label: 'Full posts', answer: b}, {label: 'Lanterns left', answer: leftover}],
      tip: 'Find the largest multiple of ' + a + ' that fits. Then subtract it from ' + (a * b + leftover) + '.',
      solution: b + ' × ' + a + ' = ' + (a * b) + ', with ' + leftover + ' left over.'
    };
    const bridge = {
      kind: 'application', name: 'Equal groups',
      prompt: 'The bridge needs ' + a + ' rows of ' + b + ' planks. How many planks do you need in all?',
      fields: [{label: 'Planks in all', answer: a * b}],
      array: {rows: a, columns: b},
      tip: 'Picture ' + a + ' equal rows. Put ' + b + ' planks in every row.',
      solution: a + ' × ' + b + ' = ' + (a * b) + ' planks.'
    };
    const n = [6, 7, 8, 4][rotation];
    const nines = {
      kind: 'application', name: 'The ×9 shortcut',
      prompt: 'There are ' + n + ' bags with 9 trail markers in each. Use ten per bag and take one from every bag. How many markers are there?',
      fields: [{label: 'Trail markers', answer: n * 9}],
      tip: 'Start with ' + (n * 10) + ' markers. Take back ' + n + ', one from each bag.',
      solution: n + ' × 10 − ' + n + ' = ' + (n * 9) + '.'
    };
    const missing = {
      kind: 'application', name: 'Missing factor',
      prompt: a + ' × ? = ' + a * b,
      fields: [{label: 'Missing number', answer: b}],
      tip: 'Count by ' + a + ' until you reach ' + (a * b) + '. How many groups did you count?',
      solution: a + ' × ' + b + ' = ' + (a * b) + '.'
    };
    const compare = {
      kind: 'application', name: 'Times as many',
      prompt: 'The lower trail has ' + b + ' benches. The upper trail has ' + a + ' times as many. How many benches are on both trails together?',
      fields: [{label: 'Benches in all', answer: a * b + b}],
      tip: 'Multiply to find the upper trail’s benches. Then add the benches from the lower trail.',
      solution: a + ' × ' + b + ' + ' + b + ' = ' + (a * b + b) + ' benches.'
    };
    return [route === 'bridge' ? bridge : remainder, [nines, missing, route === 'bridge' ? remainder : nines, compare][rotation]];
  }

  function recordFact(profile, progress, question, today, outcome, correct) {
    const previous = progress.facts[question.key];
    const newDay = !previous || previous.day < today;
    let days = previous?.days || 0;
    if (outcome !== 'recalled') days = 0;
    else if (newDay) days = Math.min(2, days + 1);
    const effectiveOutcome = outcome === 'recalled' && !newDay && days === 0 ? previous.outcome : outcome;
    progress.facts[question.key] = {day: today, outcome: effectiveOutcome, days};

    const shared = E.record(profile, question.key);
    shared.attempts++;
    shared.lastDay = today;
    if (outcome === 'recalled') {
      shared.correct++;
      if (newDay && shared.lastAdvance !== today && shared.due <= today) {
        shared.stage = Math.min(5, shared.stage + 1);
        shared.lastAdvance = today;
        shared.due = today + E.INTERVALS[shared.stage];
      }
    } else {
      if (!correct) {
        shared.lapses++;
        shared.stage = Math.max(0, shared.stage - 1);
      }
      shared.due = today;
    }
  }

  class Session {
    constructor(profile, progress, route, {today = E.day(), random = Math.random} = {}) {
      this.profile = profile;
      this.progress = progress;
      this.route = route === 'lanterns' ? 'lanterns' : 'bridge';
      this.today = today;
      this.startedWith = new Set(remembered(progress));
      this.questions = chooseFacts(profile, progress, progress.tables, today, random).map(fact => factQuestion(fact));
      this.checkpoints = checkpoints(this.route, today, progress.tables);
      this.retries = [];
      this.retriesQueued = 0;
      this.factAnswers = 0;
      this.results = [];
      this.current = null;
      this.finished = null;
    }

    next() {
      if (this.current) return this.current;
      const ready = this.retries.findIndex(item => item.after <= this.factAnswers);
      if (ready >= 0) this.current = this.retries.splice(ready, 1)[0].question;
      else this.current = this.questions.shift() || this.checkpoints.shift() || null;
      return this.current;
    }

    answer(values, hinted) {
      const question = this.current;
      if (!question || values.length !== question.fields.length || values.some(value => !Number.isInteger(value) || value < 0 || value > 999)) return null;
      this.current = null;
      const correct = question.fields.every((field, index) => field.answer === values[index]);
      const outcome = correct ? (hinted ? 'supported' : 'recalled') : 'review';
      const result = {question, outcome, correct};
      this.results.push(result);

      if (question.kind === 'fact') {
        this.factAnswers++;
        recordFact(this.profile, this.progress, question, this.today, outcome, correct);
        if (outcome !== 'recalled' && !question.retry && this.retriesQueued < MAX_RETRIES && this.questions.length >= 3) {
          this.retries.push({question: factQuestion(question, true), after: this.factAnswers + 3});
          this.retriesQueued++;
        }
      }
      return result;
    }

    finish() {
      if (this.finished) return this.finished;
      if (this.current || this.questions.length || this.retries.length || this.checkpoints.length) return null;
      const partEarned = (this.progress.lastProjectDay === null || this.progress.lastProjectDay < this.today) &&
        this.progress.projects[this.route] < PROJECT_PARTS;
      if (partEarned) {
        this.progress.lastProjectDay = this.today;
        this.progress.projects[this.route]++;
      }
      const firstTries = this.results.filter(({question}) => question.kind === 'fact' && !question.retry);
      const highlights = firstTries.filter(({outcome}) => outcome === 'recalled').map(({question}) => question.key);
      const helped = firstTries.filter(({outcome}) => outcome === 'supported').map(({question}) => question.key);
      const missed = firstTries.filter(({outcome}) => outcome === 'review').map(({question}) => question.key);
      const recovered = this.results.filter(({outcome, question}) => question.retry && outcome === 'recalled').map(({question}) => question.key);
      const applications = this.results.filter(({question}) => question.kind === 'application');
      const newBlooms = remembered(this.progress).filter(key => !this.startedWith.has(key));
      this.finished = {partEarned, highlights, helped, missed, recovered, applications, newBlooms, total: firstTries.length};
      return this.finished;
    }
  }

  const api = {TABLES, DEFAULT_TABLES, ROUTES, PROJECT_PARTS, tablesFor, progressFor, remembered, reviewFacts, Session};
  if (typeof module !== 'undefined') module.exports = api;
  else root.FocusMath = api;
})(typeof window !== 'undefined' ? window : globalThis);
