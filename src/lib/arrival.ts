import { tidiedAddress } from './sharedLinks'

/** An iPhone or iPad, which is where the app is; an iPad says it's a Mac, but a Mac has no touch screen. */
export function isAppleMobile({ userAgent, maxTouchPoints }: Pick<Navigator, 'userAgent' | 'maxTouchPoints'>): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (userAgent.includes('Macintosh') && maxTouchPoints > 1)
}

let landing: string | null = null

/** Notes the page this visit opened on, for as long as the visitor hasn't chosen the website. */
export function noteArrival(location: Pick<Location, 'pathname' | 'hash'>): void {
  landing = (tidiedAddress(location) ?? location.hash).replace(/^\/?#/, '')
}

/** Whether a link just brought someone here on a device that could have the app, which is offered before the website. */
export function arrivedByLink(pathname: string): boolean {
  return landing === pathname && isAppleMobile(navigator)
}

/** Goes on to the website for the rest of this visit. */
export function stayOnWebsite(): void {
  landing = null
}
