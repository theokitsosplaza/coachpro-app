# Known issues

Take an entry out when it is fixed.

## The production database has a table the code does not know

A `CoachConfig` table is left over from an old branch. `prisma db push` on
production would offer to drop it, so changes there go through the `.sql` files
in `prisma/` instead. Never accept data loss on production.

## Resending an invite to a client

The first invite works. The link in a resent one goes through a sign-in flow that
the callback page cannot finish. Until it is fixed, tell the client to open
`/portal/login` and ask for a code.

## Invite emails carry one brand for every coach

They are templates in the Supabase dashboard, not in this repo. Give them neutral
text before a second coach invites real clients.

## The attention flag has not been measured

See the README. The tests cover the code around the AI, not its judgement.
