# Verificaciones pendientes

Comprobaciones que no se han podido hacer y cómo hacerlas. Cuando una se complete, se anota el resultado en el issue de su fase y se borra de aquí.

## CI en GitHub

**Desde:** 2026-12-30.

**Motivo:** GitHub Actions no arranca los trabajos por un bloqueo de la cuenta, ajeno al código. Los PR muestran la CI en rojo sin que se haya ejecutado ningún paso.

**Qué no está demostrado:**

- que la CI funciona en Ubuntu;
- que GitHub impide integrar un PR si la CI falla. La regla de `main` exige un PR, pero todavía no exige la CI.

**Mientras dure:** antes de cada commit se ejecutan `npm run check` y `npm test` en local, y el resultado se escribe en el PR. Eso detecta errores, pero no impide integrarlos.

### Cómo saber si ya está resuelto

Relanza la última ejecución y mira si algún trabajo llega a ejecutar sus pasos:

```bash
gh run list --limit 5
gh run rerun NUMERO
gh run view NUMERO
```

### Qué hacer entonces

- [ ] Comprobar que «Calidad» y «Pruebas» pasan en cada PR abierto y, si ya hay fases integradas, también en `main`. Si algo falla, se corrige en un PR antes de seguir.
- [ ] Hacer obligatorias las dos comprobaciones en la regla «Proteger main» (Settings → Rules → Rulesets → Require status checks to pass).
- [ ] Abrir un PR temporal contra `main` con un error de tipos. GitHub debe impedir integrarlo. Se cierra sin integrar y se borra su rama.
- [ ] Marcar los dos últimos criterios de la fase 1 en la [hoja de ruta](hoja-de-ruta.md) y en el [issue #2](https://github.com/JhormaMalave/portafolio/issues/2), con un enlace al PR temporal.
