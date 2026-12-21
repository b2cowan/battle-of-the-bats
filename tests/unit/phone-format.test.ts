/**
 * A phone box lays a number out as "(416) 904-0390" while it is typed — the pure half of `PhoneInput`.
 * What matters is what it leaves ALONE (extensions, other countries, too many digits) and that a
 * Backspace is never trapped by punctuation the formatter keeps putting back.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, it } from 'node:test';
import { caretAfterDigits, displayPhone, formatPhone } from '../../lib/phone-format.ts';

describe('formatPhone', () => {
  it('lays out ten digits, typed, pasted or already punctuated', () => {
    assert.equal(formatPhone('4169040390'), '(416) 904-0390');
    assert.equal(formatPhone('416-904-0390'), '(416) 904-0390');
    assert.equal(formatPhone('(416) 904-0390'), '(416) 904-0390');
    assert.equal(formatPhone('416.904.0390'), '(416) 904-0390');
  });

  it('drops a leading country code 1 (the screenshot that started this)', () => {
    assert.equal(formatPhone('14169040390'), '(416) 904-0390');
    assert.equal(formatPhone('+1 416 904 0390'), '(416) 904-0390');
  });

  it('builds up as digits arrive', () => {
    assert.equal(formatPhone('4'), '(4');
    assert.equal(formatPhone('416'), '(416');
    assert.equal(formatPhone('4169'), '(416) 9');
    assert.equal(formatPhone('416904'), '(416) 904');
    assert.equal(formatPhone('4169040'), '(416) 904-0');
  });

  it('lets Backspace through the punctuation', () => {
    assert.equal(formatPhone('(416) '), '(416');
    assert.equal(formatPhone('(416) 904-'), '(416) 904');
    assert.equal(formatPhone('('), '');
    assert.equal(formatPhone(''), '');
  });

  it('leaves what it cannot be sure of exactly as typed', () => {
    assert.equal(formatPhone('416 904 0390 x22'), '416 904 0390 x22');
    assert.equal(formatPhone('+44 20 7946 0958'), '+44 20 7946 0958');
    assert.equal(formatPhone('41690403901'), '41690403901');
  });
});

describe('displayPhone', () => {
  it('lays out a complete saved number', () => {
    assert.equal(displayPhone('905-555-0141'), '(905) 555-0141');
    assert.equal(displayPhone('+19055550141'), '(905) 555-0141');
  });

  it('leaves a number that is not complete, or not ours, as saved', () => {
    for (const saved of ['555-0100', '416 904 0390 x22', '+44 20 7946 0958', '1234567890', '416-555-0100 / 905-555-0141', '']) {
      assert.equal(displayPhone(saved), saved);
    }
    assert.equal(displayPhone(null), null);
    assert.equal(displayPhone(undefined), undefined);
  });
});

describe('caretAfterDigits', () => {
  it('keeps the caret after the same digit once the text is reshaped', () => {
    assert.equal(caretAfterDigits('(416) 904-0390', 0), 0);
    assert.equal(caretAfterDigits('(416) 904-0390', 3), 4);
    assert.equal(caretAfterDigits('(416) 904-0390', 4), 7);
    assert.equal(caretAfterDigits('(416) 904-0390', 10), 14);
    assert.equal(caretAfterDigits('(416', 9), 4);
  });
});

describe('every phone box uses PhoneInput', () => {
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? files(`${dir}/${e.name}`) : e.name.endsWith('.tsx') ? [`${dir}/${e.name}`] : []);

  it('no screen asks for a phone keyboard without it', () => {
    // A form's own field helper says `type: 'tel'` or passes 'tel', so the quoted word is what is looked for.
    const missed = [...files('app'), ...files('components')]
      .filter(f => f !== 'components/shared/PhoneInput.tsx')
      .filter(f => {
        const code = readFileSync(f, 'utf8');
        return /['"]tel['"]/.test(code) && !code.includes("@/components/shared/PhoneInput'");
      });
    assert.deepEqual(missed, []);
  });
});
