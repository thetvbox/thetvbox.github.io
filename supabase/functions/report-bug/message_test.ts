import { deepStrictEqual as assertEquals } from 'node:assert'
import { issueFor } from './message.ts'

Deno.test('a report names its member and where it happened', () => {
  assertEquals(issueFor({ title: ' It broke ', description: 'Twice.', page: '/home', appVersion: '1.4', userAgent: 'iOS' }, 'ada'), {
    title: 'It broke',
    body: 'Twice.\n\n---\nReported by: ada\nPage: /home\nApp version: 1.4\nUser agent: iOS\n\n' +
      '_Filed automatically from the TV Box app’s in-app bug report form._',
  })
})

Deno.test('a report can mention nobody, embed nothing, and name only its own member', () => {
  const issue = issueFor({
    title: 'Hi @octocat\nand #12',
    description: '@org/team <img src=x> ![pixel](https://evil.test/a.png) owner/repo#4',
    username: 'someone_else',
    page: '/x\n@everyone',
  }, 'ada')!
  assertEquals(issue.title, 'Hi @\u200boctocat and #\u200b12')
  assertEquals(/[@#]\w|<|(?<!\\)!\[/.test(issue.body), false)
  assertEquals(issue.body.includes('someone_else'), false)
  assertEquals(issue.body.includes('Page: /x @\u200beveryone'), true)
})

Deno.test('a report is cut to size, and one with nothing in it is refused', () => {
  assertEquals(issueFor({ title: 'a'.repeat(500), description: 'b'.repeat(9000) }, 'ada')!.title.length, 200)
  assertEquals(issueFor({ title: 'a', description: 'b'.repeat(9000) }, 'ada')!.body.startsWith('b'.repeat(4000) + '\n'), true)
  for (const payload of [null, 5, {}, { title: 'Only a title' }, { title: ' ', description: 'x' }, { title: 'x', description: 7 }]) {
    assertEquals(issueFor(payload, 'ada'), null)
  }
})
