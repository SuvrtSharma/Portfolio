"""The team's existing tests. Run with: python -m pytest -q (or python test_payments.py)."""
from payments import Account, RunningAccount, total, total_recent

CASES = [
    [],
    [(1, 500)],
    [(1, 500), (2, -200), (3, 1250)],
    [(d, 100) for d in range(50)],
]


def test_total_recent_matches_total():
    for ps in CASES:
        assert total_recent(ps) == total(ps)


def test_running_account_matches_account():
    for ps in CASES:
        a, r = Account(), RunningAccount()
        for p in ps:
            a.add(p)
            r.add(p)
        assert a.balance() == r.balance()


if __name__ == "__main__":
    test_total_recent_matches_total()
    test_running_account_matches_account()
    print("all tests pass")
