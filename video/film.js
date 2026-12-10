/* Blip film: one paused timeline, everything a function of its time. */
(function () {
  const tl = gsap.timeline({ paused: true })
  const $ = (s) => document.querySelector(s)

  /* ---------- titles: split into words once, blur each word in ---------- */
  document.querySelectorAll('[data-words]').forEach((el) => {
    const parts = [...el.childNodes]
    el.textContent = ''
    parts.forEach((n) => {
      if (n.nodeType !== 3) {
        n.classList.add('w')
        el.appendChild(n)
        return
      }
      n.textContent.split(/(\s+)/).forEach((w) => {
        if (!w) return
        if (/^\s+$/.test(w)) return el.appendChild(document.createTextNode(' '))
        const s = document.createElement('span')
        s.className = 'w'
        s.textContent = w
        el.appendChild(s)
      })
    })
  })
  const titleIn = (sel, t, gap = 0.07) =>
    tl.fromTo(sel + ' .w', { opacity: 0, filter: 'blur(8px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.16, stagger: gap, ease: 'power1.out' }, t)
  const titleOut = (sel, t) => tl.to(sel, { opacity: 0, filter: 'blur(8px)', duration: 0.22, ease: 'power2.in' }, t)

  /* ---------- the robot rig ---------- */
  const FACE_UP = 273 // the glass centre, above the feet, at scale 1
  const B = { x: 1440, y: 1750, s: 1.25 } // it waits below the frame while the logos are up
  const XS = [351, 426, 501, 576, 651, 726, 801, 876, 951]
  const shape = (ys) => 'M' + XS.map((x, i) => `${x} ${606 + ys[i]}`).join(' L')
  const FACES = {
    flat: shape([0, 0, 0, 0, 0, 0, 0, 0, 0]),
    jolt: shape([-46, -40, -48, -36, -42, 30, 62, 54, 70]),
    smile: shape([-34, -8, 12, 24, 28, 24, 12, -8, -34]),
  }
  $('#bot-line').setAttribute('d', FACES.flat)
  gsap.set('#bot-pos', { x: B.x, y: B.y, scale: B.s, transformOrigin: '0px 0px' })
  gsap.set(['#bot-arc', '#bot-squash', '#bot-breath'], { transformOrigin: '0px 0px' })
  gsap.set('#bot-tilt', { rotation: -3, transformOrigin: '0px 0px' })
  tl.to('#bot-breath', { scaleY: 1.014, scaleX: 0.994, duration: 1.7, ease: 'sine.inOut', yoyo: true, repeat: 17 }, 0)

  const take = (t, amt = 1) => {
    tl.to('#bot-squash', { scaleY: 1 - 0.12 * amt, scaleX: 1 + 0.09 * amt, duration: 0.12, ease: 'power2.out' }, t)
    tl.to('#bot-squash', { scaleY: 1 + 0.08 * amt, scaleX: 1 - 0.05 * amt, duration: 0.14, ease: 'power2.out' }, t + 0.12)
    tl.to('#bot-squash', { scaleY: 1, scaleX: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)' }, t + 0.26)
  }
  const hop = (t, to, dur = 0.5, h = 80) => {
    tl.to('#bot-squash', { scaleY: 0.86, scaleX: 1.1, duration: 0.12, ease: 'power2.out' }, t)
    const t1 = t + 0.12
    Object.assign(B, to)
    tl.to('#bot-squash', { scaleY: 1.07, scaleX: 0.95, duration: 0.1, ease: 'power2.out' }, t1)
    tl.to('#bot-pos', { x: B.x, y: B.y, scale: B.s, duration: dur, ease: 'power2.inOut' }, t1)
    tl.to('#bot-arc', { y: -h, duration: dur / 2, ease: 'power2.out' }, t1)
    tl.to('#bot-arc', { y: 0, duration: dur / 2, ease: 'power2.in' }, t1 + dur / 2)
    tl.to('#bot-squash', { scaleY: 0.88, scaleX: 1.09, duration: 0.08, ease: 'power2.out' }, t1 + dur)
    tl.to('#bot-squash', { scaleY: 1, scaleX: 1, duration: 0.45, ease: 'elastic.out(1, 0.5)' }, t1 + dur + 0.08)
  }
  const tilt = (t, deg, dur = 0.4) => tl.to('#bot-tilt', { rotation: deg, duration: dur, ease: 'power2.out' }, t)
  const face = (t, name, dur = 0.2) => tl.to('#bot-line', { attr: { d: FACES[name] }, duration: dur, ease: 'power2.out' }, t)
  let dash = 0
  const read = (t, dur, speed = 150) => {
    dash -= speed * dur
    tl.to('#bot-line', { strokeDashoffset: dash, duration: dur, ease: 'none' }, t)
  }
  const blink = (t) => {
    tl.to('#bot-line', { opacity: 0.2, duration: 0.05, ease: 'none' }, t)
    tl.to('#bot-line', { opacity: 1, duration: 0.09, ease: 'none' }, t + 0.07)
  }

  /* The robot points with its own ticker: a dashed amber line from its face to what it presses. */
  gsap.set('.beam', { autoAlpha: 0 })
  const beam = (id, t, target, hold = 0.12) => {
    const fx = B.x - 150 * B.s
    const fy = B.y - FACE_UP * B.s
    const dx = target.x - fx
    const dy = target.y - fy
    gsap.set(id, { x: fx, y: fy - 5, width: Math.hypot(dx, dy), rotation: (Math.atan2(dy, dx) * 180) / Math.PI, transformOrigin: '0px 50%' })
    take(t - 0.16, 0.5)
    tl.to('#bot-line', { attr: { 'stroke-width': 40 }, duration: 0.1, ease: 'power2.out' }, t - 0.05)
    tl.to('#bot-line', { attr: { 'stroke-width': 26 }, duration: 0.3, ease: 'power2.out' }, t + 0.25)
    tl.set(id, { autoAlpha: 1 }, t)
    tl.fromTo(id, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.2, ease: 'power2.in', immediateRender: false }, t)
    tl.to(id, { clipPath: 'inset(0% 0% 0% 100%)', duration: 0.18, ease: 'power2.out' }, t + 0.2 + hold)
    tl.set(id, { autoAlpha: 0 }, t + 0.2 + hold + 0.18)
    return t + 0.2 // the moment it touches
  }
  gsap.set('.press', { opacity: 0 })
  const press = (id, t) => {
    tl.to(id, { opacity: 1, duration: 0.06, ease: 'none' }, t)
    tl.to(id, { opacity: 0, duration: 0.22, ease: 'power1.out' }, t + 0.1)
  }

  /* ---------- pieces of the app, brought forward and put back ---------- */
  gsap.set('.iso', { autoAlpha: 0, transformOrigin: '0px 0px', boxShadow: '0px 0px 0px rgba(20,22,27,0)' })
  const iso = (id, tIn, tOut, to) => {
    const el = $(id)
    const left = parseFloat(el.style.left)
    const top = parseFloat(el.style.top)
    tl.set(id, { autoAlpha: 1 }, tIn)
    tl.to(id, { x: to.left - left, y: to.top - top, scale: to.scale, boxShadow: '0px 18px 46px rgba(20,22,27,0.16)', duration: 0.55, ease: 'power3.out' }, tIn)
    if (tOut == null) return // it leaves with the stage instead
    tl.to(id, { x: 0, y: 0, scale: 1, boxShadow: '0px 0px 0px rgba(20,22,27,0)', duration: 0.42, ease: 'power3.inOut' }, tOut)
    tl.set(id, { autoAlpha: 0 }, tOut + 0.42)
  }

  /* ---------- screens inside the phone ---------- */
  const SCREENS = ['#story', '#scr-drawing', '#scr-build-1', '#scr-build-2', '#scr-signin', '#scr-start', '#scr-run', '#scr-news']
  gsap.set(SCREENS, { autoAlpha: 0 })
  const fadeIn = (id, t, dur = 0.2) => tl.to(id, { autoAlpha: 1, duration: dur, ease: 'none' }, t)
  const slideIn = (id, t, from) => {
    gsap.set(id, from)
    tl.set(id, { autoAlpha: 1 }, t)
    tl.to(id, { x: 0, y: 0, duration: 0.45, ease: 'expo.out' }, t)
  }

  /* The film is cut to 120 beats a minute: the things that happen land on half-second marks. */

  /* ================= 0. Opening: whose data and whose phone (0 to 2) ================= */
  gsap.set('#n1', { opacity: 0 })
  tl.fromTo('#logos', { scale: 1.06 }, { scale: 1, duration: 1.5, ease: 'expo.out' }, 0)
  tl.to('#logos', { opacity: 0, filter: 'blur(10px)', duration: 0.25, ease: 'power2.in' }, 1.5)
  hop(1.38, { y: 800 }, 0.5, 120) // the robot jumps in from below and lands on 2
  tl.to('#n1', { opacity: 1, duration: 0.25, ease: 'none' }, 1.8)

  /* ================= 1. Night: the robot watches SOL (2 to 5.3) ================= */
  const calm = []
  for (let i = 0; i <= 37; i++) calm.push([120 + i * 21, 480 + 24 * Math.sin(i / 2.3) + 11 * Math.sin(i / 0.9)])
  const last = calm[calm.length - 1]
  const fall = [last, ...[[20, 10], [40, 44], [60, 112], [80, 180], [100, 226], [120, 250], [140, 264]].map(([dx, dy]) => [last[0] + dx, last[1] + dy])]
  const toD = (pts) => 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L')
  const along = (pts) => {
    const acc = [0]
    for (let i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    const total = acc[acc.length - 1]
    return {
      total,
      at: (p) => {
        const d = p * total
        let i = 1
        while (i < acc.length - 1 && acc[i] < d) i++
        const f = (d - acc[i - 1]) / (acc[i] - acc[i - 1] || 1)
        return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]
      },
    }
  }
  const calmPath = along(calm)
  const fallPath = along(fall)
  $('#chart-calm').setAttribute('d', toD(calm))
  $('#chart-fall').setAttribute('d', toD(fall))
  gsap.set('#chart-calm', { strokeDasharray: calmPath.total, strokeDashoffset: calmPath.total * 0.14 })
  gsap.set('#chart-fall', { strokeDasharray: fallPath.total, strokeDashoffset: fallPath.total, opacity: 0 })
  tl.set('#chart-fall', { opacity: 1 }, 2.5)
  const head = (pt) => gsap.set('#chart-head', { attr: { cx: pt[0], cy: pt[1] } })
  const chart = { calm: 0.86, fall: 0, price: 66.38 }
  head(calmPath.at(chart.calm))
  tl.to(chart, { calm: 1, duration: 0.5, ease: 'none', onUpdate: () => {
    gsap.set('#chart-calm', { strokeDashoffset: calmPath.total * (1 - chart.calm) })
    if (chart.fall === 0) head(calmPath.at(chart.calm))
  } }, 2.0)
  tl.to(chart, { fall: 1, price: 62.71, duration: 0.6, ease: 'power2.in', onUpdate: () => {
    gsap.set('#chart-fall', { strokeDashoffset: fallPath.total * (1 - chart.fall) })
    if (chart.fall > 0) head(fallPath.at(chart.fall))
    $('#price-now').textContent = '$' + chart.price.toFixed(2)
  } }, 2.5)
  tl.to('#chart-head', { fill: '#ff6a62', attr: { r: 13 }, duration: 0.25, ease: 'power2.out' }, 2.7)
  gsap.set('#drop', { opacity: 0 })
  tl.to('#drop', { opacity: 1, duration: 0.15, ease: 'none' }, 3.1)

  read(2.0, 0.6, 60)
  hop(2.86, {}, 0.28, 60) // the take: it jumps where it stands
  face(2.98, 'jolt', 0.14)
  tilt(3.0, -9)
  titleIn('#t1', 3.5)
  blink(4.5)
  tl.to('#n1', { opacity: 0, filter: 'blur(10px)', duration: 0.25, ease: 'power2.in' }, 5.15)

  /* ================= 2. The phone buzzes (5.3 to 8.75) ================= */
  gsap.set('#lock-phone', { scale: 1.8, transformOrigin: '0px 0px' })
  gsap.set('#lock-pos', { y: 1000 })
  gsap.set('#note', { opacity: 0, y: -46, scale: 0.94, transformOrigin: '50% 50%' })
  gsap.set('#flood', { autoAlpha: 0, transformOrigin: '50% 50%' })
  face(5.2, 'flat', 0.25)
  hop(5.3, { x: 1420, y: 960, s: 1 }, 0.5, 90)
  tilt(5.5, -5)
  tl.to('#lock-pos', { y: 0, duration: 0.6, ease: 'expo.out' }, 5.4)
  take(5.84, 0.8)
  tl.to('#bot-line', { attr: { 'stroke-width': 40 }, duration: 0.1, ease: 'power2.out' }, 5.9)
  tl.to('#bot-line', { attr: { 'stroke-width': 26 }, duration: 0.4, ease: 'power2.out' }, 6.05)
  tl.to('#note', { opacity: 1, duration: 0.12, ease: 'none' }, 6.0)
  tl.to('#note', { y: 0, scale: 1, duration: 0.4, ease: 'back.out(1.4)' }, 6.0)
  ;[6, -5, 4, -3, 2, 0].forEach((x, i) => tl.to('#lock-phone', { x, duration: 0.05, ease: 'sine.inOut' }, 6.06 + i * 0.05))
  titleIn('#t2a', 6.4)
  titleOut('#t2a', 7.65)
  const tap1 = beam('#beam-1', 7.8, { x: 800, y: 750 }, 0.08)
  tl.to('#note', { scale: 0.96, duration: 0.08, ease: 'power2.out' }, tap1)
  tl.to('#note', { scale: 1, duration: 0.1, ease: 'power2.out' }, tap1 + 0.08)
  // The notification becomes the world: it grows past the frame and its fill is the day.
  tl.set('#flood', { autoAlpha: 1 }, 8.12)
  tl.to('#flood', { scale: 12, backgroundColor: '#ffffff', duration: 0.6, ease: 'power2.inOut' }, 8.12)
  tl.to('#lock-pos', { opacity: 0, filter: 'blur(14px)', duration: 0.28, ease: 'power1.in' }, 8.16)

  /* ================= 3. Day: the read (8.75 to 11.4) ================= */
  gsap.set('#ground-day', { opacity: 0 })
  gsap.set('#day-in', { autoAlpha: 0 })
  gsap.set('#bot-shadow', { opacity: 0 })
  tl.set('#ground-day', { opacity: 1 }, 8.75)
  tl.set('#night-in', { autoAlpha: 0 }, 8.75)
  tl.set('#day-in', { autoAlpha: 1 }, 8.75)
  tl.set('#bot-shadow', { opacity: 1 }, 8.75)
  gsap.set('#phone', { opacity: 0, scale: 1.06, y: 30, transformOrigin: '208px 455px' })
  tl.to('#phone', { opacity: 1, duration: 0.2, ease: 'none' }, 8.75)
  tl.to('#phone', { scale: 1, y: 0, duration: 0.5, ease: 'expo.out' }, 8.75)
  hop(8.78, { x: 1590, y: 1012, s: 1 }, 0.42, 70)
  tilt(9.0, -6)
  read(9.0, 0.7, 420)
  titleIn('#t3a', 9.0)
  fadeIn('#story', 9.7, 0.15)
  take(9.87, 0.6)
  iso('#x-read', 9.9, 11.0, { left: 650, top: 235, scale: 1.7 })
  tilt(9.95, -10)
  blink(10.6)
  tilt(11.0, -6)
  titleOut('#t3a', 11.05)

  /* ================= 4. The market check (11.4 to 14.1) ================= */
  tl.to('#story-page', { y: -395, duration: 0.5, ease: 'power2.inOut' }, 11.4)
  gsap.set('#trace-cover', { transformOrigin: '100% 50%' })
  iso('#x-check', 11.8, 13.8, { left: 660, top: 215, scale: 1.6 })
  tl.to('#trace-cover', { scaleX: 0, duration: 0.8, ease: 'power1.inOut' }, 12.1)
  titleIn('#t4', 11.9)
  titleIn('#q4', 12.35)
  face(12.4, 'jolt', 0.25)
  face(13.3, 'flat', 0.3)
  titleOut('#t4', 13.8)
  titleOut('#q4', 13.84)

  /* ================= 5. The rules (14.1 to 17.6) ================= */
  tl.to('#story-page', { y: -576, duration: 0.45, ease: 'power2.inOut' }, 14.2)
  const tap2 = beam('#beam-2', 14.8, { x: 500, y: 903 }, 0.08)
  press('#press-draw', tap2)
  fadeIn('#scr-drawing', tap2 + 0.14, 0.12)
  read(15.2, 0.6, 420)
  titleIn('#t5b', 15.2)
  fadeIn('#scr-build-1', 15.7, 0.12)
  gsap.set('#x-rules-full', { opacity: 0 })
  iso('#x-rules', 15.9, 17.3, { left: 665, top: 215, scale: 1.55 })
  fadeIn('#scr-build-2', 16.4, 0.3)
  tl.to('#x-rules-full', { opacity: 1, duration: 0.3, ease: 'none' }, 16.4)
  take(16.45, 0.9)
  face(16.5, 'smile', 0.25)
  titleOut('#t5b', 17.35)
  face(17.4, 'flat', 0.25)

  /* ================= 6. Sign in, start, run (17.6 to 22.9) ================= */
  const tap3 = beam('#beam-3', 17.8, { x: 500, y: 921 }, 0.08)
  press('#press-signin', tap3)
  slideIn('#scr-signin', tap3 + 0.14, { y: 852 })
  iso('#x-signin', 18.5, 19.85, { left: 650, top: 360, scale: 1.55 })
  titleIn('#t6a', 18.5)
  const tap4 = beam('#beam-4', 19.3, { x: 1190, y: 637 }, 0.08)
  press('#press-wallet', tap4)
  titleOut('#t6a', 20.25)
  fadeIn('#scr-start', 20.3, 0.14)
  titleIn('#t6b', 20.5)
  const tap5 = beam('#beam-5', 20.8, { x: 500, y: 921 }, 0.08)
  press('#press-start', tap5)
  slideIn('#scr-run', tap5 + 0.14, { x: 393 })
  iso('#x-run', 21.5, null, { left: 650, top: 300, scale: 1.55 })
  tl.to('#x-run', { autoAlpha: 0, duration: 0.2, ease: 'power1.in' }, 22.7) // it gives way to the news
  face(21.6, 'smile', 0.25)
  titleOut('#t6b', 22.55)

  /* ================= 7. Headlines (22.9 to 25.2) ================= */
  face(22.8, 'flat', 0.25)
  slideIn('#scr-news', 22.9, { x: -393 })
  iso('#x-news', 23.3, null, { left: 650, top: 300, scale: 1.55 })
  titleIn('#t7', 23.3)
  read(23.3, 1.7, 300)
  tilt(23.4, -10)
  titleOut('#t7', 25.05)
  tl.to('#phone-pos', { x: -760, duration: 0.4, ease: 'power3.in' }, 25.15)
  tl.to('#x-news', { x: -1500, duration: 0.4, ease: 'power3.in' }, 25.2)

  /* ================= 8. End card (25.3 to 30) ================= */
  gsap.set('#mark', { scale: 0, rotation: -12 })
  gsap.set('#wordmark .w', { opacity: 0, y: 40 })
  tl.to('#ground-day', { opacity: 0, duration: 0.4, ease: 'power2.inOut' }, 25.3)
  tl.to('#bot-shadow', { opacity: 0, duration: 0.25, ease: 'none' }, 25.3)
  tl.set('#day-in', { autoAlpha: 0 }, 25.75)
  tilt(25.33, 0)
  hop(25.33, { x: 960, y: 470, s: 0.85 }, 0.55, 130) // lands on 26
  face(25.9, 'smile', 0.25)
  tl.to('#mark', { scale: 1, rotation: 0, duration: 0.5, ease: 'back.out(1.6)' }, 26.0)
  tl.to('#wordmark .w', { opacity: 1, y: 0, duration: 0.35, stagger: 0.07, ease: 'back.out(1.5)' }, 26.1)
  titleIn('#claim', 26.6, 0.06)
  titleIn('#sub1', 27.2, 0.04)
  titleIn('#sub2', 27.4, 0.04)
  blink(29.0)

  window.__timelines = window.__timelines || {}
  window.__timelines['main'] = tl
  tl.seek(0)
})()
