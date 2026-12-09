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

const $ = (id) => document.getElementById(id);
let drawn = [];

function render() {
    const b = $("board");
    b.innerHTML = "";
    for (let n = 1; n <= 90; n++) {
        const d = document.createElement("div");
        d.textContent = n;
        if (drawn.includes(n)) d.className = "on" + (n === drawn[drawn.length - 1] ? " now" : "");
        b.appendChild(d);
    }
    // Las 3 últimas bolas, la más reciente primero
    $("ultimas").innerHTML = drawn
        .slice(-3)
        .reverse()
        .map((n) => `<span>${n}</span>`)
        .join("");
}

function mostrarBola(n, animar) {
    const b = $("ball");
    b.textContent = n;
    if (animar) {
        b.classList.remove("pop");
        void b.offsetWidth;
        b.classList.add("pop");
    }
}

let tRev = null;

// El bombo ocupa el sitio de la bola mientras gira
function revolver(ms) {
    document.body.classList.add("revolviendo");
    $("bombo").classList.add("girando"); // activa el giro y el rebote de las bolitas
    clearTimeout(tRev);
    tRev = setTimeout(() => {
        document.body.classList.remove("revolviendo");
        $("bombo").classList.remove("girando");
    }, ms);
}

const sincBombo = crearBombo($("rot"));
const restantes = () => Array.from({ length: 90 }, (_, i) => i + 1).filter((n) => !drawn.includes(n));
sincBombo(restantes());

// Confeti del cartel de bingo
(function () {
    const colores = ["#007de9", "#5db4f5", "#ffffff", "#9fd3fb", "#0a3f7d"];
    const c = $("confeti");
    for (let i = 0; i < 60; i++) {
        const s = document.createElement("span");
        s.style.cssText = `left:${(Math.random() * 100).toFixed(1)}%;background:${colores[i % colores.length]};` + `--t:${(3 + Math.random() * 3).toFixed(2)}s;--d:${(-Math.random() * 6).toFixed(2)}s;` + `--r:${Math.round(360 + Math.random() * 720)}deg`;
        c.appendChild(s);
    }
})();

if ("BroadcastChannel" in window) {
    const canal = new BroadcastChannel("bingo90");
    canal.onmessage = (e) => {
        const m = e.data;
        if (m.tipo === "bombo") return revolver(m.ms);
        if (m.tipo === "bingo") return document.body.classList.add("cantando");
        if (m.tipo === "bingo-ok") return document.body.classList.add("validado");
        if (m.tipo === "bingo-fin") {
            document.body.classList.remove("cantando", "validado");
            return;
        }
        if (m.tipo !== "estado") return;
        const hayNueva = m.drawn.length > drawn.length;
        drawn = m.drawn;
        sincBombo(restantes());
        mostrarBola(drawn.length ? drawn[drawn.length - 1] : "–", hayNueva);
        render();
    };
    canal.postMessage({ tipo: "hola" }); // pide el estado actual a la pantalla principal
}

render();
