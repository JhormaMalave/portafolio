# Verificaciones pendientes

Comprobaciones que no se han podido hacer y cómo hacerlas. Cuando una se complete, se anota el resultado en el issue de su fase y se borra de aquí.

## Publicación automática de `main`

**Desde:** 2026-12-31.

**Motivo:** solo se puede comprobar al integrar en `main` el PR que configura Cloudflare (fase 3).

- [ ] La compilación «Workers Builds: portafolio» del commit de `main` termina bien.
- [ ] `https://portafolio.jhormamalave.workers.dev` responde 200 y muestra la misma página que `npm run build`.
- [ ] Marcar el criterio en la [hoja de ruta](hoja-de-ruta.md) y en el [issue #4](https://github.com/JhormaMalave/portafolio/issues/4), y cerrar el issue.
