// schneidet ein Element aus: sel=CSS
module.exports = async (p, { out, name, f }) => { const e = p.locator(f.sel || '.wand').first(); await e.scrollIntoViewIfNeeded(); await p.waitForTimeout(+(f.w || 4200)); await e.screenshot({ path: `${out}/${name}.png` }); };
