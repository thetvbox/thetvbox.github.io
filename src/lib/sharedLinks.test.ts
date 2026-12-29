import { describe, expect, it } from 'vitest'
import { appLink, sharedListLink, sharedPage, sharedProfileLink, sharedShowLink, tidiedAddress } from './sharedLinks'

describe('shared links', () => {
  it('give previews a path of their own, and the app the part after # it has always read', () => {
    expect(sharedShowLink(95396)).toBe('https://thetvbox.github.io/show/95396/#/show/95396')
    expect(sharedProfileLink('ada')).toBe('https://thetvbox.github.io/u/#/u/ada')
    expect(sharedListLink('ada', 'l1')).toBe('https://thetvbox.github.io/list/#/u/ada/lists/l1')
  })

  it('have a way into the app from this website, a list opening its owner', () => {
    expect(appLink({ kind: 'show', showId: 7 })).toBe('tvbox://show?id=7&name=')
    expect(appLink({ kind: 'profile', username: 'ada' })).toBe('tvbox://profile?username=ada')
    expect(appLink({ kind: 'list', username: 'ada' })).toBe('tvbox://profile?username=ada')
  })

  it('name the show, person or list a route is about, and no other page', () => {
    expect(sharedPage('/show/95396')).toEqual({ kind: 'show', showId: 95396 })
    expect(sharedPage('/u/ada')).toEqual({ kind: 'profile', username: 'ada' })
    expect(sharedPage('/u/ada/lists/l1')).toEqual({ kind: 'list', username: 'ada' })
    for (const other of ['/home', '/show/x', '/u/ada/shows/7', '/compare/ada']) expect(sharedPage(other)).toBeNull()
  })

  it('lose their path once the page is open, even when a messaging app cut off the end', () => {
    expect(tidiedAddress({ pathname: '/show/95396/', hash: '#/show/95396' })).toBe('/#/show/95396')
    expect(tidiedAddress({ pathname: '/u/', hash: '#/u/ada' })).toBe('/#/u/ada')
    expect(tidiedAddress({ pathname: '/show/95396', hash: '' })).toBe('/#/show/95396')
    expect(tidiedAddress({ pathname: '/u/', hash: '' })).toBe('/')
    expect(tidiedAddress({ pathname: '/', hash: '#/home' })).toBeNull()
    expect(tidiedAddress({ pathname: '/index.html', hash: '' })).toBeNull()
  })
})
