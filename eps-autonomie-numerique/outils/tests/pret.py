# ⚡ Tests plus rapides (04/12/2026, demande de l'enseignant) : importé en tête de chaque test (« import pret »).
# Après page.goto() / page.reload(), les tests attendaient un temps fixe (2 à 5 s) « au cas où ». Ici, cette attente s'arrête dès que
# la page est prête (chargée, écran révélé par EPSBOOT, eps-home.js arrivé quand la page le charge), plus une petite marge ;
# jamais plus longtemps que le temps demandé par le test. Les autres attentes ne changent pas.
# PRET=0 dans l'environnement : ancien comportement (pour comparer).
import os
PRET_ON = os.environ.get("PRET", "1") != "0"
MARGE = int(os.environ.get("PRET_MARGE", "600"))  # ms ajoutées une fois la page prête (minuteries de démarrage des applis)
READY = """() => document.readyState === 'complete' && !document.documentElement.classList.contains('eps-boot')
  && (!document.querySelector('script[src*="eps-home.js"]') || !!window.EPSD)
  && (!document.querySelector('script[src*="eps-shell.js"]') || !window.EPSD || !document.querySelector('[data-eps-bar],.epst-nav') || !!window.EPST)"""

if PRET_ON:
    try:
        from playwright.async_api import Page as APage

        _ag, _ar, _aw = APage.goto, APage.reload, APage.wait_for_timeout

        async def _agoto(self, *a, **k):
            r = await _ag(self, *a, **k); self._eps_just = True; return r

        async def _areload(self, *a, **k):
            r = await _ar(self, *a, **k); self._eps_just = True; return r

        async def _await(self, ms):
            if getattr(self, "_eps_just", False) and ms >= 1200:
                self._eps_just = False
                import time
                t0 = time.time()
                try:
                    await self.wait_for_function(READY, timeout=max(100, ms - MARGE), polling=100)
                except Exception:
                    pass
                reste = ms - (time.time() - t0) * 1000
                return await _aw(self, max(0, min(MARGE, reste)))
            self._eps_just = False
            return await _aw(self, ms)

        APage.goto, APage.reload, APage.wait_for_timeout = _agoto, _areload, _await
    except Exception:
        pass
    try:
        from playwright.sync_api import Page as SPage

        _sg, _sr, _sw = SPage.goto, SPage.reload, SPage.wait_for_timeout

        def _sgoto(self, *a, **k):
            r = _sg(self, *a, **k); self._eps_just = True; return r

        def _sreload(self, *a, **k):
            r = _sr(self, *a, **k); self._eps_just = True; return r

        def _swait(self, ms):
            if getattr(self, "_eps_just", False) and ms >= 1200:
                self._eps_just = False
                import time
                t0 = time.time()
                try:
                    self.wait_for_function(READY, timeout=max(100, ms - MARGE), polling=100)
                except Exception:
                    pass
                reste = ms - (time.time() - t0) * 1000
                return _sw(self, max(0, min(MARGE, reste)))
            self._eps_just = False
            return _sw(self, ms)

        SPage.goto, SPage.reload, SPage.wait_for_timeout = _sgoto, _sreload, _swait
    except Exception:
        pass
