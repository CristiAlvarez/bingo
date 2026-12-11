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

// Confeti disparado desde dos cañones, uno en cada esquina inferior
const lienzo = $("confeti"),
    pincel = lienzo.getContext("2d");
const coloresConfeti = ["#007de9", "#5db4f5", "#ffffff", "#9fd3fb", "#0a3f7d", "#bfe0fb"];
let particulas = [],
    animConfeti = null,
    tandas = [],
    ultimoCuadro = 0;

function ajustarLienzo() {
    const d = window.devicePixelRatio || 1;
    lienzo.width = innerWidth * d;
    lienzo.height = innerHeight * d;
    pincel.setTransform(d, 0, 0, d, 0, 0);
}
addEventListener("resize", ajustarLienzo);
ajustarLienzo();

function disparar(canon, lado) {
    // lado: 1 = cañón izquierdo, -1 = cañón derecho
    const r = canon.querySelector(".boca").getBoundingClientRect();
    const H = innerHeight;
    canon.classList.remove("dispara");
    void canon.offsetWidth;
    canon.classList.add("dispara");
    for (let i = 0; i < 70; i++) {
        const ang = ((-90 + lado * (12 + Math.random() * 42)) * Math.PI) / 180; // hacia arriba y hacia dentro
        const vel = H * (1 + Math.random() * 1.1);
        particulas.push({
            x: r.left,
            y: r.top,
            vx: Math.cos(ang) * vel,
            vy: Math.sin(ang) * vel,
            w: ((7 + Math.random() * 7) * H) / 1080,
            rot: Math.random() * 6.28,
            vr: (Math.random() - 0.5) * 20,
            fase: Math.random() * 6.28,
            color: coloresConfeti[i % coloresConfeti.length],
        });
    }
    if (!animConfeti) {
        ultimoCuadro = performance.now();
        animConfeti = requestAnimationFrame(pintarConfeti);
    }
}

function pintarConfeti(ahora) {
    const dt = Math.min((ahora - ultimoCuadro) / 1000, 0.05);
    ultimoCuadro = ahora;
    const H = innerHeight,
        g = H * 0.9,
        freno = Math.exp(-2.2 * dt);
    pincel.clearRect(0, 0, innerWidth, H);
    particulas = particulas.filter((p) => p.y < H + 40);
    for (const p of particulas) {
        p.vx *= freno;
        p.vy = p.vy * freno + g * dt; // gravedad con rozamiento del aire
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        p.fase += 7 * dt;
        pincel.save();
        pincel.translate(p.x, p.y);
        pincel.rotate(p.rot);
        pincel.scale(1, Math.cos(p.fase)); // el papelito se voltea al caer
        pincel.fillStyle = p.color;
        pincel.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2);
        pincel.restore();
    }
    animConfeti = particulas.length ? requestAnimationFrame(pintarConfeti) : null;
}

function dispararConfeti() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    detenerConfeti();
    [0, 550, 1100].forEach((ms) =>
        tandas.push(
            setTimeout(() => {
                disparar($("canonIzq"), 1);
                disparar($("canonDer"), -1);
            }, ms),
        ),
    );
}

function detenerConfeti() {
    tandas.forEach(clearTimeout);
    tandas = [];
    particulas = [];
    pincel.clearRect(0, 0, innerWidth, innerHeight);
}

if ("BroadcastChannel" in window) {
    const canal = new BroadcastChannel("bingo90");
    canal.onmessage = (e) => {
        const m = e.data;
        if (m.tipo === "bombo") return revolver(m.ms);
        if (m.tipo === "bingo") return document.body.classList.add("cantando");
        if (m.tipo === "bingo-ok") {
            document.body.classList.add("validado");
            dispararConfeti();
            return;
        }
        if (m.tipo === "bingo-fin") {
            document.body.classList.remove("cantando", "validado");
            detenerConfeti();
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
