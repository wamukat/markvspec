"""Pair evidence for both languages. Do not infer acceptance from an average."""
import argparse
import context
import csv
import hashlib
import json
from html import escape
from pathlib import Path
from statistics import mean

from prepare import git, sources_at
from report import STYLE, delta, table
from score import AXES, ROLES, check_row, recalculate, require


def validate(data):
    lang = data['lang']
    pages = data['pages']
    require(set(data['results'])==set(pages)==set(data['tasks']), 'page set mismatch')
    require(data['roles']==ROLES and data['labels']==AXES, 'rating scheme mismatch')
    blobs = sources_at(data['refs'],lang,pages)
    keys = {key for ids in pages.values() for key in ids}
    require(set(data['votes'])==set(ROLES), 'missing roles')
    for role in ROLES:
        require(set(data['votes'][role])==keys,role+' IDs differ')
    sources = {}
    for name,ids in pages.items():
        require(len(ids)==len(data['refs'])==len(data['results'][name]),name+' revisions')
        for ref,k,r in zip(data['refs'],ids,data['results'][name]):
            src = blobs[ref,f'docs/{lang}/{name}.md']
            require(data['sha256'][k]==hashlib.sha256(src.encode()).hexdigest(),name+' source')
            require(k not in sources or sources[k]==src, 'reused ID')
            sources[k] = src
            for role in ROLES:
                vote = data['votes'][role][k]
                require(str(vote['id'])==k, 'wrong vote ID')
                check_row(vote,src,role+' '+k)
    expected = recalculate(data,sources,data['votes'])
    if 'context' in data or data['rubric'].startswith('# 比較評価 v3'):
        context.apply(data,expected)
    require(expected==data['results'],lang+' scores or flags differ from votes')


def coverage(data):
    refs = data['refs']
    if len(refs)<2:
        return []
    lang = data['lang']
    changed = set()
    for a,b in zip(refs,refs[1:]):
        changed.update(git('diff','--no-renames','--name-only',a,b,'--',f'docs/{lang}/').splitlines())
    public = {s for s in changed if s.endswith('.md') and not s.startswith(f'docs/{lang}/maintainers/')}
    return sorted(public-{f'docs/{lang}/{p}.md' for p in data['pages']})


def collect(root,initial=None):
    reports = {}
    gaps = []
    for lang in ('ja','en'):
        data = json.loads((root/lang/'scores.json').read_text())
        require(data['lang']==lang,lang+' expected')
        validate(data)
        gaps.extend(coverage(data))
        reports[lang] = data
    for k in ('refs','rubric','weights','tasks','criteria'):
        require(reports['ja'][k]==reports['en'][k],k+' differs by language')
    require(('context' in reports['ja'])==('context' in reports['en']), 'different review versions')
    if initial:
        additions,_ = collect(initial)
        for lang, main in reports.items():
            first = additions[lang]
            require('context' in main and 'context' in first, 'v3 records required for additions')
            require(len(main['refs'])>1 and first['refs']==main['refs'][-1:], 'wrong initial revision')
            for key in ('rubric','weights'):
                require(main[key]==first[key], 'different initial '+key)
            paths = {f'docs/{lang}/{p}.md' for p in first['pages']}
            require(paths and paths.issubset(gaps), 'expected uncovered additions')
            for ref in main['refs'][:-1]:
                existing = git('ls-tree','-r','--name-only',ref,'--',f'docs/{lang}/').splitlines()
                require(paths.isdisjoint(existing), 'initial pages existed in an earlier revision')
            gaps = [p for p in gaps if p not in paths]
            main['additions'] = first['results']
    return reports,gaps


def movement(old,new):
    return [i for i,(a,b) in enumerate(zip(old['hits'],new['hits']),1) if a>=3>b]


def render(root,reports,gaps):
    common = reports['ja']
    refs = common['refs']
    names = sorted(common['pages'])
    comparing = len(refs)>1
    flat = [v for data in reports.values() for v in data['results'].values()]
    per_version = list(zip(*flat))
    modern = "context" in common
    out = ['<!doctype html><html lang="ja"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
           '<title>MarkVSpec ｜ 日英の比較評価</title><style>'+STYLE+"""
           .cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:12px}
           .cards section{margin:0;border-top:3px solid #157873}
           .cards b{font-size:28px;display:block}
           button,select,input{font:inherit;background:white;color:#17404b;border:1px solid #acbdc4;border-radius:6px;padding:5px 9px;max-width:100%}
           button{cursor:pointer} button[aria-pressed=true]{color:white;background:#075b5b}
           .tools{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:10px 0}
           .grid{max-height:75vh}th{position:sticky;top:0;z-index:2}
           .grid td:first-child{position:sticky;left:0;background:white;max-width:42vw;white-space:normal;overflow-wrap:anywhere}
           .grid tr:hover td{background:#eff8f9} .grid td:first-child a{font-weight:600}
           @media print{.grid{max-height:none}.tools{display:none}section{break-inside:auto}}
           </style><main><header><small>MarkVSpec　 /　 DOCUMENTATION REVIEW　 /　 """+('v3' if modern else 'v2')+"""</small>
           <h1>日英の比較評価</h1><p>総合点と、読者が本文から答えられる課題を比較します。4人の AI 評価者による原稿の評価です。実際の読者の理解度や画面表示は別途確認が必要です。</p>
           <a href="ja/index.html">日本語の採点根拠</a>　<a href="en/index.html">英語の採点根拠</a>　<a href="pages.csv">全件の CSV</a></header>"""]
    if 'additions' in common:
        new_rows = []
        for lang,data in reports.items():
            for page,(row,) in data['additions'].items():
                new_rows.append([escape(page),lang.upper(),f'{row["total"]:.1f}',f'{row["passed"]}/5',
                                 *context.columns(row),escape('・'.join(row['flags'])) or '—'])
        out.append('<section><h2>別途評価した新設ページ（比較元なし）</h2>'+
                   table(['ページ','言語','総合点','読解']+context.LABELS+['動機','確認事項'],new_rows)+
                   '<small>初回評価は比較平均に含めません。根拠と CSV は新設ページの報告書で確認してください。</small></section>')
    if gaps:
        out.append('<section class="neg">差分のうち未収録のファイル　'+escape(' / '.join(gaps))+'</section>')
    out.append('<div class="cards">')
    for i,rev in enumerate(per_version):
        out.append(f'<section><small>第{i+1}版　{escape(refs[i][:7])}</small><b>{mean(r["total"] for r in rev):.1f} 点</b>読解達成　{sum(r["passed"] for r in rev)} / {len(rev)*5}</section>')
    out.append('</div><small>ページを等しく加重した平均です。各問で4人中3人以上が正解した場合を達成とします。同じ本文の読解と総合点は再利用します。</small>')
    columns = [f'第{i+1}版' for i in range(len(refs))]
    summary = []
    for lang,data in reports.items():
        values = list(data['results'].values())
        summary.append([lang.upper()]+[f'{mean(r["total"] for r in v):.1f}' for v in zip(*values)]+
                       [delta(mean(r[-1]['total']-r[0]['total'] for r in values)) if comparing else '比較元なし'])
    out.append('<section>'+table(['平均点']+columns+['初版比'],summary)+'</section>')
    axis_rows = []
    for i,label in enumerate(AXES):
        vals = [mean(r['axes'][i] for r in v) for v in per_version]
        axis_rows.append([label]+[f'{v:.1f}' for v in vals]+[delta(vals[-1]-vals[0]) if comparing else '比較元なし'])
    out.append('<details><summary>評価軸の推移（百分率）</summary>'+table(['評価軸']+columns+['初版比'],axis_rows)+
               '<small>読解の軸は全回答の正答率です。達成した設問数とは分母が異なります。</small></details>')
    rows,missing,export = [],[],[]
    extras = context.LABELS+['動機'] if modern else []
    headers = ['ページ','言語']+columns+['最新の'+s for s in extras]+['初版比','読解','消失','最新の確認事項']
    for name in names:
        for lang,data in reports.items():
            rr = data['results'][name]
            a,b = rr[0],rr[-1]
            idx = list(data['results']).index(name)
            href = f'{lang}/index.html#p{idx}'
            diff = b['total']-a['total']
            lost = movement(a,b)
            for q in lost:
                task = data['tasks'][name]['tasks'][q-1]
                missing.append(f'<li><a href="{href}">{lang.upper()} {escape(name)}</a>　Q{q}　{escape(task)}</li>')
            flags = '・'.join(b['flags'])
            rows.append([f'<a href="{href}">{escape(name)}</a>',lang.upper()]+
                        [f'{r["total"]:.1f}' for r in rr]+context.columns(b)+[delta(diff) if comparing else '比較元なし',f'{b["passed"]}/5',
                         ', '.join('Q'+str(q) for q in lost) or '—',escape(flags) or '—'])
            for ref,row in zip(refs,rr):
                export.append([lang,name,ref,row['total'],row['total']-a['total'] if ref!=refs[0] else '',row['passed'],
                               *row['hits'],*row['axes'],*context.columns(row),' / '.join(row['flags'])])
    with (root/'pages.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['言語','ページ','コミット','総合点','初版比','達成数',*[f'Q{i}正答者数' for i in range(1,6)],*AXES,*extras,'確認事項'])
        writer.writerows(export)
    out.append(f'<details><summary>初版で達成し、最新版で未達になった設問（{len(missing)}件）</summary><ul>'+''.join(missing)+'</ul></details>')
    out.append("""<h2>ページ別の変化</h2>
    <p>ページ名を選ぶと、本文の引用と評価者別の根拠を確認できます。「消失」は初版から最新版への変化です。警告の有無だけで合否は決めません。</p>
    <div class="tools"><input type="search" placeholder="ページ名を検索" aria-label="ページ名を検索"><select aria-label="言語"><option value="">日英</option><option>JA</option><option>EN</option></select>
    <button aria-pressed="true">全件</button><button>点数低下</button><button>正答消失</button><button>必須問未達</button><button>要確認</button><b id="count"></b></div>""")
    out.append(table(headers,rows).replace('class="scroll"','class="scroll grid"'))
    out.append("""<script>
    const input=document.querySelector('input'), lang=document.querySelector('select'),
          buttons=[...document.querySelectorAll('button')], rows=[...document.querySelectorAll('.grid tbody tr')];
    let mode=0;
    function update(){
      let count=0;
      for(const row of rows){
        const c=[...row.cells].map(td=>td.textContent),last=c.at(-1);
        const ok=[true,Number(c.at(-4))<0,c.at(-2)!=='—',last.includes('必須問未達'),last!=='—'][mode];
        row.hidden=!(ok && (!lang.value || lang.value===c[1]) && c[0].toLowerCase().includes(input.value.trim().toLowerCase()));
        if(!row.hidden)count++;
      }
      document.querySelector('#count').textContent=count+' / '+rows.length;
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));
    }
    buttons.forEach((b,i)=>b.onclick=()=>{mode=i;update()});
    input.oninput=lang.onchange=update; update();
    </script></main></html>""")
    (root/'index.html').write_text(''.join(out))


if __name__=='__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('root',type=Path,help='Directory containing ja/ and en/ score outputs')
    cli.add_argument('--initial',type=Path,help='Paired v3 outputs for new pages at the final revision')
    args = cli.parse_args()
    reports,gaps = collect(args.root,args.initial)
    render(args.root,reports,gaps)
    if gaps:
        raise SystemExit('Missing changed pages: '+', '.join(gaps))
    print('Comparison evidence complete. Check flagged findings and rendered output before acceptance.')
