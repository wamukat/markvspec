import unittest
from copy import deepcopy
from routes import check, main


class RoutesTest(unittest.TestCase):
    def setUp(self):
        self.plan = dict(top='/', goal='/save', roles=['free', 'next'])
        step = dict(can='控えを残す', expect='保存画面', label='控えを保存',
                    to='/save', outcome='direct', why='保存操作へ進める',
                    **{'from': '/'})
        free = dict(reader='A', kind='ai', steps=[step], first='保存しました',
                    result='reached')
        audit = deepcopy(free)
        audit['reader'] = 'B'
        self.step = audit['steps'][0]
        self.step.update(control='next', label='次へ 控えを保存',
                         body='控えを保存 /save', menu='控えを保存 /save')
        self.logs = dict(free=free, next=audit)

    def test_controls(self):
        check(self.plan, self.logs)
        self.step.update(outcome='optional', why='印刷は希望時のみ。次へは保存')
        check(self.plan, self.logs)
        warning = dict(self.step, to='/warning', label='次へ 保存前の確認',
                       body='保存前の確認 /warning', menu='保存前の確認 /warning',
                       outcome='required', why='上書き前の注意が必要')
        self.step['from'] = '/warning'
        self.logs['next']['steps'].insert(0, warning)
        check(self.plan, self.logs)

    def test_detour_even_if_recovered(self):
        self.logs['next']['recovery'] = '本文から保存成功'
        self.step['from'] = '/print'
        self.logs['next']['steps'].insert(0, dict(
            self.step, to='/print', label='次へ 印刷申請', menu='印刷申請 /print',
            outcome='break', why='保存に印刷申請は不要', **{'from': '/'}))
        with self.assertRaises(ValueError):
            check(self.plan, self.logs)

    def test_mutations(self):
        for change in [dict(control='body'), dict(to='/print'), {'from': '/other'},
                       dict(expect=''), dict(menu=''), dict(body=''), dict(outcome='')]:
            with self.subTest(change=change), self.assertRaises(ValueError):
                logs = deepcopy(self.logs)
                logs['next']['steps'][0].update(change)
                check(self.plan, logs)
        with self.assertRaises(ValueError):
            check(self.plan, dict(free=self.logs['free']))
        with self.assertRaises(ValueError):
            main({'wide': self.plan, 'phone': self.plan}, {'wide': self.logs})
