// Run on any project Vite page with
// playwright-cli run-code --filename=tools/check-24b.js
// The buttons travel axially. Testing the two limits against fixed
// support surfaces also bounds every intermediate normal displacement.
async page => page.evaluate(async () => {
  const { keyClearance } = await import('/tools/key-clearance-b.js')
  const { collection } = await import('/src/collection.js')
  const { makeLCD } = await import('/src/lcd.js')
  const { disposePhone } = await import('/src/dispose.js')
  const results = {}
  for (const id of ['8800', '903sh', 'n95', 'kg90']) {
    const spec = collection.find(s => s.id === id)
    const lcd = makeLCD(spec), phone = spec.createPhone(lcd.map)
    try {
      phone.paint(spec.finishes[0])
      phone.slide(1)
      phone.root.updateMatrixWorld(true)
      const readings = Array.from('123456789*0#', symbol =>
        keyClearance(phone, 'key:' + symbol, 24))
      results[id] = {
        keys: readings.length,
        tested: readings.reduce((n, r) => n + r.tested, 0),
        overlap: readings.reduce((n, r) => n + r.overlap, 0),
        minRest: Math.min(...readings.map(r => r.minRest)),
        minPressed: Math.min(...readings.map(r => r.minPressed)),
      }
    } finally {
      disposePhone(phone, lcd)
    }
  }
  return results
})
