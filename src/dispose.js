// Keep the lighting and WebGL context. Release model-specific buffers,
// uniforms and canvas textures before the next handset enters the scene.
export function disposePhone(phone,display) {
  phone.root.removeFromParent()
  const assets = new Set([display.map])
  phone.root.traverse(node => {
    if (node.geometry) assets.add(node.geometry)
    if (!node.material) return
    for (const material of [node.material].flat()) {
      if (assets.has(material)) continue
      assets.add(material)
      for (const v of Object.values(material)) if (v?.isTexture) assets.add(v)
      for (const u of Object.values(material.uniforms ?? {})) if (u.value?.isTexture) assets.add(u.value)
    }
  })
  assets.forEach(asset => asset.dispose())
}

