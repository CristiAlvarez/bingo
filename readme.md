# 🎱 Bingo Balneario Termas Romanas de Lugo

Aplicación web del juego del bingo de 90 bolas, pensada para presentarse en dos pantallas: una de control para quien dirige el juego y otra "espejo" para el público.

🔗 **Demo:** https://cristialvarez.github.io/bingo/

## Características

- **Bingo de 90 números** con extracción aleatoria sin repetición.
- **Pantalla principal** (control) con los botones:
    - **Sacar bola**
    - **Revolver bombo**
    - **¡BINGO!**
    - **Correcto**, para validar el bingo tras revisar el cartón.
- **Pantalla espejo** (para el público), sincronizada en tiempo real con la principal:
    - Bola actual grande y en 3D, a la izquierda.
    - Tablero con todos los números, a la derecha.
    - Logotipo y título del bingo sobre la parrilla de números.
    - Bombo animado con bolas numeradas que se mueven de forma independiente; solo se ven los números que aún no han salido.
    - Animación de aviso cuando se canta bingo, pidiendo esperar a la revisión del cartón, y mensaje de confirmación cuando el bingo es correcto.
- Sin sonido, sin cartones, sin modo automático y sin premios.

## Tecnologías

- HTML5
- CSS3
- JavaScript (sin librerías externas)
- [BroadcastChannel API](https://developer.mozilla.org/es/docs/Web/API/BroadcastChannel) para sincronizar las dos pantallas

## Cómo usarlo

1. Abre la **pantalla principal** en una ventana del navegador.
2. Abre la **pantalla espejo** en otra ventana del **mismo navegador** y llévala al proyector o a la pantalla del público.
3. Desde la pantalla principal, pulsa **Revolver bombo** y **Sacar bola** para ir cantando números.
4. Cuando alguien cante bingo, pulsa **¡BINGO!**. Tras revisar el cartón, pulsa **Correcto** para confirmarlo en la pantalla espejo.

> Ambas pantallas deben abrirse en el mismo navegador y desde el mismo origen, porque BroadcastChannel no comunica entre navegadores ni dispositivos distintos.

## Web del sitio

https://cristialvarez.github.io/bingo/

## Licencia

Este proyecto está bajo la licencia **Apache 2.0**. Consulta el archivo [LICENSE](LICENSE) para más detalles.
