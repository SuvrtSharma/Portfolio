"""Payments ledger. Amounts are integer cents. Modelled in Spec.lean."""

RECENT = 1000


def total(payments):
    """Reference total: every payment's amount, summed. (Spec.total)"""
    return sum(amount for _day, amount in payments)


def total_recent(payments):
    """Proposed optimisation: total only the most recent RECENT payments."""
    return sum(amount for _day, amount in payments[-RECENT:])


class Account:
    """Reference: re-totals every payment on each balance read."""

    def __init__(self):
        self.payments = []

    def add(self, payment):
        self.payments.append(payment)

    def balance(self):
        return total(self.payments)


class RunningAccount:
    """Proposed optimisation: keeps a running total, updated on each add."""

    def __init__(self):
        self.payments = []
        self._total = 0

    def add(self, payment):
        self.payments.append(payment)
        self._total += payment[1]

    def balance(self):
        return self._total
