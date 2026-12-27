import { test, expect, type Page } from '@playwright/test'
test('CPU menu, toss and delivery', async ({ page }) => {
  await page.goto('/')
  await page.locator('#btn-start-game').click()
  await page.getByText('Classic', { exact: true }).click()
  for (const id of ['confirm-class', 'toss-bat', 'num-2']) await page.locator('#btn-' + id).click()
  await expect(page.locator('#btn-num-2')).toBeDisabled()
})
test('practice starts real WASM with fake camera, then releases camera', async ({ page }) => {
  await page.goto('/')
  await page.getByText('Gesture Practice').click()
  await expect(page.getByText('No hand detected')).toBeVisible({ timeout: 30000 })
  // One overlay clear per completed inference, including frames without a hand.
  const samples = await page.locator('.local canvas').evaluate(async (element) => {
    const ctx = (element as HTMLCanvasElement).getContext('2d')!
    const clear = ctx.clearRect.bind(ctx)
    let count = 0
    ctx.clearRect = (...args) => {
      count++
      clear(...args)
    }
    const start = performance.now()
    await new Promise((resolve) => setTimeout(resolve, 2000))
    ctx.clearRect = clear
    return (count * 1000) / (performance.now() - start)
  })
  console.log('Fake camera, no hand, inference frames/s', samples.toFixed(1))
  expect(samples).toBeGreaterThan(0)
  const track = await page
    .locator('video')
    .evaluateHandle((v) => ((v as HTMLVideoElement).srcObject as MediaStream).getVideoTracks()[0])
  await page.getByText('Main menu').click()
  await expect.poll(() => track.evaluate((t) => t.readyState)).toBe('ended')
})
test('two browsers negotiate, gate video and score together', async ({ browser }) => {
  const players = await Promise.all([
    browser.newPage(),
    browser.newPage({ viewport: { width: 390, height: 844 } }),
  ])
  const [a, b] = players
  async function remoteIsBlack(p: Page) {
    return p
      .locator('video')
      .last()
      .evaluate((element) => {
        const video = element as HTMLVideoElement
        if (video.readyState < 2) return null
        const canvas = document.createElement('canvas')
        const ctx = canvas.getContext('2d')!
        ctx.drawImage(video, 0, 0, 16, 16)
        const rgba = ctx.getImageData(0, 0, 16, 16).data
        return rgba.every((v, i) => i % 4 === 3 || v < 12)
      })
  }
  async function gesture(p: Page, n: number) {
    await p.evaluate((x) => (document.body.dataset.gesture = String(x)), n)
  }
  for (const [i, p] of players.entries()) {
    p.on('pageerror', (e) => console.error(e))
    await p.addInitScript(() => {
      const original = RTCPeerConnection.prototype.addTrack
      RTCPeerConnection.prototype.addTrack = function (track, ...streams) {
        Object.defineProperty(window, 'outgoing', { configurable: true, value: track })
        return original.call(this, track, ...streams)
      }
    })
    // Replace only detector output in the test browser. The actual video tracks and sockets remain in use.
    await p.route('**/src/camera/tracker.ts*', (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: `
 export async function loadTracker(){return {close(){}}}
 export function track(m,v,c,report){
 const id=setInterval(()=>report({value:Number(document.body.dataset.gesture||0),hint:'Fixture'},performance.now()),40)
 return ()=>clearInterval(id)
 }`,
      }),
    )
    await p.goto('/')
    await p.getByText('Online Camera Multiplayer').click()
    await p.getByPlaceholder('Your name').fill(i ? 'Bob' : 'Alice')
    await expect(p.getByText('Camera active')).toBeVisible()
  }
  await a.getByText('Create private room').click()
  await b.getByPlaceholder('6 characters').fill(await a.locator('b.font-orbitron').innerText())
  await b.getByText('Join room').click()
  for (const p of players) {
    await expect(p.getByText('Connected', { exact: true })).toBeVisible({ timeout: 15000 })
    await expect
      .poll(() =>
        p
          .locator('video')
          .last()
          .evaluate((v) => (v as HTMLVideoElement).videoWidth),
      )
      .toBeGreaterThan(0)
    await expect.poll(() => remoteIsBlack(p)).toBe(false)
    await p.getByRole('button', { name: 'Ready', exact: true }).click()
  }
  await a.getByText(/won the toss/).waitFor()
  const alice = (await a.getByText(/won the toss/).innerText()).includes('Alice')
  await (alice ? a : b).getByRole('button', { name: alice ? /^bat$/i : /^bowl$/i }).click()
  for (const p of players) {
    await expect(p.locator('.count')).toHaveText('3')
    expect(await p.evaluate(() => Reflect.get(window, 'outgoing').enabled)).toBe(false)
  }
  await Promise.all(
    players.map((p) =>
      expect.poll(() => remoteIsBlack(p), { timeout: 1900, intervals: [50] }).toBe(true),
    ),
  )
  for (const n of [2, 4]) {
    await Promise.all(
      players.map((p) =>
        p.waitForFunction(() => document.querySelector('.count')?.textContent === 'SHOW!', undefined, {
          timeout: 8000,
          polling: 20,
        }),
      ),
    )
    await gesture(a, n)
    await a.waitForFunction(
      () => document.querySelector('.count')?.textContent?.includes('Locked'),
      undefined,
      { timeout: 1300, polling: 20 },
    )
    await expect(b.locator('.result')).toHaveCount(0)
    await gesture(b, 2)
    for (const p of players) {
      await expect(p.locator('.result')).toContainText(n === 2 ? 'OUT!' : 'FOUR!')
      await expect(p.getByTestId('score')).toHaveText(n === 2 ? '0 / 1' : '4 / 1')
      expect(await p.evaluate(() => Reflect.get(window, 'outgoing').enabled)).toBe(true)
      await gesture(p, 0)
    }
  }
  await b.reload()
  await expect(b.getByTestId('score')).toHaveText('4 / 1')
  await expect(a.getByText(/Paused/)).toBeVisible()
  for (const p of players) await p.close()
})
