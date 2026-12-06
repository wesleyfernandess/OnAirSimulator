"""Helper de QA: abre o drawer central de navegação quando necessário."""

def open_nav(page):
    drawer = page.locator('#onair-nav-drawer')
    if drawer.count() and drawer.get_attribute('hidden') is not None:
        page.evaluate("document.getElementById('bFerramentas')?.click()")
        page.wait_for_timeout(80)
    return drawer
