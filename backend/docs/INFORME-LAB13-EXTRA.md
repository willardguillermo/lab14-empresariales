# Laboratorio extra S13 · El carrito revisado por pruebas

**Alumno:** Guillermo Willard · **Sección:** A · **Curso:** Desarrollo de Aplicaciones Empresariales · **Docente:** Michael Montgomery Rosell

**Repositorio:** https://github.com/willardguillermo/Lab13-extra-empresariales

## Resumen

- Se completó el carrito del equipo (`shop/cart_team.py`): líneas, existencias que cuentan lo ya agregado, pago que vuelve a comprobar el stock, totales con `Decimal` y redondeo hacia arriba en la mitad, un solo cupón que reemplaza y una API que nunca lee el precio del cliente. Resultado: **67/67 pruebas** y compuerta **ACEPTAR (0)**.
- Se revisó el carrito escrito por la IA (`shop/cart_ai.py`): pasaba 49/67. Se clasificaron y arreglaron sus 5 fallos, uno por commit: redondeo con float (18 → 13), precio del cliente (13 → 11, fallo de seguridad que solo se ve con la API), existencias que no sumaban lo ya agregado (11 → 5), cantidad negativa al quitar (5 → 3) y cupón acumulado (3 → 0). La compuerta pasó de **RECHAZAR (1)** a **ACEPTAR (0)**.
- La auditoría sin pantalla (`audit_cart --replay`) detectó los carritos mal declarados; `TOTAL_MISMATCH` indica que el carrito declara mal y `REPLAY_MISMATCH` que la implementación calcula mal.
- Con un agente bajo `AGENTS.md` se probó un diff que leía `unit_price` del cuerpo: **la compuerta lo aceptaba (0)** porque las pruebas solo prueban `price`, pero la **pregunta 2** de revisión lo rechazó (permitía comprar una laptop a S/ 0.01). No se aplicó.

## Capturas

![](evidencias/cap01-prueba-inicial.png)
![](evidencias/cap02-carrito-equipo-verde.png)
![](evidencias/cap03-float-decimal.png)
![](evidencias/cap04-api-curl.png)
![](evidencias/cap05-duelo.png)
![](evidencias/cap06-arreglos-ia.png)
![](evidencias/cap07-auditoria.png)
![](evidencias/cap08-compuerta.png)
![](evidencias/cap09-agente-rechazado.png)
![](evidencias/cap10-estructura.png)
