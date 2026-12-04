/*
 * Copyright [2026] [CristiAlvarez (https://github.com/CristiAlvarez)]
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

const DURACION_BOMBO = 5000;

function crearBombo(rot) {
    const bombo = rot.parentElement;
    // [fondo, color del número]
    const estilos = [
        ["#ffffff", "#2c4d73"],
        ["#4a7aab", "#fff"],
        ["#a9c6e3", "#2c4d73"],
        ["#6f9cc9", "#1f3a5c"],
        ["#dbe8f5", "#2c4d73"],
    ];
    const MAX = 24; // bolas que caben en el bombo a la vez
    const RB = 0.07; // radio de cada bola (el bombo mide 1 de ancho)
    const LIM = 0.47 - RB; // hasta dónde puede llegar el centro de una bola
    const bolas = [];
    let primera = true;

    function pintar() {
        const W = bombo.clientWidth;
        for (const b of bolas) {
            b.el.style.transform = `translate(${(0.5 + b.x - RB) * W}px,${(0.5 + b.y - RB) * W}px)`;
        }
    }

    // Bola numerada: las del arranque aparecen repartidas; las de relleno caen desde arriba
    function añadir(n) {
        const [fondo, txt] = estilos[n % estilos.length];
        const lado = (2 * RB * 100).toFixed(1) + "cqw";
        const el = document.createElement("span");
        el.className = "b";
        el.textContent = n;
        el.style.cssText = `left:0;top:0;width:${lado};height:${lado};display:grid;place-items:center;` + `font-size:${(RB * 105).toFixed(1)}cqw;font-weight:800;line-height:1;color:${txt};` + `background:radial-gradient(circle at 35% 30%,rgba(255,255,255,.55),${fondo} 55%);` + "animation:none;opacity:0;transition:opacity .3s";
        bombo.appendChild(el);
        const a = Math.random() * Math.PI * 2,
            r = 0.3 * Math.sqrt(Math.random());
        bolas.push({
            el,
            n,
            vx: 0,
            vy: 0,
            x: primera ? Math.cos(a) * r : (Math.random() - 0.5) * 0.4,
            y: primera ? Math.sin(a) * r : -0.3,
        });
        pintar();
        setTimeout(() => {
            el.style.opacity = 1;
        }, 20);
    }

    function quitar(b) {
        b.el.style.opacity = 0;
        setTimeout(() => b.el.remove(), 350);
    }

    // Recibe los números que faltan por salir: el bombo solo muestra bolas con esos números
    function sincronizar(restantes) {
        const faltan = new Set(restantes);
        for (let i = bolas.length - 1; i >= 0; i--) {
            if (!faltan.has(bolas[i].n)) {
                quitar(bolas[i]);
                bolas.splice(i, 1);
            }
        }
        const dentro = new Set(bolas.map((b) => b.n));
        const libres = restantes.filter((n) => !dentro.has(n)).sort(() => Math.random() - 0.5);
        while (bolas.length < MAX && libres.length) añadir(libres.pop());
        primera = false;
    }

    if ("ResizeObserver" in window) new ResizeObserver(pintar).observe(bombo);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return sincronizar;

    let prev = performance.now(),
        w = 0; // w = velocidad de giro de la jaula (rad/s)

    function paso(ahora) {
        requestAnimationFrame(paso);
        const dt = Math.min((ahora - prev) / 1000, 1 / 30);
        prev = ahora;
        if (!bombo.clientWidth) return; // bombo oculto

        const gira = bombo.classList.contains("girando");
        w += ((gira ? (2 * Math.PI) / 1.1 : 0) - w) * Math.min(1, dt * 4);

        const pasos = 3,
            h = dt / pasos;
        for (let s = 0; s < pasos; s++) {
            for (const b of bolas) {
                b.vy += 6 * h; // gravedad
                if (gira && Math.random() < 0.02) {
                    // empujones al azar: cada bola va a lo suyo
                    b.vx += (Math.random() - 0.5) * 1.5;
                    b.vy -= Math.random() * 1.2;
                }
                const roce = 1 - (gira ? 0.1 : 1.5) * h; // quieta, se frena y se amontona abajo
                b.vx *= roce;
                b.vy *= roce;
                const v = Math.hypot(b.vx, b.vy);
                if (v > 6) {
                    b.vx *= 6 / v;
                    b.vy *= 6 / v;
                }
                b.x += b.vx * h;
                b.y += b.vy * h;

                // Choque con la pared: rebota y la jaula en giro la arrastra
                const d = Math.hypot(b.x, b.y);
                if (d > LIM) {
                    const nx = b.x / d,
                        ny = b.y / d;
                    b.x = nx * LIM;
                    b.y = ny * LIM;
                    const vn = b.vx * nx + b.vy * ny;
                    if (vn > 0) {
                        b.vx -= 1.6 * vn * nx;
                        b.vy -= 1.6 * vn * ny;
                    }
                    const tx = -ny,
                        ty = nx;
                    const dif = w * 0.47 - (b.vx * tx + b.vy * ty);
                    b.vx += dif * 0.15 * tx;
                    b.vy += dif * 0.15 * ty;
                }
            }

            // Choques entre bolas
            for (let i = 0; i < bolas.length; i++) {
                for (let j = i + 1; j < bolas.length; j++) {
                    const A = bolas[i],
                        B = bolas[j];
                    const dx = B.x - A.x,
                        dy = B.y - A.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist > 0 && dist < 2 * RB) {
                        const nx = dx / dist,
                            ny = dy / dist;
                        const sol = (2 * RB - dist) / 2;
                        A.x -= nx * sol;
                        A.y -= ny * sol;
                        B.x += nx * sol;
                        B.y += ny * sol;
                        const rel = (A.vx - B.vx) * nx + (A.vy - B.vy) * ny;
                        if (rel > 0) {
                            const imp = rel * 0.9;
                            A.vx -= imp * nx;
                            A.vy -= imp * ny;
                            B.vx += imp * nx;
                            B.vy += imp * ny;
                        }
                    }
                }
            }
        }
        pintar();
    }
    requestAnimationFrame(paso);
    return sincronizar;
}
