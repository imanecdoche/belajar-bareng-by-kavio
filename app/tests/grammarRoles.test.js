import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeSentenceRoles } from '../src/lib/grammarEngine.js';

function check(sentence, expected) {
  const [line] = analyzeSentenceRoles(sentence);
  assert.equal(line.map(part => part.text).join(' '), sentence);
  assert.deepEqual(line.map(part => part.role), expected, sentence);
}

test('subjects follow the auxiliary in direct questions', () => {
  check('Are you ready?', ['Helper (Be)', 'Subject', 'Adjective']);
  check('Is the door open?', ['Helper (Be)', 'Subject', 'Adjective']);
  check('Where is my book?', ['Question Word', 'Helper (Be)', 'Subject']);
  check('Are the students at school?', ['Helper (Be)', 'Subject', 'Preposition', 'Noun']);
  check('Isn’t she a teacher?', ['Helper (Be)', 'Subject', 'Noun']);
  check('Do you like English?', ['Helper', 'Subject', 'Main Verb', 'Noun']);
  check('Have you eaten?', ['Helper', 'Subject', 'Main Verb']);
  check('I will help you.', ['Subject', 'Helper', 'Main Verb', 'Object']);
});

test('contracted subjects keep their spelling and do not create a second subject', () => {
  check("I'm a student.", ['Subject + Be', 'Noun']);
  check('We’re students.', ['Subject + Be', 'Noun']);
  check('She’s reading a book.', ['Subject + Be', 'Main Verb', 'Noun']);
  check("He's been sick.", ['Subject + Helper', 'Helper (Be)', 'Adjective']);
  check('They’re not late.', ['Subject + Be', 'Adverb', 'Adjective']);
  check("My uncle's car is red.", ['Subject', 'Helper (Be)', 'Adjective']);
});

test('nominal, verbal and time phrases remain distinct', () => {
  check('I am not a doctor.', ['Subject', 'Helper (Be)', 'Adverb', 'Noun']);
  check('My uncle is a doctor.', ['Subject', 'Helper (Be)', 'Noun']);
  check('They were at home.', ['Subject', 'Helper (Be)', 'Preposition', 'Noun']);
  check('I open the door.', ['Subject', 'Main Verb', 'Noun']);
  check('We study at 7:30 pm.', ['Subject', 'Main Verb', 'Adverb of Time']);
  check('She has lived here for two years.', ['Subject', 'Helper', 'Main Verb', 'Adverb', 'Adverb of Time']);
});

test('retain punctuation, empty lines and clause boundaries', () => {
  check('“I’m happy.” Are you?', ['Subject + Be', 'Adjective', 'Helper (Be)', 'Subject']);
  const lines = analyzeSentenceRoles('Is he here?\n\nHe is at home.');
  assert.deepEqual(lines[1], []);
  assert.deepEqual(lines[2].map(part => part.text), ['He', 'is', 'at', 'home.']);
});
