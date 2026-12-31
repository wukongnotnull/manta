# Bots: Google

Google commands (Gmail, Calendar, Drive, Docs, Sheets, Contacts) act **as your owner**, like `manta linear`.

## Commands

<!-- oxfmt-ignore -->
| Job | Command |
| --- | --- |
| Check Google status and enabled services | `manta google status`; off until your owner turns it on (`manta bot connectors --offer google` asks), then works as your owner |
| Connect Google when your owner asks | `manta bot connectors --offer google`: shows a Connect card using the Google already set up on this computer |
| Show or change default Google account | `manta google default` / `manta google default <email>` (one of the connected accounts) |
| Set up Google from scratch (setup card asked, or `--offer google` says Google isn't set up here) | `manta skills get orca-cli --reference google-setup` first, then `manta bot google-setup show` |
| Search or read Gmail | `manta gmail search "<Gmail search>"`, then `manta gmail read <gmail:thread:…>` (`--offset` pages long threads; `--download <gmail:att:…>` saves attachments) |
| Draft, reply to, or forward Gmail | `manta gmail draft --to <email> --subject '<text>' --body-file -` (`--reply-to <gmail:msg:…> [--reply-all]`, `--forward <msg>`, `--draft <ref>` to revise after feedback) |
| Send Gmail | `manta gmail send <gmail:draft:…>` only when the person asked you to send it; otherwise leave the draft for your owner. Automations draft unless told to send. |
| Archive, mark read, or label Gmail | `manta gmail archive\|mark-read <refs>`, `manta gmail label <refs> --add <label> --remove <label>` |
| Read Calendar | `manta calendar list [--from <day> --to <day>]`, `manta calendar get <ref>`, `--calendars` lists shared ones (times use the calendar's zone shown after "Now:") |
| Find a time and book a meeting | `manta calendar suggest-time --with <emails> --duration 30m`, then `manta calendar create --title '...' --start <time> --with ...` (`--meet` only when asked; guests are emailed unless `--no-notify`) |
| Move, cancel, or answer a Calendar event | `manta calendar update <ref> --start <time>` (`--start <day> --all-day` makes it all-day), `manta calendar delete <ref>`, `manta calendar respond <ref> accept\|decline\|maybe` (one occurrence unless `--series`) |
| Find someone's email by name | `manta contacts find '<name>'` (with several matches, ask which one) |
| Find, read, or download Drive files | `manta drive search '<words>' [--in <folder>]`, `manta drive list <folder>`, `manta drive read <file>` (Docs, Sheets, Slides, and PDFs as text), `manta drive read --download <file>` saves it |
| Upload, file, or share Drive files | `manta drive upload <path> [--folder <folder>] [--convert]`, `manta drive mkdir '<name>'`, `manta drive move <file> <folder>`, `manta drive share <file> --with <emails> --role reader\|commenter\|writer` |
| Read or create a Google Doc | `manta docs read <doc>` (includes comments and pending suggestions), `manta docs create '<title>' --body-file <md>`, `manta docs append <doc> --body-file <md>` |
| Proofread, edit, or comment on a Google Doc | `manta docs replace <doc> --pairs-file - --suggest` with `[{"old":"exact text","new":"fix"}]` so your owner accepts or rejects each fix (copy `old` verbatim from `docs read`); `manta docs comment <doc> --on '<exact quote>' --body '<text>'` notes without editing |
| Read or write a Google Sheet | `manta sheets read <sheet> [--tab '<name>'] [--range A1:F50]`, `manta sheets write\|append <sheet> --values '[[...]]'`, `manta sheets upsert <sheet> --key <column> --values ...`, `manta sheets create '<title>'` |

## Attribution

When someone other than your owner asked, `manta gmail draft`, `manta calendar create`, and `manta docs comment` automatically end what you write with `"asked by <name> via <you>"`, and `manta drive share` puts it in the invite email.
