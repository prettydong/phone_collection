// Run on any project Vite page with
// playwright-cli run-code --filename=tools/check-22b.js
// Probe only the centre plunger, its seat, and nearby fixed key faces.
// This is a sampled axial clearance, not a bound for all mesh triangles.
async page => page.evaluate(async () => {
  const { keyClearance } = await import('/tools/key-clearance-b.js')
  const { collection } = await import('/src/collection.js')
  const { makeLCD } = await import('/src/lcd.js')
  const { disposePhone } = await import('/src/dispose.js')
  const results = {}
  // KG90 uses a fixed, capacitive OK area, so it has no centre stroke.
  for (const [id, state] of Object.entries({ '8800': 0, '903sh': 1, n95: 0, a1200: 1 })) {
    const spec = collection.find(s => s.id === id)
    const lcd = makeLCD(spec), phone = spec.createPhone(lcd.map)
    try {
      phone.paint(spec.finishes[0])
      phone.slide(state)
      phone.root.updateMatrixWorld(true)
      results[id] = keyClearance(phone, 'play')
    } finally {
      disposePhone(phone, lcd)
    }
  }
  return results
})
