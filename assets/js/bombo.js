// Utilidades compartidas por la pantalla principal y el espejo:
// bolitas del bombo y sonido (sintetizado con Web Audio, sin archivos de audio)
const DURACION_BOMBO = 2500;

function crearBombo(rot) {
    const bombo = rot.parentElement;
    const colores = ["var(--red)", "var(--brass)", "#f6efe0", "#2f8f6b", "#3b6fc4"];
    const RB = 0.08; // radio de cada bola (el bombo mide 1 de ancho)
    const LIM = 0.47 - RB; // hasta dónde puede llegar el centro de una bola
    const bolas = [];

    // Las bolas van en el bombo (no en la jaula que gira) para moverse cada una por su cuenta
    for (let i = 0; i < 14; i++) {
        const el = document.createElement("span");
        el.className = "b";
        el.style.cssText = `left:0;top:0;--c:${colores[i % colores.length]};animation:none`;
        bombo.appendChild(el);
        const a = Math.random() * Math.PI * 2,
            r = 0.3 * Math.sqrt(Math.random());
        bolas.push({ el, x: Math.cos(a) * r, y: Math.sin(a) * r, vx: 0, vy: 0 });
    }

    function pintar() {
        const W = bombo.clientWidth;
        for (const b of bolas) {
            b.el.style.transform = `translate(${(0.5 + b.x - RB) * W}px,${(0.5 + b.y - RB) * W}px)`;
        }
    }
    pintar();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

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
}

let audioCtx = null,
    ruidoBuf = null;

// Los navegadores solo dejan sonar el audio tras un clic o una tecla del usuario
function activarAudio() {
    if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
        ruidoBuf = audioCtx.createBuffer(1, audioCtx.sampleRate * 2, audioCtx.sampleRate);
        const d = ruidoBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
}

function sonidoBombo(ms) {
    const c = activarAudio();
    if (!c) return;
    const t0 = c.currentTime + 0.03,
        d = ms / 1000,
        fin = t0 + d,
        vuelta = 1.1;

    // Compresor suave para que los golpes fuertes no saturen
    const comp = c.createDynamicsCompressor();
    comp.connect(c.destination);
    const master = c.createGain();
    master.gain.setValueAtTime(0.0001, t0);
    master.gain.exponentialRampToValueAtTime(0.9, t0 + 0.15);
    master.gain.setValueAtTime(0.9, fin - 0.35);
    master.gain.exponentialRampToValueAtTime(0.0001, fin + 0.2);
    master.connect(comp);

    // Rodadura brillante de las bolas (sin graves, sin eco): sube y baja con cada vuelta
    const rod = c.createBufferSource();
    rod.buffer = ruidoBuf;
    rod.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 3200;
    bp.Q.value = 0.5;
    const rg = c.createGain();
    rg.gain.value = 0.04;
    const lfo = c.createOscillator();
    lfo.frequency.value = 1 / vuelta;
    const lg = c.createGain();
    lg.gain.value = 0.03;
    lfo.connect(lg);
    lg.connect(rg.gain);
    rod.connect(bp);
    bp.connect(rg);
    rg.connect(master);
    [rod, lfo].forEach((n) => {
        n.start(t0);
        n.stop(fin + 0.3);
    });

    // Golpe seco de bola de plástico duro: chasquido + "tac" corto y brillante
    function golpe(t, v, pan) {
        const p = c.createStereoPanner();
        p.pan.value = pan;
        p.connect(master);

        const n = c.createBufferSource();
        n.buffer = ruidoBuf;
        const f = c.createBiquadFilter();
        f.type = "bandpass";
        f.frequency.value = 2500 + Math.random() * 3000;
        f.Q.value = 1.2;
        const ng = c.createGain();
        ng.gain.setValueAtTime(v, t);
        ng.gain.exponentialRampToValueAtTime(0.0005, t + 0.015 + Math.random() * 0.01);
        n.connect(f);
        f.connect(ng);
        ng.connect(p);
        n.start(t, Math.random() * 1.5, 0.05);

        const o = c.createOscillator();
        o.type = "triangle";
        o.frequency.value = 1500 + Math.random() * 1800;
        const og = c.createGain();
        og.gain.setValueAtTime(v * 0.35, t);
        og.gain.exponentialRampToValueAtTime(0.0005, t + 0.02 + Math.random() * 0.02);
        o.connect(og);
        og.connect(p);
        o.start(t);
        o.stop(t + 0.06);

        // Un leve tintineo de la jaula en algunos golpes
        if (Math.random() < 0.25) {
            const m = c.createOscillator();
            m.type = "sine";
            m.frequency.value = 3500 + Math.random() * 2500;
            const mg = c.createGain();
            mg.gain.setValueAtTime(v * 0.05, t);
            mg.gain.exponentialRampToValueAtTime(0.0003, t + 0.08);
            m.connect(mg);
            mg.connect(p);
            m.start(t);
            m.stop(t + 0.1);
        }
    }

    const pan = () => Math.random() * 1.4 - 0.7;

    // Golpes sueltos, de fuerza e intervalo irregulares
    for (let t = t0 + 0.05; t < fin - 0.05; t += 0.02 + Math.random() * 0.1) {
        golpe(t, 0.12 + Math.random() * 0.3, pan());
    }

    // Una vez por vuelta las bolas caen juntas: racha de golpes más fuertes
    for (let t = t0 + vuelta * 0.55; t < fin - 0.1; t += vuelta) {
        const k = 8 + Math.floor(Math.random() * 6);
        for (let j = 0; j < k; j++) {
            golpe(t + j * 0.025 + Math.random() * 0.03, 0.35 + Math.random() * 0.35, pan());
        }
    }
}
