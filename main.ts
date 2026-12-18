// Fastest Bulk IBAN Checksum Validator in Node.
//
// One pass over the raw input Buffer, byte by byte -- no string splitting,
// no regex, no per-line allocation until the answer line itself:
//   * spaces (0x20) are skipped in place, lower-case letters fold to upper
//     by clearing one bit;
//   * the mod-97 checksum accumulates as characters stream by: characters
//     from position 4 on feed the running remainder directly, the first
//     four are stashed and folded in at end of line (the IBAN rotation);
//   * a letter contributes two decimal digits (A=10 .. Z=35), so it steps
//     the remainder by *100, a digit by *10;
//   * any byte outside [0-9A-Za-z ] -- including every byte of a multi-byte
//     UTF-8 character -- marks the line pattern-invalid, while UTF-8
//     continuation bytes are not counted as characters, so the first-two-
//     characters rule and the 15..34 length rule stay character-exact.
// Reads the single file in /input, writes /output/<id>.out; with no /input
// (running by hand) it reads stdin and writes stdout.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";

// Prebuilt answer lines for every country-code pair: no per-line concat.
const VALID_LINES = [];
const INVALID_LINES = [];
for (let a = 65; a <= 90; a++) {
  for (let b = 65; b <= 90; b++) {
    const cc = String.fromCharCode(a, b);
    VALID_LINES.push(cc + " VALID");
    INVALID_LINES.push(cc + " INVALID");
  }
}

function validate(buf) {
  const answers = [];
  let pos = 0; // non-space characters seen on this line
  let c0 = 0; // first character (upper-cased), 0 if none / not A-Z
  let c1 = 0; // second character, same convention
  let ok = true; // pattern still matches /^[A-Z]{2}\d{2}[A-Z0-9]+$/
  let rem = 0; // running mod-97 of characters from position 4 onward
  // Values of the first four characters, folded in at end of line.
  let h0 = 0, h1 = 0, h2 = 0, h3 = 0;
  let lineHasBytes = false;

  const finishLine = () => {
    if (c0 === 0 || c1 === 0) {
      answers.push("XX INVALID");
    } else {
      let valid = ok && pos >= 15 && pos <= 34;
      if (valid) {
        // Append the rotated head: two letters (2 digits each), two digits.
        let r = (rem * 100 + h0) % 97;
        r = (r * 100 + h1) % 97;
        r = (r * 10 + h2) % 97;
        r = (r * 10 + h3) % 97;
        valid = r === 1;
      }
      const idx = (c0 - 65) * 26 + (c1 - 65);
      answers.push(valid ? VALID_LINES[idx] : INVALID_LINES[idx]);
    }
    pos = 0;
    c0 = 0;
    c1 = 0;
    ok = true;
    rem = 0;
    lineHasBytes = false;
  };

  for (let i = 0; i < buf.length; i++) {
    const b = buf[i];
    if (b === 10) {
      // LF ends the line (the final LF starts no further line).
      finishLine();
      continue;
    }
    lineHasBytes = true;
    if (b === 32) continue; // spaces are removed
    if (b >= 128) {
      // Non-ASCII: never a leading A-Z, never matches the pattern.
      // Continuation bytes (10xxxxxx) belong to the previous character.
      if ((b & 0xc0) !== 0x80) {
        if (pos === 0) c0 = 0;
        else if (pos === 1) c1 = 0;
        pos++;
      }
      ok = false;
      continue;
    }
    // Fold lower-case to upper-case; digits and symbols pass through.
    const ch = b >= 97 && b <= 122 ? b - 32 : b;
    const isLetter = ch >= 65 && ch <= 90;
    const isDigit = ch >= 48 && ch <= 57;
    if (pos === 0) c0 = isLetter ? ch : 0;
    else if (pos === 1) c1 = isLetter ? ch : 0;
    if (pos < 2) {
      if (!isLetter) ok = false;
      else if (pos === 0) h0 = ch - 55;
      else h1 = ch - 55;
    } else if (pos < 4) {
      if (!isDigit) ok = false;
      else if (pos === 2) h2 = ch - 48;
      else h3 = ch - 48;
    } else if (isDigit) {
      rem = (rem * 10 + (ch - 48)) % 97;
    } else if (isLetter) {
      rem = (rem * 100 + (ch - 55)) % 97;
    } else {
      ok = false;
    }
    pos++;
  }
  // A last line without a trailing LF still gets its answer.
  if (lineHasBytes || pos > 0) finishLine();
  return answers.join("\n") + "\n";
}

// Graded runs: exactly one file in /input, answer to /output/<id>.out.
let names = [];
try {
  names = readdirSync("/input");
} catch {
  names = [];
}
if (names.length > 0) {
  const name = names[0];
  const result = validate(readFileSync("/input/" + name));
  mkdirSync("/output", { recursive: true });
  const outName = name.endsWith(".in") ? name.slice(0, -3) + ".out" : name + ".out";
  writeFileSync("/output/" + outName, result);
} else {
  process.stdout.write(validate(readFileSync(0)));
}
