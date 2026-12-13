# JSON API

Send requests to `/api.php?op=NAME` on the same origin. Use cookies and JSON objects for every POST. Pass GET parameters in the query string. Successful responses use HTTP 200. The API returns JSON scalars, arrays or objects without an envelope. This is an operation router. The browser never connects to MariaDB directly.

| Operation | Method | Access | Fields | Response | Common failures |
|---|---|---|---|---|---|
| me | GET | Anyone | — | User or null | 500 |
| register | POST | Anyone | name, email, password | User | EMAIL_TAKEN, SHORT |
| login | POST | Anyone | email, password | User | INVALID_LOGIN, LIMIT |
| logout | POST | User | {} | true | SIGN_IN |
| profile | POST | User | name | User | FIELD |
| email | POST | User | current, email | User | PASSWORD, EMAIL_TAKEN |
| password | POST | User | current, password | User | PASSWORD, LENGTH |
| delete_account | POST | User | current | true | TRANSFER, WAIT |
| rooms | GET | User | — | Array with size, phase, voted, round_no | SIGN_IN |
| create | POST | User | title | Code | FIELD |
| join | POST | User | code | Code | INVITE, ROOM_NOT_FOUND, BLOCKED |
| room | GET | Member | code | Snapshot | UNAVAILABLE |
| movies | GET | User | q?, genre?, skip?, provider? | films, genres, next, source | SEARCH, GENRE, OFFSET, CATALOG |
| details | POST | User | movie | description | REFRESH, CATALOG |
| translate | POST | User | movie, code? | translated | INVALID |
| nominate | POST | Member | R, movie | true | REFRESH, DUPLICATE_FILM |
| unnominate | POST | Host or nominator | R, nominee | true | OWNER, NOMINEE |
| open | POST | Host | R, minutes? | true | PHASE, DEADLINE |
| vote | POST | Member | R, nominee | true | BALLOT, EXPIRED |
| close | POST | Host | R | true | EMPTY, PHASE |
| raffle | POST | Host | R | true | PHASE |
| runoff | POST | Host | R | true | PHASE |
| new_round | POST | Host | R | true | PHASE |
| transfer | POST | Host | R, member | true | MEMBER |
| remove_member | POST | Host | R, member | true | MEMBER, WAIT |
| allow_member | POST | Host | R, member | true | MEMBER, HOST |
| leave | POST | Non-host member | R | true | MEMBER, WAIT |
| delete_room | POST | Host | R | true | HOST |

R means both `code` (eight hexadecimal characters) and `round` (integer). `movie` is a catalog identifier such as tt0114709. `nominee` is the numeric ID in the current room. `member` refers to a user ID. Passwords require at least eight characters when set, up to 72 UTF-8 bytes. A User includes id, name, email, created_at and rooms.

A snapshot contains room, nominees, myVote, members, memberCount, history, now, winner, tieBroken and tiedNominees. The server omits totals until closed. When closed with a tie, winner initially stays null. Use raffle or runoff. Minutes range from 0 (unlimited) through 1440. After expiry the server rejects further votes. The host closes manually. If no one voted by expiry, closing goes back to nominations.

Example vote request

```json
{"code":"ACED2026","round":1,"nominee":2}
```

An example HTTP 409 response

```json
{"code":"STALE","error":"The room has moved to another round. Refresh and try again."}
```

Other shared statuses include 400 malformed JSON, 401 authentication, 403 permission, 404 room or nominee, 405 method, 415 media type, 422 validation, 429 attempt limit, 500 internal failure and 503 catalog unavailable. Arabic mappings live in src/i18n/errors.js. A missing membership returns 404 to avoid exposing room details. Removed accounts receive 403 BLOCKED until explicitly allowed again. Only the host receives the blocked list. The room list marks the session’s latest room with recent.

Use provider=auto or provider=ghibli. Sources include live, cache, stale, ghibli-live, ghibli-cache, ghibli-stale, fallback and demo. Always display the reported source.
