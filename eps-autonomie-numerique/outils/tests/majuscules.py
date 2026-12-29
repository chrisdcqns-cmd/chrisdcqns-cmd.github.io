# Les titres des téléphones (crosstraining/direct.html) sont en majuscules par le style seulement (30/12/2026) : les tests lisent le texte d'origine, les photos gardent les majuscules.
from playwright.async_api import Page
_goto, _photo = Page.goto, Page.screenshot
CSS = "html:not(.photo) *{text-transform:none!important}"
async def goto(self, url, **k):
    if "direct.html" in url: await self.add_init_script("addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent=%r;document.head.appendChild(s)})" % CSS)
    return await _goto(self, url, **k)
async def photo(self, **k):
    await self.evaluate("document.documentElement.classList.add('photo')"); r = await _photo(self, **k); await self.evaluate("document.documentElement.classList.remove('photo')"); return r
Page.goto, Page.screenshot = goto, photo
