---
name: iniciar-fase
description: Prepara el comienzo de una fase de la hoja de ruta. Comprueba el estado, resume el alcance y crea la rama.
argument-hint: '[número de fase]'
disable-model-invocation: true
---

# Iniciar la fase $0

1. Lee la fase $0 en `docs/hoja-de-ruta.md` y su issue con `gh issue view`. Si no coinciden, dilo y para.
2. Comprueba que el árbol de trabajo está limpio y que `main` está al día con GitHub.
3. Comprueba que la fase anterior está integrada. Si no lo está, explica qué implica seguir y pregunta al autor.
4. Lee las decisiones que afecten a la fase y busca en `docs/vision.md` los datos pendientes que necesita.
5. Presenta al autor, en este orden:
   - qué se va a construir y qué queda fuera;
   - las decisiones por tomar, con una recomendación y sus alternativas;
   - los programas o dependencias que habría que instalar;
   - los datos que solo puede dar el autor.
6. Espera su aprobación.
7. Crea la rama `fase-$0-tema` y empieza.

No subas nada a GitHub en esta skill.
