(() => {
  'use strict';

  const F = FocusMath;
  const H = GateHost;
  const ROUTES = {
    bridge: {name: 'Repair the bridge', part: 'bridge section', complete: 'The bridge is open. Look for otter tracks by the creek.'},
    lanterns: {name: 'Light the path', part: 'lantern', complete: 'The lantern path is lit. The fireflies found their way back.'}
  };
  const labels = {recalled: 'Independent', supported: 'With a clue', review: 'Practice again'};
  const outcomes = {recalled: 'You got it!', supported: 'You worked it out!', review: 'Try this strategy.'};
  const factName = key => key.split('x').join(' × ');

  function project(route, amount) {
    return '<div class="focus-project ' + route + '" aria-hidden="true">' +
      Array.from({length: F.PROJECT_PARTS}, (_, i) => '<i class="' + (i < amount ? 'built' : '') + '"></i>').join('') + '</div>';
  }

  function meadow(progress) {
    const facts = F.remembered(progress);
    return '<section class="focus-meadow"><div><h3>Your meadow</h3><p>' +
      (facts.length ? facts.length + ' ' + (facts.length === 1 ? 'fact' : 'facts') + ' recalled on two days.' : 'A fact blooms after you recall it on two days.') +
      '</p></div><div class="focus-flowers" aria-hidden="true">' +
      Array.from({length: Math.max(8, Math.min(facts.length, 14))}, (_, i) =>
        '<span class="' + (i < facts.length ? 'bloomed' : '') + '">' + (i < facts.length ? '✿' : '·') + '</span>'
      ).join('') + '</div></section>';
  }

  function arrayView(array) {
    if (!array) return '';
    return '<div class="focus-array" role="img" aria-label="' + array.rows + ' rows of ' + array.columns +
      ' planks" style="--columns:' + array.columns + '">' +
      Array.from({length: array.rows * array.columns}, () => '<i></i>').join('') + '</div>';
  }

  function open(trigger) {
    if (document.querySelector('#focus-trail')) return;
    const profile = H.profile();
    const progress = F.progressFor(profile);
    const dialog = document.createElement('dialog');
    dialog.id = 'focus-trail';
    dialog.setAttribute('aria-labelledby', 'focus-title');
    const previousPause = H.scene.paused;
    let session;

    function show(title, detail, body) {
      dialog.innerHTML = '<div class="focus-panel"><header class="focus-heading"><div><p>Rivendell Trailblazers</p>' +
        '<h2 id="focus-title" tabindex="-1">' + title + '</h2></div><button type="button" id="focus-close" aria-label="Close Finals Focus">✕</button>' +
        '</header><p class="focus-description">' + detail + '</p>' + body + '</div>';
      dialog.querySelector('#focus-close').onclick = () => dialog.close();
      dialog.scrollTop = 0;
      if (dialog.open) dialog.querySelector('#focus-title').focus({preventScroll: true});
    }

    function setup() {
      const suggested = progress.projects.bridge <= progress.projects.lanterns ? 'bridge' : 'lanterns';
      const targets = F.reviewFacts(progress).slice(0, 5);
      show('Finals Focus', 'Choose a mission. Type your answers at your own pace.', '<form id="focus-start">' +
        '<fieldset class="focus-routes"><legend>Where should we go?</legend><div class="focus-route-grid">' +
        F.ROUTES.map(route => '<label class="focus-route"><input type="radio" name="route" value="' + route + '"' +
          (route === suggested ? ' checked' : '') + '><strong>' + ROUTES[route].name + '</strong>' +
          project(route, progress.projects[route]) + '<span>' + progress.projects[route] + ' of ' + F.PROJECT_PARTS + ' built</span></label>').join('') +
        '</div></fieldset><details class="focus-tables"><summary>Times tables · ' + progress.tables.join(', ') + '</summary>' +
        '<fieldset><legend class="sr-only">Choose at least one times table</legend><div class="focus-table-list">' +
        F.TABLES.map(n => '<label><input type="checkbox" name="table" value="' + n + '"' + (progress.tables.includes(n) ? ' checked' : '') + '> ' + n + '×</label>').join('') +
        '</div></fieldset><p id="focus-error" role="status"></p></details>' +
        (targets.length ? '<p class="focus-review"><strong>Ready for another try</strong> ' + targets.map(factName).join(', ') + '</p>' : '') +
        meadow(progress) + '<button type="submit" class="gold-button">Start mission</button></form>');
      const form = dialog.querySelector('#focus-start');
      const tableControls = [...form.querySelectorAll('[name="table"]')];
      const tableSummary = form.querySelector('summary');
      const error = form.querySelector('#focus-error');
      form.addEventListener('change', () => {
        const list = tableControls.filter(input => input.checked).map(input => input.value);
        tableSummary.textContent = list.length ? 'Times tables · ' + list.join(', ') : 'Times tables · choose at least one';
        error.textContent = '';
      });
      form.onsubmit = event => {
        event.preventDefault();
        const data = new FormData(form);
        const tables = data.getAll('table').map(Number);
        if (!tables.length) {
          error.textContent = 'Choose at least one table to start.';
          form.querySelector('details').open = true;
          tableControls[0].focus();
          return;
        }
        progress.tables = F.tablesFor(tables);
        session = new F.Session(profile, progress, data.get('route'));
        H.save();
        question();
      };
    }

    function question() {
      const card = session.next();
      if (!card) {
        results();
        return;
      }
      const step = card.kind === 'fact' ? (card.retry ? 'Try this fact again' : 'Times tables') : card.name;
      show(step, ROUTES[session.route].name + ' · Question ' + (session.results.length + 1), '<form id="focus-answer">' +
        '<p id="focus-question" class="' + (card.kind === 'fact' ? 'focus-equation' : 'focus-question') + '">' + card.prompt + '</p>' +
        '<div class="focus-fields">' + card.fields.map(({label}, i) =>
          '<label>' + label + '<input name="answer" id="focus-answer-' + i + '" type="text" inputmode="numeric" autocomplete="off" ' +
          'pattern="[0-9]{1,3}" maxlength="3" required aria-describedby="focus-question"></label>').join('') +
        '</div><div id="focus-clue" class="focus-clue" hidden></div><div class="focus-actions">' +
        '<button class="gold-button" type="submit">Check answer</button><button class="outline-button" id="focus-hint" type="button">Show a clue</button>' +
        '</div></form>');
      let hinted = false;
      const form = dialog.querySelector('#focus-answer');
      dialog.querySelector('#focus-hint').onclick = event => {
        hinted = true;
        const clue = dialog.querySelector('#focus-clue');
        clue.innerHTML = '<p>' + card.tip + '</p>' + arrayView(card.array);
        clue.hidden = false;
        clue.setAttribute('tabindex', '-1');
        clue.focus();
        event.currentTarget.disabled = true;
      };
      form.onsubmit = event => {
        event.preventDefault();
        const values = new FormData(form).getAll('answer');
        if (values.some(value => !/^[0-9]{1,3}$/.test(value))) return;
        const result = session.answer(values.map(Number), hinted);
        if (!result) return;
        // Persist the completed mission even if the player closes the last correction.
        session.finish();
        H.save();
        if (result.correct) SoundFX.correct(1);
        else SoundFX.wrong();
        feedback(result);
      };
    }

    function feedback({question: card, correct, outcome}) {
      show(outcomes[outcome], correct ? card.solution : card.tip, '<div class="focus-feedback ' + outcome + '">' +
        (correct ? (card.retry ? '<p>You remembered it on the retry.</p>' : '') :
          '<strong>' + card.solution + '</strong>' + arrayView(card.array)) + '</div>' +
        '<button class="gold-button" id="focus-next">Continue</button>');
      dialog.querySelector('#focus-next').onclick = question;
    }

    function results() {
      const result = session.finish();
      H.save();
      const route = session.route;
      const mission = ROUTES[route];
      const amount = progress.projects[route];
      const achievement = result.partEarned ? 'You added a ' + mission.part + '!' : 'You finished your practice mission.';
      const followup = amount === F.PROJECT_PARTS ? mission.complete : 'Come back another day to build the next piece.';
      const review = [...result.missed, ...result.helped];
      const detailRow = (label, facts) => '<div><dt>' + label + '</dt><dd>' + (facts.length ? facts.map(factName).join(', ') : '—') + '</dd></div>';
      show('Mission complete!', achievement, '<section class="focus-finish">' + project(route, amount) + '<p>' + followup + '</p>' +
        '<p><strong>' + result.highlights.length + ' of ' + result.total + '</strong> facts recalled independently on the first try.</p>' +
        (result.recovered.length ? '<p>Remembered on the retry: <strong>' + result.recovered.map(factName).join(', ') + '</strong>.</p>' : '') +
        (result.newBlooms.length ? '<p>New meadow blooms: <strong>' + result.newBlooms.map(factName).join(', ') + '</strong>.</p>' : '') +
        '</section>' + meadow(progress) + '<details class="focus-report"><summary>Practice notes for grown-ups</summary><dl>' +
        detailRow('Independent', result.highlights) + detailRow('Correct with a clue', result.helped) +
        detailRow('Try again tomorrow', review) + '</dl><ul>' +
        result.applications.map(({question: card, outcome}) => '<li>' + card.name + ' · ' + labels[outcome] + '</li>').join('') +
        '</ul></details><button class="gold-button" id="focus-done">Back to main menu</button>');
      if (result.partEarned) SoundFX.correct(5);
      dialog.querySelector('#focus-done').onclick = () => dialog.close();
    }

    dialog.addEventListener('close', () => {
      dialog.remove();
      H.scene.paused = previousPause;
      H.scene.resumeFrame = true;
      (trigger.isConnected ? trigger : document.querySelector('#start-focus'))?.focus();
    });
    document.body.append(dialog);
    H.scene.paused = true;
    setup();
    dialog.showModal();
    dialog.querySelector('#focus-title').focus();
  }
  window.FocusTrail = {open};
})();
