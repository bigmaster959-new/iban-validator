# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun competition](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/bigmaster959-new/iban-validator/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/bigmaster959-new/iban-validator/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Validates bulk IBAN lines as fast as possible in Node.js 22 (`main.ts`,
standard library only).

One pass over the raw input Buffer, byte by byte -- no string splitting, no
regex, no per-line allocation beyond the answer itself. Spaces are skipped
in place, lower-case folds to upper by clearing one bit, and the mod-97
checksum accumulates as characters stream by: characters from position 4
onward feed the running remainder directly while the first four are stashed
and folded in at end of line (the IBAN rotation). Non-ASCII bytes mark the
line pattern-invalid, with UTF-8 continuation bytes not counted as
characters so the leading-letters and 15..34 length rules stay exact.
Answer lines come from a prebuilt table for all 676 country-code pairs.

Reads the single file in `/input`, writes `/output/<id>.out`
(stdin/stdout when run by hand).

Referral: https://make.fun/?ref=3y5654gr
