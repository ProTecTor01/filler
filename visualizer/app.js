(() => {
  'use strict';

  const elements = {
    transcript: document.querySelector('#transcript'),
    file: document.querySelector('#file'),
    parse: document.querySelector('#parse'),
    message: document.querySelector('#message'),
    canvas: document.querySelector('#board'),
    turn: document.querySelector('#turn'),
    score1: document.querySelector('#score1'),
    score2: document.querySelector('#score2'),
    dimensions: document.querySelector('#dimensions'),
    first: document.querySelector('#first'),
    previous: document.querySelector('#previous'),
    play: document.querySelector('#play'),
    next: document.querySelector('#next'),
    last: document.querySelector('#last')
  };
  const context = elements.canvas.getContext('2d');
  let frames = [];
  let frameIndex = 0;
  let timer;
  const ansiPattern = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');

  function clean(text) {
    return text.replace(ansiPattern, '').replace(/\r/g, '');
  }

  function parseFrames(source) {
    const lines = clean(source).split('\n');
    const result = [];
    for (let index = 0; index < lines.length; index += 1) {
      const header = /^(?:Anfield|Plateau)\s+(\d+)\s+(\d+)\s*:/i.exec(lines[index].trim());
      if (!header) continue;
      const width = Number(header[1]);
      const height = Number(header[2]);
      const rows = [];
      while (++index < lines.length && rows.length < height) {
        const match = /^\s*\d+\s+([.@$as]+)\s*$/.exec(lines[index]);
        if (match && match[1].length === width) rows.push(match[1]);
      }
      if (rows.length === height) result.push({ width, height, rows });
      index -= 1;
    }

    if (result.length === 0) {
      const rows = lines.map((line) => line.trim()).filter((line) => /^[.@$as]+$/.test(line));
      if (rows.length > 0 && rows.every((row) => row.length === rows[0].length)) {
        result.push({ width: rows[0].length, height: rows.length, rows });
      }
    }
    return result;
  }

  function draw() {
    const frame = frames[frameIndex];
    if (!frame) return;
    const cell = Math.max(5, Math.min(28, Math.floor(760 / frame.width), Math.floor(540 / frame.height)));
    elements.canvas.width = frame.width * cell;
    elements.canvas.height = frame.height * cell;
    context.fillStyle = '#030914';
    context.fillRect(0, 0, elements.canvas.width, elements.canvas.height);

    let score1 = 0;
    let score2 = 0;
    frame.rows.forEach((row, y) => [...row].forEach((value, x) => {
      if (value === '@' || value === 'a') {
        context.fillStyle = '#28d7e5';
        score1 += 1;
      } else if (value === '$' || value === 's') {
        context.fillStyle = '#ff547d';
        score2 += 1;
      } else {
        context.fillStyle = '#081526';
      }
      context.fillRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
      if (value === 'a' || value === 's') {
        context.strokeStyle = '#ffd166';
        context.lineWidth = Math.max(2, cell / 7);
        context.strokeRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
      }
    }));

    elements.turn.textContent = `${frameIndex + 1} / ${frames.length}`;
    elements.score1.textContent = String(score1);
    elements.score2.textContent = String(score2);
    elements.dimensions.textContent = `${frame.width}×${frame.height}`;
  }

  function stop() {
    window.clearInterval(timer);
    timer = undefined;
    elements.play.textContent = '▶';
  }

  function load() {
    stop();
    frames = parseFrames(elements.transcript.value);
    frameIndex = 0;
    if (frames.length === 0) {
      elements.message.textContent = 'Поле не найдено. Вставьте строки Anfield или обычную карту.';
      return;
    }
    elements.message.textContent = `Найдено состояний: ${frames.length}`;
    draw();
  }

  function move(delta) {
    if (frames.length === 0) return;
    frameIndex = Math.max(0, Math.min(frames.length - 1, frameIndex + delta));
    draw();
    if (frameIndex === frames.length - 1) stop();
  }

  elements.parse.addEventListener('click', load);
  elements.first.addEventListener('click', () => { stop(); frameIndex = 0; draw(); });
  elements.previous.addEventListener('click', () => { stop(); move(-1); });
  elements.next.addEventListener('click', () => { stop(); move(1); });
  elements.last.addEventListener('click', () => { stop(); frameIndex = frames.length - 1; draw(); });
  elements.play.addEventListener('click', () => {
    if (timer) { stop(); return; }
    if (frameIndex === frames.length - 1) frameIndex = 0;
    elements.play.textContent = '❚❚';
    timer = window.setInterval(() => move(1), 350);
  });
  elements.file.addEventListener('change', async () => {
    const [file] = elements.file.files;
    if (!file) return;
    elements.transcript.value = await file.text();
    load();
  });

  elements.transcript.value = `Anfield 20 15:\n    01234567890123456789\n000 ....................\n001 ....................\n002 .........@..........\n003 ....................\n004 ....................\n005 ....................\n006 ....................\n007 ....................\n008 ....................\n009 ....................\n010 ....................\n011 ....................\n012 .........$..........\n013 ....................\n014 ....................`;
  load();
})();
