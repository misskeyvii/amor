What’s happening with the 21 Jul 01:34 pm “Swap Approved” debt
That debt row is already status = 'approved':

debts.id: debt-1784630070582
gas_sale_type: swap
quantity: 1
products (Afrigas 6kg): full_cylinders = 2, empty_cylinders = 2, stock = 2
With a swap of 1, inventory should change to:

full_cylinders 2 → 1
empty_cylinders 2 → 3
stock 1 (because for swap you set stock = full_cylinders)
But it hasn’t—so your approve_debt function likely isn’t deducting inventory at approval time.

The key reason
Your approve_debt function only deducts inventory when the debt row transitions like this:

it updates debts with WHERE id = p_debt_id AND status = 'pending'
So if your app is doing something like:

directly sets debts.status = 'approved' (without calling the stock deduction logic), then
calls approve_debt afterwards,
…the function will not deduct stock because the row is no longer pending (the internal FOUND will be false).

That exactly matches what you’re seeing: approved_at exists, but inventory didn’t move.

What to do (for it to work for all future approvals)
✅ Change your admin approval flow so that the app does NOT directly update debts.status='approved'.

Instead, the admin “Approve” button should call the DB function public.approve_debt(debt_id, admin_id) while the debt is still pending.

Rule of thumb
If the row is already approved, approve_debt will not deduct again.
So you must call it only once, when status is still pending.
One quick question so I can confirm your flow
When your admin approves a debt in the app, do you:

A) call public.approve_debt(...) only, or
B) run an UPDATE debts SET status='approved' ... and (optionally) call approve_debt?
Reply with A or B and (if B) I’ll tell you exactly what SQL the app should stop doing / what the correct call should be.