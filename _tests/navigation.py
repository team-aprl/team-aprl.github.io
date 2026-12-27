"""Run after a Jekyll build with Playwright for Python and Google Chrome installed."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


class StaticFiles(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def exercise(browser, base, touch):
    context = browser.new_context(
        viewport=dict(width=390, height=844) if touch else dict(width=1440, height=900),
        is_mobile=touch, has_touch=touch,
    )
    # Keep the test independent of fonts, maps, videos and visitor registration.
    context.route("**/*", lambda route: route.continue_()
                  if route.request.url.startswith(base + "/") else route.abort())
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(base + "/teaching.html")
    links = page.locator("#primary-navigation a")
    paths = links.evaluate_all("links => links.map(link => link.pathname)")
    assert len(paths) == 11
    origin = page.evaluate("performance.timeOrigin")
    page.wait_for_function("""paths => paths.every(path => path === location.pathname ||
        performance.getEntriesByName(location.origin + path).some(e => e.responseEnd > 0))""",
        arg=paths, timeout=10000)
    page.wait_for_function("() => new Promise(resolve => requestAnimationFrame(() => resolve(true)))")

    def visit(path):
        page.evaluate("scrollTo({top:0, behavior:'instant'})")
        link = page.locator(f'#primary-navigation a[href="{path}"]')
        if touch:
            page.locator(".nav-toggle").tap()
            link.tap()
        else:
            link.click()
        assert urlsplit(page.url).path == path
        assert page.evaluate("performance.timeOrigin") == origin, path
        expect(page.locator("main")).to_have_count(1)
        expect(page.locator("main h1").first).to_be_visible()
        expect(page.locator("#primary-navigation [aria-current]")).to_have_attribute("href", path)

    for _ in range(2):
        for path in paths:
            visit(path)
            if path == "/":
                expect(page.locator("#home-news-list li").first).to_be_attached()
                expect(page.locator(".home-photo-track a")).to_have_count(5)
                grid = page.locator("#home-video-grid")
                grid.scroll_into_view_if_needed()
                expect(grid.locator("iframe").first).to_be_visible()
                page.locator(".home-video-toggle").click()
                expect(grid.locator("iframe, .video-slot")).to_have_count(13)
                grid.evaluate("el => el.lastElementChild.scrollIntoView({behavior:'instant'})")
                expect(grid.locator("iframe:nth-child(13)")).to_be_visible()
            elif path == "/gallery.html":
                page.locator('[data-gallery-year-tab="2025"]').click()
                expect(page.locator(".gallery-year-group:visible")).to_have_attribute("data-gallery-year", "2025")
            elif path == "/news.html":
                page.locator("[data-news-language=ko]").click()
                expect(page.locator("main h1")).to_have_text("소식")
            elif path == "/publications.html":
                expect(page.locator("#publication-advanced-facets")).to_be_visible()
                expect(page.locator("[data-toggle-advanced-facets], [data-toggle-mobile-pub-filters]")).to_have_count(0)
                expect(page.locator("[data-year-range-combobox]:visible")).to_have_count(2)
                expect(page.locator('[data-filter-group="venue"][data-filter-value="icra"]')).to_be_visible()
                expect(page.locator("[data-bibtex-ready=true]").first).to_be_attached()
                ijrr = page.locator('[data-filter-group="venue"][data-filter-value="ijrr"]')
                for selector in (None, '[data-filter-group="year"][data-filter-value="2026"]'):
                    if selector:
                        page.locator(selector).click()
                    before = page.url
                    visible = page.locator(".publication-card:not(.is-hidden) h3")
                    titles = visible.all_text_contents()
                    ijrr.click()
                    expect(ijrr).to_have_class("is-active")
                    ijrr.click()
                    expect(page).to_have_url(before)
                    assert visible.all_text_contents() == titles
    page.go_back()
    expect(page.locator("main h1").first).to_have_text("Contact")
    page.go_forward()
    expect(page.locator(".joining-heading-title")).to_be_visible()
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    site = Path(__file__).resolve().parents[1] / "_site"
    assert (site / "site.js").is_file(), "Run bundle exec jekyll build first"
    handler = partial(StaticFiles, directory=str(site))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel="chrome")
        try:
            for touch in (False, True):
                exercise(browser, f"http://127.0.0.1:{server.server_port}", touch)
                print("Touch" if touch else "Desktop", "navigation passed")
        finally:
            browser.close()
            server.shutdown()
