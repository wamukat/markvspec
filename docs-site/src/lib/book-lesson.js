import { showViews } from './manual-views.js';
import { composeMarkVSpecTemplate, parseMarkVSpec } from '@markvspec/core/browser';
import '../styles/book-lesson.css';

// Edit one declaration in the start file. Only the bundled final document is exported.
const tasks = [
  ['E-Reserve', 'label: ', '予約', 'この本を予約', 'ready', 'ボタン名'],
  ['E-Branch', 'initial value: ', '北館', '中央館', 'ready', '最初に選ぶ館'],
  ['E-Reserve', 'disabled when: ', '', 'waiting', 'waiting', 'ボタンを無効にする状態'],
  ['A-Reserve', 'branch: ', '', 'E-Branch.value', 'waiting', '送信する値'],
  ['A-Receive', 'state: ', 'waiting', 'done', 'done', '成功した後の状態'],
  ['A-Reserve', '', '', 'failed', 'failed', '再試行できる状態'],
  null, // Step 7 is the handoff.
  ['E-Search', 'label: ', '検索', '蔵書を検索', 'idle', '検索ボタンの名前'],
  ['V-Query', 'message: ', '入力してください。', '書名を入力してください。', '', '空欄のときの案内'],
  ['E-Results', 'title: ', '銀河', '銀河鉄道の夜', 'found', '検索結果の書名'],
  ['A-Receive', 'state: ', 'empty', 'failed', 'failed', 'サーバー障害のときの状態'],
  ['E-Limit', 'text: ', '予約できません。', '予約は3冊までです。すでに3冊予約しています。', 'limited', '予約上限の案内'],
  ['L-Search', '', 'stack', 'row', 'idle', '書名欄とボタンの並べ方'],
  ['E-Library', 'value: ', '市立図書館', '星空市立図書館', 'idle', '共通の館名'],
  ['E-Reserve', 'label: ', 'この本を予約', 'この受取館で予約する', 'ready', '予約ボタンの名前'],
];

function element(tag, text) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  return node;
}

const root = new URL(import.meta.env.BASE_URL.replace(/\/?$/, '/'), location.origin);
function lessonFile(step, name) {
  return new URL(`manual-files/library/${String(step).padStart(2,'0')}/${name}`, root);
}
async function source(step, file) {
  const url = lessonFile(step, 'start/' + file + '.vspec.md');
  const result = await fetch(url);
  const text = await result.text();
  if (!result.ok || !text.startsWith('---')) throw new Error('Missing book');
  return text;
}

function edit(text, step, value) {
  const [id, key, initial] = tasks[step - 1];
  if (step === 12) return text.replaceAll(initial, () => value);
  const from = step === 11 ? text.indexOf('- response: 503') :
    step === 9 ? text.indexOf(':V-Query ') : text.indexOf('### ' + id + ' ');
  if (from < 0) throw Error('Missing declaration');
  const head = text.slice(0, from);
  const tail = text.slice(from);
  const insertion = {
    3: ['- label: この本を予約', '\n- disabled when: '],
    4: ['  - path: /books/42/reservations', '\n  - params:\n    - branch: '],
    6: ['#### From\n- ready', '\n- '],
  }[step];
  const target = insertion?.[0] ?? '- ' + key + initial;
  const prefix = insertion ? target + insertion[1] : '- ' + key;
  if (!tail.includes(target)) throw Error('Missing lesson line');
  return head + tail.replace(target, () => prefix + value);
}

function setup(host) {
  const step = Number(host.dataset.bookStep);
  const [, key, initial, answer, state, description] = tasks[step-1];
  const file = step === 14 ? 'frame' : [8,9,10,11,13].includes(step) ? 'search' : 'book';
  const form = element('form');
  const label = element('label');
  const input = element([11,12,13,15].includes(step) ? 'select' : 'input');
  if (input.tagName === 'SELECT') {
    for (const choice of [initial,answer]) input.add(new Option(step === 12 && choice === answer ? '上限と予約済みの冊数を伝える' : choice, choice));
  }
  input.value = initial;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('aria-label', description);
  const context = ['予約ボタン','### E-Branch Select','### E-Reserve Button',
    'request → params','case: success','#### From\n- ready', '',
    '検索ボタン', '書名を入力しなかったとき', '検索結果　bookId: 42', 'response: 503 unavailable',
    '予約上限の案内', 'L-Search（desktop）', '共通の外枠', '予約ボタン'][step-1];
  const row = element('span');
  row.append(element('span', '- ' + key), input);
  label.append(element('span',context), row);
  const button = element('button', step === 4 ? '送信内容を確認' : step === 9 ? '検証を確認' : '図を更新');
  const note = element('output');
  note.setAttribute('aria-live', 'polite');
  const output = element('div');
  form.append(label,button,note,output);
  host.append(form);
  let revision = 0;
  async function render(before) {
    const current = ++revision;
    output.replaceChildren();
    note.textContent = '読み込み中…';
    try {
      const raw = await source(step, file);
      const text = before ? raw : edit(raw, step, input.value.trim());
      if (current !== revision) return;
      if (step === 9) {
        const rule = text.slice(text.indexOf('### V1:V-Query')).trim();
        output.append(element('pre',rule));
        note.textContent = '書名の検証';
        return;
      }
      if (step === 4) {
        const block = text.slice(text.indexOf('- request:')).trimEnd();
        output.append(element('pre',block));
      } else {
        const parsed = parseMarkVSpec(text);
        const show = (screen, target, caption, viewport = '') => {
          const views = element('div');
          showViews(screen, note, views, { hideMarkers: true });
          const frame = [...views.querySelectorAll('iframe')].find(f =>
            f.title.includes(target) && f.title.includes(viewport));
          if (!frame) throw Error('Missing view');
          if (caption) output.append(element('p', caption));
          frame.title = caption || description + 'の確認図';
          if (viewport === 'desktop') {
            frame.srcdoc = frame.srcdoc.replace('<body inert>', '<style>@media(max-width:480px){body{zoom:0.82}}@media(max-width:390px){body{zoom:0.7}}@media(max-width:310px){body{zoom:0.55}}</style><body inert>');
          }
          output.append(frame);
        };
        if (step === 13) {
          show(parsed,state,'広い画面（desktop）','desktop');
          show(parsed,state,'狭い画面（mobile）','mobile');
        } else if (step === 14) {
          const [search,book] = await Promise.all(['search','book'].map(f=>source(step,f)));
          if (current !== revision) return;
          show(composeMarkVSpecTemplate(parsed,parseMarkVSpec(search)), 'idle', '蔵書検索', 'desktop');
          show(composeMarkVSpecTemplate(parsed,parseMarkVSpec(book)), 'ready', '本の予約', 'desktop');
        } else if (step === 15) {
          const template = await source(step,'frame');
          if (current !== revision) return;
          show(composeMarkVSpecTemplate(parseMarkVSpec(template),parsed), state, '変更後の予約画面', 'desktop');
        } else if (step === 5 || step === 11) {
          const outcome = step === 5 ? 'success' : 'failure';
          const target = parsed.actions.find(a => a.id === 'A-Receive').transitions.find(t => t.result === outcome).to;
          show(parsed,target,(step === 5 ? '成功した後の状態　' : '障害時の状態　') + target);
        } else if (step === 6) {
          const from = parsed.actions.find(a => a.id === 'A-Reserve').fromStates;
          show(parsed,state,'予約を始められる状態　' + from.join('、'));
        } else {
          show(parsed,state);
        }
      }
      note.textContent = before ? '変更前の図' : step===4 ? '送信する内容と、送信後の状態' : '変更後の図';
    } catch {
      note.textContent = '図や原文を表示できません。ページを再読み込みして、手順の例どおりに試してください。';
    }
  }
  input.addEventListener('input',()=>{
    revision++;
    note.textContent='';
    output.replaceChildren();
  });
  form.onsubmit = event => {
    event.preventDefault();
    if(!input.value.trim() || (![1,8,9,10,14].includes(step) && input.value.trim() !== answer)) {
      note.textContent='この練習では「'+answer+'」と入力してください。';
      input.focus();
      return;
    }
    render(false);
  };
  if(step===1) render(true);
}

export function startLesson() {
  document.querySelectorAll('[data-book-step]').forEach(setup);
  const host=document.querySelector('[data-book-export]');
  if (!host) return;
  const link = element('a', '完成例を HTML で保存');
  link.download = 'book.html';
  link.href = lessonFile(7,'book.html').href;
  const preview = element('a', '予約の仕様書を開く（別タブ）');
  preview.href = link.href;
  preview.target = '_blank';
  preview.rel = 'noopener';
  host.append(preview, link);
}
