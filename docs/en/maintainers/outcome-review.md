# Compare destinations for one action outcome

A passing test can share the implementation's mistake. Compare the same branch in all three artifacts.

1. Record the revisions and the screen ID, Action ID, Process ID and case name. Display numbers can change.
2. Check the case's `navigate` and the relevant Business Rule. Resolve screen IDs to routes. Preserve arguments and distinguish a redirect from rendering a list at the detail URL.
3. Follow the matching success branch in the implementation, resolving constants. In the test check both the stubbed success and the final assertion. Record a file and line or symbol for each source.
4. Compare the specification separately with the code and the assertion. Record any known conflict, including conflicts between rules and actions. If nothing conflicts but evidence is missing, leave the result open.

## Worked example

Use three independent revisions of a fictional booking cancellation. The key for each is `SCR-BOOKING / A-Cancel.P1.success`. Compare this case and `R-Cancel` in `booking.vspec.md` with the success branch of `Booking.cancel` and the success setup and Location assertion in `cancel_ok`. Each row concerns the redirect after a successful cancellation of the same booking.

| Example | Case and rule | Code | Expected by test | Finding |
| --- | --- | --- | --- | --- |
| 1 | /bookings | /bookings | /bookings | Match |
| 2 | /booking/detail | /bookings | /bookings | Mismatch with both code and test |
| 3 | /bookings | /bookings | HTTP 302 only | Insufficient evidence for Location |

For example 2, ask the business owner whether cancelled bookings remain viewable and which requirement governs the destination. A majority cannot decide the requirement. For example 3, ask the test owner to assert the destination. Record the decision, affected artifacts and new comparison on the ticket.
