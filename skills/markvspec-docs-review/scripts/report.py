"""Build an offline, accessible report from score.py output."""
from html import escape as esc
from statistics import mean
import context

STYLE = """
*{box-sizing:border-box}body{font:16px/1.65 system-ui,sans-serif;color:#17293a;background:#f5f7fa;margin:0}
main{max-width:1120px;margin:auto;padding:28px 4% 80px}h1,h2,h3,p{margin:0 0 .7em}h1{font-size:clamp(24px,4vw,36px);line-height:1.4}
h2{font-size:21px;margin-top:1.6em}h3{font-size:17px;margin:20px 0 8px}
small,p,li{color:#405971}b{font-weight:650}header{border-top:5px solid #13605e;padding:24px 0 4px}
section,details{background:white;border:1px solid #dce4ea;border-radius:12px;margin:12px 0;padding:16px;min-width:0}
summary{cursor:pointer;font-weight:650;overflow-wrap:anywhere}summary:hover,a{color:#005f73}
.scroll{overflow:auto}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right;font-size:14px}
td,th{padding:9px 10px;border-bottom:1px solid #e6ecf0}th{background:#f0f5f8}th:first-child,td:first-child{text-align:left}
.pos{color:#006b58}.neg{color:#ae3115}meter{width:68px;height:12px;margin-right:6px}meter::-webkit-meter-optimum-value{background:#1d7979}
code{font:14px ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere}blockquote{border-left:3px solid #c7d9de;margin:8px 0;padding-left:12px;overflow-wrap:anywhere}li{margin-bottom:6px}
@media(max-width:600px){main{padding:12px}section,details{padding:10px}th,td{padding:8px 6px}meter{display:none}}
"""
NAMES = {'guide/index':'ガイドトップ','guide/document-structure':'文書構造','guide/actions':'アクション',
         'guide/states':'状態','recipes/login-form':'ログインフォーム','reference/index':'リファレンストップ'}


def table(headers,rows):
    out = '<div class="scroll"><table><thead><tr>'
    out += ''.join('<th>'+esc(x)+'</th>' for x in headers)+'</tr></thead><tbody>'
    for row in rows:
        out += '<tr>'+''.join('<td>'+x+'</td>' for x in row)+'</tr>'
    return out+'</tbody></table></div>'


def delta(n):
    return f'<b class="{"neg" if n<0 else "pos"}">{n:+.1f}</b>' if n else '±0.0'


def trend(name,values,bar=False):
    row = [name]
    for i,v in enumerate(values):
        meter = f'<meter min="0" max="100" value="{v}"></meter>' if bar else ''
        row.append(f'{meter}{v:.1f}')
        if i:
            row.append(delta(v-values[i-1]))
    return row


def detail(data,k,r):
    html = ''
    for j,role in enumerate(data['roles']):
        vote = data['votes'][role][k]
        score = r['by_role'][j]
        html += f'<details><summary>{esc(role)}　{score:.1f} 点</summary>'
        if vote['risk']:
            html += '<p>'+esc(vote['risk'])+'</p>'
        html += '<ul>'
        for name,n,why in zip(data['labels'][:1]+data['labels'][2:],vote['scores'],vote['why']):
            html += f'<li>{esc(name)} {n}/4　{esc(why)}</li>'
        html += '</ul>'
        for i,(ok,answer,quote) in enumerate(vote['answers'],1):
            html += f'<b>Q{i}　{"○" if ok else "×"}</b>　{esc(answer)}'
            if quote and quote not in answer:
                html += '<blockquote><code>'+esc(quote)+'</code></blockquote>'
            html += '<br>'
        if 'context' in data:
            other = data['context']['votes'][role][r['context_id']]
            html += '<ul>'
            for label,n,why in zip(context.LABELS,other['scores'],other['why']):
                mark = '該当なし' if n is None else str(n)+'/4'
                html += f'<li>{label} {mark}　{esc(why)}</li>'
            html += '<li>動機　'+esc('　'.join(other['motivation']))+'</li></ul>'
        html += '</details>'
    return html


def render(data):
    pages = data['results']
    refs = [r[:7] for r in data['refs']]
    versions = ' → '.join(refs)
    if len(refs)==1:
        refs = ['初回評価']
    elif len(refs)==2:
        refs = ['変更前','変更後']
    elif len(refs)>2:
        refs = ['初版']+[f'第{i+1}版' for i in range(1,len(refs)-1)]+['最新版']
    labels = data['labels']
    cols = [refs[0]]
    for ref in refs[1:]:
        cols.extend([ref,'前版比'])
    out = ['<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
           '<title>MarkVSpec 文書評価</title><style>'+STYLE+'</style><main>',
           '<header><small>MarkVSpec　/　文書評価 '+('v3' if 'context' in data else 'v2')+'　/　'+esc(data['lang'])+'</small><h1>改稿で何が伝わるようになったか</h1>',
           '<p>4人の AI 評価者に版名を伏せて採点しました。人間の理解度や実画面の視認性は未測定です。同じ本文の読解と総合点は再利用します。</p><code>'+esc(versions)+'</code></header>']
    if data.get('notes'):
        out.append('<details><summary>比較した版と採点上の注意</summary>' + ''.join('<p>'+esc(note)+'</p>' for note in data['notes'])+'</details>')
    names = {p:esc(NAMES.get(p,p)) for p in pages}
    rows = [trend(f'<a href="#p{i}">{names[p]}</a>',[r['total'] for r in rr],True)
            for i,(p,rr) in enumerate(pages.items())]
    rows.append(trend('ページ平均',[mean(r['total'] for r in v) for v in zip(*pages.values())]))
    out += ['<h2>総合点</h2><section>',table(['対象']+cols,rows),
            '<small>各版100点満点。差は丸める前の値で計算。ページ名から根拠に移動できます。</small></section>']
    losses = []
    for p,rr in pages.items():
        for q,task in enumerate(data['tasks'][p]['tasks']):
            if rr[0]['hits'][q]>=3 and any(r['hits'][q]<3 for r in rr[1:]):
                counts = ' → '.join(str(r['hits'][q])+'/4' for r in rr)
                losses.append(f"<li><b>{names[p]} Q{q+1}　{counts}</b><br>{esc(task)}</li>")
    if losses:
        out.append('<section><h3>初版では答えられた問い（各版の正答者数）</h3><ul>'+''.join(losses)+'</ul></section>')
    def axes(rr):
        return table(['軸']+cols,[trend(a,[r['axes'][i] for r in rr]) for i,a in enumerate(labels)])
    avg = [dict(axes=list(map(mean,zip(*(r['axes'] for r in v))))) for v in zip(*pages.values())]
    out += ['<h2>軸別平均（百分率）</h2><section>',axes(avg),
            '<small>読解は全回答の正答率。ほかは5段階の評価（0〜4点）を百分率に換算。ページは等重みです。</small></section>',
            '<details><summary>採点方法と配点</summary>',
            table(['種別']+labels,[[esc(k)]+list(map(str,w)) for k,w in data['weights'].items()]),
            '<code>'+esc(data.get('context',data)['rubric'])+'</code></details>','<h2>ページ別の根拠</h2>']
    for i,(p,rr) in enumerate(pages.items()):
        spec = data['tasks'][p]
        out += [f'<section id="p{i}"><h3>{names[p]}　<small>{esc(p)} / {esc(spec["type"])}</small></h3>',axes(rr)]
        out += ['<h3>読解課題</h3><p>数字は正答した評価者数（4人中）。3人以上で正答扱い。Q1 は必須です。</p>',
                table(['問']+refs,[[f'Q{q+1}']+[str(r['hits'][q]) for r in rr] for q in range(5)]+
                      [['正答数']+[str(r['passed'])+'/5' for r in rr]]),
                '<ol>'+''.join('<li>'+esc(t)+'</li>' for t in spec['tasks'])+'</ol>',
                '<details><summary>解答の基準</summary><ol>'+''.join('<li>'+esc(t)+'</li>' for t in data['criteria'][p])+'</ol></details>',
                '<details><summary>文書の機械集計</summary>',
                table(['種類']+refs,[[esc(x)]+[str(r['counts'][x]) for r in rr] for x in rr[0]['counts']]),
                '<small>Markdown と一部 HTML の出現数。構造図は専用クラスの有無を検出。総合点には直接加算しません。</small></details>']
        if 'context' in data:
            out += ['<h3>構成（各4点）と動機</h3>',
                    table(['版']+context.LABELS+['動機'],[[ref]+context.columns(r) for ref,r in zip(refs,rr)])]
        seen = set()
        for ref,k,r in zip(refs,data['pages'][p],rr):
            if k in seen and 'context' not in data:
                out.append(f'<p>{ref}　同じ文書のため再採点なし　'+esc('・'.join(r['flags']))+'</p>')
                continue
            seen.add(k)
            flags = '・'.join(r['flags']) or '警告なし'
            out.append(f'<details><summary>{ref}　{min(r["by_role"]):.1f}〜{max(r["by_role"]):.1f}点　{esc(flags)}</summary>')
            out += [detail(data,k,r),'</details>']
        out.append('</section>')
    return ''.join(out)+'</main></html>'
